<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { sfx } from '../lib/sfx'

export interface RadarItem { name: string; score: number; max: number }

const props = defineProps<{ items: RadarItem[] }>()

const CX = 150
const CY = 140
const R = 105
const progress = ref(0)
const hover = ref<number | null>(null)
let raf = 0
const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function animateTo(target: number): void {
  cancelAnimationFrame(raf)
  if (reducedMotion) {
    progress.value = target
    return
  }
  const from = progress.value
  const t0 = performance.now()
  const step = (t: number): void => {
    const k = Math.min(1, (t - t0) / 900)
    const e = 1 - Math.pow(1 - k, 3)
    progress.value = from + (target - from) * e
    if (k < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}
onMounted(() => animateTo(1))
watch(() => props.items, () => { progress.value = 0.05; animateTo(1) })
onBeforeUnmount(() => cancelAnimationFrame(raf))

const N = computed(() => props.items.length)

function pt(i: number, ratio: number): [number, number] {
  const ang = (Math.PI * 2 * i) / N.value - Math.PI / 2
  return [CX + R * ratio * Math.cos(ang), CY + R * ratio * Math.sin(ang)]
}

const rings = computed(() => [0.25, 0.5, 0.75, 1].map((rr) => ({
  pts: props.items.map((_, i) => pt(i, rr)).map((p) => p.join(',')).join(' '),
})))

const spokes = computed(() => props.items.map((_, i) => pt(i, 1)))

function ratioOf(it: RadarItem): number {
  return Math.max(0.02, Math.min(1, it.score / it.max)) * progress.value
}

const dataPoly = computed(() =>
  props.items
    .map((it, i) => {
      const p = pt(i, ratioOf(it))
      return `${p[0].toFixed(1)},${p[1].toFixed(1)}`
    })
    .join(' '),
)

/** hover 扇区：从中心到顶点的楔形，用于点击热区与视觉反馈 */
function wedgePath(i: number): string {
  const half = Math.PI / N.value
  const ang = (Math.PI * 2 * i) / N.value - Math.PI / 2
  const a0 = ang - half
  const a1 = ang + half
  const x0 = CX + R * Math.cos(a0)
  const y0 = CY + R * Math.sin(a0)
  const x1 = CX + R * Math.cos(a1)
  const y1 = CY + R * Math.sin(a1)
  return `M ${CX} ${CY} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`
}

const labels = computed(() =>
  props.items.map((it, i) => {
    const p = pt(i, 1.18)
    return { x: p[0], y: p[1], name: it.name, score: it.score.toFixed(1), max: it.max, pct: ((it.score / it.max) * 100).toFixed(0), anchor: p[0] > CX + 8 ? 'start' : p[0] < CX - 8 ? 'end' : 'middle' }
  }),
)

let lastPtr = 'mouse'

function onWedge(i: number): void {
  // 触屏合成 mouseenter 先于 click，若在此开箱会被 toggle 立刻关掉
  if (lastPtr === 'touch') return
  hover.value = i
  sfx.tick()
}

/** 点按固定/取消：触屏没有 hover */
function toggleWedge(i: number): void {
  hover.value = hover.value === i ? null : i
  sfx.tick()
}
</script>

<template>
  <svg width="300" height="290" viewBox="0 0 300 290" class="radar" @pointerdown="lastPtr = $event.pointerType">
    <!-- 交互扇区（透明热区，置底） -->
    <path
      v-for="(_, i) in items" :key="'w' + i"
      :d="wedgePath(i)"
      :fill-opacity="hover === i ? 1 : 0"
      class="wedge"
      @mouseenter="onWedge(i)"
      @mouseleave="hover = null"
      @click="toggleWedge(i)"
    />
    <polygon v-for="(ring, i) in rings" :key="i" :points="ring.pts" class="grid" pointer-events="none" />
    <line v-for="(sp, i) in spokes" :key="'l' + i" :x1="CX" :y1="CY" :x2="sp[0]" :y2="sp[1]" class="grid" pointer-events="none" />
    <polygon :points="dataPoly" class="poly" pointer-events="none" />
    <circle
      v-for="(it, i) in items" :key="'d' + i"
      :cx="pt(i, ratioOf(it))[0]"
      :cy="pt(i, ratioOf(it))[1]"
      :r="hover === i ? 5.5 : 3.5"
      class="dot" :class="{ hot: hover === i }"
      pointer-events="none"
    />
    <text
      v-for="(lb, i) in labels" :key="'t' + i"
      :x="lb.x" :y="lb.y" :text-anchor="lb.anchor"
      class="lbl" :class="{ hot: hover === i }"
      @mouseenter="onWedge(i)"
      @mouseleave="hover = null"
      @click="toggleWedge(i)"
    >
      {{ lb.name }} <tspan class="val">{{ lb.score }}</tspan>
    </text>
    <g v-if="hover !== null" pointer-events="none">
      <rect :x="CX - 66" y="6" width="132" height="42" rx="2" class="tip-box" />
      <text :x="CX" y="23" text-anchor="middle" class="tip-name">{{ items[hover]!.name }} 得分</text>
      <text :x="CX" y="41" text-anchor="middle" class="tip-val">
        {{ items[hover]!.score.toFixed(1) }} / {{ items[hover]!.max }} · {{ labels[hover]!.pct }}%
      </text>
    </g>
  </svg>
</template>

<style scoped>
/* 七维雷达 · v3
   原来所有颜色都写死在 SVG 属性里：网格 #262d40、数据面 #e8c473、
   数据点 #ffe3a8/#5eead4、提示框 rgba(11,13,18,.88)。
   结果是六套皮肤下雷达图长得一模一样——竹纸上一张深蓝格子加一块近黑提示框。
   现在全部走令牌，网格是墨线、数据面是朱、提示框是纸。 */
.radar { max-width: 100%; }
.grid { fill: none; stroke: var(--line); stroke-width: var(--rule-hair); }
.poly {
  fill: color-mix(in srgb, var(--gold) 16%, transparent);
  stroke: var(--gold);
  stroke-width: var(--rule-mid);
}
.wedge { fill: color-mix(in srgb, var(--gold) 9%, transparent); transition: fill-opacity var(--dur-fast) var(--ease-out); }
.dot { fill: var(--gold); transition: r var(--dur-fast) var(--ease-out), fill var(--dur-fast) var(--ease-out); }
.dot.hot { fill: var(--teal); }
.lbl { font-size: 12px; fill: var(--dim); cursor: pointer; transition: fill var(--dur-fast) var(--ease-out); }
.lbl.hot { fill: var(--gold); }
.val { fill: var(--fg); font-family: var(--mono); font-variant-numeric: tabular-nums; }
/* 提示框＝夹在图上的一张纸签 */
.tip-box { fill: var(--panel); stroke: var(--gold); stroke-width: var(--rule-hair); }
.tip-name { font-size: 12px; fill: var(--dim); }
.tip-val { font-size: 13px; fill: var(--gold); font-family: var(--mono); font-variant-numeric: tabular-nums; }
</style>
