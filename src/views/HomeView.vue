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
import InstantBaziWorkbench from '../components/InstantBaziWorkbench.vue'
import BaguaCompass from '../components/BaguaCompass.vue'
import GanzhiClock from '../components/GanzhiClock.vue'
import JieqiCard from '../components/JieqiCard.vue'
import YiJiCard from '../components/YiJiCard.vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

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
  { to: '/chart', glyph: '八', label: '八字精批', desc: '四柱推元 · 神煞星盘 · 十神全息与大运流年', cap: '排' },
  { to: '/ziwei', glyph: '紫', label: '紫微全盘', desc: '十二宫垣 · 诸星交驰 · 三方四正与四化飞星', cap: '排' },
  { to: '/qimen', glyph: '奇', label: '奇门遁甲', desc: '洛书九宫 · 兵机阵势 · 门迫击刑与用神对峙', cap: '排' },
  { to: '/liuyao', glyph: '爻', label: '六爻神卦', desc: '古钱三掷 · 大衍揲蓍 · 纳甲六亲与世应刑冲', cap: '占' },
  { to: '/meihua', glyph: '梅', label: '梅花易数', desc: '体用交变 · 互错反覆 · 先天数理与万物类象', cap: '占' },
  { to: '/daily', glyph: '签', label: '每日一签', desc: '全真殿堂 · 摇筒掷茭 · 秘传签诗与真丝拓印', cap: '占' },
  { to: '/almanac', glyph: '历', label: '今日黄历', desc: '时宪干支活钟 · 建除黄黑十二神 · 测影日晷', cap: '占' },
  { to: '/xiaoliuren', glyph: '掌', label: '小六壬', desc: '诸葛马前课 · 六宫掐指 · 时空行运与神机速决', cap: '占' },
  { to: '/jiaobei', glyph: '筊', label: '杯筊问事', desc: '两瓣楠木 · 阴阳俯仰 · 连掷三圣会意神明', cap: '占' },
  { to: '/geju', glyph: '局', label: '格局辞典', desc: '四十九大宗名格 · 源流考辨与天球星谱', cap: '典' },
  { to: '/cases', glyph: '例', label: '命案实勘', desc: '千里命稿 · 两千名造 · 盲断核验与实勘案台', cap: '典' },
  { to: '/classics', glyph: '书', label: '典籍检索', desc: '渊海子平 · 滴天髓 · 三命通会等全文考据', cap: '典' },
]

/** 其余入口收进目录表：纯正命理与唯一器物归档多宝阁 */
const MORE = [
  { to: '/wuxing', glyph: '五', label: '五行天穹', desc: '五行能量天穹与动态生克制化' },
  { to: '/yanyi', glyph: '演', label: '演易动爻', desc: '六十四卦爻辞变易推演' },
  { to: '/rules', glyph: '规', label: '子平规则库', desc: '七百九十九条古法条件与断语准绳' },
  { to: '/shuzi', glyph: '数', label: '数字能量', desc: '洛书九宫先天数理拆衍起卦' },
  { to: '/story', glyph: '卷', label: '易道长卷', desc: '干支时宪与先秦至于明清历法通变' },
  { to: '/map', glyph: '观', label: '宗坛道观', desc: '道家祖庭舆图分布与名山法脉' },
  { to: '/sages', glyph: '鉴', label: '先贤道长', desc: '历代数术宗师生平道统考辨' },
  { to: '/memory', glyph: '忆', label: '卦象记忆', desc: '伏羲六十四卦画象配对勘验' },
  { to: '/duobaoge', glyph: '阁', label: '天工多宝阁', desc: '文房雅物与三十三件古代科技重器珍藏总览' },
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
      <div class="hero-content">
        <h1 class="hero-title">欲识三元万法宗，<br />先观<em>帝载与神功</em></h1>
        <p class="hero-lead">
          子平八字 × 紫微斗数之量化考据工程。法度公开、权衡具录、每一干支皆可复核，每句古训皆能溯源。
          首屏即时起局，四柱星曜与五行天平原地秒级推演。
        </p>

        <!-- 首屏核心：即时起盘命理工作台 -->
        <InstantBaziWorkbench />
      </div>
    </div>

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
        <div class="c-cap">中宫 · 太极立极</div>
        <p class="c-lead">立极中宫，乾坤定位。子平四柱与紫微星垣同源推步，纯离线推演，数据绝不出浏览器。</p>
        <div class="c-btns">
          <button @click="go('/chart')">八字起局</button>
          <button class="ghost" @click="go('/ziwei')">紫微斗数</button>
          <button class="ghost" @click="go('/liuyao')">六爻真掷</button>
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
        <h2>研习发轫 · 术数考辨弁言</h2>
        <p class="sub">
          《天机阁》本于先秦汉唐至于明清数术源流，以算学模型推演阴阳五行气机。
          古典贵贱品题，系于先贤微言大义与心法神会；引擎打分与古典评断之一致性为 <b class="num">ρ=-0.059</b>，昭示数理模型尚难穷尽先贤心象，此正精研深究之由绪。
          诸法权衡、五行阈值与推步算法全量开源备考；乾坤两造顺逆大运流年恪遵古典律数；晚子时因古来换日争议暂不设默认；真太阳时当由治易者自行比对。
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








