<script setup lang="ts">
/**
 * 六爻象数罗盘 · 互错综四相演化与飞伏神盘 (Liuyao Nuclear & Hidden Spirits Compass)
 * ===================================================================================
 * 遵循《易经·系辞》《火珠林》《增删卜易》正统象数仪规：
 * 1. 四相对照演化：
 *    - 本卦：事之发端与现状
 *    - 互卦：事之腹心与暗机（二三四为下，三四五为上）
 *    - 错卦：事之对极与反转（六爻全阴阳反转）
 *    - 综卦：事之反观与彼界（上下颠倒，以对方视角审视）
 * 2. 飞伏神机透视：
 *    - 自动探查本卦缺漏之六亲（伏神）
 *    - 调取本宫八纯首卦定伏神爻位与干支
 *    - 深度推演「飞来生伏 / 飞来克伏 / 伏去克飞 / 伏去生飞 / 伏飞比和」五大吉凶定理
 *    - 考据月建日辰生旺休囚、月破与旬空
 * 3. 世应引力流向：
 *    - 世爻（求测之我）与应爻（所对之人事）的生克相合关系
 */
import { computed, ref } from 'vue'
import type { LiuYaoChart } from '../lib/liuyao'
import {
  GUA_MAP,
  GUA_TIP,
  TRI_BITS,
  TRI_NATURE,
  install,
  type Trigram,
  type InstalledGua,
} from '../lib/liuyaoExtra'
import { ELE_B, type Element } from '../lib/constants'
import { sfx } from '../lib/sfx'

const props = defineProps<{
  chart: LiuYaoChart
  tosses: number[]
  dayGan: string
  dayZhi: string
  monthZhi: string
}>()

type AspectKey = 'base' | 'nuclear' | 'opposite' | 'inverse'
const currentAspect = ref<AspectKey>('base')

// 基础六位二进制 (自初爻至上爻)
const baseBits = computed(() => props.chart.lines.map((l) => l.bit).join(''))

interface AspectDetail {
  key: AspectKey
  title: string
  subtitle: string
  role: string
  name: string
  bits: string
  lines: Array<{ yang: boolean; pos: number }>
  upperTrigram: Trigram
  lowerTrigram: Trigram
  nature: string
  quote: string
  rule: string
}

function getGuaInfoFromBits(bits: string) {
  const entry = GUA_MAP[bits]
  if (!entry) {
    return {
      name: '变宫异卦',
      lower: '坤' as Trigram,
      upper: '坤' as Trigram,
    }
  }
  return {
    name: entry.name,
    lower: entry.lower,
    upper: entry.upper,
  }
}

const aspects = computed<Record<AspectKey, AspectDetail>>(() => {
  const b = baseBits.value

  // 1. 本卦
  const baseInfo = getGuaInfoFromBits(b)

  // 2. 互卦: 下卦二三四(index 1,2,3), 上卦三四五(index 2,3,4)
  const nBits = b[1]! + b[2]! + b[3]! + b[2]! + b[3]! + b[4]!
  const nInfo = getGuaInfoFromBits(nBits)

  // 3. 错卦: 六爻全反
  const oppBits = b.split('').map((c) => (c === '1' ? '0' : '1')).join('')
  const oppInfo = getGuaInfoFromBits(oppBits)

  // 4. 综卦: 六爻倒转
  const invBits = b.split('').reverse().join('')
  const invInfo = getGuaInfoFromBits(invBits)

  const makeLines = (bitsStr: string) =>
    bitsStr.split('').map((c, idx) => ({
      yang: c === '1',
      pos: idx + 1,
    }))

  return {
    base: {
      key: 'base',
      title: '本卦 · 见微知显',
      subtitle: '事之发端与现状',
      role: '发端 · 现状',
      name: props.chart.name,
      bits: b,
      lines: makeLines(b),
      upperTrigram: baseInfo.upper,
      lowerTrigram: baseInfo.lower,
      nature: `${TRI_NATURE[baseInfo.upper]}上${TRI_NATURE[baseInfo.lower]}下`,
      quote: GUA_TIP[props.chart.name] ?? '事机初显，各居其所。',
      rule: '求卦所成之本相，主事之原委与目下局势，吉凶基调皆由此定。',
    },
    nuclear: {
      key: 'nuclear',
      title: '互卦 · 腹心隐机',
      subtitle: '深层暗动与演化',
      role: '腹心 · 暗机',
      name: nInfo.name,
      bits: nBits,
      lines: makeLines(nBits),
      upperTrigram: nInfo.upper,
      lowerTrigram: nInfo.lower,
      nature: `${TRI_NATURE[nInfo.upper]}上${TRI_NATURE[nInfo.lower]}下`,
      quote: GUA_TIP[nInfo.name] ?? '含章可贞，密云不雨。',
      rule: '去初去上，取中四爻分聚重组。察事态潜滋暗长之腹心机微，事情不显于外而在中途之变局。',
    },
    opposite: {
      key: 'opposite',
      title: '错卦 · 阴阳对极',
      subtitle: '截然相反之境遇',
      role: '对极 · 异向',
      name: oppInfo.name,
      bits: oppBits,
      lines: makeLines(oppBits),
      upperTrigram: oppInfo.upper,
      lowerTrigram: oppInfo.lower,
      nature: `${TRI_NATURE[oppInfo.upper]}上${TRI_NATURE[oppInfo.lower]}下`,
      quote: GUA_TIP[oppInfo.name] ?? '否极泰来，造化反覆。',
      rule: '六爻阴变阳、阳变阴，观事物处于完全对立面之极端相貌，知亢龙有悔与祸福相倚之深意。',
    },
    inverse: {
      key: 'inverse',
      title: '综卦 · 翻天反照',
      subtitle: '彼方视界与换位',
      role: '反观 · 彼境',
      name: invInfo.name,
      bits: invBits,
      lines: makeLines(invBits),
      upperTrigram: invInfo.upper,
      lowerTrigram: invInfo.lower,
      nature: `${TRI_NATURE[invInfo.upper]}上${TRI_NATURE[invInfo.lower]}下`,
      quote: GUA_TIP[invInfo.name] ?? '反身修德，换位审势。',
      rule: invBits === b
        ? '此卦为「正对卦（八纯不易之体）」，上下颠倒依然如初，主格局纯粹笃定，不可移易。'
        : '将全卦颠倒上下反观，即站在对方与外部之立场视察我局，知人知面，体察客体心意。',
    },
  }
})

function switchAspect(k: AspectKey): void {
  currentAspect.value = k
  sfx.flip()
}

/* ================= 飞伏神考据 ================= */
interface FuShenItem {
  liuqin: string
  pos: number
  feishenNajia: string
  feishenElement: Element
  feishenLiuqin: string
  fushenNajia: string
  fushenElement: Element
  relation: string
  level: 'good' | 'bad' | 'neutral'
  verdictText: string
  isKong: boolean
  isPo: boolean
  shengWangDesc: string
}

const E_SHENG: Record<Element, Element> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const E_KE: Record<Element, Element> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' }

const ALL_LIUQIN = ['父母', '兄弟', '子孙', '妻财', '官鬼']

// 查本卦八纯首卦
const pureGua = computed<InstalledGua>(() => {
  const gongName = props.chart.palace.replace('宫', '') as Trigram
  const pureBits = TRI_BITS[gongName]! + TRI_BITS[gongName]!
  return install(pureBits, props.dayGan)
})

// 缺漏六亲与伏神列表
const fuShenList = computed<FuShenItem[]>(() => {
  const presentLiuqin = new Set(props.chart.lines.map((l) => l.liuqin))
  const missing = ALL_LIUQIN.filter((q) => !presentLiuqin.has(q))
  if (missing.length === 0) return []

  const list: FuShenItem[] = []
  const monthEl = ELE_B[props.monthZhi]!
  const dayEl = ELE_B[props.dayZhi]!

  // 地支六冲（月破判断）
  const CHONG_MAP: Record<string, string> = {
    子: '午', 丑: '未', 寅: '申', 卯: '酉', 辰: '戌', 巳: '亥',
    午: '子', 未: '丑', 申: '寅', 酉: '卯', 戌: '辰', 亥: '巳',
  }

  for (const q of missing) {
    const pureYao = pureGua.value.yaos.find((y) => y.liuqin === q)
    if (!pureYao) continue

    const feishenLine = props.chart.lines[pureYao.pos - 1]!
    const fZhi = pureYao.najia[1]!
    const feiEl = feishenLine.element
    const fuEl = pureYao.element

    // 飞伏生克五大断语
    let relation = ''
    let level: FuShenItem['level'] = 'neutral'
    let verdictText = ''

    if (E_SHENG[feiEl] === fuEl) {
      relation = '飞来生伏'
      level = 'good'
      verdictText = '飞来生伏得长生。飞神反生助伏神，主得贵人阴庇，伏神虽隐，终得破土显贵。'
    } else if (E_KE[feiEl] === fuEl) {
      relation = '飞来克伏'
      level = 'bad'
      verdictText = '飞来克伏反伤身。飞神刚烈克制伏神，压制难起，所求受挫，困顿难舒。'
    } else if (E_KE[fuEl] === feiEl) {
      relation = '伏去克飞'
      level = 'neutral'
      verdictText = '伏去克飞为出暴。伏神有生机，力克飞神自立门户，历经险阻后能出人头地。'
    } else if (E_SHENG[fuEl] === feiEl) {
      relation = '伏去生飞'
      level = 'bad'
      verdictText = '伏去生飞名泄气。伏神耗泄自身之气反哺飞神，徒劳奔忙，为他人作嫁衣裳。'
    } else {
      relation = '伏飞比和'
      level = 'good'
      verdictText = '伏飞比和得朋助。五行同气连枝，同道帮扶，暗局平和无碍。'
    }

    // 旺衰考据
    const isKong = props.chart.xunkong.includes(fZhi)
    const isPo = CHONG_MAP[props.monthZhi] === fZhi
    const shengWangList: string[] = []
    if (monthEl === fuEl) shengWangList.push('临月建值旺')
    else if (E_SHENG[monthEl] === fuEl) shengWangList.push('得月建生扶')
    else if (E_KE[monthEl] === fuEl) shengWangList.push('受月建克制')

    if (dayEl === fuEl) shengWangList.push('临日建助势')
    else if (E_SHENG[dayEl] === fuEl) shengWangList.push('得日建生扶')

    if (isKong) shengWangList.push('落入旬空（出空可发）')
    if (isPo) shengWangList.push('逢月建冲破（月破不利）')

    list.push({
      liuqin: q,
      pos: pureYao.pos,
      feishenNajia: feishenLine.najia,
      feishenElement: feiEl,
      feishenLiuqin: feishenLine.liuqin,
      fushenNajia: pureYao.najia,
      fushenElement: fuEl,
      relation,
      level,
      verdictText,
      isKong,
      isPo,
      shengWangDesc: shengWangList.join('，') || '气机平歇',
    })
  }
  return list
})

/* ================= 世应引力场 ================= */
const shiYingVerdict = computed(() => {
  const shi = props.chart.lines[props.chart.shiPos - 1]!
  const ying = props.chart.lines[props.chart.yingPos - 1]!

  let rel = ''
  let tip = ''
  if (shi.element === ying.element) {
    rel = '世应比和'
    tip = '双方气机同和，步调一致，心意相通。求谋合作吉利，无大欺诈。'
  } else if (E_SHENG[ying.element] === shi.element) {
    rel = '应生世爻'
    tip = '彼来生我，对方心向于我或事来就我。凡事有人照拂，大吉之象。'
  } else if (E_SHENG[shi.element] === ying.element) {
    rel = '世生应爻'
    tip = '我去生彼，我方倾力付出或委曲求全。虽有诚意，恐难免自身劳神费资。'
  } else if (E_KE[shi.element] === ying.element) {
    rel = '世克应爻'
    tip = '我克制彼方，主动权操之在我。可以制服彼端，但防过于刚断失和。'
  } else {
    rel = '应克世爻'
    tip = '彼方克制我身，受制于人，进退拘谨。凡事谨防口舌压制与暗箭伤人。'
  }

  return {
    shi,
    ying,
    rel,
    tip,
  }
})
</script>

<template>
  <div class="liuyao-compass-card">
    <div class="compass-header">
      <div class="title-group">
        <span class="seal-icon">象数</span>
        <h3 class="main-title">六爻象数罗盘 · 错综互演与飞伏神盘</h3>
      </div>
      <span class="sub-rule">《易经·系辞》：“引而伸之，触类而长之，天下之能事毕矣”</span>
    </div>

    <!-- 象数四相演化飞梭 -->
    <div class="aspect-tabs">
      <button
        v-for="asp in aspects"
        :key="asp.key"
        class="aspect-btn"
        :class="{ active: currentAspect === asp.key }"
        @click="switchAspect(asp.key)"
      >
        <span class="btn-role">{{ asp.role }}</span>
        <b class="btn-name">{{ asp.name }}</b>
        <small class="btn-bits">{{ asp.nature }}</small>
      </button>
    </div>

    <!-- 当前选定相的深度解构 -->
    <div class="aspect-display">
      <div class="aspect-left-mini">
        <div class="hexagram-lines">
          <div
            v-for="line in aspects[currentAspect].lines.slice().reverse()"
            :key="line.pos"
            class="mini-line"
            :class="{ yang: line.yang, yin: !line.yang }"
          >
            <template v-if="line.yang">
              <span class="seg full"></span>
            </template>
            <template v-else>
              <span class="seg half"></span>
              <span class="gap"></span>
              <span class="seg half"></span>
            </template>
          </div>
        </div>
        <span class="aspect-pos-tag">{{ aspects[currentAspect].title }}</span>
      </div>

      <div class="aspect-right-content">
        <div class="aspect-head">
          <h4 class="gua-name-title">{{ aspects[currentAspect].name }}</h4>
          <span class="gua-nature-badge">{{ aspects[currentAspect].nature }}</span>
          <span class="gua-role-tag">{{ aspects[currentAspect].subtitle }}</span>
        </div>
        <p class="gua-quote">“{{ aspects[currentAspect].quote }}”</p>
        <p class="gua-rule-text">{{ aspects[currentAspect].rule }}</p>
      </div>
    </div>

    <!-- 世应引力场 -->
    <div class="shi-ying-field">
      <div class="field-title">
        <span class="bullet">◆</span>
        <b>世应引力枢机</b>
        <span class="field-sub">世爻为主体之我，应爻为客体之事</span>
      </div>
      <div class="shi-ying-banner">
        <div class="member-box shi-box">
          <span class="tag-label">世爻（我）</span>
          <b class="member-name">{{ shiYingVerdict.shi.liuqin }} · {{ shiYingVerdict.shi.najia }}</b>
          <small class="member-beast">值{{ shiYingVerdict.shi.beast }} · 第{{ props.chart.shiPos }}爻</small>
        </div>
        <div class="arrow-indicator">
          <span class="rel-badge">{{ shiYingVerdict.rel }}</span>
          <span class="grav-arrow">⇄</span>
        </div>
        <div class="member-box ying-box">
          <span class="tag-label">应爻（彼）</span>
          <b class="member-name">{{ shiYingVerdict.ying.liuqin }} · {{ shiYingVerdict.ying.najia }}</b>
          <small class="member-beast">值{{ shiYingVerdict.ying.beast }} · 第{{ props.chart.yingPos }}爻</small>
        </div>
      </div>
      <p class="shi-ying-tip">{{ shiYingVerdict.tip }}</p>
    </div>

    <!-- 飞神伏神考据盘 -->
    <div class="fushen-section">
      <div class="fushen-head">
        <div class="head-left">
          <span class="bullet">◆</span>
          <b>飞神伏神经纬考</b>
          <span class="fushen-meta">查{{ props.chart.palace }}八纯首卦《{{ pureGua.name }}》以寻缺漏六亲</span>
        </div>
        <span v-if="fuShenList.length === 0" class="complete-badge">五类六亲齐备，无须取伏神</span>
      </div>

      <div v-if="fuShenList.length > 0" class="fushen-cards">
        <div
          v-for="item in fuShenList"
          :key="item.liuqin"
          class="fushen-card"
          :class="item.level"
        >
          <div class="f-top">
            <span class="f-badge">伏神 · {{ item.liuqin }}</span>
            <span class="f-rel-tag" :class="item.level">{{ item.relation }}</span>
            <span class="f-pos-hint">伏于第 {{ item.pos }} 爻之下</span>
          </div>

          <div class="f-details">
            <div class="f-col">
              <span class="f-label">飞神（明现）</span>
              <span class="f-val">{{ item.feishenLiuqin }} · {{ item.feishenNajia }}（{{ item.feishenElement }}）</span>
            </div>
            <div class="f-vs">受盖于</div>
            <div class="f-col">
              <span class="f-label">伏神（暗藏）</span>
              <span class="f-val gold">{{ item.liuqin }} · {{ item.fushenNajia }}（{{ item.fushenElement }}）</span>
            </div>
          </div>

          <p class="f-verdict">{{ item.verdictText }}</p>
          <div class="f-status">
            <span class="status-pill">气象：{{ item.shengWangDesc }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.liuyao-compass-card {
  margin-top: var(--sp-4);
  padding: var(--sp-4);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  box-shadow: var(--shadow-sm);
  position: relative;
}

.compass-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--sp-2);
  padding-bottom: var(--sp-3);
  border-bottom: var(--rule-hair) solid var(--line);
}

.title-group {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.seal-icon {
  display: inline-block;
  font-family: var(--display);
  font-size: 11px;
  line-height: 1;
  padding: 3px 6px;
  background: var(--seal-red);
  color: #fff;
  border-radius: 2px;
  letter-spacing: 2px;
}

.main-title {
  margin: 0;
  font-family: var(--display);
  font-size: var(--fs-title);
  color: var(--fg);
  letter-spacing: 0.05em;
}

.sub-rule {
  font-family: var(--body);
  font-size: var(--fs-sub);
  color: var(--muted);
  font-style: italic;
}

/* 象数四相按钮 */
.aspect-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}

@media (max-width: 640px) {
  .aspect-tabs {
    grid-template-columns: repeat(2, 1fr);
  }
}

.aspect-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2) var(--sp-1);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  color: var(--fg);
  cursor: pointer;
  transition: all 0.18s ease;
  position: relative;
}

.aspect-btn:hover {
  border-color: var(--seal-red);
  background: var(--panel);
}

.aspect-btn.active {
  border-color: var(--seal-red);
  background: var(--panel);
  box-shadow: inset 0 2px 0 var(--seal-red);
}

.btn-role {
  font-size: 11px;
  color: var(--seal-red);
  font-family: var(--display);
  letter-spacing: 1px;
}

.btn-name {
  font-family: var(--display);
  font-size: 15px;
  margin: 2px 0;
  color: var(--fg);
}

.btn-bits {
  font-size: 11px;
  color: var(--muted);
}

/* 选定相展示 */
.aspect-display {
  display: flex;
  gap: var(--sp-4);
  margin-top: var(--sp-3);
  padding: var(--sp-3);
  background: var(--bg);
  border: var(--rule-hair) solid var(--line);
  align-items: center;
}

@media (max-width: 580px) {
  .aspect-display {
    flex-direction: column;
    align-items: flex-start;
  }
}

.aspect-left-mini {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 80px;
}

.hexagram-lines {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 54px;
}

.mini-line {
  display: flex;
  height: 5px;
  width: 100%;
}

.mini-line .seg {
  background: var(--fg);
  border-radius: 1px;
}

.mini-line .full {
  width: 100%;
  height: 100%;
}

.mini-line .half {
  width: calc(50% - 3px);
  height: 100%;
}

.mini-line .gap {
  width: 6px;
}

.aspect-pos-tag {
  font-size: 11px;
  color: var(--muted);
  font-family: var(--display);
}

.aspect-right-content {
  flex: 1;
}

.aspect-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
}

.gua-name-title {
  margin: 0;
  font-family: var(--display);
  font-size: 18px;
  color: var(--fg);
}

.gua-nature-badge {
  font-size: 12px;
  padding: 1px 6px;
  border: 1px solid var(--line);
  color: var(--fg);
  background: var(--panel);
}

.gua-role-tag {
  font-size: 12px;
  color: var(--seal-red);
  font-family: var(--display);
}

.gua-quote {
  margin: 6px 0 4px;
  font-family: var(--display);
  font-size: 14px;
  color: var(--fg);
  letter-spacing: 0.03em;
}

.gua-rule-text {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
}

/* 世应引力场 */
.shi-ying-field {
  margin-top: var(--sp-4);
  padding-top: var(--sp-3);
  border-top: var(--rule-hair) solid var(--line);
}

.field-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--display);
  font-size: 14px;
  color: var(--fg);
}

.bullet {
  color: var(--seal-red);
  font-size: 10px;
}

.field-sub {
  font-size: 12px;
  color: var(--muted);
  font-family: var(--body);
  margin-left: 6px;
}

.shi-ying-banner {
  display: flex;
  align-items: center;
  justify-content: space-around;
  margin-top: var(--sp-2);
  padding: var(--sp-2) var(--sp-3);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
}

.member-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.tag-label {
  font-size: 11px;
  color: var(--seal-red);
  font-family: var(--display);
}

.member-name {
  font-size: 15px;
  font-family: var(--display);
  color: var(--fg);
}

.member-beast {
  font-size: 11px;
  color: var(--muted);
}

.arrow-indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.rel-badge {
  font-size: 11px;
  padding: 1px 6px;
  background: var(--panel);
  border: 1px solid var(--seal-red);
  color: var(--seal-red);
  border-radius: 2px;
  font-family: var(--display);
}

.grav-arrow {
  font-size: 16px;
  color: var(--muted);
}

.shi-ying-tip {
  margin: var(--sp-2) 0 0;
  font-size: 13px;
  color: var(--fg);
  line-height: 1.6;
}

/* 飞神伏神 */
.fushen-section {
  margin-top: var(--sp-4);
  padding-top: var(--sp-3);
  border-top: var(--rule-hair) solid var(--line);
}

.fushen-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.head-left {
  display: flex;
  align-items: center;
  gap: 6px;
  font-family: var(--display);
  font-size: 14px;
  color: var(--fg);
}

.fushen-meta {
  font-size: 12px;
  color: var(--muted);
  font-family: var(--body);
  margin-left: 6px;
}

.complete-badge {
  font-size: 12px;
  color: var(--gold, #9f7d32);
  font-family: var(--display);
}

.fushen-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--sp-3);
  margin-top: var(--sp-3);
}

.fushen-card {
  padding: var(--sp-3);
  background: var(--bg);
  border: var(--rule-hair) solid var(--line);
  position: relative;
}

.fushen-card.good {
  border-left: 3px solid var(--seal-red);
}

.fushen-card.bad {
  border-left: 3px solid var(--muted);
}

.fushen-card.neutral {
  border-left: 3px solid var(--gold, #9f7d32);
}

.f-top {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.f-badge {
  font-family: var(--display);
  font-size: 13px;
  font-weight: 600;
  color: var(--fg);
}

.f-rel-tag {
  font-size: 11px;
  padding: 1px 5px;
  border-radius: 2px;
  font-family: var(--display);
}

.f-rel-tag.good {
  background: rgba(184, 51, 42, 0.12);
  color: var(--seal-red);
}

.f-rel-tag.bad {
  background: rgba(120, 120, 120, 0.12);
  color: var(--muted);
}

.f-rel-tag.neutral {
  background: rgba(159, 125, 50, 0.12);
  color: var(--gold, #9f7d32);
}

.f-pos-hint {
  font-size: 11px;
  color: var(--muted);
  margin-left: auto;
}

.f-details {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: var(--sp-2);
  padding: 6px var(--sp-2);
  background: var(--panel);
  border: 1px dashed var(--line);
}

.f-col {
  display: flex;
  flex-direction: column;
}

.f-label {
  font-size: 10px;
  color: var(--muted);
}

.f-val {
  font-size: 12px;
  color: var(--fg);
  font-family: var(--display);
}

.f-val.gold {
  color: var(--seal-red);
  font-weight: bold;
}

.f-vs {
  font-size: 11px;
  color: var(--muted);
  font-style: italic;
}

.f-verdict {
  margin: var(--sp-2) 0 4px;
  font-size: 12px;
  color: var(--fg);
  line-height: 1.6;
}

.f-status {
  margin-top: 4px;
}

.status-pill {
  font-size: 11px;
  color: var(--muted);
  background: var(--panel-2);
  padding: 2px 6px;
  border-radius: 2px;
}
</style>
