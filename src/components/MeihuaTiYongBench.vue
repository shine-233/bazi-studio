<template>
  <div class="meihua-tiyong-bench" aria-label="梅花心易体用生克沙盘推演仪">
    <!-- 顶栏介绍与易理源流 -->
    <div class="mtb-header">
      <div class="mh-title-group">
        <span class="mh-badge">先天象数 · 体用分明</span>
        <h3 class="mh-title">梅花心易体用交变沙盘</h3>
      </div>
      <p class="mh-sub">
        邵康节先生云：「体用分明，万事吉凶判若指掌。体卦为主，用卦为事，互为中途隐微，变为终局应验。」
        轻触三卦时空阶梯或八卦太极象数，立验五行生克流注与《体用总诀》应期机变。
      </p>
    </div>

    <!-- 主工作区：本卦、互卦、变卦三阶时空演进阵列 -->
    <div class="evolution-grid">
      <!-- 1. 本卦（事之发轫） -->
      <div
        class="hex-card ben-card"
        :class="{ active: activeStage === 'ben' }"
        @click="selectStage('ben')"
      >
        <div class="hc-badge">
          <span class="stage-tag ben">本卦 · 发轫</span>
          <span class="stage-state">现状机缘</span>
        </div>

        <div class="hc-trigs">
          <!-- 上卦 -->
          <div
            class="trig-item"
            :class="{ 'is-ti': chart.tiName === chart.upperName && chart.movingLine <= 3, 'is-yong': chart.yongName === chart.upperName && chart.movingLine > 3 }"
            @click.stop="inspectTrig(chart.upperName, chart.movingLine > 3 ? '用卦' : '体卦')"
          >
            <span class="trig-sym">{{ TRIG_SYMBOL[chart.upperName] }}</span>
            <div class="trig-text">
              <b class="tt-name">{{ chart.upperName }}为{{ TRIG_NATURE[chart.upperName] }}</b>
              <span class="tt-ele" :class="`ele-${TRIG_WUXING[chart.upperName]}`">{{ TRIG_WUXING[chart.upperName] }}</span>
            </div>
            <span class="role-pill" :class="chart.movingLine > 3 ? 'yong' : 'ti'">
              {{ chart.movingLine > 3 ? '【用 · 动】' : '【体 · 静】' }}
            </span>
          </div>

          <!-- 下卦 -->
          <div
            class="trig-item"
            :class="{ 'is-ti': chart.tiName === chart.lowerName && chart.movingLine > 3, 'is-yong': chart.yongName === chart.lowerName && chart.movingLine <= 3 }"
            @click.stop="inspectTrig(chart.lowerName, chart.movingLine <= 3 ? '用卦' : '体卦')"
          >
            <span class="trig-sym">{{ TRIG_SYMBOL[chart.lowerName] }}</span>
            <div class="trig-text">
              <b class="tt-name">{{ chart.lowerName }}为{{ TRIG_NATURE[chart.lowerName] }}</b>
              <span class="tt-ele" :class="`ele-${TRIG_WUXING[chart.lowerName]}`">{{ TRIG_WUXING[chart.lowerName] }}</span>
            </div>
            <span class="role-pill" :class="chart.movingLine <= 3 ? 'yong' : 'ti'">
              {{ chart.movingLine <= 3 ? '【用 · 动】' : '【体 · 静】' }}
            </span>
          </div>
        </div>

        <div class="hc-foot">
          <span>动爻：第{{ chart.movingLine }}爻</span>
          <span class="ti-yong-desc">
            体{{ TRIG_WUXING[chart.tiName] }} · 用{{ TRIG_WUXING[chart.yongName] }}
          </span>
        </div>
      </div>

      <!-- 转换箭头 1 -->
      <div class="evo-arrow">
        <span class="arrow-glyph">➔</span>
        <span class="arrow-label">事机潜萌</span>
      </div>

      <!-- 2. 互卦（事之中途） -->
      <div
        class="hex-card hu-card"
        :class="{ active: activeStage === 'hu' }"
        @click="selectStage('hu')"
      >
        <div class="hc-badge">
          <span class="stage-tag hu">互卦 · 潜流</span>
          <span class="stage-state">中途隐曲</span>
        </div>

        <div class="hc-trigs">
          <!-- 上互 (3,4,5爻) -->
          <div class="trig-item" @click.stop="inspectTrig(chart.huUpper, '上互卦')">
            <span class="trig-sym">{{ TRIG_SYMBOL[chart.huUpper] }}</span>
            <div class="trig-text">
              <b class="tt-name">{{ chart.huUpper }}为{{ TRIG_NATURE[chart.huUpper] }}</b>
              <span class="tt-ele" :class="`ele-${TRIG_WUXING[chart.huUpper]}`">{{ TRIG_WUXING[chart.huUpper] }}</span>
            </div>
            <span class="role-pill hu">上互 (345)</span>
          </div>

          <!-- 下互 (2,3,4爻) -->
          <div class="trig-item" @click.stop="inspectTrig(chart.huLower, '下互卦')">
            <span class="trig-sym">{{ TRIG_SYMBOL[chart.huLower] }}</span>
            <div class="trig-text">
              <b class="tt-name">{{ chart.huLower }}为{{ TRIG_NATURE[chart.huLower] }}</b>
              <span class="tt-ele" :class="`ele-${TRIG_WUXING[chart.huLower]}`">{{ TRIG_WUXING[chart.huLower] }}</span>
            </div>
            <span class="role-pill hu">下互 (234)</span>
          </div>
        </div>

        <div class="hc-foot">
          <span>伏脉机变</span>
          <span>隐相生克</span>
        </div>
      </div>

      <!-- 转换箭头 2 -->
      <div class="evo-arrow">
        <span class="arrow-glyph">➔</span>
        <span class="arrow-label">气数归结</span>
      </div>

      <!-- 3. 变卦（事之归宿） -->
      <div
        class="hex-card bian-card"
        :class="{ active: activeStage === 'bian' }"
        @click="selectStage('bian')"
      >
        <div class="hc-badge">
          <span class="stage-tag bian">变卦 · 终局</span>
          <span class="stage-state">果决归宿</span>
        </div>

        <div class="hc-trigs">
          <!-- 变上卦 -->
          <div class="trig-item" @click.stop="inspectTrig(chart.changedUpper || chart.upperName, '变上卦')">
            <span class="trig-sym">{{ TRIG_SYMBOL[chart.changedUpper || chart.upperName] }}</span>
            <div class="trig-text">
              <b class="tt-name">{{ chart.changedUpper || chart.upperName }}为{{ TRIG_NATURE[chart.changedUpper || chart.upperName] }}</b>
              <span class="tt-ele" :class="`ele-${TRIG_WUXING[chart.changedUpper || chart.upperName]}`">{{ TRIG_WUXING[chart.changedUpper || chart.upperName] }}</span>
            </div>
            <span class="role-pill bian">变后气数</span>
          </div>

          <!-- 变下卦 -->
          <div class="trig-item" @click.stop="inspectTrig(chart.changedLower || chart.lowerName, '变下卦')">
            <span class="trig-sym">{{ TRIG_SYMBOL[chart.changedLower || chart.lowerName] }}</span>
            <div class="trig-text">
              <b class="tt-name">{{ chart.changedLower || chart.lowerName }}为{{ TRIG_NATURE[chart.changedLower || chart.lowerName] }}</b>
              <span class="tt-ele" :class="`ele-${TRIG_WUXING[chart.changedLower || chart.lowerName]}`">{{ TRIG_WUXING[chart.changedLower || chart.lowerName] }}</span>
            </div>
            <span class="role-pill bian">变后根基</span>
          </div>
        </div>

        <div class="hc-foot">
          <span>动爻翻转</span>
          <span>乾坤定局</span>
        </div>
      </div>
    </div>

    <!-- 中部：体用生克天平与能量矢量分析 -->
    <div class="tiyong-analysis-block">
      <div class="tab-left-scale">
        <div class="scale-title-bar">
          <span class="stb-flag">五行生克引力流向</span>
          <h4 class="stb-title">体用气运平衡天平</h4>
        </div>

        <!-- 矢量流动指示 -->
        <div class="vector-display-card">
          <div class="vd-side ti-side">
            <span class="vds-role">体卦（我身）</span>
            <span class="vds-name">{{ chart.tiName }}（{{ TRIG_WUXING[chart.tiName] }}）</span>
          </div>

          <div class="vd-flow-arrow" :class="tiYongRelation.status">
            <span class="flow-glyph">{{ tiYongRelation.arrow }}</span>
            <span class="flow-tag">{{ tiYongRelation.name }}</span>
          </div>

          <div class="vd-side yong-side">
            <span class="vds-role">用卦（所问）</span>
            <span class="vds-name">{{ chart.yongName }}（{{ TRIG_WUXING[chart.yongName] }}）</span>
          </div>
        </div>

        <p class="tiyong-verdict-p">
          <strong>【生克裁断】：</strong>{{ tiYongRelation.verdict }}
        </p>

        <!-- 互变多维助克检定 -->
        <div class="hu-bian-audit">
          <div class="hba-item">
            <span class="hba-label">互卦中途验断：</span>
            <span class="hba-desc">{{ huAuditText }}</span>
          </div>
          <div class="hba-item">
            <span class="hba-label">变卦结局验断：</span>
            <span class="hba-desc">{{ bianAuditText }}</span>
          </div>
        </div>
      </div>

      <!-- 右侧：《体用总诀》应期推演罗盘 -->
      <div class="tab-right-timing">
        <div class="timing-head">
          <span class="th-seal">应期</span>
          <h4 class="th-title">邵雍《体用总诀》应期秘断</h4>
        </div>

        <div class="timing-badge-box">
          <div class="tbb-item">
            <span class="tbb-k">体卦先天数</span>
            <b class="tbb-v">{{ XIAN_TIAN_NUM[chart.tiName] }}数</b>
          </div>
          <div class="tbb-item">
            <span class="tbb-k">用卦先天数</span>
            <b class="tbb-v">{{ XIAN_TIAN_NUM[chart.yongName] }}数</b>
          </div>
          <div class="tbb-item">
            <span class="tbb-k">合聚应期之数</span>
            <b class="tbb-v gold">{{ timingNumber }}之期</b>
          </div>
        </div>

        <p class="timing-detail">
          <strong>【应验时日】：</strong>{{ timingAnalysis.days }}
        </p>
        <p class="timing-direction">
          <strong>【时空方位】：</strong>{{ timingAnalysis.direction }}
        </p>
        <p class="timing-classic">
          <strong>《体用总诀》原训：</strong>
          「{{ tiYongRelation.classicQuote }}」
        </p>
      </div>
    </div>

    <!-- 底部：选定卦象的八卦万物类象穿透 (点击任一卦位呼出) -->
    <div v-if="selectedTrig" class="trig-inspect-panel">
      <div class="tip-head">
        <div class="tip-title">
          <span class="tip-sym">{{ TRIG_SYMBOL[selectedTrig] }}</span>
          <b>{{ selectedTrig }}卦全息万物类象 · {{ selectedTrigRole }}</b>
          <span class="tip-ele" :class="`ele-${TRIG_WUXING[selectedTrig]}`">{{ TRIG_WUXING[selectedTrig] }}行</span>
        </div>
        <button class="tip-close" @click="selectedTrig = null">✕ 关闭</button>
      </div>

      <div class="tip-grid">
        <div class="tip-col">
          <p><strong>天时：</strong>{{ TRIG_SPECTRUM[selectedTrig]?.weather }}</p>
          <p><strong>地理：</strong>{{ TRIG_SPECTRUM[selectedTrig]?.geo }}</p>
          <p><strong>人物：</strong>{{ TRIG_SPECTRUM[selectedTrig]?.people }}</p>
        </div>
        <div class="tip-col">
          <p><strong>人事：</strong>{{ TRIG_SPECTRUM[selectedTrig]?.affair }}</p>
          <p><strong>身体：</strong>{{ TRIG_SPECTRUM[selectedTrig]?.body }}</p>
          <p><strong>方色：</strong>{{ TRIG_SPECTRUM[selectedTrig]?.colorAndDir }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import type { MeihuaChart } from '../lib/meihua'
import { TRIG_SYMBOL, TRIG_WUXING } from '../lib/meihua'

const props = defineProps<{
  chart: MeihuaChart
}>()

const activeStage = ref<'ben' | 'hu' | 'bian'>('ben')
const selectedTrig = ref<string | null>(null)
const selectedTrigRole = ref<string>('')

function selectStage(stage: 'ben' | 'hu' | 'bian'): void {
  activeStage.value = stage
  sfx.stoneClack(0.06)
}

function inspectTrig(name: string, role: string): void {
  selectedTrig.value = name
  selectedTrigRole.value = role
  sfx.stoneClack(0.08)
}

const TRIG_NATURE: Record<string, string> = {
  乾: '天', 兑: '泽', 离: '火', 震: '雷', 巽: '风', 坎: '水', 艮: '山', 坤: '地',
}

const XIAN_TIAN_NUM: Record<string, number> = {
  乾: 1, 兑: 2, 离: 3, 震: 4, 巽: 5, 坎: 6, 艮: 7, 坤: 8,
}

// 八卦万物类象辞海
const TRIG_SPECTRUM: Record<string, { weather: string; geo: string; people: string; affair: string; body: string; colorAndDir: string }> = {
  乾: {
    weather: '晴天、朗照、清风、寒冷、盛肃',
    geo: '西北之方、京畿、名都、大厦、高亢之地',
    people: '父、官长、贵人、名流、长辈、刚健之人',
    affair: '仕进、开创新业、威严发号、求尊显',
    body: '头、脑、骨髓、大肠、右肩、肺',
    colorAndDir: '西北方 · 赤色、纯白、玄金之色',
  },
  坤: {
    weather: '阴云、雾气、润物、晦冥、甘露',
    geo: '西南之方、田野、原野、村落、广厦平地',
    people: '母、老妇、忠厚之人、同僚、长者',
    affair: '承载守静、休养生息、包容暗蓄、农工',
    body: '腹、胃、脾、肉、右肩以下',
    colorAndDir: '西南方 · 纯黄、墨黑、暗黄',
  },
  震: {
    weather: '雷霆、闪电、风雷交作、初升阳光',
    geo: '东方、闹市、大涂、森林、木植之所',
    people: '长男、大将、勇士、商旅、起发之人',
    affair: '动发奋起、奔波号令、惊恐振作、争锋',
    body: '足、肝、发、声音、筋脉',
    colorAndDir: '东方 · 苍青、碧绿',
  },
  巽: {
    weather: '风伯、柔风、细雨扬尘、晴和顺美',
    geo: '东南方、舟车之所、园林、竹林草木',
    people: '长女、文人、秀士、工匠、远客',
    affair: '随风潜入、商买货物、文墨契书、柔进',
    body: '股、气管、胆、经络、呼吸',
    colorAndDir: '东南方 · 翠绿、嫩蓝',
  },
  坎: {
    weather: '雨雪、霜露、积水、严寒凝结',
    geo: '北方、江河湖海、泉井、卑湿洼地',
    people: '中男、舟人、术士、盗贼、深思之人',
    affair: '艰难涉险、沉潜蓄力、谋略沉机、隐伏',
    body: '耳、肾、膀胱、血液、泌尿',
    colorAndDir: '正北方 · 玄黑、深蓝',
  },
  离: {
    weather: '烈日、晴空、虹霓、电光、炎暑',
    geo: '南方、明堂、通衢、大殿、向阳之丘',
    people: '中女、文秀才子、兵戈之士、通达之人',
    affair: '文章显贵、文明礼乐、火烛文书、鉴赏',
    body: '目、心、小肠、神明、重瞳',
    colorAndDir: '正南方 · 纯红、绛紫',
  },
  艮: {
    weather: '山岚、云雾、凝止、晴雪连山',
    geo: '东北方、山陵、岩穴、高台、丘墟宗庙',
    people: '少男、隐士、僧道、守门之人、童仆',
    affair: '止而有常、安忍不动、闭关修持、防阻',
    body: '手指、骨骼、鼻、背、脾胃',
    colorAndDir: '东北方 · 棕黄、土褐',
  },
  兑: {
    weather: '雨泽、星月、露水、秋霜朗肃',
    geo: '西方、泽沼、池溏、废井、乐地妓馆',
    people: '少女、乐人、口才之客、辩士、女伴',
    affair: '喜悦宴饮、口舌辞藻、买卖和合、谗毁',
    body: '口、齿、舌、咽喉、肺经',
    colorAndDir: '正西方 · 素白、淡黄、金浅',
  },
}

// 体用生克推演
const WUXING_GEN: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const WUXING_REST: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

interface TiYongRelation {
  status: 'sheng-in' | 'sheng-out' | 'ke-out' | 'ke-in' | 'bi-he'
  name: string
  arrow: string
  verdict: string
  classicQuote: string
}

const tiYongRelation = computed<TiYongRelation>(() => {
  const tiEle = TRIG_WUXING[props.chart.tiName]
  const yongEle = TRIG_WUXING[props.chart.yongName]
  if (!tiEle || !yongEle) {
    return {
      status: 'bi-he',
      name: '体用相比',
      arrow: '══',
      verdict: '五行调顺，中和得位。',
      classicQuote: '体用比和，诸事称意。',
    }
  }

  if (tiEle === yongEle) {
    return {
      status: 'bi-he',
      name: '体用比和 · 大吉',
      arrow: '══',
      verdict: `体卦属【${tiEle}】，用卦亦属【${yongEle}】。同气相求，进退自如，得朋侪相助，求名求财百事亨通。`,
      classicQuote: '体用比和，谋为吉庆。同气同类，百事遂心。',
    }
  }

  if (WUXING_GEN[yongEle] === tiEle) {
    return {
      status: 'sheng-in',
      name: '用生体 · 顺遂大吉',
      arrow: '◄───',
      verdict: `用卦【${yongEle}】生生注入体卦【${tiEle}】。天时来佑，外力主动来助，不谋而就，得资粮馈赠，谋事大顺！`,
      classicQuote: '用生体兮，顺风扬帆，进益莫大，坐享其成。',
    }
  }

  if (WUXING_REST[tiEle] === yongEle) {
    return {
      status: 'ke-out',
      name: '体克用 · 勉力小成',
      arrow: '───►',
      verdict: `体卦【${tiEle}】克制用卦【${yongEle}】。虽有辛劳抗衡，但我能制之掌握其枢纽，勉力克制终见胜算。`,
      classicQuote: '体克用兮，事得其控，小有劳碌，终获掌握。',
    }
  }

  if (WUXING_GEN[tiEle] === yongEle) {
    return {
      status: 'sheng-out',
      name: '体生用 · 劳心耗泄',
      arrow: '───►',
      verdict: `体卦【${tiEle}】生助用卦【${yongEle}】。身心劳碌，为他人作嫁衣裳，资财心神暗生耗损，宜节制慎守。`,
      classicQuote: '体生用兮，耗费资粮，虚多实少，劳而寡效。',
    }
  }

  if (WUXING_REST[yongEle] === tiEle) {
    return {
      status: 'ke-in',
      name: '用克体 · 凶险受制',
      arrow: '◄───',
      verdict: `用卦【${yongEle}】克制体卦【${tiEle}】。外力逼压，小人掣肘，犯其锋芒必罹祸厄，当避锋藏拙深居固守！`,
      classicQuote: '用克体兮，谋事多倾，阻碍蜂起，大忌强行。',
    }
  }

  return {
    status: 'bi-he',
    name: '气机平衡',
    arrow: '══',
    verdict: '气平顺畅。',
    classicQuote: '审时度势，动静有常。',
  }
})

// 互卦与变卦辅助诊断
const huAuditText = computed(() => {
  const tiEle = TRIG_WUXING[props.chart.tiName]
  const hu1Ele = TRIG_WUXING[props.chart.huUpper]
  const hu2Ele = TRIG_WUXING[props.chart.huLower]
  let text = `上互为【${hu1Ele}】，下互为【${hu2Ele}】。`
  if (hu1Ele === tiEle || hu2Ele === tiEle) {
    text += '互卦见同类比和之气，中途虽有微阻，终有近朋解难。'
  } else if (WUXING_GEN[hu1Ele] === tiEle || WUXING_GEN[hu2Ele] === tiEle) {
    text += '互卦生我体卦，行至半途多见意外喜报与助力！'
  } else if (WUXING_REST[hu1Ele] === tiEle || WUXING_REST[hu2Ele] === tiEle) {
    text += '互卦暗藏克体煞气，谨防中道杀出阻滞，万勿中途懈怠！'
  } else {
    text += '中途平稳演进，伏脉按常理展开。'
  }
  return text
})

const bianAuditText = computed(() => {
  const tiEle = TRIG_WUXING[props.chart.tiName]
  const bUpper = props.chart.changedUpper || props.chart.upperName
  const bLower = props.chart.changedLower || props.chart.lowerName
  const isUpperChanged = props.chart.movingLine > 3
  const changedTrig = isUpperChanged ? bUpper : bLower
  const changedEle = TRIG_WUXING[changedTrig]

  if (changedEle === tiEle) {
    return `最终变出【${changedTrig}】（${changedEle}），归于比和之象，万事吉庆落定！`
  }
  if (WUXING_GEN[changedEle] === tiEle) {
    return `最终变出【${changedTrig}】（${changedEle}），化为生我吉曜，终局大有斩获！`
  }
  if (WUXING_REST[tiEle] === changedEle) {
    return `最终变出【${changedTrig}】（${changedEle}），我得克之，险后回甘，终获全胜。`
  }
  if (WUXING_REST[changedEle] === tiEle) {
    return `最终变出【${changedTrig}】（${changedEle}），克制体卦，须防晚节不慎，落袋为安切勿贪功。`
  }
  return `变卦终归平淡安定，顺应自然化育。`
})

// 应期推算
const timingNumber = computed(() => {
  const n1 = XIAN_TIAN_NUM[props.chart.tiName] || 1
  const n2 = XIAN_TIAN_NUM[props.chart.yongName] || 1
  return n1 + n2
})

const timingAnalysis = computed(() => {
  const n = timingNumber.value
  const tiEle = TRIG_WUXING[props.chart.tiName] || '木'
  const yongEle = TRIG_WUXING[props.chart.yongName] || '土'

  let speedText = '常速'
  if (tiYongRelation.value.status === 'sheng-in' || tiYongRelation.value.status === 'bi-he') {
    speedText = '吉神旺相，应期疾速'
  } else if (tiYongRelation.value.status === 'ke-in') {
    speedText = '受克休囚，应验迟滞'
  }

  const days = `${speedText}（体${tiEle}用${yongEle}）：速则 ${n} 时辰或 ${n} 日内见端倪，缓则 ${n} 月内大局底定。`
  const direction = `体卦所落【${props.chart.tiName}】方（${TRIG_SPECTRUM[props.chart.tiName]?.colorAndDir.split(' · ')[0]}）与用卦【${props.chart.yongName}】方交会之地。`

  return { days, direction }
})
</script>

<style scoped>
.meihua-tiyong-bench {
  margin: 1.6rem 0;
  padding: 1.4rem;
  background: var(--panel, #faf7ee);
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 3px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  font-family: var(--font-serif, "Songti SC", "Noto Serif SC", serif);
  color: var(--text, #1c1c1c);
}

.mtb-header {
  border-bottom: 1px solid var(--line, #e2d9c8);
  padding-bottom: 0.8rem;
  margin-bottom: 1.2rem;
}

.mh-title-group {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.4rem;
}

.mh-badge {
  font-size: 0.72rem;
  padding: 0.15rem 0.5rem;
  background: var(--vermilion, #8b2615);
  color: #fff;
  border-radius: 2px;
  letter-spacing: 0.05em;
}

.mh-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text, #1c1c1c);
}

.mh-sub {
  margin: 0;
  font-size: 0.85rem;
  color: var(--sub, #5c5549);
  line-height: 1.5;
}

/* 三卦时空演化阵列 */
.evolution-grid {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  align-items: center;
  gap: 0.8rem;
  margin-bottom: 1.4rem;
}

@media (max-width: 800px) {
  .evolution-grid {
    grid-template-columns: 1fr;
  }
  .evo-arrow {
    transform: rotate(90deg);
    padding: 0.4rem 0;
  }
}

.hex-card {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.hex-card:hover {
  border-color: var(--gold, #b45309);
  transform: translateY(-2px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.hex-card.active {
  border: 1.5px solid var(--vermilion, #8b2615);
  background: #fffdfb;
}

.hc-badge {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
  font-size: 0.75rem;
}

.stage-tag {
  padding: 0.1rem 0.4rem;
  border-radius: 2px;
  font-weight: 600;
}
.stage-tag.ben { background: #fee2e2; color: #991b1b; }
.stage-tag.hu { background: #fef3c7; color: #92400e; }
.stage-tag.bian { background: #e0e7ff; color: #3730a3; }

.stage-state {
  color: var(--sub, #6b6356);
}

.hc-trigs {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.trig-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.35rem 0.5rem;
  border: 1px dashed var(--line, #e5dccf);
  border-radius: 2px;
  transition: all 0.15s ease;
}

.trig-item:hover {
  background: var(--panel-2, #f5efe3);
  border-style: solid;
}

.trig-item.is-ti {
  border-left: 3px solid #047857;
  background: #f4fdf8;
}

.trig-item.is-yong {
  border-left: 3px solid #b91c1c;
  background: #fdf6f6;
}

.trig-sym {
  font-size: 1.35rem;
  line-height: 1;
  color: var(--text, #1c1c1c);
}

.trig-text {
  display: flex;
  align-items: baseline;
  gap: 0.3rem;
}

.tt-name {
  font-size: 0.88rem;
}

.tt-ele {
  font-size: 0.72rem;
  padding: 0 0.25rem;
  border-radius: 2px;
}

.role-pill {
  font-size: 0.68rem;
  padding: 0.05rem 0.3rem;
  border-radius: 2px;
}
.role-pill.ti { background: #d1fae5; color: #065f46; font-weight: bold; }
.role-pill.yong { background: #fee2e2; color: #991b1b; font-weight: bold; }
.role-pill.hu { background: #f3f4f6; color: #4b5563; }
.role-pill.bian { background: #e0e7ff; color: #3730a3; }

.hc-foot {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-top: 0.6rem;
  font-size: 0.72rem;
  color: var(--sub, #786f62);
  border-top: 1px dotted var(--line, #e2d9c8);
  padding-top: 0.4rem;
}

.evo-arrow {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: var(--gold, #b45309);
  font-size: 0.72rem;
}

.arrow-glyph {
  font-size: 1.2rem;
  line-height: 1;
}

/* 体用生克天平与分析区 */
.tiyong-analysis-block {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 1.2rem;
  margin-bottom: 1rem;
}

@media (max-width: 800px) {
  .tiyong-analysis-block {
    grid-template-columns: 1fr;
  }
}

.tab-left-scale, .tab-right-timing {
  border: 1px solid var(--line, #e2d9c8);
  background: #ffffff;
  padding: 1rem;
  border-radius: 2px;
}

.scale-title-bar, .timing-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.8rem;
}

.stb-flag, .th-seal {
  font-size: 0.72rem;
  padding: 0.1rem 0.4rem;
  background: var(--panel-2, #f5efe4);
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  font-weight: bold;
}

.stb-title, .th-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
}

.vector-display-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 0.8rem;
  background: var(--panel-2, #faf6ee);
  border: 1px solid var(--line, #e5dccf);
  border-radius: 2px;
  margin-bottom: 0.8rem;
}

.vd-side {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.vds-role {
  font-size: 0.72rem;
  color: var(--sub, #6b6356);
}

.vds-name {
  font-size: 0.95rem;
  font-weight: bold;
}

.vd-flow-arrow {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.flow-glyph {
  font-size: 1.25rem;
  line-height: 1;
  font-weight: bold;
}

.flow-tag {
  font-size: 0.75rem;
  font-weight: 600;
  margin-top: 2px;
}

.vd-flow-arrow.sheng-in { color: #047857; }
.vd-flow-arrow.bi-he { color: #b45309; }
.vd-flow-arrow.ke-out { color: #1e3a8a; }
.vd-flow-arrow.sheng-out { color: #4338ca; }
.vd-flow-arrow.ke-in { color: #b91c1c; }

.tiyong-verdict-p {
  margin: 0 0 0.8rem 0;
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--text, #2c2825);
}

.hu-bian-audit {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  font-size: 0.8rem;
  border-top: 1px dotted var(--line, #e2d9c8);
  padding-top: 0.6rem;
}

.hba-label {
  font-weight: bold;
  color: var(--gold, #92400e);
}

.hba-desc {
  color: var(--text, #3a342e);
}

/* 右侧应期卡 */
.timing-badge-box {
  display: flex;
  gap: 0.6rem;
  margin-bottom: 0.8rem;
}

.tbb-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: var(--panel-2, #faf6ee);
  border: 1px solid var(--line, #e5dccf);
  padding: 0.4rem;
  border-radius: 2px;
}

.tbb-k {
  font-size: 0.7rem;
  color: var(--sub, #6b6356);
}

.tbb-v {
  font-size: 0.95rem;
  font-weight: bold;
  margin-top: 2px;
}

.tbb-v.gold {
  color: var(--vermilion, #8b2615);
}

.timing-detail, .timing-direction, .timing-classic {
  margin: 0 0 0.5rem 0;
  font-size: 0.82rem;
  line-height: 1.55;
  color: var(--text, #2c2825);
}

.timing-classic {
  font-style: italic;
  color: var(--sub, #5c5549);
  border-top: 1px dotted var(--line, #e2d9c8);
  padding-top: 0.5rem;
  margin-bottom: 0;
}

/* 卦象万物类象穿透面板 */
.trig-inspect-panel {
  border: 1.5px solid var(--gold, #b45309);
  background: var(--panel, #fdfbf7);
  padding: 0.9rem;
  border-radius: 2px;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

.tip-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--line, #e2d9c8);
  padding-bottom: 0.5rem;
  margin-bottom: 0.6rem;
}

.tip-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.95rem;
}

.tip-sym {
  font-size: 1.25rem;
  color: var(--gold, #92400e);
}

.tip-ele {
  font-size: 0.72rem;
  padding: 0.05rem 0.3rem;
  border-radius: 2px;
}

.tip-close {
  background: none;
  border: 1px solid var(--line, #e2d9c8);
  padding: 0.15rem 0.4rem;
  font-size: 0.72rem;
  cursor: pointer;
  border-radius: 2px;
}

.tip-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.8rem;
  font-size: 0.8rem;
  line-height: 1.6;
}

@media (max-width: 600px) {
  .tip-grid {
    grid-template-columns: 1fr;
  }
}
</style>
