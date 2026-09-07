<script setup lang="ts">
/** 梅花易数 · v3「朱墨刻本」
   v2 这一页是全站动画最密的地方：结果卡整体 card-in 上浮，两个卦宫
   trig-pop 从 scale(0.6) 弹出（cubic-bezier(0.34,1.56,0.64,1) 明显回弹），
   卦符再 sym-spin 转 180°，断语和每条解说各自按 --i 排队淡入，右上角那枚
   「动」字还挂着 1.4s 一闪的红色光晕；卦宫是 14px 圆角 + 160deg 渐变面，
   悬停上抬 4px 并歪 1°。断语条按吉/小凶/凶换三种边色底色（青绿/琥珀/浅红）。
   v3：卦宫＝直角纸片，悬停只换朱边；「动」＝一枚朱印（朱底纸字），不闪；
   断语一律朱线起头，吉凶靠字面；所有 --i 排队入场连同 keyframes 一起删掉。 */
import { computed, ref } from 'vue'
import { Lunar } from 'lunar-javascript'
import { chartText, fromNumbers, timeChart, TRIG_SYMBOL, TRIG_DESC, TRIG_WUXING, type MeihuaChart } from '../lib/meihua'
import { addRecord } from '../lib/records'
import { sfx } from '../lib/sfx'
import SectionCard from '../components/SectionCard.vue'

const mode = ref<'time' | 'number'>('time')
const numA = ref('')
const numB = ref('')

const nowParts = computed(() => {
  const l = Lunar.fromDate(new Date())
  return {
    yearZhiNum: '子丑寅卯辰巳午未申酉戌亥'.indexOf(l.getYearZhi()) + 1,
    month: Math.abs(l.getMonth()),
    day: l.getDay(),
    hourZhiNum: '子丑寅卯辰巳午未申酉戌亥'.indexOf(l.getTimeZhi()) + 1,
    label: `${l.getYearInGanZhi()}年 农历${Math.abs(l.getMonth())}月${l.getDay()}日 ${l.getTimeZhi()}时`,
  }
})

const chart = computed<MeihuaChart | null>(() => {
  if (mode.value === 'time') {
    return timeChart(nowParts.value)
  }
  const a = Number(numA.value)
  const b = Number(numB.value)
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null
  return numberChartSafe(a, b)
})

function numberChartSafe(a: number, b: number): MeihuaChart {
  // 小数先向下取整再入卦（3.5 当 3 用）：否则余数带小数，order[2.5] 查空、卦名断语全丢
  const ia = Math.floor(Math.abs(a))
  const ib = Math.floor(Math.abs(b))
  // 动爻：两数之和除六取余（余0作六）
  const mv = (((ia + ib - 1) % 6) + 6) % 6 + 1
  return fromNumbers((((ia - 1) % 8) + 8) % 8 + 1, (((ib - 1) % 8) + 8) % 8 + 1, mv)
}

const texts = computed(() => (chart.value ? chartText(chart.value) : []))

const revealed = ref(false)
let lastRecordedKey = ''
function reroll(): void {
  sfx.ding()
  revealed.value = false
  window.setTimeout(() => {
    revealed.value = true
  }, 30)
  const c = chart.value
  if (!c) return
  // 同一时辰内时间卦不会变，别把手账刷成复读机
  const key = `${c.upperName}${c.lowerName}${c.movingLine}`
  if (key === lastRecordedKey) return
  lastRecordedKey = key
  addRecord({
    kind: 'meihua',
    title: `梅花 · ${c.upperName}${c.lowerName} 动${c.movingLine}`,
    detail: c.verdict.level,
  })
}
</script>

<template>
  <main class="page">
    <h1>梅花易数</h1>
    <p class="sub">
      不用铜钱也能起卦：抬头看个时辰、随手报两个数，都行。
      这套法子相传是邵雍先生走路时想出来的，讲究一个「触机而发」——你起念的那一刻，卦就成了。
      <br />顺手一提：<a href="#/memory">卦象记忆</a>能帮你把八卦长相记熟，<a href="#/shuzi">数字能量</a>是同款算法拿手机号来玩。
    </p>

    <SectionCard>
      <div class="tabs">
        <button :class="{ active: mode === 'time' }" @click="mode = 'time'; sfx.blip()">以当下时辰起卦</button>
        <button :class="{ active: mode === 'number' }" @click="mode = 'number'; sfx.blip()">以两数起卦</button>
      </div>

      <div v-if="mode === 'time'" class="time-info">
        <span class="tag gold">{{ nowParts.label }}</span>
        <p class="note">年支数 + 月 + 日 除八为上卦；再加时辰数除八为下卦；总数除六定动爻。</p>
      </div>

      <div v-else class="num-form">
        <div>
          <label>第一个数（任意正整数）</label>
          <input v-model="numA" inputmode="numeric" placeholder="比如 3" />
        </div>
        <div>
          <label>第二个数</label>
          <input v-model="numB" inputmode="numeric" placeholder="比如 7" />
        </div>
      </div>

      <button class="go-btn" :disabled="!chart" @click="reroll">☰ 起一卦看看</button>
    </SectionCard>

    <template v-if="revealed && chart">
      <SectionCard>
        <div class="trig-row">
          <div class="trig upper">
            <span class="sym">{{ TRIG_SYMBOL[chart.upperName] }}</span>
            <b>{{ chart.upperName }}</b>
            <i>{{ TRIG_DESC[chart.upperName] }}</i>
            <em>{{ TRIG_WUXING[chart.upperName] }}</em>
            <u v-if="chart.movingLine > 3">动</u>
          </div>
          <div class="vs">上<br />下</div>
          <div class="trig lower">
            <span class="sym">{{ TRIG_SYMBOL[chart.lowerName] }}</span>
            <b>{{ chart.lowerName }}</b>
            <i>{{ TRIG_DESC[chart.lowerName] }}</i>
            <em>{{ TRIG_WUXING[chart.lowerName] }}</em>
            <u v-if="chart.movingLine <= 3">动</u>
          </div>
        </div>

        <div class="verdict" :data-level="chart.verdict.level">
          {{ chart.verdict.level }} —— {{ chart.verdict.text }}
        </div>

        <ul class="explain">
          <li v-for="(t, i) in texts" :key="i">{{ t }}</li>
        </ul>

        <div class="related">
          <span class="tag">互卦 {{ chart.huUpper }}{{ chart.huLower }}</span>
          <span class="tag gold">变卦 {{ chart.changedUpper }}{{ chart.changedLower }}</span>
        </div>
      </SectionCard>
    </template>
  </main>
</template>

<style scoped>
.tabs { display: flex; gap: var(--sp-2); flex-wrap: wrap; margin-bottom: var(--sp-4); }
/* 起卦方式＝两枚方章，选中转朱（同小六壬的 .m-btn） */
.tabs button {
  background: transparent; border-color: var(--line); color: var(--fg);
  font-weight: 400; padding: 6px var(--sp-3);
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.tabs button:hover { border-color: var(--gold); color: var(--gold); background: transparent; }
.tabs button.active {
  border-color: var(--gold); color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}

.time-info { margin-bottom: var(--sp-2); }

.num-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 220px)); gap: var(--sp-3); margin-bottom: var(--sp-2); }

.go-btn { margin-top: var(--sp-4); width: 100%; padding: var(--sp-3); font-size: var(--fs-body); }

.trig-row { display: flex; align-items: stretch; justify-content: center; gap: var(--sp-6); margin-bottom: var(--sp-5); }
.vs { display: flex; align-items: center; color: var(--dim); font-size: var(--fs-note); text-align: center; line-height: var(--lh-loose); }
/* 卦宫＝一张直角纸片。原来 14px 圆角 + 160deg 渐变面，
   trig-pop 从 scale(0.6) 回弹入场，悬停上抬 4px 并歪 1° */
.trig {
  position: relative;
  min-width: 130px;
  text-align: center;
  padding: var(--sp-5) var(--sp-4);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.trig:hover { border-color: var(--gold); background: var(--panel-3); }
/* 卦符：原来还要 sym-spin 转 180° 进场 */
.trig .sym { display: block; font-size: var(--fs-h1); color: var(--gold); line-height: var(--lh-tight); }
.trig b { display: block; font-family: var(--display); font-size: var(--fs-h2); margin-top: 4px; }
.trig i { display: block; font-style: normal; font-size: var(--fs-note); color: var(--dim); margin-top: 3px; }
.trig em {
  display: inline-block; font-style: normal; font-size: var(--fs-note);
  margin-top: 6px; padding: 1px var(--sp-2); border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line); color: var(--dim); letter-spacing: var(--ls-cap);
}
/* 「动」＝一枚朱印：朱底纸字、直角。原来是红胶囊 + 1.4s 一闪的红光晕 */
.trig u {
  position: absolute; top: 6px; right: 6px;
  text-decoration: none;
  font-family: var(--display);
  font-size: var(--fs-note);
  letter-spacing: var(--ls-cap);
  color: var(--inset);
  background: var(--gold);
  padding: 1px 7px;
  border-radius: var(--r-sm);
}

/* 断语条：一律朱线起头。原来吉/小凶/凶各换一套边色底色（青绿/琥珀/浅红），
   六套纸墨换皮时那三个色一动不动——吉凶两个字自己会说话，不必再上色。 */
.verdict {
  padding: var(--sp-3) var(--sp-4);
  border-radius: var(--r-sm);
  border-left: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
  font-family: var(--display);
  line-height: var(--lh-loose);
  font-size: var(--fs-body);
}

.explain { list-style: none; margin-top: var(--sp-4); }
/* 每条解说原来按 --i 排队 phrase-in 从左边滑进来 */
.explain li {
  position: relative;
  padding: var(--sp-2) 0 var(--sp-2) var(--sp-4);
  line-height: var(--lh-loose);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.explain li::before { content: '·'; position: absolute; left: 4px; color: var(--gold); font-weight: 700; }

.related { margin-top: var(--sp-3); display: flex; gap: var(--sp-2); flex-wrap: wrap; }

@media (prefers-reduced-motion: reduce) {
  .tabs button, .trig { transition: none; }
}

@media (max-width: 560px) {
  .trig-row { gap: var(--sp-2); }
  .trig { min-width: 108px; padding: var(--sp-4) var(--sp-2); }
}
</style>
