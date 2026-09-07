<script setup lang="ts">
/** 数字能量 · 梅花心易：号码分组求和起卦，复用梅花装卦（体用/互卦/变卦齐全）
 *
 *  v3「朱墨刻本」：六爻从发光的金渐变条改回实心墨条。v2 的爻是
 *  linear-gradient(90deg, --btn-a, --btn-b) 填的，悬停整根 scaleY(1.45) 跳高一截，
 *  动爻还挂着 0 0 12px 的金色光晕 + 1.6s 呼吸动画；三卦链是 12px 圆角卡片，
 *  断语条按吉凶换三种边色（#74b09c 青、#c96a5a 砖红）。
 *  现在：爻＝实心墨条，悬停转朱，动爻＝朱条（动爻本来就是这一卦的批注，朱正好），
 *  三卦链收成 2px 直角纸片，断语条一律朱线起头——吉凶两个字自己会说话。 */
import { computed, ref } from 'vue'
import { TRI_BITS, TRI_NATURE, type Trigram } from '../lib/liuyaoExtra'
import { chartText, fromNumbers, TRIG_DESC, TRIG_SYMBOL, type MeihuaChart } from '../lib/meihua'
import { loadRecords, addRecord } from '../lib/records'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import PageShell from '../components/PageShell.vue'
import SectionCard from '../components/SectionCard.vue'

const digits = ref('')
const result = ref<null | { chart: MeihuaChart; upper: Trigram; lower: Trigram; mv: number }>(null)

/** 六爻自下而上的阴阳（1=阳）。bits 串自下而上：下卦在前 */
const lineBits = computed<number[]>(() => {
  if (!result.value) return []
  return (TRI_BITS[result.value.lower]! + TRI_BITS[result.value.upper]!).split('').map(Number)
})

/** 爻位古称：初二三四五上 */
function lineLabel(i: number): string {
  const pos = ['初', '二', '三', '四', '五', '上'][i]!
  return i === 0 || i === 5 ? `${pos}爻` : `第${pos}爻`
}

/** 六爻名（备用）：初、二、三、四、五、上 */
const YAO_NAMES = ['初', '二', '三', '四', '五', '上'] as const
void YAO_NAMES

/** 点一根爻：报爻位与动静 */
function tapLine(i: number): void {
  const isMoving = result.value ? i === result.value.mv - 1 : false
  const yinyang = lineBits.value[i] === 1 ? '阳爻' : '阴爻'
  toast(`${lineLabel(i)}·${yinyang}${isMoving ? '——正是动爻，物从此处变' : ''}`)
  sfx.tick()
}

/** 历史流水：只看数字卦这一类。
 *  loadRecords() 读的是 localStorage，本身不是响应式的——起完一卦
 *  addRecord 存进去了，可这个 computed 没人通知它，"最近起的数字卦"
 *  那一节要等下次进页面才冒出来。所以拿 histTick 手动踢一脚。 */
const histTick = ref(0)
const history = computed(() => {
  void histTick.value
  return loadRecords().filter((r) => r.kind === 'meihua').slice(0, 6)
})

/** 从历史回填：detail 里存了原始号码 */
function refill(detail: string): void {
  const m = detail.match(/# (\S+)/)
  if (!m) return
  digits.value = m[1]!
  calc()
}

function calc(): void {
  const ds = digits.value.replace(/\D/g, '')
  digits.value = ds
  if (ds.length < 4) {
    toast('至少给我 4 位数字才起得来卦呀')
    return
  }
  const half = Math.floor(ds.length / 2)
  const sum = (arr: string[]) => arr.reduce((a, c) => a + Number(c), 0)
  const up = sum(ds.slice(0, half).split('')) % 8 || 8
  const low = sum(ds.slice(half).split('')) % 8 || 8
  const mv = sum(ds.split('')) % 6 || 6
  // 先天数：乾一兑二离三震四巽五坎六艮七坤八
  const NAMES: Trigram[] = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤']
  const upper = NAMES[up - 1]!
  const lower = NAMES[low - 1]!
  result.value = { chart: fromNumbers(up, low, mv), upper, lower, mv }
  sfx.ding()
  addRecord({
    kind: 'meihua',
    title: `数字卦 · ${result.value.chart.upperName}${result.value.chart.lowerName}`,
    detail: `# ${ds} 动爻${mv}`,
  })
  histTick.value += 1
}
</script>

<template>
  <PageShell>
    <SectionCard title="数字能量 · 梅花心易">
      <p class="sub">手机号、QQ号、生日都行。前半求上卦，后半求下卦，总数除六取动爻——梅花旧法，号码新用。</p>
      <input v-model="digits" inputmode="numeric" maxlength="20" placeholder="输入一串数字" @keyup.enter="calc()" />
      <div class="go-row"><button @click="calc()">☯ 起卦</button></div>
    </SectionCard>

    <SectionCard v-if="!result" title="起卦之后，这里会出现什么" :delay="60" class="empty-hint">
      <ul class="hint-list">
        <li><b class="gold-t">上卦 + 下卦</b> —— 号码前半求上卦、后半求下卦，动爻自动标亮</li>
        <li><b class="gold-t">本 · 互 · 变三卦链</b> —— 开端、过程、走向一条线讲完</li>
        <li><b class="gold-t">体用生克断语</b> —— 每条断语都标了出处规则，可点开复核</li>
      </ul>
      <p class="sub">试试手头的手机号，或者 <a href="#/meihua">用时辰起一卦</a>。</p>
    </SectionCard>

    <SectionCard v-if="result" :delay="80" :title="`${result.chart.upperName}${result.chart.lowerName}（${TRI_NATURE[result.upper]}${result.upper} 上 ${TRI_NATURE[result.lower]}${result.lower} 下 · 动爻${result.mv}）`">

      <!-- 卦画：点爻听爻位 -->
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
      <p class="note">动爻标成朱色——点它听听这一爻的说法。</p>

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
          <i>事情的中间过程</i>
        </div>
        <span class="arrow">→</span>
        <div class="link">
          <span class="sym">{{ TRIG_SYMBOL[result.chart.changedUpper!] }}{{ TRIG_SYMBOL[result.chart.changedLower!] }}</span>
          <b>变卦 {{ result.chart.changedUpper }}{{ result.chart.changedLower }}</b>
          <i>最终的走向</i>
        </div>
      </div>

      <p class="verdict" :data-level="result.chart.verdict.level">{{ result.chart.verdict.level }} · {{ result.chart.verdict.text }}</p>

      <ul class="explain">
        <li v-for="(t, i) in chartText(result.chart)" :key="i">{{ t }}</li>
      </ul>

      <p class="note over-note">数字能量属娱乐参考；号码与命运并无科学关联。</p>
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
      <p class="note">点一条把号码填回去重算。记录只存在你自己的浏览器里。</p>
    </SectionCard>
  </PageShell>
</template>

<style scoped>
.go-row { margin-top: var(--sp-3); }
.over-note { margin-top: var(--sp-2); }
.gua { display: flex; flex-direction: column-reverse; gap: 7px; width: min(220px, 70%); margin: var(--sp-4) auto var(--sp-2); }
.yao {
  display: flex; gap: var(--sp-2); justify-content: center;
  background: none; border: none; cursor: pointer; padding: 2px; min-height: 0;
}
/* 一爻＝一条实心墨。原来是 90deg 金渐变条，悬停整根 scaleY(1.45) 跳高一截 */
.yao i {
  display: block; height: 9px; border-radius: var(--r-sm); flex: 1;
  background: var(--fg);
  transition: background-color var(--dur-fast) var(--ease-out);
}
.yao:not(.yang) i { flex: 0 0 38%; }
.yao:hover i { background: var(--gold); }
/* 动爻＝朱爻。这一爻本来就是全卦的批注，朱墨分工正好落它身上，
   不必再补 0 0 12px 光晕和 1.6s 呼吸动画。 */
.yao.moving i { background: var(--gold); }

.chain { display: flex; align-items: stretch; gap: var(--sp-2); margin-top: var(--sp-4); flex-wrap: wrap; }
/* 本→互→变三张纸片。原来 12px 圆角，现在收成刻本的直角 */
.link {
  flex: 1; min-width: 128px;
  border: var(--rule-hair) solid var(--line); border-radius: var(--r-sm);
  padding: var(--sp-3); text-align: center;
  background: var(--panel-2);
}
.link .sym { font-size: var(--fs-glyph); color: var(--gold); display: block; letter-spacing: var(--ls-cap); }
.link b { display: block; font-family: var(--display); font-size: var(--fs-sub); margin-top: 3px; }
.link i { display: block; font-style: normal; font-size: var(--fs-note); color: var(--dim); margin-top: 2px; }
.arrow { align-self: center; color: var(--dim); font-size: var(--fs-body); }

/* 断语条：一律朱线起头。原来吉凶各换一种边色（#74b09c 青 / #c96a5a 砖红），
   六套纸墨换皮时那两个色一动不动——吉凶两个字自己会说话，不必再上色。 */
.verdict {
  margin-top: var(--sp-4); padding: var(--sp-3) var(--sp-4); border-radius: var(--r-sm);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
  border-left: var(--rule-head) solid var(--gold);
  font-family: var(--display); line-height: var(--lh-loose);
}

.explain { margin: var(--sp-3) 0 0; padding-left: 1.2em; }
.explain li { font-size: var(--fs-sub); line-height: var(--lh-loose); color: var(--fg); }

.hist { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.hist-item {
  width: 100%; display: flex; justify-content: space-between; align-items: center; gap: var(--sp-2);
  background: var(--panel-2); border: var(--rule-hair) solid var(--line); border-radius: var(--r-sm);
  padding: 8px var(--sp-3); cursor: pointer; min-height: 0;
  font-family: inherit; font-weight: 400; letter-spacing: normal; color: var(--fg);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.hist-item:hover { border-color: var(--gold); background: var(--panel-3); }
.hist-item b { font-family: var(--display); }
.hist-item time { font-size: var(--fs-note); color: var(--dim); white-space: nowrap; font-family: var(--mono); }

@media (prefers-reduced-motion: reduce) {
  .yao i, .hist-item { transition: none; }
}

@media (max-width: 560px) {
  .chain { flex-direction: column; }
  .arrow { transform: rotate(90deg); align-self: center; }
}
</style>
