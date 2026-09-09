<template>
  <div class="ziwei-sanfang-bench" aria-label="紫微斗数三方四正全息格局沙盘仪">
    <!-- 顶栏介绍与三方四正总纲 -->
    <div class="zsb-header">
      <div class="zh-title-group">
        <span class="zh-badge">太微正脉 · 枢纽汇聚</span>
        <h3 class="zh-title">紫微三方四正全息格局沙盘</h3>
      </div>
      <p class="zh-sub">
        《太微赋》云：「看命先审命宫，次看身宫，三看三方四正，四看左右夹拱。」
        点击下方任意宫位作为太极焦点，立见本宫、对宫、财帛位、官禄位星曜全息汇聚、吉煞能量天平与经典名空格局。
      </p>
    </div>

    <!-- 十二宫位快速切片罗盘选择条 -->
    <div class="palace-selector-bar">
      <span class="ps-label">太极聚光焦点：</span>
      <div class="ps-buttons">
        <button
          v-for="p in zc.palaces"
          :key="p.index"
          class="pal-btn"
          :class="{
            active: focusPalaceIndex === p.index,
            'is-ming': p.index === zc.mingIndex,
          }"
          @click="selectFocus(p.index)"
        >
          <span v-if="p.index === zc.mingIndex" class="ming-mark">命</span>
          {{ p.name }}
          <small class="pal-gz">({{ p.ganzhi.slice(1) }})</small>
        </button>
      </div>
    </div>

    <!-- 主工作区：左侧三方四正与夹宫全景阵列 + 右侧吉煞天平与格局透视 -->
    <div class="zsb-main-layout">
      <!-- 左侧：三方四正与左右夹宫全景阵列 -->
      <div class="sf-matrix-col">
        <!-- 核心四宫卡片 -->
        <div class="sf-grid">
          <!-- 1. 本宫（太极核心） -->
          <div class="sf-card base-card">
            <div class="sfc-head">
              <span class="sfc-tag base">【本宫 · 太极点】</span>
              <b class="sfc-name">{{ focusPalace.name }}</b>
              <span class="sfc-gz">{{ focusPalace.ganzhi }}</span>
            </div>
            <div class="sfc-stars">
              <div class="mains-row">
                <span class="star-label">主星：</span>
                <span v-for="s in getMains(focusPalace)" :key="s" class="star-pill main">{{ s }}</span>
                <span v-if="!getMains(focusPalace).length" class="empty-star">空宫（借对宫气数）</span>
              </div>
              <div class="extras-row">
                <span class="star-label">吉煞：</span>
                <span v-for="s in focusPalace.extras" :key="s" class="star-pill" :class="starTone(s)">{{ s }}</span>
                <span v-if="!focusPalace.extras.length" class="empty-star">无辅曜</span>
              </div>
            </div>
            <div class="sfc-sihua" v-if="getSihuaInPalace(focusPalace).length">
              生年化曜：
              <b v-for="h in getSihuaInPalace(focusPalace)" :key="h" class="sihua-badge">{{ h }}</b>
            </div>
          </div>

          <!-- 2. 对宫（冲照引力） -->
          <div class="sf-card opp-card">
            <div class="sfc-head">
              <span class="sfc-tag opp">【对宫 · 冲照引力】</span>
              <b class="sfc-name">{{ oppPalace.name }}</b>
              <span class="sfc-gz">{{ oppPalace.ganzhi }}</span>
            </div>
            <div class="sfc-stars">
              <div class="mains-row">
                <span class="star-label">主星：</span>
                <span v-for="s in getMains(oppPalace)" :key="s" class="star-pill main">{{ s }}</span>
                <span v-if="!getMains(oppPalace).length" class="empty-star">空宫</span>
              </div>
              <div class="extras-row">
                <span class="star-label">吉煞：</span>
                <span v-for="s in oppPalace.extras" :key="s" class="star-pill" :class="starTone(s)">{{ s }}</span>
                <span v-if="!oppPalace.extras.length" class="empty-star">无辅曜</span>
              </div>
            </div>
            <div class="sfc-sihua" v-if="getSihuaInPalace(oppPalace).length">
              生年化曜：
              <b v-for="h in getSihuaInPalace(oppPalace)" :key="h" class="sihua-badge">{{ h }}</b>
            </div>
          </div>

          <!-- 3. 三合位一（官禄气数位） -->
          <div class="sf-card trine-card">
            <div class="sfc-head">
              <span class="sfc-tag trine">【三合 · 气数开创】</span>
              <b class="sfc-name">{{ trine1Palace.name }}</b>
              <span class="sfc-gz">{{ trine1Palace.ganzhi }}</span>
            </div>
            <div class="sfc-stars">
              <div class="mains-row">
                <span class="star-label">主星：</span>
                <span v-for="s in getMains(trine1Palace)" :key="s" class="star-pill main">{{ s }}</span>
                <span v-if="!getMains(trine1Palace).length" class="empty-star">空宫</span>
              </div>
              <div class="extras-row">
                <span class="star-label">吉煞：</span>
                <span v-for="s in trine1Palace.extras" :key="s" class="star-pill" :class="starTone(s)">{{ s }}</span>
                <span v-if="!trine1Palace.extras.length" class="empty-star">无辅曜</span>
              </div>
            </div>
            <div class="sfc-sihua" v-if="getSihuaInPalace(trine1Palace).length">
              生年化曜：
              <b v-for="h in getSihuaInPalace(trine1Palace)" :key="h" class="sihua-badge">{{ h }}</b>
            </div>
          </div>

          <!-- 4. 三合位二（财帛物质位） -->
          <div class="sf-card trine-card">
            <div class="sfc-head">
              <span class="sfc-tag trine">【三合 · 资粮蓄聚】</span>
              <b class="sfc-name">{{ trine2Palace.name }}</b>
              <span class="sfc-gz">{{ trine2Palace.ganzhi }}</span>
            </div>
            <div class="sfc-stars">
              <div class="mains-row">
                <span class="star-label">主星：</span>
                <span v-for="s in getMains(trine2Palace)" :key="s" class="star-pill main">{{ s }}</span>
                <span v-if="!getMains(trine2Palace).length" class="empty-star">空宫</span>
              </div>
              <div class="extras-row">
                <span class="star-label">吉煞：</span>
                <span v-for="s in trine2Palace.extras" :key="s" class="star-pill" :class="starTone(s)">{{ s }}</span>
                <span v-if="!trine2Palace.extras.length" class="empty-star">无辅曜</span>
              </div>
            </div>
            <div class="sfc-sihua" v-if="getSihuaInPalace(trine2Palace).length">
              生年化曜：
              <b v-for="h in getSihuaInPalace(trine2Palace)" :key="h" class="sihua-badge">{{ h }}</b>
            </div>
          </div>
        </div>

        <!-- 左右夹宫透视条 -->
        <div class="flank-strip">
          <span class="fs-title">左右邻宫夹拱：</span>
          <div class="fs-box">
            <span class="fs-item">
              左夹：<b>{{ leftFlankPalace.name }}</b>（{{ getMains(leftFlankPalace).join('、') || '空' }} · {{ leftFlankPalace.extras.join('、') || '无煞' }}）
            </span>
            <span class="fs-divider">✦</span>
            <span class="fs-item">
              右夹：<b>{{ rightFlankPalace.name }}</b>（{{ getMains(rightFlankPalace).join('、') || '空' }} · {{ rightFlankPalace.extras.join('、') || '无煞' }}）
            </span>
          </div>
        </div>
      </div>

      <!-- 右侧：吉煞天平与格局断语 -->
      <div class="sf-verdict-col">
        <!-- 能量天平 -->
        <div class="energy-gauge-box">
          <div class="egb-head">
            <span class="egb-title">三方四正星曜吉煞天平</span>
            <span class="egb-score" :class="energyBalance.level">{{ energyBalance.label }}</span>
          </div>

          <!-- 双轨刻度标尺 -->
          <div class="gauge-track-wrap">
            <div class="gauge-track">
              <div
                class="gauge-fill"
                :style="{ width: `${energyBalance.ratio}%` }"
                :class="energyBalance.level"
              ></div>
              <div class="gauge-center-line"></div>
            </div>
            <div class="gauge-labels">
              <span>煞重破耗 (0%)</span>
              <span>中和均势 (50%)</span>
              <span>吉星高照 (100%)</span>
            </div>
          </div>

          <div class="star-summary-pills">
            <span class="ssp ji">
              吉星会聚：<b>{{ energyBalance.jiCount }}</b> 颗
              <small>({{ energyBalance.jiNames.join('、') || '无' }})</small>
            </span>
            <span class="ssp sha">
              凶煞冲破：<b>{{ energyBalance.shaCount }}</b> 颗
              <small>({{ energyBalance.shaNames.join('、') || '无' }})</small>
            </span>
          </div>
        </div>

        <!-- 格局透视 -->
        <div class="geju-detect-box">
          <div class="gdb-head">
            <span class="gdb-icon">🏛️</span>
            <h4 class="gdb-title">正统名空格局辨识</h4>
          </div>

          <div v-if="detectedPatterns.length" class="patterns-list">
            <div
              v-for="p in detectedPatterns"
              :key="p.name"
              class="pattern-card"
              :class="p.type"
            >
              <div class="pc-title-row">
                <b class="pc-name">{{ p.name }}</b>
                <span class="pc-badge" :class="p.type">{{ p.type === 'ji' ? '吉格名局' : '破合格局' }}</span>
              </div>
              <p class="pc-desc">{{ p.desc }}</p>
              <div class="pc-verse">
                <strong>古诀原赋：</strong>「{{ p.verse }}」
              </div>
            </div>
          </div>
          <div v-else class="empty-pattern">
            <p>此宫三方四正气机中和，无明显奇特大格，亦无偏枯凶格，属安稳持重之象。</p>
          </div>
        </div>

        <!-- 太微赋原注 -->
        <div class="taiwei-quote-box">
          <strong class="tq-title">《紫微斗数全书》考断：</strong>
          <p class="tq-text">
            「诸星在命，不可一概而论。吉星聚而见凶煞，破中有成；凶星集而逢吉化，险中得脱。
            今审此宫三方四正，宜审其旺衰动静，顺时而发。」
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import type { ZiweiChart } from '../lib/ziwei'

const props = defineProps<{
  zc: ZiweiChart
  initialFocus?: number | null
}>()

const focusPalaceIndex = ref<number>(
  props.initialFocus !== undefined && props.initialFocus !== null
    ? props.initialFocus
    : props.zc.mingIndex
)

function selectFocus(idx: number): void {
  focusPalaceIndex.value = idx
  sfx.chime(480, 0.22, 0.05)
}

const focusPalace = computed(() => props.zc.palaces[focusPalaceIndex.value] || props.zc.palaces[0]!)

// 三方四正宫位计算
const oppPalace = computed(() => props.zc.palaces[(focusPalaceIndex.value + 6) % 12]!)
const trine1Palace = computed(() => props.zc.palaces[(focusPalaceIndex.value + 4) % 12]!)
const trine2Palace = computed(() => props.zc.palaces[(focusPalaceIndex.value + 8) % 12]!)
const leftFlankPalace = computed(() => props.zc.palaces[(focusPalaceIndex.value + 11) % 12]!)
const rightFlankPalace = computed(() => props.zc.palaces[(focusPalaceIndex.value + 1) % 12]!)

function getMains(pal: typeof focusPalace.value): string[] {
  return pal.mains ? pal.mains.split(/\s+/).filter(Boolean) : []
}

function starTone(s: string): string {
  if (['擎羊', '陀罗', '火星', '铃星', '地空', '地劫'].some((x) => s.startsWith(x))) return 'tone-sha'
  if (['文昌', '文曲', '天魁', '天钺', '左辅', '右弼', '禄存'].some((x) => s.startsWith(x))) return 'tone-ji'
  return 'tone-neutral'
}

function getSihuaInPalace(pal: typeof focusPalace.value): string[] {
  const list: string[] = []
  const mains = getMains(pal)
  for (const [star, hua] of Object.entries(props.zc.siHua)) {
    if (mains.includes(star) || pal.extras.includes(star)) {
      list.push(`${star}${hua}`)
    }
  }
  return list
}

// 收集三方四正所有星曜
const sanfangStars = computed(() => {
  const mains: string[] = [
    ...getMains(focusPalace.value),
    ...getMains(oppPalace.value),
    ...getMains(trine1Palace.value),
    ...getMains(trine2Palace.value),
  ]
  const extras: string[] = [
    ...focusPalace.value.extras,
    ...oppPalace.value.extras,
    ...trine1Palace.value.extras,
    ...trine2Palace.value.extras,
  ]
  return { mains, extras, all: [...mains, ...extras] }
})

// 吉煞天平
const JI_STARS = ['文昌', '文曲', '左辅', '右弼', '天魁', '天钺', '禄存', '化禄', '化权', '化科']
const SHA_STARS = ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫', '化忌']

const energyBalance = computed(() => {
  const all = sanfangStars.value.all
  const jiNames: string[] = []
  const shaNames: string[] = []

  all.forEach((s) => {
    if (JI_STARS.some((k) => s.startsWith(k))) jiNames.push(s)
    if (SHA_STARS.some((k) => s.startsWith(k))) shaNames.push(s)
  })

  // 检查生年四化在三方四正的加成
  for (const [star, hua] of Object.entries(props.zc.siHua)) {
    if (all.includes(star)) {
      if (hua === '禄' || hua === '权' || hua === '科') jiNames.push(`${star}${hua}`)
      if (hua === '忌') shaNames.push(`${star}${hua}`)
    }
  }

  const jiCount = jiNames.length
  const shaCount = shaNames.length
  const total = jiCount + shaCount

  const ratio = total === 0 ? 50 : Math.round((jiCount / total) * 100)
  let level = 'neutral'
  let label = '吉煞均势'

  if (ratio >= 75) {
    level = 'high-ji'
    label = '吉星拱照 · 盛极'
  } else if (ratio >= 60) {
    level = 'mod-ji'
    label = '吉曜占优 · 顺畅'
  } else if (ratio <= 25) {
    level = 'high-sha'
    label = '众煞交冲 · 艰辛'
  } else if (ratio <= 40) {
    level = 'mod-sha'
    label = '煞曜略重 · 多劳'
  }

  return { ratio, jiCount, shaCount, jiNames, shaNames, level, label }
})

// 格局自动检定
interface PatternDef {
  name: string
  type: 'ji' | 'sha'
  desc: string
  verse: string
}

const detectedPatterns = computed<PatternDef[]>(() => {
  const list: PatternDef[] = []
  const fMains = getMains(focusPalace.value)
  const sfMains = sanfangStars.value.mains
  const sfExtras = sanfangStars.value.extras
  const gz = focusPalace.value.ganzhi.slice(1) // 地支

  // 1. 紫府同宫格：紫微天府同在寅或申宫坐命
  if (fMains.includes('紫微') && fMains.includes('天府') && (gz === '寅' || gz === '申')) {
    list.push({
      name: '紫府同宫格',
      type: 'ji',
      desc: '紫微帝座与天府国库同宫坐守，主福禄双全，器宇轩昂，出将入相之大格。',
      verse: '紫府同宫在寅申，一生福禄自超群。为人忠厚纯良质，衣锦还乡天下闻。',
    })
  }

  // 2. 杀破狼格：七杀、破军、贪狼三合会照
  if (sfMains.includes('七杀') && sfMains.includes('破军') && sfMains.includes('贪狼')) {
    list.push({
      name: '杀破狼格',
      type: 'ji',
      desc: '竹箩三曜会聚三方四正，主动荡变革、大开大阖，能破旧立新，成败轰轰烈烈。',
      verse: '七杀破军贪狼照，威震边疆开创高。风云际会立勋业，英雄独占领风骚。',
    })
  }

  // 3. 机月同梁格：天机、太阴、天同、天梁会合三方
  if (sfMains.includes('天机') && sfMains.includes('太阴') && sfMains.includes('天同') && sfMains.includes('天梁')) {
    list.push({
      name: '机月同梁格',
      type: 'ji',
      desc: '四曜清平入三方，主人品行端方，长于策划、幕僚、政务公职，名播四方。',
      verse: '机月同梁作吏人，随缘安分乐平生。文书公吏多称意，富贵清幽享太平。',
    })
  }

  // 4. 日照雷门格：太阳在卯宫
  if (fMains.includes('太阳') && gz === '卯') {
    list.push({
      name: '日照雷门格',
      type: 'ji',
      desc: '卯时初升之朝阳，如旭日东升，光芒万丈，主年轻得志，声名远扬。',
      verse: '太阳卯位贵堪夸，必作朝廷辅弼家。赫赫声威名大振，少年早发占荣华。',
    })
  }

  // 5. 月朗天门格：太阴在亥宫
  if (fMains.includes('太阴') && gz === '亥') {
    list.push({
      name: '月朗天门格',
      type: 'ji',
      desc: '太阴入亥宫入庙，如夜空满月，清辉皎洁，文章冠世，富贵清雅。',
      verse: '太阴入庙落天门，富贵清荣天下闻。翰墨文章超汉魏，功名早达拜明君。',
    })
  }

  // 6. 阳梁昌禄格：太阳、天梁、文昌、禄存在三方四正
  if (sfMains.includes('太阳') && sfMains.includes('天梁') && sfExtras.includes('文昌') && sfExtras.includes('禄存')) {
    list.push({
      name: '阳梁昌禄格',
      type: 'ji',
      desc: '考学与科举第一吉格，文星与官爵相辉映，必金榜题名、国家栋梁。',
      verse: '阳梁昌禄照文星，胪唱高魁天下惊。出仕必登三品位，朝廷鼎鼐重声名。',
    })
  }

  // 7. 左右夹命 / 昌曲夹命
  const lExt = leftFlankPalace.value.extras
  const rExt = rightFlankPalace.value.extras
  if (lExt.includes('左辅') && rExt.includes('右弼') || lExt.includes('右弼') && rExt.includes('左辅')) {
    list.push({
      name: '辅弼夹命格',
      type: 'ji',
      desc: '左辅右弼夹侍本宫，主一生多得贵人左提右挈，门客众多，呼风唤雨。',
      verse: '左右双双夹命宫，平生多获助携功。行藏自有知音客，笑傲风云处处通。',
    })
  }

  // 8. 羊陀夹忌（凶格）
  const lHasSha = lExt.includes('擎羊') || lExt.includes('陀罗')
  const rHasSha = rExt.includes('擎羊') || rExt.includes('陀罗')
  const baseHasJi = getSihuaInPalace(focusPalace.value).some((h) => h.includes('忌')) || focusPalace.value.extras.includes('化忌')
  if (lHasSha && rHasSha && baseHasJi) {
    list.push({
      name: '羊陀夹忌格',
      type: 'sha',
      desc: '擎羊与陀罗夹守化忌之宫，主左右夹攻，雪上加霜，百计难施，当以退为进守拙自持。',
      verse: '羊陀夹忌动危凶，动辄得咎祸灾重。莫向风波争进取，安居守道避牢笼。',
    })
  }

  return list
})
</script>

<style scoped>
.ziwei-sanfang-bench {
  margin: 1.6rem 0;
  padding: 1.4rem;
  background: var(--panel, #faf7ee);
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 3px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  font-family: var(--font-serif, "Songti SC", "Noto Serif SC", serif);
  color: var(--text, #1c1c1c);
}

.zsb-header {
  border-bottom: 1px solid var(--line, #e2d9c8);
  padding-bottom: 0.8rem;
  margin-bottom: 1rem;
}

.zh-title-group {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.4rem;
}

.zh-badge {
  font-size: 0.72rem;
  padding: 0.15rem 0.5rem;
  background: var(--vermilion, #8b2615);
  color: #fff;
  border-radius: 2px;
  letter-spacing: 0.05em;
}

.zh-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text, #1c1c1c);
}

.zh-sub {
  margin: 0;
  font-size: 0.85rem;
  color: var(--sub, #5c5549);
  line-height: 1.5;
}

/* 十二宫位选择条 */
.palace-selector-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin-bottom: 1.2rem;
  padding: 0.5rem;
  background: var(--panel-2, #f5efe3);
  border: 1px solid var(--line, #e5dccf);
  border-radius: 2px;
}

.ps-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--gold, #92400e);
}

.ps-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.pal-btn {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  padding: 0.25rem 0.5rem;
  font-size: 0.78rem;
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  cursor: pointer;
  color: var(--text, #2c2825);
  transition: all 0.15s ease;
}

.pal-btn:hover {
  border-color: var(--gold, #b45309);
  background: #fdfbf7;
}

.pal-btn.active {
  border-color: var(--vermilion, #8b2615);
  background: var(--vermilion, #8b2615);
  color: #ffffff;
  font-weight: 600;
}

.pal-btn.active .pal-gz,
.pal-btn.active .ming-mark {
  color: #fef08a;
}

.pal-gz {
  font-size: 0.7rem;
  color: var(--sub, #786f62);
}

.ming-mark {
  font-size: 0.65rem;
  padding: 0 0.2rem;
  background: var(--gold, #b45309);
  color: #fff;
  border-radius: 2px;
}

/* 主布局 */
.zsb-main-layout {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 1.2rem;
}

@media (max-width: 900px) {
  .zsb-main-layout {
    grid-template-columns: 1fr;
  }
}

/* 左侧四宫卡 */
.sf-matrix-col {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.sf-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.8rem;
}

@media (max-width: 600px) {
  .sf-grid {
    grid-template-columns: 1fr;
  }
}

.sf-card {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 0.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.sf-card.base-card {
  border-top: 3px solid var(--vermilion, #8b2615);
  background: #fffdfc;
}
.sf-card.opp-card {
  border-top: 3px solid #1e3a8a;
  background: #f8faff;
}
.sf-card.trine-card {
  border-top: 3px solid #047857;
  background: #f8fcf9;
}

.sfc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  border-bottom: 1px dotted var(--line, #e2d9c8);
  padding-bottom: 0.35rem;
}

.sfc-tag {
  font-size: 0.7rem;
  font-weight: 600;
}
.sfc-tag.base { color: var(--vermilion, #8b2615); }
.sfc-tag.opp { color: #1e3a8a; }
.sfc-tag.trine { color: #047857; }

.sfc-name {
  font-size: 0.95rem;
}

.sfc-gz {
  font-size: 0.75rem;
  color: var(--sub, #786f62);
}

.sfc-stars {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.78rem;
}

.mains-row, .extras-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.star-label {
  color: var(--sub, #786f62);
  font-size: 0.72rem;
}

.star-pill {
  padding: 0.05rem 0.3rem;
  border-radius: 2px;
  font-size: 0.75rem;
}

.star-pill.main {
  background: #fef3c7;
  color: #92400e;
  font-weight: bold;
}

.star-pill.tone-ji {
  background: #d1fae5;
  color: #065f46;
}

.star-pill.tone-sha {
  background: #fee2e2;
  color: #991b1b;
  border: 1px dashed #f87171;
}

.star-pill.tone-neutral {
  background: var(--panel-2, #f3ece0);
  color: var(--text, #2c2825);
}

.empty-star {
  color: var(--sub, #9ca3af);
  font-size: 0.72rem;
  font-style: italic;
}

.sfc-sihua {
  font-size: 0.72rem;
  color: var(--sub, #6b6356);
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.sihua-badge {
  padding: 0.05rem 0.3rem;
  background: var(--gold, #b45309);
  color: #fff;
  border-radius: 2px;
  font-size: 0.7rem;
}

.flank-strip {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 0.8rem;
  background: #ffffff;
  border: 1px dashed var(--line, #d8cbbe);
  border-radius: 2px;
  font-size: 0.78rem;
}

.fs-title {
  color: var(--gold, #92400e);
  font-weight: 600;
  white-space: nowrap;
}

.fs-box {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--text, #3a342e);
  flex-wrap: wrap;
}

.fs-divider {
  color: var(--sub, #9ca3af);
  font-size: 0.7rem;
}

/* 右侧吉煞天平与格局透视 */
.sf-verdict-col {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.energy-gauge-box {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 1rem;
}

.egb-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.8rem;
}

.egb-title {
  font-size: 0.95rem;
  font-weight: 600;
}

.egb-score {
  font-size: 0.75rem;
  padding: 0.15rem 0.45rem;
  border-radius: 2px;
  font-weight: bold;
}
.egb-score.high-ji { background: #d1fae5; color: #065f46; }
.egb-score.mod-ji { background: #ecfdf5; color: #047857; }
.egb-score.neutral { background: #f3f4f6; color: #4b5563; }
.egb-score.mod-sha { background: #fff1f2; color: #be123c; }
.egb-score.high-sha { background: #ffe4e6; color: #9f1239; }

.gauge-track-wrap {
  margin-bottom: 0.8rem;
}

.gauge-track {
  position: relative;
  height: 10px;
  background: var(--panel-2, #eee7da);
  border-radius: 5px;
  overflow: hidden;
}

.gauge-fill {
  height: 100%;
  transition: width 0.3s ease;
}
.gauge-fill.high-ji { background: linear-gradient(90deg, #10b981, #059669); }
.gauge-fill.mod-ji { background: #34d399; }
.gauge-fill.neutral { background: var(--gold, #b45309); }
.gauge-fill.mod-sha { background: #f87171; }
.gauge-fill.high-sha { background: linear-gradient(90deg, #ef4444, #b91c1c); }

.gauge-center-line {
  position: absolute;
  top: 0;
  left: 50%;
  width: 2px;
  height: 100%;
  background: #ffffff;
  opacity: 0.8;
}

.gauge-labels {
  display: flex;
  justify-content: space-between;
  font-size: 0.7rem;
  color: var(--sub, #786f62);
  margin-top: 4px;
}

.star-summary-pills {
  display: flex;
  gap: 0.6rem;
  font-size: 0.78rem;
}

.ssp {
  padding: 0.35rem 0.5rem;
  border-radius: 2px;
  flex: 1;
}
.ssp.ji { background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; }
.ssp.sha { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }

/* 格局列表 */
.geju-detect-box {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 1rem;
}

.gdb-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.8rem;
}

.gdb-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
}

.patterns-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.pattern-card {
  border: 1px solid var(--line, #e5dccf);
  padding: 0.7rem;
  border-radius: 2px;
}

.pattern-card.ji {
  border-left: 3px solid var(--gold, #b45309);
  background: #fffdfa;
}
.pattern-card.sha {
  border-left: 3px solid var(--vermilion, #b91c1c);
  background: #fdf8f8;
}

.pc-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.3rem;
}

.pc-name {
  font-size: 0.9rem;
}

.pc-badge {
  font-size: 0.68rem;
  padding: 0.05rem 0.3rem;
  border-radius: 2px;
}
.pc-badge.ji { background: #fef3c7; color: #92400e; }
.pc-badge.sha { background: #fee2e2; color: #991b1b; }

.pc-desc {
  margin: 0 0 0.35rem 0;
  font-size: 0.8rem;
  line-height: 1.5;
  color: var(--text, #2c2825);
}

.pc-verse {
  font-size: 0.75rem;
  font-style: italic;
  color: var(--sub, #6b6356);
  border-top: 1px dotted var(--line, #e2d9c8);
  padding-top: 0.3rem;
}

.empty-pattern {
  font-size: 0.8rem;
  color: var(--sub, #786f62);
  line-height: 1.5;
}

/* 太微赋原注 */
.taiwei-quote-box {
  background: var(--panel-2, #faf6ee);
  border: 1px dashed var(--line, #d4c5b3);
  padding: 0.8rem;
  border-radius: 2px;
}

.tq-title {
  font-size: 0.8rem;
  color: var(--gold, #92400e);
}

.tq-text {
  margin: 0.3rem 0 0 0;
  font-size: 0.78rem;
  line-height: 1.55;
  color: var(--text, #3a342e);
}
</style>
