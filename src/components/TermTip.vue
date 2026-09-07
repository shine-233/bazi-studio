<script setup lang="ts">
import { ref } from 'vue'
import { GLOSSARY, lookup } from '../lib/glossary'
import { sfx } from '../lib/sfx'

const props = defineProps<{ k: string }>()
const open = ref(false)
let hideTimer = 0
/** 触屏上 mouseenter 会先于 click 合成触发，用指针类型拦一下防"闪现即关" */
let lastPointerType = 'mouse'

const termEl = ref<HTMLSpanElement | null>(null)
/** 气泡 left（相对词条容器、配合 translateX(-50%) 居中锚点）；null 时回落 CSS 默认居中 */
const tipLeft = ref<number | null>(null)

/** JS 智能定位：气泡默认对准触发词居中，再 clamp 进视口 8px 内边距——靠左的词不再把气泡顶出屏幕 */
function placeTip(): void {
  const el = termEl.value
  const wrap = el?.parentElement
  if (!el || !wrap) {
    tipLeft.value = null
    return
  }
  const vw = document.documentElement.clientWidth
  const w = vw <= 720 ? 224 : 264
  const r = el.getBoundingClientRect()
  const wr = wrap.getBoundingClientRect()
  const clampedLeft = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2))
  tipLeft.value = clampedLeft + w / 2 - wr.left
}

function enter(): void {
  // 触屏的合成 mouseenter 先于 click 到达，这里若开箱，click 的收合逻辑会立刻关掉——闪现即灭
  if (lastPointerType === 'touch') return
  window.clearTimeout(hideTimer)
  if (!open.value) sfx.tick()
  placeTip()
  open.value = true
}
function leave(): void {
  hideTimer = window.setTimeout(() => (open.value = false), 120)
}
function tap(): void {
  if (lastPointerType === 'touch' && open.value) {
    open.value = false
    return
  }
  if (!open.value) sfx.blip()
  placeTip()
  open.value = !open.value
}
function onPointDown(e: PointerEvent): void {
  lastPointerType = e.pointerType
}
</script>

<template>
  <span class="term-wrap">
    <span
      ref="termEl"
      class="term" role="button" tabindex="0"
      :aria-expanded="open"
      @pointerdown="onPointDown"
      @mouseenter="enter" @mouseleave="leave"
      @click="tap"
      @keydown.enter.prevent="tap"
      @keydown.space.prevent="tap"
      @keydown.esc="open = false"
    >{{ props.k }}</span>
    <transition name="term-pop">
      <span v-if="open && lookup(props.k)" class="tip" :style="tipLeft !== null ? { left: `${tipLeft}px` } : undefined" @mouseenter="enter" @mouseleave="leave">
        <i class="cat">{{ { 基础: '基础', 十神: '十神', 格局: '格局', 神煞: '神煞', 紫微: '紫微' }[lookup(props.k)!.cat] }}</i>
        <b class="t-name">{{ Object.keys(GLOSSARY).find((x) => GLOSSARY[x] === lookup(props.k)) ?? props.k }}</b>
        <p>{{ lookup(props.k)!.text }}</p>
        <em class="src">—— {{ lookup(props.k)!.src }}</em>
      </span>
    </transition>
  </span>
</template>

<style scoped>
/* 术语浮注 · v3「朱墨刻本」
   v2 的账：词是 var(--gold-bright)（v3 已无此 token）加一道 rgba(232,196,115,0.55)
   虚线，悬停炸 text-shadow 0 0 12px；聚焦是 2px 霓虹青 outline 加 3px 圆角；
   气泡是 160deg 的 #20263a→#161a28 深色渐变（六套皮肤全被压成 v2 夜色）、12px 圆角、
   rgba(232,196,115,0.45) 边、外挂 0 14px 34px rgba(0,0,0,0.5)；门类标是 999px 胶囊压
   rgba(94,234,212,0.35) 霓虹边；弹入 transition: all 0.28s cubic-bezier(0.34,1.56,0.64,1)
   带 translateY(6px) scale(0.94)；字号行距一路写死 rem/px。
   v3：词＝朱字加一道朱色圈点线（与古籍阅读器里的术语同一种记法）；气泡＝一张
   贴上去的批注纸，素纸底、细墨边，朝着词的那一边压一道朱线，箭头与那道线连成
   一笔——不靠投影浮起来，靠不透明的纸与边界站住。 */
.term-wrap { position: relative; display: inline-block; }
.term {
  color: var(--gold);
  border-bottom: var(--rule-hair) dotted currentColor;
  cursor: help;
  transition: background-color var(--dur-fast) var(--ease-out);
}
.term:hover { background: color-mix(in srgb, var(--gold) 12%, transparent); }
.term:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; border-radius: var(--r-sm); }

.tip {
  position: absolute;
  left: 50%; bottom: calc(100% + var(--sp-2));
  transform: translateX(-50%);
  width: 264px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-bottom: var(--rule-head) solid var(--gold);
  border-radius: var(--r-sm);
  padding: var(--sp-2) var(--sp-3);
  /* 高于顶栏(900)、低于彩蛋层(2600)，悬浮词不再被顶栏盖住 */
  z-index: 1200;
  display: block;
}
/* 箭头＝那道朱线伸出来的一个尖，指着被注的词 */
.tip::after {
  content: '';
  position: absolute;
  left: 50%; top: 100%;
  transform: translateX(-50%);
  border: 7px solid transparent;
  border-top-color: var(--gold);
}
/* 门类＝右上角一枚小方章；原来是 999px 胶囊压霓虹青边 */
.tip .cat {
  position: absolute;
  right: var(--sp-2); top: var(--sp-2);
  font-style: normal;
  font-size: var(--fs-note);
  color: var(--teal);
  border: var(--rule-hair) solid var(--teal);
  border-radius: var(--r-sm);
  padding: 0 var(--sp-1);
}
.t-name { display: block; font-family: var(--display); color: var(--gold); font-size: var(--fs-body); margin-bottom: var(--sp-1); }
.tip p { font-size: var(--fs-note); line-height: var(--lh-loose); color: var(--fg); }
.src { display: block; text-align: right; font-size: var(--fs-note); color: var(--dim); margin-top: var(--sp-1); }

@media (max-width: 720px) {
  .tip { width: 224px; }
}

/* 弹入只淡进：transform 得留着 translateX(-50%)（那是定位不是动效），
   所以过渡里只写 opacity，不写 all */
.term-pop-enter-active,
.term-pop-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.term-pop-enter-from,
.term-pop-leave-to { opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .term, .term-pop-enter-active, .term-pop-leave-active { transition: none; }
}
</style>
