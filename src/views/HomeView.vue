<script setup lang="ts">
/**
 * 山门 · v3「朱墨刻本」
 * ============
 * v2 的首屏问题不是内容，是排布：一个粒子祭坛 + 鼠标跟随的鎏金渐变字 +
 * 旋转虚线环 + 脉动☯ + 浮动像素道长 + 6 张同号大字卡 + 17 张一模一样的模块卡，
 * 全都在同一层级喊话，眼睛无处落点。
 *
 * v3 的做法：把首屏做成一张命盘。
 *   - 4×4 网格，外圈 12 格＝十二宫＝12 个主要入口（这是全站的签名元素）
 *   - 中央 2×2＝命宫，放今日干支与"立即排盘"，命盘的中宫本来就写生辰
 *   - 其余 8 个入口收进一张目录表，不再是 17 张等大卡片
 *   - 数据实况改成账簿横条，五行生克改成静态木刻式五角图
 * 内容一条没删：16 句签、6 个数（含 ρ=-0.059 那条实话）、20 个入口、
 * 罗盘、节气牌、宜忌牌、十二时辰盘、丑话在前面，全部保留。
 */
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Solar } from 'lunar-javascript'
import { SHENG_CYCLE, KE_CYCLE } from '../data/wuxingData'
/* Element 是纯类型别名（constants.ts:7），必须走 import type：
   esbuild 逐文件转译，看不到类型信息，混在值导入里会被原样保留，
   浏览器一运行就是 "does not provide an export named 'Element'"。 */
import { SHENG_ORDER } from '../lib/constants'
import type { Element } from '../lib/constants'
import ParticleAltar from '../components/ParticleAltar.vue'
import ArmillarySphere from '../components/ArmillarySphere.vue'
import ScholarDeskHero from '../components/ScholarDeskHero.vue'
import BaguaCompass from '../components/BaguaCompass.vue'
import GanzhiClock from '../components/GanzhiClock.vue'
import JieqiCard from '../components/JieqiCard.vue'
import YiJiCard from '../components/YiJiCard.vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

const heroApparatus = ref<'altar' | 'sphere' | 'desk'>('sphere')
function toggleApparatus(mode: 'altar' | 'sphere' | 'desk'): void {
  heroApparatus.value = mode
  sfx.toggle()
}

const router = useRouter()
function go(to: string): void {
  sfx.ding()
  router.push(to)
}

/* 版口的干支行：刻本每一页的书眉都印年月日，这里印今天的 */
const lunar = Solar.fromDate(new Date()).getLunar()
const gzLine = `${lunar.getYearInGanZhi()}年 ${lunar.getMonthInGanZhi()}月 ${lunar.getDayInGanZhi()}日`
const isoDate = new Date().toLocaleDateString('sv-SE')

/** 每日一签：按日期固定抽取，全天不变 */
const QUOTES = [
  { text: '命贵中和，偏枯终于有损；理求平正，奇异不足为凭。', src: '滴天髓阐微 · 知命' },
  { text: '天战犹自可，地战急如火。', src: '滴天髓阐微 · 天干' },
  { text: '用之财不可劫，用之官不可伤，用之印绶不可坏。', src: '滴天髓阐微 · 用神' },
  { text: '得时俱为旺论，失令便作衰看，虽是至理，亦活法也。', src: '滴天髓阐微 · 旺衰' },
  { text: '病药两停，贵不可言。', src: '神峰通考 · 病药说' },
  { text: '有病方为贵，无伤不是奇。格中如去病，财禄喜相随。', src: '神峰通考 · 病药说' },
  { text: '论命者，先观日主之强弱，次察用神之向背。', src: '子平真诠评注 · 自序' },
  { text: '春木炎炎，本宜水润，夏金铄铄，最喜湿土。', src: '穷通宝鉴 · 总纲' },
  { text: '凡观女命，关系非小，不可轻断淫邪，以渎神怒。', src: '滴天髓阐微 · 女命章' },
  { text: '官星带禄，贵而且秀。', src: '三命通会 · 论正官' },
  { text: '财乃养命之源，人人之所欲。', src: '渊海子平 · 论财' },
  { text: '杀不离印，印不离杀，杀印相生，功名显达。', src: '渊海子平 · 继善篇' },
  { text: '太岁乃年中之天子，故不可犯，犯之则凶。', src: '渊海子平 · 论太岁' },
  { text: '一命二运三风水，四积阴德五读书。', src: '民间命谚' },
  { text: '福祸无门，惟人自召。命自我立，福自己求。', src: '了凡四训' },
  { text: '乐天知命，故不忧。', src: '周易 · 系辞' },
]

function daySeed(): number {
  const d = new Date()
  return d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate()
}
const today = QUOTES[daySeed() % QUOTES.length]!

async function copyQuote(): Promise<void> {
  const text = `「${today.text}」——${today.src}`
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      sfx.ding()
      return
    }
    // 旧环境兜底：隐藏文本域 + execCommand
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    if (ok) sfx.ding()
    else toast('复制没成功，长按文字手动复制吧')
  } catch {
    toast('复制没成功，长按文字手动复制吧')
  }
}

const STATS = [
  { n: '21,912', label: '同龄男命全量百分位池', sub: '2001–2005 年出生，每一盘都是逐个复算的' },
  { n: '7 部', label: '典籍数字化语料', sub: '滴天髓、三命通会、穷通宝鉴等，整本入库' },
  { n: '100万+', label: '古籍校对字数', sub: '按章节统计过主题密度，不是拍脑袋' },
  { n: '2,037', label: '案例自动标注入库', sub: '带置信度，教学样本单独分层' },
  { n: '49 个', label: '特殊格局谱系', sub: '五部书互相印证，源流都标了年代' },
  { n: 'ρ=-0.059', label: '引擎×古典断语一致性', sub: '120 例双通道核对，结论：不显著', bad: true },
]

/** 十二宫＝十二个主要入口。cap 是它所属的簇（算/占/游/藏），和顶栏目录同一套分法。 */
interface Palace { to: string; glyph: string; label: string; desc: string; cap: string }
const PALACES: Palace[] = [
  { to: '/chart', glyph: '八', label: '八字排盘', desc: '四柱、评分、雷达、大运一次出全', cap: '算' },
  { to: '/ziwei', glyph: '紫', label: '紫微命盘', desc: '安星即算，三方四正自动连线', cap: '算' },
  { to: '/liuyao', glyph: '爻', label: '六爻纳甲', desc: '摇六次，纳甲装卦附白话用神', cap: '算' },
  { to: '/meihua', glyph: '梅', label: '梅花易数', desc: '报两个数，体用互变断吉凶', cap: '算' },
  { to: '/daily', glyph: '签', label: '每日一签', desc: '按日期固定，全天不变', cap: '占' },
  { to: '/almanac', glyph: '历', label: '今日黄历', desc: '宜忌、吉时、幸运色', cap: '占' },
  { to: '/xiaoliuren', glyph: '掌', label: '小六壬', desc: '随口报数，掐指过六宫', cap: '占' },
  { to: '/jiaobei', glyph: '筊', label: '杯筊问事', desc: '连得三圣才算允', cap: '占' },
  { to: '/wuxing', glyph: '五', label: '五行天穹', desc: '体素太极台，能拖能转', cap: '游' },
  { to: '/classics', glyph: '书', label: '典籍语料', desc: '章节检索加主题密度', cap: '藏' },
  { to: '/geju', glyph: '局', label: '格局辞典', desc: '49 格局，五书互证', cap: '藏' },
  { to: '/rules', glyph: '规', label: '规则库', desc: '799 条，条件—结论全公开', cap: '藏' },
]

/** 其余入口收进目录表：有轻重之分，才不会 17 张卡一起喊 */
const MORE = [
  { to: '/qimen', glyph: '奇', label: '奇门入门', desc: '九宫八门排局的入门盘' },
  { to: '/shuzi', glyph: '数', label: '数字能量', desc: '号码拆半求和起卦' },
  { to: '/yanyi', glyph: '演', label: '演易', desc: '六十四卦逐爻推演' },
  { to: '/story', glyph: '卷', label: '易道长卷', desc: '滚动看四柱如何成形' },
  { to: '/map', glyph: '观', label: '道观地图', desc: '宫观分布与沿革' },
  { to: '/sages', glyph: '鉴', label: '道长图鉴', desc: '当值道长名册，会搭话' },
  { to: '/memory', glyph: '忆', label: '卦象记忆', desc: '八卦翻牌配对小游戏' },
  { to: '/shanshui', glyph: '峦', label: '千里江山', desc: '郭熙三远法算法水墨山水工坊' },
  { to: '/weiqi', glyph: '棋', label: '手谈对弈', desc: '宋代榧木云子死活推演与落子微物理台' },
  { to: '/duobaoge', glyph: '阁', label: '案头多宝阁', desc: '宋式花梨木博古架，十二文房古典重器总览' },
  { to: '/talisman', glyph: '符', label: '道门灵符工坊', desc: '太清黄裱纸朱砂手书，大印敕符开光与化符' },
  { to: '/tea', glyph: '茶', label: '煮茶品茗', desc: '文人茶席注水舒展与宣德焚香' },
  { to: '/pond', glyph: '鲤', label: '案头洗砚池', desc: '龙泉石钵碧水红鲤与松烟入水微晕染' },
  { to: '/bianzhong', glyph: '钟', label: '青铜编钟', desc: '曾侯乙双音编钟、十二律吕与古乐工尺谱工坊' },
  { to: '/sunmao', glyph: '卯', label: '榫卯营造', desc: '大宋营造法式木作机巧与鲁班锁 3D 拆解' },
  { to: '/piying', glyph: '影', label: '华县皮影', desc: '牛皮透雕影人，双骨骼 IK 逆向解算与锣鼓戏台' },
  { to: '/didong', glyph: '动', label: '候风地动仪', desc: '张衡八龙吐丸、都柱倒摆与九州地气推演' },
  { to: '/luopan', glyph: '罗', label: '万安罗盘', desc: '休宁老字号罗经，天池磁针与天星理气' },
  { to: '/yixiang', glyph: '象', label: '水运仪象台', desc: '苏颂水力擒纵钟，天衡关舌与司辰木人报时' },
  { to: '/ceramics', glyph: '瓷', label: '官窑瓷艺', desc: '五大名窑造物，陶车拉坯、柴窑控火与冰裂开片' },
  { to: '/huozi', glyph: '活', label: '毕昇活字', desc: '北宋毕昇胶泥活字，松脂蜡药平砥与覆纸刷印' },
  { to: '/touguang', glyph: '鉴', label: '西汉透光鉴', desc: '高锡青铜冷凝微曲率，素壁焦散显影与熟鹿皮抛光' },
  { to: '/zoumadeng', glyph: '灯', label: '走马影灯', desc: '八角罗绢热对流风轮，剪纸皮影与剪烛引风' },
  { to: '/lvlu', glyph: '律', label: '律吕神机', desc: '朱载堉新法密率十二平均律，律管吹灰与隔八相生' },
  { to: '/sinan', glyph: '南', label: '磁石司南', desc: '汉代磁石勺与青铜地盘，沈括梦溪四法水浮缕悬' },
  { to: '/rigui', glyph: '晷', label: '赤道日晷', desc: '汉白玉须弥座赤道日晷，晷针投影、二十四节气与均时差' },
  { to: '/staratlas', glyph: '星', label: '石刻天图', desc: '苏州石刻天文图，三垣二十八宿全天星象与虞喜岁差' },
  { to: '/longxi', glyph: '洗', label: '青铜龙洗', desc: '大宋青铜双鱼龙洗，双手搓摩双耳四极驻波共振喷水' },
  { to: '/touhu', glyph: '壶', label: '宴饮投壶', desc: '大宋士大夫宴饮投壶，司马光投壶新格与刚体微物理' },
  { to: '/kelou', glyph: '漏', label: '燕肃莲花漏', desc: '北宋燕肃莲花刻漏与沈括秤漏，渴乌虹吸恒水头水钟' },
  { to: '/guche', glyph: '车', label: '指南记里车', desc: '北宋燕肃指南车差速齿轮与卢道隆记里鼓车双层减速轮系' },
  { to: '/jiulian', glyph: '环', label: '案头九连环', desc: '大宋益智拓扑智巧，格雷码递归推演与铜钗金石自锁' },
  { to: '/bazhen', glyph: '阵', label: '孔明八阵图', desc: '鱼复江滩六十四石垒沙盘，群集微动力学与飞沙走石' },
  { to: '/huarong', glyph: '容', label: '木版华容道', desc: '大宋榫卯益智木块，拓扑滑块物理与BFS图论自动推演' },
  { to: '/geyuan', glyph: '割', label: '割圆密率', desc: '魏晋刘徽割圆术与正3072边形逼近，祖冲之密率355/113天平' },
  { to: '/cases', glyph: '例', label: '命例库', desc: '千里命稿 166 例 + 2,037 标注' },
]

/* ---- 五行生克：静态木刻式五角图 ----
   v2 是旋转虚线环 + 脉动☯ + 弹跳圆片 + 发光描边；同一份信息，
   刻本的画法是一个五角图：外圈五条边＝相生，内接五角星＝相克。不转、不发光。 */
const hoverEle = ref<Element | null>(null)
const CX = 122
const CY = 106
const RR = 74
function vtx(i: number): [number, number] {
  const a = (Math.PI * 2 * i) / 5 - Math.PI / 2
  return [CX + RR * Math.cos(a), CY + RR * Math.sin(a)]
}
function seg(a: Element, b: Element): string {
  const [x1, y1] = vtx(SHENG_ORDER.indexOf(a))
  const [x2, y2] = vtx(SHENG_ORDER.indexOf(b))
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`
}
/** 标签位置：顶点再往外推 22px，字不压线 */
function labelPos(i: number): { left: string; top: string } {
  const a = (Math.PI * 2 * i) / 5 - Math.PI / 2
  return {
    left: `${(CX + (RR + 22) * Math.cos(a)).toFixed(1)}px`,
    top: `${(CY + (RR + 22) * Math.sin(a)).toFixed(1)}px`,
  }
}
function shengTarget(e: Element): Element {
  return SHENG_CYCLE.find((p) => p[0] === e)![1]
}
function keTarget(e: Element): Element {
  return KE_CYCLE.find((p) => p[0] === e)![1]
}
/** 选中某一行时，只有它自己和它的生/克对象保持实色，其余淡出 */
function dimmed(e: Element): boolean {
  const h = hoverEle.value
  if (!h) return false
  return e !== h && e !== shengTarget(h) && e !== keTarget(h)
}
const ELE_TONES: Record<Element, 'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'> = {
  木: 'jiao',
  火: 'zhi',
  土: 'gong',
  金: 'shang',
  水: 'yu',
}

const TONE_NAMES: Record<Element, string> = {
  木: '角音·木气条达',
  火: '徵音·火华上炎',
  土: '宫音·土德敦厚',
  金: '商音·金风肃杀',
  水: '羽音·水润就下',
}

function pick(e: Element): void {
  if (hoverEle.value === e) {
    hoverEle.value = null
    sfx.blip()
  } else {
    hoverEle.value = e
    sfx.pentatonic(ELE_TONES[e])
  }
}
</script>

<template>
  <main class="page">
    <!-- 版口：刻本每页顶上的那行小字，印日期与干支 -->
    <div class="colophon">
      <span class="num">{{ isoDate }}</span>
      <span class="gz">{{ gzLine }}</span>
      <span class="colo-end eyebrow">命理天工 · 卷一</span>
    </div>

    <div class="hero-wrap">
      <ParticleAltar v-if="heroApparatus === 'altar'" />
      <div class="hero-content">
        <div class="hero-top-tools">
          <div class="apparatus-toggle" role="tablist" aria-label="仪器切换">
            <button
              class="app-btn" :class="{ active: heroApparatus === 'sphere' }"
              role="tab" :aria-selected="heroApparatus === 'sphere'"
              @click="toggleApparatus('sphere')"
            >浑天黄道仪 · 璇玑</button>
            <button
              class="app-btn" :class="{ active: heroApparatus === 'altar' }"
              role="tab" :aria-selected="heroApparatus === 'altar'"
              @click="toggleApparatus('altar')"
            >粒子星坛 · 墨韵</button>
            <button
              class="app-btn" :class="{ active: heroApparatus === 'desk' }"
              role="tab" :aria-selected="heroApparatus === 'desk'"
              @click="toggleApparatus('desk')"
            >案头雅集 · 活态</button>
          </div>
        </div>
        <h1 class="hero-title">把命理摊开来，<br />做成<em>看得见规则</em>的样子</h1>
        <p class="hero-lead">
          子平八字 × 紫微斗数的量化研究工程。权重公开、数据公开、连引擎算得不准的地方也公开——
          每一分都能复核，每条断语都能溯源。
        </p>
      </div>
    </div>

    <!-- 浑天黄道仪 3D 殿堂级重器 -->
    <ArmillarySphere v-if="heroApparatus === 'sphere'" />
    <!-- 案头雅集实触重器 -->
    <ScholarDeskHero v-if="heroApparatus === 'desk'" />

    <!-- 签名元素：4×4 命盘。外圈十二宫是十二个入口，中宫写生辰。 -->
    <section class="chart-grid" aria-label="十二宫入口">
      <a
        v-for="(p, i) in PALACES" :key="p.to"
        v-tilt="3.5"
        class="palace" :class="`pos-${i + 1}`"
        :href="'#' + p.to" @click.prevent="go(p.to)"
      >
        <i class="p-cap" aria-hidden="true">{{ p.cap }}</i>
        <b class="p-glyph" aria-hidden="true">{{ p.glyph }}</b>
        <span class="p-label">{{ p.label }}</span>
        <span class="p-desc">{{ p.desc }}</span>
      </a>
      <div class="palace center">
        <div class="c-cap">中宫 · 起盘</div>
        <p class="c-lead">输入生辰，八字与紫微一起算。离线运行，数据不出你的浏览器。</p>
        <div class="c-btns">
          <button @click="go('/chart')">立即排盘</button>
          <button class="ghost" @click="go('/liuyao')">摇一卦</button>
          <button class="ghost" @click="go('/duobaoge')">多宝阁</button>
        </div>
      </div>
    </section>

    <!-- 其余八个入口：目录表，不是第二排卡片 -->
    <section v-reveal class="card more">
      <h2>其余入口</h2>
      <div class="more-grid">
        <a
          v-for="m in MORE" :key="m.to" class="more-row"
          :href="'#' + m.to" @click.prevent="go(m.to)"
        >
          <i class="m-glyph" aria-hidden="true">{{ m.glyph }}</i>
          <b>{{ m.label }}</b>
          <span class="sub">{{ m.desc }}</span>
        </a>
      </div>
    </section>

    <div class="duo">
      <section v-reveal v-tilt="2.5" class="card marked quote-block">
        <h2>今日一签</h2>
        <blockquote class="q-text">{{ today.text }}</blockquote>
        <p class="note q-src">—— {{ today.src }}</p>
        <button class="ghost q-copy" @click="copyQuote()">复制这句</button>
      </section>
      <section v-reveal="60" class="card today-block">
        <h2>今日 · 节气与宜忌</h2>
        <JieqiCard class="jq" />
        <YiJiCard />
      </section>
    </div>

    <!-- 数据实况：账簿横条，六个数一行读完，不是六张同号大字卡 -->
    <section v-reveal class="card stats-block">
      <h2>数据实况</h2>
      <div class="ledger">
        <div v-for="s in STATS" :key="s.label" class="led-cell">
          <div class="led-n num" :class="{ bad: s.bad }">{{ s.n }}</div>
          <div class="led-label">{{ s.label }}</div>
          <div class="note">{{ s.sub }}</div>
        </div>
      </div>
    </section>

    <div class="duo">
      <!-- 五行生克：外圈五边＝相生，内接五角＝相克。点一个字，只留它和它的生克对象 -->
      <section v-reveal class="card wx-block">
        <h2>五行生克</h2>
        <div class="wx-wrap">
          <svg class="wx-svg" viewBox="0 0 244 212" role="img" aria-label="五行生克五角图">
            <defs>
              <marker id="arrow-s" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M 0 1 L 5 3 L 0 5 z" fill="var(--gold)" />
              </marker>
              <marker id="arrow-k" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M 0 1 L 5 3 L 0 5 z" fill="var(--red)" />
              </marker>
            </defs>
            <path
              v-for="p in SHENG_CYCLE" :key="'s' + p[0]"
              :d="seg(p[0], p[1])" class="arc-s"
              :class="{
                off: hoverEle !== null && p[0] !== hoverEle && p[1] !== hoverEle,
                active: hoverEle === p[0],
              }"
              :marker-end="hoverEle === p[0] ? 'url(#arrow-s)' : undefined"
            />
            <path
              v-for="p in KE_CYCLE" :key="'k' + p[0]"
              :d="seg(p[0], p[1])" class="arc-k"
              :class="{
                off: hoverEle !== null && p[0] !== hoverEle && p[1] !== hoverEle,
                active: hoverEle === p[0],
              }"
              :marker-end="hoverEle === p[0] ? 'url(#arrow-k)' : undefined"
            />
          </svg>
          <button
            v-for="(e, i) in SHENG_ORDER" :key="e"
            class="wx-node" :class="[`ele-${e}`, { off: dimmed(e), on: hoverEle === e }]"
            :style="labelPos(i)" @click="pick(e)"
          >{{ e }}</button>
        </div>
        <p class="note wx-note">
          <template v-if="hoverEle">
            <b :class="`ele-${hoverEle}`">{{ hoverEle }}</b>
            生 <b :class="`ele-${shengTarget(hoverEle)}`">{{ shengTarget(hoverEle) }}</b>，
            克 <b :class="`ele-${keTarget(hoverEle)}`">{{ keTarget(hoverEle) }}</b>
            <span class="wx-tone">（{{ TONE_NAMES[hoverEle] }}）</span>——点别的字换一个看
          </template>
          <template v-else>实线为相生，虚线为相克。点任意行字听古乐五音共鸣，看生气流转。</template>
        </p>
      </section>
      <section v-reveal="60" class="card compass-block">
        <h2>八卦罗盘 · 拨一拨</h2>
        <BaguaCompass />
      </section>
    </div>

    <div class="duo">
      <section v-reveal class="card clock-block">
        <h2>十二时辰 · 拨盘看宜忌</h2>
        <GanzhiClock />
      </section>
      <section v-reveal="60" class="card marked">
        <h2>先把丑话说在前面</h2>
        <p class="sub">
          引擎打分和古典「贵贱」断语的一致性只有 <b class="num">ρ=-0.059</b>（不显著）。我们照实公布：
          现在这套规则化打分，复现不了古人那套判断——这正是接着往下研究的理由。
          权重、阈值、数据管线全部开源可查；晚子时因换日争议暂不支持；女命百分位池还在建；
          真太阳时没有自动校正。
        </p>
      </section>
    </div>
  </main>
</template>

<style scoped>
/* ---- 版口 ---- */
.colophon {
  display: flex;
  align-items: baseline;
  gap: var(--sp-4);
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
  margin-bottom: var(--sp-5);
  font-size: var(--fs-note);
  color: var(--dim);
}
.colophon .gz { font-family: var(--display); font-size: var(--fs-sub); color: var(--fg); letter-spacing: 0.08em; }
.colo-end { margin-left: auto; }

/* ---- 标题与粒子容器 ---- */
.hero-wrap {
  position: relative;
  margin-bottom: var(--sp-6);
  padding: var(--sp-2) 0;
  min-height: 180px;
}
.hero-content {
  position: relative;
  z-index: 1;
  pointer-events: none;
}
.hero-content .hero-title,
.hero-content .hero-lead,
.hero-content .hero-top-tools {
  pointer-events: auto;
}
.hero-top-tools {
  margin-bottom: var(--sp-3);
}
.apparatus-toggle {
  display: inline-flex;
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  border-radius: var(--r-sm);
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.app-btn {
  font-family: var(--display);
  font-size: var(--fs-note);
  padding: 3px 12px;
  background: transparent;
  border: none;
  color: var(--dim);
  cursor: pointer;
  letter-spacing: 0.04em;
  transition: all var(--dur-fast) var(--ease-out);
}
.app-btn:hover {
  color: var(--fg);
}
.app-btn.active {
  background: var(--panel);
  color: var(--gold);
  font-weight: 700;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}
.hero-title {
  font-size: var(--fs-display);
  line-height: var(--lh-display);
  margin-bottom: var(--sp-4);
  max-width: 20em;
}
.hero-title em { font-style: normal; color: var(--gold); }
.hero-lead {
  max-width: var(--measure);
  color: var(--dim);
  font-size: var(--fs-sub);
  line-height: var(--lh-loose);
  margin-bottom: 0;
}

/* ---- 十二宫命盘 ---- */
/* 1px 的 gap 透出底色当格线，中宫跨 2×2 也不会错格 */
.chart-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: repeat(4, minmax(96px, auto));
  gap: var(--rule-hair);
  background: var(--line);
  border: var(--rule-mid) solid var(--fg);
  margin-bottom: var(--sp-6);
}
.palace {
  position: relative;
  background: var(--panel);
  padding: var(--sp-3);
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: var(--fg);
  text-decoration: none;
  transition: background-color var(--dur-fast) var(--ease-out),
              box-shadow var(--dur-fast) var(--ease-out);
}
a.palace:hover {
  background: var(--panel-3);
  text-decoration: none;
  box-shadow: inset var(--rule-head) 0 0 var(--gold);
}
.p-cap {
  position: absolute;
  right: var(--sp-2);
  top: var(--sp-2);
  font-family: var(--display);
  font-style: normal;
  font-size: var(--fs-note);
  color: var(--dim);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  width: 17px;
  height: 17px;
  display: grid;
  place-items: center;
}
a.palace:hover .p-cap { color: var(--on-accent); background: var(--gold); border-color: var(--gold); }
.p-glyph {
  font-family: var(--display);
  font-size: var(--fs-glyph);
  font-weight: 700;
  line-height: 1.1;
}
a.palace:hover .p-glyph { color: var(--gold); }
.p-label { font-size: var(--fs-sub); }
.p-desc { font-size: var(--fs-note); color: var(--dim); line-height: var(--lh-tight); margin-top: auto; }

/* 十二宫的位次：上排四格、左右各两格、下排四格，中宫吃掉 2×2 */
.pos-1 { grid-area: 1 / 1 / 2 / 2; }
.pos-2 { grid-area: 1 / 2 / 2 / 3; }
.pos-3 { grid-area: 1 / 3 / 2 / 4; }
.pos-4 { grid-area: 1 / 4 / 2 / 5; }
.pos-5 { grid-area: 2 / 1 / 3 / 2; }
.pos-6 { grid-area: 2 / 4 / 3 / 5; }
.pos-7 { grid-area: 3 / 1 / 4 / 2; }
.pos-8 { grid-area: 3 / 4 / 4 / 5; }
.pos-9 { grid-area: 4 / 1 / 5 / 2; }
.pos-10 { grid-area: 4 / 2 / 5 / 3; }
.pos-11 { grid-area: 4 / 3 / 5 / 4; }
.pos-12 { grid-area: 4 / 4 / 5 / 5; }

/* 中宫：命盘中央本来就是写生辰的地方，这里放主行动 */
.center {
  grid-area: 2 / 2 / 4 / 4;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: var(--sp-3);
  padding: var(--sp-5);
  background: var(--panel-2);
}
.c-cap {
  font-family: var(--display);
  font-size: var(--fs-h2);
  letter-spacing: var(--ls-cap);
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-mid) solid var(--gold);
}
.c-lead {
  font-size: var(--fs-note);
  color: var(--dim);
  line-height: var(--lh-body);
  max-width: 22em;
}
.c-btns { display: flex; gap: var(--sp-2); flex-wrap: wrap; justify-content: center; }

/* ---- 目录表 ---- */
.more-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(232px, 1fr)); gap: 0 var(--sp-5); }
.more-row {
  display: grid;
  grid-template-columns: 1.5em 1fr;
  grid-template-areas: 'g name' 'g desc';
  align-items: baseline;
  gap: 0 var(--sp-2);
  padding: var(--sp-2) 0;
  border-bottom: var(--rule-hair) dashed var(--line);
  color: var(--fg);
  text-decoration: none;
}
.more-row:hover { text-decoration: none; border-bottom-color: var(--gold); }
.more-row b { grid-area: name; font-size: var(--fs-sub); font-weight: 400; }
.more-row .sub { grid-area: desc; font-size: var(--fs-note); }
.more-row:hover b { color: var(--gold); }
.m-glyph {
  grid-area: g;
  font-family: var(--display);
  font-style: normal;
  font-size: 1.16rem;
  color: var(--dim);
  align-self: center;
}
.more-row:hover .m-glyph { color: var(--gold); }

/* ---- 两栏 ---- */
.duo { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); align-items: start; }
.duo > .card { margin-bottom: var(--sp-4); }

/* ---- 今日一签 ---- */
.quote-block { display: flex; flex-direction: column; align-items: flex-start; }
.q-text {
  font-family: var(--display);
  font-size: 1.3rem;
  line-height: var(--lh-loose);
  color: var(--fg);
  border-left: var(--rule-head) solid var(--gold);
  padding-left: var(--sp-4);
  margin: var(--sp-2) 0 var(--sp-3);
}
.q-src { align-self: flex-end; }
.q-copy { margin-top: var(--sp-4); }
.today-block .jq { margin-bottom: var(--sp-4); }

/* ---- 数据实况：账簿横条 ---- */
.ledger {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(154px, 1fr));
  border-top: var(--rule-hair) solid var(--line);
}
.led-cell {
  padding: var(--sp-3) var(--sp-3) var(--sp-3) 0;
  border-bottom: var(--rule-hair) solid var(--line);
  border-right: var(--rule-hair) solid var(--line);
}
.led-n { font-size: 1.34rem; line-height: 1.2; white-space: nowrap; }
/* 唯一一个"不好看"的数字：一致性不显著。用朱标出来，不藏 */
.led-n.bad { color: var(--gold); }
.led-label { font-size: var(--fs-sub); margin: var(--sp-1) 0 2px; }

/* ---- 五行五角图 ---- */
.wx-wrap { position: relative; margin: 0 auto; width: 244px; height: 212px; }
.wx-svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.arc-s { fill: none; stroke: var(--gold); stroke-width: 1.4; transition: opacity var(--dur-fast) var(--ease-out); }
.arc-k { fill: none; stroke: var(--dim); stroke-width: 1; stroke-dasharray: 4 4; transition: opacity var(--dur-fast) var(--ease-out); }
.arc-s.off, .arc-k.off { opacity: 0.16; }

.arc-s.active {
  stroke: var(--gold);
  stroke-width: 2.2;
  stroke-dasharray: 6 3;
  animation: shengFlow 1.2s linear infinite;
  opacity: 1;
}
@keyframes shengFlow {
  to { stroke-dashoffset: -18; }
}

.arc-k.active {
  stroke: var(--red);
  stroke-width: 2;
  stroke-dasharray: 5 3;
  animation: keFlow 1.6s linear infinite;
  opacity: 1;
}
@keyframes keFlow {
  to { stroke-dashoffset: -16; }
}

/* 五行字：靠字号和颜色站住，不套圆底徽章 */
.wx-node {
  position: absolute;
  transform: translate(-50%, -50%);
  background: var(--panel);
  border: var(--rule-hair) solid transparent;
  border-radius: var(--r-sm);
  padding: 2px 6px;
  min-height: 0;
  font-family: var(--display);
  font-size: var(--fs-glyph);
  font-weight: 700;
  letter-spacing: normal;
  cursor: pointer;
  transition: opacity var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.wx-node:hover {
  background: color-mix(in srgb, var(--gold) 8%, var(--panel));
  border-color: color-mix(in srgb, var(--gold) 35%, transparent);
}
.wx-node.off { opacity: 0.25; }
.wx-node.on {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
}
.wx-note { margin-top: var(--sp-3); }
.wx-tone { color: var(--gold); margin-left: 4px; font-weight: 500; }

/* ---- 窄屏 ---- */
/* 4×4 命盘在手机上每格只剩 80px，字挤成一团。这里改成两列，
   中宫提到第一位——手机上先看到的应该是"立即排盘"，不是第十二宫。 */
@media (max-width: 720px) {
  .chart-grid {
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: auto;
  }
  .chart-grid .palace { grid-area: auto; }
  .chart-grid .center { grid-column: 1 / -1; order: -1; }
  .p-desc { display: none; }
  .duo { grid-template-columns: 1fr; }
  .colophon { flex-wrap: wrap; gap: var(--sp-2) var(--sp-3); }
  .colo-end { margin-left: 0; }
  .hero-title { max-width: none; }
  .q-text { font-size: 1.16rem; }
}
@media (max-width: 420px) {
  .chart-grid { grid-template-columns: 1fr; }
  /* 38px 的题在 375px 屏上每行只放得下 9 个字，"的样子"会孤零零掉到第三行 */
  .hero-title { font-size: 2.05rem; }
}
</style>








