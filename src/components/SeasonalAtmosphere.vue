<script setup lang="ts">
/**
 * 案头四时风物 · 二十四节气飞花落雪微物理
 * =========================================
 * 纯 Canvas 60fps 空气动力学质点场。
 * 支持 春（落樱柳絮）、夏（幽夜流萤）、秋（金杏丹枫）、冬（松烟瑞雪）。
 * 具光标气动风场交互：光标拂过掀起气流，吹拂落英与飞萤，风息后轻盈飘落。
 * 遵循 prefers-reduced-motion，支持快捷键 W 循环切换。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'off'

const seasonNames: Record<Season, { name: string; icon: string; desc: string }> = {
  spring: { name: '春·落樱拂柳', icon: '🌸', desc: '轻红飞瓣 · 柳絮随风' },
  summer: { name: '夏·幽夜流萤', icon: '🌿', desc: '草木微荧 · 随息游弋' },
  autumn: { name: '秋·金杏丹枫', icon: '🍂', desc: '霜叶翻卷 · 气动倾旋' },
  winter: { name: '冬·松烟瑞雪', icon: '❄️', desc: '六出冰花 · 寒云漫舞' },
  off: { name: '风物·静息', icon: '☯', desc: '案头静息 · 诸相澄明' },
}

function getAutoSeason(): Season {
  const m = new Date().getMonth() + 1
  if (m >= 3 && m <= 5) return 'spring'
  if (m >= 6 && m <= 8) return 'summer'
  if (m >= 9 && m <= 11) return 'autumn'
  return 'winter'
}

const currentSeason = ref<Season>('off')
const showControl = ref<boolean>(false)

// 质点定义
interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vRot: number
  phase: number
  alpha: number
  color: string
  shape: 'petal' | 'willow' | 'firefly' | 'ginkgo' | 'maple' | 'snow'
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let raf = 0
let particles: Particle[] = []

// 鼠标风场状态
let lastMouseX = 0
let lastMouseY = 0
let mouseVx = 0
let mouseVy = 0
let mouseActive = false
let mouseTimer = 0

function initParticles(): void {
  particles = []
  if (currentSeason.value === 'off') return
  const w = window.innerWidth
  const h = window.innerHeight
  const count = currentSeason.value === 'summer' ? 42 : currentSeason.value === 'winter' ? 65 : 48

  for (let i = 0; i < count; i++) {
    particles.push(createParticle(w, h, true))
  }
}

function createParticle(w: number, h: number, randomY = false): Particle {
  const s = currentSeason.value
  const x = Math.random() * w
  const y = randomY ? Math.random() * h : -20

  let size = 8
  let vx = (Math.random() - 0.5) * 0.8
  let vy = Math.random() * 1.2 + 0.6
  let shape: Particle['shape'] = 'petal'
  let color = '#d97d86'
  let alpha = Math.random() * 0.5 + 0.4

  if (s === 'spring') {
    if (Math.random() > 0.35) {
      shape = 'petal'
      color = Math.random() > 0.5 ? '#d97d86' : '#e89ea8'
      size = Math.random() * 6 + 7
    } else {
      shape = 'willow'
      color = '#e8ebdf'
      size = Math.random() * 4 + 3
      alpha = Math.random() * 0.4 + 0.3
    }
  } else if (s === 'summer') {
    shape = 'firefly'
    color = Math.random() > 0.5 ? '#a8d96f' : '#d2e87d'
    size = Math.random() * 3 + 2.5
    vy = (Math.random() - 0.5) * 0.6
    vx = (Math.random() - 0.5) * 0.8
    alpha = Math.random() * 0.6 + 0.3
  } else if (s === 'autumn') {
    if (Math.random() > 0.4) {
      shape = 'ginkgo'
      color = Math.random() > 0.5 ? '#d9a33d' : '#e6b852'
      size = Math.random() * 7 + 8
    } else {
      shape = 'maple'
      color = Math.random() > 0.5 ? '#b83b26' : '#9c2d1b'
      size = Math.random() * 8 + 8
    }
    vy = Math.random() * 1.5 + 0.8
  } else if (s === 'winter') {
    shape = 'snow'
    color = '#f0ede6'
    size = Math.random() * 4 + 2.5
    vy = Math.random() * 1.0 + 0.5
    alpha = Math.random() * 0.6 + 0.3
  }

  return {
    x,
    y,
    vx,
    vy,
    size,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.04,
    phase: Math.random() * Math.PI * 2,
    alpha,
    color,
    shape,
  }
}

function updateAndRender(): void {
  if (!ctx || !canvasRef.value) return
  const cvs = canvasRef.value
  ctx.clearRect(0, 0, cvs.width, cvs.height)

  const w = cvs.width
  const h = cvs.height

  // 阻尼衰减鼠标速度
  mouseVx *= 0.88
  mouseVy *= 0.88

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]!
    p.phase += 0.02
    p.rot += p.vRot

    // 基础重力与横向微风摆动
    if (currentSeason.value === 'summer') {
      // 流萤缓动
      p.x += p.vx + Math.sin(p.phase) * 0.5
      p.y += p.vy + Math.cos(p.phase * 0.8) * 0.4
      p.alpha = 0.2 + 0.6 * (Math.sin(p.phase * 2) * 0.5 + 0.5)
    } else {
      p.x += p.vx + Math.sin(p.phase) * 0.8
      p.y += p.vy
    }

    // 气动风场扰动
    if (mouseActive) {
      const dx = p.x - lastMouseX
      const dy = p.y - lastMouseY
      const distSq = dx * dx + dy * dy
      const radius = 160
      if (distSq < radius * radius && distSq > 1) {
        const dist = Math.sqrt(distSq)
        const force = (1 - dist / radius) * 2.5
        // 沿鼠标运动速度方向吹动
        p.x += mouseVx * force * 0.3 + (dx / dist) * force * 1.5
        p.y += mouseVy * force * 0.3 + (dy / dist) * force * 1.5
        p.rot += force * 0.1
      }
    }

    // 越界重置
    if (p.y > h + 30 || p.x < -40 || p.x > w + 40 || (currentSeason.value === 'summer' && (p.y < -30 || p.y > h + 30))) {
      particles[i] = createParticle(w, h, false)
      continue
    }

    // 绘制质点形状
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.globalAlpha = p.alpha

    if (p.shape === 'petal') {
      // 绯红花瓣
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.ellipse(0, 0, p.size * 0.6, p.size, 0, 0, Math.PI * 2)
      ctx.fill()
    } else if (p.shape === 'willow') {
      // 柳絮软毛球
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(0, 0, p.size, 0, Math.PI * 2)
      ctx.fill()
    } else if (p.shape === 'firefly') {
      // 流萤发光体
      ctx.fillStyle = p.color
      ctx.shadowColor = p.color
      ctx.shadowBlur = 8
      ctx.beginPath()
      ctx.arc(0, 0, p.size, 0, Math.PI * 2)
      ctx.fill()
    } else if (p.shape === 'ginkgo') {
      // 银杏扇形
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, p.size, -Math.PI * 0.4, Math.PI * 0.4)
      ctx.closePath()
      ctx.fill()
    } else if (p.shape === 'maple') {
      // 丹枫红叶
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.moveTo(0, -p.size)
      ctx.lineTo(p.size * 0.6, -p.size * 0.3)
      ctx.lineTo(p.size, p.size * 0.5)
      ctx.lineTo(0, p.size * 0.3)
      ctx.lineTo(-p.size, p.size * 0.5)
      ctx.lineTo(-p.size * 0.6, -p.size * 0.3)
      ctx.closePath()
      ctx.fill()
    } else if (p.shape === 'snow') {
      // 六角瑞雪
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()
  }

  raf = requestAnimationFrame(updateAndRender)
}

function onMouseMove(e: MouseEvent): void {
  if (lastMouseX !== 0) {
    mouseVx = e.clientX - lastMouseX
    mouseVy = e.clientY - lastMouseY
    mouseActive = true
  }
  lastMouseX = e.clientX
  lastMouseY = e.clientY

  clearTimeout(mouseTimer)
  mouseTimer = window.setTimeout(() => {
    mouseActive = false
  }, 120)
}

function resizeCanvas(): void {
  if (!canvasRef.value) return
  canvasRef.value.width = window.innerWidth
  canvasRef.value.height = window.innerHeight
}

function cycleSeason(): void {
  const seasons: Season[] = ['spring', 'summer', 'autumn', 'winter', 'off']
  const curIdx = seasons.indexOf(currentSeason.value)
  const next = seasons[(curIdx + 1) % seasons.length]!
  setSeason(next)
}

function setSeason(s: Season): void {
  currentSeason.value = s
  sfx.flip(0.04)
  sfx.haptic(15)
  if (s !== 'off') {
    sfx.chime(520, 1.2, 0.05)
  }
  initParticles()
}

// 监听键盘 W 键切换
function onKey(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null
  if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
  if ((e.key === 'w' || e.key === 'W') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    cycleSeason()
  }
}

onMounted(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!prefersReduced) {
    // 默认自适应当前节令
    currentSeason.value = getAutoSeason()
  }

  if (canvasRef.value) {
    ctx = canvasRef.value.getContext('2d')
    resizeCanvas()
    initParticles()
    raf = requestAnimationFrame(updateAndRender)
  }

  window.addEventListener('resize', resizeCanvas)
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', resizeCanvas)
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <!-- 全屏风物画布 -->
  <canvas
    v-if="currentSeason !== 'off'"
    ref="canvasRef"
    class="seasonal-canvas"
    aria-hidden="true"
  ></canvas>

  <!-- 案头风物微型徽印开关 -->
  <div class="seasonal-pill-wrap" @mouseenter="showControl = true" @mouseleave="showControl = false">
    <transition name="pop">
      <div v-if="showControl" class="seasonal-popover card">
        <div class="sp-title">案头四时风物</div>
        <div class="sp-options">
          <button
            v-for="(info, key) in seasonNames" :key="key"
            class="sp-opt-btn" :class="{ active: currentSeason === key }"
            @click="setSeason(key)"
          >
            <span class="sp-icon">{{ info.icon }}</span>
            <span class="sp-label">{{ info.name }}</span>
          </button>
        </div>
        <span class="sp-tip">快捷键 <b>W</b> 键循环切换 · 光标微风扰动</span>
      </div>
    </transition>

    <button
      class="seasonal-trigger"
      :class="{ active: currentSeason !== 'off' }"
      :title="`案头风物：${seasonNames[currentSeason].name} (快捷键 W)`"
      @click="cycleSeason"
    >
      <span class="trig-icon">{{ seasonNames[currentSeason].icon }}</span>
      <span class="trig-name">{{ seasonNames[currentSeason].name.slice(0, 1) }}</span>
    </button>
  </div>
</template>

<style scoped>
.seasonal-canvas {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 40;
}

.seasonal-pill-wrap {
  position: fixed;
  right: 18px;
  bottom: 84px;
  z-index: 120;
}

.seasonal-trigger {
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--panel, #f4eee2);
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.2));
  color: var(--fg, #221c16);
  padding: 4px 10px;
  border-radius: var(--r-pill, 18px);
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  font-family: var(--display, serif);
  font-size: 0.82rem;
  transition: all var(--dur-fast, 0.15s) ease;
}
.seasonal-trigger:hover {
  border-color: var(--gold, #b83b26);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0,0,0,0.15);
}
.seasonal-trigger.active {
  border-color: var(--gold, #b83b26);
}
.trig-icon {
  font-size: 1rem;
}
.trig-name {
  font-weight: 700;
  color: var(--gold, #b83b26);
}

.seasonal-popover {
  position: absolute;
  bottom: calc(100% + 8px);
  right: 0;
  width: 170px;
  padding: 10px;
  background: var(--panel, #fff);
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.15));
  box-shadow: 0 10px 24px rgba(0,0,0,0.2);
  border-radius: var(--r-sm, 3px);
  font-family: var(--serif, serif);
}
.sp-title {
  font-family: var(--display, serif);
  font-size: 0.84rem;
  color: var(--dim, #665b4f);
  border-bottom: 1px dashed var(--line, rgba(0,0,0,0.15));
  padding-bottom: 4px;
  margin-bottom: 6px;
  text-align: center;
}
.sp-options {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 6px;
}
.sp-opt-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background: transparent;
  border: 1px solid transparent;
  padding: 4px 8px;
  font-size: 0.78rem;
  font-family: var(--display, serif);
  color: var(--fg, #221c16);
  cursor: pointer;
  border-radius: 2px;
  text-align: left;
  transition: all 0.15s ease;
}
.sp-opt-btn:hover {
  background: var(--panel-2, rgba(0,0,0,0.03));
  border-color: var(--gold, #b83b26);
}
.sp-opt-btn.active {
  background: var(--panel-3, rgba(184, 59, 38, 0.08));
  color: var(--gold, #b83b26);
  border-color: var(--gold, #b83b26);
  font-weight: 700;
}
.sp-icon {
  font-size: 0.95rem;
}
.sp-tip {
  display: block;
  font-size: 0.7rem;
  color: var(--dim, #665b4f);
  text-align: center;
  line-height: 1.3;
}
</style>\n