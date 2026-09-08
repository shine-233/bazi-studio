<script setup lang="ts">
/**
 * 梅花易数 · 观梅数雀 · 枝头摇落花瓣起卦微物理推演台 v3「朱墨刻本」
 * 
 * 典故还原：
 * 北宋熙宁年间，邵康节先生偶步后园观梅，忽见二雀争枝坠地。
 * 先生察天地之几，以二雀争枝摇落之花瓣与时序起卦，乃得《泽火革》变《雷火丰》，梅花易数由此大明于天下。
 *
 * 物理交互特色：
 * 1. 案头老梅水墨虬枝：SVG 双贝塞尔曲线骨架，支持鼠标/触控拖曳回弹（受阻尼弹簧摆动方程驱动）
 * 2. 花瓣脱落与空气动力学飘落：
 *    - 拖曳摇晃或按「轻摇梅枝」/「二雀惊飞」，受加速度离心力脱落
 *    - 飘落受重力、风阻、摆动紊流与翻滚旋转影响，最终静止散落于宣纸案面
 * 3. 花瓣数理成卦：
 *    - 上枝摇落之瓣为天数 -> 上卦 = (N1 - 1) % 8 + 1
 *    - 下枝摇落之瓣为地数 -> 下卦 = (N2 - 1) % 8 + 1
 *    - 辅以当下时辰地支数 -> 动爻 = (N1 + N2 + 时辰数 - 1) % 6 + 1
 * 4. 物性声效：水墨雀鸣（Web Audio 调频合成）、树枝回弹脆响、花瓣沾纸微响与大钟定卦
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { fromNumbers, TRIG_DESC, TRIG_SYMBOL, TRIG_WUXING, type MeihuaChart } from '../lib/meihua'
import { sfx } from '../lib/sfx'

const props = defineProps<{
  hourZhiNum: number
  hourZhiName: string
}>()

const emit = defineEmits<{
  oracle: [chart: MeihuaChart, details: { n1: number; n2: number; mv: number }]
}>()

interface Blossom {
  id: number
  branch: 'upper' | 'lower'
  x: number
  y: number
  scale: number
  rot: number
  state: 'on_branch' | 'falling' | 'ground'
  fallX: number
  fallY: number
  vx: number
  vy: number
  rotSpeed: number
  swayPhase: number
  swaySpeed: number
}

// 模拟枝条弹簧摆动物理
const branchDeflection = ref(0) // 枝条摆动位移 (px)
const branchVelocity = ref(0)
let animId: number | null = null
let lastTime = 0

// 鸟儿惊飞状态
const birdState = ref<'sitting' | 'flying'>('sitting')
const birdX = ref(380)
const birdY = ref(95)
const birdRot = ref(0)

// 初始花朵分布（老梅枝桠各处）
const initialBlossoms: Array<{ branch: 'upper' | 'lower'; x: number; y: number; scale: number; rot: number }> = [
  // 上枝花瓣群 (9朵)
  { branch: 'upper', x: 220, y: 70, scale: 1.1, rot: 15 },
  { branch: 'upper', x: 260, y: 55, scale: 0.9, rot: -20 },
  { branch: 'upper', x: 300, y: 40, scale: 1.0, rot: 45 },
  { branch: 'upper', x: 340, y: 35, scale: 1.2, rot: -10 },
  { branch: 'upper', x: 380, y: 48, scale: 0.85, rot: 30 },
  { branch: 'upper', x: 420, y: 65, scale: 1.05, rot: -40 },
  { branch: 'upper', x: 450, y: 80, scale: 0.95, rot: 10 },
  { branch: 'upper', x: 480, y: 95, scale: 0.8, rot: 60 },
  { branch: 'upper', x: 520, y: 110, scale: 1.0, rot: -15 },

  // 下枝花瓣群 (11朵)
  { branch: 'lower', x: 180, y: 140, scale: 0.95, rot: 25 },
  { branch: 'lower', x: 230, y: 160, scale: 1.15, rot: -30 },
  { branch: 'lower', x: 280, y: 175, scale: 0.85, rot: 50 },
  { branch: 'lower', x: 320, y: 190, scale: 1.0, rot: -10 },
  { branch: 'lower', x: 360, y: 170, scale: 1.2, rot: 35 },
  { branch: 'lower', x: 400, y: 185, scale: 0.9, rot: -45 },
  { branch: 'lower', x: 440, y: 200, scale: 1.05, rot: 15 },
  { branch: 'lower', x: 470, y: 215, scale: 0.8, rot: 55 },
  { branch: 'lower', x: 500, y: 220, scale: 1.1, rot: -25 },
  { branch: 'lower', x: 530, y: 235, scale: 0.95, rot: 40 },
  { branch: 'lower', x: 560, y: 245, scale: 0.85, rot: -5 },
]

const blossoms = ref<Blossom[]>(
  initialBlossoms.map((b, idx) => ({
    id: idx + 1,
    branch: b.branch,
    x: b.x,
    y: b.y,
    scale: b.scale,
    rot: b.rot,
    state: 'on_branch',
    fallX: b.x,
    fallY: b.y,
    vx: 0,
    vy: 0,
    rotSpeed: 0,
    swayPhase: Math.random() * Math.PI * 2,
    swaySpeed: 2 + Math.random() * 3,
  })),
)

// 统计已落到地面的花瓣数
const fallenUpper = computed(() => blossoms.value.filter((b) => b.branch === 'upper' && (b.state === 'falling' || b.state === 'ground')).length)
const fallenLower = computed(() => blossoms.value.filter((b) => b.branch === 'lower' && (b.state === 'falling' || b.state === 'ground')).length)

// 起卦结果
const oracleResult = ref<{
  chart: MeihuaChart
  n1: number
  n2: number
  mv: number
} | null>(null)

// 枝条贝塞尔曲线端点受物理位移影响
const branchPathMain = computed(() => {
  const d = branchDeflection.value
  return `M 20 280 C 100 240, 160 ${190 + d * 0.3}, 280 ${150 + d * 0.6} S 440 ${120 + d * 0.9}, 560 ${130 + d}`
})
const branchPathSubUpper = computed(() => {
  const d = branchDeflection.value
  return `M 280 ${150 + d * 0.6} C 340 ${100 + d * 0.7}, 420 ${50 + d * 0.9}, 530 ${80 + d * 1.1}`
})
const branchPathSubLower = computed(() => {
  const d = branchDeflection.value
  return `M 200 ${180 + d * 0.4} C 260 ${190 + d * 0.5}, 360 ${200 + d * 0.8}, 570 ${240 + d}`
})

// Web Audio 水墨雀鸣
function playBirdChirp(): void {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'

    const t = ctx.currentTime
    osc.frequency.setValueAtTime(2400, t)
    osc.frequency.exponentialRampToValueAtTime(3800, t + 0.08)
    osc.frequency.exponentialRampToValueAtTime(3100, t + 0.15)
    osc.frequency.exponentialRampToValueAtTime(4200, t + 0.22)

    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(0.06, t + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.32)
  } catch {
    sfx.tick()
  }
}

// 物理模拟步进
function tickPhysics(timestamp: number): void {
  if (!lastTime) lastTime = timestamp
  const dt = Math.min((timestamp - lastTime) / 1000, 0.05)
  lastTime = timestamp

  // 1. 枝条弹簧阻尼摆动: a = -k*x - c*v
  if (!isDragging.value) {
    const k = 50 // 刚度
    const c = 3.5 // 阻尼
    const force = -k * branchDeflection.value - c * branchVelocity.value
    branchVelocity.value += force * dt
    branchDeflection.value += branchVelocity.value * dt

    // 速度微小时归零
    if (Math.abs(branchDeflection.value) < 0.1 && Math.abs(branchVelocity.value) < 0.1) {
      branchDeflection.value = 0
      branchVelocity.value = 0
    }
  }

  // 2. 鸟儿飞行微物理
  if (birdState.value === 'flying') {
    birdX.value += 180 * dt
    birdY.value -= 120 * dt
    birdRot.value = Math.sin(timestamp * 0.01) * 15
    if (birdX.value > 650 || birdY.value < -50) {
      birdState.value = 'sitting'
      birdX.value = 380
      birdY.value = 95
      birdRot.value = 0
    }
  }

  // 3. 飘落花瓣微物理
  let hasFalling = false
  for (const b of blossoms.value) {
    if (b.state === 'falling') {
      hasFalling = true
      // 空气阻力 + 重力
      b.vy += 120 * dt
      b.vx = Math.sin(timestamp * 0.003 * b.swaySpeed + b.swayPhase) * 25
      b.fallX += b.vx * dt
      b.fallY += b.vy * dt
      b.rot += b.rotSpeed * dt

      // 触地检测 (砚台宣纸案面底部 y=320)
      if (b.fallY >= 310 + (b.id % 5) * 4) {
        b.state = 'ground'
        b.vy = 0
        b.vx = 0
      }
    }
  }

  // 4. 若所有飘落花瓣已触地，且有未结算起卦
  if (!hasFalling && (fallenUpper.value > 0 || fallenLower.value > 0) && !oracleResult.value && pendingOracle.value) {
    finalizeOracle()
  }

  animId = requestAnimationFrame(tickPhysics)
}

// 拖拽枝条互动
const isDragging = ref(false)
let dragStartY = 0
let dragStartDeflection = 0

function onPointerDown(e: PointerEvent): void {
  isDragging.value = true
  dragStartY = e.clientY
  dragStartDeflection = branchDeflection.value
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!isDragging.value) return
  const dy = e.clientY - dragStartY
  branchDeflection.value = Math.max(-60, Math.min(80, dragStartDeflection + dy))
  branchVelocity.value = 0
}

function onPointerUp(e: PointerEvent): void {
  if (!isDragging.value) return
  isDragging.value = false
  try {
    ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
  } catch {}

  const releaseForce = -branchDeflection.value * 8
  branchVelocity.value = releaseForce
  sfx.woodClack(0.08)

  // 若回弹位移足够大，震落部分花瓣
  if (Math.abs(branchDeflection.value) > 20) {
    shakeBlossoms(Math.floor(Math.abs(branchDeflection.value) / 12))
  }
}

// 摇落花瓣逻辑
const pendingOracle = ref(false)
function shakeBlossoms(count = 3): void {
  sfx.brush(0.05)
  let detached = 0

  // 优先挑选还在枝上的花瓣
  const remaining = blossoms.value.filter((b) => b.state === 'on_branch')
  if (remaining.length === 0) return

  // 随机打乱
  const shuffled = [...remaining].sort(() => Math.random() - 0.5)
  for (let i = 0; i < Math.min(count, shuffled.length); i++) {
    const b = shuffled[i]!
    b.state = 'falling'
    b.fallX = b.x
    b.fallY = b.y + (b.branch === 'upper' ? branchDeflection.value * 0.8 : branchDeflection.value * 0.6)
    b.vy = 20 + Math.random() * 40
    b.vx = (Math.random() - 0.5) * 40
    b.rotSpeed = (Math.random() - 0.5) * 180
    detached++
  }

  if (detached > 0) {
    pendingOracle.value = true
  }
}

// 互动按钮 1：轻摇老梅枝
function shakeBranchBtn(): void {
  branchVelocity.value = (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 80)
  sfx.woodClack(0.06)
  shakeBlossoms(Math.floor(2 + Math.random() * 3))
}

// 互动按钮 2：清风拂面
function gustWindBtn(): void {
  sfx.brush(0.08)
  branchVelocity.value = -120
  // 风吹落更多花瓣
  shakeBlossoms(Math.floor(3 + Math.random() * 4))
}

// 互动按钮 3：二雀惊飞（原典重现）
function birdsStartleBtn(): void {
  playBirdChirp()
  birdState.value = 'flying'
  branchVelocity.value = 220
  sfx.woodClack(0.09)
  // 惊飞扑棱，大量花瓣飘落
  shakeBlossoms(Math.floor(4 + Math.random() * 4))
}

// 互动按钮 4：重新拂尘扫红（清空盘面，重挂花朵）
function resetAll(): void {
  sfx.brush(0.08)
  blossoms.value.forEach((b) => {
    b.state = 'on_branch'
    b.fallX = b.x
    b.fallY = b.y
    b.vx = 0
    b.vy = 0
  })
  branchDeflection.value = 0
  branchVelocity.value = 0
  birdState.value = 'sitting'
  birdX.value = 380
  birdY.value = 95
  oracleResult.value = null
  pendingOracle.value = false
}

// 依据摇落花瓣结穴成卦
function finalizeOracle(): void {
  pendingOracle.value = false
  const n1 = fallenUpper.value
  const n2 = fallenLower.value
  if (n1 === 0 && n2 === 0) return

  // 梅花数理：若为0则取8
  const safeN1 = n1 === 0 ? 8 : n1
  const safeN2 = n2 === 0 ? 8 : n2

  const up = (((safeN1 - 1) % 8) + 8) % 8 + 1
  const low = (((safeN2 - 1) % 8) + 8) % 8 + 1
  const hourVal = props.hourZhiNum || 1
  const mv = (((safeN1 + safeN2 + hourVal - 1) % 6) + 6) % 6 + 1

  const chart = fromNumbers(up, low, mv)
  oracleResult.value = {
    chart,
    n1: safeN1,
    n2: safeN2,
    mv,
  }

  sfx.gong()
  setTimeout(() => sfx.sealStamp(0.08), 240)
  emit('oracle', chart, { n1: safeN1, n2: safeN2, mv })
}

onMounted(() => {
  animId = requestAnimationFrame(tickPhysics)
})

onBeforeUnmount(() => {
  if (animId) cancelAnimationFrame(animId)
})
</script>

<template>
  <div class="plum-oracle-desk">
    <div class="desk-woodblock-border">
      <!-- 抬头典故引言 -->
      <div class="oracle-header">
        <div class="header-seal-block">
          <span class="classic-seal">梅花</span>
          <div>
            <h3 class="classic-title">观梅数雀 · 枝头摇落花瓣推演台</h3>
            <p class="classic-subtitle">
              北宋邵康节先生偶观梅，见二雀争枝坠地，察机而发，成万古梅花绝响。
            </p>
          </div>
        </div>

        <div class="hour-tag-box">
          <span class="hour-lead">当前占时</span>
          <span class="hour-zhi">{{ hourZhiName }}时（数 {{ hourZhiNum }}）</span>
        </div>
      </div>

      <!-- 案头水墨互动舞台 -->
      <div
        class="stage-wrap"
        role="region"
        aria-label="梅树摇落互动台，拖拽枝干可摇动梅枝"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <svg
          class="plum-canvas"
          viewBox="0 0 600 340"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <!-- 宣纸水墨晕染滤镜 -->
            <filter id="ink-bleed" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <!-- 朱砂梅花瓣图案 -->
            <g id="petal-unit">
              <path
                d="M 0 0 C -4 -7, -3 -12, 0 -15 C 3 -12, 4 -7, 0 0 Z"
                fill="var(--vermilion, #a63428)"
                stroke="color-mix(in srgb, var(--vermilion, #a63428) 70%, #000)"
                stroke-width="0.5"
              />
            </g>
          </defs>

          <!-- 水墨宣纸底衬暗纹与古印「天机感应」 -->
          <rect x="10" y="10" width="580" height="320" fill="transparent" stroke="var(--line)" stroke-width="0.5" stroke-dasharray="4 4" />
          <text x="560" y="315" class="bg-watermark" text-anchor="end">不动不占 · 不因事不占</text>

          <!-- 老梅主干与枝桠（随物理弹性摆动） -->
          <g class="branches" filter="url(#ink-bleed)">
            <!-- 苍劲老干 -->
            <path
              :d="branchPathMain"
              fill="none"
              stroke="var(--fg)"
              stroke-width="8"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="main-bark"
            />
            <path
              :d="branchPathMain"
              fill="none"
              stroke="var(--panel-2)"
              stroke-width="3"
              stroke-linecap="round"
              class="bark-highlight"
            />

            <!-- 上层分枝 (天数枝) -->
            <path
              :d="branchPathSubUpper"
              fill="none"
              stroke="var(--fg)"
              stroke-width="4.5"
              stroke-linecap="round"
              class="sub-bark-upper"
            />

            <!-- 下层分枝 (地数枝) -->
            <path
              :d="branchPathSubLower"
              fill="none"
              stroke="var(--fg)"
              stroke-width="4"
              stroke-linecap="round"
              class="sub-bark-lower"
            />
          </g>

          <!-- 枝上与脱落的花瓣渲染 -->
          <g class="blossoms-layer">
            <g
              v-for="b in blossoms"
              :key="b.id"
              :transform="
                b.state === 'on_branch'
                  ? `translate(${b.x}, ${
                      b.branch === 'upper'
                        ? b.y + branchDeflection * 0.8
                        : b.y + branchDeflection * 0.6
                    }) scale(${b.scale}) rotate(${b.rot})`
                  : `translate(${b.fallX}, ${b.fallY}) scale(${b.scale}) rotate(${b.rot})`
              "
              class="blossom-cluster"
              :class="{ 'is-ground': b.state === 'ground', 'is-falling': b.state === 'falling' }"
            >
              <!-- 5瓣红梅与金色花蕊 -->
              <use href="#petal-unit" transform="rotate(0)" />
              <use href="#petal-unit" transform="rotate(72)" />
              <use href="#petal-unit" transform="rotate(144)" />
              <use href="#petal-unit" transform="rotate(216)" />
              <use href="#petal-unit" transform="rotate(288)" />
              <!-- 金黄花蕊 -->
              <circle cx="0" cy="0" r="2.2" fill="var(--gold, #b8860b)" />
              <circle cx="0" cy="0" r="1.1" fill="var(--panel-2)" />
            </g>
          </g>

          <!-- 水墨雀鸟（二雀争枝典故） -->
          <g
            class="sparrow"
            :transform="`translate(${birdX}, ${birdY + (birdState === 'sitting' ? branchDeflection * 0.85 : 0)}) rotate(${birdRot})`"
          >
            <!-- 雀鸟剪影与振翅羽翼 -->
            <path
              d="M -12 6 C -16 2, -18 -4, -14 -8 C -10 -12, -4 -10, 0 -6 C 6 -10, 14 -12, 20 -4 C 22 2, 16 8, 10 10 C 6 12, -4 10, -12 6 Z"
              fill="var(--fg)"
            />
            <!-- 鸟喙 -->
            <path d="M 20 -4 L 26 -2 L 20 0 Z" fill="var(--gold, #b8860b)" />
            <!-- 眼睛 -->
            <circle cx="16" cy="-4" r="1.2" fill="var(--panel-2)" />
            <!-- 尾羽 -->
            <path d="M -14 -8 L -28 -14 L -22 -6 Z" fill="var(--fg)" />
            <!-- 爪足立于枝头 -->
            <path
              v-if="birdState === 'sitting'"
              d="M 2 10 L 0 16 M 8 10 L 10 16"
              stroke="var(--gold)"
              stroke-width="1.2"
              stroke-linecap="round"
            />
          </g>

          <!-- 宣纸案面底部散花数理标签 -->
          <g class="ground-metrics" transform="translate(20, 318)">
            <text x="0" y="0" class="metric-text">
              上枝摇落（天数）：<tspan class="metric-val">{{ fallenUpper }}</tspan> 瓣
              &nbsp;|&nbsp;
              下枝摇落（地数）：<tspan class="metric-val">{{ fallenLower }}</tspan> 瓣
            </text>
          </g>
        </svg>

        <!-- 拖拽提示层 -->
        <div class="drag-cue" :class="{ hide: isDragging || fallenUpper + fallenLower > 0 }">
          <span class="cue-icon">↕</span>
          <span>按住老梅枝下拉放手，回弹振落花瓣</span>
        </div>
      </div>

      <!-- 案头交互器具行（4 枚典雅木刻按钮） -->
      <div class="bench-controls">
        <button class="action-wood-btn" @click="shakeBranchBtn">
          <span class="btn-glyph">⌥</span> 轻摇梅枝
        </button>
        <button class="action-wood-btn" @click="gustWindBtn">
          <span class="btn-glyph">༄</span> 清风拂面
        </button>
        <button class="action-wood-btn special" @click="birdsStartleBtn">
          <span class="btn-glyph">𓅪</span> 二雀惊飞
        </button>
        <button class="action-wood-btn outline" @click="resetAll">
          <span class="btn-glyph">🧹</span> 扫红复位
        </button>
      </div>

      <!-- 成卦推演展板 -->
      <transition name="pop">
        <div v-if="oracleResult" class="oracle-reveal-card">
          <div class="reveal-top">
            <div class="gua-pair">
              <!-- 上卦 -->
              <div class="gua-badge">
                <span class="badge-role">上卦 · 天</span>
                <span class="badge-symbol">{{ TRIG_SYMBOL[oracleResult.chart.upperName] }}</span>
                <b class="badge-name">{{ oracleResult.chart.upperName }}为{{ TRIG_DESC[oracleResult.chart.upperName] }}</b>
                <small>（落瓣 {{ oracleResult.n1 }} 归除得 {{ oracleResult.chart.upperName }}）</small>
              </div>

              <div class="gua-bridge">
                <span class="bridge-cross">✕</span>
                <span class="moving-tag">动爻 · 第{{ oracleResult.mv }}爻</span>
              </div>

              <!-- 下卦 -->
              <div class="gua-badge">
                <span class="badge-role">下卦 · 地</span>
                <span class="badge-symbol">{{ TRIG_SYMBOL[oracleResult.chart.lowerName] }}</span>
                <b class="badge-name">{{ oracleResult.chart.lowerName }}为{{ TRIG_DESC[oracleResult.chart.lowerName] }}</b>
                <small>（落瓣 {{ oracleResult.n2 }} 归除得 {{ oracleResult.chart.lowerName }}）</small>
              </div>
            </div>

            <!-- 卦象结穴印 -->
            <div class="oracle-verdict-box">
              <div class="hex-name">
                本卦【{{ oracleResult.chart.upperName }}{{ oracleResult.chart.lowerName }}】 → 之卦【{{ oracleResult.chart.changedUpper ?? oracleResult.chart.upperName }}{{ oracleResult.chart.changedLower ?? oracleResult.chart.lowerName }}】
              </div>
              <p class="verdict-summary">
                体用研判：以 <b>{{ oracleResult.chart.tiName }}（{{ TRIG_WUXING[oracleResult.chart.tiName] }}）</b> 为体，
                以 <b>{{ oracleResult.chart.yongName }}（{{ TRIG_WUXING[oracleResult.chart.yongName] }}）</b> 为用。
                【{{ oracleResult.chart.verdict.level }}】{{ oracleResult.chart.verdict.text }}
              </p>
            </div>
          </div>

          <div class="allusion-footnote">
            <b class="foot-seal">原典</b>
            <span>
              「辰年十二月十七日申时，康节先生偶观梅，见二雀争枝坠地。先生曰：天地之动，必有其机。今二雀争枝坠地，怪也，因起此卦。」
            </span>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>

<style scoped>
.plum-oracle-desk {
  margin-top: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.desk-woodblock-border {
  border: var(--rule-mid) solid var(--line);
  background: var(--panel);
  border-radius: var(--r-sm);
  padding: var(--sp-4);
  box-shadow: inset 0 0 0 1px var(--rule-hair) color-mix(in srgb, var(--line) 40%, transparent);
}

/* 典雅抬头 */
.oracle-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: var(--rule-hair) dashed var(--line);
  margin-bottom: var(--sp-3);
}

.header-seal-block {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.classic-seal {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  background: var(--vermilion, #a63428);
  color: var(--on-accent, #fff);
  font-family: var(--display);
  font-size: 1.1rem;
  font-weight: 700;
  border-radius: 2px;
  letter-spacing: 2px;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, #fff 25%, transparent);
}

.classic-title {
  margin: 0;
  font-family: var(--display);
  font-size: 1.05rem;
  color: var(--fg);
  letter-spacing: 0.5px;
}

.classic-subtitle {
  margin: 2px 0 0;
  font-size: 0.8rem;
  color: var(--dim);
}

.hour-tag-box {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: 4px var(--sp-3);
  border-radius: var(--r-sm);
}
.hour-lead {
  font-size: 0.7rem;
  color: var(--dim);
}
.hour-zhi {
  font-family: var(--display);
  font-size: 0.9rem;
  color: var(--gold);
  font-weight: 700;
}

/* 水墨互动舞台 */
.stage-wrap {
  position: relative;
  background: color-mix(in srgb, var(--panel-2) 60%, var(--inset));
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  overflow: hidden;
  touch-action: none;
  cursor: grab;
  user-select: none;
}
.stage-wrap:active {
  cursor: grabbing;
}

.plum-canvas {
  width: 100%;
  height: auto;
  min-height: 280px;
  display: block;
}

.bg-watermark {
  font-family: var(--display);
  font-size: 11px;
  fill: var(--dim);
  opacity: 0.4;
  letter-spacing: 2px;
}

.main-bark {
  transition: d 0.05s ease;
}

.blossom-cluster {
  transform-origin: center center;
  transition: transform 0.05s ease-out;
}
.blossom-cluster.is-falling {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.15));
}
.blossom-cluster.is-ground {
  opacity: 0.92;
}

.metric-text {
  font-family: var(--display);
  font-size: 12px;
  fill: var(--dim);
}
.metric-val {
  fill: var(--gold);
  font-weight: 700;
  font-size: 14px;
}

.drag-cue {
  position: absolute;
  top: 14px;
  left: 50%;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: color-mix(in srgb, var(--panel) 85%, transparent);
  border: var(--rule-hair) solid var(--line);
  padding: 4px var(--sp-3);
  border-radius: 999px;
  font-size: 0.78rem;
  color: var(--dim);
  pointer-events: none;
  transition: opacity var(--dur-med) ease;
}
.drag-cue.hide {
  opacity: 0;
}
.cue-icon {
  font-weight: 700;
  color: var(--gold);
}

/* 交互器具控制行 */
.bench-controls {
  display: flex;
  gap: var(--sp-2);
  flex-wrap: wrap;
  margin-top: var(--sp-3);
}

.action-wood-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  font-family: var(--display);
  font-size: 0.85rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.action-wood-btn:hover {
  border-color: var(--gold);
  background: var(--panel-3);
  color: var(--gold);
}
.action-wood-btn.special {
  border-color: color-mix(in srgb, var(--gold) 40%, var(--line));
  background: color-mix(in srgb, var(--gold) 8%, var(--panel-2));
}
.action-wood-btn.special:hover {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 15%, var(--panel-2));
}
.action-wood-btn.outline {
  margin-left: auto;
  color: var(--dim);
}

.btn-glyph {
  font-size: 0.95rem;
  color: var(--gold);
}

/* 成卦推演展板 */
.oracle-reveal-card {
  margin-top: var(--sp-3);
  border: var(--rule-hair) solid var(--gold);
  border-top: var(--rule-mid) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 5%, var(--panel));
  border-radius: var(--r-sm);
  padding: var(--sp-4);
}

.reveal-top {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.gua-pair {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-4);
  flex-wrap: wrap;
}

.gua-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-3) var(--sp-4);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  min-width: 140px;
}
.badge-role {
  font-size: 0.72rem;
  color: var(--dim);
  margin-bottom: 2px;
}
.badge-symbol {
  font-size: 1.8rem;
  line-height: 1;
  color: var(--gold);
  margin: 4px 0;
}
.badge-name {
  font-family: var(--display);
  font-size: 0.95rem;
  color: var(--fg);
}
.badge-badge small {
  font-size: 0.7rem;
  color: var(--dim);
}

.gua-bridge {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.bridge-cross {
  color: var(--dim);
  font-size: 0.85rem;
}
.moving-tag {
  display: inline-block;
  padding: 2px 6px;
  background: var(--vermilion, #a63428);
  color: var(--on-accent, #fff);
  font-family: var(--display);
  font-size: 0.72rem;
  border-radius: 2px;
  font-weight: 700;
}

.oracle-verdict-box {
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--gold);
  padding: var(--sp-3);
  border-radius: var(--r-sm);
}
.hex-name {
  font-family: var(--display);
  font-size: 1rem;
  color: var(--gold);
  font-weight: 700;
  margin-bottom: 4px;
}
.verdict-summary {
  margin: 0;
  font-size: 0.88rem;
  line-height: var(--lh-loose);
  color: var(--fg);
}
.verdict-summary b {
  color: var(--gold);
}

.allusion-footnote {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  padding-top: var(--sp-2);
  border-top: var(--rule-hair) dashed var(--line);
  font-size: 0.78rem;
  color: var(--dim);
  line-height: var(--lh-loose);
}
.foot-seal {
  display: inline-block;
  padding: 0 4px;
  background: var(--panel-3);
  border: var(--rule-hair) solid var(--line);
  color: var(--fg);
  font-family: var(--display);
  font-size: 0.7rem;
  border-radius: 2px;
  white-space: nowrap;
}

.pop-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
}
.pop-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.pop-leave-active {
  display: none;
}
</style>