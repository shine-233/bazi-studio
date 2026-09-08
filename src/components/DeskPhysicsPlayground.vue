<script setup lang="ts">
/**
 * 案头雅玩 · 物理重力散落与微碰撞沙盒
 * ========================================
 * 灵感源自 Awwwards / GitHub 顶级物理互动创意展台（Bruno Simon Physics Playground）。
 * 1. 2D 刚体弹性碰撞物理引擎（重力、法向冲量、动量守恒、旋转角速度、滚阻衰减）。
 * 2. 四大文房古典雅玩：青铜通宝、榧木云子（黑白棋）、红木算珠、羊脂白玉珠。
 * 3. 毫端磁吸排斥与光标抓甩（Mouse Throw & Fling）力学。
 * 4. 案台受震颠簸（Desk Jolt）全体腾空反弹。
 * 5. 纯 Web Audio 实时多材质金石碰撞声学（铜币叮当、玉石磬鸣、榧木脆响）。
 * 6. 快捷键 G 全局任意页面召来与收纳。
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

const emit = defineEmits<{
  (e: 'close'): void
}>()

type CurioType = 'coin' | 'black_stone' | 'white_stone' | 'abacus_bead' | 'jade_ball'

interface PhysicalItem {
  id: number
  type: CurioType
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  mass: number
  restitution: number // 弹性系数
  angle: number
  vAngle: number
  label?: string
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null
let lastTime = 0

const items = ref<PhysicalItem[]>([])
let draggedItem: PhysicalItem | null = null
let dragOffsetX = 0
let dragOffsetY = 0
let mouseX = -999
let mouseY = -999
let prevMouseX = -999
let prevMouseY = -999
let mouseVx = 0
let mouseVy = 0

// 初始化雅玩散落
function initItems(): void {
  const w = window.innerWidth
  items.value = []

  // 散落 12 枚铜钱、8 颗黑白棋、6 颗算珠、4 颗白玉珠
  const initialPool: CurioType[] = [
    'coin', 'coin', 'coin', 'coin', 'coin', 'coin',
    'white_stone', 'white_stone', 'white_stone', 'white_stone',
    'black_stone', 'black_stone', 'black_stone', 'black_stone',
    'abacus_bead', 'abacus_bead', 'abacus_bead', 'abacus_bead',
    'jade_ball', 'jade_ball'
  ]

  initialPool.forEach((type, idx) => {
    const radius = type === 'coin' ? 24 : type === 'abacus_bead' ? 18 : type === 'jade_ball' ? 20 : 16
    const mass = type === 'coin' ? 2.5 : type === 'jade_ball' ? 2.0 : type === 'abacus_bead' ? 1.0 : 1.4
    const restitution = type === 'jade_ball' ? 0.82 : type === 'coin' ? 0.65 : 0.55

    items.value.push({
      id: idx,
      type,
      x: w * 0.2 + Math.random() * w * 0.6,
      y: -50 - Math.random() * 300, // 从上方抛落
      vx: (Math.random() - 0.5) * 150,
      vy: Math.random() * 80 + 50,
      radius,
      mass,
      restitution,
      angle: Math.random() * Math.PI * 2,
      vAngle: (Math.random() - 0.5) * 4,
      label: type === 'coin' ? (idx % 2 === 0 ? '開元' : '天機') : undefined,
    })
  })
}

// 添加更多雅玩
function addCurios(): void {
  const w = window.innerWidth
  const curTypes: CurioType[] = ['coin', 'white_stone', 'black_stone', 'abacus_bead', 'jade_ball']
  for (let i = 0; i < 5; i++) {
    const type = curTypes[Math.floor(Math.random() * curTypes.length)]
    const radius = type === 'coin' ? 24 : type === 'abacus_bead' ? 18 : type === 'jade_ball' ? 20 : 16
    const mass = type === 'coin' ? 2.5 : type === 'jade_ball' ? 2.0 : type === 'abacus_bead' ? 1.0 : 1.4
    const restitution = type === 'jade_ball' ? 0.82 : type === 'coin' ? 0.65 : 0.55

    items.value.push({
      id: Date.now() + i,
      type,
      x: mouseX > 0 ? mouseX + (Math.random() - 0.5) * 60 : w * 0.5 + (Math.random() - 0.5) * 200,
      y: mouseY > 0 ? mouseY - 40 : 40,
      vx: (Math.random() - 0.5) * 220,
      vy: -150 - Math.random() * 100,
      radius,
      mass,
      restitution,
      angle: Math.random() * Math.PI * 2,
      vAngle: (Math.random() - 0.5) * 6,
      label: type === 'coin' ? '通寶' : undefined,
    })
  }
  sfx.coinClash(0.08)
}

// 案台震荡颠簸
function joltDesk(): void {
  items.value.forEach((it) => {
    it.vy = -450 - Math.random() * 400
    it.vx += (Math.random() - 0.5) * 350
    it.vAngle = (Math.random() - 0.5) * 12
  })
  sfx.tanggu(0.09)
  sfx.haptic([20, 40, 20])
}

// 清扫归盒
function clearAll(): void {
  items.value = []
  sfx.woodSlide(0.06)
  emit('close')
}

// 物理碰撞音效防抖
let lastSoundTime = 0
function playImpactSfx(typeA: CurioType, typeB: CurioType, relativeVel: number): void {
  const now = performance.now()
  if (now - lastSoundTime < 35) return // 35ms 节流
  if (relativeVel < 40) return

  lastSoundTime = now
  const vol = Math.min(0.09, (relativeVel / 600) * 0.08)

  if (typeA === 'coin' || typeB === 'coin') {
    sfx.coinClash(vol)
  } else if (typeA === 'jade_ball' || typeB === 'jade_ball') {
    sfx.chime(660, 0.4, vol)
  } else if (typeA === 'abacus_bead' || typeB === 'abacus_bead') {
    sfx.woodClack(vol)
  } else {
    sfx.stoneClack(vol)
  }
}

// 物理更新主循环
function updatePhysics(dt: number, width: number, height: number): void {
  const gravity = 1100 // 重力加速度 px/s^2
  const floorFriction = 0.985
  const list = items.value

  // 1. 位置更新与重力
  for (let i = 0; i < list.length; i++) {
    const it = list[i]

    if (it === draggedItem) {
      it.x = mouseX + dragOffsetX
      it.y = mouseY + dragOffsetY
      it.vx = mouseVx
      it.vy = mouseVy
      continue
    }

    // 重力
    it.vy += gravity * dt
    it.x += it.vx * dt
    it.y += it.vy * dt
    it.angle += it.vAngle * dt
    it.vAngle *= 0.99

    // 鼠标排斥风压力学（光标扫过掠飞）
    const dx = it.x - mouseX
    const dy = it.y - mouseY
    const dist = Math.hypot(dx, dy)
    if (dist < it.radius + 40 && dist > 1) {
      const force = (1 - dist / (it.radius + 40)) * 600
      it.vx += (dx / dist) * force * dt
      it.vy += (dy / dist) * force * dt
    }

    // 屏幕边缘碰撞 (地面与左右墙)
    // 地面
    if (it.y + it.radius > height) {
      it.y = height - it.radius
      if (Math.abs(it.vy) > 60) {
        playImpactSfx(it.type, 'abacus_bead', Math.abs(it.vy))
      }
      it.vy = -it.vy * it.restitution
      it.vx *= floorFriction
      it.vAngle *= 0.96
    }
    // 左右墙壁
    if (it.x - it.radius < 0) {
      it.x = it.radius
      it.vx = -it.vx * it.restitution
    } else if (it.x + it.radius > width) {
      it.x = width - it.radius
      it.vx = -it.vx * it.restitution
    }
  }

  // 2. 刚体球体之间相互碰撞（弹性碰撞）
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]
      const b = list[j]

      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.hypot(dx, dy)
      const minDist = a.radius + b.radius

      if (dist < minDist && dist > 0) {
        // 重叠分离
        const overlap = (minDist - dist) * 0.5
        const nx = dx / dist
        const ny = dy / dist

        if (a !== draggedItem) {
          a.x -= nx * overlap
          a.y -= ny * overlap
        }
        if (b !== draggedItem) {
          b.x += nx * overlap
          b.y += ny * overlap
        }

        // 冲量计算
        const kx = a.vx - b.vx
        const ky = a.vy - b.vy
        const p = 2 * (nx * kx + ny * ky) / (a.mass + b.mass)

        const relVel = Math.hypot(kx, ky)
        playImpactSfx(a.type, b.type, relVel)

        if (a !== draggedItem) {
          a.vx -= p * b.mass * nx * a.restitution
          a.vy -= p * b.mass * ny * a.restitution
        }
        if (b !== draggedItem) {
          b.vx += p * a.mass * nx * b.restitution
          b.vy += p * a.mass * ny * b.restitution
        }
      }
    }
  }
}

// 渲染循环
function render(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.clearRect(0, 0, width, height)

  const list = items.value
  for (let i = 0; i < list.length; i++) {
    const it = list[i]
    ctx.save()
    ctx.translate(it.x, it.y)
    ctx.rotate(it.angle)

    if (it.type === 'coin') {
      // 青铜通宝
      ctx.beginPath()
      ctx.arc(0, 0, it.radius, 0, Math.PI * 2)
      ctx.fillStyle = '#9b8054'
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = '#5c4b31'
      ctx.stroke()

      // 方孔
      const hole = it.radius * 0.38
      ctx.fillStyle = '#261c14'
      ctx.fillRect(-hole, -hole, hole * 2, hole * 2)
      ctx.lineWidth = 1
      ctx.strokeStyle = '#dfc888'
      ctx.strokeRect(-hole, -hole, hole * 2, hole * 2)

      // 拓文
      if (it.label) {
        ctx.fillStyle = '#dfc888'
        ctx.font = 'bold 10px serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(it.label[0], 0, -it.radius * 0.65)
        ctx.fillText(it.label[1], 0, it.radius * 0.65)
      }
    } else if (it.type === 'white_stone') {
      // 榧木白云子
      const grad = ctx.createRadialGradient(-it.radius * 0.3, -it.radius * 0.3, 1, 0, 0, it.radius)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.7, '#f0ece1')
      grad.addColorStop(1, '#c9bfab')
      ctx.beginPath()
      ctx.arc(0, 0, it.radius, 0, Math.PI * 2)
      ctx.fillStyle = grad
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = '#b8ad99'
      ctx.stroke()
    } else if (it.type === 'black_stone') {
      // 墨玉黑云子
      const grad = ctx.createRadialGradient(-it.radius * 0.3, -it.radius * 0.3, 1, 0, 0, it.radius)
      grad.addColorStop(0, '#423d38')
      grad.addColorStop(0.7, '#1f1c19')
      grad.addColorStop(1, '#0c0a09')
      ctx.beginPath()
      ctx.arc(0, 0, it.radius, 0, Math.PI * 2)
      ctx.fillStyle = grad
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = '#5a534c'
      ctx.stroke()
    } else if (it.type === 'abacus_bead') {
      // 红木算珠 (菱形扁圆)
      ctx.scale(1.2, 0.75)
      ctx.beginPath()
      ctx.arc(0, 0, it.radius, 0, Math.PI * 2)
      ctx.fillStyle = '#7a3e26'
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#4a2415'
      ctx.stroke()
      // 中心孔
      ctx.beginPath()
      ctx.arc(0, 0, 3, 0, Math.PI * 2)
      ctx.fillStyle = '#26130a'
      ctx.fill()
    } else if (it.type === 'jade_ball') {
      // 羊脂白玉珠
      const grad = ctx.createRadialGradient(-it.radius * 0.35, -it.radius * 0.35, 2, 0, 0, it.radius)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.5, '#f5faf6')
      grad.addColorStop(0.9, '#d9e8dc')
      grad.addColorStop(1, '#a8c2ad')
      ctx.beginPath()
      ctx.arc(0, 0, it.radius, 0, Math.PI * 2)
      ctx.fillStyle = grad
      ctx.fill()
      ctx.lineWidth = 1
      ctx.strokeStyle = '#93b098'
      ctx.stroke()
    }

    ctx.restore()
  }
}

// 主时钟循环
function loop(currentTime: number): void {
  const dt = Math.min((currentTime - lastTime) / 1000, 0.04)
  lastTime = currentTime

  const canvas = canvasRef.value
  if (canvas) {
    const ctx = canvas.getContext('2d')
    if (ctx) {
      updatePhysics(dt, canvas.width, canvas.height)
      render(ctx, canvas.width, canvas.height)
    }
  }

  // 记录光标速度
  if (prevMouseX !== -999) {
    mouseVx = (mouseX - prevMouseX) / dt
    mouseVy = (mouseY - prevMouseY) / dt
  }
  prevMouseX = mouseX
  prevMouseY = mouseY

  animId = requestAnimationFrame(loop)
}

function handleResize(): void {
  if (!canvasRef.value) return
  canvasRef.value.width = window.innerWidth
  canvasRef.value.height = window.innerHeight
}

function onMouseDown(e: MouseEvent): void {
  const x = e.clientX
  const y = e.clientY
  mouseX = x
  mouseY = y

  // 检查是否点中了某个雅玩
  for (let i = items.value.length - 1; i >= 0; i--) {
    const it = items.value[i]
    if (Math.hypot(it.x - x, it.y - y) <= it.radius + 6) {
      draggedItem = it
      dragOffsetX = it.x - x
      dragOffsetY = it.y - y
      sfx.tick()
      break
    }
  }
}

function onMouseMove(e: MouseEvent): void {
  mouseX = e.clientX
  mouseY = e.clientY
}

function onMouseUp(): void {
  if (draggedItem) {
    draggedItem.vx = Math.max(-800, Math.min(800, mouseVx))
    draggedItem.vy = Math.max(-800, Math.min(800, mouseVy))
    draggedItem = null
    sfx.woodSlide(0.04)
  }
}

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') {
    const target = e.target as HTMLElement | null
    if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
    emit('close')
  }
}

onMounted(() => {
  handleResize()
  initItems()
  lastTime = performance.now()
  loop(lastTime)

  window.addEventListener('resize', handleResize)
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mousedown', onMouseDown)
  window.addEventListener('mouseup', onMouseUp)
  window.addEventListener('keydown', onKey)
  sfx.coinClash(0.08)
})

onUnmounted(() => {
  if (animId) cancelAnimationFrame(animId)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('mousedown', onMouseDown)
  window.removeEventListener('mouseup', onMouseUp)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="desk-physics-overlay">
    <canvas ref="canvasRef" class="physics-canvas"></canvas>

    <!-- 悬浮案头操作木牌 -->
    <div class="physics-control-panel">
      <div class="pc-fishtail">
        <span class="ft-line"></span>
        <span class="ft-title">【 案 头 雅 玩 】</span>
        <span class="ft-line"></span>
      </div>
      <p class="pc-hint">纯 Web Audio 与刚体弹性碰撞 · 随时按 <b>G</b> 或 <b>Esc</b> 归盒</p>

      <div class="pc-actions">
        <button class="pc-btn jolt" @click="joltDesk">
          震荡案台 (反弹)
        </button>
        <button class="pc-btn add" @click="addCurios">
          添置雅玩 (散落)
        </button>
        <button class="pc-btn close" @click="clearAll">
          收纳归盒
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.desk-physics-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 999;
  pointer-events: none;
}

.physics-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: auto;
  cursor: grab;
}
.physics-canvas:active {
  cursor: grabbing;
}

.physics-control-panel {
  position: absolute;
  top: 72px;
  right: 24px;
  background: rgba(246, 243, 235, 0.94);
  border: 2px solid #3d2b1f;
  border-radius: 4px;
  padding: 10px 14px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  pointer-events: auto;
  font-family: var(--display, serif);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  backdrop-filter: blur(4px);
}

.pc-fishtail {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #b83b26;
  font-weight: bold;
  font-size: 0.9rem;
}
.ft-line {
  width: 16px;
  height: 1px;
  background: #b83b26;
}
.pc-hint {
  font-size: 0.75rem;
  color: #6a5744;
  margin: 0;
}

.pc-actions {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}
.pc-btn {
  background: #ede6d8;
  border: 1px solid #bfb29e;
  padding: 5px 10px;
  font-size: 0.78rem;
  font-family: var(--display, serif);
  border-radius: 3px;
  cursor: pointer;
  color: #2b2118;
  transition: all 0.15s;
}
.pc-btn:hover {
  background: #dfd5c2;
}
.pc-btn.jolt {
  background: rgba(184, 59, 38, 0.12);
  border-color: rgba(184, 59, 38, 0.4);
  color: #b83b26;
  font-weight: bold;
}
.pc-btn.jolt:hover {
  background: #b83b26;
  color: #fff;
}
.pc-btn.close {
  background: #3d2b1f;
  color: #dfc888;
}
</style>