<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// ==============================
// 1. 八阵图型与阵营
// ==============================
type FormationType = 'tian' | 'di' | 'feng' | 'yun' | 'long' | 'hu' | 'niao' | 'she'
const currentFormation = ref<FormationType>('tian')

const FORMATIONS: Array<{ id: FormationType; name: string; tag: string; desc: string }> = [
  { id: 'tian', name: '天覆阵', tag: '外方内圆', desc: '天阵十六，外方内圆，四为风后，其象冲天。为诸阵之冠首。' },
  { id: 'di', name: '地载阵', tag: '其形正方', desc: '地阵十二，其形正方，云从龙翔，地载其量。厚重沉稳，守御无偏。' },
  { id: 'feng', name: '风扬阵', tag: '风无正形', desc: '风无正形，附之于天，变而为蛇，旋转飞动。虚实莫测。' },
  { id: 'yun', name: '云垂阵', tag: '云附于天', desc: '云附于天，始变垂翼，大鹏展翅，舒卷从风。聚散随心。' },
  { id: 'long', name: '龙飞阵', tag: '飞龙在天', desc: '天地后冲，龙飞阵也。曲折穿行，潜龙腾渊，首尾相击。' },
  { id: 'hu', name: '虎翼阵', tag: '伏虎踞地', desc: '前冲后卫，虎翼阵也。伏虎啸风，两翼张合，前后环伺。' },
  { id: 'niao', name: '鸟翔阵', tag: '突刺雁行', desc: '突击锐意，鸟翔阵也。雁行矢列，锋锐莫当，如鸷鸟掠空。' },
  { id: 'she', name: '蛇蟠阵', tag: '常山之蛇', desc: '首尾相顾，蛇蟠阵也。击首则尾应，击尾则首应，击中则首尾皆应。' },
]

// 战骑阵营选择
type ArmyFaction = 'shuhan' | 'dongwu' | 'caowei'
const currentFaction = ref<ArmyFaction>('dongwu')

// 迷障风暴状态
const isStormActive = ref<boolean>(false)
let stormTimer: number | null = null

// ==============================
// 2. 六十四堆玄武岩巨石 (Megaliths)
// ==============================
interface RockPile {
  id: number
  x: number // 当前沙盘坐标
  y: number
  targetX: number // 阵形目标坐标
  targetY: number
  radius: number
  isDragging: boolean
}

const rocks = ref<RockPile[]>([])
const numRocks = 64
const canvasWidth = 720
const canvasHeight = 440

// 初始化 64 堆巨石
function initRocks(): void {
  const newRocks: RockPile[] = []
  for (let i = 0; i < numRocks; i++) {
    newRocks.push({
      id: i,
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      radius: 12 + (i % 3) * 2,
      isDragging: false,
    })
  }
  rocks.value = newRocks
  applyFormationLayout(currentFormation.value, true)
}

// 八大阵形目标点计算
function applyFormationLayout(f: FormationType, instant = false): void {
  const cx = canvasWidth / 2
  const cy = canvasHeight / 2
  const rList = rocks.value

  for (let i = 0; i < numRocks; i++) {
    let tx = cx
    let ty = cy

    if (f === 'tian') {
      // 天覆阵：外方内圆。前32石成圆，后32石成外方
      if (i < 32) {
        const a = (i / 32) * Math.PI * 2
        tx = cx + Math.cos(a) * 115
        ty = cy + Math.sin(a) * 115
      } else {
        const side = (i - 32) % 4
        const pos = ((i - 32) / 32) * 2 - 1
        const R = 180
        if (side === 0) { tx = cx + pos * R; ty = cy - R }
        else if (side === 1) { tx = cx + R; ty = cy + pos * R }
        else if (side === 2) { tx = cx - pos * R; ty = cy + R }
        else { tx = cx - R; ty = cy - pos * R }
      }
    } else if (f === 'di') {
      // 地载阵：8x8 方阵网格
      const row = Math.floor(i / 8)
      const col = i % 8
      tx = cx + (col - 3.5) * 42
      ty = cy + (row - 3.5) * 42
    } else if (f === 'feng') {
      // 风扬阵：对角旋风 S 形轮
      const arm = i % 4
      const dist = (Math.floor(i / 4) + 1) * 11
      const a = (arm * Math.PI / 2) + dist * 0.08
      tx = cx + Math.cos(a) * (dist * 1.8 + 20)
      ty = cy + Math.sin(a) * (dist * 1.8 + 20)
    } else if (f === 'yun') {
      // 云垂阵：中央聚核，两翼大鹏垂翼
      if (i < 20) {
        const a = (i / 20) * Math.PI * 2
        tx = cx + Math.cos(a) * 55
        ty = cy + Math.sin(a) * 55
      } else {
        const wing = (i % 2 === 0) ? 1 : -1
        const idx = Math.floor((i - 20) / 2)
        tx = cx + wing * (80 + idx * 11)
        ty = cy + Math.sin(idx * 0.3) * 70 + (idx * 4) - 40
      }
    } else if (f === 'long') {
      // 龙飞阵：飞龙蜿蜒曲线
      const t = (i / numRocks) * Math.PI * 4
      tx = cx + Math.cos(t * 0.5) * 220 * (i / numRocks)
      ty = cy + Math.sin(t) * 90
    } else if (f === 'hu') {
      // 虎翼阵：伏虎两翼张合
      const side = (i % 2 === 0) ? -1 : 1
      const rank = Math.floor(i / 2)
      tx = cx + side * (50 + rank * 6)
      ty = cy + (rank - 16) * 11
    } else if (f === 'niao') {
      // 鸟翔阵：双 V 雁行
      const side = (i % 2 === 0) ? -1 : 1
      const d = Math.floor(i / 2)
      tx = cx + side * d * 8
      ty = cy - 100 + d * 7
    } else {
      // 蛇蟠阵：同心双层蟠屈圆
      const ring = (i < 32) ? 1 : 2
      const totalInRing = 32
      const a = ((i % 32) / totalInRing) * Math.PI * 2
      const R = ring === 1 ? 80 : 155
      tx = cx + Math.cos(a) * R
      ty = cy + Math.sin(a) * R
    }

    // 赋值目标坐标
    if (rList[i]) {
      rList[i]!.targetX = tx
      rList[i]!.targetY = ty
      if (instant) {
        rList[i]!.x = tx
        rList[i]!.y = ty
      }
    }
  }
}

watch(currentFormation, (newF) => {
  applyFormationLayout(newF, false)
  sfx.warDrums(0.08)
})

// ==============================
// 3. 群集流体士兵系统 (Boids Swarm)
// ==============================
interface Boid {
  x: number
  y: number
  vx: number
  vy: number
  speed: number
  color: string
}

const boids: Boid[] = []
const numBoids = 180

function initBoids(): void {
  boids.length = 0
  const colorMap = {
    shuhan: '#b83b26', // 蜀汉朱砂
    dongwu: '#3d7265', // 东吴沧浪碧
    caowei: '#2a241e', // 曹魏玄黑
  }

  for (let i = 0; i < numBoids; i++) {
    const angle = Math.random() * Math.PI * 2
    boids.push({
      x: canvasWidth / 2 + (Math.random() - 0.5) * 360,
      y: canvasHeight / 2 + (Math.random() - 0.5) * 260,
      vx: Math.cos(angle) * 1.5,
      vy: Math.sin(angle) * 1.5,
      speed: 1.2 + Math.random() * 0.8,
      color: colorMap[currentFaction.value],
    })
  }
}

watch(currentFaction, (newFac) => {
  const colorMap = {
    shuhan: '#b83b26',
    dongwu: '#3d7265',
    caowei: '#2a241e',
  }
  boids.forEach(b => b.color = colorMap[newFac])
  sfx.weaponClash(0.06)
})

// 飞沙微粒系统
interface SandParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
}
const sandParticles: SandParticle[] = []

function spawnSandParticles(): void {
  if (!isStormActive.value && sandParticles.length > 30) return
  if (sandParticles.length < 120) {
    sandParticles.push({
      x: Math.random() * canvasWidth,
      y: Math.random() * canvasHeight,
      vx: (Math.random() - 0.5) * 12 + 6, // 强风向右狂吹
      vy: (Math.random() - 0.5) * 8,
      size: 1.5 + Math.random() * 3,
      alpha: 0.2 + Math.random() * 0.5,
    })
  }
}

// ==============================
// 4. 物理步进与 60fps 渲染
// ==============================
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null

// 鼠标气流风压场
let mouseX = -100
let mouseY = -100
let mouseVx = 0
let mouseVy = 0
let lastMouseX = -100
let lastMouseY = -100

function updatePhysics(): void {
  // 1. 巨石插值移动
  for (const rock of rocks.value) {
    if (!rock.isDragging) {
      rock.x += (rock.targetX - rock.x) * 0.08
      rock.y += (rock.targetY - rock.y) * 0.08
    }
  }

  // 2. 骑兵群集动力学 (Boids)
  const margin = 24
  for (let i = 0; i < boids.length; i++) {
    const b = boids[i]!
    let sepX = 0, sepY = 0, sepCount = 0
    let aliX = 0, aliY = 0, aliCount = 0
    let cohX = 0, cohY = 0, cohCount = 0

    // 邻居交互
    for (let j = 0; j < boids.length; j++) {
      if (i === j) continue
      const other = boids[j]!
      const dx = other.x - b.x
      const dy = other.y - b.y
      const dist = Math.hypot(dx, dy)

      if (dist < 18) {
        sepX -= dx / (dist + 0.1)
        sepY -= dy / (dist + 0.1)
        sepCount++
      } else if (dist < 55) {
        aliX += other.vx
        aliY += other.vy
        aliCount++
        cohX += other.x
        cohY += other.y
        cohCount++
      }
    }

    if (sepCount > 0) {
      b.vx += sepX * 0.25
      b.vy += sepY * 0.25
    }
    if (aliCount > 0) {
      b.vx += (aliX / aliCount - b.vx) * 0.04
      b.vy += (aliY / aliCount - b.vy) * 0.04
    }
    if (cohCount > 0) {
      const targetCohX = cohX / cohCount - b.x
      const targetCohY = cohY / cohCount - b.y
      b.vx += targetCohX * 0.008
      b.vy += targetCohY * 0.008
    }

    // 巨石避障排斥 (Megalith Obstacle Avoidance)
    for (const rock of rocks.value) {
      const rdx = rock.x - b.x
      const rdy = rock.y - b.y
      const rDist = Math.hypot(rdx, rdy)
      const avoidRadius = rock.radius + 18

      if (rDist < avoidRadius) {
        // 避障排斥力 + 绕行切线力
        const push = (avoidRadius - rDist) / avoidRadius
        b.vx -= (rdx / rDist) * push * 1.8
        b.vy -= (rdy / rDist) * push * 1.8
        // 切线侧向滑行
        b.vx += (-rdy / rDist) * push * 0.8
        b.vy += (rdx / rDist) * push * 0.8
      }
    }

    // 鼠标气流风压驱赶
    const mdx = mouseX - b.x
    const mdy = mouseY - b.y
    const mDist = Math.hypot(mdx, mdy)
    if (mDist < 75) {
      const force = (75 - mDist) / 75
      b.vx -= (mdx / mDist) * force * 3 + mouseVx * 0.3
      b.vy -= (mdy / mDist) * force * 3 + mouseVy * 0.3
    }

    // 狂风风暴推力
    if (isStormActive.value) {
      b.vx += 0.4
      b.vy += (Math.random() - 0.5) * 0.3
    }

    // 限速与归一化
    const currentSpeed = Math.hypot(b.vx, b.vy)
    const maxSpeed = isStormActive.value ? 4.5 : 2.4
    if (currentSpeed > maxSpeed) {
      b.vx = (b.vx / currentSpeed) * maxSpeed
      b.vy = (b.vy / currentSpeed) * maxSpeed
    } else if (currentSpeed < 0.8) {
      b.vx = (b.vx / (currentSpeed + 0.01)) * 0.8
      b.vy = (b.vy / (currentSpeed + 0.01)) * 0.8
    }

    // 步进
    b.x += b.vx
    b.y += b.vy

    // 边界软回弹
    if (b.x < margin) { b.x = margin; b.vx = Math.abs(b.vx) }
    if (b.x > canvasWidth - margin) { b.x = canvasWidth - margin; b.vx = -Math.abs(b.vx) }
    if (b.y < margin) { b.y = margin; b.vy = Math.abs(b.vy) }
    if (b.y > canvasHeight - margin) { b.y = canvasHeight - margin; b.vy = -Math.abs(b.vy) }
  }

  // 3. 飞沙走石更新
  spawnSandParticles()
  for (let i = sandParticles.length - 1; i >= 0; i--) {
    const sp = sandParticles[i]!
    sp.x += sp.vx
    sp.y += sp.vy
    sp.alpha -= 0.008
    if (sp.x > canvasWidth || sp.x < 0 || sp.y > canvasHeight || sp.alpha <= 0) {
      sandParticles.splice(i, 1)
    }
  }
}

function renderLoop(): void {
  updatePhysics()
  drawScene()
  animId = requestAnimationFrame(renderLoop)
}

function drawScene(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  // 1. 鱼复浦江滩背景底色 (江渚沙石与晨昏水墨淡晕)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h)
  bgGrad.addColorStop(0, '#eae2d3')
  bgGrad.addColorStop(0.5, '#e0d5c1')
  bgGrad.addColorStop(1, '#cbbeaa')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  // 长江水纹淡波 (鱼复江边)
  ctx.strokeStyle = 'rgba(70, 110, 120, 0.12)'
  ctx.lineWidth = 1.5
  for (let y = 10; y < h; y += 36) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 6, w, y)
    ctx.stroke()
  }

  // 奇门八门坐标方位指引线
  drawEightGates(ctx, w / 2, h / 2)

  // 2. 绘制 64 堆玄武岩巨石 (带阴影与古拙石纹)
  for (const rock of rocks.value) {
    drawMegalith(ctx, rock)
  }

  // 3. 绘制骑兵流体粒子 (战旗微剪影与航向示踪)
  for (const b of boids) {
    drawSoldier(ctx, b)
  }

  // 4. 绘制飞沙走石风暴粒子
  for (const sp of sandParticles) {
    ctx.fillStyle = `rgba(180, 140, 90, ${sp.alpha})`
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2)
    ctx.fill()
  }

  // 5. 风暴迷瘴蒙版
  if (isStormActive.value) {
    ctx.fillStyle = 'rgba(40, 30, 20, 0.15)'
    ctx.fillRect(0, 0, w, h)
  }
}

// 绘制单堆玄武岩巨石
function drawMegalith(ctx: CanvasRenderingContext2D, r: RockPile): void {
  ctx.save()
  ctx.translate(r.x, r.y)

  // 底部阴影
  ctx.fillStyle = 'rgba(20, 15, 10, 0.28)'
  ctx.beginPath()
  ctx.ellipse(2, r.radius * 0.7, r.radius * 1.1, r.radius * 0.45, 0, 0, Math.PI * 2)
  ctx.fill()

  // 玄武岩石堆 (多边块石重叠)
  ctx.fillStyle = r.isDragging ? '#75583f' : '#453527'
  ctx.strokeStyle = '#1e1610'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  const sides = 6
  for (let i = 0; i < sides; i++) {
    const a = (i * Math.PI * 2) / sides
    const rad = r.radius * (0.8 + ((i * 37) % 5) * 0.08)
    const px = Math.cos(a) * rad
    const py = Math.sin(a) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 顶部青苔与高光石面
  ctx.fillStyle = 'rgba(100, 125, 90, 0.35)'
  ctx.beginPath()
  ctx.arc(-2, -3, r.radius * 0.45, 0, Math.PI * 2)
  ctx.fill()

  // 若正在拖拽则绘制朱砂悬浮光圈
  if (r.isDragging) {
    ctx.strokeStyle = '#b83b26'
    ctx.lineWidth = 2
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    ctx.arc(0, 0, r.radius + 6, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

// 绘制单名士兵骑兵
function drawSoldier(ctx: CanvasRenderingContext2D, b: Boid): void {
  ctx.save()
  ctx.translate(b.x, b.y)
  const angle = Math.atan2(b.vy, b.vx)
  ctx.rotate(angle)

  // 战马身躯与箭头示踪
  ctx.fillStyle = b.color
  ctx.beginPath()
  ctx.moveTo(7, 0)
  ctx.lineTo(-5, -4)
  ctx.lineTo(-2, 0)
  ctx.lineTo(-5, 4)
  ctx.closePath()
  ctx.fill()

  // 战旗缨枪
  ctx.strokeStyle = '#c29b38'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-2, 0)
  ctx.lineTo(-8, 0)
  ctx.stroke()

  ctx.restore()
}

// 绘制奇门遁甲八门方位
function drawEightGates(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  const gates = [
    { name: '生门 (艮)', a: -Math.PI * 0.75, type: 'safe' },
    { name: '死门 (坤)', a: Math.PI * 0.25, type: 'danger' },
    { name: '开门 (乾)', a: -Math.PI * 0.25, type: 'safe' },
    { name: '休门 (坎)', a: -Math.PI * 0.5, type: 'safe' },
    { name: '伤门 (震)', a: 0, type: 'danger' },
    { name: '杜门 (巽)', a: Math.PI * 0.75, type: 'danger' },
    { name: '景门 (离)', a: Math.PI * 0.5, type: 'safe' },
    { name: '惊门 (兑)', a: Math.PI, type: 'danger' },
  ]

  ctx.font = '11px STKaiti, serif'
  const R = 205
  for (const g of gates) {
    const gx = cx + Math.cos(g.a) * R
    const gy = cy + Math.sin(g.a) * R
    ctx.fillStyle = g.type === 'safe' ? '#2e683e' : '#a82c1b'
    ctx.textAlign = 'center'
    ctx.fillText(g.name, gx, gy + 4)
  }
}

// ==============================
// 5. 拖拽巨石与气流交互
// ==============================
let draggedRock: RockPile | null = null

function onPointerDown(e: MouseEvent): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const mx = ((e.clientX - rect.left) / rect.width) * canvas.width
  const my = ((e.clientY - rect.top) / rect.height) * canvas.height

  // 检测是否点中某块巨石
  for (const rock of rocks.value) {
    const dist = Math.hypot(mx - rock.x, my - rock.y)
    if (dist < rock.radius + 6) {
      draggedRock = rock
      rock.isDragging = true
      sfx.stoneClack(0.06)
      sfx.haptic(16)
      break
    }
  }
}

function onPointerMove(e: MouseEvent): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const mx = ((e.clientX - rect.left) / rect.width) * canvas.width
  const my = ((e.clientY - rect.top) / rect.height) * canvas.height

  // 记录风速
  if (lastMouseX > 0) {
    mouseVx = mx - lastMouseX
    mouseVy = my - lastMouseY
    if (Math.hypot(mouseVx, mouseVy) > 18) {
      sfx.sandWindWhoosh(0.03)
    }
  }
  lastMouseX = mx
  lastMouseY = my
  mouseX = mx
  mouseY = my

  if (draggedRock) {
    draggedRock.x = mx
    draggedRock.y = my
    draggedRock.targetX = mx
    draggedRock.targetY = my
  }
}

function onPointerUp(): void {
  if (draggedRock) {
    draggedRock.isDragging = false
    sfx.stoneThud(0.07)
    sfx.haptic(22)
    draggedRock = null
  }
}

// 触发飞沙走石狂风
function triggerStorm(): void {
  isStormActive.value = true
  sfx.sandWindWhoosh(0.08)
  sfx.warDrums(0.09)
  sfx.haptic([20, 30, 40])
  if (stormTimer !== null) clearTimeout(stormTimer)
  stormTimer = window.setTimeout(() => {
    isStormActive.value = false
  }, 4500)
}

function switchFormation(f: FormationType): void {
  currentFormation.value = f
}

onMounted(() => {
  sfx.warDrums(0.08)
  initRocks()
  initBoids()
  animId = requestAnimationFrame(renderLoop)
})

onBeforeUnmount(() => {
  if (animId) cancelAnimationFrame(animId)
  if (stormTimer) clearTimeout(stormTimer)
})
</script>

<template>
  <div class="bazhen-page">
    <!-- 顶栏标题与杜甫名篇引言 -->
    <header class="bazhen-header">
      <div class="header-inner">
        <button class="back-btn" @click="router.push('/duobaoge')">
          ← 返回案头多宝阁
        </button>
        <div class="title-wrap">
          <span class="sub-badge">天工兵机 · 奇门八卦与群集微动力学</span>
          <h1 class="main-title">诸葛孔明八阵图工坊</h1>
          <p class="cite-text">
            杜甫《八阵图》：“功盖三分国，名成八阵图。江流石不转，遗恨失吞吴。” ｜ 《三国志》：“推演兵法，作八阵图，咸得其要云。”
          </p>
        </div>

        <!-- 阵营切换 -->
        <div class="faction-toggles">
          <span class="fac-label">沙盘斥候兵种：</span>
          <button
            class="fac-btn"
            :class="{ active: currentFaction === 'shuhan' }"
            @click="currentFaction = 'shuhan'"
          >
            蜀汉赤帜军 (朱红)
          </button>
          <button
            class="fac-btn"
            :class="{ active: currentFaction === 'dongwu' }"
            @click="currentFaction = 'dongwu'"
          >
            东吴水师骑 (青碧)
          </button>
          <button
            class="fac-btn"
            :class="{ active: currentFaction === 'caowei' }"
            @click="currentFaction = 'caowei'"
          >
            曹魏虎豹骑 (玄黑)
          </button>
        </div>
      </div>
    </header>

    <!-- 主工坊工作台 -->
    <main class="bazhen-main">
      <div class="workbench-grid">
        <!-- 左侧：60fps 鱼复浦八阵图沙盘画布 -->
        <div class="canvas-card">
          <div class="card-bar">
            <span class="bar-title">鱼复江滩六十四石垒沙盘 (可直接鼠标拖拽巨石 ｜ 快速移动激起风力阻滞)</span>
            <div class="bar-actions">
              <button
                class="storm-btn"
                :class="{ active: isStormActive }"
                @click="triggerStorm"
              >
                🌪️ 呼风引沙 · 飞沙走石
              </button>
            </div>
          </div>

          <canvas
            ref="canvasRef"
            width="720"
            height="440"
            class="bazhen-canvas"
            @mousedown="onPointerDown"
            @mousemove="onPointerMove"
            @mouseup="onPointerUp"
          ></canvas>
        </div>

        <!-- 右侧：八大阵形推演与群集控制面板 -->
        <div class="control-sidebar">
          <!-- 八大阵形切换 -->
          <div class="card-section">
            <h3 class="sec-title">八阵图式一键演练</h3>
            <div class="formation-grid">
              <button
                v-for="fmt in FORMATIONS"
                :key="fmt.id"
                class="fmt-btn"
                :class="{ active: currentFormation === fmt.id }"
                @click="switchFormation(fmt.id)"
              >
                <strong>{{ fmt.name }}</strong>
                <small>{{ fmt.tag }}</small>
              </button>
            </div>
          </div>

          <!-- 当前阵式兵法精义 -->
          <div class="card-section info-card">
            <h3 class="sec-title">阵式兵法释读</h3>
            <p class="fmt-desc">
              {{ FORMATIONS.find(f => f.id === currentFormation)?.desc }}
            </p>
            <div class="boids-metric">
              <div class="b-row">
                <span>江滩巨石堆数：</span>
                <strong>64 堆玄武岩</strong>
              </div>
              <div class="b-row">
                <span>游弋斥候战骑：</span>
                <strong>180 骑流体粒子 (Boids)</strong>
              </div>
              <div class="b-row">
                <span>微物理避障法则：</span>
                <strong>前瞻射线反相切线偏航</strong>
              </div>
            </div>
          </div>

          <!-- 奇门生克指示 -->
          <div class="card-section gate-card">
            <h3 class="sec-title">奇门八门生克诀</h3>
            <div class="gates-badge-row">
              <span class="gb-pill safe">生门 · 艮</span>
              <span class="gb-pill safe">开门 · 乾</span>
              <span class="gb-pill safe">休门 · 坎</span>
              <span class="gb-pill safe">景门 · 离</span>
              <span class="gb-pill danger">死门 · 坤</span>
              <span class="gb-pill danger">杜门 · 巽</span>
              <span class="gb-pill danger">伤门 · 震</span>
              <span class="gb-pill danger">惊门 · 兑</span>
            </div>
            <p class="gate-tip">
              从生、开、休三吉门入则通顺；从死、伤、惊五凶门入则石阵闭锁，迷障四起。
            </p>
          </div>
        </div>
      </div>

      <!-- 底部《李卫公问对》与《三国志》考据卷轴 -->
      <footer class="history-scroll">
        <div class="scroll-inner">
          <div class="scroll-col">
            <h4>唐太宗李世民与李靖《李卫公问对》</h4>
            <p>
              “太宗曰：‘诸葛亮八阵，何法也？’靖曰：‘大将居中，四面各八阵，大阵包小阵，大营包小营，偶落钩连，循环无端，实太公《六韬》、孙武兵机之集大成者。’”
            </p>
          </div>
          <div class="scroll-col">
            <h4>群集动力学与自然计算</h4>
            <p>
              八阵图士兵穿行与巨石围困，实为现代计算机图形学“群集模拟 (Boids flocking)”与流体网格避障之千年前先声。通过分离、对齐、凝聚与障碍斥力，涌现出宏大复杂的军阵流体之美。
            </p>
          </div>
        </div>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.bazhen-page {
  min-height: 100vh;
  background-color: var(--paper, #f7f3ec);
  color: var(--ink, #2a241e);
  font-family: var(--font-body, serif);
  display: flex;
  flex-direction: column;
}

/* 顶栏 */
.bazhen-header {
  border-bottom: 2px solid var(--border-color, #ded7cb);
  background: rgba(247, 243, 236, 0.95);
  backdrop-filter: blur(8px);
  padding: 1.2rem 2rem;
}
.header-inner {
  max-width: 1240px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.back-btn {
  align-self: flex-start;
  background: none;
  border: 1px solid var(--border-color, #c8beaf);
  color: var(--ink-faint, #6f6353);
  font-family: var(--display, serif);
  font-size: 0.85rem;
  padding: 4px 12px;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s;
}
.back-btn:hover {
  border-color: var(--gold, #b83b26);
  color: var(--gold, #b83b26);
}
.title-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.sub-badge {
  font-size: 0.8rem;
  color: var(--gold, #b83b26);
  letter-spacing: 0.12em;
  font-family: var(--display, serif);
}
.main-title {
  font-size: 1.85rem;
  font-family: var(--display, serif);
  font-weight: 700;
  margin: 0;
  letter-spacing: 0.06em;
}
.cite-text {
  font-size: 0.88rem;
  color: var(--ink-faint, #6f6353);
  margin: 0;
  font-style: italic;
}
.faction-toggles {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}
.fac-label {
  font-size: 0.88rem;
  color: var(--ink, #2a241e);
  font-family: var(--display, serif);
}
.fac-btn {
  background: #ede6da;
  border: 1px solid #c8beaf;
  font-family: var(--display, serif);
  font-size: 0.85rem;
  padding: 5px 12px;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s;
}
.fac-btn.active {
  background: #3a281c;
  color: #fff;
  border-color: #22160f;
}

/* 主面板 */
.bazhen-main {
  max-width: 1240px;
  margin: 1.5rem auto;
  padding: 0 1.5rem;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
}
.workbench-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 1.25rem;
}
.canvas-card {
  background: #fff;
  border: 1px solid var(--border-color, #ded7cb);
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(40, 32, 24, 0.05);
}
.card-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 14px;
  background: #f3eee6;
  border-bottom: 1px solid #ded7cb;
  font-size: 0.82rem;
  font-family: var(--display, serif);
}
.bar-title {
  font-weight: 600;
  color: var(--ink, #2a241e);
}
.storm-btn {
  background: #ede6da;
  border: 1px solid #c8beaf;
  padding: 4px 10px;
  font-family: var(--display, serif);
  font-size: 0.8rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s;
}
.storm-btn.active {
  background: #b83b26;
  color: #fff;
  border-color: #962817;
  animation: pulse-storm 0.8s infinite alternate;
}
@keyframes pulse-storm {
  0% { transform: scale(1); }
  100% { transform: scale(1.06); }
}
.bazhen-canvas {
  width: 100%;
  height: auto;
  display: block;
  cursor: grab;
}
.bazhen-canvas:active {
  cursor: grabbing;
}

/* 控制侧栏 */
.control-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.card-section {
  background: #fff;
  border: 1px solid var(--border-color, #ded7cb);
  padding: 14px 16px;
  border-radius: 3px;
}
.sec-title {
  font-size: 0.95rem;
  font-family: var(--display, serif);
  font-weight: 600;
  margin: 0 0 10px 0;
  color: var(--ink, #2a241e);
}
.formation-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.fmt-btn {
  background: #ede6da;
  border: 1px solid #c8beaf;
  padding: 8px 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;
}
.fmt-btn strong {
  font-size: 0.85rem;
  font-family: var(--display, serif);
}
.fmt-btn small {
  font-size: 0.68rem;
  color: #7a6e5d;
}
.fmt-btn.active {
  background: #b83b26;
  color: #fff;
  border-color: #962817;
}
.fmt-btn.active small {
  color: #fff;
}

.fmt-desc {
  font-size: 0.85rem;
  line-height: 1.6;
  color: #4a3e31;
  margin: 0 0 10px 0;
}
.boids-metric {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.82rem;
  border-top: 1px dashed #ded7cb;
  padding-top: 8px;
}
.b-row {
  display: flex;
  justify-content: space-between;
}
.b-row strong {
  color: #b83b26;
}

.gates-badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.gb-pill {
  padding: 3px 8px;
  border-radius: 2px;
  font-size: 0.75rem;
  font-family: var(--display, serif);
}
.gb-pill.safe {
  background: #e1ede3;
  color: #2e683e;
  border: 1px solid #b3d1b8;
}
.gb-pill.danger {
  background: #fae8e6;
  color: #b83b26;
  border: 1px solid #e8b6b0;
}
.gate-tip {
  margin: 0;
  font-size: 0.78rem;
  color: #8a7a68;
  line-height: 1.5;
}

/* 考据卷轴 */
.history-scroll {
  background: #f2ece1;
  border: 1px solid #ded7cb;
  border-radius: 4px;
  padding: 1.25rem 1.5rem;
}
.scroll-inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}
.scroll-col h4 {
  margin: 0 0 8px 0;
  font-size: 0.95rem;
  color: #b83b26;
  font-family: var(--display, serif);
}
.scroll-col p {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.6;
  color: #4e4235;
}

@media (max-width: 960px) {
  .workbench-grid, .scroll-inner {
    grid-template-columns: 1fr;
  }
}
</style>
