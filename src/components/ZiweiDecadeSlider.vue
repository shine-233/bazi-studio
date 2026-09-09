<template>
  <div class="ziwei-decade-slider" aria-label="紫微斗数十年大限流年时光飞梭推演台">
    <!-- 标题与大限提示 -->
    <div class="zds-header">
      <div class="zds-title-group">
        <span class="zds-badge">行限推移 · 岁月流年</span>
        <h3 class="zds-title">十年大限时光飞梭</h3>
      </div>
      <p class="zds-sub">
        《紫微斗数全书·行限歌》：人命以命盘为体，大限为用。十年一转，星曜随运起伏。
        拖动飞梭滑块，察看十年大限命宫迁转、大限四化流耀与原局吉凶交错。
      </p>
    </div>

    <!-- 大限阶段滑轨纽扣 -->
    <div class="decade-stepper-wrap">
      <div class="decade-buttons-row">
        <button
          v-for="dec in decadeList"
          :key="dec.palaceIndex"
          type="button"
          class="dec-step-btn"
          :class="{
            active: selectedPalaceIndex === dec.palaceIndex,
            isCurrentAge: isAgeInRange(currentAge, dec.range)
          }"
          @click="selectDecade(dec.palaceIndex)"
        >
          <span class="dsb-age">{{ dec.range }}岁</span>
          <span class="dsb-ganzhi">{{ dec.ganzhi }}</span>
          <span class="dsb-tag">{{ dec.palaceName }}</span>
          <i v-if="isAgeInRange(currentAge, dec.range)" class="now-pin" title="当前虚岁所在大限">今</i>
        </button>
      </div>
    </div>

    <!-- 选中大限的深度战况推演看板 -->
    <div v-if="activeDecadeDetail" class="decade-detail-panel">
      <!-- 顶栏：大限四枢与大限四化 -->
      <div class="dd-top-grid">
        <!-- 大限四枢落位 -->
        <div class="dd-card dd-shus">
          <div class="ddc-head">
            <span class="ddc-badge">大限三方四正</span>
            <strong class="ddc-name">{{ activeDecadeDetail.range }}岁 · {{ activeDecadeDetail.ganzhi }}限</strong>
          </div>
          <div class="shus-grid">
            <div class="shu-item main">
              <span class="shu-label">大限命宫</span>
              <strong class="shu-pos">{{ activeDecadeDetail.mingPalace.name }}（{{ activeDecadeDetail.mingPalace.ganzhi }}）</strong>
              <span class="shu-mains">{{ activeDecadeDetail.mingPalace.mains || '无主星' }}</span>
            </div>
            <div class="shu-item">
              <span class="shu-label">大限财帛</span>
              <strong class="shu-pos">{{ activeDecadeDetail.caiPalace.name }}（{{ activeDecadeDetail.caiPalace.ganzhi }}）</strong>
              <span class="shu-mains">{{ activeDecadeDetail.caiPalace.mains || '无主星' }}</span>
            </div>
            <div class="shu-item">
              <span class="shu-label">大限官禄</span>
              <strong class="shu-pos">{{ activeDecadeDetail.guanPalace.name }}（{{ activeDecadeDetail.guanPalace.ganzhi }}）</strong>
              <span class="shu-mains">{{ activeDecadeDetail.guanPalace.mains || '无主星' }}</span>
            </div>
            <div class="shu-item">
              <span class="shu-label">大限迁移</span>
              <strong class="shu-pos">{{ activeDecadeDetail.qianPalace.name }}（{{ activeDecadeDetail.qianPalace.ganzhi }}）</strong>
              <span class="shu-mains">{{ activeDecadeDetail.qianPalace.mains || '无主星' }}</span>
            </div>
          </div>
        </div>

        <!-- 大限四化流曜飞星 -->
        <div class="dd-card dd-sihua">
          <div class="ddc-head">
            <span class="ddc-badge">大限流星四化</span>
            <strong class="ddc-name">{{ activeDecadeDetail.stem }}干天象运转</strong>
          </div>
          <div class="sihua-chips-row">
            <div class="sihua-chip lu">
              <b class="sc-badge">禄</b>
              <span class="sc-star">{{ activeDecadeDetail.sihuaStars[0] }}</span>
              <small class="sc-target">入原局{{ activeDecadeDetail.sihuaPalaces[0] }}</small>
            </div>
            <div class="sihua-chip quan">
              <b class="sc-badge">权</b>
              <span class="sc-star">{{ activeDecadeDetail.sihuaStars[1] }}</span>
              <small class="sc-target">入原局{{ activeDecadeDetail.sihuaPalaces[1] }}</small>
            </div>
            <div class="sihua-chip ke">
              <b class="sc-badge">科</b>
              <span class="sc-star">{{ activeDecadeDetail.sihuaStars[2] }}</span>
              <small class="sc-target">入原局{{ activeDecadeDetail.sihuaPalaces[2] }}</small>
            </div>
            <div class="sihua-chip ji">
              <b class="sc-badge">忌</b>
              <span class="sc-star">{{ activeDecadeDetail.sihuaStars[3] }}</span>
              <small class="sc-target">入原局{{ activeDecadeDetail.sihuaPalaces[3] }}</small>
            </div>
          </div>
        </div>
      </div>

      <!-- 大限行度评语与古籍精断 -->
      <div class="decade-verdict-box">
        <div class="dvb-header">
          <strong>《大限行度总诀》考辨：</strong>
          <span class="dvb-score">{{ activeDecadeDetail.level }}</span>
        </div>
        <p class="dvb-text">{{ activeDecadeDetail.comment }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import { HUA } from '../lib/constants'
import type { ZiweiChart } from '../lib/ziwei'

const props = defineProps<{
  chart: ZiweiChart
  birthYear: number
}>()

const emit = defineEmits<{
  (e: 'selectDecade', info: {
    palaceIndex: number
    mingIdx: number
    caiIdx: number
    guanIdx: number
    qianIdx: number
    stem: string
    sihuaStars: [string, string, string, string]
    sihuaPalaceIndices: [number, number, number, number]
  } | null): void
}>()

// 计算当前虚岁年龄
const currentAge = computed(() => {
  const nowY = new Date().getFullYear()
  return Math.max(1, nowY - props.birthYear + 1)
})

function isAgeInRange(age: number, rangeStr: string): boolean {
  const [min, max] = rangeStr.split('-').map(Number)
  if (!min || !max) return false
  return age >= min && age <= max
}

// 整理大限清单列表
const decadeList = computed(() => {
  const list: Array<{
    palaceIndex: number
    palaceName: string
    range: string
    ganzhi: string
    minAge: number
  }> = []

  Object.entries(props.chart.limits).forEach(([idxStr, range]) => {
    const pIdx = Number(idxStr)
    const pal = props.chart.palaces[pIdx]
    const minAge = Number(range.split('-')[0]) || 0
    if (pal) {
      list.push({
        palaceIndex: pIdx,
        palaceName: pal.name,
        range,
        ganzhi: pal.ganzhi,
        minAge,
      })
    }
  })

  // 按年龄从小到大排序
  return list.sort((a, b) => a.minAge - b.minAge)
})

// 默认选中当前年龄所在的大限；若无则默认第一个大限
const defaultIndex = computed(() => {
  const found = decadeList.value.find((d) => isAgeInRange(currentAge.value, d.range))
  return found ? found.palaceIndex : (decadeList.value[0]?.palaceIndex ?? 0)
})

const selectedPalaceIndex = ref<number>(defaultIndex.value)

function selectDecade(pIdx: number): void {
  selectedPalaceIndex.value = pIdx
  sfx.tick()
  sfx.chime(523.25, 0.4, 0.04)
  emitChange()
}

// 选中大限的详细推演数据
const activeDecadeDetail = computed(() => {
  const pIdx = selectedPalaceIndex.value
  const pal = props.chart.palaces[pIdx]
  if (!pal) return null

  const range = props.chart.limits[pIdx] || '未知'
  const stem = pal.ganzhi[0] || '甲'

  // 三方四正推算（12宫顺时针或地支序）
  const mingPalace = pal
  const caiIdx = (pIdx + 4) % 12
  const guanIdx = (pIdx + 8) % 12
  const qianIdx = (pIdx + 6) % 12

  const caiPalace = props.chart.palaces[caiIdx]!
  const guanPalace = props.chart.palaces[guanIdx]!
  const qianPalace = props.chart.palaces[qianIdx]!

  // 大限四化星曜
  const sihuaStars = (HUA[stem] || ['太阳', '天梁', '文曲', '太阴']) as [string, string, string, string]

  // 寻找四化星落在原盘哪四个宫位
  const sihuaPalaces: [string, string, string, string] = ['', '', '', '']
  const sihuaPalaceIndices: [number, number, number, number] = [0, 0, 0, 0]

  sihuaStars.forEach((star, sIdx) => {
    const foundP = props.chart.palaces.find((p) => (p.mains + ' ' + p.extras.join(' ')).includes(star))
    if (foundP) {
      sihuaPalaces[sIdx] = foundP.name
      sihuaPalaceIndices[sIdx] = foundP.index
    } else {
      sihuaPalaces[sIdx] = '借宫会照'
      sihuaPalaceIndices[sIdx] = pIdx
    }
  })

  // 评语与吉凶定性
  let level = '运途平稳'
  let comment = `此十年大限移躔${pal.name}，行${pal.ganzhi}运。`

  const luPalaceName = sihuaPalaces[0]
  const jiPalaceName = sihuaPalaces[3]

  if (luPalaceName.includes('命') || luPalaceName.includes('财') || luPalaceName.includes('官')) {
    level = '吉曜化禄 · 乘运奋进'
    comment += `大限化禄飞入原局${luPalaceName}，财官双美，谋求多有生发；宜借此十年之机顺势而为。`
  } else if (jiPalaceName.includes('命') || jiPalaceName.includes('迁移')) {
    level = '化忌冲照 · 慎守为安'
    comment += `大限化忌冲照${jiPalaceName}，出门谋事或心神气力易见反复波折，凡事宜稳健深耕，忌冒进盲从。`
  } else {
    comment += `四化飞星互有生克，大限主星${pal.mains || '借对宫星曜'}坐守，守成培本自得安泰。`
  }

  return {
    palaceIndex: pIdx,
    range,
    ganzhi: pal.ganzhi,
    stem,
    mingPalace,
    caiPalace,
    guanPalace,
    qianPalace,
    sihuaStars,
    sihuaPalaces,
    sihuaPalaceIndices,
    level,
    comment,
  }
})

function emitChange(): void {
  const d = activeDecadeDetail.value
  if (!d) {
    emit('selectDecade', null)
    return
  }
  emit('selectDecade', {
    palaceIndex: d.palaceIndex,
    mingIdx: d.mingPalace.index,
    caiIdx: d.caiPalace.index,
    guanIdx: d.guanPalace.index,
    qianIdx: d.qianPalace.index,
    stem: d.stem,
    sihuaStars: d.sihuaStars,
    sihuaPalaceIndices: d.sihuaPalaceIndices,
  })
}
</script>

<style scoped>
.ziwei-decade-slider {
  margin: 20px 0;
  background: var(--bg-card, #fcfbf9);
  border: 1px solid rgba(139, 38, 21, 0.22);
  padding: 18px;
  box-shadow: 0 4px 16px rgba(44, 40, 37, 0.04);
}

.zds-header {
  border-bottom: 1px solid rgba(139, 38, 21, 0.14);
  padding-bottom: 12px;
  margin-bottom: 16px;
}

.zds-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 4px;
}

.zds-badge {
  font-size: 11px;
  color: var(--vermilion, #8b2615);
  border: 1px solid var(--vermilion, #8b2615);
  padding: 1px 6px;
  font-family: var(--font-serif, serif);
}

.zds-title {
  margin: 0;
  font-size: 18px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
  font-weight: normal;
}

.zds-sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary, #6e6557);
  line-height: 1.6;
}

/* 滑轨纽扣条 */
.decade-stepper-wrap {
  overflow-x: auto;
  padding-bottom: 6px;
  margin-bottom: 16px;
}

.decade-buttons-row {
  display: flex;
  gap: 8px;
  min-width: max-content;
}

.dec-step-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px 14px;
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.18);
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  min-width: 80px;
}

.dec-step-btn:hover {
  background: rgba(139, 38, 21, 0.05);
  border-color: var(--vermilion, #8b2615);
}

.dec-step-btn.active {
  background: rgba(139, 38, 21, 0.1);
  border-color: var(--vermilion, #8b2615);
  box-shadow: inset 0 0 0 1px var(--vermilion, #8b2615);
}

.dec-step-btn.isCurrentAge {
  border-top: 2px solid var(--vermilion, #8b2615);
}

.dsb-age {
  font-size: 12px;
  font-family: var(--font-serif, serif);
  font-weight: bold;
  color: var(--text-primary, #2c2825);
}

.dsb-ganzhi {
  font-size: 13px;
  font-family: var(--font-serif, serif);
  color: var(--vermilion, #8b2615);
  margin: 2px 0;
}

.dsb-tag {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
}

.now-pin {
  position: absolute;
  top: -6px;
  right: -4px;
  background: var(--vermilion, #8b2615);
  color: #ffffff;
  font-size: 9px;
  padding: 0 4px;
  border-radius: 2px;
  font-style: normal;
}

/* 详情看板 */
.decade-detail-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: #fdfaf3;
  border: 1px solid rgba(139, 38, 21, 0.16);
  padding: 16px;
}

.dd-top-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

@media (max-width: 768px) {
  .dd-top-grid {
    grid-template-columns: 1fr;
  }
}

.dd-card {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.14);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ddc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed rgba(139, 38, 21, 0.12);
  padding-bottom: 6px;
}

.ddc-badge {
  font-size: 11px;
  color: var(--vermilion, #8b2615);
  font-weight: bold;
}

.ddc-name {
  font-size: 13px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
}

/* 四枢网格 */
.shus-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.shu-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  background: rgba(139, 38, 21, 0.02);
  border: 1px solid rgba(139, 38, 21, 0.1);
  font-size: 12px;
}

.shu-item.main {
  background: rgba(139, 38, 21, 0.08);
  border-color: var(--vermilion, #8b2615);
}

.shu-label {
  font-size: 10px;
  color: var(--text-secondary, #6e6557);
}

.shu-pos {
  font-size: 12px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
}

.shu-mains {
  font-size: 11px;
  color: var(--vermilion, #8b2615);
}

/* 四化流曜 */
.sihua-chips-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.sihua-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 4px;
  border: 1px solid;
  text-align: center;
  background: #faf7f2;
}

.sihua-chip.lu { border-color: #b78103; color: #b78103; }
.sihua-chip.quan { border-color: #6a1b9a; color: #6a1b9a; }
.sihua-chip.ke { border-color: #2e7d32; color: #2e7d32; }
.sihua-chip.ji { border-color: #c62828; color: #c62828; }

.sc-badge {
  font-size: 11px;
  border: 1px solid currentColor;
  padding: 0 4px;
  margin-bottom: 2px;
}

.sc-star {
  font-size: 12px;
  font-family: var(--font-serif, serif);
  font-weight: bold;
}

.sc-target {
  font-size: 10px;
  color: var(--text-secondary, #6e6557);
  margin-top: 2px;
}

/* 行度评语 */
.decade-verdict-box {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.16);
  border-left: 3px solid var(--vermilion, #8b2615);
  padding: 10px 14px;
  line-height: 1.6;
}

.dvb-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  margin-bottom: 4px;
  color: var(--text-primary, #2c2825);
}

.dvb-score {
  font-size: 12px;
  color: var(--vermilion, #8b2615);
  font-weight: bold;
}

.dvb-text {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary, #6e6557);
}
</style>
