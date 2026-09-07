<script setup lang="ts">
/** 今日宜忌：lunar-javascript 直出当日黄历，宜忌各取前五条。
 *  条目可以点——点中会浮一条批注，说说这件事为什么宜、为什么忌。 */
import { computed, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

const lunar = Solar.fromDate(new Date()).getLunar()
const dayGZ = lunar.getDayInGanZhi()
const yi = (lunar.getDayYi() ?? []).slice(0, 5)
const ji = (lunar.getDayJi() ?? []).slice(0, 5)
const monthText = `农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`

const ganColor = computed(() => {
  const e = ({ 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' } as Record<string, string>)[dayGZ[0]!] ?? ''
  return `ele-${e}`
})

const picked = ref<string | null>(null)

/** 就着点中的条目说人话——黄历是古人的生活节奏表，别当圣旨 */
function pickTerm(t: string, kind: 'yi' | 'ji'): void {
  sfx.tick()
  picked.value = kind + t
  window.setTimeout(() => (picked.value = null), 900)
  const line = kind === 'yi'
    ? `今日宜「${t}」。黄历上的宜忌是古人按节气排的生活节奏表——顺一顺，图个心安。`
    : `今日忌「${t}」。不是不能做，是今天气场不帮衬这件事，换个日子更省力。`
  toast(line, 4600)
}
</script>

<template>
  <div class="yiji">
    <h2>今日黄历 <small class="sub">{{ monthText }} · <b :class="ganColor">{{ dayGZ }}</b>日</small></h2>
    <p v-if="yi.length" class="row">
      <span class="lab yi">宜</span>
      <span
        v-for="t in yi" :key="'y' + t"
        class="chip y" :class="{ hit: picked === 'yi' + t }"
        role="button" tabindex="0"
        @click="pickTerm(t, 'yi')" @keydown.enter.prevent="pickTerm(t, 'yi')" @keydown.space.prevent="pickTerm(t, 'yi')"
      >{{ t }}</span>
    </p>
    <p v-if="ji.length" class="row">
      <span class="lab ji">忌</span>
      <span
        v-for="t in ji" :key="'j' + t"
        class="chip j" :class="{ hit: picked === 'ji' + t }"
        role="button" tabindex="0"
        @click="pickTerm(t, 'ji')" @keydown.enter.prevent="pickTerm(t, 'ji')" @keydown.space.prevent="pickTerm(t, 'ji')"
      >{{ t }}</span>
    </p>
    <p v-if="!yi.length && !ji.length" class="note">今日黄历暂无条目。</p>
    <p class="note tip-line">点条目试试——道长有话讲。</p>
  </div>
</template>

<style scoped>
/* 今日宜忌 · v3「朱墨刻本」
   v2 的账：宜忌两枚落款是 stamp-in——从 scale(1.9) rotate(-14deg) 砸下来再回弹，
   第二枚还延后 0.15s；十个条目是 999px 胶囊，逐个 chip-in 浮入（--i × 70ms + 120ms），
   悬停上抬 2px 挂 0 4px 12px rgba(0,0,0,0.28)，点中再 scale(1.18) 弹一下；
   字号圆角一路写死 rem/px，落款字族挂的是 var(--cute)。
   v3：落款是两枚方印（宜靛、忌朱），条目是一排素签，点中留一道朱痕——
   批注本来就在 toast 里，弹一下并不多说什么。顺手给条目补上键盘操作。 */
.yiji {
  border-top: var(--rule-hair) dashed var(--line);
  margin-top: var(--sp-3);
  padding-top: var(--sp-3);
}
.yiji h2 small b { color: inherit; }
.row { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; margin-bottom: var(--sp-2); }
/* 宜忌落款＝两枚方印，边与字同色（border 吃 currentColor） */
.lab {
  font-family: var(--display);
  min-width: 1.7em;
  text-align: center;
  padding: 1px var(--sp-1);
  border: var(--rule-hair) solid;
  border-radius: var(--r-sm);
  font-size: var(--fs-sub);
  flex-shrink: 0;
}
.lab.yi { color: var(--teal); background: color-mix(in srgb, var(--teal) 12%, var(--inset)); }
.lab.ji { color: var(--red); background: color-mix(in srgb, var(--red) 10%, var(--inset)); }

/* 条目＝一枚素签 */
.chip {
  font-size: var(--fs-note);
  padding: 2px var(--sp-2);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  color: var(--fg);
  cursor: pointer;
  transition:
    border-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out);
}
.chip.y:hover { border-color: var(--teal); color: var(--teal); }
.chip.j:hover { border-color: var(--red); color: var(--red); }
.chip:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }
/* 点中的那条留一道朱痕，跟 toast 一起过 0.9 秒退掉 */
.chip.hit { border-color: var(--gold); color: var(--gold); background: color-mix(in srgb, var(--gold) 8%, var(--inset)); }
.tip-line { color: var(--dim); font-size: var(--fs-note); margin-top: var(--sp-1); }

@media (prefers-reduced-motion: reduce) {
  .chip { transition: none; }
}
</style>
