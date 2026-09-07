<script setup lang="ts">
/**
 * 命运长河：把大运画成一条蜿蜒的河。
 * 河段颜色 = 亲和度（青→金→红），小船停在当前年份，
 * 点击河段弹出该步大运的解读；河流虚线持续流动。
 */
import { computed, ref } from 'vue'
import { sfx } from '../lib/sfx'

export interface RiverStop {
  gz: string
  window: string
  fin: number
}

const props = defineProps<{ stops: RiverStop[] }>()
const sel = ref<number | null>(null)

const W = 860
const H = 210
const PAD_X = 46

/** 当前年份落在哪一段、段内进度 */
const NOW = new Date().getFullYear()

function startYear(w: string): number {
  return Number(w.split('–')[0])
}
function endYear(w: string): number {
  return Number(w.split('–')[1])
}

const selInfo = computed(() => (sel.value === null ? null : props.stops[sel.value] ?? null))

/** 顺/平/逆 三档色：原为 #5eead4 / #e8c473 / #f87171 三个硬编码霓虹值，
    六套皮肤下这条河一直是同一种青金红。 */
function color(fin: number): string {
  if (fin >= 0.6) return 'var(--teal)'
  if (fin >= 0.3) return 'var(--amber)'
  return 'var(--red)'
}
/** 标签描边用的淡版。原来是 color(fin) + '66' 拼十六进制透明度，
    换成 var() 之后 "var(--red)66" 是无效值，必须走 color-mix。 */
function colorSoft(fin: number): string {
  return `color-mix(in srgb, ${color(fin)} 45%, transparent)`
}

/** 河道中心线：柔和正弦波 */
function riverY(t: number): number {
  return H / 2 + Math.sin(t * Math.PI * 2) * 34
}
function pointAt(t: number): [number, number] {
  const x = PAD_X + t * (W - PAD_X * 2)
  return [x, riverY(t)]
}

const riverPath = computed(() => {
  const pts: string[] = []
  for (let i = 0; i <= 60; i++) {
    const t = i / 60
    const [x, y] = pointAt(t)
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return pts.join(' ')
})

/** 每段大运的河道区间 */
function segT(i: number): [number, number] {
  const n = props.stops.length || 1
  return [i / n, (i + 1) / n]
}
function segPath(i: number): string {
  const [t0, t1] = segT(i)
  const pts: string[] = []
  const steps = 14
  for (let k = 0; k <= steps; k++) {
    const t = t0 + ((t1 - t0) * k) / steps
    const [x, y] = pointAt(t)
    pts.push(`${k === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
  }
  return pts.join(' ')
}
function segMid(i: number): [number, number] {
  const [t0, t1] = segT(i)
  return pointAt((t0 + t1) / 2)
}

/** 小船位置：当前年定位所在段，再按段内年份占比插值（与 segT 的 i/n 坐标系一致） */
const boatPos = computed<[number, number]>(() => {
  if (!props.stops.length) return pointAt(0)
  const n = props.stops.length
  const y0 = startYear(props.stops[0]!.window)
  const y1 = endYear(props.stops[n - 1]!.window)
  const cur = Math.max(y0, Math.min(y1, NOW))
  for (let i = 0; i < n; i++) {
    const s = props.stops[i]!
    if (cur <= endYear(s.window) || i === n - 1) {
      // 段内按年格占比走：每年占 1/len 段宽；恰好压在段边界（10 的倍数年）时归前一段末尾，不越界跳段
      const len = Math.max(1, endYear(s.window) - startYear(s.window) + 1)
      const inner = Math.max(0, Math.min(1, (cur - startYear(s.window)) / len))
      const [t0, t1] = segT(i)
      return pointAt(t0 + inner * (t1 - t0))
    }
  }
  return pointAt(1)
})

function pick(i: number): void {
  sel.value = sel.value === i ? null : i
  sfx.pop()
}
</script>

<template>
  <div class="river-wrap">
    <svg :viewBox="`0 0 ${W} ${H}`" class="river-svg">
      <!-- 河道：一条淡墨宽带。原来是 蓝→青→金 三停渐变（riverGrad），
           颜色自己在讲"越往后越好"，与实际亲和度无关。 -->
      <path :d="riverPath" fill="none" class="channel" stroke-width="44" stroke-linecap="round" />
      <!-- 流动水纹：墨线虚线，原为两道近白 rgba(236,233,223,…)，在竹纸上看不见 -->
      <path :d="riverPath" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="14 20" class="flow-line" />
      <path :d="riverPath" fill="none" stroke="var(--line)" stroke-width="1.4" stroke-dasharray="6 26" stroke-opacity="0.6" class="flow-line slow" />
      <!-- 各段高亮描边 -->
      <path
        v-for="(s, i) in stops"
        :key="'seg' + i"
        :d="segPath(i)"
        fill="none"
        :stroke="color(s.fin)"
        :stroke-width="sel === i ? 6 : 3"
        :stroke-opacity="sel === null || sel === i ? 0.9 : 0.28"
        stroke-linecap="round"
        class="seg-line"
        @click="pick(i)"
      />
      <!-- 节点与干支标签 -->
      <g v-for="(s, i) in stops" :key="'node' + i" class="node-g" @click="pick(i)">
        <circle
          :cx="segMid(i)[0]"
          :cy="segMid(i)[1]"
          :r="sel === i ? 7.5 : 5"
          :fill="color(s.fin)"
          class="node-dot"
        />
        <text :x="segMid(i)[0]" :y="segMid(i)[1] - 24" text-anchor="middle" class="gz-label" :class="{ on: sel === i }">{{ s.gz }}</text>
        <text :x="segMid(i)[0]" :y="segMid(i)[1] + 30" text-anchor="middle" class="yr-label">{{ s.window }}</text>
      </g>
      <!-- 小船：外层定位，内层浮动。船身与桅是墨，帆是朱——朱色只落在"今年"这一处 -->
      <g :transform="`translate(${boatPos[0]},${boatPos[1]})`">
        <g class="boat">
          <path d="M -11 2 Q 0 9 11 2 Q 0 6 -11 2 Z" fill="var(--fg)" />
          <line x1="0" y1="2" x2="0" y2="-11" stroke="var(--fg)" stroke-width="1.6" />
          <path d="M 0 -11 L 7 -2 L 0 -2 Z" fill="var(--gold)" />
        </g>
      </g>
    </svg>

    <transition name="popr" mode="out-in">
      <div v-if="selInfo" :key="sel!" class="detail card">
        <span class="tag gold">{{ selInfo.gz }} 大运</span>
        <span class="tag teal">{{ selInfo.window }}</span>
        <span class="tag" :style="{ color: color(selInfo.fin), borderColor: colorSoft(selInfo.fin) }">亲和度 {{ selInfo.fin.toFixed(2) }}</span>
        <p class="sub d-text">
          {{ selInfo.fin >= 0.6 ? '顺水行舟——这十年风助火势，想做的事趁势铺开，别犹豫。' : selInfo.fin >= 0.3 ? '水面平稳——不冲不碍的十年，稳扎稳打，适合修内功、还旧账。' : '逆流滩涂——这十年走得费力，宜守不宜攻，把身体和现金流看紧。' }}
        </p>
      </div>
    </transition>
    <p class="note hint">船是今年 · 点河段看那十年的说法</p>
  </div>
</template>

<style scoped>
/* 命运长河 · v3
   河还是河，水纹还在流，船还在今年那一格上浮着。换掉的是"发光的水"：
   三停渐变河道、两道近白水纹、节点 6px 金色 drop-shadow、船的 8px 光晕、
   以及粉色的帆。现在河是淡墨宽带、水纹是墨虚线、帆是全图唯一一抹朱。 */
.river-wrap { display: flex; flex-direction: column; gap: var(--sp-2); }
.river-svg { width: 100%; height: auto; }
.channel { stroke: var(--bar-bg); }

.flow-line { animation: flowmove 2.6s linear infinite; }
.flow-line.slow { animation-duration: 4.2s; }
@keyframes flowmove { to { stroke-dashoffset: -68; } }

.seg-line { cursor: pointer; transition: stroke-opacity var(--dur-fast) var(--ease-out), stroke-width var(--dur-fast) var(--ease-out); }
.node-g { cursor: pointer; }
.node-dot { transition: r var(--dur-fast) var(--ease-out); }
.gz-label { font-family: var(--display); font-size: 19px; font-weight: 700; fill: var(--fg); transition: fill var(--dur-fast) var(--ease-out); }
.gz-label.on { fill: var(--gold); }
.yr-label { font-size: 12px; fill: var(--dim); font-family: var(--mono); font-variant-numeric: tabular-nums; }

.boat { animation: bob-boat 2.4s ease-in-out infinite; }
@keyframes bob-boat {
  0%, 100% { transform: translateY(0) rotate(-2deg); }
  50% { transform: translateY(-3px) rotate(2deg); }
}

.detail { padding: var(--sp-3) var(--sp-4); display: flex; flex-wrap: wrap; gap: var(--sp-2); align-items: center; }
.d-text { flex-basis: 100%; margin-top: 4px; line-height: var(--lh-loose); }
.hint { text-align: center; letter-spacing: var(--ls-cap); padding-left: 0.18em; }

.popr-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.popr-enter-from { opacity: 0; transform: translateY(8px); }
.popr-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .flow-line, .boat { animation: none; }
}
</style>
