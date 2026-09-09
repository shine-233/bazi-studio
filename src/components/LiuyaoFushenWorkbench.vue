<template>
  <div class="liuyao-fushen-workbench" aria-label="六爻飞伏神机与进退吉凶透析仪">
    <!-- 顶栏标题与金石辞章 -->
    <div class="fw-header">
      <div class="fwh-title-group">
        <span class="fwh-badge font-mono">京房易律 · 飞伏机括</span>
        <h3 class="fwh-title">六爻飞伏神机与进退吉凶透析仪</h3>
      </div>
      <p class="fwh-sub">
        《黄金策》云：「伏无提挈绝难起，飞不推开岂得伸。」
        本卦六爻为显露于世之「飞神」，本宫首卦六爻为隐伏于地之「伏神」。
        凡卦中用神不现，必潜于本宫纯卦地脉之下。观飞伏之生克，即知隐情之休咎；察动爻之进退，即定事体之终始。
      </p>
    </div>

    <!-- 用神快捷检索与飞伏定位透镜 -->
    <div class="fw-yongshen-deck">
      <div class="fw-yd-label">
        <span class="font-mono text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">用神透镜</span>
        <span class="fw-yd-hint">点选事由六亲，全盘透视隐伏之所：</span>
      </div>
      <div class="fw-yd-chips">
        <button
          v-for="item in YONGSHEN_CATEGORIES"
          :key="item.liuqin"
          class="fw-yd-chip"
          :class="{ active: selectedLiuqin === item.liuqin }"
          @click="selectLiuqin(item.liuqin)"
        >
          <span class="chip-name">{{ item.liuqin }}</span>
          <span class="chip-target font-mono text-xs">{{ item.label }}</span>
          <span
            class="chip-status"
            :class="getYongshenStatus(item.liuqin).type"
          >
            {{ getYongshenStatus(item.liuqin).text }}
          </span>
        </button>
      </div>
    </div>

    <!-- 飞伏六爻对照大沙盘 -->
    <div class="fw-grid-bench">
      <!-- 爻位行列表 (由上爻至初爻自上而下排列，符合直觉阅读) -->
      <div class="fw-lines-column">
        <div
          v-for="row in displayedRows"
          :key="row.pos"
          class="fw-line-row"
          :class="{
            selected: activePos === row.pos,
            highlighted: isRowHighlighted(row),
            moving: row.fei.moving,
          }"
          @click="setActivePos(row.pos)"
        >
          <!-- 爻位标记与六兽 -->
          <div class="fw-cell-meta">
            <span class="fw-beast">{{ row.fei.beast }}</span>
            <span class="fw-pos-num font-mono">爻{{ row.pos }}</span>
            <span v-if="row.fei.shiYing" class="fw-shiying-tag" :class="row.fei.shiYing">
              {{ row.fei.shiYing }}
            </span>
          </div>

          <!-- 左：本卦飞神 -->
          <div class="fw-cell-fei">
            <div class="cell-head">
              <span class="role-tag fei-tag font-mono">飞神</span>
              <span class="liuqin-name" :class="'el-' + row.fei.element">{{ row.fei.liuqin }}</span>
              <span class="najia font-mono">{{ row.fei.najia }}</span>
              <span class="wuxing-badge" :class="'el-' + row.fei.element">{{ row.fei.element }}</span>
            </div>
            <div class="cell-line-graphic">
              <!-- 阳爻 / 阴爻 / 动爻标识 -->
              <div class="yao-bar" :class="[row.fei.bit === 1 ? 'yang' : 'yin', { moving: row.fei.moving }]">
                <div v-if="row.fei.bit === 1" class="yang-line"></div>
                <div v-else class="yin-line">
                  <span class="yin-seg"></span>
                  <span class="yin-gap"></span>
                  <span class="yin-seg"></span>
                </div>
                <span v-if="row.fei.mark" class="moving-mark">{{ row.fei.mark }}</span>
              </div>
            </div>
          </div>

          <!-- 中：生克机括指示枢纽 -->
          <div class="fw-cell-pivot">
            <div class="pivot-badge" :class="row.relation.grade">
              <span class="pivot-arrow font-mono">{{ row.relation.arrow }}</span>
              <span class="pivot-text">{{ row.relation.label }}</span>
            </div>
          </div>

          <!-- 右：本宫首卦伏神 -->
          <div class="fw-cell-fu" :class="{ 'is-missing': row.isMissingInFei }">
            <div class="cell-head">
              <span class="role-tag fu-tag font-mono">伏神</span>
              <span class="liuqin-name" :class="'el-' + row.fu.element">{{ row.fu.liuqin }}</span>
              <span class="najia font-mono">{{ row.fu.najia }}</span>
              <span class="wuxing-badge" :class="'el-' + row.fu.element">{{ row.fu.element }}</span>
              <span v-if="row.isMissingInFei" class="missing-tag">卦中所缺</span>
            </div>
            <div class="cell-fu-desc">
              <span class="text-xs text-stone-500 dark:text-stone-400">
                源自本宫首卦《{{ pureGuaName }}》第{{ row.pos }}爻
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- 选中爻位深度剖析机栝沙盘 -->
      <div v-if="activeRow" class="fw-detail-panel">
        <div class="fwd-head">
          <div class="fwd-title-box">
            <span class="fwd-badge font-mono">爻位透析 · 爻{{ activeRow.pos }}</span>
            <h4 class="fwd-title">
              飞神【{{ activeRow.fei.liuqin }}{{ activeRow.fei.najia }}】临伏神【{{ activeRow.fu.liuqin }}{{ activeRow.fu.najia }}】
            </h4>
          </div>
          <span class="fwd-relation-badge" :class="activeRow.relation.grade">
            {{ activeRow.relation.fullLabel }}
          </span>
        </div>

        <div class="fwd-body">
          <!-- 经典生克考按 -->
          <div class="fwd-card">
            <h5 class="fwd-sub-title">《黄金策·卜筮正宗》飞伏微言</h5>
            <p class="fwd-canon-text">{{ activeRow.relation.canon }}</p>
            <div class="fwd-explain-text">
              {{ activeRow.relation.analysis }}
            </div>
          </div>

          <!-- 出伏与应期条陈 -->
          <div class="fwd-card">
            <h5 class="fwd-sub-title">伏神出伏显用条陈</h5>
            <ul class="fwd-condition-list">
              <li
                v-for="(cond, idx) in activeRow.chufuConditions"
                :key="idx"
                class="fwd-condition-item"
                :class="{ met: cond.isMet }"
              >
                <span class="cond-dot" :class="{ active: cond.isMet }"></span>
                <span class="cond-title">{{ cond.title }}：</span>
                <span class="cond-detail">{{ cond.detail }}</span>
                <span v-if="cond.isMet" class="cond-status-tag font-mono">当下应验</span>
              </li>
            </ul>
          </div>

          <!-- 动爻化进退神与化回头生克（若该爻发动） -->
          <div v-if="activeRow.fei.moving" class="fwd-card moving-card">
            <h5 class="fwd-sub-title">动爻变化 · 进神/退神/回头生克透视</h5>
            <div class="fwd-moving-content">
              <div class="fwd-moving-grid">
                <div class="fwd-mg-item">
                  <span class="fwd-mg-label">本位动爻：</span>
                  <b class="font-mono">{{ activeRow.fei.najia }} ({{ activeRow.fei.element }})</b>
                </div>
                <div class="fwd-mg-arrow font-mono">➔ 化出</div>
                <div class="fwd-mg-item">
                  <span class="fwd-mg-label">变卦爻支：</span>
                  <b class="font-mono">{{ activeRow.changedNajia }} ({{ activeRow.changedElement }})</b>
                </div>
              </div>
              <div class="fwd-jin-tui-box" :class="activeRow.jinTui.tone">
                <div class="jintui-tag font-mono">{{ activeRow.jinTui.label }}</div>
                <p class="jintui-text">{{ activeRow.jinTui.desc }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部古经辑要 -->
    <div class="fw-footer-note">
      <blockquote class="fw-quote">
        《增删卜易》曰：「伏神得长生、得飞神生之、得日辰月建生扶者，皆出伏有力之象。若逢飞神克制、休囚无气、入墓落空者，虽伏犹无。占得伏神，须详玩飞神与日辰之刑冲克害，乃得应期玄机。」
      </blockquote>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import type { LiuYaoChart, Element } from '../lib/liuyao'
import {
  TRIGRAMS,
  TRI_BITS,
  install,
  type Trigram,
} from '../lib/liuyaoExtra'

const props = defineProps<{
  chart: LiuYaoChart
  dayGan: string
  dayZhi: string
  monthZhi: string
}>()

// 常用用神检索分类
const YONGSHEN_CATEGORIES = [
  { liuqin: '妻财', label: '财帛 · 营谋 · 妻妾' },
  { liuqin: '官鬼', label: '功名 · 职权 · 患难' },
  { liuqin: '父母', label: '文书 · 舟车 · 尊长' },
  { liuqin: '子孙', label: '福禄 · 医药 · 晚嗣' },
  { liuqin: '兄弟', label: '交朋 · 竞争 · 劫财' },
]

const selectedLiuqin = ref<string>('妻财')
const activePos = ref<number>(1)

// 本宫纯卦 (八纯卦首卦)
const palaceTrigram = computed<Trigram>(() => {
  const g = props.chart.palace.replace('宫', '') as Trigram
  return TRIGRAMS.includes(g) ? g : '乾'
})

const pureGuaName = computed(() => {
  const triMap: Record<Trigram, string> = {
    乾: '乾为天', 坤: '坤为地', 震: '震为雷', 巽: '巽为风',
    坎: '坎为水', 离: '离为火', 艮: '艮为山', 兑: '兑为泽',
  }
  return triMap[palaceTrigram.value] || `${palaceTrigram.value}纯卦`
})

// 装配首卦伏神六爻
const pureInstalled = computed(() => {
  const bits = TRI_BITS[palaceTrigram.value] + TRI_BITS[palaceTrigram.value]
  return install(bits, props.dayGan)
})

// 地支六冲
const CHONG_MAP: Record<string, string> = {
  子: '午', 午: '子', 丑: '未', 未: '丑',
  寅: '申', 申: '寅', 卯: '酉', 酉: '卯',
  辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
}

// 五行生克函数
const E_SHENG: Record<Element, Element> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const E_KE: Record<Element, Element> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' }

interface FeiFuRelation {
  grade: 'great' | 'good' | 'neutral' | 'leak' | 'bad'
  arrow: string
  label: string
  fullLabel: string
  canon: string
  analysis: string
}

function judgeFeiFu(feiEl: Element, fuEl: Element, feiLiuqin: string, fuLiuqin: string): FeiFuRelation {
  if (E_SHENG[feiEl] === fuEl) {
    return {
      grade: 'great',
      arrow: '飞 ➔ 生 ➔ 伏',
      label: '飞生伏 · 得长生',
      fullLabel: '飞来生伏得长生（大吉）',
      canon: '《黄金策》云：「飞来生伏得长生，凡事易遂，自有贵人相助，隐伏之财官如萌芽得甘雨。」',
      analysis: `飞神【${feiLiuqin}·${feiEl}】主动滋生伏神【${fuLiuqin}·${fuEl}】。伏神虽居卦下，但有飞神如父母般持续生助护佑，出伏易如反掌，吉庆昭然。`,
    }
  }
  if (E_KE[fuEl] === feiEl) {
    return {
      grade: 'good',
      arrow: '伏 ➔ 克 ➔ 飞',
      label: '伏克飞 · 出暴冲关',
      fullLabel: '伏克飞神为出暴（中吉）',
      canon: '《火珠林》云：「伏克飞神为出暴，冲开羁绊见光明。伏神有力破关锁，反客为主遂心亨。」',
      analysis: `伏神【${fuLiuqin}·${fuEl}】反克压在头顶的飞神【${feiLiuqin}·${feiEl}】。伏神内蕴刚强，有破土拔节之势，主虽受压制却能凭借自身硬实力强行突破，出伏立威。`,
    }
  }
  if (feiEl === fuEl) {
    return {
      grade: 'neutral',
      arrow: '飞 ⇋ 伏',
      label: '比和 · 同气合伴',
      fullLabel: '飞伏比和为合伴（平吉）',
      canon: '《断易天机》云：「飞伏比和气数通，同根同体自相容。虽然隐匿非凶咎，待得时来运自丰。」',
      analysis: `飞神与伏神同属【${feiEl}】，五行比肩同气。飞伏并无排斥羁绊，互相牵引照应，平顺安和，出伏需待月日引拔。`,
    }
  }
  if (E_SHENG[fuEl] === feiEl) {
    return {
      grade: 'leak',
      arrow: '伏 ➔ 泄 ➔ 飞',
      label: '伏生飞 · 盗气耗竭',
      fullLabel: '伏去生飞名泄气（滞耗）',
      canon: '《卜筮正宗》云：「伏去生飞名泄气，元神暗耗事多愆。劳碌千般空费力，终朝抱恨难周全。」',
      analysis: `伏神【${fuLiuqin}·${fuEl}】生助飞神【${feiLiuqin}·${feiEl}】，伏神自身元神被上方飞神源源不断盗泄耗散。即便出伏，也多主精力财力被对方消耗拖累，事倍功半。`,
    }
  }
  return {
    grade: 'bad',
    arrow: '飞 ➔ 克 ➔ 伏',
    label: '飞克伏 · 压制难出',
    fullLabel: '飞来克伏受压制（大阻）',
    canon: '《洞微赋》云：「飞来克伏受重伤，泰山压顶步难量。若非日辰破飞位，伏神终古卧寒芒。」',
    analysis: `飞神【${feiLiuqin}·${feiEl}】当头克伐伏神【${fuLiuqin}·${fuEl}】。如泰山压顶，伏神受制极深，若无日辰月建冲克飞神或生旺伏神，此隐伏之事断难伸展。`,
  }
}

// 变爻计算与进退神
function checkJinTui(currZhi: string, nextZhi: string, currEl: Element, nextEl: Element) {
  // 进神配对
  const JIN_PAIRS: Record<string, string> = {
    亥: '子', 寅: '卯', 巳: '午', 申: '酉',
    丑: '辰', 辰: '未', 未: '戌', 戌: '丑',
  }
  // 退神配对
  const TUI_PAIRS: Record<string, string> = {
    子: '亥', 卯: '寅', 午: '巳', 酉: '申',
    辰: '丑', 未: '辰', 戌: '未', 丑: '戌',
  }

  if (JIN_PAIRS[currZhi] === nextZhi) {
    return {
      label: '化进神（气势倍增 · 吉凶远大）',
      tone: 'tone-emerald',
      desc: `《增删卜易》云：「进神者，如春木之滋荣，凡谋吉事更吉，凶事更凶。」爻由${currZhi}进而为${nextZhi}，动力绵绵不绝，事体日趋宏阔。`,
    }
  }
  if (TUI_PAIRS[currZhi] === nextZhi) {
    return {
      label: '化退神（气力衰竭 · 虎头蛇尾）',
      tone: 'tone-rose',
      desc: `《增删卜易》云：「退神者，如秋木之凋零，吉事变迟滞，凶事渐消沉。」爻由${currZhi}退而为${nextZhi}，后续乏力，有头无尾。`,
    }
  }
  if (E_SHENG[nextEl] === currEl) {
    return {
      label: '化回头生（源源助力 · 绝处逢生）',
      tone: 'tone-emerald',
      desc: `变爻【${nextZhi}·${nextEl}】回头生本爻【${currZhi}·${currEl}】。动爻化出救星，凡有所图，中途必有自发之奥援增益，绝处逢春。`,
    }
  }
  if (E_KE[nextEl] === currEl) {
    return {
      label: '化回头克（自食其果 · 动招祸衅）',
      tone: 'tone-rose',
      desc: `变爻【${nextZhi}·${nextEl}】回头克本爻【${currZhi}·${currEl}】。动而惹祸，自遭反噬。若为用神，切忌轻举妄动，以守静为安。`,
    }
  }
  if (CHONG_MAP[currZhi] === nextZhi) {
    return {
      label: '动化相冲（反吟反复 · 动荡难安）',
      tone: 'tone-amber',
      desc: `本爻与变爻【${currZhi}冲${nextZhi}】，动化反吟。事态翻覆多变，去而复来，反侧不安。`,
    }
  }
  return {
    label: '变卦化支（寻常流转）',
    tone: 'tone-stone',
    desc: `本爻由${currZhi}化为${nextZhi}，不入进退神格局，照常论生克旺衰。`,
  }
}

// 逐爻飞伏全览整合结构
const allRows = computed(() => {
  const chartLines = props.chart.lines
  const pureYaos = pureInstalled.value.yaos

  return chartLines.map((feiLine, idx) => {
    const pos = feiLine.pos
    const fuLine = pureYaos[idx]!
    const feiEl = feiLine.element
    const fuEl = fuLine.element
    const isMissingInFei = !chartLines.some((l) => l.liuqin === fuLine.liuqin)

    const relation = judgeFeiFu(feiEl, fuEl, feiLine.liuqin, fuLine.liuqin)

    // 变爻判定
    let changedNajia = '—'
    let changedElement: Element = feiEl
    let jinTui = {
      label: '静爻守中',
      tone: 'tone-stone',
      desc: '此爻安静不发，以静守本分，不涉化进化退。',
    }

    if (feiLine.moving && props.chart.changedName) {
      // 变卦六爻
      const nb = chartLines.map((l) => (l.moving ? (l.bit === 1 ? 0 : 1) : l.bit))
      const changedInst = install(nb.join(''), props.dayGan)
      const cy = changedInst.yaos[idx]!
      changedNajia = cy.najia
      changedElement = cy.element
      jinTui = checkJinTui(feiLine.najia[1]!, cy.najia[1]!, feiEl, changedElement)
    }

    // 出伏条陈
    const feiZhi = feiLine.najia[1]!
    const fuZhi = fuLine.najia[1]!
    const xunkong = props.chart.xunkong

    const feiIsKong = xunkong.includes(feiZhi)
    const fuIsKong = xunkong.includes(fuZhi)
    const dayChongFei = CHONG_MAP[props.dayZhi] === feiZhi
    const monthChongFei = CHONG_MAP[props.monthZhi] === feiZhi
    const fuLinYueRi = fuZhi === props.monthZhi || fuZhi === props.dayZhi

    const chufuConditions = [
      {
        title: '日辰冲克飞神',
        detail: `日辰【${props.dayZhi}】若冲破飞神【${feiZhi}】，则飞神被冲开，伏神脱困而出。`,
        isMet: dayChongFei,
      },
      {
        title: '月建冲破飞神',
        detail: `月令提纲【${props.monthZhi}】若逢冲飞神【${feiZhi}】，则飞神失权，压不住伏神。`,
        isMet: monthChongFei,
      },
      {
        title: '飞神逢空亡',
        detail: `飞神【${feiZhi}】若入旬空（${xunkong.join('、')}），虚无其位，伏神自然破土显形。`,
        isMet: feiIsKong,
      },
      {
        title: '伏神临日辰月建',
        detail: `伏神【${fuZhi}】得月令或日辰值班提拔，地气极其旺相，逢生即可破局。`,
        isMet: fuLinYueRi,
      },
      {
        title: '伏神出空避忌',
        detail: `伏神若值旬空，须候出空之日或逢日辰冲起（冲空为实）方得成事。`,
        isMet: !fuIsKong,
      },
    ]

    return {
      pos,
      fei: feiLine,
      fu: fuLine,
      isMissingInFei,
      relation,
      changedNajia,
      changedElement,
      jinTui,
      chufuConditions,
    }
  })
})

// 展示排列：从上爻（第6爻）到初爻（第1爻）倒序
const displayedRows = computed(() => {
  return [...allRows.value].reverse()
})

const activeRow = computed(() => {
  return allRows.value.find((r) => r.pos === activePos.value) ?? allRows.value[0]
})

function setActivePos(pos: number) {
  activePos.value = pos
  sfx.flip(0.04)
}

function selectLiuqin(lq: string) {
  selectedLiuqin.value = lq
  sfx.blip()
  // 智能寻找该六亲在飞神或伏神中的位置并聚焦
  const feiHit = allRows.value.find((r) => r.fei.liuqin === lq)
  if (feiHit) {
    activePos.value = feiHit.pos
  } else {
    const fuHit = allRows.value.find((r) => r.fu.liuqin === lq)
    if (fuHit) {
      activePos.value = fuHit.pos
    }
  }
}

function getYongshenStatus(lq: string) {
  const inFei = props.chart.lines.some((l) => l.liuqin === lq)
  if (inFei) {
    return { type: 'present', text: '本卦现' }
  }
  const inFu = pureInstalled.value.yaos.some((y) => y.liuqin === lq)
  if (inFu) {
    return { type: 'hidden', text: '潜伏神' }
  }
  return { type: 'absent', text: '未载' }
}

function isRowHighlighted(row: (typeof allRows.value)[0]) {
  return row.fei.liuqin === selectedLiuqin.value || row.fu.liuqin === selectedLiuqin.value
}
</script>

<style scoped>
.liuyao-fushen-workbench {
  margin: 2rem 0;
  padding: 1.75rem 1.5rem;
  background: var(--bg-paper, #faf7ee);
  border: 1px solid var(--border-stone, #dcd5c2);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  color: var(--text-ink, #1c1917);
  font-family: var(--font-serif, "Noto Serif SC", "Songti SC", "SimSun", serif);
  box-sizing: border-box;
}

:global(.dark) .liuyao-fushen-workbench {
  background: #141210;
  border-color: #2c2723;
  color: #f5f5f4;
}

/* 顶栏 */
.fw-header {
  margin-bottom: 1.5rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--border-stone, #e7e2d4);
}
:global(.dark) .fw-header {
  border-bottom-color: #2c2723;
}
.fwh-title-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.fwh-badge {
  font-size: 0.7rem;
  letter-spacing: 0.15em;
  padding: 0.2rem 0.6rem;
  background: rgba(153, 27, 27, 0.08);
  color: #991b1b;
  border: 1px solid rgba(153, 27, 27, 0.25);
}
:global(.dark) .fwh-badge {
  background: rgba(220, 38, 38, 0.15);
  color: #f87171;
  border-color: rgba(220, 38, 38, 0.3);
}
.fwh-title {
  font-size: 1.35rem;
  font-weight: 500;
  margin: 0;
  letter-spacing: 0.05em;
}
.fwh-sub {
  font-size: 0.88rem;
  line-height: 1.65;
  color: #57534e;
  margin: 0;
}
:global(.dark) .fwh-sub {
  color: #a8a29e;
}

/* 用神透镜栏 */
.fw-yongshen-deck {
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--border-stone, #e7e2d4);
  padding: 0.85rem 1rem;
  margin-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
:global(.dark) .fw-yongshen-deck {
  background: rgba(255, 255, 255, 0.02);
  border-color: #2c2723;
}
.fw-yd-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.82rem;
}
.fw-yd-hint {
  color: #78716c;
  font-size: 0.82rem;
}
:global(.dark) .fw-yd-hint {
  color: #a8a29e;
}
.fw-yd-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.fw-yd-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.75rem;
  background: #ffffff;
  border: 1px solid #dcd5c2;
  cursor: pointer;
  font-family: inherit;
  color: inherit;
  transition: all 0.15s ease;
  font-size: 0.85rem;
}
:global(.dark) .fw-yd-chip {
  background: #1c1917;
  border-color: #38322c;
}
.fw-yd-chip:hover {
  border-color: #991b1b;
}
.fw-yd-chip.active {
  background: #991b1b;
  color: #ffffff;
  border-color: #991b1b;
}
.chip-name {
  font-weight: 600;
}
.chip-target {
  opacity: 0.85;
}
.chip-status {
  font-size: 0.68rem;
  padding: 0.1rem 0.35rem;
  border-radius: 2px;
}
.chip-status.present {
  background: rgba(16, 185, 129, 0.15);
  color: #065f46;
}
.chip-status.hidden {
  background: rgba(217, 119, 6, 0.18);
  color: #92400e;
  font-weight: 600;
}
.fw-yd-chip.active .chip-status.present,
.fw-yd-chip.active .chip-status.hidden {
  background: rgba(255, 255, 255, 0.25);
  color: #ffffff;
}

/* 飞伏对照主布局 */
.fw-grid-bench {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 1.25rem;
}
@media (max-width: 900px) {
  .fw-grid-bench {
    grid-template-columns: 1fr;
  }
}

/* 爻位柱 */
.fw-lines-column {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.fw-line-row {
  display: grid;
  grid-template-columns: 80px 1.4fr 1.3fr 1.6fr;
  align-items: center;
  padding: 0.65rem 0.75rem;
  background: #ffffff;
  border: 1px solid #e7e2d4;
  cursor: pointer;
  transition: all 0.15s ease;
  position: relative;
}
:global(.dark) .fw-line-row {
  background: #1a1715;
  border-color: #2c2723;
}
.fw-line-row:hover {
  border-color: #b45309;
  background: rgba(180, 83, 9, 0.02);
}
.fw-line-row.selected {
  border-color: #991b1b;
  box-shadow: 0 0 0 1px #991b1b;
  background: rgba(153, 27, 27, 0.03);
}
.fw-line-row.highlighted {
  border-left: 3px solid #b45309;
}
.fw-line-row.moving {
  border-right: 3px solid #dc2626;
}

/* 单元格通用样式 */
.fw-cell-meta {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  font-size: 0.75rem;
}
.fw-beast {
  font-size: 0.75rem;
  color: #78716c;
}
:global(.dark) .fw-beast {
  color: #a8a29e;
}
.fw-pos-num {
  font-weight: 600;
  color: #44403c;
}
:global(.dark) .fw-pos-num {
  color: #d6d3d1;
}
.fw-shiying-tag {
  display: inline-block;
  font-size: 0.65rem;
  padding: 0.05rem 0.3rem;
  width: fit-content;
  border-radius: 2px;
}
.fw-shiying-tag.世 {
  background: #991b1b;
  color: #fff;
}
.fw-shiying-tag.应 {
  background: #2563eb;
  color: #fff;
}

.cell-head {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.82rem;
  margin-bottom: 0.2rem;
}
.role-tag {
  font-size: 0.65rem;
  padding: 0.05rem 0.25rem;
  border: 1px solid currentColor;
}
.role-tag.fei-tag {
  color: #991b1b;
  border-color: rgba(153, 27, 27, 0.3);
}
.role-tag.fu-tag {
  color: #b45309;
  border-color: rgba(180, 83, 9, 0.3);
}
.liuqin-name {
  font-weight: 600;
}
.najia {
  color: #57534e;
}
:global(.dark) .najia {
  color: #a8a29e;
}
.wuxing-badge {
  font-size: 0.68rem;
  padding: 0.05rem 0.25rem;
  border-radius: 2px;
}
.el-金 { color: #d97706; background: rgba(217, 119, 6, 0.1); }
.el-木 { color: #16a34a; background: rgba(22, 163, 74, 0.1); }
.el-水 { color: #0284c7; background: rgba(2, 132, 199, 0.1); }
.el-火 { color: #dc2626; background: rgba(220, 38, 38, 0.1); }
.el-土 { color: #854d0e; background: rgba(133, 77, 14, 0.1); }

/* 爻线图形 */
.cell-line-graphic {
  width: 100%;
}
.yao-bar {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  height: 10px;
}
.yang-line {
  height: 6px;
  width: 100%;
  background: #1c1917;
}
:global(.dark) .yang-line {
  background: #e7e5e4;
}
.yin-line {
  display: flex;
  width: 100%;
  gap: 6px;
}
.yin-seg {
  height: 6px;
  flex: 1;
  background: #1c1917;
}
:global(.dark) .yin-seg {
  background: #e7e5e4;
}
.yin-gap {
  width: 12px;
}
.moving-mark {
  font-size: 0.8rem;
  font-weight: 700;
  color: #dc2626;
  line-height: 1;
}

/* 枢纽生克 */
.fw-cell-pivot {
  display: flex;
  justify-content: center;
  align-items: center;
}
.pivot-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.25rem 0.5rem;
  border-radius: 2px;
  font-size: 0.72rem;
  text-align: center;
  border: 1px solid transparent;
}
.pivot-arrow {
  font-size: 0.68rem;
  opacity: 0.8;
}
.pivot-badge.great {
  background: rgba(16, 185, 129, 0.12);
  color: #065f46;
  border-color: rgba(16, 185, 129, 0.3);
}
:global(.dark) .pivot-badge.great {
  color: #34d399;
}
.pivot-badge.good {
  background: rgba(217, 119, 6, 0.12);
  color: #92400e;
  border-color: rgba(217, 119, 6, 0.3);
}
:global(.dark) .pivot-badge.good {
  color: #fbbf24;
}
.pivot-badge.neutral {
  background: rgba(120, 113, 108, 0.1);
  color: #57534e;
}
:global(.dark) .pivot-badge.neutral {
  color: #a8a29e;
}
.pivot-badge.leak {
  background: rgba(249, 115, 22, 0.12);
  color: #c2410c;
  border-color: rgba(249, 115, 22, 0.3);
}
:global(.dark) .pivot-badge.leak {
  color: #fb923c;
}
.pivot-badge.bad {
  background: rgba(220, 38, 38, 0.12);
  color: #991b1b;
  border-color: rgba(220, 38, 38, 0.3);
}
:global(.dark) .pivot-badge.bad {
  color: #f87171;
}

/* 伏神格 */
.fw-cell-fu {
  padding-left: 0.5rem;
  border-left: 1px dashed #e7e2d4;
}
:global(.dark) .fw-cell-fu {
  border-left-color: #2c2723;
}
.fw-cell-fu.is-missing {
  background: rgba(180, 83, 9, 0.04);
}
.missing-tag {
  font-size: 0.65rem;
  background: #b45309;
  color: #ffffff;
  padding: 0.05rem 0.3rem;
  border-radius: 2px;
}

/* 侧边深度剖析卡 */
.fw-detail-panel {
  background: #ffffff;
  border: 1px solid #dcd5c2;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}
:global(.dark) .fw-detail-panel {
  background: #1a1715;
  border-color: #2c2723;
}
.fwd-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 1px solid #e7e2d4;
  padding-bottom: 0.75rem;
}
:global(.dark) .fwd-head {
  border-bottom-color: #2c2723;
}
.fwd-badge {
  font-size: 0.68rem;
  color: #78716c;
}
.fwd-title {
  margin: 0.25rem 0 0;
  font-size: 1.05rem;
  font-weight: 500;
}
.fwd-relation-badge {
  font-size: 0.75rem;
  padding: 0.25rem 0.55rem;
  border-radius: 2px;
  font-weight: 500;
  border: 1px solid transparent;
}
.fwd-relation-badge.great { background: rgba(16, 185, 129, 0.15); color: #065f46; border-color: rgba(16, 185, 129, 0.3); }
.fwd-relation-badge.good { background: rgba(217, 119, 6, 0.15); color: #92400e; border-color: rgba(217, 119, 6, 0.3); }
.fwd-relation-badge.neutral { background: rgba(120, 113, 108, 0.15); color: #44403c; }
.fwd-relation-badge.leak { background: rgba(249, 115, 22, 0.15); color: #c2410c; border-color: rgba(249, 115, 22, 0.3); }
.fwd-relation-badge.bad { background: rgba(220, 38, 38, 0.15); color: #991b1b; border-color: rgba(220, 38, 38, 0.3); }

:global(.dark) .fwd-relation-badge.great { color: #34d399; }
:global(.dark) .fwd-relation-badge.good { color: #fbbf24; }
:global(.dark) .fwd-relation-badge.neutral { color: #d6d3d1; }
:global(.dark) .fwd-relation-badge.leak { color: #fb923c; }
:global(.dark) .fwd-relation-badge.bad { color: #f87171; }

.fwd-card {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.fwd-sub-title {
  font-size: 0.84rem;
  font-weight: 600;
  margin: 0;
  color: #44403c;
}
:global(.dark) .fwd-sub-title {
  color: #d6d3d1;
}
.fwd-canon-text {
  font-size: 0.82rem;
  font-style: italic;
  margin: 0;
  color: #78716c;
  line-height: 1.6;
}
:global(.dark) .fwd-canon-text {
  color: #a8a29e;
}
.fwd-explain-text {
  font-size: 0.85rem;
  line-height: 1.65;
  color: #292524;
}
:global(.dark) .fwd-explain-text {
  color: #e7e5e4;
}

/* 条件清单 */
.fwd-condition-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}
.fwd-condition-item {
  font-size: 0.82rem;
  line-height: 1.55;
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  color: #57534e;
}
:global(.dark) .fwd-condition-item {
  color: #a8a29e;
}
.fwd-condition-item.met {
  color: #15803d;
  font-weight: 500;
}
:global(.dark) .fwd-condition-item.met {
  color: #4ade80;
}
.cond-dot {
  display: inline-block;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #a8a29e;
  transform: translateY(-2px);
}
.cond-dot.active {
  background: #16a34a;
}
.cond-title {
  font-weight: 600;
}
.cond-status-tag {
  font-size: 0.65rem;
  padding: 0.1rem 0.35rem;
  background: rgba(22, 163, 74, 0.15);
  color: #15803d;
  border-radius: 2px;
  margin-left: auto;
}

/* 动爻卡 */
.moving-card {
  padding-top: 0.75rem;
  border-top: 1px dashed #e7e2d4;
}
:global(.dark) .moving-card {
  border-top-color: #2c2723;
}
.fwd-moving-grid {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0.35rem 0 0.6rem;
  font-size: 0.85rem;
}
.fwd-mg-arrow {
  color: #dc2626;
  font-weight: 600;
}
.fwd-jin-tui-box {
  padding: 0.65rem 0.85rem;
  border: 1px solid transparent;
  border-radius: 2px;
}
.fwd-jin-tui-box.tone-emerald {
  background: rgba(16, 185, 129, 0.1);
  border-color: rgba(16, 185, 129, 0.3);
  color: #065f46;
}
:global(.dark) .fwd-jin-tui-box.tone-emerald {
  color: #34d399;
}
.fwd-jin-tui-box.tone-rose {
  background: rgba(220, 38, 38, 0.1);
  border-color: rgba(220, 38, 38, 0.3);
  color: #991b1b;
}
:global(.dark) .fwd-jin-tui-box.tone-rose {
  color: #f87171;
}
.fwd-jin-tui-box.tone-amber {
  background: rgba(217, 119, 6, 0.1);
  border-color: rgba(217, 119, 6, 0.3);
  color: #92400e;
}
:global(.dark) .fwd-jin-tui-box.tone-amber {
  color: #fbbf24;
}
.jintui-tag {
  font-size: 0.75rem;
  font-weight: 600;
  margin-bottom: 0.2rem;
}
.jintui-text {
  font-size: 0.82rem;
  line-height: 1.55;
  margin: 0;
}

/* 底栏典籍 */
.fw-footer-note {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-stone, #e7e2d4);
}
:global(.dark) .fw-footer-note {
  border-top-color: #2c2723;
}
.fw-quote {
  font-size: 0.82rem;
  font-style: italic;
  line-height: 1.7;
  color: #78716c;
  margin: 0;
  padding-left: 0.75rem;
  border-left: 2px solid #b45309;
}
:global(.dark) .fw-quote {
  color: #a8a29e;
}
</style>
