<script setup lang="ts">
/**
 * 十二时辰活钟：SVG 环形罗盘，指针实时指向当前时辰。
 * 拖拽可拨动指针查看任意时辰的宜忌与口诀，松手停在拨到的位置；
 * 点中心「☯」随时弹回「现在」。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

interface ShichenInfo {
  name: string
  hours: string
  ele: string
  tip: string
}

const SHICHEN: ShichenInfo[] = [
  { name: '子', hours: '23–01', ele: '水', tip: '夜半阳气始生，宜深眠养胆。旧说此时勿喧哗。' },
  { name: '丑', hours: '01–03', ele: '土', tip: '鸡鸣之刻，肝血归位。熟睡的人此刻最难被吵醒。' },
  { name: '寅', hours: '03–05', ele: '木', tip: '平旦将明，肺经当令。练气的人喜欢在这个点起床。' },
  { name: '卯', hours: '05–07', ele: '木', tip: '日出而作。旧时官署在此时报卯点名，故得此名。' },
  { name: '辰', hours: '07–09', ele: '土', tip: '食时，古人吃第一顿饭。胃经当令，早餐要热要饱。' },
  { name: '巳', hours: '09–11', ele: '火', tip: '日近中午，脑子最清楚。要紧的决定放在巳时办。' },
  { name: '午', hours: '11–13', ele: '火', tip: '日中而盈，阳极阴生。午休一刻钟，胜过晚上睡一时。' },
  { name: '未', hours: '13–15', ele: '土', tip: '日昳，太阳偏西。小肠经当令，午后茶点就别太油腻了。' },
  { name: '申', hours: '15–17', ele: '金', tip: '晡时，膀胱经当令。多喝水多走动，古人此时上第二顿饭。' },
  { name: '酉', hours: '17–19', ele: '金', tip: '日落酉门关。肾经当令，晚餐宜清淡，收工回家吃饭。' },
  { name: '戌', hours: '19–21', ele: '土', tip: '黄昏，天地昏黄。心包经当令，适合散步谈心不谈钱。' },
  { name: '亥', hours: '21–23', ele: '水', tip: '人定，该睡了。三焦通百脉，亥时入睡是老祖宗的美容方。' },
]

const manual = ref<number | null>(null)
const dragging = ref(false)
let raf = 0
/** 响应式的当前时间：定时刷新它，computed 才会跟着重算（Date.now 本身不是响应式的） */
const nowTs = ref(Date.now())

/** 当前时辰扇区的角度：每辰 30°，子时在正上方 */
function sectorAngle(i: number): number {
  return i * 30
}

function nowIdx(): number {
  const h = new Date(nowTs.value).getHours()
  return Math.floor(((h + 1) % 24) / 2)
}

const idx = computed(() => manual.value ?? nowIdx())
const info = computed(() => SHICHEN[idx.value]!)

function setFromEvent(e: PointerEvent | MouseEvent): void {
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const deg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90
  const norm = ((deg % 360) + 360) % 360
  manual.value = Math.floor(norm / 15) % 12 === idx.value ? idx.value : Math.round(norm / 30) % 12
}

function onDown(e: PointerEvent): void {
  dragging.value = true
  ;(e.target as Element).setPointerCapture?.(e.pointerId)
  setFromEvent(e)
  sfx.tick()
}
function onMove(e: PointerEvent): void {
  if (!dragging.value) return
  const prev = idx.value
  setFromEvent(e)
  if (idx.value !== prev) sfx.blip()
}
function onUp(): void {
  if (!dragging.value) return
  dragging.value = false
  sfx.pop()
}

function backToNow(): void {
  manual.value = null
  sfx.ding()
}

/** 拨盘原来只认指针：左右／上下各拨一辰，Home 回到现在 */
function onKey(e: KeyboardEvent): void {
  if (e.key === 'Home') {
    e.preventDefault()
    backToNow()
    return
  }
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1
    : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (step === 0) return
  e.preventDefault()
  manual.value = (idx.value + step + 12) % 12
  sfx.blip()
}

function tickLoop(): void {
  // 每 30 秒刷新一次「现在」，跨时辰自动归位
  nowTs.value = Date.now()
  raf = window.setTimeout(tickLoop, 30000)
}
onMounted(() => tickLoop())
onBeforeUnmount(() => window.clearTimeout(raf))
</script>

<template>
  <div class="clock-wrap">
    <div class="hint note">拨动圆盘看十二时辰 · 点击中心回到现在</div>
    <div
      class="dial-outer"
      role="slider"
      tabindex="0"
      aria-label="十二时辰拨盘"
      aria-valuemin="0"
      aria-valuemax="11"
      :aria-valuenow="idx"
      :aria-valuetext="`${info.name}时 ${info.hours} 点`"
      @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp"
      @keydown="onKey"
    >
      <svg viewBox="0 0 320 320">
        <circle class="ring-out" cx="160" cy="160" r="150" fill="none" stroke-width="1.2" />
        <circle class="ring-in" cx="160" cy="160" r="112" fill="none" stroke-dasharray="2 6" />
        <g v-for="(sc, i) in SHICHEN" :key="sc.name">
          <!-- 当值那一辰的扇区：一片薄朱，不再呼吸（原 sec-pulse 2.6s 无限脉动） -->
          <path
            v-if="i === idx"
            :d="`M 160 160 L ${160 + 148 * Math.cos((sectorAngle(i) - 90 - 15 + 3) * Math.PI / 180)} ${160 + 148 * Math.sin((sectorAngle(i) - 90 - 15 + 3) * Math.PI / 180)} A 148 148 0 0 1 ${160 + 148 * Math.cos((sectorAngle(i) - 90 + 15 - 3) * Math.PI / 180)} ${160 + 148 * Math.sin((sectorAngle(i) - 90 + 15 - 3) * Math.PI / 180)} Z`"
            class="sec"
          />
          <text
            :x="160 + 128 * Math.cos((sectorAngle(i) - 90) * Math.PI / 180)"
            :y="160 + 128 * Math.sin((sectorAngle(i) - 90) * Math.PI / 180)"
            text-anchor="middle"
            dominant-baseline="central"
            class="zhi-text"
            :class="{ on: i === idx }"
          >{{ sc.name }}</text>
        </g>
        <!-- 指针：一根朱线加一个朱点，颜色都从 CSS 走（SVG 属性吃不到 var()） -->
        <g class="needle" :style="{ transform: `rotate(${sectorAngle(idx)}deg)` }">
          <line class="needle-line" x1="160" y1="160" x2="160" y2="52" stroke-width="2" />
          <circle class="needle-dot" cx="160" cy="52" r="4.5" />
        </g>
      </svg>
      <button class="core" title="回到当前时辰" aria-label="回到当前时辰" @click.stop="backToNow()">☯</button>
    </div>

    <transition name="popi" mode="out-in">
      <div :key="idx" class="info card">
        <span class="tag gold">{{ info.name }}时</span>
        <span class="tag teal">{{ info.hours }} 点</span>
        <span class="tag">五行·{{ info.ele }}</span>
        <p class="sub i-tip">{{ info.tip }}</p>
      </div>
    </transition>
  </div>
</template>

<style scoped>
/* 十二时辰活钟 · v3「朱墨刻本」
   v2 的账：两道圈是写死的 rgba(232,196,115,0.18) 与 rgba(139,147,167,0.25)；
   当值扇区一片 rgba(232,196,115,0.14) 还挂 sec-pulse 2.6s 无限呼吸；十二个地支字
   用 var(--cute) 压 #8b93a7，当值那个染 --gold-bright（v3 已无此 token）并挂
   drop-shadow(0 0 8px)，字号还做 0.25s 补间；指针是 #e8c473 的线加 #ffe3a8 的头，
   整根再挂一层 drop-shadow；中心「☯」是 50% 圆 + 金色 radial-gradient 底，
   悬停放大 1.06 并炸出 0 0 24px 光晕；信息卡 transition: all 带 translateY。
   v3：盘面＝一张刻在纸上的圆盘——两道墨圈、当值一片薄朱、当值字染朱并放大一号
   （字号不做补间，那是抖不是信息），指针一根朱线，中心一枚素纸钮。
   盘上颜色一律走 CSS（SVG 的 stroke/fill presentation attribute 吃不到 var()）。 */
.clock-wrap { display: flex; flex-direction: column; align-items: center; gap: var(--sp-2); user-select: none; }
.dial-outer { position: relative; width: 280px; height: 280px; cursor: grab; touch-action: pan-y; }
.dial-outer:active { cursor: grabbing; }
.dial-outer:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 4px; border-radius: var(--r-sm); }

/* 两道墨圈：外圈实、内圈虚 */
.ring-out { stroke: var(--line); }
.ring-in { stroke: var(--line); fill: none; }
/* 当值扇区＝一片薄朱 */
.sec { fill: color-mix(in srgb, var(--gold) 14%, transparent); }

.zhi-text { font-family: var(--display); font-size: 26px; fill: var(--dim); transition: fill var(--dur-fast) var(--ease-out); }
.zhi-text.on { fill: var(--gold); font-size: 34px; }

/* 指针：拨过去要看得出在走，所以补间留着，缓动收成全站那一条 */
.needle { transition: transform var(--dur-med) var(--ease-out); transform-origin: 160px 160px; }
.needle-line { stroke: var(--gold); }
.needle-dot { fill: var(--gold); }

/* 中心钮＝盘心那枚纸钮（圆是仪器的形，不是药丸胶囊） */
.core {
  position: absolute; left: 50%; top: 50%;
  transform: translate(-50%, -50%);
  width: 74px; height: 74px;
  border-radius: 50%;
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
  color: var(--gold);
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  font-size: var(--fs-h1);
  min-height: 0;
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.core:hover { border-color: var(--gold); background: var(--panel-3); }
.core:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }

.info { max-width: 340px; text-align: left; padding: var(--sp-3) var(--sp-4); display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.i-tip { flex-basis: 100%; margin-top: var(--sp-1); line-height: var(--lh-loose); }

/* 换辰只淡进；原来是 transition: all 0.32s 带 translateY(8px) */
.popi-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.popi-enter-from { opacity: 0; }
.popi-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .zhi-text, .needle, .core, .popi-enter-active { transition: none; }
}
</style>
