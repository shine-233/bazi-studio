<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// 投壶型号
interface PotType {
  id: string
  name: string
  dynasty: string
  desc: string
  mouthWidth: number
  earWidth: number
  material: string
}

const POTS: PotType[] = [
  {
    id: 'song_bronze',
    name: '大宋兽面纹青铜贯耳壶',
    dynasty: '宋 · 官造礼器',
    desc: '端庄沉雄，中口深七寸，两侧铸方折贯耳。壶腹满饰饕餮雷纹。',
    mouthWidth: 38,
    earWidth: 16,
    material: '熟青铜 ｜ 双折耳',
  },
  {
    id: 'han_lacquer',
    name: '汉代彩绘漆木贯耳壶',
    dynasty: '西汉 · 临淄故城',
    desc: '木胎黑漆朱绘云气纹，轻盈修长，口径稍敛，投之回弹温润。',
    mouthWidth: 32,
    earWidth: 14,
    material: '黑漆木胎 ｜ 朱彩双耳',
  },
  {
    id: 'ming_cloisonne',
    name: '明代景泰蓝掐丝双耳壶',
    dynasty: '明 · 宣德内府',
    desc: '铜胎掐丝珐琅，宝相花回纹。胎体致密，投矢入耳铿然有玉振之声。',
    mouthWidth: 36,
    earWidth: 15,
    material: '掐丝珐琅 ｜ 错金金耳',
  },
]

const currentPotIndex = ref(0)
const currentPot = computed(() => POTS[currentPotIndex.value]!)

// 投壶距离与风向
type Distance = 'close' | 'medium' | 'far'
const throwDistance = ref<Distance>('medium')
const distanceParams = computed(() => {
  switch (throwDistance.value) {
    case 'close': return { label: '三步（近射）', potX: 520, scale: 1.05, desc: '案头小酌，举手即得' }
    case 'medium': return { label: '五步（中射）', potX: 620, scale: 1.0, desc: '堂中宾主，法度适中' }
    case 'far': return { label: '七步（远射）', potX: 710, scale: 0.95, desc: '廊前极目，大巧若拙' }
  }
})

type WindType = 'calm' | 'breeze' | 'gust'
const wind = ref<WindType>('calm')
const windForce = computed(() => {
  switch (wind.value) {
    case 'calm': return 0
    case 'breeze': return 0.025
    case 'gust': return -0.045
  }
})

// 辅助选项
const showTrajectoryGuide = ref(true)
const slowMotion = ref(false)
const autoPitching = ref(false)

// 局制与算筹记分
const maxArrows = 8
const arrowsRemaining = ref(maxArrows)
const tallyScore = ref(0) // 算筹总分
const hitsCount = ref({ direct: 0, ear: 0, lean: 0, invert: 0 })
const lastHitType = ref<string | null>(null)
const consecutiveHits = ref(0)

// 箭矢物理实体
interface Arrow {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  angularVelocity: number
  length: number
  state: 'flying' | 'in_mouth' | 'in_ear' | 'leaning' | 'ground'
  settled: boolean
  hitEarSide?: 'left' | 'right'
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animFrameId: number | null = null
const arrows: Arrow[] = []

// 拖拽瞄准状态
const isAiming = ref(false)
const aimStartX = ref(0)
const aimStartY = ref(0)
const aimCurrentX = ref(0)
const aimCurrentY = ref(0)

// 初始站位与发射点
const originPos = { x: 120, y: 320 }

const launchVector = computed(() => {
  if (!isAiming.value) {
    // 默认待发力度
    return { vx: 11.2, vy: -7.5 }
  }
  const dx = aimStartX.value - aimCurrentX.value
  const dy = aimStartY.value - aimCurrentY.value
  const scale = 0.14
  const vx = Math.max(4, Math.min(22, dx * scale + 6))
  const vy = Math.min(-2, Math.max(-18, dy * scale - 4))
  return { vx, vy }
})

// 瞄准拖拽事件处理
function handleAimDown(e: PointerEvent): void {
  if (arrowsRemaining.value <= 0) return
  isAiming.value = true
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  aimStartX.value = e.clientX - rect.left
  aimStartY.value = e.clientY - rect.top
  aimCurrentX.value = aimStartX.value
  aimCurrentY.value = aimStartY.value
  sfx.blip()
}

function handleAimMove(e: PointerEvent): void {
  if (!isAiming.value) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  aimCurrentX.value = e.clientX - rect.left
  aimCurrentY.value = e.clientY - rect.top
}

function handleAimUp(): void {
  if (!isAiming.value) return
  isAiming.value = false
  fireArrow(launchVector.value.vx, launchVector.value.vy)
}

// 发射单支箭矢
function fireArrow(vx: number, vy: number): void {
  if (arrowsRemaining.value <= 0) return
  arrowsRemaining.value--
  sfx.arrowWhoosh(1.2, 0.07)

  const newArrow: Arrow = {
    id: Date.now() + Math.random(),
    x: originPos.x,
    y: originPos.y,
    vx,
    vy,
    angle: Math.atan2(vy, vx),
    angularVelocity: 0.02,
    length: 50,
    state: 'flying',
    settled: false,
  }
  arrows.push(newArrow)
}

// 重新开局 / 取矢
function resetGame(): void {
  arrows.length = 0
  arrowsRemaining.value = maxArrows
  tallyScore.value = 0
  hitsCount.value = { direct: 0, ear: 0, lean: 0, invert: 0 }
  lastHitType.value = null
  consecutiveHits.value = 0
  sfx.woodClack(0.08)
  sfx.haptic(16)
}

// 切换投壶
function switchPot(idx: number): void {
  currentPotIndex.value = idx
  sfx.potRimClang(1.0, 0.07)
  resetGame()
}

// 切换投距
function switchDistance(dist: Distance): void {
  throwDistance.value = dist
  sfx.tick()
  resetGame()
}

// 切换风向
function switchWind(w: WindType): void {
  wind.value = w
  sfx.ashPuff(0.06)
}

// 自动投壶演示
let autoPitchTimer: number | null = null
function toggleAutoPitch(): void {
  autoPitching.value = !autoPitching.value
  sfx.toggle()
  if (autoPitching.value) {
    autoPitchLoop()
  } else if (autoPitchTimer) {
    clearTimeout(autoPitchTimer)
    autoPitchTimer = null
  }
}

function autoPitchLoop(): void {
  if (!autoPitching.value) return
  if (arrowsRemaining.value <= 0) {
    resetGame()
  }
  const potX = distanceParams.value.potX
  // 微调初速度以逼近壶口
  const targetVx = (potX - originPos.x) / 38 + (Math.random() - 0.45) * 1.5
  const targetVy = -9.2 + (Math.random() - 0.5) * 1.2
  fireArrow(targetVx, targetVy)

  autoPitchTimer = window.setTimeout(() => {
    autoPitchLoop()
  }, 1600)
}

// 物理主循环 (Ballistics, Rebounds, Pot Cavity Containment)
function render(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = canvas.width
  const height = canvas.height
  const groundY = 380

  ctx.clearRect(0, 0, width, height)

  const timeScale = slowMotion.value ? 0.3 : 1.0
  const gravity = 0.32 * timeScale
  const windAcc = windForce.value * timeScale

  const potX = distanceParams.value.potX
  const potY = groundY - 80
  const potMouthW = currentPot.value.mouthWidth
  const potEarW = currentPot.value.earWidth

  // 1. 绘制投壶阴影与底座
  ctx.save()
  ctx.fillStyle = 'rgba(20, 16, 12, 0.18)'
  ctx.beginPath()
  ctx.ellipse(potX, groundY, 42, 10, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 2. 更新并模拟每支飞行的箭矢
  for (const arrow of arrows) {
    if (!arrow.settled && arrow.state === 'flying') {
      arrow.vx += windAcc
      arrow.vy += gravity
      arrow.x += arrow.vx * timeScale
      arrow.y += arrow.vy * timeScale

      // 矢头自然顺应速度方向
      const targetAngle = Math.atan2(arrow.vy, arrow.vx)
      arrow.angle += (targetAngle - arrow.angle) * 0.15 + arrow.angularVelocity

      // 碰撞检测：矢尖位置 (Tip of arrow)
      const tipX = arrow.x + Math.cos(arrow.angle) * (arrow.length * 0.5)
      const tipY = arrow.y + Math.sin(arrow.angle) * (arrow.length * 0.5)

      // A. 检测是否落入中壶口 (Direct Hit)
      const mouthLeft = potX - potMouthW * 0.5
      const mouthRight = potX + potMouthW * 0.5
      const mouthTop = potY - 30

      if (
        tipX >= mouthLeft && tipX <= mouthRight &&
        tipY >= mouthTop - 8 && tipY <= mouthTop + 14 &&
        arrow.vy > 0
      ) {
        // 正入！
        arrow.state = 'in_mouth'
        arrow.settled = true
        arrow.vx = 0
        arrow.vy = 0
        arrow.x = potX + (Math.random() - 0.5) * 8
        arrow.y = potY + 12
        arrow.angle = -Math.PI * 0.45 + (Math.random() - 0.5) * 0.2
        tallyScore.value += 1
        hitsCount.value.direct++
        lastHitType.value = '正入 · 初矢贯心 (+1筹)'
        consecutiveHits.value++
        sfx.potBottomThud(1.2, 0.09)
        sfx.applauseCheer(1, 0.07)
        continue
      }

      // B. 检测是否落入左贯耳或右贯耳 (Ear Hit)
      const leftEarX = potX - potMouthW * 0.5 - potEarW * 0.6
      const rightEarX = potX + potMouthW * 0.5 + potEarW * 0.6
      const earTop = potY - 15

      // 左贯耳
      if (
        Math.abs(tipX - leftEarX) < potEarW * 0.7 &&
        tipY >= earTop - 6 && tipY <= earTop + 12 &&
        arrow.vy > 0
      ) {
        arrow.state = 'in_ear'
        arrow.hitEarSide = 'left'
        arrow.settled = true
        arrow.vx = 0
        arrow.vy = 0
        arrow.x = leftEarX
        arrow.y = earTop + 16
        arrow.angle = -Math.PI * 0.48
        tallyScore.value += 3
        hitsCount.value.ear++
        lastHitType.value = '贯耳 · 龙游侧穴 (+3筹)'
        consecutiveHits.value++
        sfx.potRimClang(1.4, 0.09)
        sfx.applauseCheer(2, 0.09)
        continue
      }

      // 右贯耳
      if (
        Math.abs(tipX - rightEarX) < potEarW * 0.7 &&
        tipY >= earTop - 6 && tipY <= earTop + 12 &&
        arrow.vy > 0
      ) {
        arrow.state = 'in_ear'
        arrow.hitEarSide = 'right'
        arrow.settled = true
        arrow.vx = 0
        arrow.vy = 0
        arrow.x = rightEarX
        arrow.y = earTop + 16
        arrow.angle = -Math.PI * 0.48
        tallyScore.value += 3
        hitsCount.value.ear++
        lastHitType.value = '贯耳 · 龙游侧穴 (+3筹)'
        consecutiveHits.value++
        sfx.potRimClang(1.4, 0.09)
        sfx.applauseCheer(2, 0.09)
        continue
      }

      // C. 撞击壶唇反弹 (Rim Clang / Bounce / Lean)
      const distToMouthLipLeft = Math.hypot(tipX - mouthLeft, tipY - mouthTop)
      const distToMouthLipRight = Math.hypot(tipX - mouthRight, tipY - mouthTop)

      if (distToMouthLipLeft < 10 || distToMouthLipRight < 10) {
        // 壶唇相击！
        sfx.potRimClang(0.8, 0.06)
        if (Math.random() < 0.25) {
          // 倚竿 (Leaning on rim)
          arrow.state = 'leaning'
          arrow.settled = true
          arrow.vx = 0
          arrow.vy = 0
          arrow.x = distToMouthLipLeft < 10 ? mouthLeft : mouthRight
          arrow.y = mouthTop + 6
          arrow.angle = distToMouthLipLeft < 10 ? -Math.PI * 0.25 : -Math.PI * 0.75
          tallyScore.value += 2
          hitsCount.value.lean++
          lastHitType.value = '倚竿 · 斜依壶沿 (+2筹)'
          consecutiveHits.value++
          sfx.potBottomThud(0.6, 0.05)
          continue
        } else {
          // 反弹下坠
          arrow.vx = -arrow.vx * 0.45 + (Math.random() - 0.5) * 2
          arrow.vy = -arrow.vy * 0.35
          arrow.angularVelocity = (Math.random() - 0.5) * 0.2
        }
      }

      // D. 地面碰撞
      if (tipY >= groundY) {
        arrow.settled = true
        arrow.state = 'ground'
        arrow.vx = 0
        arrow.vy = 0
        arrow.y = groundY - 4
        arrow.angle = (Math.random() - 0.5) * 0.15
        sfx.woodClack(0.04)
        consecutiveHits.value = 0
      }
    }
  }

  // 3. 绘制投壶主体 (Bronze Pitch Pot with Twin Ears)
  ctx.save()
  ctx.translate(potX, potY)

  // 壶身青铜渐变材质
  const potGrad = ctx.createLinearGradient(-30, -30, 30, 80)
  if (currentPotIndex.value === 0) {
    // 青铜器
    potGrad.addColorStop(0, '#5a6b57')
    potGrad.addColorStop(0.5, '#2f3b2d')
    potGrad.addColorStop(1, '#1b2319')
  } else if (currentPotIndex.value === 1) {
    // 黑漆朱绘
    potGrad.addColorStop(0, '#382522')
    potGrad.addColorStop(0.6, '#1a1413')
    potGrad.addColorStop(1, '#0e0b0a')
  } else {
    // 景泰蓝
    potGrad.addColorStop(0, '#2d4d6b')
    potGrad.addColorStop(0.5, '#172d42')
    potGrad.addColorStop(1, '#0c1722')
  }

  // 左贯耳 (Left Ear)
  ctx.save()
  ctx.strokeStyle = '#6a7d66'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(-potMouthW * 0.5 - potEarW, -18, potEarW, 36, 4)
  ctx.stroke()
  ctx.restore()

  // 右贯耳 (Right Ear)
  ctx.save()
  ctx.strokeStyle = '#6a7d66'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.roundRect(potMouthW * 0.5, -18, potEarW, 36, 4)
  ctx.stroke()
  ctx.restore()

  // 壶身造型 (长颈、鼓腹、圈足)
  ctx.fillStyle = potGrad
  ctx.strokeStyle = '#182016'
  ctx.lineWidth = 2.5

  ctx.beginPath()
  // 壶颈
  ctx.moveTo(-potMouthW * 0.5, -30)
  ctx.lineTo(potMouthW * 0.5, -30)
  ctx.lineTo(potMouthW * 0.45, 10)
  // 鼓腹
  ctx.quadraticCurveTo(34, 40, 24, 70)
  // 圈足
  ctx.lineTo(-24, 70)
  ctx.quadraticCurveTo(-34, 40, -potMouthW * 0.45, 10)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 壶口折沿唇口
  ctx.beginPath()
  ctx.ellipse(0, -30, potMouthW * 0.5, 7, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#1e281b'
  ctx.fill()
  ctx.strokeStyle = '#859c80'
  ctx.lineWidth = 2
  ctx.stroke()

  // 饕餮兽面云雷装饰圈
  ctx.beginPath()
  ctx.ellipse(0, 36, 26, 8, 0, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.restore()

  // 4. 绘制所有箭矢 (Render all arrows)
  for (const arrow of arrows) {
    ctx.save()
    ctx.translate(arrow.x, arrow.y)
    ctx.rotate(arrow.angle)

    // 箭杆 (Bamboo Shaft)
    ctx.strokeStyle = '#8c6b45'
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.moveTo(-arrow.length * 0.5, 0)
    ctx.lineTo(arrow.length * 0.5, 0)
    ctx.stroke()

    // 箭簇 (Arrow Head / Metal Tip)
    ctx.fillStyle = '#3a4437'
    ctx.beginPath()
    ctx.moveTo(arrow.length * 0.5, 0)
    ctx.lineTo(arrow.length * 0.5 - 6, -3)
    ctx.lineTo(arrow.length * 0.5 - 6, 3)
    ctx.closePath()
    ctx.fill()

    // 箭羽 (Feather Fletching)
    ctx.fillStyle = '#b83b2e'
    ctx.beginPath()
    ctx.moveTo(-arrow.length * 0.5, 0)
    ctx.lineTo(-arrow.length * 0.5 + 8, -4)
    ctx.lineTo(-arrow.length * 0.5 + 4, 0)
    ctx.lineTo(-arrow.length * 0.5 + 8, 4)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  // 5. 绘制待发瞄准轨迹引导线 (Trajectory Guide)
  if (showTrajectoryGuide.value && (isAiming.value || arrowsRemaining.value > 0)) {
    const v = launchVector.value
    ctx.save()
    ctx.strokeStyle = 'rgba(184, 59, 46, 0.45)'
    ctx.lineWidth = 1.8
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(originPos.x, originPos.y)

    let simX = originPos.x
    let simY = originPos.y
    let simVx = v.vx
    let simVy = v.vy
    const dt = 1.0

    for (let step = 0; step < 48; step++) {
      simVx += windAcc
      simVy += gravity
      simX += simVx * dt
      simY += simVy * dt
      ctx.lineTo(simX, simY)
      if (simY >= groundY) break
    }
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  }

  // 6. 绘制发射台与士大夫站位地坪
  ctx.save()
  ctx.strokeStyle = 'rgba(140, 115, 85, 0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(40, groundY)
  ctx.lineTo(width - 40, groundY)
  ctx.stroke()

  // 投矢起掷界线 (Throwing Line)
  ctx.strokeStyle = 'var(--color-vermilion, #b83b2e)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(originPos.x + 20, groundY - 14)
  ctx.lineTo(originPos.x + 20, groundY + 8)
  ctx.stroke()

  ctx.font = '11px serif'
  ctx.fillStyle = 'var(--color-vermilion, #b83b2e)'
  ctx.fillText('投矢界', originPos.x + 4, groundY + 22)

  // 待发箭矢筒 (Quiver on Stand)
  ctx.fillStyle = '#5c4530'
  ctx.fillRect(originPos.x - 22, originPos.y - 10, 14, 50)
  ctx.fillStyle = '#b83b2e'
  for (let i = 0; i < Math.min(6, arrowsRemaining.value); i++) {
    ctx.fillRect(originPos.x - 20 + i * 2, originPos.y - 25 - i * 2, 2, 18)
  }

  ctx.restore()

  animFrameId = requestAnimationFrame(render)
}

onMounted(() => {
  sfx.chime(523.25, 1.2, 0.05)
  render()
})

onBeforeUnmount(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId)
  if (autoPitchTimer) clearTimeout(autoPitchTimer)
})
</script>

<template>
  <div class="touhu-workbench">
    <div class="th-container safe-x">
      <!-- 页面版口 -->
      <header class="th-header">
        <div class="th-colophon">
          <span class="th-colo-tag">大宋礼乐雅集 · 卷二十七</span>
          <span class="th-colo-divider">/</span>
          <span class="th-colo-title">大宋士大夫宴饮投壶 · 司马光《投壶新格》工坊</span>
          <span class="th-colo-divider">/</span>
          <span class="th-colo-date">崇宁礼制正典</span>
        </div>

        <div class="th-title-row">
          <div class="th-title-group">
            <h1 class="th-title">士大夫宴饮投壶</h1>
            <p class="th-subtitle">司马光投壶新格 · 抛物弹道刚体微物理 · 贯耳中口 · 算筹记功</p>
          </div>
          <div class="th-actions">
            <button class="th-btn ghost" @click="router.push('/duobaoge')">
              ← 案头多宝阁
            </button>
            <button class="th-btn primary" @click="toggleAutoPitch">
              {{ autoPitching ? '停止自动试射' : '⚙️ 自动试射演示' }}
            </button>
          </div>
        </div>
      </header>

      <!-- 主网格分栏 -->
      <div class="th-grid">
        <!-- 左侧投壶主物理视窗 -->
        <div class="th-stage-card">
          <!-- 状态计分指示栏 -->
          <div class="th-stage-head">
            <div class="th-indicator-group">
              <span class="ind-pill active">
                算筹总功：<b>{{ tallyScore }} 筹</b>
              </span>
              <span class="ind-stat">
                剩余箭矢：<b>{{ arrowsRemaining }} / {{ maxArrows }}</b>
              </span>
              <span class="ind-stat">
                连续中壶：<b>{{ consecutiveHits }} 连中</b>
              </span>
              <span v-if="lastHitType" class="ind-hit-type">
                【{{ lastHitType }}】
              </span>
            </div>

            <div class="th-stage-quick-btns">
              <button class="sq-btn" title="重新取矢" @click="resetGame">
                重新取矢
              </button>
            </div>
          </div>

          <!-- Canvas 物理投壶画布与拖拽拉弓热区 -->
          <div
            class="th-canvas-wrapper"
            @pointerdown="handleAimDown"
            @pointermove="handleAimMove"
            @pointerup="handleAimUp"
            @pointercancel="handleAimUp"
          >
            <canvas
              ref="canvasRef"
              class="th-canvas"
              width="800"
              height="420"
            ></canvas>

            <!-- 操作引导遮罩 -->
            <div v-if="!isAiming && arrowsRemaining === maxArrows" class="th-drag-hint">
              <span class="dh-icon">🏹</span>
              <span>在画布任意处<b>按住向后拖拽拉开力度</b>，松手即可激射投矢！</span>
            </div>
          </div>

          <!-- 底部格位战报汇总 -->
          <div class="th-stats-row">
            <div class="stat-cell">
              <span class="sc-label">正入 (初矢贯心)</span>
              <span class="sc-val">{{ hitsCount.direct }} 次</span>
            </div>
            <div class="stat-cell highlight">
              <span class="sc-label">贯耳 (穿穴入耳)</span>
              <span class="sc-val">{{ hitsCount.ear }} 次</span>
            </div>
            <div class="stat-cell">
              <span class="sc-label">倚竿 (斜倚壶沿)</span>
              <span class="sc-val">{{ hitsCount.lean }} 次</span>
            </div>
            <div class="stat-cell">
              <span class="sc-label">算筹折算胜负</span>
              <span class="sc-val">{{ tallyScore >= 8 ? '【筹马大捷 · 胜】' : tallyScore >= 4 ? '【宾主相欢 · 和】' : '【尚需精进】' }}</span>
            </div>
          </div>
        </div>

        <!-- 右侧礼法规则与控制面板 -->
        <div class="th-panel-card">
          <!-- 1. 投壶器皿 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">壶</span>
              <h3 class="sec-title">投壶礼器制式</h3>
            </div>
            <div class="pot-list">
              <button
                v-for="(p, idx) in POTS"
                :key="p.id"
                class="pot-btn"
                :class="{ active: currentPotIndex === idx }"
                @click="switchPot(idx)"
              >
                <div class="pb-name">{{ p.name }}</div>
                <div class="pb-sub">{{ p.dynasty }} ｜ {{ p.material }}</div>
              </button>
            </div>
          </section>

          <!-- 2. 投射距离与风向 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">程</span>
              <h3 class="sec-title">射程与回廊风势</h3>
            </div>
            <div class="dist-row">
              <button
                class="dist-btn"
                :class="{ active: throwDistance === 'close' }"
                @click="switchDistance('close')"
              >
                三步 (近射)
              </button>
              <button
                class="dist-btn"
                :class="{ active: throwDistance === 'medium' }"
                @click="switchDistance('medium')"
              >
                五步 (中射)
              </button>
              <button
                class="dist-btn"
                :class="{ active: throwDistance === 'far' }"
                @click="switchDistance('far')"
              >
                七步 (远射)
              </button>
            </div>

            <div class="wind-row">
              <button
                class="wind-btn"
                :class="{ active: wind === 'calm' }"
                @click="switchWind('calm')"
              >
                静风 (堂内无风)
              </button>
              <button
                class="wind-btn"
                :class="{ active: wind === 'breeze' }"
                @click="switchWind('breeze')"
              >
                顺风拂柳 (偏右)
              </button>
              <button
                class="wind-btn"
                :class="{ active: wind === 'gust' }"
                @click="switchWind('gust')"
              >
                穿堂回风 (偏左)
              </button>
            </div>
          </section>

          <!-- 3. 辅助观测 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">规</span>
              <h3 class="sec-title">投矢推演与弹道</h3>
            </div>
            <div class="toggle-row">
              <label class="toggle-item">
                <input v-model="showTrajectoryGuide" type="checkbox" />
                <span class="t-text">标示朱墨弹道抛物预测虚线</span>
              </label>
              <label class="toggle-item">
                <input v-model="slowMotion" type="checkbox" />
                <span class="t-text">慢动作微观刚体碰撞 (0.3x)</span>
              </label>
            </div>
          </section>

          <!-- 4. 司马光《投壶新格》考据 -->
          <section class="panel-section scholarship">
            <div class="section-head">
              <span class="sec-glyph">经</span>
              <h3 class="sec-title">司马光《投壶新格》礼则</h3>
            </div>
            <blockquote class="th-quote">
              “投壶者，古者所以燕乐宾客，审其德行也。中者为贤，不中者为不肖。其贯耳者，取巧中之甚也；倚竿者，斜立而不仆也。”
            </blockquote>
            <div class="th-quote-author">—— 北宋 · 司马温公《投壶新格》</div>

            <div class="physics-note">
              <b>刚体微物理学解密：</b>竹木箭矢自掷线以初速度 $v_0$ 与仰角 $\theta$ 离手，受重力场 $g$ 与空气横风拖曳，形成抛物弹道。矢尖触碰青铜壶唇与左右贯耳孔圈时，发生弹性与非弹性碰撞恢复系数解算。入中口则落底稳驻，穿耳孔则凌空驻留。
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.touhu-workbench {
  min-height: 100vh;
  background: var(--color-bg, #f7f4ed);
  color: var(--color-text, #2a2421);
  padding: 1.5rem 1rem 3rem;
  box-sizing: border-box;
}

.th-container {
  max-width: 1180px;
  margin: 0 auto;
}

/* 顶部版口 */
.th-header {
  border-bottom: 2px solid var(--color-ink, #2a2421);
  padding-bottom: 1rem;
  margin-bottom: 1.5rem;
}

.th-colophon {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.8rem;
  color: var(--color-text-muted, #7c6c5e);
  margin-bottom: 0.4rem;
  font-family: var(--font-display, "STKaiti", serif);
}

.th-colo-tag {
  color: var(--color-vermilion, #b83b2e);
  font-weight: 700;
}

.th-colo-divider {
  opacity: 0.4;
}

.th-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
}

.th-title {
  margin: 0;
  font-size: 1.85rem;
  font-weight: 800;
  font-family: var(--font-display, "STKaiti", serif);
  letter-spacing: 0.06em;
}

.th-subtitle {
  margin: 0.3rem 0 0;
  font-size: 0.95rem;
  color: #5c4a3d;
}

.th-actions {
  display: flex;
  gap: 0.75rem;
}

.th-btn {
  padding: 0.45rem 1.1rem;
  border-radius: 3px;
  font-size: 0.88rem;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.18s ease;
}

.th-btn.primary {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border: 1px solid var(--color-vermilion, #b83b2e);
}

.th-btn.primary:hover {
  background: #982a20;
}

.th-btn.ghost {
  background: transparent;
  border: 1px solid rgba(140, 115, 85, 0.35);
  color: #5c4a3d;
}

.th-btn.ghost:hover {
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

/* 主网格布局 */
.th-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

@media (max-width: 960px) {
  .th-grid {
    grid-template-columns: 1fr;
  }
}

/* 左侧舞台卡片 */
.th-stage-card {
  background: #efebe2;
  border: 1px solid rgba(140, 115, 85, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  border-radius: 4px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
}

.th-stage-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-bottom: 0.8rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed rgba(140, 115, 85, 0.25);
}

.th-indicator-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.ind-pill {
  padding: 0.2rem 0.6rem;
  background: rgba(184, 59, 46, 0.12);
  border: 1px solid var(--color-vermilion, #b83b2e);
  border-radius: 3px;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-vermilion, #b83b2e);
}

.ind-stat {
  font-size: 0.82rem;
  color: #6a584a;
}

.ind-hit-type {
  font-size: 0.82rem;
  font-weight: 700;
  color: #a82e22;
  font-family: var(--font-display, "STKaiti", serif);
}

.th-stage-quick-btns {
  display: flex;
  gap: 0.4rem;
}

.sq-btn {
  padding: 0.25rem 0.65rem;
  font-size: 0.78rem;
  border: 1px solid rgba(140, 115, 85, 0.3);
  background: rgba(255, 255, 255, 0.6);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.sq-btn:hover {
  background: #fff;
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

/* 画布容器 */
.th-canvas-wrapper {
  position: relative;
  width: 100%;
  background: radial-gradient(circle at 50% 30%, #f7f4ed 0%, #ebe5d8 100%);
  border: 1px solid rgba(140, 115, 85, 0.3);
  border-radius: 4px;
  overflow: hidden;
  user-select: none;
  touch-action: none;
  cursor: crosshair;
}

.th-canvas {
  width: 100%;
  height: auto;
  display: block;
}

.th-drag-hint {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(140, 115, 85, 0.35);
  padding: 0.45rem 0.9rem;
  border-radius: 20px;
  font-size: 0.82rem;
  color: #5c4a3d;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.dh-icon {
  font-size: 1rem;
}

/* 战报栏 */
.th-stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.6rem;
  margin-top: 1rem;
}

@media (max-width: 600px) {
  .th-stats-row {
    grid-template-columns: repeat(2, 1fr);
  }
}

.stat-cell {
  background: rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(140, 115, 85, 0.2);
  border-radius: 3px;
  padding: 0.5rem 0.6rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.stat-cell.highlight {
  border-color: var(--color-vermilion, #b83b2e);
  background: rgba(184, 59, 46, 0.06);
}

.sc-label {
  font-size: 0.74rem;
  color: #7c6856;
}

.sc-val {
  font-size: 0.92rem;
  font-weight: 700;
  color: #2a2421;
  margin-top: 0.2rem;
}

/* 右侧控制面板卡片 */
.th-panel-card {
  background: #efebe2;
  border: 1px solid rgba(140, 115, 85, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  border-radius: 4px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.panel-section {
  border-bottom: 1px dashed rgba(140, 115, 85, 0.25);
  padding-bottom: 1.1rem;
}

.panel-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: 0.75rem;
}

.sec-glyph {
  width: 1.4rem;
  height: 1.4rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  font-size: 0.75rem;
  border-radius: 2px;
  font-family: var(--font-display, "STKaiti", serif);
}

.sec-title {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  font-family: var(--font-display, "STKaiti", serif);
  letter-spacing: 0.04em;
}

/* 壶器按钮列表 */
.pot-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.pot-btn {
  padding: 0.55rem 0.75rem;
  text-align: left;
  border: 1px solid rgba(140, 115, 85, 0.25);
  background: rgba(255, 255, 255, 0.5);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.pot-btn:hover {
  background: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

.pot-btn.active {
  border-color: var(--color-vermilion, #b83b2e);
  background: rgba(184, 59, 46, 0.08);
}

.pb-name {
  font-size: 0.92rem;
  font-weight: 700;
  color: #2a2421;
}

.pb-sub {
  font-size: 0.76rem;
  color: #7c6856;
  margin-top: 0.2rem;
}

/* 射程与风向行 */
.dist-row, .wind-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.4rem;
  margin-bottom: 0.5rem;
}

.dist-btn, .wind-btn {
  padding: 0.45rem 0.3rem;
  font-size: 0.8rem;
  text-align: center;
  border: 1px solid rgba(140, 115, 85, 0.25);
  background: rgba(255, 255, 255, 0.5);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.dist-btn:hover, .wind-btn:hover {
  background: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

.dist-btn.active, .wind-btn.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

/* 辅助选项 */
.toggle-row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.toggle-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.84rem;
  color: #5c4a3d;
  cursor: pointer;
}

.toggle-item input {
  accent-color: var(--color-vermilion, #b83b2e);
  cursor: pointer;
}

/* 典籍考证 */
.th-quote {
  margin: 0 0 0.5rem;
  padding: 0.6rem 0.85rem;
  background: rgba(0, 0, 0, 0.03);
  border-left: 3px solid var(--color-vermilion, #b83b2e);
  font-size: 0.86rem;
  line-height: 1.7;
  color: #4a3b2f;
  font-style: italic;
  border-radius: 0 3px 3px 0;
}

.th-quote-author {
  font-size: 0.78rem;
  text-align: right;
  color: #7c6856;
  margin-bottom: 0.75rem;
}

.physics-note {
  font-size: 0.8rem;
  line-height: 1.65;
  color: #6a584a;
  background: rgba(255, 255, 255, 0.4);
  padding: 0.65rem 0.8rem;
  border-radius: 3px;
}
</style>
