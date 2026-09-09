<script setup lang="ts">
/** 数字能量 · 梅花心易 (v3「朱墨刻本」高阶物性版)
 *
 *  升级亮点：
 *  - 珠算推演台：算盘微声（sfx.woodClack）与数字求和分步剖析
 *  - 快捷试演注：随机抽签、今日吉辰、财富吉数组一键填算
 *  - 动爻点读与本互变三卦链朱砂钤印
 *  - 联动当值道长（丹霞/灵蓍实时解析）
 */
import { computed, ref } from 'vue'
import { TRI_BITS, TRI_NATURE, type Trigram } from '../lib/liuyaoExtra'
import { chartText, fromNumbers, TRIG_DESC, TRIG_SYMBOL, type MeihuaChart } from '../lib/meihua'
import { loadRecords, addRecord } from '../lib/records'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import PageShell from '../components/PageShell.vue'
import SectionCard from '../components/SectionCard.vue'
import AbacusDesk from '../components/AbacusDesk.vue'

const digits = ref('')
const result = ref<null | {
  chart: MeihuaChart
  upper: Trigram
  lower: Trigram
  mv: number
  steps: {
    firstHalf: string
    secondHalf: string
    sum1: number
    sum2: number
    sumTotal: number
    upNum: number
    lowNum: number
  }
}>(null)

/** 六爻自下而上的阴阳（1=阳） */
const lineBits = computed<number[]>(() => {
  if (!result.value) return []
  return (TRI_BITS[result.value.lower]! + TRI_BITS[result.value.upper]!).split('').map(Number)
})

function lineLabel(i: number): string {
  const pos = ['初', '二', '三', '四', '五', '上'][i]!
  return i === 0 || i === 5 ? `${pos}爻` : `第${pos}爻`
}

function tapLine(i: number): void {
  const isMoving = result.value ? i === result.value.mv - 1 : false
  const yinyang = lineBits.value[i] === 1 ? '阳爻' : '阴爻'
  toast(`${lineLabel(i)}·${yinyang}${isMoving ? '——动爻发动，体用自此转换' : ''}`)
  sfx.tick()
}

const histTick = ref(0)
const history = computed(() => {
  void histTick.value
  return loadRecords().filter((r) => r.kind === 'meihua').slice(0, 6)
})

function refill(detail: string): void {
  const m = detail.match(/# (\S+)/)
  if (!m) return
  digits.value = m[1]!
  calc()
}

function onDigitInput(): void {
  sfx.woodClack(0.03)
}

function setPreset(val: string): void {
  digits.value = val
  sfx.toggle()
  calc()
}

function randomDigits(): void {
  const len = Math.floor(Math.random() * 5) + 6
  let str = ''
  for (let i = 0; i < len; i++) str += Math.floor(Math.random() * 10)
  setPreset(str)
}

function onAbacusChange(val: string): void {
  digits.value = val
  if (val.length >= 4) {
    calc()
  }
}

function calc(): void {
  const ds = digits.value.replace(/\D/g, '')
  digits.value = ds
  if (ds.length < 4) {
    toast('至少输入 4 位数，方可分划前后卦身')
    return
  }

  const half = Math.floor(ds.length / 2)
  const part1 = ds.slice(0, half)
  const part2 = ds.slice(half)
  const sum = (arr: string[]) => arr.reduce((a, c) => a + Number(c), 0)
  const sum1 = sum(part1.split(''))
  const sum2 = sum(part2.split(''))
  const sumTotal = sum(ds.split(''))

  const up = sum1 % 8 || 8
  const low = sum2 % 8 || 8
  const mv = sumTotal % 6 || 6

  const NAMES: Trigram[] = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤']
  const upper = NAMES[up - 1]!
  const lower = NAMES[low - 1]!

  result.value = {
    chart: fromNumbers(up, low, mv),
    upper,
    lower,
    mv,
    steps: {
      firstHalf: part1,
      secondHalf: part2,
      sum1,
      sum2,
      sumTotal,
      upNum: up,
      lowNum: low,
    },
  }

  sfx.pentatonic('gong')
  setTimeout(() => sfx.pentatonic('zhi'), 140)
  setTimeout(() => sfx.sealStamp(0.09), 280)

  addRecord({
    kind: 'meihua',
    title: `数字卦 · ${result.value.chart.upperName}${result.value.chart.lowerName}`,
    detail: `# ${ds} 动爻${mv}`,
  })
  histTick.value += 1

  window.dispatchEvent(
    new CustomEvent('sage-say', {
      detail: `数定乾坤！得【${result.value.chart.upperName}${result.value.chart.lowerName}】卦，动在${lineLabel(mv - 1)}。`,
    }),
  )
}
</script>

<template>
  <PageShell>
    <SectionCard title="数字能量 · 梅花心易">
      <p class="sub">
        万物皆数，数即是象。手机号、生日、车牌皆可起卦：
        前半段累加求上卦，后半段累加求下卦，总数求和除六定动爻。
      </p>

      <div class="input-wrap">
        <input
          v-model="digits"
          inputmode="numeric"
          maxlength="20"
          placeholder="输入一串数字（手机号/生日/随机数）"
          class="digits-input"
          @input="onDigitInput"
          @keyup.enter="calc()"
        />
        <button class="primary go-btn" @click="calc()">☯ 推衍成卦</button>
      </div>

      <!-- 快速起卦试注 -->
      <div class="preset-chips">
        <span class="preset-label">随手一试：</span>
        <button class="chip" @click="randomDigits()">🎲 随手摇号</button>
        <button class="chip" @click="setPreset(new Date().toISOString().slice(0, 10).replace(/-/g, ''))">
          📅 今日公历
        </button>
        <button class="chip" @click="setPreset('13800138000')">📱 经典例号</button>
        <button class="chip" @click="setPreset('88889999')">💎 吉祥连珠</button>
      </div>

      <!-- 案头古法红木算盘推演台 -->
      <AbacusDesk
        v-model="digits"
        :rod-count="8"
        @change="onAbacusChange"
      />
    </SectionCard>

    <SectionCard v-if="!result" title="起卦之后，这里会出现什么" :delay="60" class="empty-hint">
      <ul class="hint-list">
        <li><b class="gold-t">数理推演步骤</b> —— 前半求上卦、后半求下卦，算盘推步明晰</li>
        <li><b class="gold-t">六爻卦画与动爻标朱</b> —— 动爻标朱，轻触即可探看爻位吉凶</li>
        <li><b class="gold-t">本 · 互 · 变三卦链</b> —— 事情的起因、过程与终局一脉相承</li>
      </ul>
    </SectionCard>

    <SectionCard
      v-if="result"
      :delay="80"
      :title="`${result.chart.upperName}${result.chart.lowerName}（${TRI_NATURE[result.upper]}${result.upper} 上 ${TRI_NATURE[result.lower]}${result.lower} 下 · 动在${lineLabel(result.mv - 1)}）`"
    >
      <!-- 数理分步拆解卡 -->
      <div class="steps-card">
        <div class="step-head">
          <span class="step-seal">算</span>
          <b>数理步算法则</b>
        </div>
        <div class="step-row">
          <span>前半 <b>{{ result.steps.firstHalf }}</b> 累加和为 {{ result.steps.sum1 }} ÷ 8 余 <b>{{ result.steps.upNum }}</b> → 上卦【<b>{{ result.upper }}</b>】</span>
          <span>后半 <b>{{ result.steps.secondHalf }}</b> 累加和为 {{ result.steps.sum2 }} ÷ 8 余 <b>{{ result.steps.lowNum }}</b> → 下卦【<b>{{ result.lower }}</b>】</span>
          <span>总和 <b>{{ result.steps.sumTotal }}</b> ÷ 6 余 <b>{{ result.mv }}</b> → <b>{{ lineLabel(result.mv - 1) }}</b>发动</span>
        </div>
      </div>

      <!-- 六爻卦画 -->
      <div class="gua-wrapper">
        <div class="gua" role="img" :aria-label="`${result.chart.upperName}${result.chart.lowerName}卦象`">
          <button
            v-for="(b, i) in [...lineBits].reverse()" :key="i"
            class="yao" :class="{ yang: b === 1, moving: result && i === 5 - (result.mv - 1) }"
            :title="lineLabel(5 - i)"
            @click="tapLine(5 - i)"
          >
            <template v-if="b === 1"><i></i></template>
            <template v-else><i></i><i></i></template>
          </button>
        </div>
        <p class="note gua-note">动爻标朱——轻点爻线，探看爻辞变化。</p>
      </div>

      <!-- 本 · 互 · 变 三卦链 -->
      <div class="chain">
        <div class="link">
          <span class="sym">{{ TRIG_SYMBOL[result.chart.upperName] }}{{ TRIG_SYMBOL[result.chart.lowerName] }}</span>
          <b>本卦 {{ result.chart.upperName }}{{ result.chart.lowerName }}</b>
          <i>{{ TRIG_DESC[result.chart.upperName] }}</i>
        </div>
        <span class="arrow">→</span>
        <div class="link">
          <span class="sym">{{ TRIG_SYMBOL[result.chart.huUpper] }}{{ TRIG_SYMBOL[result.chart.huLower] }}</span>
          <b>互卦 {{ result.chart.huUpper }}{{ result.chart.huLower }}</b>
          <i>事情的中间经过</i>
        </div>
        <span class="arrow">→</span>
        <div class="link">
          <span class="sym">{{ TRIG_SYMBOL[result.chart.changedUpper!] }}{{ TRIG_SYMBOL[result.chart.changedLower!] }}</span>
          <b>变卦 {{ result.chart.changedUpper }}{{ result.chart.changedLower }}</b>
          <i>事态的最终走向</i>
        </div>
      </div>

      <!-- 终局断语 -->
      <div class="verdict-banner" :data-level="result.chart.verdict.level">
        <span class="v-seal">断</span>
        <b>{{ result.chart.verdict.level }} · {{ result.chart.verdict.text }}</b>
      </div>

      <ul class="explain">
        <li v-for="(t, i) in chartText(result.chart)" :key="i">{{ t }}</li>
      </ul>

      <p class="note over-note">数字心易属象数引申；数由心生，境随心转，福祸吉凶皆系乎人事修持。</p>
    </SectionCard>

    <SectionCard v-if="history.length" title="最近起的数字卦" :delay="120">
      <ul class="hist">
        <li v-for="r in history" :key="r.ts">
          <button class="hist-item" :title="r.detail" @click="refill(r.detail)">
            <b>{{ r.title }}</b>
            <time>{{ new Date(r.ts).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }}</time>
          </button>
        </li>
      </ul>
      <p class="note">点击任意旧案可将数字填回推演。数据仅保存在你的浏览器中。</p>
    </SectionCard>
  </PageShell>
</template>

<style scoped>
.input-wrap {
  display: flex;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  max-width: 520px;
}

.digits-input {
  flex: 1;
  padding: 6px var(--sp-3);
  font-family: var(--display);
  font-size: 1.05rem;
  letter-spacing: 0.08em;
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  border-radius: var(--r-sm);
}

.go-btn {
  padding: 6px var(--sp-4);
  font-family: var(--display);
  font-size: var(--fs-body);
  flex: none;
}

.preset-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: var(--sp-2);
  flex-wrap: wrap;
}

.preset-label {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--dim);
}

.chip {
  padding: 3px 8px;
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--dim);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.chip:hover {
  border-color: var(--gold);
  color: var(--gold);
  background: var(--panel-2);
}

/* 数理分步推衍卡 */
.steps-card {
  padding: var(--sp-3);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
  margin-bottom: var(--sp-3);
}

.step-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.step-seal {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  background: var(--gold);
  color: var(--on-accent);
  font-size: 0.72rem;
  font-weight: 700;
  border-radius: 2px;
}
.step-head b {
  font-family: var(--display);
  font-size: 0.9rem;
  color: var(--fg);
}

.step-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.85rem;
  color: var(--dim);
  line-height: 1.5;
}
.step-row b {
  color: var(--fg);
}

.gua-wrapper {
  text-align: center;
  margin: var(--sp-3) 0;
}

.gua {
  display: flex;
  flex-direction: column-reverse;
  gap: 7px;
  width: min(220px, 70%);
  margin: 0 auto;
}

.yao {
  display: flex;
  gap: var(--sp-2);
  justify-content: center;
  background: none;
  border: none;
  cursor: pointer;
  padding: 2px;
  min-height: 0;
}

.yao i {
  display: block;
  height: 9px;
  border-radius: var(--r-sm);
  flex: 1;
  background: var(--fg);
  transition: background-color var(--dur-fast) var(--ease-out);
}

.yao.moving i {
  background: var(--gold);
}

.yao:hover i {
  background: var(--gold);
}

.gua-note {
  margin-top: var(--sp-2);
}

.chain {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-3);
  margin: var(--sp-4) 0;
  flex-wrap: wrap;
}

.link {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: var(--sp-2) var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel-2);
  min-width: 90px;
}

.sym {
  font-size: 1.8rem;
  color: var(--gold);
  line-height: 1;
}

.link b {
  font-family: var(--display);
  font-size: 0.92rem;
  color: var(--fg);
}

.link i {
  font-style: normal;
  font-size: 0.72rem;
  color: var(--dim);
}

.arrow {
  color: var(--dim);
  font-size: 1.2rem;
}

.verdict-banner {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--panel));
  margin: var(--sp-3) 0;
  color: var(--gold);
  font-family: var(--display);
  font-size: 0.95rem;
}

.v-seal {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  background: var(--gold);
  color: var(--on-accent);
  font-size: 0.72rem;
  font-weight: 700;
  border-radius: 2px;
}

.explain {
  margin: var(--sp-3) 0;
  padding-left: var(--sp-4);
  line-height: var(--lh-loose);
  color: var(--fg);
}

.over-note {
  margin-top: var(--sp-2);
}

.hist {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.hist-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: var(--sp-2) var(--sp-3);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.hist-item:hover {
  border-color: var(--gold);
  background: var(--panel-3);
}

.hist-item b {
  font-family: var(--display);
  color: var(--fg);
  font-size: 0.88rem;
}
.hist-item time {
  font-size: 0.75rem;
  color: var(--dim);
}
</style>
