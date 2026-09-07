<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

/** 可拖拽旋转的八卦罗盘：松手带惯性，吸附卦位并显示该卦断辞 */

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

const angle = ref(-90)
const dragging = ref(false)
const settled = ref<number | null>(null)

let lastX = 0
let lastT = 0
let vel = 0 // deg per frame（惯性滑行用）
let raf = 0
let idleRaf = 0

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function norm(a: number): number {
  return ((a % 360) + 360) % 360
}

const idx = computed(() => {
  const a = norm(angle.value + 90 + 22.5)
  return Math.floor(a / 45) % 8
})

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
    if (k < 1) raf = requestAnimationFrame(step)
    else {
      settled.value = idx.value
      sfx.ding()
    }
  }
  raf = requestAnimationFrame(step)
}

/** 松手后带角速度惯性滑行，摩擦衰减到阈值再吸附卦位 */
function glide(): void {
  const step = (): void => {
    angle.value += vel
    vel *= 0.955
    if (Math.abs(vel) > 0.25) {
      raf = requestAnimationFrame(step)
    } else {
      settle()
    }
  }
  raf = requestAnimationFrame(step)
}

/**
 * 无人动时卦环极慢地漂——这是罗盘针未定的样子，一碰即停且定格后不再启动，
 * 系统要求减少动效时完全不启。（刻着字的盘面本身不转，v2 那道 80s 自转已删：
 * 真罗盘上刻线是死的，转的是针与盘心。）
 */
function idleSpin(t: number): void {
  if (!dragging.value && settled.value === null && !reducedMotion) {
    angle.value += 0.02 + Math.sin(t / 2400) * 0.015
  }
  idleRaf = requestAnimationFrame(idleSpin)
}

function down(e: PointerEvent): void {
  dragging.value = true
  settled.value = null
  cancelAnimationFrame(raf)
  lastX = e.clientX
  lastT = performance.now()
  vel = 0
  ;(e.target as Element).setPointerCapture?.(e.pointerId)
}
function move(e: PointerEvent): void {
  if (!dragging.value) return
  const now = performance.now()
  const dx = e.clientX - lastX
  const dt = Math.max(1, now - lastT)
  lastX = e.clientX
  lastT = now
  // 用瞬时角速度代替末帧位移，甩得快时惯性更真实
  const instV = (dx * 0.35 * 16.7) / dt
  vel = vel * 0.6 + instV * 0.4
  angle.value += dx * 0.35
  if (Math.random() < 0.12) sfx.tick()
}
function up(): void {
  if (!dragging.value) return
  dragging.value = false
  if (reducedMotion || Math.abs(vel) < 0.8) {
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
    <div class="hint note">按住拖转 · 松手听签</div>
    <div class="ring-outer" :class="{ grabbing: dragging }">
      <svg viewBox="0 0 320 320" class="dial">
        <circle cx="160" cy="160" r="152" class="rim-outer" />
        <circle cx="160" cy="160" r="128" class="rim-inner" stroke-dasharray="3 6" />
        <g v-for="n in 24" :key="n" class="tick-g">
          <line
            x1="160" y1="10" x2="160"
            :y2="n % 6 === 0 ? 26 : 18"
            :class="n % 6 === 0 ? 'tick major' : 'tick minor'"
            :transform="`rotate(${(n - 1) * 15} 160 160)`"
          />
        </g>
      </svg>
      <div class="gua-ring" :style="{ transform: `rotate(${angle}deg)` }">
        <button
          v-for="(g, i) in GUAS" :key="g.name"
          class="gua" :class="{ lit: settled === i }"
          :style="{ '--a': `${i * 45}deg` }"
          @click="settled = i; sfx.blip()"
        >
          <b>{{ g.symbol }}</b>
          <span>{{ g.name }}</span>
        </button>
      </div>
      <div class="core" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up">
        ☯
      </div>
    </div>
    <transition name="verdict-pop">
      <div v-if="settled !== null" class="verdict card">
        <span class="v-name">{{ GUAS[settled]!.symbol }} {{ GUAS[settled]!.name }}</span>
        <span class="tag gold">{{ GUAS[settled]!.nature }}</span>
        <p class="sub">{{ GUAS[settled]!.verdict }}</p>
      </div>
    </transition>
  </div>
</template>

<style scoped>
/* 八卦罗盘 · v3「朱墨刻本」
   v2 的账：外环两圈是 rgba(232,196,115,.16/.28) 的死金，刻度是 rgba(232,196,115,.7)
   与 rgba(139,147,167,.4)；盘面挂 80s 无限反向自转；吸附成功时外圈泛一道
   0 0 42px 的金光（.pulse-ring + gold-pulse）；八个卦位是 50% 圆的 radial-gradient
   筹码，悬停 0 0 18px 金晕，选中挂 0 0 26px 青晕并无限 lit-pulse 呼吸；
   核心 ☯ 挂 drop-shadow(0 0 20px)；断辞卡用 cubic-bezier(0.34,1.56,0.64,1) 回弹。
   v3：环与刻度都是线（墨为底、朱为大刻度）；盘面不自转——罗盘该停在手放下的地方；
   卦位是方纸片，定格＝朱笔勾顶线加一层薄朱底；光晕投影回弹删净。
   拖拽惯性与 420ms 吸附留着：那是这件器物本身的动作，不是装饰。 */
.compass-wrap { display: flex; flex-direction: column; align-items: center; gap: var(--sp-3); user-select: none; }
.hint { letter-spacing: var(--ls-cap); padding-left: var(--ls-cap); }

.ring-outer { position: relative; width: 300px; height: 300px; cursor: grab; touch-action: pan-y; }
.ring-outer.grabbing { cursor: grabbing; }
/* 原来这里挂 dial-drift 80s linear infinite reverse */
.dial { position: absolute; inset: 0; pointer-events: none; }
/* 罗盘的环是刻线：外圈一道墨，内圈一道淡朱虚线 */
.rim-outer { fill: none; stroke: var(--line); stroke-width: 1; }
.rim-inner { fill: none; stroke: color-mix(in srgb, var(--gold) 45%, var(--line)); stroke-width: 1; }
.tick.major { stroke: var(--gold); stroke-width: var(--rule-mid); }
.tick.minor { stroke: var(--line); stroke-width: var(--rule-hair); }

.gua-ring { position: absolute; inset: 0; transition: none; }
.ring-outer:not(.grabbing) .gua-ring { transition: transform var(--dur-med) var(--ease-out); }

/* 八个卦位＝八张方纸片。全局按钮基线的 700 字重与 0.18em 字距会把卦名挤散，四件中和 */
.gua {
  position: absolute;
  left: calc(50% + 118px * cos(var(--a) - 90deg) - 27px);
  top: calc(50% + 118px * sin(var(--a) - 90deg) - 27px);
  width: 54px; height: 54px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--card-2);
  color: var(--fg);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 1px;
  padding: 0;
  min-height: 0;
  font-family: inherit; font-weight: 400; letter-spacing: normal;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.gua b { font-family: var(--display); font-size: var(--fs-body); line-height: 1.1; color: var(--gold); }
.gua span { font-size: var(--fs-note); color: var(--dim); }
.gua:hover { border-color: var(--gold); background: var(--panel-3); }
.gua:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }
/* 定格的那一卦＝被朱笔勾了顶线，底下压一层薄朱；原来是青光晕加无限呼吸 */
.gua.lit {
  border-color: var(--gold);
  border-top: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--inset));
}
.gua.lit span { color: var(--fg); }

/* 天心＝一枚纸做的转钮，一圈细墨为界，☯ 是墨字。原来是金 radial-gradient + 0 0 20px 光晕 */
.core {
  position: absolute; left: 50%; top: 50%;
  width: 84px; height: 84px;
  transform: translate(-50%, -50%);
  /* 这一处 50% 不是圆角，是轴心本来的形状 */
  border-radius: 50%;
  border: var(--rule-hair) solid var(--line);
  display: flex; align-items: center; justify-content: center;
  font-family: var(--display);
  font-size: var(--fs-h1);
  color: var(--fg);
  background: var(--inset);
  cursor: grab;
  transition: border-color var(--dur-fast) var(--ease-out);
}
.ring-outer.grabbing .core { border-color: var(--gold); cursor: grabbing; }

.verdict { max-width: 340px; text-align: center; margin-top: 2px; padding: var(--sp-3) var(--sp-4); }
.v-name { font-family: var(--display); font-size: var(--fs-h2); color: var(--gold); margin-right: var(--sp-2); }

/* 断辞淡进来，不弹——原来是 0.4s cubic-bezier(0.34,1.56,0.64,1) 回弹带位移与缩放 */
.verdict-pop-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.verdict-pop-enter-from { opacity: 0; }
.verdict-pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .ring-outer:not(.grabbing) .gua-ring, .gua, .core, .verdict-pop-enter-active { transition: none; }
}
</style>
