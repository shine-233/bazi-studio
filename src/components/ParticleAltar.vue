<script setup lang="ts">
/**
 * 粒子星坛 · v3「朱墨刻本」版
 * =========================
 * 首页 hero 灵动粒子场：
 * - 粒子形态轮巡：太极 ☯ → 乾卦 ☰ → 乾为天 ䷀ → 天机
 * - 物性色彩：松烟墨色（var(--fg)）配朱砂印泥色（var(--gold)）
 * - 鼠标游移拨动粒子（微物理排斥与回弹）
 * - 点击画布引发朱墨震荡微冲击波（Shockwave Ripple）
 * - 兼顾无障碍与性能：prefers-reduced-motion 静态化，离开视口自动暂停
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

const host = ref<HTMLDivElement | null>(null)

const SHAPES = ['☯', '☰', '䷀', '天机'] as const
const COUNT = typeof window !== 'undefined'
  ? Math.max(320, Math.min(900, Math.round((window.innerWidth * window.innerHeight) / 1600)))
  : 400
const MORPH_MS = 5200
const REPEL_R = 90

interface Particle {
  x: number
  y: number
  tx: number
  ty: number
  ease: number
  phase: number
  size: number
  delay: number
  isVermilion: boolean
}

interface Wave {
  x: number
  y: number
  r: number
  maxR: number
  strength: number
}

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null
let parts: Particle[] = []
let waves: Wave[] = []
let raf = 0
let morphTimer: number | null = null
let shapeIdx = 0
let mx = -9999
let my = -9999
let inkRgb = '25, 26, 24'
let vermilionRgb = '184, 54, 43'
let running = false
let inView = true
let disposed = false
let themeObs: MutationObserver | null = null
let io: IntersectionObserver | null = null
let dpr = 1

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function parseColor(val: string, fallback: string): string {
  const v = val.trim()
  if (v.startsWith('#')) {
    const n = parseInt(v.slice(1), 16)
    if (v.length === 4) {
      const r = (n >> 8) & 15
      const g = (n >> 4) & 15
      const b = n & 15
      return `${(r << 4) | r}, ${(g << 4) | g}, ${(b << 4) | b}`
    }
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`
  }
  return fallback
}

function readColors(): void {
  if (typeof document === 'undefined') return
  const cs = getComputedStyle(document.documentElement)
  inkRgb = parseColor(cs.getPropertyValue('--fg'), '25, 26, 24')
  vermilionRgb = parseColor(cs.getPropertyValue('--gold'), '184, 54, 43')
}

/** 采样字形为点阵集合 */
function sampleShape(shape: string, w: number, h: number): Array<[number, number]> {
  try {
    const off = document.createElement('canvas')
    const S = 320
    off.width = off.height = S
    const g = off.getContext('2d')
    if (!g || typeof g.getImageData !== 'function') {
      return Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2
        return [w / 2 + Math.cos(a) * 40, h / 2 + Math.sin(a) * 40]
      })
    }

    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'

    const charCount = [...shape].length
    if (charCount > 1) {
      g.font = `bold 120px "Noto Serif SC", "SimSun", serif`
      g.fillText(shape, S / 2, S / 2)
    } else {
      g.font = `bold 220px "Noto Serif SC", "SimSun", serif`
      g.fillText(shape, S / 2, S / 2 + 6)
    }

    const data = g.getImageData(0, 0, S, S).data
    const pts: Array<[number, number]> = []
    const step = 4
    for (let y = 0; y < S; y += step) {
      for (let x = 0; x < S; x += step) {
        if (data[(y * S + x) * 4 + 3]! > 120) {
          pts.push([(x / S - 0.5) * w * 0.88 + w / 2, (y / S - 0.5) * h * 0.88 + h / 2])
        }
      }
    }
    return pts
  } catch {
    return Array.from({ length: 64 }, (_, i) => {
      const a = (i / 64) * Math.PI * 2
      return [w / 2 + Math.cos(a) * 40, h / 2 + Math.sin(a) * 40]
    })
  }
}

function retarget(w: number, h: number): void {
  const pts = sampleShape(SHAPES[shapeIdx]!, w, h)
  if (!pts.length) return
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!
    const [tx, ty] = pts[Math.floor(Math.random() * pts.length)]!
    p.tx = tx + (Math.random() - 0.5) * 2.8
    p.ty = ty + (Math.random() - 0.5) * 2.8
    p.delay = (i % 32) * 12
  }
}

function resize(): void {
  const el = host.value
  if (!el || !canvas || !ctx) return
  const r = el.getBoundingClientRect()
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.max(2, Math.round(r.width * dpr))
  canvas.height = Math.max(2, Math.round(r.height * dpr))
  canvas.style.width = `${r.width}px`
  canvas.style.height = `${r.height}px`
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  if (parts.length === 0) {
    parts = Array.from({ length: COUNT }, (_, i) => ({
      x: Math.random() * r.width,
      y: Math.random() * r.height,
      tx: r.width / 2,
      ty: r.height / 2,
      ease: 0.038 + Math.random() * 0.045,
      phase: Math.random() * Math.PI * 2,
      size: 1.1 + (i % 4) * 0.35,
      delay: 0,
      isVermilion: Math.random() < 0.22, // 22% 朱砂红，78% 松烟墨
    }))
  }
  retarget(r.width, r.height)
  if (reducedMotion) drawStatic()
}

function frame(t: number): void {
  if (!ctx || !host.value) return
  const r = host.value.getBoundingClientRect()
  ctx.clearRect(0, 0, r.width, r.height)
  const tm = t / 1000

  // 更新冲击波
  for (let wi = waves.length - 1; wi >= 0; wi--) {
    const w = waves[wi]!
    w.r += 4.5
    w.strength *= 0.94
    if (w.r > w.maxR || w.strength < 0.02) {
      waves.splice(wi, 1)
    }
  }

  for (const p of parts) {
    if (p.delay > 0) p.delay -= 16.7
    const k = p.delay > 0 ? 0 : p.ease
    p.x += (p.tx - p.x) * k
    p.y += (p.ty - p.y) * k

    // 鼠标指针微物理排斥
    const dx = p.x - mx
    const dy = p.y - my
    const d2 = dx * dx + dy * dy
    if (d2 < REPEL_R * REPEL_R && d2 > 0.01) {
      const d = Math.sqrt(d2)
      const push = ((REPEL_R - d) / REPEL_R) * 6.5
      p.x += (dx / d) * push
      p.y += (dy / d) * push
    }

    // 冲击波扩散推力
    for (const w of waves) {
      const wx = p.x - w.x
      const wy = p.y - w.y
      const wd2 = wx * wx + wy * wy
      const ringDist = Math.abs(Math.sqrt(wd2) - w.r)
      if (ringDist < 26 && wd2 > 0.01) {
        const wd = Math.sqrt(wd2)
        const wavePush = ((26 - ringDist) / 26) * w.strength * 9
        p.x += (wx / wd) * wavePush
        p.y += (wy / wd) * wavePush
      }
    }

    // 微呼吸摇曳
    const wob = Math.sin(tm * 1.4 + p.phase)
    const px = p.x + wob * 0.9
    const py = p.y + Math.cos(tm * 1.2 + p.phase) * 0.9

    ctx.beginPath()
    if (p.isVermilion) {
      ctx.fillStyle = `rgba(${vermilionRgb}, ${0.48 + 0.28 * Math.sin(tm * 1.8 + p.phase)})`
    } else {
      ctx.fillStyle = `rgba(${inkRgb}, ${0.28 + 0.2 * Math.sin(tm * 1.5 + p.phase)})`
    }
    ctx.arc(px, py, p.size, 0, Math.PI * 2)
    ctx.fill()
  }

  // 绘制淡雅冲击波水圈
  for (const w of waves) {
    ctx.beginPath()
    ctx.strokeStyle = `rgba(${vermilionRgb}, ${w.strength * 0.35})`
    ctx.lineWidth = 1.2
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2)
    ctx.stroke()
  }

  raf = requestAnimationFrame(frame)
}

function drawStatic(): void {
  if (!ctx || !host.value) return
  const r = host.value.getBoundingClientRect()
  ctx.clearRect(0, 0, r.width, r.height)
  for (const p of parts) {
    ctx.beginPath()
    ctx.fillStyle = p.isVermilion ? `rgba(${vermilionRgb}, 0.5)` : `rgba(${inkRgb}, 0.35)`
    ctx.arc(p.tx, p.ty, p.size, 0, Math.PI * 2)
    ctx.fill()
  }
}

function start(): void {
  if (running || disposed || reducedMotion) return
  running = true
  raf = requestAnimationFrame(frame)
  if (morphTimer === null) {
    morphTimer = window.setInterval(() => {
      shapeIdx = (shapeIdx + 1) % SHAPES.length
      const el = host.value
      if (el) retarget(el.getBoundingClientRect().width, el.getBoundingClientRect().height)
    }, MORPH_MS)
  }
}

function stop(): void {
  running = false
  cancelAnimationFrame(raf)
  if (morphTimer !== null) {
    window.clearInterval(morphTimer)
    morphTimer = null
  }
}

function onPointerMove(e: PointerEvent): void {
  const el = host.value
  if (!el) return
  const r = el.getBoundingClientRect()
  mx = e.clientX - r.left
  my = e.clientY - r.top
}

function onPointerLeave(): void {
  mx = -9999
  my = -9999
}

function onClick(e: MouseEvent): void {
  const el = host.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const cx = e.clientX - r.left
  const cy = e.clientY - r.top
  waves.push({
    x: cx,
    y: cy,
    r: 6,
    maxR: 160,
    strength: 1,
  })
  sfx.blip()
}

function onVis(): void {
  if (document.hidden) stop()
  else if (inView) start()
}

onMounted(async () => {
  canvas = document.createElement('canvas')
  canvas.style.position = 'absolute'
  canvas.style.inset = '0'
  canvas.style.cursor = 'crosshair'
  canvas.title = '轻拂或点击引动朱墨星尘'
  host.value?.appendChild(canvas)
  ctx = canvas.getContext('2d')
  readColors()

  try {
    await Promise.race([document.fonts.ready, new Promise((res) => setTimeout(res, 800))])
  } catch {
    /* 字体加载超时降级系统宋体 */
  }

  if (disposed) return
  resize()

  if (reducedMotion) {
    drawStatic()
  } else {
    io = new IntersectionObserver((es) => {
      inView = es[0]?.isIntersecting ?? true
      if (inView && !document.hidden) start()
      else stop()
    })
    io.observe(host.value!)
    themeObs = new MutationObserver(readColors)
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    host.value?.addEventListener('pointerleave', onPointerLeave)
    canvas.addEventListener('click', onClick)
    document.addEventListener('visibilitychange', onVis)
  }
  window.addEventListener('resize', resize)
})

onBeforeUnmount(() => {
  disposed = true
  stop()
  io?.disconnect()
  themeObs?.disconnect()
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', onVis)
  canvas?.remove()
})
</script>

<template>
  <div ref="host" class="particle-altar" aria-hidden="true"></div>
</template>

<style scoped>
.particle-altar {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: 0;
  pointer-events: auto;
  -webkit-mask-image: radial-gradient(110% 110% at 50% 50%, #000 60%, transparent 95%);
  mask-image: radial-gradient(110% 110% at 50% 50%, #000 60%, transparent 95%);
}
</style>
