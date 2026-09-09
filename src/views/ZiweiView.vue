<script setup lang="ts">
import DecryptTitle from '../components/DecryptTitle.vue'
import ZiweiSky3D from '../components/ZiweiSky3D.vue'
import { computed, ref } from 'vue'
import { ziweiFromDate } from '../lib/runtime'
import type { ZiweiChart } from '../lib/ziwei'
import { starSpritePixels, STAR_PERSONAS, starAccent } from '../data/starSprites'
import { brightnessOf } from '../data/starBrightness'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import ShareButton from '../components/ShareButton.vue'
import VermilionSeal from '../components/VermilionSeal.vue'
import ZiweiDecadeSlider from '../components/ZiweiDecadeSlider.vue'
import ZiweiSanfangBench from '../components/ZiweiSanfangBench.vue'
import ZiweiTransitWorkbench from '../components/ZiweiTransitWorkbench.vue'
import ZiweiNexusWorkbench from '../components/ZiweiNexusWorkbench.vue'
import { HUA } from '../lib/constants'

/** 主星亮度小字（庙旺得利平不陷）；查不到的星返回 null，标签自动隐藏 */
function briOf(star: string, ganzhi: string) {
  return brightnessOf(star, ganzhi)
}

interface ScoredDetail { palace: string; stars: string[]; delta: number }
interface Scored { score: number; detail: ScoredDetail[] }

interface DecadeTransitPayload {
  palaceIndex: number
  mingIdx: number
  caiIdx: number
  guanIdx: number
  qianIdx: number
  stem: string
  sihuaStars: [string, string, string, string]
  sihuaPalaceIndices: [number, number, number, number]
}

const dt = ref('2002-10-26')
const tm = ref('10:15')
const gender = ref(1)
const zc = ref<ZiweiChart | null>(null)
const scored = ref<Scored | null>(null)
const pillars = ref<string[]>([])
const sel = ref<number | null>(null)
const skyMode = ref(false)
const decadeTransit = ref<DecadeTransitPayload | null>(null)

const birthYear = computed(() => {
  const dtp = dt.value.split('-').map(Number)
  return dtp[0] ?? 2002
})

function onDecadeTransit(info: DecadeTransitPayload | null): void {
  decadeTransit.value = info
}

const PALACE_MEANING: Record<string, string> = {
  命宫: '自我禀赋、格局层次与一生总纲。',
  兄弟: '手足缘分、合作伙伴与竞争关系。',
  夫妻: '婚姻感情、亲密关系的样貌。',
  子女: '子女缘、创造力与下属学生。',
  财帛: '财源形态与求财方式。',
  疾厄: '健康底子与情绪模式。',
  迁移: '外出机遇、远行与社会舞台。',
  交友: '人际网络、众生缘与贵人类型。',
  官禄: '事业形态、成就方向与社会位置。',
  田宅: '家运根基、不动产与家庭氛围。',
  福德: '精神生活、兴趣享受与福报。',
  父母: '父母长辈、庇护来源与文书相貌。',
}

// 十二宫按地支顺序排布；命宫高亮
function calc(): void {
  const dtp = dt.value.split('-').map(Number)
  const tmp = tm.value.split(':').map(Number)
  if (dtp.length < 3 || tmp.length < 2) return toast('日期和时间都填全才能起盘哦')
  sfx.gong()
  const r = ziweiFromDate(dtp[0]!, dtp[1]!, dtp[2]!, tmp[0]!, tmp[1]!, gender.value)
  zc.value = r.zc
  scored.value = r.scored
  pillars.value = [...r.pillars]
  sel.value = null
}

/** 分享卡：四柱大字 + 命宫/五行局 + 三方四正总分 + 四化，不走七维分数条 */
const shareSpec = computed(() => {
  const z = zc.value
  const s = scored.value
  if (!z || !s) return null
  return {
    title: `${z.palaces[z.mingIndex]!.ganzhi.slice(0, 2)} 命宫 · ${z.juName}`,
    subtitle: `紫微斗数十二宫 · 三方四正 ${s.score.toFixed(1)} / 10 · 天机阁`,
    pillars: pillars.value,
    total: `${s.score.toFixed(1)} / 10`,
    notes: [
      `四化：${Object.entries(z.siHua).map(([k, v]) => k + v).join(' · ')}`,
      '安星度数严依古典全书 · 诸星交涉当会意于十二宫变',
    ],
    footer: '天机阁 · 子平 × 紫微量化研究工坊',
  }
})

function pick(i: number): void {
  sel.value = sel.value === i ? null : i
  sfx.blip()
}

function scrollToWorkbench(id: string): void {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    sfx.flip(0.06)
  }
}

/** 十二宫在 4×4 盘面上的行列位置 */
const RC: Array<[number, number]> = [
  [0, 0], [0, 1], [0, 2], [0, 3],
  [1, 3], [2, 3], [3, 3],
  [3, 2], [3, 1], [3, 0],
  [2, 0], [1, 0],
]

const hovered = ref<number | null>(null)
const activePalace = computed<number | null>(() => (hovered.value !== null ? hovered.value : sel.value))
const isHoverPreview = computed(() => hovered.value !== null && hovered.value !== sel.value)

function hoverPalace(i: number): void {
  if (hovered.value === i) return
  hovered.value = i
  if (sel.value === null) sfx.tick()
}

function unhoverPalace(i: number): void {
  if (hovered.value === i) hovered.value = null
}

function pickPalace(i: number): void {
  pick(i)
  if (sel.value !== null) {
    sfx.chime(440, 0.4, 0.04)
  }
}

function palaceCenter(i: number): { x: number; y: number } {
  const [r, c] = RC[i]!
  return { x: c * 25 + 12.5, y: r * 25 + 12.5 }
}

function isFang(i: number): boolean {
  if (activePalace.value === null) return false
  const p0 = activePalace.value
  return i === p0 || i === (p0 + 6) % 12 || i === (p0 + 4) % 12 || i === (p0 + 8) % 12
}

interface AspectLine {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
  type: 'opposition' | 'trine' | 'harmonic'
}

interface AspectNode {
  id: number
  x: number
  y: number
  isPivot: boolean
  isOpp: boolean
}

/** 三方四正星轨引力连线网络（对冲强轴 + 三合三角 + 翼线） */
const aspectNetwork = computed<{ lines: AspectLine[]; nodes: AspectNode[] }>(() => {
  if (activePalace.value === null) return { lines: [], nodes: [] }
  const p0 = activePalace.value
  const pOpp = (p0 + 6) % 12
  const pTrine1 = (p0 + 4) % 12
  const pTrine2 = (p0 + 8) % 12

  const pts: Record<number, { x: number; y: number }> = {
    [p0]: palaceCenter(p0),
    [pOpp]: palaceCenter(pOpp),
    [pTrine1]: palaceCenter(pTrine1),
    [pTrine2]: palaceCenter(pTrine2),
  }

  const lines: AspectLine[] = [
    // 1. 对冲主轴线（直穿中心枢纽）
    { id: `${p0}-${pOpp}`, x1: pts[p0]!.x, y1: pts[p0]!.y, x2: pts[pOpp]!.x, y2: pts[pOpp]!.y, type: 'opposition' },
    // 2. 三合拱照三角
    { id: `${p0}-${pTrine1}`, x1: pts[p0]!.x, y1: pts[p0]!.y, x2: pts[pTrine1]!.x, y2: pts[pTrine1]!.y, type: 'trine' },
    { id: `${p0}-${pTrine2}`, x1: pts[p0]!.x, y1: pts[p0]!.y, x2: pts[pTrine2]!.x, y2: pts[pTrine2]!.y, type: 'trine' },
    { id: `${pTrine1}-${pTrine2}`, x1: pts[pTrine1]!.x, y1: pts[pTrine1]!.y, x2: pts[pTrine2]!.x, y2: pts[pTrine2]!.y, type: 'harmonic' },
    // 3. 对宫与三合的辅翼连线
    { id: `${pTrine1}-${pOpp}`, x1: pts[pTrine1]!.x, y1: pts[pTrine1]!.y, x2: pts[pOpp]!.x, y2: pts[pOpp]!.y, type: 'harmonic' },
    { id: `${pTrine2}-${pOpp}`, x1: pts[pTrine2]!.x, y1: pts[pTrine2]!.y, x2: pts[pOpp]!.x, y2: pts[pOpp]!.y, type: 'harmonic' },
  ]

  const nodes: AspectNode[] = [p0, pOpp, pTrine1, pTrine2].map((idx) => ({
    id: idx,
    x: pts[idx]!.x,
    y: pts[idx]!.y,
    isPivot: idx === p0,
    isOpp: idx === pOpp,
  }))

  return { lines, nodes }
})

const showSihua = ref(true)

interface FlyingStarRay {
  type: 'lu' | 'quan' | 'ke' | 'ji'
  star: string
  label: string
  fromPalace: number
  toPalace: number
  fromName: string
  toName: string
  x1: number
  y1: number
  x2: number
  y2: number
  verdict: string
}

const flyingStars = computed<FlyingStarRay[]>(() => {
  if (sel.value === null || !zc.value) return []
  const origin = zc.value.palaces[sel.value]
  if (!origin) return []
  const gan = origin.ganzhi[0]
  const huas = HUA[gan]
  if (!huas || huas.length < 4) return []

  const types: Array<{ type: 'lu' | 'quan' | 'ke' | 'ji'; label: string; index: number }> = [
    { type: 'lu', label: '化禄', index: 0 },
    { type: 'quan', label: '化权', index: 1 },
    { type: 'ke', label: '化科', index: 2 },
    { type: 'ji', label: '化忌', index: 3 },
  ]

  const rays: FlyingStarRay[] = []
  const fromPt = palaceCenter(sel.value)

  types.forEach(({ type, label, index }) => {
    const star = huas[index]!
    const target = zc.value!.palaces.find((p) => p.mains.includes(star) || p.extras.includes(star))
    if (target) {
      const toPt = palaceCenter(target.index)
      let verdict = ''
      if (type === 'lu') {
        verdict = `【${origin.name}】宫干【${gan}】化禄入【${target.name}】（${star}）：主情深意切，财禄机遇自生，凡事得长辈或同侪襄助。`
      } else if (type === 'quan') {
        verdict = `【${origin.name}】宫干【${gan}】化权入【${target.name}】（${star}）：主威仪决断，掌控执着，在此宫位所辖事务中占主导威势。`
      } else if (type === 'ke') {
        verdict = `【${origin.name}】宫干【${gan}】化科入【${target.name}】（${star}）：主清雅名誉，文秀才华，逢灾解厄，有贵人解围。`
      } else {
        verdict = `【${origin.name}】宫干【${gan}】化忌入【${target.name}】（${star}）：主执着操劳，牵绊挂怀，凡事需深思熟虑，防因过激而生波澜。`
      }

      rays.push({
        type,
        star,
        label,
        fromPalace: sel.value!,
        toPalace: target.index,
        fromName: origin.name,
        toName: target.name,
        x1: fromPt.x,
        y1: fromPt.y,
        x2: toPt.x,
        y2: toPt.y,
        verdict,
      })
    }
  })

  return rays
})

/** 当前虚岁是否落在大限区间内（如 '4-13'），用于高亮「正在走的十年」 */
function inLimit(range: string): boolean {
  const dtp = dt.value.split('-').map(Number)
  const birthYear = dtp[0] ?? 2000
  const age = new Date().getFullYear() - birthYear + 1
  const [a, b] = range.split('-').map(Number)
  return age >= (a ?? 0) && age <= (b ?? 0)
}

/** 星曜分类 → 标签类名。两处消费：详情面板直接当全局 .tag 用，
 *  宫位格里把 'tag ' 换成 'st-' 用自家那套小方章。
 *  分类落到画面上不只有颜色：忌／煞那一档另加虚线框（见样式里的说明），
 *  因为 xuan 与 shui 的色板会让四档颜色塌成两档。 */
function starClass(s: string): string {
  if (s.endsWith('禄') || s.endsWith('权')) return 'tag teal'
  if (s.endsWith('科')) return 'tag gold'
  if (s.endsWith('忌') || ['擎羊', '陀罗', '火星', '铃星', '地空', '地劫'].some((x) => s.startsWith(x))) return 'tag red'
  if (['文昌', '文曲', '天魁', '天钺', '左辅', '右弼', '禄存'].some((x) => s.startsWith(x))) return 'tag teal'
  return 'tag'
}

/** 星曜一句话释义：悬停即显 */
const STAR_TIP: Record<string, string> = {
  紫微: '帝座。主尊贵领袖，定盘子的格局高度',
  天机: '军师星。主智谋灵动，善策划而易多思',
  太阳: '光明星。主博爱付出，男命亦看父亲',
  武曲: '财星。主行动力与决断，刚毅务实',
  天同: '福德星。主安逸享受，性情温和',
  廉贞: '次桃花。主原则与纪律，亦主感情纠葛',
  天府: '库星。主稳重守成，善于积累',
  太阴: '月亮星。主温柔细腻，女命亦看母亲',
  贪狼: '大桃花。主欲望才艺，交际手腕高明',
  巨门: '暗星。主口舌与钻研，靠口才吃饭',
  天相: '印星。主辅弼服务，是很好的二把手',
  天梁: '荫星。主庇护长寿，像家里的长辈',
  七杀: '将星。主开创魄力，人生起伏大',
  破军: '先锋星。主破旧立新，先破坏后建设',
  文昌: '文书吉星，利考试与契约',
  文曲: '才艺吉星，利口才与艺术',
  左辅: '平辈贵人，助力来自身边人',
  右弼: '异性贵人，助力温和绵长',
  禄存: '财禄吉星，一生不缺零花钱',
  天魁: '阳贵人是长辈缘的化身',
  天钺: '阴贵人暗中有助力',
  擎羊: '刑星。主冲突刀伤，冲劲的双刃剑',
  陀罗: '忌星。主拖延纠缠，磨人的耐心',
  火星: '火六煞之一。突发与急躁',
  铃星: '火六煞之一。阴火内烧',
  地空: '空亡之星。想法天马行空，财缘看淡',
  地劫: '劫煞之星。破耗与非常规',
}

function starList(mains: string): string[] {
  return mains.split(/\s+/).filter(Boolean)
}

/** 宫位小星签的悬浮释义：首行道号司职，次行星曜本义 */
function chipTip(st: string): string {
  const p = STAR_PERSONAS[st]
  return p ? `${p.ming} · ${p.title}\n${STAR_TIP[st] ?? st}` : (STAR_TIP[st] ?? st)
}

/** 点击详情面板的星曜：把这颗星的自述浮成一条批注 */
function speakStar(st: string): void {
  const p = STAR_PERSONAS[st]
  sfx.blip()
  toast(p ? `${st}·${p.ming}：「${p.hello}」` : `${st}：${STAR_TIP[st] ?? ''}`, 4600)
}

/** 宫位小星签的触屏路径：点一下浮出释义（悬停气泡在手机上不存在） */
function tapStar(st: string): void {
  sfx.blip()
  toast(`${st}：${STAR_TIP[st] ?? ''}`, 4200)
}
</script>

<template>
  <main class="page">
    <div class="card">
      <h2><DecryptTitle text="紫微斗数 · 十二宫垣星盘推步仪" /></h2>
      <p class="sub lead">五行局立命、紫府十四主星、六吉六煞诸曜与生年四化严密推步。点击任意宫位即刻洞见三方四正与飞星气数。</p>
      <div class="form-row">
        <div><label>公历出生日期</label><input v-model="dt" type="date" /></div>
        <div><label>出生时辰(24小时制)</label><input v-model="tm" type="time" /></div>
        <div><label>性别</label><select v-model="gender"><option :value="1">乾造（男）</option><option :value="0">坤造（女）</option></select></div>
        <div class="btn-cell"><button @click="calc()">✷ 步斗安星 · 排盘</button></div>
      </div>
    </div>

    <template v-if="zc && scored">
      <div class="card">
        <div class="board-head">
          <span class="tag gold">命宫在{{ zc.palaces[zc.mingIndex]!.ganzhi.slice(1) }}</span>
          <span class="tag">{{ zc.juName }}</span>
          <span class="tag teal">三方四正 {{ scored.score.toFixed(1) }} / 10</span>
          <span class="tag">大限{{ zc.forward ? '顺行' : '逆行' }} · 起限看宫角数字</span>
          <span class="sub sihua">四化：{{ Object.entries(zc.siHua).map(([s, h]) => s + h).join(' · ') }}</span>
          <button class="ghost sky-toggle" @click="skyMode = !skyMode; sfx.toggle()">
            {{ skyMode ? '⬚ 回到平面盘' : '✦ 升入星空' }}
          </button>
          <!-- 与上一枚钮之间不再另挂 margin：.board-head 自己有 var(--sp-2) 的 gap -->
          <ShareButton v-if="shareSpec" :spec="shareSpec" filename="tianji-ziwei.png" />
        </div>

        <!-- 图例：每一格就是宫位里那枚星签本身，不是另画一排色点。
             原来四类星靠四个颜色区分，可 xuan 里 --red 与 --gold 同色、shui 里
             --teal 与 --red 同色——四档一落到那两套皮肤上就塌成两档。现在忌／煞
             那一类改成虚线框，类别由框的画法带着走，颜色退为冗余的第二道。 -->
        <div class="legend-row" aria-label="星曜标记图例">
          <span class="lg"><i class="ex-mk st-teal">禄</i>禄 / 权 · 六吉星</span>
          <span class="lg"><i class="ex-mk st-gold">科</i>化科 · 文名</span>
          <span class="lg"><i class="ex-mk st-red">忌</i>化忌 / 煞星 · 虚线框</span>
          <span class="lg"><i class="ex-mk">辅</i>其余辅星</span>
          <span class="lg"><i class="ming-dot">命</i>命宫（朱印压角）</span>
          <span class="lg"><i class="bri bri-hi">庙</i><i class="bri bri-mid">得</i><i class="bri bri-lo">陷</i>主星亮度（庙旺得利平不陷）</span>
          <span class="lg note">点星听小传 · 点宫连三方四正</span>
        </div>

        <ZiweiSky3D
          v-if="skyMode"
          :palaces="zc.palaces"
          :ming-index="zc.mingIndex"
          :selected="sel"
          @select="pickPalace"
        />
        <div v-else class="ziwei-grid" :class="{ 'has-active': activePalace !== null }">
          <div
            v-for="(p, i) in zc.palaces"
            :key="i"
            class="palace"
            :class="{
              ming: p.index === zc.mingIndex,
              sel: sel === i,
              fang: isFang(i) && activePalace !== i,
              'aspect-pivot': activePalace === i,
              'aspect-opp': activePalace !== null && (activePalace + 6) % 12 === i,
            }"
          >
            <!-- 覆盖整格的透明按钮：与星曜按钮是兄弟节点，支持悬停与键盘探索 -->
            <button
              type="button"
              class="palace-hit"
              :aria-label="`选${p.name}，连出三方四正`"
              @click="pickPalace(i)"
              @mouseenter="hoverPalace(i)"
              @mouseleave="unhoverPalace(i)"
              @focus="hoverPalace(i)"
              @blur="unhoverPalace(i)"
            ></button>
            <span class="p-name">
              {{ p.name }}<i v-if="p.index === zc.mingIndex" class="ming-dot">命</i>
              <i v-if="zc.limits[p.index]" class="limit-tag" :class="{ now: inLimit(zc.limits[p.index]!) }">{{ zc.limits[p.index] }}</i>
              <i v-if="decadeTransit && decadeTransit.mingIdx === p.index" class="dec-badge ming" title="大限命宫">限命</i>
              <i v-if="decadeTransit && decadeTransit.caiIdx === p.index" class="dec-badge cai" title="大限财帛">限财</i>
              <i v-if="decadeTransit && decadeTransit.guanIdx === p.index" class="dec-badge guan" title="大限官禄">限官</i>
              <i v-if="decadeTransit && decadeTransit.qianIdx === p.index" class="dec-badge qian" title="大限迁移">限迁</i>
            </span>
            <span class="p-gz">{{ p.ganzhi }}</span>
            <span class="p-mains">
              <template v-if="p.mains">
                <button v-for="st in starList(p.mains)" :key="st" type="button" class="star" :data-tip="chipTip(st)" :aria-label="`听${st}的星曜小传`" @click.stop="tapStar(st)"><svg v-if="starSpritePixels(st).length" class="star-face" viewBox="0 0 12 13" shape-rendering="crispEdges"><rect v-for="(q, qi) in starSpritePixels(st)" :key="qi" :x="q.x" :y="q.y" width="1.04" height="1.04" :fill="q.fill" /></svg>{{ st }}<i v-if="briOf(st, p.ganzhi)" class="bri" :class="`bri-${briOf(st, p.ganzhi)!.rank <= 1 ? 'hi' : briOf(st, p.ganzhi)!.rank >= 5 ? 'lo' : 'mid'}`">{{ briOf(st, p.ganzhi)!.level }}</i></button>
              </template>
              <template v-else>空宫</template>
            </span>
            <span class="p-extras">
              <em v-for="x in p.extras.slice(0, 4)" :key="x" :class="starClass(x).replace('tag ', 'st-')">{{ x }}</em>
              <em v-if="p.extras.length > 4" class="more">+{{ p.extras.length - 4 }}</em>
            </span>
          </div>
          <!-- 星盘引力星轨连线网络 -->
          <svg
            v-if="activePalace !== null"
            class="fang-lines"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <!-- 飞星四化流光射线 (弧形粒子射线) -->
            <g v-if="showSihua && flyingStars.length" class="flying-stars-group">
              <path
                v-for="ray in flyingStars"
                :key="`fly-${ray.type}-${ray.star}`"
                :d="`M ${ray.x1} ${ray.y1} Q ${(ray.x1 + ray.x2) / 2 + (ray.type === 'lu' ? 6 : ray.type === 'ji' ? -6 : 3)} ${(ray.y1 + ray.y2) / 2 + (ray.type === 'quan' ? 6 : -4)}, ${ray.x2} ${ray.y2}`"
                class="flying-star-ray"
                :class="ray.type"
              />
              <circle
                v-for="ray in flyingStars"
                :key="`fly-pt-${ray.type}`"
                :cx="ray.x2"
                :cy="ray.y2"
                r="1.6"
                class="flying-star-endpoint"
                :class="ray.type"
              />
            </g>

            <!-- 对冲与三方引力连线 -->
            <line
              v-for="(l, li) in aspectNetwork.lines"
              :key="`line-${l.id}`"
              :x1="l.x1"
              :y1="l.y1"
              :x2="l.x2"
              :y2="l.y2"
              class="aspect-line"
              :class="[l.type, { preview: isHoverPreview }]"
              :style="{ '--delay': `${li * 0.05}s` }"
            />
            <!-- 枢纽节点星圈与金石标记 -->
            <g
              v-for="n in aspectNetwork.nodes"
              :key="`node-${n.id}`"
              class="aspect-node"
              :class="{ pivot: n.isPivot, opp: n.isOpp }"
            >
              <circle :cx="n.x" :cy="n.y" :r="n.isPivot ? 2.5 : 1.8" class="node-ring" />
              <circle :cx="n.x" :cy="n.y" :r="n.isPivot ? 1.0 : 0.7" class="node-dot" />
            </g>
          </svg>
          <div class="center-info">
            <div class="ci-bazi">
              <div v-for="(pz, k) in pillars" :key="k">{{ pz }}</div>
            </div>
            <div class="ci-seal-row">
              <VermilionSeal text="钦天鉴印" size="sm" shape="square" tip="钤印同参" />
            </div>
            <div class="note">四柱（八字）<br />与紫微同参</div>
          </div>
        </div>
      </div>

      <transition name="pop">
        <div v-if="sel !== null && zc.palaces[sel]" class="card">
          <h2>{{ zc.palaces[sel]!.name }}详情 · {{ zc.palaces[sel]!.ganzhi }}</h2>
          <p class="detail-mains">
            主星：
            <template v-if="zc.palaces[sel]!.mains">
              <span
                v-for="st in starList(zc.palaces[sel]!.mains)" :key="'d' + st"
                class="star-big" role="button" tabindex="0"
                :style="{ '--star-accent': starAccent(st) }"
                :data-tip="STAR_TIP[st] ?? st"
                @click="speakStar(st)" @keydown.enter="speakStar(st)"
              >
                <span class="bob-wrap">
                  <svg class="star-face big" viewBox="0 0 12 13"><rect v-for="(q, qi) in starSpritePixels(st)" :key="qi" :x="q.x + 0.05" :y="q.y + 0.05" width="0.9" height="0.9" rx="0.2" :fill="q.fill" :opacity="0.93 + ((q.x * 7 + q.y * 13) % 5) * 0.0175" /></svg>
                </span>
                <span class="star-id">
                  <b class="gold-t2">{{ st }}</b>
                  <i v-if="STAR_PERSONAS[st]" class="star-ming">{{ STAR_PERSONAS[st].ming }} · {{ STAR_PERSONAS[st].title }}<em class="nat">{{ STAR_PERSONAS[st].nature }}</em></i>
                  <em v-if="STAR_PERSONAS[st]" class="star-hello">{{ STAR_PERSONAS[st].hello }}</em>
                </span>
              </span>
              <span class="sub tip-hint">点按或悬停看释义，再点一下让道长替她传话</span>
            </template>
            <b v-else class="gold-t2">空宫（借对宫）</b>
          </p>
          <div class="detail-extras">
            辅煞：
            <span v-for="x in zc.palaces[sel]!.extras" :key="x" :class="starClass(x)">{{ x }}</span>
            <span v-if="!zc.palaces[sel]!.extras.length" class="sub">无</span>
          </div>
          <p class="sub">
            宫位释义：{{ PALACE_MEANING[zc.palaces[sel]!.name] }}
          </p>
          <p v-if="zc.limits[zc.palaces[sel]!.index]" class="sub limit-line">
            大限：{{ zc.limits[zc.palaces[sel]!.index] }} 岁（{{ inLimit(zc.limits[zc.palaces[sel]!.index]!) ? '正在走的十年' : '未行/已过' }}）·
            走这步限时，此宫星曜就是那十年的舞台布景。
          </p>

          <!-- 钦天飞星四化断谱 -->
          <div v-if="flyingStars.length" class="flying-sihua-box">
            <div class="fsb-head">
              <span class="fsb-title">💫 本宫【{{ zc.palaces[sel]!.ganzhi[0] }}】干飞星四化所向</span>
              <button class="ghost small fsb-toggle" @click="showSihua = !showSihua; sfx.toggle()">
                {{ showSihua ? '隐藏飞化光轨' : '显示飞化光轨' }}
              </button>
            </div>
            <div class="fsb-grid">
              <div v-for="ray in flyingStars" :key="ray.type" class="fsb-item" :class="ray.type">
                <div class="fsb-badge-row">
                  <span class="fsb-badge" :class="ray.type">{{ ray.label }} · {{ ray.star }}</span>
                  <span class="fsb-arrow">飞入 →</span>
                  <span class="fsb-target">【{{ ray.toName }}】</span>
                </div>
                <p class="fsb-verdict">{{ ray.verdict }}</p>
              </div>
            </div>
          </div>
        </div>
      </transition>

      <!-- 斗数工坊三大机括快捷导引栏 -->
      <nav class="ziwei-quick-dock" aria-label="斗数机括快捷导引">
        <span class="dock-label font-mono">斗数机括直达：</span>
        <button class="dock-btn" @click="scrollToWorkbench('zw-sanfang')">
          <span class="dock-icon">✦</span> 三方四正全息沙盘
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('zw-transit')">
          <span class="dock-icon">★</span> 流年流月时空飞星
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('zw-nexus')">
          <span class="dock-icon">⚇</span> 星系交会同度仪
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('zw-decade')">
          <span class="dock-icon">⏳</span> 十年大限时光飞梭
        </button>
      </nav>

      <!-- 十年大限流年时光飞梭推演仪 -->
      <div id="zw-decade">
        <ZiweiDecadeSlider
          v-if="zc"
          :chart="zc"
          :birth-year="birthYear"
          @select-decade="onDecadeTransit"
        />
      </div>

      <!-- 紫微三方四正全息格局沙盘仪 -->
      <div id="zw-sanfang">
        <ZiweiSanfangBench
          v-if="zc"
          :zc="zc"
          :initial-focus="sel"
        />
      </div>

      <!-- 紫微流年流月时空飞星推演仪 -->
      <div id="zw-transit">
        <ZiweiTransitWorkbench
          v-if="zc"
          :zc="zc"
          :birth-year="birthYear"
        />
      </div>

      <!-- 紫微星系交会与同度双星全盘交互工坊 -->
      <div id="zw-nexus">
        <ZiweiNexusWorkbench
          v-if="zc"
          :zc="zc"
        />
      </div>

      <div class="card">
        <h2>三方四正逐宫明细</h2>
        <div class="table-scroll">
          <table>
            <thead>
              <tr><th>宫位</th><th>主星</th><th>子分增减</th></tr>
            </thead>
            <tbody>
              <tr v-for="d in scored.detail" :key="d.palace">
                <td>{{ d.palace }}</td>
                <td>{{ d.stars.join(' ') || '—' }}</td>
                <td :class="d.delta >= 0 ? 'delta-up' : 'delta-down'">{{ d.delta >= 0 ? '+' : '' }}{{ d.delta.toFixed(1) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="note rule-note">
          记分规则与 v5 引擎一致：吉星+0.8 / 煞星-0.8 / 化禄权+1.0 / 化科+0.7 / 化忌-1.2 / 空宫-0.6，
          映射至 0–10 分。该分与八字七柱相关性 ρ≈-0.06，两套体系互相独立。
        </p>
      </div>
    </template>
  </main>
</template>

<style scoped>
/* 紫微十二宫 · v3
   这一屏原来是"星空 HUD"：宫格是 160deg 渐变卡＋12px 圆角，hover 抬起三像素再压
   0 8px 20px 的投影；命宫底色写死 #26221a→#17151f 两个夜色；主星一行挂
   text-shadow 0 0 14px 并每 3.4 秒 brightness(1.35) 闪一次；三方四正的连线是
   金色 rgba 加无限滚动的虚线；星脸带 drop-shadow 光晕、hover 放大 1.18；
   悬浮释义是渐变玻璃卡＋0 12px 30px 巨影。
   v3 全部落回刻本：宫格是一格一格的纸，选中靠朱边与朱印，连线是尺子画上去的
   一条虚线（画完即停），星脸只留墨框——像素小像本身是套色年画，留着它的颜色。 */
.form-row { display: grid; grid-template-columns: 1.4fr 1fr auto; gap: var(--sp-3); align-items: end; }
.btn-cell { padding-bottom: 1px; }
.lead { margin-bottom: var(--sp-2); }
.board-head { display: flex; gap: var(--sp-2); align-items: center; margin-bottom: var(--sp-4); flex-wrap: wrap; }
.sihua { font-size: var(--fs-note); }
/* 星空／平面这一钮连着后面的分享钮一起靠右，靠 auto 顶开而不是各挂内联 margin */
.sky-toggle { margin-left: auto; }

.ziwei-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--sp-2);
  position: relative;
}
/* 三方四正星轨引力连线网络 */
.fang-lines { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
.aspect-line {
  transition: opacity var(--dur-fast) var(--ease-out);
}
/* 对冲经纬主轴（直通盘心） */
.aspect-line.opposition {
  stroke: color-mix(in srgb, var(--gold) 40%, var(--red));
  stroke-width: 0.65;
  stroke-dasharray: 2.8 1.4;
  animation: line-draw-opp 0.32s var(--ease-out) both var(--delay, 0s);
}
/* 三合拱照翼线（黄金三角） */
.aspect-line.trine {
  stroke: var(--gold);
  stroke-width: 0.48;
  stroke-dasharray: 2 1.6;
  animation: line-draw-trine 0.35s var(--ease-out) both var(--delay, 0s);
}
/* 辅翼照会 */
.aspect-line.harmonic {
  stroke: color-mix(in srgb, var(--gold) 48%, var(--line));
  stroke-width: 0.34;
  stroke-dasharray: 1.6 1.8;
  animation: line-draw-trine 0.38s var(--ease-out) both var(--delay, 0s);
}
/* 悬停探索预览态 */
.aspect-line.preview {
  opacity: 0.65;
}

@keyframes line-draw-opp {
  from { opacity: 0; stroke-dashoffset: 8; }
  to { opacity: 1; stroke-dashoffset: 0; }
}
@keyframes line-draw-trine {
  from { opacity: 0; stroke-dashoffset: 6; }
  to { opacity: 1; stroke-dashoffset: 0; }
}

/* 枢纽节点星圈 */
.aspect-node .node-ring {
  fill: var(--panel);
  stroke: var(--gold);
  stroke-width: 0.4;
  transition: r var(--dur-fast) var(--ease-out);
}
.aspect-node .node-dot {
  fill: var(--gold);
}
.aspect-node.pivot .node-ring {
  stroke: var(--teal);
  stroke-width: 0.65;
}
.aspect-node.pivot .node-dot {
  fill: var(--teal);
}
.aspect-node.opp .node-ring {
  stroke: var(--red);
  stroke-width: 0.55;
}
.aspect-node.opp .node-dot {
  fill: var(--red);
}

.palace.fang {
  border-color: color-mix(in srgb, var(--gold) 60%, var(--line));
  background: color-mix(in srgb, var(--gold) 7%, var(--panel));
}
.palace.aspect-pivot {
  border-color: var(--teal);
  outline: var(--rule-mid) solid var(--teal);
}
.palace.aspect-opp {
  border-color: color-mix(in srgb, var(--red) 60%, var(--line));
}

.dec-badge {
  display: inline-block;
  font-size: 10px;
  font-style: normal;
  padding: 0 4px;
  margin-left: 3px;
  font-family: var(--font-serif, serif);
  line-height: 1.3;
  color: #ffffff;
}
.dec-badge.ming { background: var(--vermilion, #8b2615); }
.dec-badge.cai { background: #b78103; }
.dec-badge.guan { background: #2e7d32; }
.dec-badge.qian { background: #1565c0; }

/* 三方四正聚光灯 */
.ziwei-grid.has-active .palace:not(.aspect-pivot):not(.aspect-opp):not(.fang) {
  opacity: 0.35;
  filter: grayscale(0.55);
  transition: opacity 0.3s ease, filter 0.3s ease;
}
.ziwei-grid.has-active .palace.aspect-pivot {
  box-shadow: 0 0 16px rgba(46, 125, 90, 0.35);
  z-index: 3;
}
.ziwei-grid.has-active .palace.aspect-opp {
  box-shadow: 0 0 14px rgba(184, 54, 43, 0.3);
  z-index: 2;
}
.ziwei-grid.has-active .palace.fang {
  box-shadow: 0 0 12px rgba(184, 134, 11, 0.25);
  z-index: 2;
}

/* 飞星四化动态流光线 */
.flying-star-ray {
  fill: none;
  stroke-width: 1.2;
  stroke-linecap: round;
  stroke-dasharray: 6 3;
  animation: fly-ray-dash 1.2s linear infinite;
}
.flying-star-ray.lu { stroke: #2e7d5a; }
.flying-star-ray.quan { stroke: #8e44ad; }
.flying-star-ray.ke { stroke: #b8860b; }
.flying-star-ray.ji { stroke: #c0392b; stroke-width: 1.5; }

@keyframes fly-ray-dash {
  from { stroke-dashoffset: 18; }
  to { stroke-dashoffset: 0; }
}

.flying-star-endpoint.lu { fill: #2e7d5a; }
.flying-star-endpoint.quan { fill: #8e44ad; }
.flying-star-endpoint.ke { fill: #b8860b; }
.flying-star-endpoint.ji { fill: #c0392b; }

/* 钦天飞星四化断谱卡片 */
.flying-sihua-box {
  margin-top: 14px;
  padding: 12px;
  background: var(--panel-2, #fbf9f4);
  border: 1px dashed var(--line, rgba(43, 38, 31, 0.2));
  border-radius: 4px;
}
.fsb-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.fsb-title {
  font-size: 13px;
  font-weight: bold;
  color: var(--fg, #2b261f);
}
.fsb-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.fsb-item {
  background: var(--bg, #fff);
  border: 1px solid var(--line, rgba(43, 38, 31, 0.15));
  border-radius: 4px;
  padding: 8px 10px;
}
.fsb-item.lu { border-left: 3px solid #2e7d5a; }
.fsb-item.quan { border-left: 3px solid #8e44ad; }
.fsb-item.ke { border-left: 3px solid #b8860b; }
.fsb-item.ji { border-left: 3px solid #c0392b; }

.fsb-badge-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  font-size: 11px;
}
.fsb-badge {
  padding: 1px 6px;
  border-radius: 2px;
  font-weight: bold;
  color: #fff;
}
.fsb-badge.lu { background: #2e7d5a; }
.fsb-badge.quan { background: #8e44ad; }
.fsb-badge.ke { background: #b8860b; }
.fsb-badge.ji { background: #c0392b; }
.fsb-arrow { color: var(--dim, #888); font-size: 10px; }
.fsb-target { font-weight: bold; color: var(--fg, #333); }
.fsb-verdict {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.55;
  color: var(--fg, #444);
}
@media (max-width: 600px) {
  .fsb-grid { grid-template-columns: 1fr; }
}
.palace {
  position: relative;
  min-height: 108px;
  text-align: left;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-2) var(--sp-3);
  color: var(--fg);
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

/* 整格命中层：与星曜按钮互为兄弟，键盘 Tab 先到宫、再到星 */
.palace-hit {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: none;
  border: none;
  cursor: pointer;
  border-radius: inherit;
}
.palace-hit:focus-visible { outline: var(--rule-mid) solid var(--teal); outline-offset: -2px; }
/* 纯展示内容放行点击给命中层；星曜自带按钮，浮到其上 */
.palace > .p-name, .palace > .p-gz, .palace > .p-extras { pointer-events: none; position: relative; }
.palace:hover { border-color: var(--gold); background: var(--panel-2); }
/* 命宫：朱线加重顶边，像刻本里被朱笔圈出来的那一格 */
.palace.ming { border-color: color-mix(in srgb, var(--gold) 60%, var(--line)); border-top: var(--rule-head) solid var(--gold); background: var(--inset); }
.palace.sel { border-color: var(--teal); outline: var(--rule-mid) solid var(--teal); }
.p-name { color: var(--dim); font-size: var(--fs-note); display: flex; justify-content: space-between; align-items: center; gap: 4px; }
.limit-tag {
  font-style: normal;
  color: var(--dim);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: 0 4px;
  font-size: var(--fs-note);
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
/* 正在走的那一步大限：靛底白字的一枚小签，原来是渐变底＋每两秒一次的呼吸光 */
.limit-tag.now {
  color: var(--on-accent);
  background: var(--teal);
  border-color: var(--teal);
  font-weight: 700;
}
.ming-dot {
  font-style: normal;
  background: var(--gold);
  color: var(--on-accent);
  border-radius: var(--r-sm);
  padding: 0 5px;
  font-size: var(--fs-note);
  font-family: var(--display);
  font-weight: 700;
}
.p-gz { color: var(--teal); font-size: var(--fs-note); font-family: var(--mono); }
.p-mains { font-family: var(--display); color: var(--gold); font-size: var(--fs-sub); line-height: var(--lh-tight); min-height: 1.3em; }
.star { position: relative; z-index: 1; cursor: help; margin-right: 4px; display: inline-flex; align-items: center; gap: 2px; background: none; border: none; padding: 0; font: inherit; color: inherit; }
.star:focus-visible { outline: var(--rule-mid) solid var(--teal); outline-offset: 2px; border-radius: var(--r-sm); }
/* 星脸是 12×13 的套色小像：颜色留着（它是年画不是 UI），
   但原来那圈 drop-shadow 光晕和 hover 放大 1.18 的弹跳去掉 */
.star-face {
  width: 15px;
  height: 16px;
  image-rendering: pixelated;
}
.star-big {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-right: 16px;
  cursor: pointer;
}
.star-big:focus-visible { outline: var(--rule-mid) solid var(--teal); outline-offset: 4px; border-radius: var(--r-sm); }
/* 原来星脸每 3.4 秒上下浮一次；纸上的像不浮，容器留着只为排版 */
.bob-wrap { display: inline-flex; }
.tip-hint { margin-left: 4px; }
.star-id { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; }
.star-ming { font-style: normal; font-size: var(--fs-note); color: var(--dim); display: inline-flex; align-items: center; gap: 6px; }
.star-ming .nat {
  font-style: normal;
  font-size: var(--fs-note);
  padding: 0 5px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--star-accent);
  color: var(--star-accent);
}
/* 星曜自白：像批注一样压在纸上，左侧一道星曜本色的粗线 */
.star-hello {
  font-style: normal;
  max-width: 340px;
  font-size: var(--fs-note);
  line-height: var(--lh-body);
  color: var(--fg);
  background: var(--inset);
  border-left: var(--rule-head) solid var(--star-accent);
  border-radius: 0 var(--r-sm) var(--r-sm) 0;
  padding: 5px 10px;
  animation: hello-pop var(--dur-med) var(--ease-out) both;
}
@keyframes hello-pop {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
}
.star-face.big { width: 42px; height: 46px; border: var(--rule-hair) solid var(--line); border-radius: var(--r-sm); background: var(--inset); padding: 3px; }
/* 两处悬浮释义＝贴在纸上的一张小签：墨线勾边、朱线压顶，
   原来是 160deg 渐变玻璃卡加 0 12px 30px / 0 10px 26px 的巨影 */
.star-big::after {
  content: attr(data-tip);
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 210px;
  white-space: normal;
  background: var(--panel);
  border: var(--rule-hair) solid var(--fg);
  border-top: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
  padding: 7px 11px;
  font-size: var(--fs-note);
  line-height: var(--lh-body);
  color: var(--fg);
  z-index: 80;
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--dur-fast) var(--ease-out);
}
.star-big:hover::after, .star-big:focus::after { opacity: 1; }
.star:hover::after, .star:focus::after {
  content: attr(data-tip);
  position: absolute;
  bottom: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 190px;
  white-space: pre-line;
  background: var(--panel);
  border: var(--rule-hair) solid var(--fg);
  border-top: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
  padding: 6px 10px;
  font-family: var(--serif);
  font-size: var(--fs-note);
  line-height: var(--lh-body);
  color: var(--fg);
  z-index: 70;
  pointer-events: none;
}
.p-extras { display: flex; flex-wrap: wrap; gap: 2px; margin-top: 2px; }
/* 星签＝一枚小方章。宫位里那些与图例里那些是同一副画法，写在同一条规则里，
   免得图例说的和盘上画的两回事。 */
.p-extras em, .legend-row .ex-mk {
  font-style: normal;
  font-size: var(--fs-note);
  padding: 0 5px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  color: var(--dim);
}
.p-extras em.more { opacity: 0.6; }
/* 三档朱墨：禄权六吉走靛、化科走朱、化忌与煞星走赤并改虚线框。
   虚线这一道是为换皮留的后手——xuan 里 --red 与 --gold 同一个色号、
   shui 里 --teal 与 --red 同一个色号，只靠颜色这四档必塌；
   框的画法不吃皮肤，实线与虚线在六套纸上都分得开。
   原来这三条各挂一个 !important 去压 .p-extras em 的 border-color，
   改成带元素的选择器抬specificity，不再用 !important。 */
.p-extras em.st-teal, .legend-row .ex-mk.st-teal { color: var(--teal); border-color: color-mix(in srgb, var(--teal) 45%, var(--line)); }
.p-extras em.st-gold, .legend-row .ex-mk.st-gold { color: var(--gold); border-color: color-mix(in srgb, var(--gold) 45%, var(--line)); }
.p-extras em.st-red, .legend-row .ex-mk.st-red { color: var(--red); border-color: color-mix(in srgb, var(--red) 55%, var(--line)); border-style: dashed; }
/* 详情面板的辅煞签沿用全局 .tag，同样把忌／煞那一类改成虚线 */
.detail-extras { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-1); margin-bottom: var(--sp-3); }
.detail-extras .tag.red { border-style: dashed; }
.detail-mains { margin-bottom: var(--sp-2); }
.limit-line { margin-top: var(--sp-1); }
.rule-note { margin-top: var(--sp-2); }
/* 逐宫明细的增减：靛为加、朱为减，原来减分那一列写死 #f87171 */
.delta-up { color: var(--teal); }
.delta-down { color: var(--red); }

/* 星曜标记图例 */
.legend-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px var(--sp-4); padding: var(--sp-2) 2px 2px; }
.legend-row .lg { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-note); color: var(--dim); }
.legend-row .note { margin-left: auto; }

/* 主星亮度小字：亮(庙旺)/中(得利平)/弱(不陷) 三档着色。
   尺寸用 em——它是挂在星名右上的角标，随星名走比另立一号字更稳。
   这一档不怕换皮塌色（xuan 里 bri-hi 与 bri-lo 同色）：庙/得/陷 三个字本身就是标记，
   颜色只是帮着找，不承担分辨。 */
.star .bri {
  font-style: normal;
  font-size: 0.78em;
  margin-left: 1px;
  opacity: 0.85;
  transform: translateY(-0.35em);
  display: inline-block;
}
/* 图例里的同三个字不作角标：落回基线，也别留 <i> 的斜体 */
.legend-row .bri { font-style: normal; margin-left: 1px; }
.bri-hi { color: var(--gold); }
.bri-mid { color: var(--dim); }
.bri-lo { color: var(--red); }

/* 盘心那块四柱：虚线框起来的一方留白，原来还压了一层金色 radial 渐变 */
.center-info {
  grid-column: 2 / span 2;
  grid-row: 2 / span 2;
  border: var(--rule-hair) dashed color-mix(in srgb, var(--gold) 45%, var(--line));
  border-radius: var(--r-sm);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  background: var(--inset);
}
.ci-bazi { display: flex; gap: var(--sp-4); font-family: var(--display); font-size: var(--fs-h2); color: var(--fg); }
.ci-seal-row { margin: 2px 0; }
.gold-t2 { color: var(--gold); }

.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; transform: translateY(-8px); }
.pop-leave-active { display: none; }

@media (max-width: 720px) {
  .ziwei-grid { gap: var(--sp-1); }
  .palace { min-height: 88px; padding: 6px 7px; }
  .form-row { grid-template-columns: 1fr; }
}

@media (prefers-reduced-motion: reduce) {
  .aspect-line, .star-hello { animation: none; }
  .pop-enter-active { transition: none; }
}

/* 斗数工坊机括快捷导引栏 (StyleKit Editorial) */
.ziwei-quick-dock {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 0.85rem;
  margin: 1.25rem 0;
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--line);
  font-family: var(--font-serif, "Noto Serif SC", serif);
}
:global(.dark) .ziwei-quick-dock {
  background: rgba(255, 255, 255, 0.02);
}
.dock-label {
  font-size: 0.75rem;
  color: var(--dim);
  letter-spacing: 0.08em;
}
.dock-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.28rem 0.65rem;
  font-size: 0.82rem;
  background: var(--bg);
  border: 1px solid var(--line);
  color: var(--fg);
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s ease;
}
.dock-btn:hover {
  border-color: var(--red);
  color: var(--red);
  background: rgba(153, 27, 27, 0.04);
}
.dock-icon {
  color: var(--gold);
  font-size: 0.85rem;
}
</style>
