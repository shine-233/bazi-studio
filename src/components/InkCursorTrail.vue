<script setup lang="ts">
/**
 * 案头毫端生烟 · 磁吸笔意与松烟流痕 (InkCursorTrail.vue)
 * =========================================================
 * 遵循 ui-ux-pro-max「interactive-cursor-design」与 v3「朱墨刻本」设计哲学：
 *   - 毫端生烟：光标快速掠过宣纸时，在身后留下一抹极其幽微的徽州松烟墨痕与水汽微粒；
 *   - 磁吸套印（Magnetic Alignment）：当移近按钮、方印或卡片时，光标轻微受力吸附，
 *     扩展为朱墨双线宋刻规矩环（Corner registration marks）；
 *   - 触案钤击：点击时扩散出一圈朱砂墨晕与微量飞溅；
 *   - 极速省电与无碍：
 *     - 仅在桌面鼠标 (pointer: fine) 生效；
 *     - 闲置 1.8 秒自动休眠 rAF 渲染循环，0 额外 CPU/GPU 开销；
 *     - 快捷键 C 或事件随时启闭；严格遵守 prefers-reduced-motion。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

interface InkPuff {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  maxAlpha: number
  decay: number
  rot: number
  vRot: number
}

const enabled = ref(true)
const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let animId: number = 0

// 物理坐标
let mouseX = -100
let mouseY = -100
let curX = -100
let curY = -100
let prevMouseX = -100
let prevMouseY = -100
let isHoveringInteractive = false
let magneticTargetX = 0
let magneticTargetY = 0
let magneticWeight = 0 // 0: 自由移动, 1: 完全吸附
let isPointerDown = false

// 墨气粒子池
const particles: InkPuff[] = []
const MAX_PARTICLES = 36

let lastMoveTime = 0
let isSleeping = false

function getInkColor(alpha: number): string {
  // 浅色底使用松烟墨 (rgba(26, 22, 20, a))，深色底使用泥金墨 (rgba(224, 195, 128, a))
  const isDark = document.documentElement.classList.contains('theme-dark') ||
    document.documentElement.getAttribute('data-theme') === 'songyan'
  return isDark ? `rgba(218, 185, 120, ${alpha})` : `rgba(38, 34, 30, ${alpha})`
}

function getCinnabarColor(alpha: number): string {
  return `rgba(184, 49, 37, ${alpha})`
}

function spawnPuff(x: number, y: number, speed: number): void {
  if (particles.length >= MAX_PARTICLES) {
    particles.shift()
  }
  const spread = Math.min(6, speed * 0.15)
  const angle = Math.random() * Math.PI * 2
  const maxA = Math.min(0.28, 0.08 + speed * 0.008)
  particles.push({
    x: x + (Math.random() - 0.5) * 4,
    y: y + (Math.random() - 0.5) * 4,
    vx: Math.cos(angle) * spread * 0.25,
    vy: Math.sin(angle) * spread * 0.25,
    size: 3 + Math.random() * 5 + Math.min(8, speed * 0.15),
    alpha: maxA,
    maxAlpha: maxA,
    decay: 0.006 + Math.random() * 0.008,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.04,
  })
}

function updateAndRender(now: number): void {
  if (!ctx || !canvasRef.value) return

  // 闲置超过 2 秒且粒子全部淡出则暂停循环
  if (now - lastMoveTime > 2000 && particles.length === 0 && magneticWeight < 0.01) {
    ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
    isSleeping = true
    return
  }

  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const width = canvasRef.value.width / dpr
  const height = canvasRef.value.height / dpr

  ctx.clearRect(0, 0, width, height)

  // 1. 光标坐标阻尼跟随与磁吸
  const targetX = isHoveringInteractive ? (mouseX + (magneticTargetX - mouseX) * 0.35) : mouseX
  const targetY = isHoveringInteractive ? (mouseY + (magneticTargetY - mouseY) * 0.35) : mouseY

  curX += (targetX - curX) * 0.32
  curY += (targetY - curY) * 0.32

  // 2. 绘制微烟墨气粒子
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]!
    p.x += p.vx
    p.y += p.vy
    p.size += 0.2
    p.rot += p.vRot
    p.alpha -= p.decay

    if (p.alpha <= 0) {
      particles.splice(i, 1)
      continue
    }

    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.fillStyle = getInkColor(p.alpha)
    ctx.beginPath()
    // 椭圆墨团
    ctx.ellipse(0, 0, p.size, p.size * 0.75, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 3. 绘制笔尖 / 规矩印痕光标 (Scholar Cursor Ring)
  if (curX > 0 && curY > 0) {
    ctx.save()
    ctx.translate(curX, curY)

    if (isHoveringInteractive) {
      // 悬停交互元素：展开为宋刻规矩环（四角界格微线）
      const ringR = isPointerDown ? 14 : 18
      ctx.strokeStyle = getCinnabarColor(0.85)
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(0, 0, ringR, 0, Math.PI * 2)
      ctx.stroke()

      // 四角刻印标记 (Registration Marks)
      const tick = 4
      ctx.strokeStyle = getInkColor(0.7)
      ctx.lineWidth = 1
      ctx.beginPath()
      // 顶
      ctx.moveTo(0, -ringR - 2); ctx.lineTo(0, -ringR - 2 - tick)
      // 底
      ctx.moveTo(0, ringR + 2); ctx.lineTo(0, ringR + 2 + tick)
      // 左
      ctx.moveTo(-ringR - 2, 0); ctx.lineTo(-ringR - 2 - tick, 0)
      // 右
      ctx.moveTo(ringR + 2, 0); ctx.lineTo(ringR + 2 + tick, 0)
      ctx.stroke()

      // 中心朱砂准心点
      ctx.fillStyle = getCinnabarColor(0.9)
      ctx.beginPath()
      ctx.arc(0, 0, isPointerDown ? 3.5 : 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // 自由游走模式：古雅紫毫笔尖（小水滴墨点）
      ctx.fillStyle = getInkColor(0.85)
      ctx.beginPath()
      ctx.arc(0, 0, isPointerDown ? 4.5 : 3, 0, Math.PI * 2)
      ctx.fill()

      // 笔锋细芒外环
      ctx.strokeStyle = getCinnabarColor(0.4)
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.arc(0, 0, 7, 0, Math.PI * 2)
      ctx.stroke()
    }

    ctx.restore()
  }

  animId = requestAnimationFrame(updateAndRender)
}

function wakeUp(): void {
  if (isSleeping) {
    isSleeping = false
    animId = requestAnimationFrame(updateAndRender)
  }
}

function onPointerMove(e: PointerEvent): void {
  if (!enabled.value || e.pointerType === 'touch') return

  lastMoveTime = performance.now()
  wakeUp()

  mouseX = e.clientX
  mouseY = e.clientY

  if (prevMouseX > 0 && prevMouseY > 0) {
    const dx = mouseX - prevMouseX
    const dy = mouseY - prevMouseY
    const speed = Math.sqrt(dx * dx + dy * dy)
    // 运笔速度超过阈值时脱落松烟微粒
    if (speed > 4.5) {
      spawnPuff(mouseX, mouseY, speed)
    }
  }

  prevMouseX = mouseX
  prevMouseY = mouseY

  // 探测是否悬停在可交互元素上
  const target = document.elementFromPoint(mouseX, mouseY) as HTMLElement | null
  const interactiveEl = target?.closest('button, a, input, select, .card, .clickable, .chip, .hall, .sc-btn, .tab-btn, .seal-stone, .tri-card') as HTMLElement | null

  if (interactiveEl) {
    if (!isHoveringInteractive) {
      isHoveringInteractive = true
    }
    const rect = interactiveEl.getBoundingClientRect()
    // 若元素尺寸适中，则进行轻度磁吸引导
    if (rect.width <= 260 && rect.height <= 120) {
      magneticTargetX = rect.left + rect.width / 2
      magneticTargetY = rect.top + rect.height / 2
      magneticWeight = 0.4
    } else {
      magneticTargetX = mouseX
      magneticTargetY = mouseY
      magneticWeight = 0
    }
  } else {
    isHoveringInteractive = false
    magneticWeight = 0
  }
}

function onPointerDown(): void {
  if (!enabled.value) return
  isPointerDown = true
  lastMoveTime = performance.now()
  wakeUp()

  // 点击时迸发 4 粒朱砂小星
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.random() * 0.4
    particles.push({
      x: mouseX,
      y: mouseY,
      vx: Math.cos(ang) * 1.8,
      vy: Math.sin(ang) * 1.8,
      size: 2.2,
      alpha: 0.6,
      maxAlpha: 0.6,
      decay: 0.024,
      rot: 0,
      vRot: 0,
    })
  }
}

function onPointerUp(): void {
  isPointerDown = false
}

function onPointerLeave(): void {
  mouseX = -100
  mouseY = -100
  isHoveringInteractive = false
}

function resize(): void {
  if (!canvasRef.value) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const w = window.innerWidth
  const h = window.innerHeight
  canvasRef.value.width = w * dpr
  canvasRef.value.height = h * dpr
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
}

function toggleCursor(): void {
  enabled.value = !enabled.value
  sfx.toggle()
  if (!enabled.value && ctx && canvasRef.value) {
    ctx.clearRect(0, 0, canvasRef.value.width, canvasRef.value.height)
  } else {
    lastMoveTime = performance.now()
    wakeUp()
  }
}

onMounted(() => {
  // 检查是否具备精确鼠标指针
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!hasFinePointer || prefersReduced) {
    enabled.value = false
    return
  }

  if (canvasRef.value) {
    ctx = canvasRef.value.getContext('2d')
    resize()
    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    window.addEventListener('pointerup', onPointerUp, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave, { passive: true })

    // 快捷键 C 随时切换笔意光标
    window.addEventListener('keydown', (e) => {
      if (e.key === 'c' || e.key === 'C') {
        const target = e.target as HTMLElement | null
        if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
        toggleCursor()
      }
    })

    animId = requestAnimationFrame(updateAndRender)
  }
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animId)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('pointerup', onPointerUp)
  document.removeEventListener('pointerleave', onPointerLeave)
})
</script>

<template>
  <canvas
    v-if="enabled"
    ref="canvasRef"
    class="ink-cursor-canvas"
    aria-hidden="true"
  />
</template>

<style scoped>
.ink-cursor-canvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 9998; /* 位于普通卡片之上，但低于对话框与全局模态 */
}
</style>
