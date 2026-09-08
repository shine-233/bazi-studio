<script setup lang="ts">
/**
 * 先贤断案 · 真实命造盲断与实勘推演案台 (CaseExamBench.vue)
 * ==========================================================
 * v3「朱墨刻本」高阶物性推演子系统：
 *   - 盲断实勘机制：从 3,000+ 古籍命例中随机或指定抽取经典八字，隐去历史结局；
 *   - 四柱干支与五行气机比重刻度尺（金木水火土得令透藏）；
 *   - 四大古典命格推断（显贵名臣 / 商贾巨富 / 清贫隐士 / 偏枯刑伤）；
 *   - 执章断案（sfx.sealStamp + sfx.haptic）与先贤批词破题揭晓；
 *   - 联动载入八字排盘推演（/chart）。
 */
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { ELE_B, ELE_S } from '../lib/constants'

export interface MasterCase {
  pillars: string
  sources: string[]
  tier: number | null
  kw: string
  conflict: boolean
  n_sources: number
  ctx: string
  teaching: boolean
}

const props = defineProps<{
  cases: MasterCase[]
  externalCase: MasterCase | null
}>()

const router = useRouter()

type FateCategory = 'noble' | 'wealthy' | 'humble' | 'troubled'

interface FateOption {
  key: FateCategory
  name: string
  sub: string
  glyph: string
}

const FATE_OPTIONS: FateOption[] = [
  { key: 'noble', name: '显贵名臣', sub: '登科拜相 · 辅政显达', glyph: '官' },
  { key: 'wealthy', name: '商贾巨富', sub: '富甲一方 · 财丰库实', glyph: '财' },
  { key: 'humble', name: '清贫隐士', sub: '安贫守正 · 抱璞归真', glyph: '逸' },
  { key: 'troubled', name: '偏枯刑伤', sub: '多蹇少遂 · 寿夭折挫', glyph: '困' },
]

// 当前推演案卷
const activeCase = ref<MasterCase | null>(null)
const selectedChoice = ref<FateCategory | null>(null)
const isRevealed = ref(false)
const userGuessedCorrect = ref<boolean | null>(null)

// 战绩统计
const totalExamined = ref(0)
const correctCount = ref(0)

const resonanceRate = computed(() => {
  if (totalExamined.value === 0) return 100
  return Math.round((correctCount.value / totalExamined.value) * 100)
})

/** 根据古籍关键词与原文自动归纳历史真实结局分类 */
function classifyActualFate(c: MasterCase): FateCategory {
  const s = `${c.kw} ${c.ctx}`.toLowerCase()
  if (/状元|宰相|大贵|极贵|进士|尚书|贵为|封疆|节度|阁老|总督|探花|榜眼|布政|按察/.test(s)) {
    return 'noble'
  }
  if (/巨富|发财|资财|百万|富豪|大富|富甲|商贾|殷富/.test(s)) {
    return 'wealthy'
  }
  if (/夭|凶死|短命|残疾|牢狱|非命|落水|死于|刑死|夭折/.test(s)) {
    return 'troubled'
  }
  if (/贫|贱|平常|清贫|乞丐|中格|僧|道|隐士|寒士/.test(s)) {
    return 'humble'
  }
  if (/贵/.test(c.kw)) return 'noble'
  return 'noble'
}

/** 抽取经典命例（优先从标注清晰的案例中筛选） */
function rollRandomCase(): void {
  if (!props.cases.length) return
  sfx.flip(0.08)
  selectedChoice.value = null
  isRevealed.value = false
  userGuessedCorrect.value = null

  // 优先选取有一级/二级标注且文字充实的命例
  const candidates = props.cases.filter((c) => c.tier !== null && c.ctx.length > 40)
  const pool = candidates.length > 0 ? candidates : props.cases
  const rand = pool[Math.floor(Math.random() * pool.length)]!
  activeCase.value = rand
}

/** 四柱部件拆解 */
function parts(pillars: string): string[] {
  return pillars.trim().split(/\s+/).slice(0, 4)
}
function gan(p: string): string { return p[0] ?? '' }
function zhi(p: string): string { return p[1] ?? '' }
function ganClass(p: string): string {
  return ELE_S[gan(p)] ? `ele-${ELE_S[gan(p)]}` : ''
}
function zhiBg(p: string): string {
  return ELE_B[zhi(p)] ? `bg-${ELE_B[zhi(p)]}` : ''
}

/** 日主与提纲分析 */
const dayMaster = computed(() => {
  if (!activeCase.value) return null
  const p = parts(activeCase.value.pillars)
  const dayPillar = p[2]
  if (!dayPillar) return null
  const g = gan(dayPillar)
  return { gan: g, ele: ELE_S[g] ?? '' }
})

const monthCommand = computed(() => {
  if (!activeCase.value) return null
  const p = parts(activeCase.value.pillars)
  const monthPillar = p[1]
  if (!monthPillar) return null
  const z = zhi(monthPillar)
  return { zhi: z, ele: ELE_B[z] ?? '' }
})

/** 四柱五行比重统计 (共8个字) */
const wuxingWeights = computed(() => {
  if (!activeCase.value) return { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 }
  const counts: Record<string, number> = { 金: 0, 木: 0, 水: 0, 火: 0, 土: 0 }
  parts(activeCase.value.pillars).forEach((p) => {
    const eg = ELE_S[gan(p)]
    const ez = ELE_B[zhi(p)]
    if (eg && counts[eg] !== undefined) counts[eg]++
    if (ez && counts[ez] !== undefined) counts[ez]++
  })
  return counts
})

/** 遮蔽结局的历史语境线索（隐去状元、宰相、短命等直白词汇） */
const maskedClue = computed(() => {
  if (!activeCase.value) return ''
  if (isRevealed.value) return activeCase.value.ctx.replace(/⏎/g, '\n')

  let raw = activeCase.value.ctx.replace(/⏎/g, '\n')
  // 截取前 140 字作为破题线索，并模糊结局关键字
  let snip = raw.slice(0, 140)
  snip = snip.replace(/状元|宰相|尚书|总督|进士|大富|巨富|贫穷|凶死|夭亡|乞丐/g, '【···】')
  return snip + (raw.length > 140 ? '……（历史结局已隐）' : '')
})

/** 用户做出推断 */
function chooseFate(f: FateCategory): void {
  if (isRevealed.value) return
  selectedChoice.value = f
  sfx.blip()
  sfx.haptic(10)
}

/** 钤印定案！ */
function stampVerdict(): void {
  if (!selectedChoice.value || !activeCase.value || isRevealed.value) return

  sfx.sealStamp(0.12)
  sfx.gong()
  sfx.haptic([14, 22])

  const actual = classifyActualFate(activeCase.value)
  const match = selectedChoice.value === actual

  isRevealed.value = true
  userGuessedCorrect.value = match
  totalExamined.value++
  if (match) {
    correctCount.value++
    setTimeout(() => sfx.ding(), 200)
    toast('★ 妙哉！推断与古籍先贤原断完全契合！')
  } else {
    setTimeout(() => sfx.knock(), 200)
    toast('☯ 先贤自有异见：细读原文评注，参透格局生克玄机。')
  }
}

/** 深入推演：带入 ChartView */
function toChart(): void {
  if (!activeCase.value) return
  sfx.ding()
  toast(`即将载入【${activeCase.value.pillars}】深入八字排盘推演…`)
  router.push(`/chart?q=${encodeURIComponent(activeCase.value.pillars)}`)
}

// 监听外部传入的命例
watch(
  () => props.externalCase,
  (c) => {
    if (c) {
      activeCase.value = c
      selectedChoice.value = null
      isRevealed.value = false
      userGuessedCorrect.value = null
      sfx.flip(0.06)
      toast(`已将命例【${c.pillars}】呈于案台，请先贤推勘`)
    }
  },
  { immediate: true },
)

// 初始自动抽取一案
watch(
  () => props.cases,
  (list) => {
    if (list.length > 0 && !activeCase.value) {
      rollRandomCase()
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="case-exam-bench card">
    <!-- 案台顶栏状态与战绩 -->
    <div class="bench-header">
      <div class="header-left">
        <span class="seal-box">断</span>
        <div>
          <h3>先贤断案 · 命造盲断实勘案台</h3>
          <p class="sub">
            隐去富贵名姓，单凭四柱五行考校学养。试断命主前程造化，印证先贤批词。
          </p>
        </div>
      </div>

      <div class="score-pills">
        <span class="score-pill">
          已勘验 <b>{{ totalExamined }}</b> 卷
        </span>
        <span class="score-pill gold">
          心法契合率 <b>{{ resonanceRate }}%</b>
        </span>
        <button class="ghost roll-btn" title="随机抽翻一卷古籍命造" @click="rollRandomCase">
          🎲 换卷再断
        </button>
      </div>
    </div>

    <!-- 宣纸案卷主舞台 -->
    <div v-if="activeCase" class="parchment-desk">
      <div class="parchment-frame">
        <!-- 卷首题签与出处 -->
        <div class="scroll-ribbon">
          <span class="scroll-tag">{{ activeCase.sources.join(' · ') }}</span>
          <span v-if="activeCase.tier" class="tier-tag">
            {{ activeCase.tier === 1 ? '★ 一级经典' : '☆ 二级载录' }}
          </span>
          <span v-if="activeCase.n_sources > 1" class="cross-tag">
            多书互证 ×{{ activeCase.n_sources }}
          </span>
          <span class="scroll-id">案卷第 {{ totalExamined + 1 }} 宗</span>
        </div>

        <!-- 四柱八字立牌展示 -->
        <div class="pillars-altar">
          <div
            v-for="(p, pi) in parts(activeCase.pillars)"
            :key="pi"
            class="pillar-block"
          >
            <span class="pillar-label">
              {{ ['年柱', '月柱', '日柱', '时柱'][pi] }}
            </span>
            <div class="pillar-plate">
              <span class="stem" :class="ganClass(p)">{{ gan(p) }}</span>
              <span class="branch" :class="zhiBg(p)">{{ zhi(p) }}</span>
            </div>
          </div>
        </div>

        <!-- 日主与提纲用神透析板 -->
        <div class="core-indicators">
          <div v-if="dayMaster" class="indicator-item">
            <span class="ind-tag">日主天元</span>
            <b class="ind-val" :class="`ele-${dayMaster.ele}`">
              {{ dayMaster.gan }}（{{ dayMaster.ele }}木火土金水中之{{ dayMaster.ele }}）
            </b>
          </div>
          <div v-if="monthCommand" class="indicator-item">
            <span class="ind-tag">月令提纲</span>
            <b class="ind-val" :class="`ele-${monthCommand.ele}`">
              {{ monthCommand.zhi }}月（{{ monthCommand.ele }}气当令主事）
            </b>
          </div>
        </div>

        <!-- 五行力量多寡比重尺 -->
        <div class="wuxing-barometer">
          <span class="baro-title">八字五行分布：</span>
          <div class="baro-meters">
            <span
              v-for="(val, ele) in wuxingWeights"
              :key="ele"
              class="meter-item"
              :class="[`ele-${ele}`, { active: val > 0 }]"
            >
              {{ ele }} <b>{{ val }}</b>
            </span>
          </div>
        </div>

        <!-- 历史生平线索简述 -->
        <div class="clue-box">
          <span class="clue-tag">古籍破题线索</span>
          <p class="clue-content">{{ maskedClue }}</p>
        </div>

        <!-- 盲断四决：未揭晓时呈现选项 -->
        <div v-if="!isRevealed" class="decision-arena">
          <div class="options-title">
            <span>请定夺此造一生大象：</span>
          </div>
          <div class="options-grid">
            <button
              v-for="opt in FATE_OPTIONS"
              :key="opt.key"
              class="fate-card"
              :class="{ selected: selectedChoice === opt.key }"
              @click="chooseFate(opt.key)"
            >
              <div class="opt-head">
                <span class="opt-glyph">{{ opt.glyph }}</span>
                <b>{{ opt.name }}</b>
              </div>
              <small>{{ opt.sub }}</small>
            </button>
          </div>

          <!-- 执印定夺操作栏 -->
          <div class="action-row">
            <button
              class="primary stamp-action-btn"
              :disabled="!selectedChoice"
              @click="stampVerdict"
            >
              ☯ 钤印定案（定夺大局）
            </button>
            <span v-if="!selectedChoice" class="note prompt-note">
              请先于上方参选一类命格，方可执印落断。
            </span>
          </div>
        </div>

        <!-- 揭晓判词与先贤实断 -->
        <transition name="reveal-curtain">
          <div v-if="isRevealed" class="verdict-revealed">
            <!-- 契合印章与判定 -->
            <div class="verdict-banner" :class="{ matched: userGuessedCorrect }">
              <div class="banner-seal">
                {{ userGuessedCorrect ? '暗合先贤' : '另有玄机' }}
              </div>
              <div class="banner-texts">
                <h4>
                  {{ userGuessedCorrect ? '所断正合古籍定论！' : '先贤自有深邃别断' }}
                </h4>
                <p>
                  命主实受：<b class="gold-t">{{ activeCase.kw || '古籍典型命格' }}</b>
                  · 典籍定为【{{ FATE_OPTIONS.find(f => f.key === classifyActualFate(activeCase!))?.name }}】
                </p>
              </div>
            </div>

            <!-- 先贤原典亲注全貌 -->
            <div class="original-critique">
              <span class="critique-title">
                《{{ activeCase.sources[0] }}》原典评语实录：
              </span>
              <blockquote class="critique-text">
                {{ activeCase.ctx.replace(/⏎/g, '\n') }}
              </blockquote>
            </div>

            <!-- 案卷后续推演按键 -->
            <div class="post-actions">
              <button class="primary" @click="toChart">
                🧮 载入八字排盘（推演十年大运）
              </button>
              <button class="ghost" @click="rollRandomCase">
                ↺ 换下一案盲断
              </button>
            </div>
          </div>
        </transition>
      </div>
    </div>
  </div>
</template>

<style scoped>
.case-exam-bench {
  padding: 0;
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  border-top: var(--rule-head) solid var(--gold);
  border-radius: var(--r-md);
  margin-bottom: var(--sp-4);
  overflow: hidden;
}

/* 顶栏 */
.bench-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  background: var(--panel-2);
  border-bottom: var(--rule-hair) solid var(--line);
  flex-wrap: wrap;
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.seal-box {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: var(--fs-sub);
  font-weight: 700;
  border-radius: 2px;
}

.header-left h3 {
  margin: 0;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.header-left .sub {
  margin: 2px 0 0;
  font-size: 11px;
  color: var(--dim);
}

.score-pills {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
}

.score-pill {
  font-family: var(--display);
  font-size: 11.5px;
  color: var(--dim);
  background: var(--inset);
  padding: 3px 8px;
  border-radius: 2px;
  border: var(--rule-hair) solid var(--line);
}
.score-pill b {
  font-family: var(--mono);
  color: var(--fg);
}
.score-pill.gold {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}
.score-pill.gold b {
  color: var(--gold);
}

.roll-btn {
  padding: 3px 10px;
  font-size: 11.5px;
  min-height: 0;
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 40%, var(--line));
}
.roll-btn:hover {
  border-color: var(--gold);
}

/* 宣纸案卷台面 */
.parchment-desk {
  background: var(--paper, #f7f4ec);
  padding: var(--sp-4);
}

.parchment-frame {
  max-width: 760px;
  margin: 0 auto;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-4);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

/* 卷首标签栏 */
.scroll-ribbon {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-hair) dashed var(--line);
  font-size: 11px;
}

.scroll-tag {
  font-family: var(--display);
  color: var(--gold);
  font-weight: 700;
}
.tier-tag {
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  padding: 1px 6px;
  border-radius: 2px;
}
.cross-tag {
  color: var(--teal);
  background: color-mix(in srgb, var(--teal) 10%, var(--panel));
  padding: 1px 6px;
  border-radius: 2px;
}
.scroll-id {
  margin-left: auto;
  color: var(--dim);
  font-family: var(--mono);
}

/* 四柱立牌 */
.pillars-altar {
  display: flex;
  justify-content: center;
  gap: var(--sp-4);
  margin: var(--sp-3) 0;
}

.pillar-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.pillar-label {
  font-size: 11px;
  color: var(--dim);
  font-family: var(--display);
}

.pillar-plate {
  display: flex;
  flex-direction: column;
  width: 58px;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  overflow: hidden;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.pillar-plate .stem,
.pillar-plate .branch {
  display: grid;
  place-items: center;
  height: 44px;
  font-family: var(--display);
  font-size: 1.8rem;
  line-height: 1;
}

.pillar-plate .stem {
  background: var(--inset);
  border-bottom: var(--rule-hair) solid var(--line);
}
.pillar-plate .branch {
  background: var(--panel);
}

/* 核心指标 */
.core-indicators {
  display: flex;
  justify-content: center;
  gap: var(--sp-4);
  margin-bottom: var(--sp-2);
  flex-wrap: wrap;
}

.indicator-item {
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-size: 12px;
}
.ind-tag {
  color: var(--dim);
}
.ind-val {
  font-family: var(--display);
}

/* 五行比重刻度 */
.wuxing-barometer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
  font-size: 11.5px;
  color: var(--dim);
}
.baro-meters {
  display: flex;
  gap: 6px;
}
.meter-item {
  padding: 1px 7px;
  border-radius: 2px;
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
}
.meter-item.active {
  border-color: var(--gold);
  color: var(--fg);
}

/* 破题线索框 */
.clue-box {
  background: var(--inset);
  border-left: var(--rule-head) solid var(--gold);
  border-radius: 2px;
  padding: var(--sp-2) var(--sp-3);
  margin-bottom: var(--sp-4);
}
.clue-tag {
  display: block;
  font-size: 10.5px;
  color: var(--gold);
  font-family: var(--display);
  margin-bottom: 2px;
  font-weight: 700;
}
.clue-content {
  margin: 0;
  font-family: var(--display);
  font-size: 12.5px;
  line-height: var(--lh-loose);
  color: var(--fg);
}

/* 推演决断场 */
.decision-arena {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  border-top: var(--rule-hair) dashed var(--line);
  padding-top: var(--sp-3);
}

.options-title {
  font-family: var(--display);
  font-size: 12px;
  color: var(--dim);
  text-align: center;
}

.options-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--sp-2);
}

.fate-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: var(--sp-3) var(--sp-2);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  cursor: pointer;
  color: var(--fg);
  min-height: 0;
  transition: all var(--dur-fast) var(--ease-out);
}
.fate-card:hover {
  border-color: var(--gold);
  background: var(--panel);
}
.fate-card.selected {
  border-color: var(--gold);
  border-top: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  color: var(--gold);
}

.opt-head {
  display: flex;
  align-items: center;
  gap: 5px;
}
.opt-glyph {
  font-family: var(--display);
  font-size: 12px;
  color: var(--gold);
  font-weight: 700;
}
.opt-head b {
  font-family: var(--display);
  font-size: 13px;
}
.fate-card small {
  font-size: 10px;
  color: var(--dim);
}

.action-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: var(--sp-2);
}

.stamp-action-btn {
  padding: 8px 32px;
  font-family: var(--display);
  font-size: 13.5px;
  font-weight: 700;
}

.prompt-note {
  font-size: 11px;
}

/* 揭晓区 */
.verdict-revealed {
  border-top: var(--rule-head) solid var(--gold);
  padding-top: var(--sp-3);
  margin-top: var(--sp-3);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.verdict-banner {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3);
  border-radius: var(--r-sm);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
}
.verdict-banner.matched {
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  border-color: var(--gold);
}

.banner-seal {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 13px;
  font-weight: 700;
  border-radius: 4px;
  text-align: center;
  line-height: 1.2;
  padding: 4px;
  flex-shrink: 0;
  transform: rotate(-3deg);
}

.banner-texts h4 {
  margin: 0 0 4px;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.banner-texts p {
  margin: 0;
  font-size: 12px;
  color: var(--dim);
}
.banner-texts b {
  font-size: 13px;
}

.original-critique {
  background: var(--inset);
  padding: var(--sp-3);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
}
.critique-title {
  display: block;
  font-family: var(--display);
  font-size: 11.5px;
  color: var(--gold);
  margin-bottom: 6px;
  font-weight: 700;
}
.critique-text {
  margin: 0;
  font-family: var(--display);
  font-size: 12.5px;
  line-height: var(--lh-loose);
  color: var(--fg);
  white-space: pre-line;
}

.post-actions {
  display: flex;
  justify-content: center;
  gap: var(--sp-3);
  margin-top: var(--sp-2);
}

/* 动效 */
.reveal-curtain-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
}
.reveal-curtain-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

@media (max-width: 640px) {
  .pillars-altar {
    gap: 8px;
  }
  .pillar-plate {
    width: 48px;
  }
  .pillar-plate .stem,
  .pillar-plate .branch {
    height: 38px;
    font-size: 1.4rem;
  }
  .options-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
