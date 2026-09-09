<template>
  <div class="ziwei-transit-workbench" aria-label="紫微斗数流年流月时空飞星推演仪">
    <!-- 顶栏标题 -->
    <div class="tw-header">
      <div class="twh-title-group">
        <span class="twh-badge font-mono">斗数飞星 · 岁运流转</span>
        <h3 class="twh-title">紫微流年流月时空飞星推演仪</h3>
      </div>
      <p class="twh-sub">
        《太微赋》云：「命好不如限好，限好不如运好。」
        本命十二宫为一生之元神格局，大限十年为运途之山川通塞，而流年流月则为吉凶祸福之应期机栝。
        推移时光飞轮，立见流年命宫重排、天干四化飞渡与吉煞碰撞之机。
      </p>
    </div>

    <!-- 流年飞轮控制台 -->
    <div class="tw-control-deck">
      <div class="tw-deck-row">
        <!-- 年份滑块与干支 -->
        <div class="tw-slider-box year-box">
          <div class="tw-sb-head">
            <span class="tw-sb-label">流年岁次：</span>
            <b class="tw-sb-val">{{ targetYear }}年（{{ yearGanZhi }} · {{ yearShengXiao }}年）</b>
            <span class="tw-sb-age">虚岁 {{ nominalAge }} 岁</span>
          </div>
          <div class="tw-slider-wrap">
            <input
              type="range"
              min="1950"
              max="2050"
              v-model.number="targetYear"
              class="tw-range"
              @input="onYearChange"
            />
          </div>
          <div class="tw-quick-years">
            <button
              v-for="yr in QUICK_YEARS"
              :key="yr"
              class="tw-qy-btn"
              :class="{ active: targetYear === yr }"
              @click="setYear(yr)"
            >
              {{ yr }}
            </button>
          </div>
        </div>

        <!-- 流月选择 -->
        <div class="tw-slider-box month-box">
          <div class="tw-sb-head">
            <span class="tw-sb-label">流月时序：</span>
            <b class="tw-sb-val">{{ MONTH_NAMES[targetMonth - 1] }}（{{ monthGanZhi }}）</b>
          </div>
          <div class="tw-month-chips">
            <button
              v-for="m in 12"
              :key="m"
              class="tw-mc-btn"
              :class="{ active: targetMonth === m }"
              @click="setMonth(m)"
            >
              {{ m }}月
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 流年命宫与三方四正全息汇总 -->
    <div class="tw-transit-overview">
      <div class="tto-card ming-card">
        <span class="tto-badge">流年命宫落位</span>
        <h4 class="tto-title">【{{ transitMingPalace?.ganzhi }} · {{ transitMingPalace?.name }}】</h4>
        <p class="tto-desc">
          太岁游巡至地支【{{ yearBranch }}】位。原局之【{{ transitMingPalace?.name }}】，化为本年之【流年命宫】，此为全年心境与运途枢纽。
        </p>
      </div>

      <div class="tto-card sanfang-card">
        <span class="tto-badge">流年三方四正</span>
        <div class="tto-sanfang-grid">
          <div class="tsg-cell">
            <small>流年迁移（对宫）</small>
            <b>{{ transitQianPalace?.name }}</b>
          </div>
          <div class="tsg-cell">
            <small>流年官禄（气数）</small>
            <b>{{ transitGuanPalace?.name }}</b>
          </div>
          <div class="tsg-cell">
            <small>流年财帛（资粮）</small>
            <b>{{ transitCaiPalace?.name }}</b>
          </div>
        </div>
      </div>
    </div>

    <!-- 流年天干四化飞星引力光轨 -->
    <div class="tw-sihua-section">
      <div class="tss-head">
        <span class="tss-badge font-mono">太岁天干 · 【{{ yearStem }}】干飞四化</span>
        <h4 class="tss-title">{{ yearStem }}干流耀：{{ yearSihuaRule.formula }}</h4>
      </div>

      <div class="tss-sihua-grid">
        <div
          v-for="item in sihuaDispatches"
          :key="item.type"
          class="tss-sihua-card"
          :class="item.type"
        >
          <div class="tsc-head">
            <span class="tsc-badge" :class="item.type">{{ item.label }}</span>
            <b class="tsc-star">{{ item.star }}</b>
          </div>
          <div class="tsc-target-row">
            <span class="tsc-target-lbl">飞入本命：</span>
            <b class="tsc-palace">【{{ item.targetPalaceName }}】</b>
          </div>
          <p class="tsc-impact">{{ item.impact }}</p>
        </div>
      </div>
    </div>

    <!-- 流年神煞与格局审计 -->
    <div class="tw-omen-section">
      <h4 class="tos-title">岁运机括与先贤断评</h4>
      <div class="tos-tags-row">
        <span v-for="(omen, oIdx) in annualOmens" :key="oIdx" class="tos-omen-tag" :class="omen.tier">
          {{ omen.title }}：{{ omen.detail }}
        </span>
      </div>
      <blockquote class="tos-classic-quote">
        《紫微斗数全书·谈星要论》：「太岁行至吉星，万物生光；行至煞星，灾厄缠绕。须详看流年四化与本命主星之交涉，得科名禄重者进取，见羊陀火忌者安贞。」
      </blockquote>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import type { ZiweiChart } from '../lib/ziwei'
import { HUA } from '../lib/constants'

const props = defineProps<{
  zc: ZiweiChart
  birthYear: number
}>()

const targetYear = ref(new Date().getFullYear())
const targetMonth = ref(new Date().getMonth() + 1)

const QUICK_YEARS = [2024, 2025, 2026, 2027, 2028, 2030, 2035]

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const SHENGXIAO = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']

const MONTH_NAMES = [
  '正月 · 孟春', '二月 · 仲春', '三月 · 季春',
  '四月 · 孟夏', '五月 · 仲夏', '六月 · 季夏',
  '七月 · 孟秋', '八月 · 仲秋', '九月 · 季秋',
  '十月 · 孟冬', '冬月 · 仲冬', '腊月 · 季冬',
]

// 计算流年天干地支
const yearOffset = computed(() => targetYear.value - 1984) // 1984为甲子年
const yearStem = computed(() => {
  const idx = ((yearOffset.value % 10) + 10) % 10
  return STEMS[idx]!
})
const yearBranch = computed(() => {
  const idx = ((yearOffset.value % 12) + 12) % 12
  return BRANCHES[idx]!
})
const yearGanZhi = computed(() => `${yearStem.value}${yearBranch.value}`)
const yearShengXiao = computed(() => {
  const idx = ((yearOffset.value % 12) + 12) % 12
  return SHENGXIAO[idx]!
})

// 虚岁计算
const nominalAge = computed(() => {
  return Math.max(1, targetYear.value - props.birthYear + 1)
})

// 月干支简算
const monthGanZhi = computed(() => {
  // 年上起月法（五虎遁）
  const yStemIdx = STEMS.indexOf(yearStem.value)
  const baseMonthStemIdx = (yStemIdx * 2 + 2) % 10 // 寅月天干
  const mIdx = targetMonth.value - 1
  const mStem = STEMS[(baseMonthStemIdx + mIdx) % 10]!
  const mBranch = BRANCHES[(2 + mIdx) % 12]! // 正月为寅
  return `${mStem}${mBranch}月`
})

function onYearChange(): void {
  sfx.tick()
}

function setYear(yr: number): void {
  targetYear.value = yr
  sfx.flip(0.06)
}

function setMonth(m: number): void {
  targetMonth.value = m
  sfx.blip()
}

// 流年命盘十二宫定位 (以流年地支为流年命宫)
const transitMingIndex = computed(() => {
  const b = yearBranch.value
  const p = props.zc.palaces.find((pal) => pal.ganzhi[1] === b)
  return p ? p.index : 0
})

const transitMingPalace = computed(() => {
  return props.zc.palaces[transitMingIndex.value] ?? props.zc.palaces[0]
})

const transitQianPalace = computed(() => {
  const idx = (transitMingIndex.value + 6) % 12
  return props.zc.palaces[idx]
})

const transitGuanPalace = computed(() => {
  const idx = (transitMingIndex.value + 8) % 12
  return props.zc.palaces[idx]
})

const transitCaiPalace = computed(() => {
  const idx = (transitMingIndex.value + 4) % 12
  return props.zc.palaces[idx]
})

// 流年四化口诀
const SIHUA_FORMULAS: Record<string, string> = {
  甲: '廉破武阳（廉贞禄 · 破军权 · 武曲科 · 太阳忌）',
  乙: '机梁紫阴（天机禄 · 天梁权 · 紫微科 · 太阴忌）',
  丙: '同机昌廉（天同禄 · 天机权 · 文昌科 · 廉贞忌）',
  丁: '阴同机巨（太阴禄 · 天同权 · 天机科 · 巨门忌）',
  戊: '贪月弼机（贪狼禄 · 太阴权 · 右弼科 · 天机忌）',
  己: '武贪梁曲（武曲禄 · 贪狼权 · 天梁科 · 文曲忌）',
  庚: '阳武阴同（太阳禄 · 武曲权 · 太阴科 · 天同忌）',
  辛: '巨阳曲昌（巨门禄 · 太阳权 · 文曲科 · 文昌忌）',
  壬: '梁紫左武（天梁禄 · 紫微权 · 左辅科 · 武曲忌）',
  癸: '破巨阴贪（破军禄 · 巨门权 · 太阴科 · 贪狼忌）',
}

const yearSihuaRule = computed(() => {
  const s = yearStem.value
  return {
    formula: SIHUA_FORMULAS[s] ?? '四化运转',
    stars: HUA[s] ?? ['廉贞', '破军', '武曲', '太阳'],
  }
})

// 查找四化星飞入原局哪个宫位
interface SihuaDispatchItem {
  type: 'lu' | 'quan' | 'ke' | 'ji'
  label: string
  star: string
  targetPalaceName: string
  targetPalaceIdx: number
  impact: string
}

const sihuaDispatches = computed<SihuaDispatchItem[]>(() => {
  const types: Array<{ type: 'lu' | 'quan' | 'ke' | 'ji'; label: string; impactPrefix: string }> = [
    { type: 'lu', label: '流年化禄', impactPrefix: '财禄兴旺、机缘丰厚，利于拓展生发与财源进益。' },
    { type: 'quan', label: '流年化权', impactPrefix: '掌权开创、决断威重，事业突破势如破竹。' },
    { type: 'ke', label: '流年化科', impactPrefix: '文名显达、名誉提升，考学考核或声誉皆有进益。' },
    { type: 'ji', label: '流年化忌', impactPrefix: '阻滞困顿、耗损是非，此宫位需持重收敛，防微杜渐。' },
  ]

  const stars = yearSihuaRule.value.stars
  return types.map((t, idx) => {
    const st = stars[idx]!
    const pal = props.zc.palaces.find((p) => p.mains.includes(st) || p.extras.includes(st))
    return {
      type: t.type,
      label: t.label,
      star: st,
      targetPalaceName: pal ? pal.name : '原局宫位',
      targetPalaceIdx: pal ? pal.index : 0,
      impact: `${st}${t.label}飞入本命【${pal ? pal.name : '本宫'}】：${t.impactPrefix}`,
    }
  })
})

// 流年吉煞征候
interface AnnualOmen {
  title: string
  detail: string
  tier: 'auspicious' | 'warning' | 'neutral'
}

const annualOmens = computed<AnnualOmen[]>(() => {
  const list: AnnualOmen[] = []

  // 1. 流年逢太岁
  const mingP = transitMingPalace.value
  list.push({
    title: `太岁坐守【${mingP?.name}】`,
    detail: `流年值太岁，本年人生重心系于原局【${mingP?.name}】所司职之人事。`,
    tier: 'neutral',
  })

  // 2. 流年化忌
  const jiItem = sihuaDispatches.value.find((x) => x.type === 'ji')
  if (jiItem) {
    list.push({
      title: `流忌冲照【${jiItem.targetPalaceName}】`,
      detail: `今年需重点留意【${jiItem.targetPalaceName}】方面的波动，克制急躁，守正避祸。`,
      tier: 'warning',
    })
  }

  // 3. 流年化禄
  const luItem = sihuaDispatches.value.find((x) => x.type === 'lu')
  if (luItem) {
    list.push({
      title: `流禄庇佑【${luItem.targetPalaceName}】`,
      detail: `【${luItem.targetPalaceName}】得流年吉气照应，为全年资粮滋润福泽之所在。`,
      tier: 'auspicious',
    })
  }

  return list
})
</script>

<style scoped>
.ziwei-transit-workbench {
  border: 1px solid var(--line);
  background: var(--card-bg, #FAF7EE);
  padding: var(--sp-4);
  margin-top: var(--sp-4);
  color: var(--fg);
}

.tw-header {
  border-bottom: 1px solid var(--line);
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.twh-title-group {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-1);
}

.twh-badge {
  font-size: 11px;
  color: var(--gold);
  border: 1px solid var(--gold);
  padding: 1px 6px;
}

.twh-title {
  margin: 0;
  font-size: 16px;
  letter-spacing: 0.06em;
  color: var(--fg);
}

.twh-sub {
  margin: var(--sp-1) 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}

/* 控制台 */
.tw-control-deck {
  background: var(--bg);
  border: 1px solid var(--line);
  padding: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.tw-deck-row {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: var(--sp-4);
}

.tw-sb-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
  flex-wrap: wrap;
}

.tw-sb-label {
  font-size: 12px;
  color: var(--muted);
}

.tw-sb-val {
  font-size: 14px;
  color: var(--red);
  font-family: serif;
}

.tw-sb-age {
  font-size: 11px;
  background: var(--line);
  padding: 1px 5px;
}

.tw-slider-wrap {
  margin-bottom: var(--sp-2);
}

.tw-range {
  width: 100%;
  accent-color: var(--red);
  cursor: pointer;
}

.tw-quick-years {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tw-qy-btn {
  background: transparent;
  border: 1px solid var(--line);
  padding: 2px 6px;
  font-size: 11px;
  color: var(--muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.tw-qy-btn.active {
  border-color: var(--red);
  color: var(--red);
  background: rgba(153, 27, 27, 0.06);
  font-weight: bold;
}

.tw-month-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tw-mc-btn {
  background: transparent;
  border: 1px solid var(--line);
  padding: 4px 6px;
  font-size: 11px;
  color: var(--muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.tw-mc-btn.active {
  border-color: var(--gold);
  color: var(--gold);
  background: rgba(180, 83, 9, 0.08);
  font-weight: bold;
}

/* 概览区 */
.tw-transit-overview {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.tto-card {
  border: 1px solid var(--line);
  background: var(--bg);
  padding: var(--sp-3);
}

.tto-badge {
  font-size: 10px;
  color: var(--gold);
  display: block;
  margin-bottom: 2px;
}

.tto-title {
  margin: 0 0 var(--sp-1);
  font-size: 15px;
  letter-spacing: 0.05em;
}

.tto-desc {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--muted);
}

.tto-sanfang-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--sp-1);
  margin-top: var(--sp-1);
}

.tsg-cell {
  border: 1px dashed var(--line);
  padding: 4px;
  text-align: center;
}

.tsg-cell small {
  display: block;
  font-size: 9px;
  color: var(--muted);
}

.tsg-cell b {
  font-size: 13px;
  font-family: serif;
}

/* 四化飞星网格 */
.tw-sihua-section {
  border: 1px solid var(--line);
  background: var(--bg);
  padding: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.tss-head {
  border-bottom: 1px dashed var(--line);
  padding-bottom: var(--sp-2);
  margin-bottom: var(--sp-3);
}

.tss-badge {
  font-size: 10px;
  color: var(--red);
}

.tss-title {
  margin: var(--sp-1) 0 0;
  font-size: 14px;
}

.tss-sihua-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--sp-3);
}

.tss-sihua-card {
  border: 1px solid var(--line);
  padding: var(--sp-3);
  background: var(--card-bg);
}

.tss-sihua-card.lu {
  border-top: 3px solid #166534;
}

.tss-sihua-card.quan {
  border-top: 3px solid #0369a1;
}

.tss-sihua-card.ke {
  border-top: 3px solid #b45309;
}

.tss-sihua-card.ji {
  border-top: 3px solid #991b1b;
}

.tsc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--sp-1);
}

.tsc-badge {
  font-size: 10px;
  padding: 1px 4px;
  border: 1px solid;
}

.tsc-badge.lu { color: #166534; border-color: #166534; }
.tsc-badge.quan { color: #0369a1; border-color: #0369a1; }
.tsc-badge.ke { color: #b45309; border-color: #b45309; }
.tsc-badge.ji { color: #991b1b; border-color: #991b1b; }

.tsc-star {
  font-size: 14px;
  font-family: serif;
}

.tsc-target-row {
  font-size: 12px;
  margin-bottom: var(--sp-1);
}

.tsc-target-lbl {
  color: var(--muted);
}

.tsc-palace {
  color: var(--red);
  font-size: 13px;
}

.tsc-impact {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--muted);
}

/* 征候与断评 */
.tw-omen-section {
  border-top: 1px solid var(--line);
  padding-top: var(--sp-3);
}

.tos-title {
  margin: 0 0 var(--sp-2);
  font-size: 13px;
  letter-spacing: 0.04em;
}

.tos-tags-row {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
}

.tos-omen-tag {
  font-size: 12px;
  padding: 4px 8px;
  border: 1px solid var(--line);
  background: var(--bg);
  line-height: 1.5;
}

.tos-omen-tag.auspicious {
  border-left: 3px solid #166534;
}

.tos-omen-tag.warning {
  border-left: 3px solid #991b1b;
}

.tos-omen-tag.neutral {
  border-left: 3px solid var(--gold);
}

.tos-classic-quote {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
  font-style: italic;
  line-height: 1.6;
  border-left: 2px solid var(--line);
  padding-left: var(--sp-2);
}

@media (max-width: 640px) {
  .tw-deck-row {
    grid-template-columns: 1fr;
  }
  .tw-transit-overview {
    grid-template-columns: 1fr;
  }
}
</style>
