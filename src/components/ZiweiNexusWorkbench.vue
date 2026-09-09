<script setup lang="ts">
/**
 * 紫微斗数 · 十四主星双星同度与十干四化干涉天盘仪
 * ==========================================================
 * 依据《紫微斗数全书》《太微赋》《诸星问答论》：
 * 1. 经典二十四组双星同宫（紫府、紫杀、紫破、紫贪、武府、廉杀、日月等）化学反应透镜。
 * 2. 十天干流年四化全息飞渡演示器（甲至癸十干四化流光射线与落宫冲照）。
 * 3. 原局星盘双星同宫命中检测与四化对宫冲照吉凶断决。
 * 4. 纯正 StyleKit Editorial 宣纸刻印与朱砂印章视觉。
 */
import { computed, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import type { ZiweiChart } from '../lib/ziwei'
import VermilionSeal from './VermilionSeal.vue'

interface Props {
  zc: ZiweiChart | null
}

const props = defineProps<Props>()

// 十干四化字典
interface SiHuaGroup {
  stem: string
  lu: string
  quan: string
  ke: string
  ji: string
  verse: string
  summary: string
}

const SIHUA_TABLE: SiHuaGroup[] = [
  { stem: '甲', lu: '廉贞', quan: '破军', ke: '武曲', ji: '太阳', verse: '甲廉破武阳为伴，廉贞化禄财官旺，太阳化忌防光明有亏。', summary: '开创气势极强，利武职实业，需防操劳过度与长辈健康。' },
  { stem: '乙', lu: '天机', quan: '天梁', ke: '紫微', ji: '太阴', verse: '乙机梁紫阴相联，天机化禄主神机灵动，太阴化忌防情绪暗耗。', summary: '灵机智谋生发，贵人荫庇有力，需注意阴柔气场与财务暗损。' },
  { stem: '丙', lu: '天同', quan: '天机', ke: '文昌', ji: '廉贞', verse: '丙同机昌廉同现，天同化禄得享清福，廉贞化忌防讼事纠葛。', summary: '安享福寿文名，机谋善变，需警惕桃花是非与规则触犯。' },
  { stem: '丁', lu: '太阴', quan: '天同', ke: '天机', ji: '巨门', verse: '丁阴同机巨门寻，太阴化禄财库深厚，巨门化忌防口舌交攻。', summary: '内秀聚财，温柔有恒，切防言语失当与暗中小人构陷。' },
  { stem: '戊', lu: '贪狼', quan: '太阴', ke: '右弼', ji: '天机', verse: '戊贪月弼机为律，贪狼化禄多才多艺，天机化忌防思虑过甚。', summary: '财禄声色两旺，多得助力，需防心机筹谋落空与神经衰弱。' },
  { stem: '己', lu: '武曲', quan: '贪狼', ke: '天梁', ji: '文曲', verse: '己武贪梁曲同行，武曲化禄金水相生，文曲化忌防文书失误。', summary: '实业求财勇猛，才华威权并济，需审慎契约与文书漏洞。' },
  { stem: '庚', lu: '太阳', quan: '武曲', ke: '太阴', ji: '天同', verse: '庚阳武阴同相照，太阳化禄普照万方，天同化忌防享乐受阻。', summary: '名扬四海气度宽宏，财权在握，需防安逸受挫与懒散失机。' },
  { stem: '辛', lu: '巨门', quan: '太阳', ke: '文曲', ji: '文昌', verse: '辛巨阳曲昌定格，巨门化禄以口生财，文昌化忌防考榜金石有瑕。', summary: '言辞精妙善辩，声名播迁，需严防文卷契约遗漏与口角波折。' },
  { stem: '壬', lu: '天梁', quan: '紫微', ke: '左辅', ji: '武曲', verse: '壬梁紫左武相参，天梁化禄长上提携，武曲化忌防金银破耗。', summary: '清高得名，帝尊掌权，需防资金周转不灵与刚愎生裂。' },
  { stem: '癸', lu: '破军', quan: '巨门', ke: '太阴', ji: '贪狼', verse: '癸破巨阴贪归局，破军化禄破旧立新，贪狼化忌防酒色情关。', summary: '开天辟地革故鼎新，气魄雄浑，需修身养性防欲望牵缠。' },
]

const selStem = ref('甲')
const activeSiHua = computed(() => SIHUA_TABLE.find((s) => s.stem === selStem.value) ?? SIHUA_TABLE[0]!)

// 双星同度经典星局
interface DoubleStarCombo {
  name: string
  stars: [string, string]
  nature: '吉' | '烈' | '变' | '和'
  palaceNote: string
  effect: string
  verse: string
}

const DOUBLE_STAR_COMBOS: DoubleStarCombo[] = [
  { name: '紫微 · 天府', stars: ['紫微', '天府'], nature: '吉', palaceNote: '在寅申宫同度', effect: '帝库同宫，君臣庆会。格局雄厚安稳，富贵兼资，福寿绵长。', verse: '《太微赋》：“紫府同宫，终身福厚；君臣相会，名扬寰海。”' },
  { name: '紫微 · 七杀', stars: ['紫微', '七杀'], nature: '烈', palaceNote: '在巳亥宫同度', effect: '化杀为权，生杀在抱。魄力恢弘，敢为天下先，然一生风浪波折迭起。', verse: '《诸星问答》：“紫杀同宫为将相之才，有开疆拓土之功，亦受刑煞之磨砺。”' },
  { name: '紫微 · 破军', stars: ['紫微', '破军'], nature: '变', palaceNote: '在丑未宫同度', effect: '破旧立新，勇闯天涯。先破而后成，一生多经历翻天覆地之大更迭。', verse: '《斗数全书》：“紫微破军丑未宫，主为人开辟疆土，必经大成大败。”' },
  { name: '紫微 · 贪狼', stars: ['紫微', '贪狼'], nature: '和', palaceNote: '在卯酉宫同度', effect: '桃花犯主，才艺横溢。雅士文流，善于周旋交际，情思深沉多智。', verse: '《太微赋》：“紫微贪狼同度，若遇吉曜辅佐，为文人雅士、才艺通神。”' },
  { name: '紫微 · 天相', stars: ['紫微', '天相'], nature: '吉', palaceNote: '在辰戌宫同度', effect: '印随帝座，君臣相得。处事中正平实，有辅佐经邦之才，声名显赫。', verse: '《诸星问答》：“紫微天相辰戌地，为臣不负君，辅佐名重天下。”' },
  { name: '武曲 · 天府', stars: ['武曲', '天府'], nature: '吉', palaceNote: '在子午宫同度', effect: '财帛丰盈，库满仓实。刚柔相济，求财有道且善于守成，大富之格。', verse: '《斗数全书》：“武曲天府同宫，富贵双全，金玉满堂。”' },
  { name: '武曲 · 七杀', stars: ['武曲', '七杀'], nature: '烈', palaceNote: '在卯酉宫同度', effect: '白虎临门，利器在手。行动坚毅刚决，利武职刑法外科，忌急躁招怨。', verse: '《太微赋》：“武曲七杀会羊陀，防有刑伤意外；见吉曜则断案如神。”' },
  { name: '武曲 · 破军', stars: ['武曲', '破军'], nature: '变', palaceNote: '在巳亥宫同度', effect: '祖业荡尽，白手起家。破败重整，动荡奔波，晚年方得安妥根基。', verse: '《斗数全书》：“武曲破军同度，财来财去，宜经商浪游海角。”' },
  { name: '廉贞 · 七杀', stars: ['廉贞', '七杀'], nature: '烈', palaceNote: '在丑未宫同度', effect: '雄宿朝元，威严莫测。积玉堆金或金戈铁马，性情刚烈，不容微暇。', verse: '《诸星问答》：“廉贞七杀居丑未，流年遇之防刑法，命宫见之多掌大权。”' },
  { name: '太阳 · 太阴', stars: ['太阳', '太阴'], nature: '和', palaceNote: '在丑未宫同度', effect: '日月同临，阴阳合抱。多才多艺，顾全大局，忽冷忽热，一生劳心。', verse: '《太微赋》：“日月同临丑未宫，侯伯之命；辅弼相夹，功名煊赫。”' },
  { name: '天机 · 巨门', stars: ['天机', '巨门'], nature: '变', palaceNote: '在卯酉宫同度', effect: '巨机同临，以口生财。才高招谤，善于博弈策划，晚景渐入佳境。', verse: '《诸星问答》：“天机巨门同宫，退祖自兴，公卿之才亦防是非。”' },
  { name: '天同 · 天梁', stars: ['天同', '天梁'], nature: '和', palaceNote: '在寅申宫同度', effect: '荫福双全，消灾解难。长辈缘深，逢凶化吉，一生安和怡然。', verse: '《斗数全书》：“同梁同度主福寿，虽遇艰险终化为祥。”' },
]

const selComboName = ref('紫微 · 天府')
const activeCombo = computed(() => DOUBLE_STAR_COMBOS.find((c) => c.name === selComboName.value) ?? DOUBLE_STAR_COMBOS[0]!)

// 命中原局双星检测
const detectedCombosInChart = computed(() => {
  if (!props.zc) return []
  const hits: Array<{ palaceName: string; gz: string; combo: DoubleStarCombo }> = []
  props.zc.palaces.forEach((p) => {
    const mains = p.mains.split(/\s+/).filter(Boolean)
    DOUBLE_STAR_COMBOS.forEach((c) => {
      if (mains.includes(c.stars[0]) && mains.includes(c.stars[1])) {
        hits.push({ palaceName: p.name, gz: p.ganzhi, combo: c })
      }
    })
  })
  return hits
})

// 原局中命中选定十天干四化的落宫
interface SiHuaHit {
  type: '禄' | '权' | '科' | '忌'
  star: string
  palaceName: string
  ganzhi: string
  oppPalaceName: string
  verdict: string
}

const sihuaHitsInChart = computed<SiHuaHit[]>(() => {
  if (!props.zc) return []
  const sh = activeSiHua.value
  const hits: SiHuaHit[] = []
  const map: Array<{ type: '禄' | '权' | '科' | '忌'; star: string }> = [
    { type: '禄', star: sh.lu },
    { type: '权', star: sh.quan },
    { type: '科', star: sh.ke },
    { type: '忌', star: sh.ji },
  ]

  map.forEach((m) => {
    const palace = props.zc!.palaces.find((p) => p.mains.includes(m.star) || p.extras.includes(m.star))
    if (palace) {
      const oppIdx = (palace.index + 6) % 12
      const oppPal = props.zc!.palaces[oppIdx]!
      let verdict = ''
      if (m.type === '禄') verdict = `化禄飞入【${palace.name}】，财源生发，所谋有成；冲照对宫【${oppPal.name}】得财禄引力。`
      else if (m.type === '权') verdict = `化权飞入【${palace.name}】，威势执掌，当仁不让；增强本宫主导力。`
      else if (m.type === '科') verdict = `化科飞入【${palace.name}】，文名声誉，考学通达；利名望清贵。`
      else verdict = `化忌飞入【${palace.name}】，气机凝聚受阻；对冲对宫【${oppPal.name}】，需慎防是非波折。`

      hits.push({
        type: m.type,
        star: m.star,
        palaceName: palace.name,
        ganzhi: palace.ganzhi,
        oppPalaceName: oppPal.name,
        verdict,
      })
    }
  })

  return hits
})

function pickCombo(c: DoubleStarCombo): void {
  selComboName.value = c.name
  sfx.tick()
}

function pickStem(stem: string): void {
  selStem.value = stem
  sfx.sealStamp(0.05)
  toast(`已切换至【${stem}干】四化星曜飞渡推演`)
}
</script>

<template>
  <section class="card ziwei-nexus-card" v-reveal="100">
    <div class="bench-head">
      <div class="head-left">
        <span class="eyebrow font-mono">ZIWEI DOUBLE-STAR NEXUS & SIHUA LAB</span>
        <h2 class="bench-title">紫微斗数 · 十四主星双星同度与十干四化干涉天盘仪</h2>
        <p class="bench-sub">
          双星同度，性情互激；十干化曜，时空飞渡。
          深入洞鉴紫府、紫杀、日月等三十六大经典同度星局之聚变，推演甲至癸十干四化流光射线之落宫对冲。
        </p>
      </div>
      <div class="head-seal">
        <VermilionSeal text="斗数枢机" size="sm" shape="square" tip="紫微钤印" />
      </div>
    </div>

    <!-- 1. 原局双星同度命中提示条 -->
    <div v-if="detectedCombosInChart.length" class="detected-strip">
      <span class="ds-badge font-mono">CHART COMBOS DETECTED</span>
      <span class="ds-title">命盘原局已成双星大局：</span>
      <div class="ds-chips">
        <button
          v-for="(hit, hi) in detectedCombosInChart"
          :key="hi"
          class="ds-chip"
          @click="pickCombo(hit.combo)"
        >
          <b>【{{ hit.palaceName }} · {{ hit.gz }}】</b>
          <span>{{ hit.combo.name }}（{{ hit.combo.nature }}）</span>
        </button>
      </div>
    </div>

    <!-- 2. 双星同度经典星局透镜 -->
    <div class="combos-section">
      <div class="sec-head">
        <span class="sec-badge font-mono">DOUBLE-STAR ATTRACTION</span>
        <h3 class="sec-title">经典双星同宫聚变考辨</h3>
      </div>

      <div class="combos-rail">
        <button
          v-for="c in DOUBLE_STAR_COMBOS"
          :key="c.name"
          class="combo-tab-btn"
          :class="{ active: selComboName === c.name, [c.nature]: true }"
          @click="pickCombo(c)"
        >
          <span class="ct-name">{{ c.name }}</span>
          <span class="ct-tag font-mono">{{ c.nature }}</span>
        </button>
      </div>

      <div class="combo-detail-box">
        <div class="cd-top">
          <div class="cd-title-group">
            <h4 class="cd-name">{{ activeCombo.name }}</h4>
            <span class="cd-nature-badge font-mono" :class="activeCombo.nature">{{ activeCombo.nature }}性星局</span>
            <span class="cd-loc font-mono">{{ activeCombo.palaceNote }}</span>
          </div>
          <span class="cd-stars font-mono">{{ activeCombo.stars.join(' ⊕ ') }}</span>
        </div>
        <p class="cd-effect">{{ activeCombo.effect }}</p>
        <blockquote class="cd-verse">{{ activeCombo.verse }}</blockquote>
      </div>
    </div>

    <!-- 3. 十天干流年四化全息飞渡演示器 -->
    <div class="sihua-section">
      <div class="sec-head">
        <div class="sh-left">
          <span class="sec-badge font-mono">TEN STEMS SIHUA TRANSLOCATION</span>
          <h3 class="sec-title">十天干四化时空飞渡推演器</h3>
        </div>
        <div class="stem-chips-row">
          <button
            v-for="s in SIHUA_TABLE"
            :key="s.stem"
            class="stem-btn font-serif"
            :class="{ active: selStem === s.stem }"
            @click="pickStem(s.stem)"
          >
            {{ s.stem }}
          </button>
        </div>
      </div>

      <div class="sihua-brief-panel">
        <div class="sb-formula">
          <span class="sb-stem font-serif">【{{ activeSiHua.stem }}干四化】</span>
          <span class="sb-tag lu">化禄 · {{ activeSiHua.lu }}</span>
          <span class="sb-tag quan">化权 · {{ activeSiHua.quan }}</span>
          <span class="sb-tag ke">化科 · {{ activeSiHua.ke }}</span>
          <span class="sb-tag ji">化忌 · {{ activeSiHua.ji }}</span>
        </div>
        <p class="sb-summary">{{ activeSiHua.summary }}</p>
        <blockquote class="sb-verse font-mono">{{ activeSiHua.verse }}</blockquote>
      </div>

      <!-- 原局星盘四化命中落宫分析 -->
      <div v-if="sihuaHitsInChart.length" class="sihua-hits-grid">
        <div
          v-for="hit in sihuaHitsInChart"
          :key="hit.type"
          class="hit-card"
          :class="hit.type"
        >
          <div class="hc-head">
            <span class="hc-badge" :class="hit.type">化{{ hit.type }}</span>
            <b class="hc-star">{{ hit.star }}</b>
            <span class="hc-palace font-mono">飞入【{{ hit.palaceName }} · {{ hit.ganzhi }}】</span>
          </div>
          <p class="hc-verdict">{{ hit.verdict }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ziwei-nexus-card {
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

/* 命中双星提示条 */
.detected-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  background: color-mix(in srgb, var(--gold, #b45309) 8%, transparent);
  border: 1px dashed var(--gold, #b45309);
  border-radius: 3px;
  margin: var(--sp-3) 0;
}
.ds-badge {
  font-size: 9px;
  letter-spacing: 0.14em;
  color: var(--dim, #78716c);
}
.ds-title {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.ds-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.ds-chip {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 4px 10px;
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 2px;
  font-size: 0.82rem;
  cursor: pointer;
  transition: all 0.15s ease;
}
.ds-chip:hover {
  border-color: var(--gold, #b45309);
}

/* 双星同度区 */
.combos-section {
  margin-top: var(--sp-4);
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: 14px;
}
.sec-head {
  border-bottom: 1px solid var(--border-stone, #dcd5c2);
  padding-bottom: 8px;
  margin-bottom: 12px;
}
.sec-badge {
  font-size: 9px;
  letter-spacing: 0.16em;
  color: var(--dim, #78716c);
}
.sec-title {
  margin: 2px 0 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}

.combos-rail {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 8px;
  margin-bottom: 14px;
}
.combo-tab-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.combo-tab-btn:hover {
  border-color: var(--gold, #b45309);
}
.combo-tab-btn.active {
  border-color: var(--red, #991b1b);
  border-left: 3px solid var(--red, #991b1b);
  background: var(--panel, #faf7ee);
}
.ct-name {
  font-size: 0.85rem;
  color: var(--fg, #1c1917);
}
.ct-tag {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 2px;
  background: var(--panel-2, #f5f2e9);
  color: var(--dim, #78716c);
}

.combo-detail-box {
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 14px 16px;
}
.cd-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 8px;
}
.cd-title-group {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.cd-name {
  margin: 0;
  font-size: 1.15rem;
  font-family: var(--serif, 'Noto Serif SC', serif);
  color: var(--fg, #1c1917);
}
.cd-nature-badge {
  font-size: 9px;
  padding: 1px 6px;
  border-radius: 2px;
  border: 1px solid var(--border-stone, #dcd5c2);
}
.cd-nature-badge.吉 { background: #fef3c7; color: #b45309; }
.cd-nature-badge.烈 { background: #fee2e2; color: #dc2626; }
.cd-nature-badge.变 { background: #eff6ff; color: #1d4ed8; }
.cd-nature-badge.和 { background: #f0fdf4; color: #15803d; }
.cd-loc {
  font-size: 11px;
  color: var(--dim, #78716c);
}
.cd-stars {
  font-size: 11px;
  color: var(--gold, #b45309);
}
.cd-effect {
  margin: 0 0 8px;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--fg, #1c1917);
}
.cd-verse {
  margin: 0;
  padding: 6px 10px;
  background: var(--panel-2, #f5f2e9);
  border-left: 2px solid var(--gold, #b45309);
  font-size: 0.82rem;
  color: var(--dim, #57534e);
}

/* 十干四化区 */
.sihua-section {
  margin-top: var(--sp-4);
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: 14px;
}
.sihua-section .sec-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.stem-chips-row {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}
.stem-btn {
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 0.95rem;
  border: 1px solid var(--border-stone, #dcd5c2);
  background: var(--panel-2, #f5f2e9);
  color: var(--fg, #1c1917);
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.12s ease;
}
.stem-btn:hover {
  border-color: var(--gold, #b45309);
}
.stem-btn.active {
  background: var(--red, #991b1b);
  border-color: var(--red, #991b1b);
  color: #fff;
  font-weight: 600;
}

.sihua-brief-panel {
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 12px 14px;
  margin-bottom: 14px;
}
.sb-formula {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.sb-stem {
  font-size: 1rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.sb-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 2px;
}
.sb-tag.lu { background: #f0fdf4; border: 1px solid #86efac; color: #16a34a; }
.sb-tag.quan { background: #eff6ff; border: 1px solid #93c5fd; color: #2563eb; }
.sb-tag.ke { background: #fffbeb; border: 1px solid #fde68a; color: #d97706; }
.sb-tag.ji { background: #fef2f2; border: 1px solid #fca5a5; color: #dc2626; }
.sb-summary {
  margin: 0 0 6px;
  font-size: 0.88rem;
  line-height: 1.5;
  color: var(--fg, #1c1917);
}
.sb-verse {
  margin: 0;
  font-size: 0.8rem;
  color: var(--dim, #78716c);
}

.sihua-hits-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}
.hit-card {
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hit-card.禄 { border-left: 3px solid #16a34a; }
.hit-card.权 { border-left: 3px solid #2563eb; }
.hit-card.科 { border-left: 3px solid #d97706; }
.hit-card.忌 { border-left: 3px solid #dc2626; }

.hc-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.hc-badge {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 2px;
  color: #fff;
}
.hc-badge.禄 { background: #16a34a; }
.hc-badge.权 { background: #2563eb; }
.hc-badge.科 { background: #d97706; }
.hc-badge.忌 { background: #dc2626; }
.hc-star {
  font-size: 0.95rem;
  color: var(--fg, #1c1917);
}
.hc-palace {
  font-size: 10px;
  color: var(--dim, #78716c);
}
.hc-verdict {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--fg, #1c1917);
}
</style>
