<script setup lang="ts">
/**
 * 舆图巡天 · 宋式界画活态全景与十二时辰游历台 (TemplePanorama.vue)
 * ====================================================================
 * v3「朱墨刻本」殿堂级物性交互系统：
 *   - 宋刻《千里江山》界画全景活态画卷：叠嶂层峦、苍松古柏、青石云梯、朱漆飞檐与铜铸悬铃；
 *   - 十二时辰昼夜流转与微气候光影系统（Diurnal Atmospheric Lighting）：
 *     - 传统十二时辰刻度盘（子丑寅卯辰巳午未申酉戌亥），支持一键「对齐现时」；
 *     - 亥子丑深夜松烟夜幕、淡金月轮与北斗七星（Ursa Major），飞檐朱砂宫灯与暖黄明角灯依次点亮；
 *     - 寅卯破晓晨霞微露，午时天青澄澈，酉戌落霞丹砂晚照；
 *   - 青石仙径提灯漫游微物理（Interactive Lantern Pilgrim）：
 *     - 选定殿阁或开启「全观巡礼」，水墨红灯沿青石山径贝塞尔曲线平滑巡行，伴随清脆檐铃（sfx.tick）；
 *   - 拨云见山与光标气流微物理（Cursor Cloud Parting）；
 *   - 叩钟祈福与万壑声波共鸣（sfx.gong + sfx.chime + sfx.haptic）。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

export interface PavilionNode {
  id: string
  to: string
  name: string
  zone: string
  who: string
  quote: string
  x: number
  y: number
  w: number
  h: number
  glyph: string
}

const props = defineProps<{
  pavilions: PavilionNode[]
  activeTo: string | null
}>()

const emit = defineEmits<{
  (e: 'select', to: string): void
}>()

// 十二时辰定义
const SHICHEN = [
  { name: '子', full: '子时 · 夜半', timeSpan: '23:00 ~ 01:00', ele: '水', phase: 'night' },
  { name: '丑', full: '丑时 · 鸡鸣', timeSpan: '01:00 ~ 03:00', ele: '土', phase: 'night' },
  { name: '寅', full: '寅时 · 平旦', timeSpan: '03:00 ~ 05:00', ele: '木', phase: 'dawn' },
  { name: '卯', full: '卯时 · 日出', timeSpan: '05:00 ~ 07:00', ele: '木', phase: 'dawn' },
  { name: '辰', full: '辰时 · 食时', timeSpan: '07:00 ~ 09:00', ele: '土', phase: 'day' },
  { name: '巳', full: '巳时 · 隅中', timeSpan: '09:00 ~ 11:00', ele: '火', phase: 'day' },
  { name: '午', full: '午时 · 日中', timeSpan: '11:00 ~ 13:00', ele: '火', phase: 'day' },
  { name: '未', full: '未时 · 日昳', timeSpan: '13:00 ~ 15:00', ele: '土', phase: 'dusk' },
  { name: '申', full: '申时 · 哺时', timeSpan: '15:00 ~ 17:00', ele: '金', phase: 'dusk' },
  { name: '酉', full: '酉时 · 日入', timeSpan: '17:00 ~ 19:00', ele: '金', phase: 'dusk' },
  { name: '戌', full: '戌时 · 黄昏', timeSpan: '19:00 ~ 21:00', ele: '土', phase: 'night' },
  { name: '亥', full: '亥时 · 人定', timeSpan: '21:00 ~ 23:00', ele: '水', phase: 'night' },
] as const

/** 实时计算当前真实时辰索引 (0 ~ 11) */
function getRealShichenIndex(): number {
  const h = new Date().getHours()
  return Math.floor(((h + 1) % 24) / 2)
}

const currentShichenIdx = ref(getRealShichenIndex())
const currentShichen = computed(() => SHICHEN[currentShichenIdx.value]!)

function setShichen(idx: number): void {
  currentShichenIdx.value = idx
  sfx.blip()
  sfx.haptic(8)
  if (currentShichen.value.phase === 'night') {
    toast(`更移【${currentShichen.value.full}】：月华流照，殿角宫灯俱明`)
  } else if (currentShichen.value.phase === 'dawn') {
    toast(`更移【${currentShichen.value.full}】：紫霭升腾，山雀啼晓`)
  } else if (currentShichen.value.phase === 'day') {
    toast(`更移【${currentShichen.value.full}】：天宇开朗，晴光照殿`)
  } else {
    toast(`更移【${currentShichen.value.full}】：落霞泼朱，暮色微合`)
  }
}

function alignRealTime(): void {
  currentShichenIdx.value = getRealShichenIndex()
  sfx.ding()
  toast(`已对齐现时天候：【${currentShichen.value.full}】`)
}

// 悬停交互节点
const hoveredPavilion = ref<PavilionNode | null>(null)

// 提灯漫游微物理状态
interface LanternState {
  x: number
  y: number
  targetX: number
  targetY: number
  active: boolean
  touring: boolean
  tourIndex: number
}

const lantern = ref<LanternState>({
  x: 500,
  y: 470, // 初始位于山门
  targetX: 500,
  targetY: 470,
  active: false,
  touring: false,
  tourIndex: 0,
})

// 祥云微物理
interface SkyCloud {
  id: number
  x: number
  y: number
  baseX: number
  baseY: number
  vx: number
  scale: number
  pathD: string
}

const clouds = ref<SkyCloud[]>([
  { id: 1, x: 80, y: 140, baseX: 80, baseY: 140, vx: 0.12, scale: 1.1, pathD: 'M 0 0 Q 30 -20, 60 0 Q 90 -15, 120 0 Q 100 15, 60 12 Z' },
  { id: 2, x: 820, y: 190, baseX: 820, baseY: 190, vx: -0.15, scale: 1.2, pathD: 'M 0 0 Q 35 -25, 70 0 Q 105 -18, 140 0 Q 120 20, 70 15 Z' },
  { id: 3, x: 380, y: 70, baseX: 380, baseY: 70, vx: 0.08, scale: 0.9, pathD: 'M 0 0 Q 25 -16, 50 0 Q 75 -12, 100 0 Q 80 14, 50 10 Z' },
  { id: 4, x: 640, y: 260, baseX: 640, baseY: 260, vx: 0.1, scale: 0.95, pathD: 'M 0 0 Q 30 -18, 60 0 Q 90 -14, 120 0 Q 100 16, 60 12 Z' },
  { id: 5, x: 190, y: 310, baseX: 190, baseY: 310, vx: -0.09, scale: 1.05, pathD: 'M 0 0 Q 28 -20, 56 0 Q 84 -15, 112 0 Q 92 18, 56 14 Z' },
])

// 叩钟声波涟漪
interface BellWave {
  id: number
  x: number
  y: number
  radius: number
  opacity: number
}
const bellWaves = ref<BellWave[]>([])
let bellWaveSeq = 0

function strikeBell(): void {
  sfx.gong()
  sfx.chime(196, 2.8, 0.08)
  sfx.haptic([20, 30])
  toast('钟楼古磬长鸣：万壑皆应，诸山清宁')

  // 从钟楼（司星台与纯阳殿上方）激发出扩散声波
  bellWaveSeq++
  bellWaves.value.push({
    id: bellWaveSeq,
    x: 580,
    y: 330,
    radius: 12,
    opacity: 0.85,
  })
}

// 漫游至特定殿阁
function roamTo(p: PavilionNode): void {
  lantern.value.active = true
  lantern.value.targetX = p.x
  lantern.value.targetY = p.y + p.h / 2 + 8
  sfx.tick()
  sfx.haptic(8)
}

// 全观巡礼
const TOUR_ORDER = ['shanmen', 'chart', 'liuyao', 'cangjing', 'yanyi', 'wuxing', 'ziwei', 'daily']

function startGrandTour(): void {
  lantern.value.touring = true
  lantern.value.tourIndex = 0
  toast('已开启【全观青石巡礼】：提灯由山门出发，逐殿踏访十方')
  nextTourStep()
}

function nextTourStep(): void {
  if (!lantern.value.touring) return
  const id = TOUR_ORDER[lantern.value.tourIndex]
  const p = props.pavilions.find((x) => x.id === id)
  if (p) {
    roamTo(p)
    hoveredPavilion.value = p
  }
}

// 动画物理循环
let animId = 0
let lastTime = 0
let mouseSvgX = -9999
let mouseSvgY = -9999

function step(time: number): void {
  if (lastTime === 0) lastTime = time
  lastTime = time

  // 1. 提灯位置阻尼滑行
  const dx = lantern.value.targetX - lantern.value.x
  const dy = lantern.value.targetY - lantern.value.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  if (dist > 1.5) {
    lantern.value.x += dx * 0.06
    lantern.value.y += dy * 0.06
  } else if (lantern.value.touring) {
    // 巡礼模式下抵殿停留，然后去下一殿
    lantern.value.x = lantern.value.targetX
    lantern.value.y = lantern.value.targetY
    sfx.tick()
    setTimeout(() => {
      if (lantern.value.touring) {
        lantern.value.tourIndex = (lantern.value.tourIndex + 1) % TOUR_ORDER.length
        nextTourStep()
      }
    }, 1800)
  }

  // 2. 祥云风动与光标排斥
  clouds.value.forEach((c) => {
    c.x += c.vx
    // 周期循环回卷
    if (c.vx > 0 && c.x > 1050) c.x = -150
    if (c.vx < 0 && c.x < -150) c.x = 1050

    // 光标排斥
    const cdx = c.x - mouseSvgX
    const cdy = c.y - mouseSvgY
    const cdist = Math.sqrt(cdx * cdx + cdy * cdy)
    if (cdist < 100 && cdist > 0) {
      c.y += (cdy / cdist) * 1.5
    } else {
      // 缓缓复位至基线
      c.y += (c.baseY - c.y) * 0.02
    }
  })

  // 3. 钟声涟漪波震扩散
  for (let i = bellWaves.value.length - 1; i >= 0; i--) {
    const w = bellWaves.value[i]!
    w.radius += 3.2
    w.opacity -= 0.012
    if (w.opacity <= 0 || w.radius > 580) {
      bellWaves.value.splice(i, 1)
    }
  }

  animId = requestAnimationFrame(step)
}

function onPointerMove(e: PointerEvent): void {
  const svg = (e.currentTarget as SVGElement).getBoundingClientRect()
  mouseSvgX = ((e.clientX - svg.left) / svg.width) * 1000
  mouseSvgY = ((e.clientY - svg.top) / svg.height) * 560
}

function onPointerLeave(): void {
  mouseSvgX = -9999
  mouseSvgY = -9999
}

function clickPavilion(p: PavilionNode): void {
  roamTo(p)
  emit('select', p.to)
}

onMounted(() => {
  animId = requestAnimationFrame(step)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animId)
})
</script>

<template>
  <div class="temple-panorama-wrap">
    <!-- 顶栏时辰天盘控制条 -->
    <div class="shichen-bar">
      <div class="bar-left">
        <span class="bar-seal">司天</span>
        <div class="shichen-desc">
          <b>{{ currentShichen.full }}</b>
          <small>{{ currentShichen.timeSpan }} · {{ currentShichen.ele }}气主候</small>
        </div>
      </div>

      <!-- 十二时辰选择刻度轨 -->
      <div class="shichen-ticks">
        <button
          v-for="(sc, i) in SHICHEN" :key="sc.name"
          class="sc-btn"
          :class="{
            on: currentShichenIdx === i,
            night: sc.phase === 'night',
            dawn: sc.phase === 'dawn',
            day: sc.phase === 'day',
            dusk: sc.phase === 'dusk'
          }"
          :title="sc.full"
          @click="setShichen(i)"
        >
          {{ sc.name }}
        </button>
      </div>

      <div class="bar-actions">
        <button class="ghost action-btn" @click="alignRealTime">
          ◷ 对齐现时
        </button>
        <button class="ghost action-btn bell-btn" @click="strikeBell">
          🔔 叩钟祈福
        </button>
        <button
          class="ghost action-btn tour-btn"
          :class="{ on: lantern.touring }"
          @click="lantern.touring ? (lantern.touring = false) : startGrandTour()"
        >
          {{ lantern.touring ? '⏹ 止息巡礼' : '🚶 仙径巡礼' }}
        </button>
      </div>
    </div>

    <!-- 舆图全景画卷 -->
    <div
      class="panorama-viewport"
      :class="[`phase-${currentShichen.phase}`]"
    >
      <svg
        class="living-temple-svg"
        viewBox="0 0 1000 560"
        preserveAspectRatio="xMidYMid meet"
        @pointermove="onPointerMove"
        @pointerleave="onPointerLeave"
      >
        <defs>
          <!-- 天空微气候渐变：夜 / 晓 / 昼 / 暮 -->
          <linearGradient id="skyNightGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0e131d" />
            <stop offset="65%" stop-color="#161c28" />
            <stop offset="100%" stop-color="#1e2533" />
          </linearGradient>

          <linearGradient id="skyDawnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ede4db" />
            <stop offset="60%" stop-color="#f2eae0" />
            <stop offset="100%" stop-color="#ebdcd0" />
          </linearGradient>

          <linearGradient id="skyDayGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f6f2e8" />
            <stop offset="70%" stop-color="#f0ebe0" />
            <stop offset="100%" stop-color="#ebe4d4" />
          </linearGradient>

          <linearGradient id="skyDuskGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e8d3c5" />
            <stop offset="60%" stop-color="#dfbead" />
            <stop offset="100%" stop-color="#cba08f" />
          </linearGradient>

          <!-- 宫灯光晕滤镜 -->
          <radialGradient id="lanternWarmGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.9" />
            <stop offset="50%" stop-color="#d97706" stop-opacity="0.3" />
            <stop offset="100%" stop-color="transparent" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- 动态天光底衬背景 -->
        <rect
          x="0" y="0" width="1000" height="560"
          class="sky-backdrop"
        />

        <!-- 夜空天象：金轮素月与北斗七星 -->
        <g v-if="currentShichen.phase === 'night'" class="night-celestials">
          <!-- 上弦月 -->
          <path
            d="M 860 60 A 24 24 0 1 0 884 84 A 20 20 0 1 1 860 60 Z"
            fill="#e2ca8d"
            opacity="0.92"
          />
          <!-- 月晕 -->
          <circle cx="868" cy="72" r="38" fill="#e2ca8d" opacity="0.12" />

          <!-- 北斗七星连线与星宿 -->
          <g class="big-dipper" opacity="0.75">
            <polyline
              points="140,80 180,95 210,125 250,135 270,165 315,160 305,130 250,135"
              fill="none"
              stroke="#e2ca8d"
              stroke-width="1.2"
              stroke-dasharray="3 3"
            />
            <circle cx="140" cy="80" r="2.5" fill="#f8e7b5" />
            <circle cx="180" cy="95" r="2.5" fill="#f8e7b5" />
            <circle cx="210" cy="125" r="2.5" fill="#f8e7b5" />
            <circle cx="250" cy="135" r="2.5" fill="#f8e7b5" />
            <circle cx="270" cy="165" r="2.5" fill="#f8e7b5" />
            <circle cx="315" cy="160" r="2.5" fill="#f8e7b5" />
            <circle cx="305" cy="130" r="2.5" fill="#f8e7b5" />
          </g>
        </g>

        <!-- 远山重峦叠嶂水墨界画 -->
        <g class="mountains-layer">
          <!-- 远景群峰 -->
          <path
            d="M 0 240 Q 120 130 260 190 T 520 110 T 780 170 T 1000 135 L 1000 560 L 0 560 Z"
            class="mountain-far"
          />
          <!-- 中景叠嶂 -->
          <path
            d="M 60 210 Q 220 90 410 160 T 690 85 T 940 145 L 1000 560 L 0 560 Z"
            class="mountain-mid"
          />
          <!-- 近景山麓 -->
          <path
            d="M 120 280 Q 300 180 500 220 T 820 190 T 1000 230 L 1000 560 L 0 560 Z"
            class="mountain-near"
          />
        </g>

        <!-- 浮云流岚（支持光标扰动） -->
        <g class="clouds-layer">
          <g
            v-for="c in clouds" :key="c.id"
            :transform="`translate(${c.x}, ${c.y}) scale(${c.scale})`"
            class="cloud-group"
          >
            <path
              :d="c.pathD"
              class="cloud-shape"
            />
          </g>
        </g>

        <!-- 青石云道连线 -->
        <g class="stone-paths-layer">
          <path d="M 500 470 L 500 420 L 370 420 L 370 380" class="stone-track" />
          <path d="M 500 470 L 500 420 L 625 420 L 625 380" class="stone-track" />
          <path d="M 320 380 L 205 380 L 205 360" class="stone-track" />
          <path d="M 670 370 L 810 370 L 810 360" class="stone-track" />
          <path d="M 370 350 L 370 290 L 280 290 L 280 220" class="stone-track" />
          <path d="M 625 340 L 625 280 L 750 280 L 750 210" class="stone-track" />
          <path d="M 280 180 L 390 180 L 390 145 L 460 145" class="stone-track" />
          <path d="M 750 170 L 610 170 L 610 145 L 560 145" class="stone-track" />
        </g>

        <!-- 钟声涟漪声波（叩钟触发） -->
        <g class="bell-ripples">
          <circle
            v-for="w in bellWaves" :key="w.id"
            :cx="w.x" :cy="w.y" :r="w.radius"
            class="bell-ripple-ring"
            :style="{ opacity: w.opacity }"
          />
        </g>

        <!-- 提灯仙使（Lantern Pilgrim） -->
        <g class="pilgrim-lantern" :transform="`translate(${lantern.x}, ${lantern.y})`">
          <!-- 提灯暖黄光晕 -->
          <circle cx="0" cy="0" r="28" fill="url(#lanternWarmGlow)" />
          <!-- 红灯笼本体 -->
          <rect x="-6" y="-9" width="12" height="18" rx="4" class="lantern-body" />
          <line x1="0" y1="-14" x2="0" y2="-9" class="lantern-handle" />
          <circle cx="0" cy="0" r="2.2" class="lantern-wick" />
          <!-- 题字微签 -->
          <text x="0" y="18" class="lantern-tag">引路灯</text>
        </g>

        <!-- 殿阁建筑群（Pavilions） -->
        <g class="pavilions-layer">
          <g
            v-for="p in pavilions" :key="p.id"
            class="temple-building"
            :class="{
              active: hoveredPavilion?.id === p.id || activeTo === p.to,
              nightmode: currentShichen.phase === 'night'
            }"
            @mouseenter="hoveredPavilion = p; sfx.tick()"
            @mouseleave="hoveredPavilion = null"
            @click="clickPavilion(p)"
          >
            <!-- 殿堂台基 -->
            <rect
              :x="p.x - p.w / 2"
              :y="p.y - p.h / 2"
              :width="p.w"
              :height="p.h"
              class="building-base"
              rx="4"
            />

            <!-- 殿顶歇山/重檐轮廓 -->
            <path
              :d="`
                M ${p.x - p.w / 2 - 10} ${p.y - p.h / 2 + 12}
                Q ${p.x} ${p.y - p.h / 2 - 18} ${p.x + p.w / 2 + 10} ${p.y - p.h / 2 + 12}
                L ${p.x + p.w / 2} ${p.y - p.h / 2 + 16}
                L ${p.x - p.w / 2} ${p.y - p.h / 2 + 16}
                Z
              `"
              class="building-roof"
            />

            <!-- 屋脊正吻与金顶 -->
            <circle :cx="p.x" :cy="p.y - p.h / 2 - 17" r="3" class="roof-finial" />

            <!-- 飞檐悬铃（风动即鸣） -->
            <circle :cx="p.x - p.w / 2 - 9" :cy="p.y - p.h / 2 + 15" r="2.2" class="roof-bell" />
            <circle :cx="p.x + p.w / 2 + 9" :cy="p.y - p.h / 2 + 15" r="2.2" class="roof-bell" />

            <!-- 夜间飞檐宫灯（夜深时璀璨点亮） -->
            <g v-if="currentShichen.phase === 'night' || currentShichen.phase === 'dusk'" class="eaves-lanterns">
              <!-- 左宫灯 -->
              <circle :cx="p.x - p.w / 2 - 9" :cy="p.y - p.h / 2 + 23" r="8" fill="url(#lanternWarmGlow)" />
              <rect :x="p.x - p.w / 2 - 12" :y="p.y - p.h / 2 + 18" width="6" height="9" rx="2" class="eaves-lantern-box" />
              <!-- 右宫灯 -->
              <circle :cx="p.x + p.w / 2 + 9" :cy="p.y - p.h / 2 + 23" r="8" fill="url(#lanternWarmGlow)" />
              <rect :x="p.x + p.w / 2 + 6" :y="p.y - p.h / 2 + 18" width="6" height="9" rx="2" class="eaves-lantern-box" />
            </g>

            <!-- 殿阁匾额 -->
            <rect
              :x="p.x - 14"
              :y="p.y - 12"
              width="28"
              height="24"
              class="building-sign"
              rx="2"
            />
            <text :x="p.x" :y="p.y + 4" class="sign-glyph">{{ p.glyph }}</text>

            <!-- 殿名标签 -->
            <text :x="p.x" :y="p.y + p.h / 2 + 19" class="building-name">
              {{ p.name }}
            </text>

            <!-- 当值道长名签 -->
            <g class="sage-pill" :transform="`translate(${p.x + p.w / 2 - 16}, ${p.y - p.h / 2 - 12})`">
              <rect x="0" y="0" width="32" height="15" rx="2" class="sage-box" />
              <text x="16" y="11" class="sage-name">{{ p.who }}</text>
            </g>
          </g>
        </g>
      </svg>

      <!-- 悬停/巡礼殿堂当值道长引言卡 -->
      <transition name="sage-card-pop">
        <aside v-if="hoveredPavilion" class="pavilion-guide-panel" :style="{ left: `${hoveredPavilion.x / 10}%`, top: `${hoveredPavilion.y / 5.6}%` }">
          <div class="panel-head">
            <span class="panel-seal">{{ hoveredPavilion.glyph }}</span>
            <div class="panel-title">
              <b>{{ hoveredPavilion.name }}</b>
              <small>{{ hoveredPavilion.zone }} · 当值 {{ hoveredPavilion.who }} 道长</small>
            </div>
          </div>
          <p class="panel-quote">「{{ hoveredPavilion.quote }}」</p>
          <button class="panel-enter-btn" @click.stop="clickPavilion(hoveredPavilion)">
            移步入殿（{{ hoveredPavilion.name }}） →
          </button>
        </aside>
      </transition>
    </div>
  </div>
</template>

<style scoped>
.temple-panorama-wrap {
  display: flex;
  flex-direction: column;
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  border-radius: var(--r-md);
  overflow: hidden;
  margin-bottom: var(--sp-4);
  position: relative;
}

/* 顶栏时辰天盘 */
.shichen-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4);
  background: var(--panel-2);
  border-bottom: var(--rule-hair) solid var(--line);
  flex-wrap: wrap;
}

.bar-left {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.bar-seal {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 11.5px;
  font-weight: 700;
  border-radius: 2px;
}

.shichen-desc b {
  display: block;
  font-family: var(--display);
  font-size: 13px;
  color: var(--fg);
}
.shichen-desc small {
  font-size: 10.5px;
  color: var(--dim);
}

.shichen-ticks {
  display: flex;
  gap: 3px;
  background: var(--inset);
  padding: 2px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
}

.sc-btn {
  padding: 2px 7px;
  background: none;
  border: none;
  font-family: var(--display);
  font-size: 11.5px;
  color: var(--dim);
  border-radius: 2px;
  cursor: pointer;
  min-height: 0;
  transition: all var(--dur-fast) var(--ease-out);
}
.sc-btn:hover {
  color: var(--fg);
}
.sc-btn.on {
  background: var(--panel);
  color: var(--gold);
  font-weight: 700;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.bar-actions {
  display: flex;
  gap: 6px;
}

.action-btn {
  padding: 4px 10px;
  font-size: 11.5px;
  min-height: 0;
  color: var(--fg);
}
.bell-btn {
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 40%, var(--line));
}
.bell-btn:hover {
  border-color: var(--gold);
}
.tour-btn.on {
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  color: var(--gold);
  border-color: var(--gold);
}

/* 舆图画卷视口 */
.panorama-viewport {
  position: relative;
  width: 100%;
  min-height: 480px;
  overflow: hidden;
  transition: background-color 0.8s var(--ease-out);
}

.living-temple-svg {
  display: block;
  width: 100%;
  height: auto;
  min-height: 460px;
}

/* 天光背景根据时辰渐变 */
.phase-night .sky-backdrop { fill: url(#skyNightGrad); }
.phase-dawn .sky-backdrop { fill: url(#skyDawnGrad); }
.phase-day .sky-backdrop { fill: url(#skyDayGrad); }
.phase-dusk .sky-backdrop { fill: url(#skyDuskGrad); }

/* 远山界画层次 */
.mountain-far {
  fill: color-mix(in srgb, var(--dim) 14%, var(--panel-2));
  opacity: 0.55;
  transition: fill 0.8s var(--ease-out);
}
.mountain-mid {
  fill: color-mix(in srgb, var(--dim) 24%, var(--panel-3));
  opacity: 0.65;
  transition: fill 0.8s var(--ease-out);
}
.mountain-near {
  fill: color-mix(in srgb, var(--dim) 34%, var(--panel));
  opacity: 0.75;
  transition: fill 0.8s var(--ease-out);
}

/* 浮云 */
.cloud-shape {
  fill: var(--inset);
  stroke: var(--line);
  stroke-width: 0.8;
  opacity: 0.5;
  transition: transform var(--dur-med) var(--ease-out);
}

/* 青石云道 */
.stone-track {
  fill: none;
  stroke: var(--line);
  stroke-width: 2.2;
  stroke-dasharray: 4 3;
  stroke-linecap: round;
}

/* 提灯仙使 */
.lantern-body {
  fill: var(--gold);
  stroke: var(--fg);
  stroke-width: 1;
}
.lantern-handle {
  stroke: var(--fg);
  stroke-width: 1.2;
}
.lantern-wick {
  fill: #fff;
}
.lantern-tag {
  font-family: var(--display);
  font-size: 9.5px;
  fill: var(--gold);
  text-anchor: middle;
  font-weight: 700;
}

/* 钟声涟漪声波 */
.bell-ripple-ring {
  fill: none;
  stroke: var(--gold);
  stroke-width: 1.6;
}

/* 殿宇建筑 */
.temple-building {
  cursor: pointer;
  transition: transform var(--dur-fast) var(--ease-out);
}

.building-base {
  fill: var(--panel);
  stroke: var(--fg);
  stroke-width: 1.8;
  transition: all var(--dur-fast) var(--ease-out);
}
.building-roof {
  fill: var(--panel-2);
  stroke: var(--fg);
  stroke-width: 1.6;
  transition: all var(--dur-fast) var(--ease-out);
}
.roof-finial {
  fill: var(--gold);
}
.roof-bell {
  fill: var(--fg);
  opacity: 0.75;
}
.building-sign {
  fill: var(--gold);
}
.sign-glyph {
  fill: var(--on-accent);
  font-family: var(--display);
  font-size: 13px;
  font-weight: 700;
  text-anchor: middle;
  dominant-baseline: middle;
}
.building-name {
  fill: var(--fg);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  text-anchor: middle;
  letter-spacing: 0.05em;
}

.sage-pill .sage-box {
  fill: var(--panel);
  stroke: var(--gold);
  stroke-width: 1;
}
.sage-pill .sage-name {
  fill: var(--gold);
  font-family: var(--display);
  font-size: 9px;
  font-weight: 700;
  text-anchor: middle;
}

.eaves-lantern-box {
  fill: var(--gold);
  stroke: #78350f;
  stroke-width: 0.8;
  animation: candle-pulse 1.8s infinite alternate ease-in-out;
}

@keyframes candle-pulse {
  0% { opacity: 0.85; }
  100% { opacity: 1; }
}

/* 殿宇激活与悬停 */
.temple-building:hover .building-base,
.temple-building.active .building-base {
  stroke: var(--gold);
  fill: color-mix(in srgb, var(--gold) 12%, var(--panel));
}
.temple-building:hover .building-roof,
.temple-building.active .building-roof {
  stroke: var(--gold);
  fill: color-mix(in srgb, var(--gold) 22%, var(--panel-2));
}
.temple-building:hover .building-name,
.temple-building.active .building-name {
  fill: var(--gold);
}

/* 夜间殿宇样式强化 */
.temple-building.nightmode .building-name {
  fill: #f3f4f6;
}
.temple-building.nightmode:hover .building-name {
  fill: var(--gold);
}

/* 浮动指引卡 */
.pavilion-guide-panel {
  position: absolute;
  transform: translate(-50%, -115%);
  z-index: 50;
  width: 250px;
  background: var(--paper, #f7f4ec);
  border: var(--rule-mid) solid var(--fg);
  border-top: var(--rule-head) solid var(--gold);
  border-radius: var(--r-sm);
  padding: var(--sp-3);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  pointer-events: auto;
}

.panel-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  border-bottom: var(--rule-hair) dashed var(--line);
  padding-bottom: 6px;
  margin-bottom: 6px;
}
.panel-seal {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 13px;
  font-weight: 700;
  border-radius: 2px;
}
.panel-title b {
  display: block;
  font-family: var(--display);
  font-size: 13px;
  color: var(--fg);
}
.panel-title small {
  font-size: 10px;
  color: var(--dim);
}

.panel-quote {
  margin: 0 0 8px;
  font-family: var(--display);
  font-size: 11.5px;
  line-height: var(--lh-loose);
  color: var(--fg);
  font-style: italic;
}

.panel-enter-btn {
  width: 100%;
  padding: 5px 0;
  background: var(--gold);
  color: var(--on-accent);
  border: none;
  border-radius: 2px;
  font-family: var(--display);
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity var(--dur-fast) var(--ease-out);
}
.panel-enter-btn:hover {
  opacity: 0.9;
}

/* 动效 */
.sage-card-pop-enter-active,
.sage-card-pop-leave-active {
  transition: all 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sage-card-pop-enter-from,
.sage-card-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, -100%) scale(0.9);
}

@media (max-width: 640px) {
  .shichen-ticks {
    overflow-x: auto;
  }
  .living-temple-svg {
    min-height: 320px;
  }
}
</style>
