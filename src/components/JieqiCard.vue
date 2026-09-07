<script setup lang="ts">
/**
 * 今日节气牌：从 lunar-javascript 取当前节气与农历。
 * 节气那一面默认朝上——原来是空白面朝上，落地后 500~1100ms 自己翻过来「入场」，
 * 每次进首页都表演一遍。翻面留给人点：点一下翻到牌背，再点翻回来；键盘同样可操作。
 */
import { computed, onMounted, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'

const jieqi = ref('')
const jqDays = ref(0)
const lunarText = ref('')
const flipped = ref(false)

const ELE_OF_JQ: Record<string, string> = {
  立春: '木', 雨水: '水', 惊蛰: '木', 春分: '木', 清明: '木', 谷雨: '土',
  立夏: '火', 小满: '火', 芒种: '火', 夏至: '火', 小暑: '火', 大暑: '土',
  立秋: '金', 处暑: '金', 白露: '金', 秋分: '金', 寒露: '金', 霜降: '土',
  立冬: '水', 小雪: '水', 大雪: '水', 冬至: '水', 小寒: '土', 大寒: '土',
}

const ele = computed(() => ELE_OF_JQ[jieqi.value] ?? '')

function flipCard(): void {
  flipped.value = !flipped.value
  sfx.flip()
}

onMounted(() => {
  const lunar = Solar.fromDate(new Date()).getLunar()
  const jqTable = lunar.getJieQiTable()
  const now = Date.now()
  // lunar-javascript 节气表值兼容三种形态：Date / Solar / 'YYYY-MM-DD' 串；键含拼音别名（DA_XUE=大雪）
  const ALIAS: Record<string, string> = { DA_XUE: '大雪' }
  const toMs = (v: unknown): number => {
    const o = v as { toDate?: () => Date; getTime?: () => number }
    if (o && typeof o.toDate === 'function') return o.toDate().getTime()
    if (o && typeof o.getTime === 'function') return o.getTime()
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v))
    return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : 0
  }
  let prev = ''
  let prevTime = 0
  for (const [rawName, t] of Object.entries(jqTable)) {
    const name = ALIAS[rawName] ?? rawName
    const ms = toMs(t)
    if (ms <= now && ms > prevTime) {
      prev = name
      prevTime = ms
    }
  }
  if (!prev) {
    // 年初还没到第一个节气：取表里最早的
    const entries = Object.entries(jqTable)
      .map(([k, t]) => [ALIAS[k] ?? k, toMs(t)] as const)
      .sort((a, b) => a[1] - b[1])
    if (entries.length) {
      prev = entries[0]![0]
      prevTime = entries[0]![1]
    }
  }
  jieqi.value = prev
  jqDays.value = Math.floor((now - prevTime) / 86400000)
  lunarText.value = `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`
})
</script>

<template>
  <div
    v-if="jieqi"
    class="jq-card" :class="{ flipped }"
    role="button" tabindex="0" aria-label="今日节气牌，点按翻面"
    @click="flipCard"
    @keydown.enter.prevent="flipCard"
    @keydown.space.prevent="flipCard"
  >
    <!-- 正面＝节气那一面：数据默认朝上，不用等它自己翻过来 -->
    <div class="jq-face front">
      <b class="jq-name">{{ jieqi }}</b>
      <i class="ele jq-ele" :class="ele ? `ele-${ele}` : ''">{{ ele }}</i>
      <span class="note">已入{{ jqDays }}天</span>
      <span class="tag teal">农历{{ lunarText }}</span>
    </div>
    <!-- 背面＝牌背：一枚书衣，双框加一枚朱色鱼尾记 -->
    <div class="jq-face back">
      <span class="jq-label">今日节气</span>
      <span class="jq-dot" aria-hidden="true">✦</span>
    </div>
  </div>
</template>

<style scoped>
/* 今日节气牌 · v3「朱墨刻本」
   v2 的账：两面都是 14px 圆角，正面压一层 rgba(232,196,115,0.16) 的 radial-gradient
   加 45° repeating-linear-gradient(#1a2030/#161a28) 斜条（六套皮肤全被压成 v2 夜色），
   边是 rgba(232,196,115,0.4)；✦ 挂 dot-tw 1.8s 无限明灭并缩放；背面是 160deg 的
   #20263a→#161a28 渐变；节气名用 var(--cute) 压 var(--gold-bright)（v3 已无此 token）
   还炸一层 text-shadow 0 0 16px；翻面缓动是 0.8s cubic-bezier(...,1.2) 回弹；
   聚焦是 2px 霓虹青 outline 加 16px 圆角；字号一路写死 rem。
   v3：一张卡纸——节气面是素纸压一道朱色书眉，牌背是双框书衣加一枚静止的朱记。
   翻面留着（翻一张卡片本来就是纸的动作），只把回弹换成全站那一条缓动。 */
.jq-card {
  position: relative;
  width: 128px; height: 128px;
  cursor: pointer;
  /* 640px 的透视在 128px 的牌上会把牌面拱起来，收平一档，像真卡片在转 */
  perspective: 1000px;
}
.jq-face {
  position: absolute; inset: 0;
  border-radius: var(--r-sm);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: var(--sp-1);
  backface-visibility: hidden;
  transition: transform var(--dur-med) var(--ease-out);
}
/* 节气面＝素纸压一道朱色书眉（128px 的牌上 --rule-head 太粗，走中号） */
.front {
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-top: var(--rule-mid) solid var(--gold);
}
/* 牌背＝书衣：外一道墨框，内再一道，中间留白 */
.back {
  transform: rotateY(180deg);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
}
.back::before {
  content: '';
  position: absolute;
  inset: 5px;
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  pointer-events: none;
}
.jq-card.flipped .front { transform: rotateY(180deg); }
.jq-card.flipped .back { transform: rotateY(360deg); }

.jq-name { font-family: var(--display); font-size: var(--fs-glyph); color: var(--gold); }
.jq-ele { font-size: var(--fs-sub); }
/* 「今日节气」＝书衣上的题签，字距拉开后补一格右侧空档 */
.jq-label { font-size: var(--fs-note); letter-spacing: var(--ls-cap); padding-left: var(--ls-cap); color: var(--dim); }
/* ✦＝牌背中央一枚朱记；原来它 1.8 秒一明一灭永不停 */
.jq-dot { font-size: var(--fs-glyph); color: var(--gold); }

.jq-card:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; border-radius: var(--r-sm); }

@media (prefers-reduced-motion: reduce) {
  .jq-face { transition: none; }
}
</style>
