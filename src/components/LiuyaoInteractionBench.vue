<template>
  <div class="liuyao-interaction-bench" aria-label="六爻纳甲六亲生克沙盘推演仪">
    <!-- 顶栏介绍与太极指示 -->
    <div class="bench-header">
      <div class="bh-title-group">
        <span class="bh-badge">纳甲法象 · 生克交驰</span>
        <h3 class="bh-title">六爻六亲生克沙盘</h3>
      </div>
      <p class="bh-sub">
        《火珠林》云：「爻爻有生克，位位藏吉凶。」
        点击任意爻位（初爻至上爻），立见该爻与全卦其余五爻、月建日辰之生克制化、刑冲合害引力网络。
      </p>
    </div>

    <!-- 主交互区：左侧六爻梯阶 + 中间引力连线 + 右侧生克太极透视 -->
    <div class="bench-main-layout">
      <!-- 六爻梯阶 (从上爻至初爻排布) -->
      <div class="ladder-col">
        <div class="ladder-header">
          <span>爻位与六神</span>
          <span>纳甲六亲</span>
          <span>世应 / 动静</span>
        </div>

        <div class="ladder-rows">
          <!-- 6爻自上而下展示 (数组倒序：索引5在上，索引0在下) -->
          <div
            v-for="line in reversedLines"
            :key="line.pos"
            class="yao-row-item"
            :class="{
              selected: selectedPos === line.pos,
              isShi: line.shiYing === '世',
              isYing: line.shiYing === '应',
              isMoving: line.moving,
              isConflict: activeRelationsMap[line.pos]?.isChong,
              isHarmonious: activeRelationsMap[line.pos]?.isHe
            }"
            @click="selectYao(line.pos)"
          >
            <!-- 六神兽与爻位名 -->
            <div class="yr-beast-cell">
              <span class="yr-beast" :class="`beast-${line.beast}`">{{ line.beast }}</span>
              <span class="yr-pos">{{ POS_NAMES[line.pos - 1] }}</span>
            </div>

            <!-- 阴阳爻画 (SVG 矢量刻本画线) -->
            <div class="yr-symbol-cell">
              <div v-if="line.bit === 1" class="yang-bar" :class="{ moving: line.moving }">
                <span class="bar-solid"></span>
              </div>
              <div v-else class="yin-bar" :class="{ moving: line.moving }">
                <span class="bar-split left"></span>
                <span class="bar-split right"></span>
              </div>
              <i v-if="line.moving" class="moving-dot" :title="line.bit === 1 ? '老阳·重' : '老阴·交'">
                {{ line.bit === 1 ? '○' : '×' }}
              </i>
            </div>

            <!-- 纳甲干支与五行 -->
            <div class="yr-najia-cell">
              <b class="yr-ganzhi" :class="`ele-${line.element}`">{{ line.najia }}</b>
              <span class="yr-ele" :class="`ele-${line.element}`">{{ line.element }}</span>
              <span class="yr-liuqin">{{ line.liuqin }}</span>
            </div>

            <!-- 世应徽记 / 变卦之象 -->
            <div class="yr-tag-cell">
              <span v-if="line.shiYing" class="sy-badge" :class="line.shiYing">
                {{ line.shiYing }}
              </span>
              <span v-if="line.moving" class="changed-hint">
                变 {{ line.changedBit === 1 ? '阳' : '阴' }}
              </span>
              <!-- 与当前焦点爻的引力关系标识 -->
              <span
                v-if="selectedPos !== line.pos && activeRelationsMap[line.pos]"
                class="relation-badge"
                :class="activeRelationsMap[line.pos]!.type"
              >
                {{ activeRelationsMap[line.pos]!.shortLabel }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：选中爻的生克太极透视与《卜筮正宗》断评 -->
      <div class="perspective-col">
        <div v-if="selectedLineInfo" class="focus-card">
          <!-- 焦点爻属性头栏 -->
          <div class="fc-header">
            <div class="fch-title-box">
              <span class="fch-badge">{{ selectedLineInfo.shiYing ? `【${selectedLineInfo.shiYing}爻】` : '【客位】' }}</span>
              <h4 class="fch-title">
                {{ POS_NAMES[selectedLineInfo.pos - 1] }} · {{ selectedLineInfo.liuqin }}「{{ selectedLineInfo.najia }}」
              </h4>
            </div>
            <div class="fch-beast">
              <span class="fb-tag">六神临：<b>{{ selectedLineInfo.beast }}</b></span>
            </div>
          </div>

          <!-- 月令日辰生旺与神煞考据 -->
          <div class="fc-timing-box">
            <div class="ft-item">
              <span class="ft-lbl">月建（{{ monthZhi }}）：</span>
              <strong class="ft-val" :class="monthStrength.level">{{ monthStrength.text }}</strong>
            </div>
            <div class="ft-item">
              <span class="ft-lbl">日辰（{{ dayZhi }}）：</span>
              <strong class="ft-val" :class="dayStrength.level">{{ dayStrength.text }}</strong>
            </div>
          </div>

          <!-- 与其余五爻的引力网络明细 -->
          <div class="fc-network-box">
            <strong class="fcn-title">卦中五行引力与交驰：</strong>
            <div class="fcn-list">
              <div
                v-for="rel in activeRelationsList"
                :key="rel.targetPos"
                class="fcn-item"
                :class="rel.type"
                @click="selectYao(rel.targetPos)"
              >
                <div class="fcn-target">
                  <span class="fcn-name">{{ POS_NAMES[rel.targetPos - 1] }}（{{ rel.targetLiuqin }}·{{ rel.targetNajia }}）</span>
                  <span v-if="rel.isChong" class="fcn-chong">⚡ 六冲</span>
                  <span v-if="rel.isHe" class="fcn-he">🤝 六合</span>
                </div>
                <div class="fcn-effect">
                  <span class="fcn-role-badge" :class="rel.type">{{ rel.roleName }}</span>
                  <p class="fcn-desc">{{ rel.desc }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- 《火珠林》《卜筮正宗》断典 -->
          <div class="fc-verse-box">
            <strong class="fcv-title">《断易天机》爻象秘旨：</strong>
            <p class="fcv-content">{{ selectedLineInfo.verse }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import { CHONG, ZHIHE, ELE_B } from '../lib/constants'
import type { LiuYaoChart, LiuYaoLine, Element } from '../lib/liuyao'

const props = defineProps<{
  chart: LiuYaoChart
  monthZhi: string
  dayZhi: string
}>()

const POS_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']

// 默认选中世爻，若无世爻则默认初爻
const selectedPos = ref<number>(props.chart.shiPos || 1)

// 倒序展示爻画（自上爻至初爻）
const reversedLines = computed(() => [...props.chart.lines].reverse())

const selectedLine = computed<LiuYaoLine | null>(() => {
  return props.chart.lines.find((l) => l.pos === selectedPos.value) || null
})

function selectYao(pos: number): void {
  selectedPos.value = pos
  sfx.stoneClack(0.06)
  if (selectedLine.value) {
    sfx.pentatonic(selectedLine.value.element, 0.05)
  }
}

// 生克关系定义
const SHENG: Record<Element, Element> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const KE: Record<Element, Element> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' }

interface RelationInfo {
  targetPos: number
  targetNajia: string
  targetElement: Element
  targetLiuqin: string
  type: 'shengWo' | 'woSheng' | 'keWo' | 'woKe' | 'biHe'
  shortLabel: string
  roleName: string
  isChong: boolean
  isHe: boolean
  desc: string
}

// 计算当前选定爻与其余五爻的关系列表
const activeRelationsList = computed<RelationInfo[]>(() => {
  const current = selectedLine.value
  if (!current) return []

  const curZhi = current.najia.slice(1)
  const curEle = current.element

  const list: RelationInfo[] = []

  props.chart.lines.forEach((other) => {
    if (other.pos === current.pos) return
    const othZhi = other.najia.slice(1)
    const othEle = other.element

    // 检查地支六冲与六合
    const isChong = CHONG.some((p) => (p[0] === curZhi && p[1] === othZhi) || (p[1] === curZhi && p[0] === othZhi))
    const isHe = ZHIHE.some((p) => (p[0] === curZhi && p[1] === othZhi) || (p[1] === curZhi && p[0] === othZhi))

    let type: RelationInfo['type'] = 'biHe'
    let shortLabel = '比和'
    let roleName = '同道比和'
    let desc = ''

    if (curEle === othEle) {
      type = 'biHe'
      shortLabel = '同'
      roleName = '同气比和'
      desc = `五行同属「${curEle}」，互为同僚或竞争，得助亦防分夺。`
    } else if (SHENG[othEle] === curEle) {
      type = 'shengWo'
      shortLabel = '生我'
      roleName = '生我长生'
      desc = `彼「${othEle}」生我「${curEle}」，如甘泉相注，暗生福庇与靠山。`
    } else if (SHENG[curEle] === othEle) {
      type = 'woSheng'
      shortLabel = '我生'
      roleName = '我生泄气'
      desc = `我「${curEle}」生彼「${othEle}」，为我之付出与心力宣泄，主耗神劳作。`
    } else if (KE[othEle] === curEle) {
      type = 'keWo'
      shortLabel = '克我'
      roleName = '克我受制'
      desc = `彼「${othEle}」克我「${curEle}」，如泰山压顶，主规制、外力阻抑或官讼压力。`
    } else if (KE[curEle] === othEle) {
      type = 'woKe'
      shortLabel = '我克'
      roleName = '我克斩获'
      desc = `我「${curEle}」克彼「${othEle}」，为我所能驱驰掌握之财利事物，劳力得成。`
    }

    if (isChong) {
      desc += `【两支地支相冲（${curZhi}冲${othZhi}），事多反复动荡、冲动生变！】`
    }
    if (isHe) {
      desc += `【两支地支相合（${curZhi}合${othZhi}），彼此情投意合、羁绊牵连！】`
    }

    list.push({
      targetPos: other.pos,
      targetNajia: other.najia,
      targetElement: othEle,
      targetLiuqin: other.liuqin,
      type,
      shortLabel,
      roleName,
      isChong,
      isHe,
      desc,
    })
  })

  // 按爻位从上至下排序
  return list.sort((a, b) => b.targetPos - a.targetPos)
})

// 映射表供列表高亮徽标快速读取
const activeRelationsMap = computed(() => {
  const map: Record<number, RelationInfo> = {}
  activeRelationsList.value.forEach((r) => {
    map[r.targetPos] = r
  })
  return map
})

// 月令生旺判断
const monthStrength = computed(() => {
  const cur = selectedLine.value
  if (!cur) return { level: 'neutral', text: '平和' }
  const curZhi = cur.najia.slice(1)
  const mZhi = props.monthZhi
  const mEle = ELE_B[mZhi] || '土'

  if (curZhi === mZhi) return { level: 'strong', text: '当月建临官，得令极旺' }
  if (CHONG.some((p) => (p[0] === curZhi && p[1] === mZhi) || (p[1] === curZhi && p[0] === mZhi))) {
    return { level: 'danger', text: '逢月破，气散被冲' }
  }
  if (SHENG[mEle] === cur.element) return { level: 'strong', text: '得月令顺生，长生有源' }
  if (KE[mEle] === cur.element) return { level: 'weak', text: '受月令克制，休囚失时' }
  return { level: 'neutral', text: '平气' }
})

// 日辰生旺判断
const dayStrength = computed(() => {
  const cur = selectedLine.value
  if (!cur) return { level: 'neutral', text: '平和' }
  const curZhi = cur.najia.slice(1)
  const dZhi = props.dayZhi
  const dEle = ELE_B[dZhi] || '水'

  if (curZhi === dZhi) return { level: 'strong', text: '得日辰填实，气足力雄' }
  if (CHONG.some((p) => (p[0] === curZhi && p[1] === dZhi) || (p[1] === curZhi && p[0] === dZhi))) {
    return { level: 'danger', text: '逢日冲暗动，暗生变机' }
  }
  if (ZHIHE.some((p) => (p[0] === curZhi && p[1] === dZhi) || (p[1] === curZhi && p[0] === dZhi))) {
    return { level: 'strong', text: '得日辰相合，绊合有情' }
  }
  if (SHENG[dEle] === cur.element) return { level: 'strong', text: '得日辰生扶，有吉神引路' }
  return { level: 'neutral', text: '平气相守' }
})

// 焦点爻的详细断语文本
const selectedLineInfo = computed(() => {
  const line = selectedLine.value
  if (!line) return null

  let verse = ''
  if (line.liuqin === '官鬼') {
    verse = '官鬼持世或持身，主威权求名与案牍之事，若逢月破日克则防虚惊官讼；若求仕进功名，得生生不息方为正用。'
  } else if (line.liuqin === '妻财') {
    verse = '妻财为谋生之本、养命之源。财爻得生合，求财顺遂；若见兄爻重重克夺，当防合伙口舌分肥。'
  } else if (line.liuqin === '父母') {
    verse = '父母爻为文章、契约、庇护与长辈。得月建生扶利于考试签契、购置屋宇，克制子孙则防忧思烦扰。'
  } else if (line.liuqin === '子孙') {
    verse = '子孙为福德之神、销灾解难之宿。克制官鬼化凶为吉，生扶妻财开源引流，出行谋生得之为上吉。'
  } else {
    verse = '兄弟爻乃同类比肩之神。能扶助同袍共御风霜，亦主耗夺财帛；问财见兄多劫夺，问交友同心则吉。'
  }

  if (line.moving) {
    verse += ` 此爻发动，乃「${line.bit === 1 ? '老阳化少阴' : '老阴化少阳'}」，事有转圜突变之象，吉凶随变爻动向而定！`
  }

  return {
    ...line,
    verse,
  }
})
</script>

<style scoped>
.liuyao-interaction-bench {
  margin: 20px 0;
  background: var(--bg-card, #fcfbf9);
  border: 1px solid rgba(139, 38, 21, 0.22);
  padding: 18px;
  box-shadow: 0 4px 16px rgba(44, 40, 37, 0.04);
}

.bench-header {
  border-bottom: 1px solid rgba(139, 38, 21, 0.14);
  padding-bottom: 12px;
  margin-bottom: 16px;
}

.bh-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 4px;
}

.bh-badge {
  font-size: 11px;
  color: var(--vermilion, #8b2615);
  border: 1px solid var(--vermilion, #8b2615);
  padding: 1px 6px;
  font-family: var(--font-serif, serif);
}

.bh-title {
  margin: 0;
  font-size: 18px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
  font-weight: normal;
}

.bh-sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary, #6e6557);
  line-height: 1.6;
}

/* 布局网格 */
.bench-main-layout {
  display: grid;
  grid-template-columns: 360px 1fr;
  gap: 18px;
}

@media (max-width: 820px) {
  .bench-main-layout {
    grid-template-columns: 1fr;
  }
}

/* 六爻阶梯 */
.ladder-col {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.16);
  padding: 12px;
  display: flex;
  flex-direction: column;
}

.ladder-header {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
  border-bottom: 1px dashed rgba(139, 38, 21, 0.14);
  padding-bottom: 6px;
  margin-bottom: 8px;
}

.ladder-rows {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.yao-row-item {
  display: grid;
  grid-template-columns: 70px 70px 100px 1fr;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  background: #fdfaf5;
  border: 1px solid rgba(139, 38, 21, 0.12);
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.yao-row-item:hover {
  background: rgba(139, 38, 21, 0.04);
  border-color: rgba(139, 38, 21, 0.25);
}

.yao-row-item.selected {
  background: rgba(139, 38, 21, 0.1);
  border-color: var(--vermilion, #8b2615);
  box-shadow: inset 0 0 0 1px var(--vermilion, #8b2615);
}

.yao-row-item.isShi {
  border-left: 3px solid var(--vermilion, #8b2615);
}

.yao-row-item.isYing {
  border-left: 3px solid #1565c0;
}

.yao-row-item.isConflict {
  background: #fff5f5;
  border-color: rgba(198, 40, 40, 0.3);
}

.yao-row-item.isHarmonious {
  background: #f4faf4;
  border-color: rgba(46, 125, 50, 0.3);
}

/* 单元格样式 */
.yr-beast-cell {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
}

.yr-beast {
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 2px;
}
.beast-青龙 { background: #e8f5e9; color: #2e7d32; }
.beast-朱雀 { background: #ffebee; color: #c62828; }
.beast-勾陈 { background: #efebe9; color: #6d4c41; }
.beast-螣蛇 { background: #fff8e1; color: #f57f17; }
.beast-白虎 { background: #f5f5f5; color: #424242; border: 1px solid #ddd; }
.beast-玄武 { background: #e3f2fd; color: #1565c0; }

.yr-pos {
  color: var(--text-secondary, #6e6557);
}

/* 爻画 */
.yr-symbol-cell {
  display: flex;
  align-items: center;
  gap: 4px;
  position: relative;
}

.yang-bar {
  width: 46px;
  height: 8px;
  display: flex;
}
.yang-bar .bar-solid {
  width: 100%;
  height: 100%;
  background: #2c2825;
}

.yin-bar {
  width: 46px;
  height: 8px;
  display: flex;
  justify-content: space-between;
}
.yin-bar .bar-split {
  width: 20px;
  height: 100%;
  background: #2c2825;
}

.yang-bar.moving .bar-solid,
.yin-bar.moving .bar-split {
  background: var(--vermilion, #8b2615);
}

.moving-dot {
  font-size: 12px;
  font-weight: bold;
  color: var(--vermilion, #8b2615);
  font-style: normal;
}

/* 纳甲 */
.yr-najia-cell {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}

.yr-ganzhi {
  font-family: var(--font-serif, serif);
  font-weight: bold;
}

.yr-ele {
  font-size: 10px;
  border: 1px solid currentColor;
  padding: 0 2px;
  line-height: 1.1;
}

.yr-liuqin {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
}

/* 标签徽章 */
.yr-tag-cell {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
}

.sy-badge {
  font-size: 10px;
  padding: 1px 4px;
  color: #ffffff;
  font-family: var(--font-serif, serif);
}
.sy-badge.世 { background: var(--vermilion, #8b2615); }
.sy-badge.应 { background: #1565c0; }

.changed-hint {
  font-size: 10px;
  color: var(--vermilion, #8b2615);
}

.relation-badge {
  font-size: 10px;
  padding: 1px 4px;
  border: 1px solid;
}
.relation-badge.shengWo { border-color: #2e7d32; color: #2e7d32; }
.relation-badge.woSheng { border-color: #1565c0; color: #1565c0; }
.relation-badge.keWo { border-color: #c62828; color: #c62828; font-weight: bold; }
.relation-badge.woKe { border-color: #b78103; color: #b78103; }
.relation-badge.biHe { border-color: #6e6557; color: #6e6557; }

/* 右侧透视看板 */
.perspective-col {
  display: flex;
  flex-direction: column;
}

.focus-card {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.16);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  box-sizing: border-box;
}

.fc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed rgba(139, 38, 21, 0.14);
  padding-bottom: 8px;
}

.fch-title-box {
  display: flex;
  align-items: center;
  gap: 6px;
}

.fch-badge {
  font-size: 12px;
  color: var(--vermilion, #8b2615);
  font-weight: bold;
}

.fch-title {
  margin: 0;
  font-size: 15px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
}

.fch-beast {
  font-size: 12px;
  color: var(--text-secondary, #6e6557);
}

/* 月日动静时序 */
.fc-timing-box {
  display: flex;
  gap: 16px;
  background: #fcfbf9;
  border: 1px solid rgba(139, 38, 21, 0.1);
  padding: 8px 12px;
  font-size: 12px;
}

.ft-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.ft-lbl {
  color: var(--text-secondary, #6e6557);
}

.ft-val.strong { color: #2e7d32; font-weight: bold; }
.ft-val.weak { color: #c62828; }
.ft-val.danger { color: #d32f2f; font-weight: bold; }
.ft-val.neutral { color: var(--text-primary, #2c2825); }

/* 生克网络 */
.fc-network-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.fcn-title {
  font-size: 12px;
  color: var(--text-primary, #2c2825);
}

.fcn-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.fcn-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 10px;
  background: rgba(139, 38, 21, 0.02);
  border: 1px solid rgba(139, 38, 21, 0.1);
  cursor: pointer;
  transition: all 0.2s ease;
}

.fcn-item:hover {
  background: rgba(139, 38, 21, 0.06);
}

.fcn-target {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.fcn-name {
  font-family: var(--font-serif, serif);
  font-weight: bold;
  color: var(--text-primary, #2c2825);
}

.fcn-chong {
  font-size: 10px;
  color: #c62828;
  font-weight: bold;
}

.fcn-he {
  font-size: 10px;
  color: #2e7d32;
  font-weight: bold;
}

.fcn-effect {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 11px;
}

.fcn-role-badge {
  display: inline-block;
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 2px;
  white-space: nowrap;
}
.fcn-role-badge.shengWo { background: #e8f5e9; color: #2e7d32; }
.fcn-role-badge.woSheng { background: #e3f2fd; color: #1565c0; }
.fcn-role-badge.keWo { background: #ffebee; color: #c62828; font-weight: bold; }
.fcn-role-badge.woKe { background: #fff8e1; color: #b78103; }
.fcn-role-badge.biHe { background: #f5f5f5; color: #6e6557; }

.fcn-desc {
  margin: 0;
  color: var(--text-secondary, #6e6557);
  line-height: 1.4;
}

/* 经典断语 */
.fc-verse-box {
  margin-top: auto;
  background: rgba(139, 38, 21, 0.03);
  border-left: 3px solid var(--vermilion, #8b2615);
  padding: 8px 12px;
  font-size: 12px;
  line-height: 1.6;
}

.fcv-title {
  color: var(--vermilion, #8b2615);
  display: block;
  margin-bottom: 2px;
}

.fcv-content {
  margin: 0;
  color: var(--text-primary, #2c2825);
  font-style: italic;
}

/* 五行色彩 */
.ele-木 { color: #2e7d32; }
.ele-火 { color: #c62828; }
.ele-土 { color: #8d6e63; }
.ele-金 { color: #b78103; }
.ele-水 { color: #1565c0; }
</style>
