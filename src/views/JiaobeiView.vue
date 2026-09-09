<script setup lang="ts">
/** 杯 martial · v3「朱墨刻本」
 *  升级物性拖拽抛掷微物理：
 *  - 鼠标/指尖按住两片木筊向上滑掷（Flick to toss），根据拖拽力度与偏转进行微物理抛掷；
 *  - 落地分段弹跳与硬木撞击声（woodClack）；
 *  - 保留并增强按钮掷筊与三连掷逻辑；
 *  - 终局断语附「诚心即应」朱砂钤印。
 */
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { addRecord } from '../lib/records'
import SectionCard from '../components/SectionCard.vue'
import VermilionSeal from '../components/VermilionSeal.vue'

type Face = 'yang' | 'yin'
interface Toss { a: Face; b: Face; ok: boolean }

const question = ref('')
const tossing = ref(false)
const current = ref<Toss | null>(null)
const history = ref<boolean[]>([])
const spinning = ref(false)
const bouncing = ref(false)

// 微物理拖拽状态
const isDragging = ref(false)
const dragStartX = ref(0)
const dragStartY = ref(0)
const dragX = ref(0)
const dragY = ref(0)
let lastPointerTime = 0
let pointerVelocityY = 0

function rand(): Face {
  return Math.random() < 0.5 ? 'yang' : 'yin'
}

function judge(t: Toss): string {
  if (t.ok) return '圣杯（一仰一俯）· 神明昭允'
  if (t.a === 'yin' && t.b === 'yin') return '阴杯（双俯朝下）· 示警不宜'
  return '笑杯（双仰朝天）· 天机未定'
}

const verdict = ref('')

async function throwOnce(): Promise<void> {
  spinning.value = true
  bouncing.value = false
  sfx.woodClack(0.06)

  // 抛向空中翻转
  await new Promise((r) => setTimeout(r, 480))

  // 落地瞬间硬木脆响与微弹跳
  sfx.woodClack(0.09)
  spinning.value = false
  bouncing.value = true

  const a = rand()
  const b = rand()
  // 一平一凸即圣杯
  const t: Toss = { a, b, ok: a !== b }
  current.value = t

  await new Promise((r) => setTimeout(r, 260))
  bouncing.value = false
  return new Promise((r) => setTimeout(r, 220))
}

async function cast(): Promise<void> {
  if (tossing.value) return
  tossing.value = true
  history.value = []
  verdict.value = ''
  await throwOnce()
  history.value.push(current.value!.ok)
  tossing.value = false
  addRecord({ kind: 'sign', title: `杯筊·${judge(current.value!)}`, detail: question.value || '未记所问' })
}

async function castThree(): Promise<void> {
  if (tossing.value) return
  tossing.value = true
  history.value = []
  verdict.value = ''
  sfx.chime(280, 1.8, 0.06)
  for (let i = 0; i < 3; i++) {
    await throwOnce()
    history.value.push(current.value!.ok)
  }
  tossing.value = false
  const n = history.value.filter(Boolean).length
  verdict.value = [
    '三阴未契，机缄闭藏。《易》曰「时止则止」，目下时机未合，宜涵养晦明，切莫妄动强求。',
    '一圣两阴，微露端倪而根基尚浮。念头未纯，神机未聚，宜澄心静气，数日后再行启请。',
    '两圣一阴，大势所趋，吉庆渐彰。枝节虽有小疑，但行正道，敬慎自持，自能逢凶化吉。',
    '三圣连降，精诚感天！《太上灵宝经》云「精诚贯日，神明昭应」。所谋之事得天道庇荫，大吉无咎！',
  ][n]!
  sfx.gong()
  toast(`杯筊三问得${['零', '一', '两', '三'][n]}圣：${verdict.value}`, 4500)
  addRecord({ kind: 'sign', title: `杯筊三问·${n}圣`, detail: question.value || '未记所问' })
}

// 触摸与鼠标拖拽物理抛掷处理
function onPointerDown(e: PointerEvent): void {
  if (tossing.value) return
  isDragging.value = true
  dragStartX.value = e.clientX
  dragStartY.value = e.clientY
  dragX.value = 0
  dragY.value = 0
  lastPointerTime = Date.now()
  pointerVelocityY = 0
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!isDragging.value || tossing.value) return
  const now = Date.now()
  const dt = Math.max(1, now - lastPointerTime)
  const dy = e.clientY - dragStartY.value
  pointerVelocityY = (dy - dragY.value) / dt
  dragX.value = (e.clientX - dragStartX.value) * 0.55
  // 阻尼感：向上可拉动更多，向下阻尼更大
  dragY.value = dy < 0 ? dy * 0.75 : dy * 0.35
  lastPointerTime = now
}

function onPointerUp(e: PointerEvent): void {
  if (!isDragging.value) return
  isDragging.value = false
  try {
    ;(e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch { /* noop */ }

  const movedDistance = Math.hypot(dragX.value, dragY.value)
  const flickedUp = dragY.value < -28 || pointerVelocityY < -0.45

  // 复位拖拽偏移
  dragX.value = 0
  dragY.value = 0

  if (!tossing.value && (flickedUp || movedDistance > 24)) {
    cast()
  } else if (!tossing.value && movedDistance < 6) {
    // 短点按也触发掷一次
    cast()
  }
}

function onPointerCancel(): void {
  isDragging.value = false
  dragX.value = 0
  dragY.value = 0
}

const dragStyle = computed(() => {
  if (!isDragging.value) return {}
  return {
    transform: `translate(${dragX.value}px, ${dragY.value}px) rotate(${dragX.value * 0.12}deg)`,
    transition: 'none',
  }
})
</script>

<template>
  <main class="page">
    <SectionCard title="杯筊神筮 · 阴阳俯仰见神机">
      <p class="sub">
        两瓣红楠木筊抛掷于席：一平一凸即为<b class="gold-t">圣杯</b>（神明嘉允），
        两瓣皆俯为<b>阴杯</b>（未合时宜），两瓣皆仰为<b>笑杯</b>（机缘未定，诚心复卜）。
        古法仪范：凡有所惑，端心端问，连得三圣方成大吉。
      </p>
      <label class="q-label">所问何事（默存亦可）</label>
      <input v-model="question" maxlength="24" placeholder="例：岁运谋迁、开张求财、合造求偶" />
      <div class="jb-btns">
        <button :disabled="tossing" @click="cast()">☯ 诚掷一筊</button>
        <button class="ghost" :disabled="tossing" @click="castThree()">三连掷 · 定大局</button>
      </div>
    </SectionCard>

    <SectionCard class="center-card" :delay="80">
      <!-- 两片筊：支持物理指针拖拽向上滑掷与触控抛投 -->
      <div
        class="interactive-arena"
        :class="{ dragging: isDragging, tossing }"
        role="button"
        tabindex="0"
        aria-label="双击或向上滑动木筊掷卦"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerCancel"
        @keydown.enter.prevent="cast()"
        @keydown.space.prevent="cast()"
      >
        <div
          class="blocks"
          :class="{ spin: spinning, bounce: bouncing }"
          :style="dragStyle"
          aria-hidden="true"
        >
          <div
            v-for="s in ['a', 'b'] as const" :key="s"
            class="jiao" :class="[current ? current[s] : 'yang', `pos-${s}`]"
          >
            <span v-if="current && !spinning" class="face">{{ current[s] === 'yin' ? '凸' : '平' }}</span>
          </div>
        </div>

        <div class="drag-hint">
          <span v-if="!tossing && !isDragging">按住木筊向上滑掷 · 亦可直接点按</span>
          <span v-else-if="isDragging" class="flick-prompt">松开抛出 ↑</span>
          <span v-else class="tossing-prompt">凌空翻转中…</span>
        </div>
      </div>

      <transition name="pop">
        <p v-if="current && !spinning" class="res-line">{{ judge(current) }}</p>
      </transition>
      <p v-if="!current" class="note idle-note">
        筊已备好，还没掷。心里默念所问之事，滑掷或点上面「掷一次」——
        <a href="#/daily">拿不定先抽支签</a> 也行。
      </p>
      <div v-if="history.length" class="beads">
        <span v-for="(ok, i) in history" :key="i" class="bead" :class="{ ok }">{{ ok ? '圣' : '×' }}</span>
      </div>

      <transition name="pop">
        <div v-if="verdict" class="verdict-box">
          <p class="verdict">{{ verdict }}</p>
          <div class="verdict-seal">
            <VermilionSeal text="诚心即应" size="sm" tip="钤印定断" />
          </div>
        </div>
      </transition>
    </SectionCard>
  </main>
</template>

<style scoped>
.q-label { margin-top: var(--sp-3); }
.jb-btns { display: flex; gap: var(--sp-2); margin-top: var(--sp-4); flex-wrap: wrap; }
.center-card { text-align: center; }
.idle-note { margin-top: var(--sp-3); }

/* 交互舞台：支持指针捕获与直接拖拽物理抛投 */
.interactive-arena {
  touch-action: none;
  cursor: grab;
  user-select: none;
  padding: var(--sp-3) var(--sp-2);
  border-radius: var(--r-sm);
  border: 1px dashed transparent;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.interactive-arena:hover {
  border-color: color-mix(in srgb, var(--gold) 35%, var(--line));
  background: color-mix(in srgb, var(--gold) 3%, transparent);
}
.interactive-arena.dragging {
  cursor: grabbing;
  border-color: var(--gold);
}
.interactive-arena:focus-visible {
  outline: var(--rule-mid) solid var(--gold);
  outline-offset: 4px;
}

.drag-hint {
  font-size: var(--fs-note);
  color: var(--dim);
  margin-top: var(--sp-2);
  min-height: 1.4em;
}
.flick-prompt { color: var(--gold); font-weight: 700; }
.tossing-prompt { color: var(--teal); }

.blocks {
  display: flex;
  gap: var(--sp-6);
  justify-content: center;
  margin: var(--sp-3) 0 var(--sp-2);
  min-height: 96px;
  align-items: center;
  transition: transform 0.18s var(--ease-out);
}

/* 一片筊＝墨线勾的半月木片 */
.jiao {
  width: 66px;
  height: 90px;
  border-radius: 33px 33px var(--r-sm) var(--r-sm);
  background: var(--panel-2);
  border: var(--rule-mid) solid var(--fg);
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  transition: transform var(--dur-med) var(--ease-out);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
}
/* 木片内圈再收一道细线，示意削出来的那层厚度 */
.jiao::after {
  content: '';
  position: absolute;
  inset: 6px;
  border-radius: 27px 27px var(--r-sm) var(--r-sm);
  border: var(--rule-hair) solid color-mix(in srgb, var(--fg) 35%, transparent);
}
/* 凸面／平面直接刻字 */
.face {
  position: relative;
  z-index: 1;
  font-family: var(--display);
  font-size: var(--fs-h2);
  color: var(--fg);
  padding-bottom: var(--sp-3);
}

.jiao.yang { transform: translateY(-4px) rotate(-3deg); }
.jiao.pos-b.yang { transform: translateY(-4px) rotate(3deg); }
.jiao.yin { transform: translateY(3px) rotate(2deg); }
.jiao.pos-b.yin { transform: translateY(3px) rotate(-2deg); }

/* 翻掷物理动作 */
.blocks.spin .jiao.pos-a { animation: jiao-toss-a 0.32s linear infinite; }
.blocks.spin .jiao.pos-b { animation: jiao-toss-b 0.28s linear infinite; }
.blocks.spin .jiao::after { opacity: 0.4; }

@keyframes jiao-toss-a {
  0% { transform: translateY(0) rotateX(0) rotate(-6deg); }
  50% { transform: translateY(-38px) rotateX(190deg) rotate(4deg); }
  100% { transform: translateY(0) rotateX(360deg) rotate(-6deg); }
}
@keyframes jiao-toss-b {
  0% { transform: translateY(0) rotateX(0) rotate(6deg); }
  50% { transform: translateY(-34px) rotateX(-210deg) rotate(-4deg); }
  100% { transform: translateY(0) rotateX(-360deg) rotate(6deg); }
}

/* 落地微弹跳 */
.blocks.bounce .jiao.pos-a {
  animation: jiao-bounce-a 0.24s var(--ease-out) both;
}
.blocks.bounce .jiao.pos-b {
  animation: jiao-bounce-b 0.26s var(--ease-out) both;
}

@keyframes jiao-bounce-a {
  0% { transform: translateY(0); }
  40% { transform: translateY(-12px) rotate(-5deg); }
  75% { transform: translateY(2px) rotate(-2deg); }
  100% { transform: translateY(0) rotate(-3deg); }
}
@keyframes jiao-bounce-b {
  0% { transform: translateY(0); }
  45% { transform: translateY(-10px) rotate(6deg); }
  80% { transform: translateY(2px) rotate(1deg); }
  100% { transform: translateY(0) rotate(3deg); }
}

/* 结果行 */
.res-line {
  font-family: var(--display);
  font-size: var(--fs-h2);
  color: var(--gold);
  margin-top: var(--sp-2);
}

/* 圣杯记号：三枚方章，得圣的转朱 */
.beads {
  display: flex;
  gap: var(--sp-2);
  justify-content: center;
  margin-top: var(--sp-3);
}
.bead {
  width: 30px;
  height: 30px;
  border-radius: var(--r-sm);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--display);
  font-size: var(--fs-sub);
  border: var(--rule-hair) solid var(--line);
  color: var(--dim);
}
.bead.ok {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}

/* 三问断语包装与朱砂印章 */
.verdict-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  margin-top: var(--sp-4);
  padding: var(--sp-3) var(--sp-4);
  border-radius: var(--r-sm);
  border-left: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
}
.verdict {
  margin: 0;
  font-family: var(--display);
  line-height: var(--lh-loose);
  font-size: var(--fs-body);
  color: var(--fg);
  text-align: left;
  flex: 1;
}
.verdict-seal {
  flex-shrink: 0;
}

.pop-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
}
.pop-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .jiao { transition: none; }
  .blocks.spin .jiao, .blocks.bounce .jiao { animation: none; }
  .pop-enter-active { transition: none; }
}
</style>
