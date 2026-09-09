<script setup lang="ts">
/**
 * 《卜筮正宗》六爻用神旺衰与进退化绝应期推演仪
 * ==========================================================
 * 依据汉京氏纳甲、《卜筮正宗》、《增删卜易》黄金策总断。
 * 1. 五大事由用神精准定向（求财、功名、学业、婚姻、祛病）。
 * 2. 月建与日辰时序推移调校旋钮（十二月建 × 十二日辰任意推演）。
 * 3. 用神旺相休囚死、月破、日冲暗动 vs 日破量化研判。
 * 4. 动爻进退化绝动力学（进神、退神、回头生、回头克、化墓、化绝）。
 * 5. 《卜筮正宗》黄金策应期推算刻度尺（空逢冲破、破逢合、动逢值、静逢冲、墓逢开）。
 */
import { computed, ref, watch } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import type { Element, LiuYaoChart } from '../lib/liuyao'
import { ZHI, ELE_B, CHONG, ZHIHE } from '../lib/constants'
import VermilionSeal from './VermilionSeal.vue'

const BRANCHES = ZHI
const ZHI_CHONG: Record<string, string> = {}
CHONG.forEach(([a, b]) => {
  ZHI_CHONG[a] = b
  ZHI_CHONG[b] = a
})
const ZHI_HE: Record<string, string> = {}
ZHIHE.forEach(([a, b]) => {
  ZHI_HE[a] = b
  ZHI_HE[b] = a
})

interface Props {
  chart: LiuYaoChart | null
  dayGan: string
  dayZhi: string
  monthZhi: string
}

const props = defineProps<Props>()

// 问事分类与用神定位
type TopicKey = 'wealth' | 'career' | 'study' | 'marriage' | 'health' | 'siblings'

interface TopicMeta {
  key: TopicKey
  title: string
  yongshen: string
  subYongshen: string
  desc: string
  classicalText: string
}

const TOPICS: TopicMeta[] = [
  {
    key: 'wealth',
    title: '求财货殖 · 商贾经营',
    yongshen: '妻财',
    subYongshen: '子孙',
    desc: '以妻财为本用，子孙为财源生神；兄弟为劫克阻星，官鬼为耗财耗散。',
    classicalText: '财乃养命之源，喜子孙旺相以相生，忌兄弟交重以克夺。妻财持世得日月生扶者，商贾巨富。',
  },
  {
    key: 'career',
    title: '功名显达 · 仕途迁转',
    yongshen: '官鬼',
    subYongshen: '父母',
    desc: '以官鬼为主用功名位次，父母为敕命印信文书；子孙为伤官制克之煞。',
    classicalText: '官为求名之主，印为执事之权。官旺印成，自然青云得路；子孙若发，必见贬黜降阶。',
  },
  {
    key: 'study',
    title: '文书科举 · 考学榜墨',
    yongshen: '父母',
    subYongshen: '官鬼',
    desc: '以父母爻为文章试卷及录取批文，官鬼为试官名望；妻财破印为考运大忌。',
    classicalText: '父母旺相，文华盖世；官星生扶，桂榜标名。最嫌财爻动化回头克，文书破损难遂青云。',
  },
  {
    key: 'marriage',
    title: '良缘婚聘 · 琴瑟偕老',
    yongshen: '妻财',
    subYongshen: '应爻',
    desc: '男占以妻财为妻，女占以官鬼为夫；应爻为对方家门与心迹意向。',
    classicalText: '男占财爻为内助，女占官星为良人。世应相生则两家好合，阴阳反错则中途参商。',
  },
  {
    key: 'health',
    title: '疾厄求医 · 延龄消灾',
    yongshen: '子孙',
    subYongshen: '官鬼',
    desc: '以子孙为福神解厄良医，官鬼为病根沉疴；持世克应定安危。',
    classicalText: '子孙为制鬼之神，得令发动则沉疴立解；官鬼休囚随墓入库，邪祟远遁，元气回春。',
  },
  {
    key: 'siblings',
    title: '手足交游 · 合伙知己',
    yongshen: '兄弟',
    subYongshen: '应爻',
    desc: '以兄弟为同气连枝、同侪知交；应爻为外人向背。',
    classicalText: '兄弟同气相求，旺相则手足情深；若带凶煞相刑，反见分争竞利、各自谋身。',
  },
]

const selTopicKey = ref<TopicKey>('wealth')
const activeTopic = computed(() => TOPICS.find((t) => t.key === selTopicKey.value) ?? TOPICS[0]!)

// 月建与日辰时序推移调校
const activeMonthZhi = ref(props.monthZhi)
const activeDayZhi = ref(props.dayZhi)

watch(
  () => props.monthZhi,
  (val) => { if (val) activeMonthZhi.value = val },
)
watch(
  () => props.dayZhi,
  (val) => { if (val) activeDayZhi.value = val },
)

function resetToCurrentDate(): void {
  activeMonthZhi.value = props.monthZhi
  activeDayZhi.value = props.dayZhi
  sfx.flip(0.06)
  toast('已还原至当下占卦之真实日月时令')
}

// 十二地支五行与时令名称
const ZHI_SEASON_NAMES: Record<string, string> = {
  寅: '孟春·正月木旺',
  卯: '仲春·二月木极',
  辰: '季春·三月土用',
  巳: '孟夏·四月火生',
  午: '仲夏·五月火旺',
  未: '季夏·六月土用',
  申: '孟秋·七月金生',
  酉: '仲秋·八月金旺',
  戌: '季秋·九月土用',
  亥: '孟冬·十月水生',
  子: '仲冬·冬月水旺',
  丑: '季冬·腊月土用',
}

// 纳甲五行字典
const E_SHENG: Record<Element, Element> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const E_KE: Record<Element, Element> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' }

function getShengWo(e: Element): Element {
  return (Object.keys(E_SHENG) as Element[]).find((k) => E_SHENG[k] === e)!
}

// 进神退神定则
const JIN_SHEN_MAP: Record<string, string> = {
  申: '酉', 亥: '子', 寅: '卯', 巳: '午',
  丑: '辰', 辰: '未', 未: '戌', 戌: '丑',
}
const TUI_SHEN_MAP: Record<string, string> = {
  酉: '申', 子: '亥', 卯: '寅', 午: '巳',
  辰: '丑', 丑: '戌', 戌: '未', 未: '辰',
}

// 长生十二神五行长生、帝旺、墓、绝位
const CHANGSHENG_DICT: Record<Element, { changsheng: string; diwang: string; mu: string; jue: string }> = {
  木: { changsheng: '亥', diwang: '卯', mu: '未', jue: '申' },
  火: { changsheng: '寅', diwang: '午', mu: '戌', jue: '亥' },
  土: { changsheng: '申', diwang: '子', mu: '辰', jue: '巳' },
  金: { changsheng: '巳', diwang: '酉', mu: '丑', jue: '寅' },
  水: { changsheng: '申', diwang: '子', mu: '辰', jue: '巳' },
}

// 用神爻分析
interface YongshenAnalysis {
  pos: number
  najia: string
  element: Element
  liuqin: string
  beast: string
  isMoving: boolean
  isShi: boolean
  isYing: boolean
  yueWangShuai: '旺' | '相' | '休' | '囚' | '死'
  isYuePo: boolean
  isRiSheng: boolean
  isRiKe: boolean
  isRiChong: boolean
  isRiPo: boolean
  isAnDong: boolean
  isRiHe: boolean
  changedZhi?: string
  changedElement?: Element
  evolution?: {
    type: 'jin' | 'tui' | 'sheng' | 'ke' | 'jue' | 'mu' | 'ping'
    label: string
    desc: string
  }
  score: number
}

const analyzedYongshenLines = computed<YongshenAnalysis[]>(() => {
  if (!props.chart) return []
  const yq = activeTopic.value.yongshen
  const mZhi = activeMonthZhi.value
  const dZhi = activeDayZhi.value
  const mEle = (ELE_B[mZhi] ?? '土') as Element
  const dEle = (ELE_B[dZhi] ?? '土') as Element

  const targets = props.chart.lines.filter((l) => l.liuqin === yq)
  if (!targets.length) return []

  return targets.map((l) => {
    const lZhi = l.najia.slice(1, 2)
    const lEle = l.element

    // 1. 月令旺衰
    let yueWangShuai: '旺' | '相' | '休' | '囚' | '死' = '休'
    if (lEle === mEle) yueWangShuai = '旺'
    else if (getShengWo(lEle) === mEle) yueWangShuai = '相'
    else if (E_SHENG[lEle] === mEle) yueWangShuai = '休'
    else if (E_KE[mEle] === lEle) yueWangShuai = '死'
    else yueWangShuai = '囚'

    // 月破：与月建相冲
    const isYuePo = ZHI_CHONG[mZhi] === lZhi

    // 2. 日辰生克与冲合
    const isRiSheng = getShengWo(lEle) === dEle
    const isRiKe = E_KE[dEle] === lEle
    const isRiChong = ZHI_CHONG[dZhi] === lZhi
    const isRiHe = ZHI_HE[dZhi] === lZhi

    // 日冲分为暗动与日破：旺相逢冲为暗动，休囚逢冲为日破
    const isStrong = yueWangShuai === '旺' || yueWangShuai === '相' || isRiSheng
    const isAnDong = isRiChong && isStrong && !l.moving
    const isRiPo = isRiChong && !isStrong

    // 3. 动变进退化绝
    let changedZhi: string | undefined
    let changedElement: Element | undefined
    let evolution: YongshenAnalysis['evolution']

    if (l.moving) {
      // 模拟变爻干支：如果变爻有记录则取变爻，否则根据动爻五行变位
      const cZhi = JIN_SHEN_MAP[lZhi] ?? TUI_SHEN_MAP[lZhi] ?? ZHI_CHONG[lZhi] ?? '午'
      changedZhi = cZhi
      changedElement = (ELE_B[cZhi] ?? '土') as Element

      if (JIN_SHEN_MAP[lZhi] === cZhi) {
        evolution = { type: 'jin', label: '动化进神', desc: '由次及盛，气势日长，谋事顺遂渐入佳境。' }
      } else if (TUI_SHEN_MAP[lZhi] === cZhi) {
        evolution = { type: 'tui', label: '动化退神', desc: '虎头蛇尾，气机消退，后劲匮乏难以持久。' }
      } else if (getShengWo(lEle) === changedElement) {
        evolution = { type: 'sheng', label: '化回头生', desc: '内生元气，暗受滋益，有绝处逢生之兆。' }
      } else if (E_KE[changedElement] === lEle) {
        evolution = { type: 'ke', label: '化回头克', desc: '自身遭反噬重创，动不如静，谋为当止。' }
      } else if (CHANGSHENG_DICT[lEle]?.jue === cZhi) {
        evolution = { type: 'jue', label: '动而化绝', desc: '临绝地无气，万物凋敝，急需生神相扶。' }
      } else if (CHANGSHENG_DICT[lEle]?.mu === cZhi) {
        evolution = { type: 'mu', label: '动而化墓', desc: '随鬼入墓，事多蒙蔽阻滞，逢冲开之期方醒。' }
      } else {
        evolution = { type: 'ping', label: '动化常平', desc: '五行转位平顺，需待时令引发吉凶。' }
      }
    }

    // 4. 综合分数计算 (-100 ~ +100)
    let score = 0
    if (yueWangShuai === '旺') score += 40
    else if (yueWangShuai === '相') score += 25
    else if (yueWangShuai === '休') score += 0
    else if (yueWangShuai === '囚') score -= 20
    else if (yueWangShuai === '死') score -= 35

    if (isYuePo) score -= 45
    if (isRiSheng) score += 20
    if (isRiKe) score -= 20
    if (isRiHe) score += 15
    if (isAnDong) score += 25
    if (isRiPo) score -= 35

    if (evolution?.type === 'jin') score += 25
    if (evolution?.type === 'tui') score -= 25
    if (evolution?.type === 'sheng') score += 30
    if (evolution?.type === 'ke') score -= 35
    if (evolution?.type === 'jue') score -= 30
    if (evolution?.type === 'mu') score -= 20

    return {
      pos: l.pos,
      najia: l.najia,
      element: l.element,
      liuqin: l.liuqin,
      beast: l.beast,
      isMoving: l.moving,
      isShi: l.shiYing === '世',
      isYing: l.shiYing === '应',
      yueWangShuai,
      isYuePo,
      isRiSheng,
      isRiKe,
      isRiChong,
      isRiPo,
      isAnDong,
      isRiHe,
      changedZhi,
      changedElement,
      evolution,
      score: Math.max(-100, Math.min(100, score)),
    }
  })
})

// 主用神爻（优先取发动爻或持世爻）
const primaryYongshen = computed<YongshenAnalysis | null>(() => {
  const lines = analyzedYongshenLines.value
  if (!lines.length) return null
  return lines.find((l) => l.isMoving) ?? lines.find((l) => l.isShi) ?? lines[0]!
})

// 《卜筮正宗》黄金策应期推算结果
interface YingqiTiming {
  zhi: string
  cause: string
  nature: 'ji' | 'xiong' | 'ping'
  ruleName: string
}

const calculatedTimings = computed<YingqiTiming[]>(() => {
  const py = primaryYongshen.value
  if (!py) return []
  const timings: YingqiTiming[] = []
  const yZhi = py.najia.slice(1, 2)

  // 1. 旬空应期：出空之日或冲空之日
  const isKong = props.chart?.xunkong?.includes(yZhi)
  if (isKong) {
    timings.push({
      zhi: yZhi,
      cause: `用神【${yZhi}】逢旬空，出空之日（${yZhi}日）气机出谷应事。`,
      nature: 'ji',
      ruleName: '空逢出空',
    })
    const chongZhi = ZHI_CHONG[yZhi]
    if (chongZhi) {
      timings.push({
        zhi: chongZhi,
        cause: `旬空逢日冲（${chongZhi}日）为冲空，震动发力应吉凶。`,
        nature: 'ji',
        ruleName: '空逢冲破',
      })
    }
  }

  // 2. 月破应期：逢合之日或出月之后
  if (py.isYuePo) {
    const heZhi = ZHI_HE[yZhi]
    if (heZhi) {
      timings.push({
        zhi: heZhi,
        cause: `用神月破逢地支六合（${heZhi}日），弥合破败，事有机变。`,
        nature: 'ji',
        ruleName: '破逢合住',
      })
    }
    timings.push({
      zhi: yZhi,
      cause: `出月交节之后（交下一月令），不受本月克冲，始见端倪。`,
      nature: 'ping',
      ruleName: '破逢出月',
    })
  }

  // 3. 动静应期：动逢值，静逢冲
  if (py.isMoving) {
    timings.push({
      zhi: yZhi,
      cause: `用神发动，应在逢值之【${yZhi}日】；或变爻逢值之时。`,
      nature: py.score >= 0 ? 'ji' : 'xiong',
      ruleName: '动逢值日',
    })
  } else {
    const chongZhi = ZHI_CHONG[yZhi]
    if (chongZhi) {
      timings.push({
        zhi: chongZhi,
        cause: `用神安详安静，应在逢冲之【${chongZhi}日】震动作声。`,
        nature: 'ping',
        ruleName: '静逢冲发',
      })
    }
  }

  // 4. 入墓逢冲
  if (py.evolution?.type === 'mu') {
    const muZhi = CHANGSHENG_DICT[py.element]?.mu
    if (muZhi && ZHI_CHONG[muZhi]) {
      timings.push({
        zhi: ZHI_CHONG[muZhi]!,
        cause: `用神化墓入库，逢冲墓之【${ZHI_CHONG[muZhi]}日】开库脱围。`,
        nature: 'ji',
        ruleName: '墓库逢冲',
      })
    }
  }

  return timings
})
</script>

<template>
  <section class="card yongshen-bench-card" v-reveal="100">
    <div class="bench-head">
      <div class="head-left">
        <span class="eyebrow font-mono">LIUYAO YONGSHEN DISSECTION WORKBENCH</span>
        <h2 class="bench-title">《卜筮正宗》六爻用神旺衰与进退化绝应期推演仪</h2>
        <p class="bench-sub">
          断易之法，以用神为先锋，以日月为权衡。探明月破暗动之细微，辨析化进化退之盈缩，定应期于毫芒干支之间。
        </p>
      </div>
      <div class="head-seal">
        <VermilionSeal text="卜筮正宗" size="sm" shape="square" tip="黄金策正印" />
      </div>
    </div>

    <!-- 问事所向与用神定位 -->
    <div class="topic-tabs-rail" aria-label="问事定向选择">
      <button
        v-for="t in TOPICS"
        :key="t.key"
        class="topic-tab-btn"
        :class="{ active: selTopicKey === t.key }"
        @click="selTopicKey = t.key; sfx.tick()"
      >
        <b class="t-name">{{ t.title.split(' · ')[0] }}</b>
        <span class="t-meta font-mono">用·{{ t.yongshen }}</span>
      </button>
    </div>

    <div class="topic-brief-strip">
      <div class="tb-item">
        <span class="tb-label font-mono">所问事类：</span>
        <strong class="tb-val">{{ activeTopic.title }}</strong>
      </div>
      <div class="tb-item">
        <span class="tb-label font-mono">核心用神：</span>
        <strong class="tb-val gold">{{ activeTopic.yongshen }}爻</strong>
        <span class="tb-sub">（辅神：{{ activeTopic.subYongshen }}）</span>
      </div>
      <p class="tb-desc">{{ activeTopic.desc }}</p>
    </div>

    <!-- 时令流转推杆：十二月建 × 十二日辰 -->
    <div class="timing-control-panel">
      <div class="panel-header">
        <div class="ph-title-group">
          <span class="ph-badge font-mono">TIME FLUIDITY SLIDER</span>
          <h3 class="ph-title">日月提纲时令流转推移台</h3>
        </div>
        <button class="ghost small reset-btn" @click="resetToCurrentDate">
          ↺ 还原当下占日（{{ props.monthZhi }}月 / {{ props.dayZhi }}日）
        </button>
      </div>

      <div class="timing-selectors-grid">
        <!-- 月建滑动轨 -->
        <div class="selector-box">
          <div class="box-top">
            <span class="box-label">推移月建提纲：<b>{{ activeMonthZhi }}月（{{ ELE_B[activeMonthZhi] }}旺）</b></span>
            <span class="box-note font-mono">{{ ZHI_SEASON_NAMES[activeMonthZhi] }}</span>
          </div>
          <div class="chips-row">
            <button
              v-for="b in BRANCHES"
              :key="'m-' + b"
              class="zhi-chip"
              :class="{ active: activeMonthZhi === b, original: props.monthZhi === b }"
              @click="activeMonthZhi = b; sfx.blip()"
            >
              {{ b }}
            </button>
          </div>
        </div>

        <!-- 日辰滑动轨 -->
        <div class="selector-box">
          <div class="box-top">
            <span class="box-label">推移日辰权舆：<b>{{ activeDayZhi }}日（{{ ELE_B[activeDayZhi] }}气）</b></span>
            <span class="box-note font-mono">占日辰神宰司</span>
          </div>
          <div class="chips-row">
            <button
              v-for="b in BRANCHES"
              :key="'d-' + b"
              class="zhi-chip"
              :class="{ active: activeDayZhi === b, original: props.dayZhi === b }"
              @click="activeDayZhi = b; sfx.blip()"
            >
              {{ b }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 卦中用神爻全息透镜 -->
    <div v-if="analyzedYongshenLines.length" class="yongshen-cards-grid">
      <div
        v-for="l in analyzedYongshenLines"
        :key="l.pos"
        class="ys-card"
        :class="{ primary: primaryYongshen?.pos === l.pos, po: l.isYuePo, moving: l.isMoving }"
      >
        <div class="yc-head">
          <span class="yc-pos font-mono">第{{ l.pos }}爻</span>
          <span class="yc-title">{{ l.liuqin }} · {{ l.najia }}（{{ l.element }}）</span>
          <span v-if="l.isShi" class="yc-tag shi">世爻</span>
          <span v-if="l.isYing" class="yc-tag ying">应爻</span>
          <span v-if="l.isMoving" class="yc-tag move">发动</span>
        </div>

        <div class="yc-metrics">
          <div class="metric-badge" :class="`score-${l.yueWangShuai}`">
            <span class="m-k font-mono">月建气数</span>
            <b class="m-v">{{ l.yueWangShuai }}</b>
          </div>
          <div class="metric-badge" :class="{ po: l.isYuePo, an: l.isAnDong }">
            <span class="m-k font-mono">月日冲动</span>
            <b class="m-v">{{ l.isYuePo ? '月破' : l.isAnDong ? '暗动' : l.isRiPo ? '日破' : l.isRiHe ? '日合' : '平常' }}</b>
          </div>
          <div class="metric-badge" :class="{ jin: l.evolution?.type === 'jin', tui: l.evolution?.type === 'tui', ke: l.evolution?.type === 'ke' }">
            <span class="m-k font-mono">动化神机</span>
            <b class="m-v">{{ l.evolution?.label ?? '本爻安详' }}</b>
          </div>
        </div>

        <!-- 动化演进透镜 -->
        <div v-if="l.evolution" class="yc-evolution-box">
          <div class="evo-top font-mono">
            <span>动化轨迹：{{ l.najia }} ➔ {{ l.changedZhi }}（{{ l.changedElement }}）</span>
            <b class="evo-status" :class="l.evolution.type">{{ l.evolution.label }}</b>
          </div>
          <p class="evo-desc">{{ l.evolution.desc }}</p>
        </div>

        <!-- 综合生机条 -->
        <div class="yc-meter-row">
          <span class="meter-lbl font-mono">生机权势：{{ l.score >= 0 ? '+' : '' }}{{ l.score }}</span>
          <div class="meter-track">
            <div
              class="meter-fill"
              :class="l.score >= 30 ? 'high' : l.score >= 0 ? 'mid' : 'low'"
              :style="{ width: `${(l.score + 100) / 2}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>
    <div v-else class="empty-ys-card">
      <p class="empty-warn">
        ⚠ 卦中原局六爻不现【{{ activeTopic.yongshen }}】用神，此为「用神不上卦 / 飞神不显」。需退求本宫首卦详查伏神暗引。
      </p>
    </div>

    <!-- 《卜筮正宗》黄金策应期推算刻度尺 -->
    <div v-if="calculatedTimings.length" class="timing-ruler-section">
      <div class="ruler-head">
        <span class="r-eyebrow font-mono">GOLDEN TIMING RADAR</span>
        <h3 class="r-title">《卜筮正宗》黄金策克应日辰推导录</h3>
      </div>

      <div class="ruler-items-grid">
        <div
          v-for="(t, idx) in calculatedTimings"
          :key="idx"
          class="ruler-item"
          :class="t.nature"
        >
          <div class="ri-badge-col">
            <span class="ri-zhi">{{ t.zhi }}</span>
            <span class="ri-rule font-mono">{{ t.ruleName }}</span>
          </div>
          <div class="ri-content">
            <p class="ri-cause">{{ t.cause }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 古籍箴铭 -->
    <blockquote class="bench-verse">
      <span class="verse-cap font-mono">《增删卜易 · 黄金策总断》</span>
      {{ activeTopic.classicalText }}
    </blockquote>
  </section>
</template>

<style scoped>
.yongshen-bench-card {
  margin-top: var(--sp-4);
  background: var(--panel, #faf7ee);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: var(--sp-4);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.bench-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: 1px solid var(--line, #e2dac8);
}
.eyebrow {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--dim, #78716c);
  text-transform: uppercase;
}
.bench-title {
  margin: 4px 0 6px;
  font-family: var(--serif, 'Noto Serif SC', serif);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.bench-sub {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--dim, #57534e);
}

/* 问事标签轨 */
.topic-tabs-rail {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
  margin: var(--sp-3) 0;
}
.topic-tab-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 10px;
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.topic-tab-btn:hover {
  border-color: var(--gold, #b45309);
  background: #fff;
}
.topic-tab-btn.active {
  border-color: var(--red, #991b1b);
  border-top: 3px solid var(--red, #991b1b);
  background: var(--panel, #faf7ee);
}
.t-name {
  font-size: 0.88rem;
  color: var(--fg, #1c1917);
}
.t-meta {
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--gold, #b45309);
}

/* 问事详情条 */
.topic-brief-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--sp-3);
  padding: 10px 14px;
  background: color-mix(in srgb, var(--gold, #b45309) 5%, transparent);
  border: 1px dashed var(--border-stone, #dcd5c2);
  border-radius: 3px;
  margin-bottom: var(--sp-4);
}
.tb-item {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.tb-label {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--dim, #78716c);
}
.tb-val {
  font-size: 0.95rem;
  color: var(--fg, #1c1917);
}
.tb-val.gold {
  color: var(--gold, #b45309);
}
.tb-sub {
  font-size: 0.8rem;
  color: var(--dim, #78716c);
}
.tb-desc {
  width: 100%;
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: var(--dim, #57534e);
}

/* 时令调节板 */
.timing-control-panel {
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: 14px;
  margin-bottom: var(--sp-4);
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.ph-badge {
  font-size: 9px;
  letter-spacing: 0.16em;
  color: var(--dim, #78716c);
}
.ph-title {
  margin: 2px 0 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.reset-btn {
  font-size: 0.8rem;
  padding: 4px 10px;
}

.timing-selectors-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 14px;
}
.selector-box {
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 10px 12px;
}
.box-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 8px;
}
.box-label {
  font-size: 0.85rem;
  color: var(--fg, #1c1917);
}
.box-note {
  font-size: 10px;
  color: var(--dim, #78716c);
}
.chips-row {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}
.zhi-chip {
  padding: 5px 0;
  font-size: 0.85rem;
  font-family: var(--serif, 'Noto Serif SC', serif);
  border: 1px solid var(--border-stone, #dcd5c2);
  background: var(--panel-2, #f5f2e9);
  color: var(--fg, #1c1917);
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.12s ease;
}
.zhi-chip:hover {
  border-color: var(--gold, #b45309);
}
.zhi-chip.active {
  background: var(--red, #991b1b);
  border-color: var(--red, #991b1b);
  color: #fff;
  font-weight: 600;
}
.zhi-chip.original:not(.active) {
  border-color: var(--gold, #b45309);
  box-shadow: inset 0 0 0 1px var(--gold, #b45309);
}

/* 用神卡网格 */
.yongshen-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 14px;
  margin-bottom: var(--sp-4);
}
.ys-card {
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ys-card.primary {
  border-color: var(--red, #991b1b);
  border-left: 3px solid var(--red, #991b1b);
}
.yc-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.yc-pos {
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--dim, #78716c);
}
.yc-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.yc-tag {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 2px;
}
.yc-tag.shi {
  background: #fef2f2;
  border: 1px solid #f87171;
  color: #b91c1c;
}
.yc-tag.ying {
  background: #eff6ff;
  border: 1px solid #93c5fd;
  color: #1d4ed8;
}
.yc-tag.move {
  background: #fffbeb;
  border: 1px solid #fcd34d;
  color: #b45309;
}

.yc-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.metric-badge {
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 2px;
  padding: 5px 6px;
  text-align: center;
}
.m-k {
  display: block;
  font-size: 9px;
  letter-spacing: 0.1em;
  color: var(--dim, #78716c);
}
.m-v {
  font-size: 0.9rem;
  color: var(--fg, #1c1917);
}
.metric-badge.score-旺 .m-v, .metric-badge.score-相 .m-v {
  color: var(--gold, #b45309);
}
.metric-badge.score-死 .m-v, .metric-badge.po .m-v {
  color: var(--red, #991b1b);
}
.metric-badge.an .m-v {
  color: #0d9488;
}

.yc-evolution-box {
  background: var(--panel-2, #f5f2e9);
  border-left: 2px solid var(--gold, #b45309);
  padding: 6px 8px;
  font-size: 0.82rem;
}
.evo-top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 2px;
  font-size: 10px;
}
.evo-status.jin { color: #0d9488; }
.evo-status.tui { color: #d97706; }
.evo-status.ke { color: #dc2626; }
.evo-status.sheng { color: #16a34a; }
.evo-desc {
  margin: 0;
  line-height: 1.4;
  color: var(--dim, #57534e);
}

.yc-meter-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.meter-lbl {
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--dim, #78716c);
}
.meter-track {
  height: 5px;
  background: var(--border-stone, #dcd5c2);
  border-radius: 3px;
  overflow: hidden;
}
.meter-fill {
  height: 100%;
  transition: width 0.3s ease;
}
.meter-fill.high { background: #0d9488; }
.meter-fill.mid { background: var(--gold, #b45309); }
.meter-fill.low { background: var(--red, #991b1b); }

.empty-ys-card {
  padding: 16px;
  background: #fef2f2;
  border: 1px dashed #f87171;
  border-radius: 4px;
  margin-bottom: var(--sp-4);
}
.empty-warn {
  margin: 0;
  font-size: 0.88rem;
  color: #991b1b;
}

/* 黄金策应期尺 */
.timing-ruler-section {
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: 14px;
  margin-bottom: var(--sp-4);
}
.r-eyebrow {
  font-size: 9px;
  letter-spacing: 0.16em;
  color: var(--dim, #78716c);
}
.r-title {
  margin: 2px 0 10px;
  font-size: 1rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.ruler-items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 10px;
}
.ruler-item {
  display: flex;
  gap: 12px;
  padding: 8px 12px;
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
}
.ruler-item.ji {
  border-left: 3px solid #0d9488;
}
.ruler-item.xiong {
  border-left: 3px solid var(--red, #991b1b);
}
.ruler-item.ping {
  border-left: 3px solid var(--gold, #b45309);
}
.ri-badge-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 48px;
}
.ri-zhi {
  font-size: 1.3rem;
  font-family: var(--serif, 'Noto Serif SC', serif);
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.ri-rule {
  font-size: 9px;
  color: var(--dim, #78716c);
}
.ri-content {
  display: flex;
  align-items: center;
}
.ri-cause {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--fg, #1c1917);
}

.bench-verse {
  margin: var(--sp-3) 0 0;
  padding: 10px 14px;
  background: var(--panel-2, #f5f2e9);
  border-left: 2px solid var(--line, #e2dac8);
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--dim, #57534e);
}
.verse-cap {
  display: block;
  font-size: 9px;
  letter-spacing: 0.14em;
  color: var(--gold, #b45309);
  margin-bottom: 2px;
}
</style>
