<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import VermilionSeal from './VermilionSeal.vue'

/**
 * 八卦罗盘 (Bagua Compass) · v3「朱墨刻本」
 * - 全盘面 360° 极坐标捕捉 (atan2 绝对跟手)
 * - 物理角动量滑行与二十四山齿轮音 (sfx.tick)
 * - 天池磁针微物理：磁阻尼滞后与回弹晃动
 * - 卦位吸附与定断朱印
 */

interface Gua {
  name: string
  symbol: string
  nature: string
  verdict: string
}

const GUAS: Gua[] = [
  { name: '乾', symbol: '☰', nature: '天 · 刚健', verdict: '天行健。乾者健也——宜自强不息，谋事在己不在人。' },
  { name: '兑', symbol: '☱', nature: '泽 · 悦', verdict: '丽泽相滋。兑为口舌亦为喜悦，言谈之间自有生机。' },
  { name: '离', symbol: '☲', nature: '火 · 明', verdict: '明两作，离。光明相续之象，文书喜事近而不远。' },
  { name: '震', symbol: '☳', nature: '雷 · 动', verdict: '洊雷，震。变动将起，君子恐惧修省则无咎。' },
  { name: '巽', symbol: '☴', nature: '风 · 入', verdict: '随风，巽。柔顺渗透之事可成，急进反覆无功。' },
  { name: '坎', symbol: '☵', nature: '水 · 险', verdict: '洊至，坎。水流而不盈，险中求信，守正方吉。' },
  { name: '艮', symbol: '☶', nature: '山 · 止', verdict: '兼山，艮。时止则止，时行则行，动静不失其时。' },
  { name: '坤', symbol: '☷', nature: '地 · 顺', verdict: '地势坤。厚德载物，以柔济刚，后发而得大利。' },
]

const compassRef = ref<HTMLElement | null>(null)
const angle = ref(-90)
const dragging = ref(false)
const settled = ref<number | null>(null)

// 天池磁针物理状态 (相对于盘心的角度与角速度)
const needleAngle = ref(0)
let needleVel = 0

let lastPointerAngle = 0
let lastT = 0
let vel = 0 // 角速度 (deg/frame)
let raf = 0
let idleRaf = 0
let lastTickSector = -1

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function norm(a: number): number {
  return ((a % 360) + 360) % 360
}

const idx = computed(() => {
  const a = norm(angle.value + 90 + 22.5)
  return Math.floor(a / 45) % 8
})

/** 卦位吸附：缓动回到正位 */
function settle(): void {
  const target = (idx.value * 45 + -90 - 22.5 + 360 * 2) % 360
  const from = angle.value
  let delta = target - from
  while (delta > 180) delta -= 360
  while (delta < -180) delta += 360
  const t0 = performance.now()
  cancelAnimationFrame(raf)

  const step = (t: number): void => {
    const k = Math.min(1, (t - t0) / 420)
    const e = 1 - Math.pow(1 - k, 3)
    angle.value = from + delta * e

    // 磁针伴随吸附发生微小弹性震颤
    updateNeedlePhysics(delta * (1 - k) * 0.05)

    if (k < 1) {
      raf = requestAnimationFrame(step)
    } else {
      settled.value = idx.value
      sfx.chime(380 + idx.value * 25, 1.5, 0.06)
    }
  }
  raf = requestAnimationFrame(step)
}

/** 惯性滑行 */
function glide(): void {
  const step = (): void => {
    angle.value += vel
    updateNeedlePhysics(vel * 0.25)
    vel *= 0.955

    // 滑过刻度时发出细腻齿轮声
    const curSector = Math.floor(norm(angle.value) / 15)
    if (curSector !== lastTickSector) {
      lastTickSector = curSector
      sfx.tick()
    }

    if (Math.abs(vel) > 0.25) {
      raf = requestAnimationFrame(step)
    } else {
      settle()
    }
  }
  raf = requestAnimationFrame(step)
}

/** 天池磁针微物理动力学计算 */
function updateNeedlePhysics(externalForce = 0): void {
  if (reducedMotion) {
    needleAngle.value = 0
    return
  }
  // 磁力恢复弹力 (指向正位)
  const restoring = -needleAngle.value * 0.12
  // 盘面旋转带动的空气/轴承粘滞力
  const coupling = externalForce
  needleVel = (needleVel + restoring + coupling) * 0.86
  needleAngle.value += needleVel
}

/** 闲置时极微弱的地磁浮动 */
function idleSpin(t: number): void {
  if (!dragging.value && settled.value === null && !reducedMotion) {
    angle.value += 0.02 + Math.sin(t / 2400) * 0.015
    updateNeedlePhysics(Math.sin(t / 800) * 0.04)
  } else if (!dragging.value) {
    updateNeedlePhysics(0)
  }
  idleRaf = requestAnimationFrame(idleSpin)
}

function getPointerAngle(e: PointerEvent): number {
  if (!compassRef.value) return 0
  const rect = compassRef.value.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI
}

function down(e: PointerEvent): void {
  dragging.value = true
  settled.value = null
  cancelAnimationFrame(raf)

  lastPointerAngle = getPointerAngle(e)
  lastT = performance.now()
  vel = 0
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function move(e: PointerEvent): void {
  if (!dragging.value) return
  const now = performance.now()
  const curAngle = getPointerAngle(e)
  let dAngle = curAngle - lastPointerAngle

  // 处理 -180° 到 +180° 越界问题
  while (dAngle > 180) dAngle -= 360
  while (dAngle < -180) dAngle += 360

  const dt = Math.max(1, now - lastT)
  const instV = (dAngle * 16.7) / dt
  vel = vel * 0.5 + instV * 0.5

  angle.value += dAngle
  updateNeedlePhysics(dAngle * 0.35)

  // 划过 24 山刻度齿轮音
  const curSector = Math.floor(norm(angle.value) / 15)
  if (curSector !== lastTickSector) {
    lastTickSector = curSector
    sfx.tick()
  }

  lastPointerAngle = curAngle
  lastT = now
}

function up(e: PointerEvent): void {
  if (!dragging.value) return
  dragging.value = false
  try {
    ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch { /* noop */ }

  if (reducedMotion || Math.abs(vel) < 0.6) {
    settle()
  } else {
    glide()
  }
}

onMounted(() => {
  idleRaf = requestAnimationFrame(idleSpin)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(idleRaf)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="compass-wrap">
    <div class="hint note">按住盘面任意处旋转 · 松手听签定乾坤</div>
    <!-- 抓握旋转整个盘面：支持真极坐标 360° 拖拽 -->
    <div
      ref="compassRef"
      class="ring-outer"
      :class="{ grabbing: dragging }"
      role="slider"
      tabindex="0"
      :aria-valuenow="norm(angle)"
      aria-label="八卦罗盘，拖转定卦"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="up"
    >
      <svg viewBox="0 0 320 320" class="dial" aria-hidden="true">
        <circle cx="160" cy="160" r="154" class="rim-outer" />
        <circle cx="160" cy="160" r="128" class="rim-inner" stroke-dasharray="3 6" />
        <g v-for="n in 24" :key="n" class="tick-g">
          <line
            x1="160" y1="8" x2="160"
            :y2="n % 6 === 0 ? 26 : 18"
            :class="n % 6 === 0 ? 'tick major' : 'tick minor'"
            :transform="`rotate(${(n - 1) * 15} 160 160)`"
          />
        </g>
        <!-- 顶端基准十字准线 -->
        <line x1="160" y1="2" x2="160" y2="10" class="apex-mark" />
      </svg>

      <!-- 卦环 -->
      <div class="gua-ring" :style="{ transform: `rotate(${angle}deg)` }">
        <button
          v-for="(g, i) in GUAS" :key="g.name"
          class="gua" :class="{ lit: settled === i }"
          :style="{ '--a': `${i * 45}deg` }"
          @click.stop="settled = i; sfx.blip()"
        >
          <b>{{ g.symbol }}</b>
          <span>{{ g.name }}</span>
        </button>
      </div>

      <!-- 中央天池（指南磁针微物理系统） -->
      <div class="tianchi" title="罗盘天池 · 磁针定南">
        <div class="tianchi-cross" aria-hidden="true"></div>
        <div
          class="magnetic-needle"
          :style="{ transform: `rotate(${needleAngle}deg)` }"
          aria-hidden="true"
        >
          <span class="needle-north"></span>
          <span class="needle-south"></span>
          <span class="needle-pivot"></span>
        </div>
      </div>
    </div>

    <!-- 定断卡与朱砂方印 -->
    <transition name="verdict-pop">
      <div v-if="settled !== null" class="verdict card">
        <div class="verdict-header">
          <div class="v-main">
            <span class="v-name">{{ GUAS[settled]!.symbol }} {{ GUAS[settled]!.name }}卦</span>
            <span class="tag gold">{{ GUAS[settled]!.nature }}</span>
          </div>
          <VermilionSeal :text="GUAS[settled]!.name + '卦定断'" size="sm" shape="square" tip="钤印定卦" />
        </div>
        <p class="sub verdict-p">{{ GUAS[settled]!.verdict }}</p>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.compass-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-3);
  user-select: none;
}
.hint {
  letter-spacing: var(--ls-cap);
  padding-left: var(--ls-cap);
}

.ring-outer {
  position: relative;
  width: 310px;
  height: 310px;
  cursor: grab;
  touch-action: none;
  border-radius: 50%;
}
.ring-outer.grabbing {
  cursor: grabbing;
}
.ring-outer:focus-visible {
  outline: var(--rule-mid) solid var(--gold);
  outline-offset: 4px;
}

.dial {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.rim-outer {
  fill: none;
  stroke: var(--line);
  stroke-width: 1.5;
}
.rim-inner {
  fill: none;
  stroke: color-mix(in srgb, var(--gold) 45%, var(--line));
  stroke-width: 1;
}
.tick.major {
  stroke: var(--gold);
  stroke-width: var(--rule-mid);
}
.tick.minor {
  stroke: var(--line);
  stroke-width: var(--rule-hair);
}
.apex-mark {
  stroke: var(--gold);
  stroke-width: 2.5;
}

.gua-ring {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: none;
}
.ring-outer:not(.grabbing) .gua-ring {
  transition: transform var(--dur-med) var(--ease-out);
}

/* 卦位方纸片 */
.gua {
  position: absolute;
  left: calc(50% + 120px * cos(var(--a) - 90deg) - 27px);
  top: calc(50% + 120px * sin(var(--a) - 90deg) - 27px);
  width: 54px;
  height: 54px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--card-2);
  color: var(--fg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  padding: 0;
  min-height: 0;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  cursor: pointer;
  pointer-events: auto;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.gua b {
  font-family: var(--display);
  font-size: var(--fs-body);
  line-height: 1.1;
  color: var(--gold);
}
.gua span {
  font-size: var(--fs-note);
  color: var(--dim);
}
.gua:hover {
  border-color: var(--gold);
  background: var(--panel-2);
}
.gua.lit {
  border-color: var(--gold);
  border-top: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}
.gua.lit b {
  color: var(--fg);
}

/* === 中央天池与物理磁针 === */
.tianchi {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: var(--rule-mid) solid var(--gold);
  background: var(--inset);
  box-shadow: inset 0 0 8px rgba(0, 0, 0, 0.25);
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tianchi-cross {
  position: absolute;
  inset: 10px;
  border-radius: 50%;
  border: 1px dashed color-mix(in srgb, var(--gold) 35%, var(--line));
}
.tianchi-cross::before, .tianchi-cross::after {
  content: '';
  position: absolute;
  background: color-mix(in srgb, var(--gold) 30%, transparent);
}
.tianchi-cross::before {
  left: 50%; top: 0; bottom: 0; width: 1px; transform: translateX(-50%);
}
.tianchi-cross::after {
  top: 50%; left: 0; right: 0; height: 1px; transform: translateY(-50%);
}

.magnetic-needle {
  position: relative;
  width: 8px;
  height: 52px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  will-change: transform;
}
.needle-north {
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-bottom: 24px solid var(--gold);
}
.needle-south {
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 24px solid var(--fg);
}
.needle-pivot {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--gold);
  border: 1.5px solid var(--inset);
}

/* === 断辞卡与朱印排布 === */
.verdict {
  width: 100%;
  max-width: 440px;
  padding: var(--sp-4) var(--sp-4);
  margin-top: var(--sp-2);
}
.verdict-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-2);
}
.v-main {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
.v-name {
  font-family: var(--display);
  font-size: var(--fs-h2);
  color: var(--gold);
}
.verdict-p {
  margin: 0;
  line-height: var(--lh-loose);
  font-size: var(--fs-sub);
}

.verdict-pop-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
}
.verdict-pop-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.verdict-pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .magnetic-needle { transition: none !important; }
  .ring-outer:not(.grabbing) .gua-ring { transition: none; }
  .verdict-pop-enter-active { transition: none; }
}
</style>
