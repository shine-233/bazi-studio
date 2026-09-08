<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ELE_B, ELE_S, nayinOf } from '../lib/constants'
import type { Element } from '../lib/constants'
import { THEME_SPRITE_PALS } from '../data/themes'
import { currentTheme } from '../data/themes'
import { Pillar, shiShen } from '../lib/engine'
import { buildTaoess } from '../data/sageSprite'
import { ELEMENT_SPIRITS, spritePixels, ZODIAC_SPRITES } from '../data/pillarSprites'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

const props = defineProps<{ ps: Pillar; hide?: string[][] }>()
/* v2 四张牌一上来全是背面朝上，自己的四柱得先点四下才看得见——牌背纹样再好看，
   也不该拦在这一页的主数据前面。现在正面朝上，想看牌背点一下就翻过去（翻牌声、
   道长小像、主题底纹一样不少）。入场那串 rotateY(88deg) 逐张开局动画一并删掉。 */
const backs = ref<boolean[]>([false, false, false, false])

/** 新主题 id → 牌背小像调色板 key */
const THEME_PAL_MAP: Record<string, string> = {
  zixiao: 'xuan',
  shuimo: 'shui',
  zhusha: 'zhu',
  qingci: 'qing',
  xinghan: 'zi',
  yanzhi: 'zhu',
  liujin: 'xuan',
}

/** 皮肤联动：牌背道长小像随主题换色（监听 html[data-theme] 变化保持响应） */
const liveTheme = ref(currentTheme())
let themeObs: MutationObserver | null = null
onMounted(() => {
  themeObs = new MutationObserver(() => (liveTheme.value = currentTheme()))
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
})
onBeforeUnmount(() => themeObs?.disconnect())

/** 牌背女道士：年月日时四张牌各由一位当值女道士看管，袍色随主题 */
const BACK_MAIDENS = ['qingxuan', 'danxia', 'xinglan', 'suwen']

const backPal = computed(() => {
  const pal = THEME_SPRITE_PALS[THEME_PAL_MAP[liveTheme.value] ?? liveTheme.value] ?? THEME_SPRITE_PALS.xuan!
  return { R: pal.R, D: pal.D, Y: pal.Y }
})

function backPixelsOf(i: number) {
  // 保留每位女道士自己的道袍配色（区分度优先），仅主题为朱砂时统一换赤袍
  const theme = liveTheme.value
  if (theme === 'zhu') return buildTaoess(BACK_MAIDENS[i % BACK_MAIDENS.length]!, backPal.value)
  return buildTaoess(BACK_MAIDENS[i % BACK_MAIDENS.length]!)
}

/** 主题专属牌背纹样：每套皮肤的卡背都是独一份。
    v3 把颜色换成各主题自己的朱/靛（原来六套统一用 v2 的 #e8c473 系）。 */
const BACK_PATTERNS: Record<string, string> = {
  xuan: `<svg xmlns='http://www.w3.org/2000/svg' width='46' height='46'><g fill='none' stroke='%23b8362b' stroke-opacity='.26'><circle cx='23' cy='23' r='9'/><path d='M0 23h10M36 23h10M23 0v10M23 36v10'/></g><circle cx='23' cy='23' r='1.6' fill='%23b8362b' fill-opacity='.4'/></svg>`,
  yue: `<svg xmlns='http://www.w3.org/2000/svg' width='52' height='40'><g fill='none' stroke='%2323557f' stroke-opacity='.24' stroke-width='2'><path d='M4 30q12-14 24-2t24-2'/><path d='M0 16q10-10 20-3'/></g></svg>`,
  zhu: `<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><rect x='8' y='8' width='28' height='28' fill='none' stroke='%23e0705f' stroke-opacity='.26'/><circle cx='22' cy='22' r='6.5' fill='none' stroke='%23e0705f' stroke-opacity='.32'/><path d='M22 15.5v13M18.8 18.5l6.4 7M25.2 18.5l-6.4 7' stroke='%23ee8877' stroke-opacity='.3'/></svg>`,
  shui: `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='34'><g fill='none' stroke='%2333332c' stroke-opacity='.22' stroke-width='2'><path d='M0 12q14-12 28 0t28 0'/><path d='M-6 24q14-10 28 0t28 0t28 0'/></g></svg>`,
  zi: `<svg xmlns='http://www.w3.org/2000/svg' width='50' height='50'><path d='M6 40L20 18l10 12 8-16 6 10' fill='none' stroke='%23b49ae0' stroke-opacity='.3'/><circle cx='20' cy='18' r='1.8' fill='%23d3c4f0' fill-opacity='.5'/><circle cx='38' cy='14' r='1.4' fill='%2386bfae' fill-opacity='.45'/></svg>`,
  qing: `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48'><g fill='%23d8b45c' fill-opacity='.2'><circle cx='24' cy='17' r='5'/><circle cx='17' cy='27' r='5'/><circle cx='31' cy='27' r='5'/><circle cx='21' cy='35' r='4.4'/><circle cx='27' cy='35' r='4.4'/></g><circle cx='24' cy='27' r='3.4' fill='%23141a16' fill-opacity='.5'/></svg>`,
}
const backPattern = computed(() => {
  const svg = BACK_PATTERNS[liveTheme.value] ?? BACK_PATTERNS.xuan!
  return `url("data:image/svg+xml,${svg.replace(/\s+/g, ' ')}")`
})

const HEADS = ['年柱', '月柱', '日柱', '时柱']
const BRANCH_ANIMAL = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']
const ZHI_ORDER = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

function spiritOf(gan: string) {
  const ele = ELE_S[gan]
  if (!ele) return null
  const def = ELEMENT_SPIRITS[ele]
  if (!def) return null
  return { def, pixels: spritePixels(def), ele }
}

function animalOf(zhi: string): string {
  return BRANCH_ANIMAL[ZHI_ORDER.indexOf(zhi)] ?? ''
}

function animalPixels(zhi: string) {
  const def = ZODIAC_SPRITES[animalOf(zhi)]
  if (!def) return []
  return spritePixels(def)
}

/** 十二生肖各自的兽性微动作：同一张兽像，动起来要像它自己 */
const Z_MOTION: Record<string, string> = {
  鼠: 'z-twitch',
  牛: 'z-sway-heavy',
  虎: 'z-pounce',
  兔: 'z-hop',
  龙: 'z-float',
  蛇: 'z-slither',
  马: 'z-gallop',
  羊: 'z-graze',
  猴: 'z-rock',
  鸡: 'z-peck',
  狗: 'z-wag',
  猪: 'z-roll',
}

const ANIMAL_DESCS: Record<string, string> = {
  鼠: '机警灵敏，善于储蓄筹谋，水德深沉。',
  牛: '敦厚勤勉，任劳任怨，土德坚固。',
  虎: '威严果决，敢为人先，木气勃发。',
  兔: '温和文雅，心思敏捷，纯阴内秀。',
  龙: '变幻莫测，志向远大，辰土蓄水。',
  蛇: '沉静机智，洞察秋毫，巳火通明。',
  马: '奔逸开朗，热情无羁，午火盛烈。',
  羊: '和平宽厚，柔顺守正，未土含燥。',
  猴: '颖悟多变，进退自如，申金刚利。',
  鸡: '守时重信，精细严明，酉金清纯。',
  狗: '忠贞勇毅，守御有方，戌土燥固。',
  猪: '真诚随和，福泽深长，亥水汪洋。',
}

const GAN_HE: Record<string, string> = {
  甲己: '中正之合·土',
  乙庚: '仁义之合·金',
  丙辛: '威制之合·水',
  丁壬: '仁寿之合·木',
  戊癸: '无情之合·火',
}

const ZHI_HE: Record<string, string> = {
  子丑: '六合·土',
  寅亥: '六合·木',
  卯戌: '六合·火',
  辰酉: '六合·金',
  巳申: '六合·水',
  午未: '六合·土/日月',
}

const ZHI_CHONG: Record<string, string> = {
  子午: '水火相冲',
  丑未: '湿燥相冲',
  寅申: '金木相冲',
  卯酉: '金木相冲',
  辰戌: '水火库冲',
  巳亥: '水火相冲',
}

const ZHI_XING: Record<string, string> = {
  子卯: '无礼之刑',
  卯子: '无礼之刑',
  寅巳: '持势之刑',
  巳申: '持势之刑',
  申寅: '持势之刑',
  丑戌: '无恩之刑',
  戌未: '无恩之刑',
  未丑: '无恩之刑',
  辰辰: '自刑',
  午午: '自刑',
  酉酉: '自刑',
  亥亥: '自刑',
}

const ZHI_SANHE: Record<string, string> = {
  申子: '申子半合水局',
  子辰: '子辰半合水局',
  申辰: '申辰拱水局',
  寅午: '寅午半合火局',
  午戌: '午戌半合火局',
  寅戌: '寅戌拱火局',
  亥卯: '亥卯半合木局',
  卯未: '卯未半合木局',
  亥未: '亥未拱木局',
  巳酉: '巳酉半合金局',
  酉丑: '酉丑半合金局',
  巳丑: '巳丑拱金局',
}

const ZHI_HAI: Record<string, string> = {
  子未: '相害·穿',
  丑午: '相害·穿',
  寅巳: '相害·穿',
  卯辰: '相害·穿',
  申亥: '相害·穿',
  酉戌: '相害·穿',
}

const REL_DESCS: Record<string, string> = {
  he: '气机相亲合和，吉者增吉，羁绊相引，主情义绵长、气聚神和。',
  chong: '五行相击对冲，动变交战，主迁动变迁，需看本气胜衰与通关调候。',
  xing: '刑伤暗动，持势自峙或无礼相向，主是非纠葛，宜谦和修德化解。',
  hai: '暗害穿心，破坏隐蔽，主亲朋失和或谋事中阻，喜见德星照临。',
}

const activeChar = ref<{ type: 'gan' | 'zhi'; idx: number; val: string } | null>(null)
const hoveredRel = ref<RelationItem | null>(null)

function selectChar(type: 'gan' | 'zhi', idx: number, val: string): void {
  if (activeChar.value && activeChar.value.type === type && activeChar.value.idx === idx) {
    activeChar.value = null
    sfx.blip()
  } else {
    activeChar.value = { type, idx, val }
    sfx.chime(380 + idx * 30, 1.2, 0.05)
  }
}

function onAnimalClick(i: number, animal: string): void {
  sfx.ding()
  toast(`${HEADS[i]}生肖【${animal}】：${ANIMAL_DESCS[animal] ?? '灵动巡游'}`)
}

export interface RelationItem {
  type: 'gan' | 'zhi'
  i1: number
  i2: number
  label: string
  kind: 'he' | 'chong' | 'xing' | 'hai'
  kindName: string
  detail: string
}

const allRelations = computed<RelationItem[]>(() => {
  const ps = props.ps
  if (!ps || ps.length < 4) return []
  const rels: RelationItem[] = []

  // 天干五合
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const g1 = ps[i]![0]!
      const g2 = ps[j]![0]!
      const k1 = g1 + g2
      const k2 = g2 + g1
      if (GAN_HE[k1] || GAN_HE[k2]) {
        rels.push({
          type: 'gan',
          i1: i,
          i2: j,
          label: `${HEADS[i]}${HEADS[j]}：${g1}${g2}${GAN_HE[k1] ?? GAN_HE[k2]}`,
          kind: 'he',
          kindName: '天干五合',
          detail: `【${g1}与${g2}相合】：${GAN_HE[k1] ?? GAN_HE[k2]}。${REL_DESCS.he}`,
        })
      }
    }
  }

  // 地支六合、三合、六冲、相刑、相害
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const z1 = ps[i]![1]!
      const z2 = ps[j]![1]!
      const k1 = z1 + z2
      const k2 = z2 + z1
      if (ZHI_HE[k1] || ZHI_HE[k2]) {
        rels.push({
          type: 'zhi',
          i1: i,
          i2: j,
          label: `${HEADS[i]}${HEADS[j]}：${z1}${z2}${ZHI_HE[k1] ?? ZHI_HE[k2]}`,
          kind: 'he',
          kindName: '地支六合',
          detail: `【${z1}与${z2}相合】：${ZHI_HE[k1] ?? ZHI_HE[k2]}。${REL_DESCS.he}`,
        })
      }
      if (ZHI_SANHE[k1] || ZHI_SANHE[k2]) {
        rels.push({
          type: 'zhi',
          i1: i,
          i2: j,
          label: `${HEADS[i]}${HEADS[j]}：${ZHI_SANHE[k1] ?? ZHI_SANHE[k2]}`,
          kind: 'he',
          kindName: '三合气象',
          detail: `【${z1}与${z2}合气】：${ZHI_SANHE[k1] ?? ZHI_SANHE[k2]}。三合水/火/木/金局，气聚专旺。`,
        })
      }
      if (ZHI_CHONG[k1] || ZHI_CHONG[k2]) {
        rels.push({
          type: 'zhi',
          i1: i,
          i2: j,
          label: `${HEADS[i]}${HEADS[j]}：${z1}${z2}六冲（${ZHI_CHONG[k1] ?? ZHI_CHONG[k2]}）`,
          kind: 'chong',
          kindName: '地支六冲',
          detail: `【${z1}与${z2}六冲】：${ZHI_CHONG[k1] ?? ZHI_CHONG[k2]}。${REL_DESCS.chong}`,
        })
      }
      if (ZHI_XING[k1] || ZHI_XING[k2]) {
        rels.push({
          type: 'zhi',
          i1: i,
          i2: j,
          label: `${HEADS[i]}${HEADS[j]}：${z1}${z2}相刑（${ZHI_XING[k1] ?? ZHI_XING[k2]}）`,
          kind: 'xing',
          kindName: '地支相刑',
          detail: `【${z1}与${z2}相刑】：${ZHI_XING[k1] ?? ZHI_XING[k2]}。${REL_DESCS.xing}`,
        })
      }
      if (ZHI_HAI[k1] || ZHI_HAI[k2]) {
        rels.push({
          type: 'zhi',
          i1: i,
          i2: j,
          label: `${HEADS[i]}${HEADS[j]}：${z1}${z2}${ZHI_HAI[k1] ?? ZHI_HAI[k2]}`,
          kind: 'hai',
          kindName: '地支相害',
          detail: `【${z1}与${z2}穿害】：${ZHI_HAI[k1] ?? ZHI_HAI[k2]}。${REL_DESCS.hai}`,
        })
      }
    }
  }

  return rels
})

const visibleRelations = computed(() => {
  if (hoveredRel.value) return [hoveredRel.value]
  if (activeChar.value) {
    return allRelations.value.filter(
      (r) =>
        r.type === activeChar.value!.type &&
        (r.i1 === activeChar.value!.idx || r.i2 === activeChar.value!.idx),
    )
  }
  return allRelations.value
})

const focusedRelation = computed(() => {
  if (hoveredRel.value) return hoveredRel.value
  if (activeChar.value) {
    return (
      allRelations.value.find(
        (r) =>
          r.type === activeChar.value!.type &&
          (r.i1 === activeChar.value!.idx || r.i2 === activeChar.value!.idx),
      ) ?? null
    )
  }
  return null
})

function calcArcD(r: RelationItem): string {
  const x1 = (r.i1 + 0.5) * 250
  const x2 = (r.i2 + 0.5) * 250
  const midX = (x1 + x2) * 0.5
  const span = Math.abs(r.i2 - r.i1)

  if (r.type === 'gan') {
    const y = 84
    const curveY = y - span * 36
    return `M ${x1} ${y} Q ${midX} ${curveY} ${x2} ${y}`
  } else {
    const y = 205
    const curveY = y + span * 42
    return `M ${x1} ${y} Q ${midX} ${curveY} ${x2} ${y}`
  }
}

function calcArcMid(r: RelationItem): { x: number; y: number } {
  const x1 = (r.i1 + 0.5) * 250
  const x2 = (r.i2 + 0.5) * 250
  const midX = (x1 + x2) * 0.5
  const span = Math.abs(r.i2 - r.i1)
  if (r.type === 'gan') {
    return { x: midX, y: 84 - span * 18 }
  } else {
    return { x: midX, y: 205 + span * 21 }
  }
}

function ganEle(p: string): Element | null {
  return ELE_S[p] ?? null
}
function zhiEle(p: string): Element | null {
  return ELE_B[p] ?? null
}

function toggle(i: number): void {
  backs.value[i] = !backs.value[i]
  sfx.flip()
}

/** 触屏没有 hover/title：点藏干、纳音格子直接把内容 toast 出来 */
function showCanggan(i: number): void {
  sfx.blip()
  toast('地支藏干：' + (props.hide?.[i]?.join('、') ?? '—'))
}
function showNayin(p: string): void {
  sfx.blip()
  toast('纳音五行：' + nayinOf(p[0], p[1]))
}
</script>

<template>
  <div class="pillars-wrap">
    <!-- 四柱气机连带摘要 -->
    <div v-if="allRelations.length > 0" class="relations-summary">
      <span class="rel-badge-title">四柱气机连带：</span>
      <span
        v-for="(r, ri) in allRelations"
        :key="ri"
        class="rel-pill"
        :class="[r.kind, { active: (hoveredRel === r) || (activeChar && (activeChar.idx === r.i1 || activeChar.idx === r.i2)) }]"
        @mouseenter="hoveredRel = r"
        @mouseleave="hoveredRel = null"
        @click="hoveredRel = (hoveredRel === r ? null : r); sfx.tick()"
      >
        {{ r.label }}
      </span>
    </div>

    <div class="pillars">
      <!-- 气机交感引力连线 SVG 覆盖层 -->
      <svg
        v-if="visibleRelations.length > 0"
        class="qi-mesh-svg"
        viewBox="0 0 1000 300"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <g v-for="(r, ri) in visibleRelations" :key="ri" class="qi-arc-group" :class="[r.kind, r.type]">
          <path :d="calcArcD(r)" class="qi-arc-path" />
          <circle :cx="calcArcMid(r).x" :cy="calcArcMid(r).y" r="5" class="qi-node" />
        </g>
      </svg>

      <button
        v-for="(p, i) in props.ps" :key="i"
        class="pillar-flip"
        @click="toggle(i)"
      >
        <div class="flip-inner" :class="{ back: backs[i] }">
          <!-- 正面 -->
          <div class="face front" :class="`ele-${ganEle(p[0])}`">
            <div class="head">{{ HEADS[i] }}<span v-if="i === 2" class="dm-badge">日主</span></div>
            <div class="row-top">
              <span
                class="big-gan clickable-char"
                :class="{ 'char-on': activeChar?.type === 'gan' && activeChar?.idx === i }"
                :title="`点击探查【${HEADS[i]}天干 ${p[0]}】气机连带`"
                @click.stop="selectChar('gan', i, p[0])"
              >{{ p[0] }}</span>
              <svg v-if="spiritOf(p[0])" class="mini-sprite s-bob" :style="{ animationDelay: `${i * 0.35}s` }" viewBox="0 0 8 12" shape-rendering="crispEdges">
                <rect v-for="(q, qi) in spiritOf(p[0])!.pixels" :key="qi"
                  :x="q.x" :y="q.y" width="1.05" height="1.05" :fill="q.fill" />
              </svg>
            </div>
            <div class="ten-god">{{ i === 2 ? '元神' : shiShen(props.ps[2]!, p[0]) }}</div>
            <div class="divider"></div>
            <div class="row-bottom">
              <svg
                class="mini-sprite wide clickable-animal"
                :class="Z_MOTION[animalOf(p[1])] ?? ''"
                viewBox="0 0 11 10"
                shape-rendering="crispEdges"
                :title="`生肖·${animalOf(p[1])}，点击听心性`"
                @click.stop="onAnimalClick(i, animalOf(p[1]))"
              >
                <rect v-for="(q, qi) in animalPixels(p[1])" :key="qi"
                  :x="q.x" :y="q.y" width="1.05" height="1.05" :fill="q.fill" />
              </svg>
              <span
                class="big-zhi clickable-char"
                :class="[zhiEle(p[1]) ? `ele-${zhiEle(p[1])}` : '', { 'char-on': activeChar?.type === 'zhi' && activeChar?.idx === i }]"
                :title="`点击探查【${HEADS[i]}地支 ${p[1]}】合冲刑会`"
                @click.stop="selectChar('zhi', i, p[1])"
              >{{ p[1] }}</span>
            </div>
            <div class="ten-god dim">{{ animalOf(p[1]) }} · {{ zhiEle(p[1]) }}</div>
            <div
              v-if="props.hide?.[i]?.length"
              class="canggan"
              :title="'地支藏干：' + props.hide[i]!.join('、')"
              :aria-label="'地支藏干：' + props.hide[i]!.join('、')"
              @click.stop="showCanggan(i)"
            >
              <span class="cg-label">藏</span><span v-for="(h, hi) in props.hide[i]" :key="hi" class="cg-gan">{{ h }}</span>
            </div>
            <div
              class="nayin"
              :title="'纳音五行：' + nayinOf(p[0], p[1])"
              :aria-label="'纳音五行：' + nayinOf(p[0], p[1])"
              @click.stop="showNayin(p)"
            >纳音·{{ nayinOf(p[0], p[1]) }}</div>
          </div>
          <!-- 背面：道长小像纹样 + 主题专属底纹 + 回纹边框与旋太极 -->
          <div class="face back-face" :style="{ backgroundImage: backPattern }">
            <svg class="back-orn" viewBox="0 0 60 84">
              <rect x="2.5" y="2.5" width="55" height="79" rx="2" fill="none" stroke="var(--gold)" stroke-width="1.4" opacity="0.8" />
              <rect x="5.5" y="5.5" width="49" height="73" rx="1" fill="none" stroke="var(--gold)" stroke-width="0.6" opacity="0.45" />
              <g stroke="var(--teal)" stroke-width="0.9" fill="none" opacity="0.7">
                <path d="M9 15 v-6 h6 M51 15 v-6 h-6 M9 69 v6 h6 M51 69 v6 h-6" />
              </g>
              <circle cx="30" cy="42" r="17" fill="none" stroke="var(--gold)" stroke-width="0.8" opacity="0.6" stroke-dasharray="2.4 3.4" />
              <g class="back-taiji">
                <circle cx="30" cy="42" r="9.5" fill="var(--panel-3)" />
                <path d="M30 32.5 a9.5 9.5 0 0 1 0 19 a4.75 4.75 0 0 1 0 -9.5 a4.75 4.75 0 0 0 0 -9.5z" fill="var(--fg)" />
                <circle cx="30" cy="37.25" r="1.5" fill="var(--fg)" />
                <circle cx="30" cy="46.75" r="1.5" fill="var(--panel-3)" />
              </g>
              <text v-for="(g, gi) in ['☰', '☳', '☷', '☵']" :key="g"
                :x="[11, 49, 49, 11][gi]" :y="[14, 14, 78, 78][gi]"
                class="corner-gua">{{ g }}</text>
            </svg>
<svg class="back-sprite maiden" viewBox="0 0 26 29">
<rect v-for="(q, qi) in backPixelsOf(i)" :key="qi"
:x="q.x + 0.06" :y="q.y + 0.06" width="0.88" height="0.88" rx="0.22" :fill="q.fill" :opacity="(q.op ?? 1) * (0.93 + ((q.x * 7 + q.y * 13) % 5) * 0.0175)" />
            </svg>
            <span class="back-word">{{ ['天', '机', '阁', '签'][i] }}</span>
          </div>
        </div>
      </button>
    </div>

    <!-- 选中的气机深析卡 -->
    <transition name="drop">
      <div v-if="focusedRelation" class="qi-focus-card">
        <div class="qfc-head">
          <span class="qfc-tag" :class="focusedRelation.kind">{{ focusedRelation.kindName }}</span>
          <strong class="qfc-title">{{ focusedRelation.label }}</strong>
        </div>
        <p class="qfc-detail">{{ focusedRelation.detail }}</p>
      </div>
    </transition>
  </div>
</template>

<style scoped>
/* 四柱翻牌 · v3
   翻牌留着——「点击卡片听翻牌声」是这页的招牌动作。删掉的是压在牌面上的四层特效：
   .front::after 的斜向高光扫过、干支的 text-shadow 0 0 22px 辉光、
   165deg 渐变牌面、牌背那个九秒一圈的永动太极。
   顺手修一个真 bug：--acc 全站从未定义，var(--acc, #e8c473) 六套皮肤一直在吃
   v2 的金色兜底值，牌背边框根本没跟着主题走。
   这一轮再清三笔：开局那串 rotateY(88deg) translateY(18px) 的逐张入场（每张 +120ms、
   写死 0.55s）删净；干支两行原来是 2rem / 1.9rem 两个写死字号加 700 字重，
   刻本里同一柱的干与支是一般大的字，统一收到 --fs-h1 并落回 400；
   十四条精灵动画一直没有 prefers-reduced-motion 的出口，补上。 */
.pillars-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.relations-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  font-size: var(--fs-note);
}
.rel-badge-title {
  color: var(--dim);
  font-family: var(--display);
}
.rel-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--r-sm);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  color: var(--fg);
  font-size: 11px;
  transition: all var(--dur-fast) var(--ease-out);
}
.rel-pill.he { border-color: color-mix(in srgb, var(--gold) 50%, var(--line)); color: var(--gold); }
.rel-pill.chong { border-color: color-mix(in srgb, var(--red) 50%, var(--line)); color: var(--red); }
.rel-pill.xing { border-color: var(--dim); color: var(--dim); }
.rel-pill.active {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  outline: 1px solid var(--gold);
}

.clickable-char {
  cursor: pointer;
  border-radius: var(--r-sm);
  padding: 1px 4px;
  transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.clickable-char:hover {
  background: color-mix(in srgb, var(--gold) 14%, transparent);
}
.clickable-char.char-on {
  background: color-mix(in srgb, var(--gold) 20%, transparent);
  outline: var(--rule-hair) solid var(--gold);
}

.clickable-animal {
  cursor: pointer;
  transition: transform var(--dur-fast) var(--ease-out);
}
.clickable-animal:hover {
  transform: scale(1.18);
}

.pillars {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--sp-3);
  perspective: 1100px;
}

.qi-mesh-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 8;
  overflow: visible;
}

.qi-arc-group {
  opacity: 0.88;
  transition: opacity 0.25s ease;
}

.qi-arc-path {
  fill: none;
  stroke: var(--gold);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-dasharray: 6 3;
  animation: qi-flow 2.2s linear infinite;
}

.qi-arc-group.chong .qi-arc-path {
  stroke: var(--red);
}

.qi-arc-group.xing .qi-arc-path {
  stroke: var(--dim);
}

.qi-arc-group.hai .qi-arc-path {
  stroke: var(--teal);
}

.qi-node {
  fill: var(--gold);
  stroke: var(--bg);
  stroke-width: 1.5;
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2));
}

.qi-arc-group.chong .qi-node {
  fill: var(--red);
}

@keyframes qi-flow {
  from {
    stroke-dashoffset: 36;
  }
  to {
    stroke-dashoffset: 0;
  }
}

.qi-focus-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-left: 3px solid var(--gold);
  padding: var(--sp-3) var(--sp-4);
  border-radius: var(--r-sm);
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}

.qfc-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.qfc-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: var(--r-sm);
  font-family: var(--display);
  background: var(--gold);
  color: #fff;
}

.qfc-tag.chong {
  background: var(--red);
}

.qfc-tag.xing {
  background: var(--dim);
}

.qfc-tag.hai {
  background: var(--teal);
}

.qfc-title {
  font-size: var(--fs-sub);
  color: var(--fg);
}

.qfc-detail {
  margin: 0;
  font-size: var(--fs-note);
  color: var(--dim);
  line-height: 1.6;
}
/* 牌是 <button>，得把全局印章按钮的字族/字距还原，否则 0.18em 字距会传给牌面小字 */
.pillar-flip {
  background: none;
  border: none;
  padding: 0;
  min-height: 0;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  cursor: pointer;
}
/* 牌面没有自己的边框可描，聚焦环画在整张牌外面 */
.pillar-flip:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 3px; }

.flip-inner {
  position: relative;
  transform-style: preserve-3d;
  /* 原为 cubic-bezier(0.34, 1.2, 0.5, 1)：牌翻过去还要回弹一下 */
  transition: transform var(--dur-med) var(--ease-out);
}
.flip-inner.back { transform: rotateY(180deg); }

.face {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  border-radius: var(--r-md);
  padding: var(--sp-3) var(--sp-2);
  text-align: center;
  min-height: 208px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--sp-1);
}

/* 牌面＝压了双框的一张纸：外框墨线、块首朱线、内框淡朱 */
.front {
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-top: var(--rule-head) solid var(--gold);
  position: relative;
  overflow: hidden;
}
.front::before {
  content: '';
  position: absolute;
  inset: var(--sp-1);
  border: var(--rule-hair) solid color-mix(in srgb, var(--gold) 22%, transparent);
  pointer-events: none;
}
.pillar-flip:hover .front { border-color: var(--gold); background: var(--panel-3); }

.back-face {
  position: absolute;
  inset: 0;
  transform: rotateY(180deg);
  background: var(--panel-2);
  border: var(--rule-hair) solid color-mix(in srgb, var(--gold) 34%, var(--line));
  align-items: center;
  justify-content: center;
}
.back-orn { position: absolute; inset: 6% 7%; width: 86%; height: 88%; pointer-events: none; }
.corner-gua { fill: var(--teal); opacity: 0.55; font-size: 6.4px; font-family: var(--display); }
.back-sprite { width: 34%; height: auto; image-rendering: pixelated; position: relative; margin-top: var(--sp-5); }
.back-word {
  font-family: var(--display);
  color: var(--gold);
  font-size: var(--fs-sub);
  letter-spacing: var(--ls-eyebrow);
  padding-left: var(--ls-eyebrow);
  margin-top: var(--sp-1);
}

.head { font-size: var(--fs-note); color: var(--dim); letter-spacing: var(--ls-cap); padding-left: var(--ls-cap); }
/* 日主是方章，不是药丸胶囊 */
.dm-badge {
  display: inline-block;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: var(--fs-note);
  border-radius: var(--r-sm);
  padding: 0 var(--sp-1);
  margin-left: var(--sp-1);
  letter-spacing: 0;
  vertical-align: 1px;
}
.row-top { display: flex; align-items: center; justify-content: center; gap: var(--sp-2); }
.row-bottom { display: flex; align-items: center; justify-content: center; gap: var(--sp-2); }
/* 干支是刻上去的，不发光也不加粗：原来两行各挂 20–22px 的 currentColor 辉光，
   字号还分了 2rem / 1.9rem 两档 */
.big-gan,
.big-zhi { font-size: var(--fs-h1); font-family: var(--display); line-height: var(--lh-display); }
.mini-sprite { width: 26px; height: 39px; }
.mini-sprite.wide { width: 34px; height: 31px; }

/* 兽性微动作：幅度克制，动得像它自己而不是像抽风。
   v2 是 8 个精灵同时永动，主结果卡整屏都在抖；v3 想让它们默认停在第一帧，
   悬停/键盘聚焦到那张牌才动——十二头兽的动作定义一条没删。 */
.mini-sprite { transform-origin: 50% 85%; }
.s-bob { animation: s-bob 3.2s ease-in-out infinite; }
@keyframes s-bob {
  0%, 100% { translate: 0 0; }
  50% { translate: 0 -1.6px; }
}
.z-twitch { animation: z-twitch 2.1s steps(2, jump-none) infinite; }
@keyframes z-twitch {
  0%, 88%, 100% { translate: 0 0; }
  90% { translate: -0.8px 0; }
  94% { translate: 0.8px 0; }
}
.z-sway-heavy { animation: z-sway 4.4s ease-in-out infinite; }
@keyframes z-sway {
  0%, 100% { rotate: 0deg; }
  30% { rotate: -2.2deg; }
  55% { rotate: 1.6deg; }
}
.z-pounce { animation: z-pounce 3.6s ease-in-out infinite; }
@keyframes z-pounce {
  0%, 62%, 100% { scale: 1 1; }
  70% { scale: 1.06 0.92; }
  82% { scale: 0.95 1.08; translate: 0 -1px; }
}
.z-hop { animation: z-hop 2.6s ease-in-out infinite; }
@keyframes z-hop {
  0%, 46%, 100% { translate: 0 0; }
  52% { translate: 0 -3px; scale: 1.04 0.96; }
  60% { translate: 0 0; }
  66% { translate: 0 -2.2px; }
  74% { translate: 0 0; }
}
.z-float { animation: z-float 3.8s ease-in-out infinite; }
@keyframes z-float {
  0%, 100% { translate: 0 0; rotate: 0deg; }
  33% { translate: 0.7px -2.4px; rotate: 1.6deg; }
  66% { translate: -0.7px -1.1px; rotate: -1.6deg; }
}
.z-slither { animation: z-slither 3s ease-in-out infinite; }
@keyframes z-slither {
  0%, 100% { translate: 0 0; rotate: 0deg; }
  25% { translate: 1.1px 0; rotate: 2.6deg; }
  75% { translate: -1.1px 0; rotate: -2.6deg; }
}
.z-gallop { animation: z-gallop 1.9s ease-in-out infinite; }
@keyframes z-gallop {
  0%, 40%, 100% { translate: 0 0; }
  48% { translate: 0 -2.4px; rotate: -1.5deg; }
  58% { translate: 0 0; }
  68% { translate: 0 -1.7px; rotate: 1.2deg; }
  78% { translate: 0 0; }
}
.z-graze { animation: z-graze 4s ease-in-out infinite; }
@keyframes z-graze {
  0%, 55%, 100% { rotate: 0deg; translate: 0 0; }
  70% { rotate: 2.4deg; translate: 0 0.9px; }
  84% { rotate: 2.4deg; translate: 0 0.9px; }
}
.z-rock { animation: z-rock 2.4s ease-in-out infinite; }
@keyframes z-rock {
  0%, 100% { rotate: 0deg; translate: 0 0; }
  28% { rotate: -4deg; translate: -0.6px 0; }
  62% { rotate: 3.4deg; translate: 0.6px 0; }
}
.z-peck { animation: z-peck 2.8s ease-in-out infinite; }
@keyframes z-peck {
  0%, 74%, 100% { translate: 0 0; rotate: 0deg; }
  80% { translate: 0 1.1px; rotate: 3deg; }
  86% { translate: 0 0; rotate: 0deg; }
  91% { translate: 0 1.1px; rotate: 3deg; }
}
.z-wag { animation: z-wag 1.7s ease-in-out infinite; }
@keyframes z-wag {
  0%, 100% { rotate: -2.4deg; }
  50% { rotate: 2.4deg; }
}
.z-roll { animation: z-roll 4.8s ease-in-out infinite; }
@keyframes z-roll {
  0%, 64%, 100% { rotate: 0deg; translate: 0 0; }
  76% { rotate: 6deg; translate: 1px 0.5px; }
  88% { rotate: -4deg; translate: -1px 0.5px; }
}
/* 「默认停住，悬停才动」这两条必须压在所有 .s-bob/.z-* 后面：animation 简写会把
   animation-play-state 一起重置成 running，写在前面等于没写——v3 上一版就写在前面，
   于是八个精灵照旧一直在动，等于这条没生效。 */
.mini-sprite { animation-play-state: paused; }
.pillar-flip:hover .mini-sprite,
.pillar-flip:focus-visible .mini-sprite { animation-play-state: running; }
.ten-god { font-size: var(--fs-note); color: var(--gold); min-height: 1.1em; }
.nayin {
  font-size: var(--fs-note);
  color: var(--dim);
  border-top: var(--rule-hair) dashed var(--line);
  margin-top: var(--sp-1);
  padding-top: var(--sp-1);
  cursor: help;
}
.canggan {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-1);
  margin-top: var(--sp-1);
  cursor: pointer;
}
.cg-label {
  font-size: var(--fs-note);
  color: var(--teal);
  border: var(--rule-hair) solid var(--teal);
  border-radius: var(--r-sm);
  padding: 0 3px;
}
.cg-gan { font-size: var(--fs-note); color: var(--dim); font-family: var(--display); }
.divider { height: var(--rule-hair); background: var(--line); margin: var(--sp-2) var(--sp-3); }
.dim { color: var(--dim); }

/* 减动效：牌照旧能翻（那是功能），但不做补间；十二头兽与元神一律停在第一帧 */
@media (prefers-reduced-motion: reduce) {
  .flip-inner { transition: none; }
  .mini-sprite,
  .pillar-flip:hover .mini-sprite,
  .pillar-flip:focus-visible .mini-sprite { animation: none; }
}

@media (max-width: 720px) {
  .pillars { gap: var(--sp-2); }
  .face { min-height: 168px; padding: var(--sp-2) var(--sp-1); }
  .mini-sprite { width: 19px; height: 28px; }
  .mini-sprite.wide { width: 25px; height: 23px; }
}
</style>
