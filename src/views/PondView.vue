<script setup lang="ts">
/**
 * 案头洗砚池 · 碧波红鲤与水墨微涟工坊
 * =====================================
 * 仿龙泉青瓷石池洗砚古景。
 * 真实多节脊椎逆运动学 (IK) 锦鲤游动物理、水面波动涟漪、
 * 提砚洗墨流体晕染、投饵聚鱼与荷叶浮萍微动。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

interface FoodPellet {
  id: number
  x: number
  y: number
  life: number
}

interface InkPuff {
  x: number
  y: number
  radius: number
  alpha: number
  vx: number
  vy: number
}

interface KoiFish {
  id: number
  name: string
  colorType: 'kohaku' | 'black' | 'gold' | 'red' | 'silver' | 'sanke'
  x: number
  y: number
  angle: number
  speed: number
  targetSpeed: number
  spine: Array<{ x: number; y: number }>
  wigglePhase: number
  wiggleSpeed: number
  frightTimer: number
}

const KOI_COLORS: Record<string, { body: string; pattern: string; fin: string }> = {
  kohaku: { body: '#fcfaf6', pattern: '#c93b2b', fin: 'rgba(255,255,255,0.7)' },
  black: { body: '#24211e', pattern: '#161311', fin: 'rgba(40,36,32,0.6)' },
  gold: { body: '#d4a34b', pattern: '#f2c668', fin: 'rgba(212,163,75,0.6)' },
  red: { body: '#b83b26', pattern: '#992c19', fin: 'rgba(184,59,38,0.65)' },
  silver: { body: '#e8edf0', pattern: '#cbd5db', fin: 'rgba(232,237,240,0.7)' },
  sanke: { body: '#faf6f0', pattern: '#c93b2b', fin: 'rgba(250,246,240,0.65)' },
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let raf = 0

// 物理状态
const fishes: KoiFish[] = []
const pellets = ref<FoodPellet[]>([])
const inkPuffs: InkPuff[] = []
let ripples: Array<{ x: number; y: number; r: number; alpha: number }> = []

const inkiness = ref<number>(0) // 0 = 清泉碧水，100 = 墨池如漆
const feedCount = ref<number>(0)
const washCount = ref<number>(0)
const isWashing = ref<boolean>(false)

// 鼠标交互
let mouseX = 0
let mouseY = 0
let lastMouseX = 0
let lastMouseY = 0
let isMouseDown = false
function setMouseDown(val: boolean): void {
  isMouseDown = val
}

function initFishes(w: number, h: number): void {
  fishes.length = 0
  const breeds: KoiFish['colorType'][] = ['kohaku', 'black', 'gold', 'red', 'silver', 'sanke']

  for (let i = 0; i < 6; i++) {
    const x = w * 0.3 + Math.random() * w * 0.4
    const y = h * 0.3 + Math.random() * h * 0.4
    const spine: Array<{ x: number; y: number }> = []
    for (let s = 0; s < 10; s++) {
      spine.push({ x: x - s * 6, y })
    }

    fishes.push({
      id: i,
      name: ['丹顶红白', '乌金墨鲤', '黄金锦鲤', '朱砂赤鲤', '白金雪鲤', '三色华鲤'][i]!,
      colorType: breeds[i]!,
      x,
      y,
      angle: Math.random() * Math.PI * 2,
      speed: 1.5,
      targetSpeed: 1.5,
      spine,
      wigglePhase: Math.random() * Math.PI * 2,
      wiggleSpeed: 0.15,
      frightTimer: 0,
    })
  }
}

// 投食
function feedFood(x?: number, y?: number): void {
  const cvs = canvasRef.value
  if (!cvs) return
  const fx = x ?? (cvs.width * 0.3 + Math.random() * cvs.width * 0.4)
  const fy = y ?? (cvs.height * 0.3 + Math.random() * cvs.height * 0.4)

  pellets.value.push({
    id: Date.now() + Math.random(),
    x: fx,
    y: fy,
    life: 1.0,
  })
  feedCount.value++
  addRipple(fx, fy, 4)
  sfx.waterDrop(0.05)
  sfx.haptic(10)
}

// 洗砚入池
function washInkstone(): void {
  if (isWashing.value) return
  isWashing.value = true
  washCount.value++
  sfx.waterPour(0.07)
  sfx.brush(0.04)
  sfx.haptic([15, 30, 20])

  const cvs = canvasRef.value
  const originX = cvs ? cvs.width * 0.5 : 300
  const originY = cvs ? 40 : 40

  // 释放 16 团松烟墨云粒子
  for (let i = 0; i < 18; i++) {
    const angle = Math.PI * 0.5 + (Math.random() - 0.5) * 1.2
    const spd = Math.random() * 1.8 + 0.8
    inkPuffs.push({
      x: originX + (Math.random() - 0.5) * 30,
      y: originY + (Math.random() - 0.5) * 15,
      radius: Math.random() * 20 + 15,
      alpha: 0.8,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
    })
  }

  inkiness.value = Math.min(100, inkiness.value + 40)
  toast('残墨浸入清泉，化作松烟水墨云烟')

  setTimeout(() => {
    isWashing.value = false
  }, 1200)
}

function addRipple(x: number, y: number, r = 5): void {
  ripples.push({ x, y, r, alpha: 0.8 })
  if (ripples.length > 30) ripples.shift()
}

// 主渲染与物理步进循环
function updatePhysics(): void {
  if (!ctx || !canvasRef.value) return
  const cvs = canvasRef.value
  const w = cvs.width
  const h = cvs.height

  // 1. 池底与墨色渐变背景
  const darkRatio = inkiness.value / 100
  // 浅水青绿 #1c2b27 -> 墨水深沉 #0f1311
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.6)
  if (darkRatio < 0.3) {
    bgGrad.addColorStop(0, '#233731')
    bgGrad.addColorStop(1, '#15211e')
  } else {
    bgGrad.addColorStop(0, '#1a2220')
    bgGrad.addColorStop(1, '#0e1210')
  }
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  // 墨色缓缓随泉水净化澄明
  if (inkiness.value > 0) {
    inkiness.value = Math.max(0, inkiness.value - 0.05)
  }

  // 2. 墨云微流体扩散绘制
  for (let i = inkPuffs.length - 1; i >= 0; i--) {
    const puff = inkPuffs[i]!
    puff.x += puff.vx
    puff.y += puff.vy
    puff.radius += 0.4
    puff.alpha -= 0.003
    puff.vx *= 0.985
    puff.vy *= 0.985

    ctx.save()
    ctx.globalAlpha = Math.max(0, puff.alpha)
    const puffGrad = ctx.createRadialGradient(puff.x, puff.y, 2, puff.x, puff.y, puff.radius)
    puffGrad.addColorStop(0, 'rgba(18, 16, 14, 0.9)')
    puffGrad.addColorStop(0.5, 'rgba(28, 24, 20, 0.5)')
    puffGrad.addColorStop(1, 'rgba(38, 34, 30, 0)')
    ctx.fillStyle = puffGrad
    ctx.beginPath()
    ctx.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    if (puff.alpha <= 0) {
      inkPuffs.splice(i, 1)
    }
  }

  // 3. 食饵更新与绘制
  for (let i = pellets.value.length - 1; i >= 0; i--) {
    const p = pellets.value[i]!
    ctx.fillStyle = '#e6b852'
    ctx.beginPath()
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
    ctx.fill()
  }

  // 4. 锦鲤鱼群 AI 与多节脊椎逆运动学 (IK)
  for (let fi = 0; fi < fishes.length; fi++) {
    const fish = fishes[fi]!
    fish.wigglePhase += fish.wiggleSpeed

    // 寻找最近的食物
    let targetX = fish.x + Math.cos(fish.angle) * 80
    let targetY = fish.y + Math.sin(fish.angle) * 80
    let nearestPelletIdx = -1
    let minDist = 260

    for (let pi = 0; pi < pellets.value.length; pi++) {
      const pel = pellets.value[pi]!
      const d = Math.hypot(pel.x - fish.x, pel.y - fish.y)
      if (d < minDist) {
        minDist = d
        nearestPelletIdx = pi
        targetX = pel.x
        targetY = pel.y
      }
    }

    // 吞食食物
    if (nearestPelletIdx !== -1 && minDist < 15) {
      pellets.value.splice(nearestPelletIdx, 1)
      addRipple(fish.x, fish.y, 8)
      sfx.pop()
      fish.targetSpeed = 1.6
    } else if (nearestPelletIdx !== -1) {
      fish.targetSpeed = 2.8 // 加速赶往食物
      fish.wiggleSpeed = 0.28
    } else {
      fish.targetSpeed = 1.4
      fish.wiggleSpeed = 0.14
    }

    // 避开边界与平滑转向
    const margin = 70
    if (fish.x < margin) targetX = w * 0.5
    if (fish.x > w - margin) targetX = w * 0.5
    if (fish.y < margin) targetY = h * 0.5
    if (fish.y > h - margin) targetY = h * 0.5

    // 鼠标惊扰避让 (C-start 爆发逃逸)
    const mDist = Math.hypot(fish.x - mouseX, fish.y - mouseY)
    if (mDist < 90 && isMouseDown) {
      const escapeAngle = Math.atan2(fish.y - mouseY, fish.x - mouseX)
      fish.angle = escapeAngle
      fish.speed = 4.2
      fish.frightTimer = 30
      sfx.fishSplash(0.04)
    }

    if (fish.frightTimer > 0) {
      fish.frightTimer--
    } else {
      const desiredAngle = Math.atan2(targetY - fish.y, targetX - fish.x)
      let diff = desiredAngle - fish.angle
      while (diff < -Math.PI) diff += Math.PI * 2
      while (diff > Math.PI) diff -= Math.PI * 2
      fish.angle += diff * 0.045
      fish.speed += (fish.targetSpeed - fish.speed) * 0.05
    }

    // 头部移动
    fish.x += Math.cos(fish.angle) * fish.speed
    fish.y += Math.sin(fish.angle) * fish.speed

    // 鱼头留下一丝轻微水纹
    if (Math.random() < 0.08) {
      addRipple(fish.x, fish.y, 2)
    }

    // 脊椎逆运动学 (IK) 传递
    fish.spine[0] = { x: fish.x, y: fish.y }
    for (let s = 1; s < fish.spine.length; s++) {
      const prev = fish.spine[s - 1]!
      const cur = fish.spine[s]!
      const segLen = 6.5
      const segAngle = Math.atan2(cur.y - prev.y, cur.x - prev.x)
      // 叠加上身体自然的左右摆动幅度
      const sideSway = Math.sin(fish.wigglePhase - s * 0.4) * (s * 0.35)
      cur.x = prev.x + Math.cos(segAngle) * segLen + Math.sin(segAngle) * sideSway
      cur.y = prev.y + Math.sin(segAngle) * segLen - Math.cos(segAngle) * sideSway
    }

    // 绘制整条鱼
    drawKoi(ctx, fish)
  }

  // 5. 绘制浮萍与荷叶 (随水流浮动)
  drawFlora(ctx, w, h)

  // 6. 水面波动涟漪更新与绘制
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rip = ripples[i]!
    rip.r += 0.8
    rip.alpha -= 0.012

    ctx.save()
    ctx.strokeStyle = `rgba(180, 215, 205, ${Math.max(0, rip.alpha * 0.35)})`
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(rip.x, rip.y, rip.r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()

    if (rip.alpha <= 0) {
      ripples.splice(i, 1)
    }
  }

  raf = requestAnimationFrame(updatePhysics)
}

// 绘制单条锦鲤
function drawKoi(c: CanvasRenderingContext2D, f: KoiFish): void {
  const pal = KOI_COLORS[f.colorType]!
  const spine = f.spine

  c.save()

  // 1. 透明尾鳍与背鳍
  const tailBase = spine[spine.length - 1]!
  const tailPrev = spine[spine.length - 2]!
  const tailAngle = Math.atan2(tailBase.y - tailPrev.y, tailBase.x - tailPrev.x)

  c.save()
  c.translate(tailBase.x, tailBase.y)
  c.rotate(tailAngle)
  c.fillStyle = pal.fin
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(18, -12, 28, -6)
  c.quadraticCurveTo(14, 0, 28, 6)
  c.quadraticCurveTo(18, 12, 0, 0)
  c.fill()
  c.restore()

  // 2. 胸鳍 (在第 2 节脊椎两侧飘动)
  const finJoint = spine[1]!
  const finPrev = spine[0]!
  const finAngle = Math.atan2(finJoint.y - finPrev.y, finJoint.x - finPrev.x)
  const finWiggle = Math.sin(f.wigglePhase * 1.2) * 0.2

  // 左胸鳍
  c.save()
  c.translate(finJoint.x, finJoint.y)
  c.rotate(finAngle + Math.PI * 0.5 + finWiggle)
  c.fillStyle = pal.fin
  c.beginPath()
  c.ellipse(10, 0, 12, 5, 0, 0, Math.PI * 2)
  c.fill()
  c.restore()

  // 右胸鳍
  c.save()
  c.translate(finJoint.x, finJoint.y)
  c.rotate(finAngle - Math.PI * 0.5 - finWiggle)
  c.fillStyle = pal.fin
  c.beginPath()
  c.ellipse(10, 0, 12, 5, 0, 0, Math.PI * 2)
  c.fill()
  c.restore()

  // 3. 鱼身 (由粗到细的连续平滑骨节连缀)
  const bodyRadii = [8, 9, 8.5, 7.5, 6.5, 5.5, 4.5, 3.5, 2.5, 1.8]
  for (let i = spine.length - 1; i >= 0; i--) {
    const pt = spine[i]!
    const r = bodyRadii[i]!
    c.fillStyle = pal.body
    c.beginPath()
    c.arc(pt.x, pt.y, r, 0, Math.PI * 2)
    c.fill()

    // 花纹斑块
    if ((i === 1 || i === 3 || i === 4) && pal.pattern !== pal.body) {
      c.fillStyle = pal.pattern
      c.beginPath()
      c.arc(pt.x, pt.y, r * 0.8, 0, Math.PI * 2)
      c.fill()
    }
  }

  // 4. 鱼眼
  const head = spine[0]!
  const headAngle = f.angle
  c.fillStyle = '#111'
  c.beginPath()
  c.arc(head.x + Math.cos(headAngle + 1.2) * 5, head.y + Math.sin(headAngle + 1.2) * 5, 1.2, 0, Math.PI * 2)
  c.arc(head.x + Math.cos(headAngle - 1.2) * 5, head.y + Math.sin(headAngle - 1.2) * 5, 1.2, 0, Math.PI * 2)
  c.fill()

  c.restore()
}

// 绘制水上荷叶与浮萍
let floraPhase = 0
function drawFlora(c: CanvasRenderingContext2D, w: number, h: number): void {
  floraPhase += 0.015

  // 荷叶 1 (左下)
  const lx = w * 0.18 + Math.sin(floraPhase) * 2
  const ly = h * 0.78 + Math.cos(floraPhase * 0.8) * 2
  drawLotusPad(c, lx, ly, 46, 0.4)

  // 荷叶 2 (右上)
  const rx = w * 0.82 + Math.cos(floraPhase) * 1.5
  const ry = h * 0.22 + Math.sin(floraPhase * 0.9) * 1.5
  drawLotusPad(c, rx, ry, 38, -0.6)

  // 浮萍群 (点缀小绿片)
  const ducks = [
    { x: w * 0.28, y: h * 0.25 },
    { x: w * 0.32, y: h * 0.28 },
    { x: w * 0.74, y: h * 0.68 },
    { x: w * 0.68, y: h * 0.72 },
  ]
  c.fillStyle = '#4a7042'
  for (const d of ducks) {
    c.beginPath()
    c.arc(d.x + Math.sin(floraPhase + d.x) * 2, d.y + Math.cos(floraPhase + d.y) * 2, 4.5, 0, Math.PI * 2)
    c.fill()
  }
}

function drawLotusPad(c: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number): void {
  c.save()
  c.translate(x, y)
  c.rotate(angle)

  // 荷叶面
  c.fillStyle = '#3a6645'
  c.beginPath()
  c.arc(0, 0, r, 0.3, Math.PI * 2 - 0.3)
  c.lineTo(0, 0)
  c.closePath()
  c.fill()

  // 边缘深色
  c.strokeStyle = '#27472f'
  c.lineWidth = 2
  c.stroke()

  // 荷叶筋脉
  c.strokeStyle = '#4e855c'
  c.lineWidth = 1
  for (let i = 0; i < 7; i++) {
    const a = 0.5 + i * 0.75
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85)
    c.stroke()
  }

  c.restore()
}

// 事件监听
function onCanvasClick(e: MouseEvent): void {
  if (!canvasRef.value) return
  const r = canvasRef.value.getBoundingClientRect()
  const cx = e.clientX - r.left
  const cy = e.clientY - r.top
  feedFood(cx, cy)
}

function onCanvasMouseMove(e: MouseEvent): void {
  if (!canvasRef.value) return
  const r = canvasRef.value.getBoundingClientRect()
  mouseX = e.clientX - r.left
  mouseY = e.clientY - r.top

  const spd = Math.hypot(mouseX - lastMouseX, mouseY - lastMouseY)
  if (spd > 4) {
    addRipple(mouseX, mouseY, 3)
  }
  lastMouseX = mouseX
  lastMouseY = mouseY
}

function resizeCanvas(): void {
  if (!canvasRef.value) return
  const box = canvasRef.value.parentElement
  if (!box) return
  canvasRef.value.width = box.clientWidth
  canvasRef.value.height = Math.max(480, box.clientHeight)
  initFishes(canvasRef.value.width, canvasRef.value.height)
}

onMounted(() => {
  if (canvasRef.value) {
    ctx = canvasRef.value.getContext('2d')
    resizeCanvas()
    raf = requestAnimationFrame(updatePhysics)
  }
  window.addEventListener('resize', resizeCanvas)
  sfx.chime(520, 1.4, 0.05)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.removeEventListener('resize', resizeCanvas)
})
</script>

<template>
  <div class="pond-page">
    <div class="pond-container safe-x">
      <!-- 卷首版头 -->
      <header class="pond-header">
        <div class="ph-title-box">
          <span class="ph-seal" aria-hidden="true">洗砚</span>
          <div>
            <h1 class="ph-title">案头洗砚池 · 碧波红鲤与水墨微涟工坊</h1>
            <p class="ph-subtitle">临池学书池水黑 · 游鱼衔墨自通灵 · 宋代龙泉青瓷石池仿真</p>
          </div>
        </div>

        <div class="ph-tools">
          <button class="action-btn wash" :disabled="isWashing" @click="washInkstone">
            {{ isWashing ? '残墨入池中…' : '提砚洗池 (松烟入水)' }}
          </button>
          <button class="action-btn feed" @click="feedFood()">
            撒一把饵料 (投饵逗鱼)
          </button>
        </div>
      </header>

      <!-- 洗砚池主操作区 -->
      <div class="pond-layout">
        <!-- 主石池水体画布 -->
        <main class="pond-basin-wrap card">
          <div class="basin-rim-top">
            <span class="basin-title">龙泉天青石洗砚钵</span>
            <small class="basin-tip">点击池中投饵逗鱼 · 滑动水面荡漾涟漪</small>
            <span class="ink-meter">池墨浓淡：<b>{{ Math.round(inkiness) }}%</b></span>
          </div>

          <div class="canvas-box">
            <canvas
              ref="canvasRef"
              class="pond-canvas"
              @click="onCanvasClick"
              @mousemove="onCanvasMouseMove"
              @mousedown="setMouseDown(true)"
              @mouseup="setMouseDown(false)"
              @mouseleave="setMouseDown(false)"
            ></canvas>
          </div>

          <div class="basin-rim-foot">
            <span class="foot-stat">今日洗砚：<b>{{ washCount }}</b> 次</span>
            <span class="foot-stat">投饵投掷：<b>{{ feedCount }}</b> 次</span>
            <span class="foot-stat">锦鲤安在：<b>6</b> 尾</span>
          </div>
        </main>

        <!-- 右侧：先贤墨池碑记与品鉴 -->
        <aside class="pond-sidebar card">
          <section class="sb-sec">
            <h3 class="sb-title">洗砚池渊源</h3>
            <blockquote class="sb-quote">
              <p class="sq-text">「晋王羲之墨池，在会稽山阴县。羲之尝书此池，水尽黑，岁久池水化为灵液。」</p>
              <cite class="sq-src">—— 《水经注》 · 浙江水</cite>
            </blockquote>
            <p class="sb-desc">
              古人案头常置青瓷洗砚鱼钵，蓄清水数斗，纳朱砂红白锦鲤数尾。
              临池挥毫毕，残墨濯于清池，墨云舒卷如烟，鱼穿墨雾翻尾戏水，为书斋雅集极乐之事。
            </p>
          </section>

          <section class="sb-sec">
            <h3 class="sb-title">池中锦鲤名册</h3>
            <div class="koi-roster">
              <div v-for="f in fishes" :key="f.id" class="koi-row">
                <span class="kr-dot" :class="f.colorType"></span>
                <b class="kr-name">{{ f.name }}</b>
                <span class="kr-act">{{ f.targetSpeed > 2 ? '嗅饵疾游' : '悠游避波' }}</span>
              </div>
            </div>
          </section>

          <section class="sb-sec poem-sec">
            <h3 class="sb-title">观书有感</h3>
            <p class="poem-text">
              半亩方塘一鉴开，<br>
              天光云影共徘徊。<br>
              问渠那得清如许？<br>
              为有源头活水来。
            </p>
            <span class="poem-author">—— 宋 · 朱熹</span>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pond-page {
  min-height: 100vh;
  padding: var(--sp-4) 0 var(--sp-8);
  background: var(--bg, #f4eee2);
  color: var(--fg, #221c16);
  font-family: var(--serif, serif);
}

.pond-container {
  max-width: 1200px;
  margin: 0 auto;
}

.pond-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.15));
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-4);
  flex-wrap: wrap;
  gap: var(--sp-3);
}

.ph-title-box {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.ph-seal {
  font-family: var(--display, serif);
  background: var(--gold, #b83b26);
  color: #fff;
  font-size: 1.1rem;
  padding: 4px 8px;
  border-radius: 3px;
  box-shadow: inset 0 0 4px rgba(0,0,0,0.3);
}

.ph-title {
  margin: 0;
  font-family: var(--display, serif);
  font-size: var(--fs-display, 1.8rem);
  color: var(--fg, #221c16);
}

.ph-subtitle {
  margin: 2px 0 0;
  font-size: var(--fs-note, 0.85rem);
  color: var(--dim, #665b4f);
}

.ph-tools {
  display: flex;
  gap: var(--sp-2);
}

.action-btn {
  font-family: var(--display, serif);
  font-size: 0.88rem;
  padding: 6px 14px;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.action-btn.wash {
  background: #1c2220;
  color: #e2ddd5;
  border: 1px solid #3c4a45;
}
.action-btn.wash:hover:not(:disabled) {
  background: #2b3834;
  border-color: #617b73;
}
.action-btn.feed {
  background: var(--gold, #b83b26);
  color: #fff;
  border: 1px solid var(--gold, #b83b26);
}
.action-btn.feed:hover {
  background: #a02f1c;
}

/* 布局 */
.pond-layout {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: var(--sp-4);
  align-items: start;
}
@media (max-width: 900px) {
  .pond-layout {
    grid-template-columns: 1fr;
  }
}

/* 石池 */
.pond-basin-wrap {
  padding: var(--sp-3);
  background: #141c19;
  border: 4px solid #23312c;
  box-shadow: 0 16px 36px rgba(0,0,0,0.35), inset 0 0 30px rgba(0,0,0,0.8);
  border-radius: 4px;
  color: #c9ded7;
}

.basin-rim-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-bottom: 1px solid #283933;
  padding-bottom: 8px;
  margin-bottom: var(--sp-3);
}
.basin-title {
  font-family: var(--display, serif);
  font-size: 1.05rem;
  color: #e5f2ee;
  letter-spacing: 0.08em;
}
.basin-tip {
  font-size: 0.78rem;
  color: #8da69e;
}
.ink-meter {
  font-size: 0.78rem;
  color: #8da69e;
}
.ink-meter b {
  color: #d4a34b;
}

.canvas-box {
  position: relative;
  width: 100%;
  height: 480px;
  overflow: hidden;
  border-radius: 3px;
  box-shadow: inset 0 0 20px rgba(0,0,0,0.6);
}
.pond-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: pointer;
}

.basin-rim-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid #283933;
  margin-top: var(--sp-3);
  padding-top: 8px;
  font-size: 0.78rem;
  color: #8da69e;
}
.basin-rim-foot b {
  color: #e5f2ee;
}

/* 侧边栏 */
.pond-sidebar {
  padding: var(--sp-4);
  background: var(--panel, #fff);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.sb-sec {
  border-bottom: 1px dashed var(--line, rgba(0,0,0,0.12));
  padding-bottom: var(--sp-3);
}
.sb-sec:last-child {
  border-bottom: none;
}

.sb-title {
  margin: 0 0 var(--sp-2);
  font-family: var(--display, serif);
  font-size: 0.95rem;
  color: var(--gold, #b83b26);
}

.sb-quote {
  margin: 0 0 var(--sp-2);
  padding: var(--sp-2) var(--sp-3);
  background: var(--panel-2, rgba(0,0,0,0.03));
  border-left: var(--rule-head, 3px) solid var(--gold, #b83b26);
}
.sq-text {
  margin: 0 0 4px;
  font-family: var(--display, serif);
  font-size: 0.88rem;
  color: var(--fg, #221c16);
  line-height: 1.5;
}
.sq-src {
  font-size: 0.74rem;
  color: var(--dim, #665b4f);
  font-style: normal;
}
.sb-desc {
  font-size: 0.84rem;
  color: var(--dim, #665b4f);
  line-height: 1.6;
  margin: 0;
}

.koi-roster {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.koi-row {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--panel-2, rgba(0,0,0,0.02));
  border: 1px solid var(--line, rgba(0,0,0,0.1));
  padding: 4px 8px;
  border-radius: 2px;
}
.kr-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.kr-dot.kohaku { background: #c93b2b; border: 1px solid #fff; }
.kr-dot.black { background: #222; }
.kr-dot.gold { background: #d4a34b; }
.kr-dot.red { background: #b83b26; }
.kr-dot.silver { background: #cbd5db; }
.kr-dot.sanke { background: #c93b2b; }

.kr-name {
  font-size: 0.82rem;
  font-family: var(--display, serif);
  color: var(--fg, #221c16);
}
.kr-act {
  font-size: 0.7rem;
  color: var(--dim, #665b4f);
  margin-left: auto;
}

.poem-sec {
  text-align: center;
}
.poem-text {
  font-family: var(--display, serif);
  font-size: 0.95rem;
  line-height: 1.8;
  color: var(--fg, #221c16);
  margin: 0 0 6px;
}
.poem-author {
  font-size: 0.76rem;
  color: var(--dim, #665b4f);
}
</style>\n