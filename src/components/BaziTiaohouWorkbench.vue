<template>
  <div class="bazi-tiaohou-workbench" aria-label="《穷通宝鉴》调候与寒暑燥湿气象模拟台">
    <!-- 顶栏标题与金石辞章 -->
    <div class="tw-header">
      <div class="twh-title-group">
        <span class="twh-badge font-mono">穷通宝鉴 · 气候调候</span>
        <h3 class="twh-title">四柱调候与天道寒暑燥湿模拟台</h3>
      </div>
      <p class="twh-sub">
        《穷通宝鉴》云：「凡命先看月令提纲，次看调候为急。万物生于春，长于夏，敛于秋，藏于冬。
        冬水无火则结冰凝滞，夏木无水则焦干枯槁。格之贵者，必得天道阴阳寒暖燥湿之平正。」
        在此可检视命局原生寒暖气象，并可调节岁运五行药神，推演原局逢温逢润之造化生机。
      </p>
    </div>

    <!-- 气象仪表双表盘 (寒暖温度计 & 燥湿湿度计) -->
    <div class="tw-meters-grid">
      <!-- 寒暖温度表 -->
      <div class="tw-meter-card" :class="'tone-' + thermalStatus.tone">
        <div class="tw-mc-head">
          <span class="tw-mc-label font-mono">天道寒暖 · 气温</span>
          <b class="tw-mc-val">{{ thermalDegree.toFixed(1) }} °C</b>
          <span class="tw-mc-tag">{{ thermalStatus.label }}</span>
        </div>
        <div class="tw-gauge-bar">
          <div class="tw-gauge-track">
            <div
              class="tw-gauge-pointer"
              :style="{ left: thermalPercent + '%' }"
            >
              <div class="pointer-pin"></div>
              <span class="pointer-tip font-mono">{{ thermalStatus.degreeName }}</span>
            </div>
          </div>
          <div class="tw-gauge-scale font-mono">
            <span>极寒(-20°)</span>
            <span>寒凉(0°)</span>
            <span>阳和(20°)</span>
            <span>温热(32°)</span>
            <span>炎亢(45°)</span>
          </div>
        </div>
        <p class="tw-mc-desc">{{ thermalStatus.desc }}</p>
      </div>

      <!-- 燥湿湿度表 -->
      <div class="tw-meter-card" :class="'tone-' + moistureStatus.tone">
        <div class="tw-mc-head">
          <span class="tw-mc-label font-mono">地脉燥湿 · 润度</span>
          <b class="tw-mc-val">{{ moisturePercent.toFixed(0) }} %</b>
          <span class="tw-mc-tag">{{ moistureStatus.label }}</span>
        </div>
        <div class="tw-gauge-bar">
          <div class="tw-gauge-track track-moist">
            <div
              class="tw-gauge-pointer pointer-moist"
              :style="{ left: moisturePercent + '%' }"
            >
              <div class="pointer-pin pin-moist"></div>
              <span class="pointer-tip font-mono">{{ moistureStatus.humidityName }}</span>
            </div>
          </div>
          <div class="tw-gauge-scale font-mono">
            <span>焦燥(10%)</span>
            <span>偏干(30%)</span>
            <span>滋润(55%)</span>
            <span>偏湿(75%)</span>
            <span>汪洋(95%)</span>
          </div>
        </div>
        <p class="tw-mc-desc">{{ moistureStatus.desc }}</p>
      </div>
    </div>

    <!-- 《穷通宝鉴》日主月令真诀考据板 -->
    <div class="tw-canon-panel">
      <div class="tcp-head">
        <div class="tcp-badge font-mono">提纲本义 · {{ dayMaster }}木生于{{ monthZhi }}月</div>
        <h4 class="tcp-title">
          日元【{{ dayMaster }}】生于提纲【{{ monthZhi }}】月 · 调候枢要考评
        </h4>
      </div>
      <blockquote class="tcp-quote">
        {{ tiaohouRule.canon }}
      </blockquote>
      <div class="tcp-details">
        <div class="tcp-detail-row">
          <span class="tcp-dl-label font-mono">急需之调候药神：</span>
          <div class="tcp-gods">
            <span
              v-for="god in tiaohouRule.primaryGods"
              :key="god"
              class="tcp-god-tag primary"
            >
              <i class="font-serif">★ 第一要神：</i>{{ god }}
              <span class="god-presence" :class="{ found: isGodPresent(god) }">
                {{ isGodPresent(god) ? '原局已透' : '原局隐匿' }}
              </span>
            </span>
            <span
              v-for="god in tiaohouRule.secondaryGods"
              :key="god"
              class="tcp-god-tag secondary"
            >
              <i class="font-serif">佐配辅神：</i>{{ god }}
              <span class="god-presence" :class="{ found: isGodPresent(god) }">
                {{ isGodPresent(god) ? '原局已透' : '原局隐匿' }}
              </span>
            </span>
          </div>
        </div>
        <p class="tcp-verdict">{{ tiaohouRule.verdict }}</p>
      </div>
    </div>

    <!-- 岁运五行药神介入推演沙盘 -->
    <div class="tw-sandbox">
      <div class="tws-head">
        <div class="tws-title-group">
          <span class="tws-badge font-mono">药神调适 · 岁运推演</span>
          <h4 class="tws-title">岁运调候五行介入沙盘</h4>
        </div>
        <p class="tws-sub">
          若原局偏寒偏亢、或偏燥偏湿，可拖拽滑动下方五行调候药神推杆，模拟大运流年天道引化。
          观察生机平衡分与发贵指数如何随调候药神之注入而阳和春融。
        </p>
      </div>

      <!-- 药神滑块群 -->
      <div class="tws-sliders">
        <!-- 丙丁阳光温候 -->
        <div class="tws-slider-row">
          <span class="tws-s-label">
            <i class="el-dot el-fire"></i>
            丙丁火气（解冻温局）：
          </span>
          <input
            type="range"
            min="-50"
            max="50"
            v-model.number="adjustFire"
            class="tws-range range-fire"
            @input="onAdjust"
          />
          <span class="tws-s-val font-mono">{{ adjustFire > 0 ? '+' : '' }}{{ adjustFire }}%</span>
        </div>

        <!-- 壬癸雨露滋润 -->
        <div class="tws-slider-row">
          <span class="tws-s-label">
            <i class="el-dot el-water"></i>
            壬癸水气（解炎润泽）：
          </span>
          <input
            type="range"
            min="-50"
            max="50"
            v-model.number="adjustWater"
            class="tws-range range-water"
            @input="onAdjust"
          />
          <span class="tws-s-val font-mono">{{ adjustWater > 0 ? '+' : '' }}{{ adjustWater }}%</span>
        </div>
      </div>

      <!-- 调候介入后效果对比面板 -->
      <div class="tws-result-box">
        <div class="tws-res-col">
          <span class="tws-rc-title font-mono">调候后综合生机指数</span>
          <div class="tws-score-row">
            <b class="tws-score font-mono">{{ adjustedVitality.toFixed(1) }}</b>
            <span class="tws-score-unit">/ 100 分</span>
            <span
              class="tws-diff-tag font-mono"
              :class="{ up: adjustedVitality >= baseVitality, down: adjustedVitality < baseVitality }"
            >
              {{ adjustedVitality >= baseVitality ? '+' : '' }}{{ (adjustedVitality - baseVitality).toFixed(1) }}
            </span>
          </div>
        </div>

        <div class="tws-res-col">
          <span class="tws-rc-title font-mono">气候造化评定</span>
          <p class="tws-adjusted-text">{{ adjustedText }}</p>
        </div>

        <button class="tws-reset-btn" @click="resetAdjust">
          重置推杆
        </button>
      </div>
    </div>

    <!-- 底部古籍金石微言 -->
    <div class="tw-footer-quote">
      <blockquote>
        《滴天髓·寒暖章》：「天道有寒暖，发育万物，人道行之，不可过也。过寒者待暖而发，过暖者得寒而成。
        寒暖不节，则万物不遂，虽有大志，多蹭蹬淹留；若得中和，则神完气足，富贵自天成。」
      </blockquote>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import { ELE_S, ELE_B, type Element } from '../lib/constants'

const props = defineProps<{
  pillars: string[] // [年, 月, 日, 时] e.g. ['壬午', '庚戌', '甲子', '丙寅']
}>()

const dayMaster = computed(() => props.pillars[2]?.[0] || '甲')
const monthZhi = computed(() => props.pillars[1]?.[1] || '寅')

// 药神模拟调节量 (-50 ~ 50)
const adjustFire = ref(0)
const adjustWater = ref(0)

function onAdjust() {
  sfx.tick()
}

function resetAdjust() {
  adjustFire.value = 0
  adjustWater.value = 0
  sfx.flip(0.04)
}

// 统计八字四柱干支五行数量
const elementCounts = computed(() => {
  const counts: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  for (const p of props.pillars) {
    if (p[0] && ELE_S[p[0]]) counts[ELE_S[p[0]]] += 1
    if (p[1] && ELE_B[p[1]]) counts[ELE_B[p[1]]] += 1
  }
  return counts
})

// 月令基础温度基准 (°C)
const MONTH_TEMP_BASE: Record<string, number> = {
  子: -8, 丑: -5, 寅: 8, 卯: 16, 辰: 20, 巳: 28,
  午: 35, 未: 32, 申: 24, 酉: 16, 戌: 10, 亥: 0,
}

// 月令基础湿度基准 (%)
const MONTH_MOIST_BASE: Record<string, number> = {
  子: 85, 丑: 70, 寅: 55, 卯: 60, 辰: 75, 巳: 35,
  午: 20, 未: 30, 申: 40, 酉: 45, 戌: 25, 亥: 80,
}

// 综合寒暖温度计算
const thermalDegree = computed(() => {
  const base = MONTH_TEMP_BASE[monthZhi.value] ?? 18
  // 四柱火加温，四柱水降温
  const fireDelta = elementCounts.value['火'] * 5
  const waterDelta = elementCounts.value['水'] * -4.5
  // 推杆调节量
  const simDelta = adjustFire.value * 0.3 - adjustWater.value * 0.25
  return Math.min(50, Math.max(-25, base + fireDelta + waterDelta + simDelta))
})

const thermalPercent = computed(() => {
  // -25°C ~ 50°C 映射到 0% ~ 100%
  const t = thermalDegree.value
  return Math.min(100, Math.max(0, ((t + 25) / 75) * 100))
})

const thermalStatus = computed(() => {
  const t = thermalDegree.value
  if (t < -10) {
    return {
      label: '冻水闭塞 · 极寒',
      tone: 'ice',
      degreeName: '极寒冰冻',
      desc: '原局寒气凝固，冻水不流，木枯金寒。若无强旺丙火透出驱寒解冻，生机尽闭，谋事多见迟滞孤高。',
    }
  }
  if (t < 5) {
    return {
      label: '阴寒偏冷 · 欠暖',
      tone: 'cool',
      degreeName: '寒凉凝霜',
      desc: '原局稍见寒凉，地气未足舒畅。亟需阳火透干照耀，则春回大地，气象一新。',
    }
  }
  if (t <= 26) {
    return {
      label: '阳和春融 · 中和',
      tone: 'warm',
      degreeName: '和风甘露',
      desc: '天道寒温得中，阳和气正。不寒不燥，万物发荣，最宜生发进取，功业易成。',
    }
  }
  if (t <= 36) {
    return {
      label: '阳亢气炎 · 偏热',
      tone: 'hot',
      degreeName: '夏日炎炎',
      desc: '原局火势炎炎，燥热上升。须得壬癸雨露引通灌溉，方能化亢阳为文明之象。',
    }
  }
  return {
    label: '焦干焦烈 · 极热',
    tone: 'blaze',
    degreeName: '流金铄石',
    desc: '原局炎烈亢烈，烈火焚木，焦土流金。若无源头甘泉倾注，难免心浮气躁，盛极难久。',
  }
})

// 综合燥湿湿度计算
const moisturePercent = computed(() => {
  const base = MONTH_MOIST_BASE[monthZhi.value] ?? 50
  // 水湿土加湿，火燥土降湿
  const moistDelta = elementCounts.value['水'] * 7 + (['辰', '丑'].includes(monthZhi.value) ? 8 : 0)
  const dryDelta = elementCounts.value['火'] * -6 + (['戌', '未'].includes(monthZhi.value) ? -8 : 0)
  const simDelta = adjustWater.value * 0.4 - adjustFire.value * 0.35
  return Math.min(98, Math.max(5, base + moistDelta + dryDelta + simDelta))
})

const moistureStatus = computed(() => {
  const m = moisturePercent.value
  if (m < 20) {
    return {
      label: '焦燥枯裂',
      tone: 'arid',
      humidityName: '焦燥极甚',
      desc: '原局地脉极其干燥，草木枯黄。金脆水干，急需雨露甘泉浸润滋养，以安身命。',
    }
  }
  if (m < 40) {
    return {
      label: '地脉偏干',
      tone: 'dry',
      humidityName: '偏干燥爽',
      desc: '气候清朗略偏干燥，万物得气尚固，若稍加滋润，元神更显清奇。',
    }
  }
  if (m <= 65) {
    return {
      label: '滋润得所 · 滋荣',
      tone: 'nourish',
      humidityName: '甘泉适度',
      desc: '水土相宜，润湿有度。既无洪波泛滥之虞，亦无焦枯干烈之患，福泽深厚。',
    }
  }
  if (m <= 85) {
    return {
      label: '水湿偏重',
      tone: 'wet',
      humidityName: '湿滞泥泞',
      desc: '原局水气弥漫，土松木浮。宜见燥土筑堤、烈火除湿，以成栋梁之材。',
    }
  }
  return {
    label: '汪洋大水 · 漫顶',
    tone: 'flood',
    degreeName: '洪波泛滥',
    humidityName: '汪洋浩瀚',
    desc: '洪波浩荡，水多木漂，金沉土崩。非得戊土巨岩障阻与丙火普照，不足以定其基业。',
  }
})

// 《穷通宝鉴》经典调候用神数据库
const CANON_DATABASE: Record<string, Record<string, {
  canon: string
  primaryGods: string[]
  secondaryGods: string[]
  verdict: string
}>> = {
  甲: {
    子: {
      canon: '《穷通宝鉴·论甲木》：「十一月甲木，天寒地冻，木性毫无生机。专取丙火解冻，次取戊土止冻雪。得丙火戊土透出，科甲昭然；无丙丁暖局，终是寒儒。」',
      primaryGods: ['丙火'],
      secondaryGods: ['戊土', '丁火'],
      verdict: '子月甲木，天寒地坼，首取丙火太阳高照，暖局化冻为首务。',
    },
    午: {
      canon: '《穷通宝鉴·论甲木》：「五月甲木，木性虚焦，退气而枯。专取癸水雨露滋润，无癸用壬，佐以庚金发水源。得癸透庚藏，富贵双全。」',
      primaryGods: ['癸水', '壬水'],
      secondaryGods: ['庚金', '辛金'],
      verdict: '午月甲木，焦枯失润，急需清润甘霖降伏烈炎，发荣滋长。',
    },
    寅: {
      canon: '《穷通宝鉴·论甲木》：「正月甲木，初春尚有余寒，得丙火照暖，木始萌芽。见癸水不可太多，水多克火，木气受湿。火水相资，方为上格。」',
      primaryGods: ['丙火'],
      secondaryGods: ['癸水'],
      verdict: '寅月甲木初春得令，虽强犹带微寒，喜丙火吐秀暖局。',
    },
    申: {
      canon: '《穷通宝鉴·论甲木》：「七月甲木，木性已绝，金旺秉令。木逢秋肃，庚金当旺，急需丁火制庚伤官架杀，次用壬水化煞生身。」',
      primaryGods: ['丁火', '庚金'],
      secondaryGods: ['壬水'],
      verdict: '申月甲木绝地受克，喜丁火铸金，见壬水润泽以保木元。',
    },
  },
  丙: {
    子: {
      canon: '《穷通宝鉴·论丙火》：「十一月丙火，冬至一阳生，气进二阳，专取壬水，辅映太阳，次取戊土制壬。若水多无戊，名天水一色，亦属贵格。」',
      primaryGods: ['壬水'],
      secondaryGods: ['戊土', '甲木'],
      verdict: '子月冬阳可爱，得壬水相映成日照江河之奇景。',
    },
    午: {
      canon: '《穷通宝鉴·论丙火》：「五月丙火，日主当旺，阳极之至，火炎土焦。专用壬水以济其焰，得壬庚两透，名海天一色，巨富极贵。」',
      primaryGods: ['壬水'],
      secondaryGods: ['庚金', '辛金'],
      verdict: '午月日烈当空，大喜壬水江河互映，辅以庚金发源。',
    },
  },
  庚: {
    子: {
      canon: '《穷通宝鉴·论庚金》：「十一月庚金，天气严寒，金沉水底。专取丙火解寒，次取丁火炼金，无火者贫寒冻骨之象。」',
      primaryGods: ['丙火', '丁火'],
      secondaryGods: ['甲木'],
      verdict: '子月金寒水冷，无火温炉炼铁，金水皆化为冻冰之器。',
    },
    午: {
      canon: '《穷通宝鉴·论庚金》：「五月庚金，火炎金熔，先用壬水，次取癸水以滋润炎燥，土重则晦火埋金。」',
      primaryGods: ['壬水'],
      secondaryGods: ['癸水', '庚金'],
      verdict: '午月官杀克身过甚，急借甘露解炎护身。',
    },
  },
}

// 兜底全干支调候通论
const DEFAULT_TIAOHOU = {
  canon: '《穷通宝鉴·总论》：「凡论命造，月令提纲为百物生发之府。春木喜火、夏金喜润、秋土喜疏、冬火喜温。阴阳调和，气候适宜，即成上上之格。」',
  primaryGods: ['丙火', '壬水'],
  secondaryGods: ['甲木', '庚金'],
  verdict: '原局寒暖燥湿贵在互济流通，当参详岁运五行补偏救弊。',
}

const tiaohouRule = computed(() => {
  const dm = dayMaster.value
  const mz = monthZhi.value
  return CANON_DATABASE[dm]?.[mz] ?? DEFAULT_TIAOHOU
})

// 检查原局是否已透出该用神
function isGodPresent(godName: string): boolean {
  const stem = godName.slice(0, 1)
  return props.pillars.some((p) => p[0] === stem)
}

// 基准生机评分 (0~100)
const baseVitality = computed(() => {
  const t = thermalDegree.value - (adjustFire.value * 0.3 - adjustWater.value * 0.25)
  const m = moisturePercent.value - (adjustWater.value * 0.4 - adjustFire.value * 0.35)

  // 最佳温度 20°C，最佳湿度 55%
  const tDist = Math.abs(t - 20)
  const mDist = Math.abs(m - 55)
  const score = 100 - tDist * 1.5 - mDist * 0.8
  return Math.max(20, Math.min(95, score))
})

// 调候介入后生机评分
const adjustedVitality = computed(() => {
  const t = thermalDegree.value
  const m = moisturePercent.value
  const tDist = Math.abs(t - 20)
  const mDist = Math.abs(m - 55)
  const score = 100 - tDist * 1.5 - mDist * 0.8
  return Math.max(15, Math.min(99, score))
})

const adjustedText = computed(() => {
  const diff = adjustedVitality.value - baseVitality.value
  if (diff > 12) {
    return '药神注入恰到好处！寒气消解，润燥适中，局中气机由阻滞冰冻转为草木繁茂、阳和春融之象。'
  }
  if (diff > 3) {
    return '调候稍见转机，原局偏颇有所缓解，岁运行至此运，主凡谋有成，顺水行舟。'
  }
  if (diff < -5) {
    return '五行过犹不及！调候偏激反生反噬，宜退一步持重中和，切忌滥用药石。'
  }
  return '原局气机维持初态，阴阳造化随岁运流转徐徐徐变。'
})
</script>

<style scoped>
.bazi-tiaohou-workbench {
  margin: 2rem 0;
  padding: 1.75rem 1.5rem;
  background: var(--bg-paper, #faf7ee);
  border: 1px solid var(--border-stone, #dcd5c2);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  color: var(--text-ink, #1c1917);
  font-family: var(--font-serif, "Noto Serif SC", "Songti SC", "SimSun", serif);
  box-sizing: border-box;
}

:global(.dark) .bazi-tiaohou-workbench {
  background: #141210;
  border-color: #2c2723;
  color: #f5f5f4;
}

/* 顶栏 */
.tw-header {
  margin-bottom: 1.5rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--border-stone, #e7e2d4);
}
:global(.dark) .tw-header {
  border-bottom-color: #2c2723;
}
.twh-title-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.twh-badge {
  font-size: 0.7rem;
  letter-spacing: 0.15em;
  padding: 0.2rem 0.6rem;
  background: rgba(180, 83, 9, 0.1);
  color: #b45309;
  border: 1px solid rgba(180, 83, 9, 0.25);
}
:global(.dark) .twh-badge {
  color: #fbbf24;
}
.twh-title {
  font-size: 1.35rem;
  font-weight: 500;
  margin: 0;
  letter-spacing: 0.05em;
}
.twh-sub {
  font-size: 0.88rem;
  line-height: 1.65;
  color: #57534e;
  margin: 0;
}
:global(.dark) .twh-sub {
  color: #a8a29e;
}

/* 气象双表 */
.tw-meters-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
  margin-bottom: 1.5rem;
}
@media (max-width: 768px) {
  .tw-meters-grid {
    grid-template-columns: 1fr;
  }
}

.tw-meter-card {
  background: #ffffff;
  border: 1px solid #e7e2d4;
  padding: 1.15rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
:global(.dark) .tw-meter-card {
  background: #1a1715;
  border-color: #2c2723;
}

.tw-mc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.tw-mc-label {
  font-size: 0.75rem;
  color: #78716c;
}
:global(.dark) .tw-mc-label {
  color: #a8a29e;
}
.tw-mc-val {
  font-size: 1.35rem;
  font-weight: 600;
}
.tw-mc-tag {
  font-size: 0.72rem;
  padding: 0.15rem 0.45rem;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.05);
}
:global(.dark) .tw-mc-tag {
  background: rgba(255, 255, 255, 0.08);
}

.tw-gauge-bar {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.tw-gauge-track {
  height: 8px;
  background: linear-gradient(90deg, #38bdf8 0%, #a7f3d0 35%, #fde047 65%, #f87171 100%);
  border-radius: 4px;
  position: relative;
}
.tw-gauge-track.track-moist {
  background: linear-gradient(90deg, #fbbf24 0%, #e2e8f0 30%, #38bdf8 65%, #1d4ed8 100%);
}

.tw-gauge-pointer {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: left 0.2s ease;
}
.pointer-pin {
  width: 14px;
  height: 14px;
  background: #1c1917;
  border: 2px solid #ffffff;
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}
:global(.dark) .pointer-pin {
  background: #ffffff;
  border-color: #1c1917;
}
.pointer-tip {
  font-size: 0.65rem;
  white-space: nowrap;
  margin-top: 0.25rem;
  background: #1c1917;
  color: #fff;
  padding: 0.05rem 0.3rem;
  border-radius: 2px;
}
:global(.dark) .pointer-tip {
  background: #f5f5f4;
  color: #1c1917;
}

.tw-gauge-scale {
  display: flex;
  justify-content: space-between;
  font-size: 0.65rem;
  color: #a8a29e;
  margin-top: 0.5rem;
}

.tw-mc-desc {
  font-size: 0.82rem;
  line-height: 1.6;
  margin: 0;
  color: #57534e;
}
:global(.dark) .tw-mc-desc {
  color: #a8a29e;
}

/* 典籍考据 */
.tw-canon-panel {
  background: #ffffff;
  border: 1px solid #dcd5c2;
  padding: 1.25rem 1.35rem;
  margin-bottom: 1.5rem;
}
:global(.dark) .tw-canon-panel {
  background: #1a1715;
  border-color: #2c2723;
}
.tcp-head {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 0.75rem;
}
.tcp-badge {
  font-size: 0.7rem;
  color: #b45309;
}
:global(.dark) .tcp-badge {
  color: #fbbf24;
}
.tcp-title {
  font-size: 1.05rem;
  font-weight: 500;
  margin: 0;
}
.tcp-quote {
  font-size: 0.86rem;
  line-height: 1.7;
  font-style: italic;
  color: #44403c;
  margin: 0 0 1rem;
  padding: 0.65rem 0.85rem;
  background: rgba(180, 83, 9, 0.03);
  border-left: 3px solid #b45309;
}
:global(.dark) .tcp-quote {
  background: rgba(251, 191, 36, 0.04);
  color: #d6d3d1;
}

.tcp-details {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.tcp-detail-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.tcp-dl-label {
  font-size: 0.82rem;
  color: #78716c;
}
:global(.dark) .tcp-dl-label {
  color: #a8a29e;
}
.tcp-gods {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.tcp-god-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.82rem;
  padding: 0.2rem 0.55rem;
  border-radius: 2px;
}
.tcp-god-tag.primary {
  background: rgba(153, 27, 27, 0.08);
  color: #991b1b;
  border: 1px solid rgba(153, 27, 27, 0.25);
  font-weight: 600;
}
:global(.dark) .tcp-god-tag.primary {
  background: rgba(220, 38, 38, 0.15);
  color: #f87171;
}
.tcp-god-tag.secondary {
  background: rgba(180, 83, 9, 0.08);
  color: #b45309;
  border: 1px solid rgba(180, 83, 9, 0.25);
}
:global(.dark) .tcp-god-tag.secondary {
  color: #fbbf24;
}
.god-presence {
  font-size: 0.68rem;
  font-weight: normal;
  padding: 0.05rem 0.25rem;
  border-radius: 2px;
  background: rgba(0, 0, 0, 0.06);
}
.god-presence.found {
  background: #16a34a;
  color: #fff;
}
.tcp-verdict {
  font-size: 0.85rem;
  color: #57534e;
  line-height: 1.6;
  margin: 0;
}
:global(.dark) .tcp-verdict {
  color: #a8a29e;
}

/* 沙盘推演 */
.tw-sandbox {
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--border-stone, #e7e2d4);
  padding: 1.25rem;
  margin-bottom: 1.5rem;
}
:global(.dark) .tw-sandbox {
  background: rgba(255, 255, 255, 0.02);
  border-color: #2c2723;
}
.tws-head {
  margin-bottom: 1rem;
}
.tws-title-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.35rem;
}
.tws-badge {
  font-size: 0.7rem;
  color: #78716c;
}
.tws-title {
  font-size: 1.05rem;
  font-weight: 500;
  margin: 0;
}
.tws-sub {
  font-size: 0.82rem;
  color: #78716c;
  line-height: 1.55;
  margin: 0;
}
:global(.dark) .tws-sub {
  color: #a8a29e;
}

.tws-sliders {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}
.tws-slider-row {
  display: grid;
  grid-template-columns: 180px 1fr 60px;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.82rem;
}
@media (max-width: 640px) {
  .tws-slider-row {
    grid-template-columns: 1fr;
    gap: 0.35rem;
  }
}

.tws-s-label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 500;
}
.el-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.el-fire { background: #dc2626; }
.el-water { background: #0284c7; }

.tws-range {
  width: 100%;
  accent-color: #991b1b;
}
.range-water {
  accent-color: #0284c7;
}
.tws-s-val {
  text-align: right;
  font-size: 0.82rem;
  font-weight: 600;
}

.tws-result-box {
  background: #ffffff;
  border: 1px solid #e7e2d4;
  padding: 1rem 1.25rem;
  display: grid;
  grid-template-columns: 180px 1fr auto;
  align-items: center;
  gap: 1.25rem;
}
:global(.dark) .tws-result-box {
  background: #1a1715;
  border-color: #2c2723;
}
@media (max-width: 768px) {
  .tws-result-box {
    grid-template-columns: 1fr;
  }
}

.tws-res-col {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.tws-rc-title {
  font-size: 0.7rem;
  color: #78716c;
}
.tws-score-row {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
}
.tws-score {
  font-size: 1.6rem;
  font-weight: 700;
  color: #991b1b;
}
:global(.dark) .tws-score {
  color: #f87171;
}
.tws-score-unit {
  font-size: 0.75rem;
  color: #a8a29e;
}
.tws-diff-tag {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.1rem 0.35rem;
  border-radius: 2px;
}
.tws-diff-tag.up {
  background: rgba(22, 163, 74, 0.15);
  color: #15803d;
}
.tws-diff-tag.down {
  background: rgba(220, 38, 38, 0.15);
  color: #dc2626;
}
.tws-adjusted-text {
  font-size: 0.82rem;
  line-height: 1.55;
  color: #44403c;
  margin: 0;
}
:global(.dark) .tws-adjusted-text {
  color: #d6d3d1;
}

.tws-reset-btn {
  padding: 0.4rem 0.85rem;
  font-size: 0.8rem;
  font-family: inherit;
  border: 1px solid #dcd5c2;
  background: transparent;
  color: #78716c;
  cursor: pointer;
  transition: all 0.15s ease;
}
.tws-reset-btn:hover {
  border-color: #991b1b;
  color: #991b1b;
}

/* 底栏典籍 */
.tw-footer-quote {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-stone, #e7e2d4);
}
:global(.dark) .tw-footer-quote {
  border-top-color: #2c2723;
}
.tw-footer-quote blockquote {
  font-size: 0.82rem;
  font-style: italic;
  line-height: 1.7;
  color: #78716c;
  margin: 0;
  padding-left: 0.75rem;
  border-left: 2px solid #b45309;
}
:global(.dark) .tw-footer-quote blockquote {
  color: #a8a29e;
}
</style>
