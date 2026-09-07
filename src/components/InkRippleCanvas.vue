<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface Drop {
  x: number
  y: number
  r: number
  maxR: number
  alpha: number
  color: string
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
const drops: Drop[] = []
let rafId = 0
let isRunning = false
let lastMoveTime = 0

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function resize(): void {
  if (!canvasRef.value) return
  const c = canvasRef.value
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const w = window.innerWidth
  const h = window.innerHeight
  c.width = w * dpr
  c.height = h * dpr
  c.style.width = `${w}px`
  c.style.height = `${h}px`
  ctx = c.getContext('2d')
  if (ctx) ctx.scale(dpr, dpr)
}

function addDrop(x: number, y: number, isClick = false): void {
  if (reducedMotion) return
  const isCinnabar = Math.random() < 0.15
  drops.push({
    x,
    y,
    r: isClick ? 8 : 4,
    maxR: isClick ? 46 + Math.random() * 24 : 22 + Math.random() * 16,
    alpha: isClick ? 0.08 : 0.035,
    color: isCinnabar ? 'rgba(185, 44, 40, ' : 'rgba(38, 34, 30, ',
  })

  // 最多同时保留 24 个微墨点，避免内存堆积
  if (drops.length > 24) drops.shift()

  if (!isRunning) {
    isRunning = true
    loop()
  }
}

function loop(): void {
  if (!ctx || !canvasRef.value) {
    isRunning = false
    return
  }

  const w = window.innerWidth
  const h = window.innerHeight
  ctx.clearRect(0, 0, w, h)

  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]!
    d.r += (d.maxR - d.r) * 0.08
    d.alpha *= 0.94

    if (d.alpha < 0.002 || d.r >= d.maxR - 0.5) {
      drops.splice(i, 1)
      continue
    }

    // 绘制温润毛笔墨晕
    const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r)
    grad.addColorStop(0, `${d.color}${d.alpha})`)
    grad.addColorStop(0.65, `${d.color}${d.alpha * 0.55})`)
    grad.addColorStop(1, `${d.color}0)`)

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
    ctx.fill()
  }

  if (drops.length > 0) {
    rafId = requestAnimationFrame(loop)
  } else {
    isRunning = false
  }
}

function onPointerMove(e: PointerEvent): void {
  const now = performance.now()
  if (now - lastMoveTime < 45) return // 节流至 ~22Hz
  lastMoveTime = now
  addDrop(e.clientX, e.clientY, false)
}

function onPointerDown(e: PointerEvent): void {
  addDrop(e.clientX, e.clientY, true)
}

onMounted(() => {
  resize()
  window.addEventListener('resize', resize, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerdown', onPointerDown)
})
</script>

<template>
  <canvas ref="canvasRef" class="ink-canvas" aria-hidden="true" />
</template>

<style scoped>
.ink-canvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 1;
}
</style>
