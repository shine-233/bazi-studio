<script setup lang="ts">
import DecryptTitle from '../components/DecryptTitle.vue'
import { computed, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import GejuConstellation from '../components/GejuConstellation.vue'

interface Lineage {
  name: string
  cat: string
  sources: string[]
  era_span: string
  ancient_lineage: boolean
  snips_n: number
}
interface Snip { book: string; text: string }
interface Definition { sources: Record<string, number>; snips: Snip[] }

const lineage = ref<Lineage[]>([])
const catalog = ref<Record<string, { total: number }>>({})
const defs = ref<Record<string, Definition>>({})
const loading = ref(true)
const entered = ref(false)

const selCat = ref<string | null>(null)
const query = ref('')
const openName = ref<string | null>(null)
const expandSnip = ref<number | null>(null)
const allSnips = ref(false)
const viewMode = ref<'sky' | 'grid'>('sky')

function onConstellationSelect(name: string): void {
  const match = lineage.value.find((x) => x.name === name)
  if (match) {
    openName.value = match.name
    expandSnip.value = null
    allSnips.value = false
  }
}

const loadErr = ref(false)

onMounted(async () => {
  try {
    const [l, c, d] = await Promise.all([
      fetch('./data/geju_lineage.json').then((r) => r.json()),
      fetch('./data/geju_catalog.json').then((r) => r.json()),
      fetch('./data/geju_definitions.json').then((r) => r.json()),
    ])
    lineage.value = l
    catalog.value = c
    defs.value = d
  } catch (e) {
    console.warn('格局数据装载失败:', e)
    loadErr.value = true
  } finally {
    loading.value = false
    requestAnimationFrame(() => (entered.value = true))
  }
})

function lookupDef(name: string): Definition | null {
  return defs.value[name] ?? defs.value[name.replace(/格$/, '')] ?? null
}

/* v2 这里有一张 BOOK_COLORS：七部古书各配一个硬编码十六进制（#5eead4 青、
   #e8c473 金、#64a7e8 蓝…），书名、书证条、摘录标签全靠那七个色区分。
   七部书不是五行——全站没有为它们定过主题 token，那七个色六套纸墨换皮时
   一动不动，且七色同屏本身就是一张调色板。书名自己就是标识，条长自己就是
   计量，色是冗余的一路，整张表删掉。 */

const cats = computed(() => [...new Set(lineage.value.map((l) => l.cat))])

const maxTotal = computed(() =>
  Math.max(1, ...lineage.value.map((l) => catalog.value[l.name]?.total ?? 0)),
)

const totalSnips = computed(() =>
  lineage.value.reduce((s, l) => s + l.snips_n, 0),
)

const ancientN = computed(() => lineage.value.filter((l) => l.ancient_lineage).length)

const filtered = computed(() => {
  const q = query.value.trim()
  return lineage.value.filter((l) => {
    if (selCat.value && l.cat !== selCat.value) return false
    if (!q) return true
    return l.name.includes(q) || l.sources.some((s) => s.includes(q)) || l.era_span.includes(q)
  })
})

function pickCat(c: string): void {
  sfx.blip()
  selCat.value = selCat.value === c ? null : c
  openName.value = null
  expandSnip.value = null
}

function open(l: Lineage): void {
  sfx.pop()
  expandSnip.value = null
  allSnips.value = false
  openName.value = openName.value === l.name ? null : l.name
}

function randomGeju(): void {
  sfx.flip(0.08)
  if (!filtered.value.length) return
  const rand = filtered.value[Math.floor(Math.random() * filtered.value.length)]!
  open(rand)
  toast(`随手翻得格局：${rand.name}（${rand.cat}），已展开原文书证`)
}

function snipsOf(name: string): Snip[] {
  return lookupDef(name)?.snips ?? []
}

function srcBars(l: Lineage): { book: string; n: number }[] {
  const s = lookupDef(l.name)?.sources ?? {}
  return Object.entries(s)
    .map(([book, n]) => ({ book, n }))
    .sort((a, b) => b.n - a.n)
}

/** ── 五行关系链：仅从格局名本身推五行，推不出的不进链 ── */
type Ele = '木' | '火' | '土' | '金' | '水'
/* 五行的色是有信息量的一路，但 v2 在这里又抄了一份硬编码（#7bc47f/#ef7d57…）。
   全站的 .ele-木… 已经把六套主题的 --wood/--fire/… 挂好了，节点直接戴那个 class，
   圆圈描边与元素字用 currentColor 取，换皮自动跟着走。 */
const SHENG: Record<Ele, Ele> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const KE: Record<Ele, Ele> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }
/** 五行得名的专旺格（《尚书·洪范》曲直/炎上/稼穑/从革/润下）与四灵格 */
const NAMED_ELE: Record<string, Ele> = {
  曲直: '木', 炎上: '火', 稼穑: '土', 从革: '金', 润下: '水',
  青龙伏形: '木', 朱雀乘风: '火', 勾陈得位: '土', 白虎持势: '金', 玄武当权: '水',
}
function eleOf(name: string): Ele | null {
  const named = NAMED_ELE[name]
  if (named) return named
  let found: Ele | null = null
  for (const e of ['木', '火', '土', '金', '水'] as const) {
    if (!name.includes(e)) continue
    if (found) return null // 一名含多行（如「金白水清」），不强行归属
    found = e
  }
  return found
}
const chain = computed(() => {
  const out: { name: string; ele: Ele }[] = []
  for (const l of lineage.value) {
    const e = eleOf(l.name)
    if (e) out.push({ name: l.name, ele: e })
    if (out.length >= 10) break
  }
  return out
})
const chainEdges = computed(() =>
  chain.value.slice(1).map((n, i) => {
    const a = chain.value[i]
    return { rel: a && SHENG[a.ele] === n.ele ? '生' : a && KE[a.ele] === n.ele ? '克' : '' }
  }),
)
const hlEle = ref<Ele | null>(null)
function cx(i: number): number {
  return 45 + i * 102
}
</script>

<template>
  <main class="page">
    <div class="card hoverable">
      <div class="header-split">
        <div>
          <h2><DecryptTitle text="格局大典 · 四十九经典格局考" /></h2>
          <p class="sub">
            考订四十九大子平经典与变异名格，于《三命通会》《渊海子平》《神峰通考》《滴天髓》《子平真诠》中寻绎源流。
            两书以上互印者标为「古法金鉴」。星宿连珠，点按即可披览源流本义与先贤辨证。
          </p>
        </div>
        <div class="view-toggles">
          <button
            class="toggle-btn"
            :class="{ on: viewMode === 'sky' }"
            @click="viewMode = 'sky'; sfx.toggle()"
          >
            ★ 星罗引力图
          </button>
          <button
            class="toggle-btn"
            :class="{ on: viewMode === 'grid' }"
            @click="viewMode = 'grid'; sfx.toggle()"
          >
            ❖ 方章辞格表
          </button>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><span class="big-num">{{ lineage.length }}</span><span class="note">个格局</span></div>
        <div class="stat"><span class="big-num">{{ totalSnips }}</span><span class="note">条原文摘录</span></div>
        <div class="stat"><span class="big-num">{{ ancientN }}</span><span class="note">个古典互证</span></div>
        <div class="stat"><span class="big-num">{{ cats.length }}</span><span class="note">大类别</span></div>
      </div>
    </div>

    <div v-if="loading" class="card"><p class="sub">格局谱系装载中…</p></div>
    <div v-else-if="loadErr" class="card"><p class="sub">格局谱系装载失败，请检查网络后刷新重试。</p></div>

    <template v-if="!loading && !loadErr">
      <!-- 星罗引力图模式：宋刻天文界画格局推演台 -->
      <GejuConstellation
        v-if="viewMode === 'sky'"
        :lineage="lineage"
        :catalog="catalog"
        :defs="defs"
        :selected-name="openName"
        @select="onConstellationSelect"
      />

      <!-- 五行关系链：由格局名推得的五行属性画相生相克细线 -->
      <div v-if="viewMode === 'grid' && chain.length" class="card chain-card">
        <p class="note chain-cap">
          格局五行关系链
          <i class="lg gen" aria-hidden="true"></i>相生
          <i class="lg ke" aria-hidden="true"></i>相克
          <span class="cap-hint">· 悬停节点，同五行的格局卡会亮起</span>
        </p>
        <div class="chain-wrap">
          <svg
            class="chain-svg" :class="{ in: entered }"
            viewBox="0 0 1010 84" role="img"
            aria-label="由格局名推得五行的前十个格局，按相生相克相连的关系图"
          >
            <g v-for="(e, i) in chainEdges" :key="'e' + i" aria-hidden="true">
              <line :x1="cx(i) + 18" y1="32" :x2="cx(i + 1) - 18" y2="32" :class="e.rel === '生' ? 'edge-gen' : 'edge-ke'" />
              <text v-if="e.rel" :x="(cx(i) + cx(i + 1)) / 2" y="20" class="edge-label" text-anchor="middle">{{ e.rel }}</text>
            </g>
            <g
              v-for="(n, i) in chain" :key="n.name"
              class="chain-node" :class="`ele-${n.ele}`" tabindex="0"
              @mouseenter="hlEle = n.ele" @mouseleave="hlEle = null"
              @focus="hlEle = n.ele" @blur="hlEle = null"
            >
              <circle :cx="cx(i)" cy="32" r="15" />
              <text :x="cx(i)" y="32" dy="0.36em" class="node-ch">{{ n.ele }}</text>
              <text :x="cx(i)" y="68" class="node-name">{{ n.name }}</text>
            </g>
          </svg>
        </div>
      </div>

      <div class="card">
        <div class="filter-row">
          <span
            v-for="c in cats" :key="c"
            class="tag cat-tag" :class="{ on: selCat === c }"
            @click="pickCat(c)"
          >{{ c }}</span>
          <button class="ghost cat-tag random-btn" title="随机翻阅一则格局" @click="randomGeju()">🎲 随手翻阅</button>
          <input v-model="query" type="text" class="q" placeholder="搜索格局名 / 书名 / 年代…" @input="openName = null; expandSnip = null" />
        </div>
        <p class="note">当前 {{ filtered.length }} 个格局{{ selCat ? ` · 类别「${selCat}」` : '' }}</p>
      </div>

      <!-- 格局卡网格（在辞格表模式下展示） -->
      <div v-if="viewMode === 'grid'" class="g-grid">
        <button
          v-for="l in filtered" :key="l.name"
          v-tilt="3.2"
          class="g-card" :class="{ on: openName === l.name, kin: hlEle !== null && eleOf(l.name) === hlEle }"
          @click="open(l)"
        >
          <span class="g-head">
            <b class="g-name">{{ l.name }}</b>
            <i v-if="l.ancient_lineage" class="ancient">互证</i>
          </span>
          <span class="tag">{{ l.cat }}</span>
          <span class="g-era note">{{ l.era_span }}</span>
          <span class="bar g-bar"><i
            :style="{ width: entered ? `${Math.max(6, ((catalog[l.name]?.total ?? 0) / maxTotal) * 100)}%` : '0%' }"
          ></i></span>
          <span class="g-count">{{ catalog[l.name]?.total ?? 0 }} 处书证 · {{ l.snips_n }} 摘录</span>
        </button>
      </div>

      <!-- 详情 -->
      <transition name="pop">
        <div v-if="openName" class="card detail-card">
          <template v-for="l in lineage.filter((x) => x.name === openName)" :key="l.name">
            <h2>{{ l.name }} <span class="tag gold cat-inline">{{ l.cat }}</span>
              <i v-if="l.ancient_lineage" class="ancient big">古典互证</i>
            </h2>
            <p class="sub">源流年代：{{ l.era_span }}　·　记载书目：{{ l.sources.join('、') }}</p>

            <h2 class="sec-h">五书互证分布</h2>
            <div class="src-list">
              <div v-for="s in srcBars(l)" :key="s.book" class="src-row">
                <span class="src-book">{{ s.book }}</span>
                <span class="bar"><i
                  :style="{ width: `${Math.min(100, (s.n / Math.max(1, ...srcBars(l).map((x) => x.n))) * 100)}%` }"
                ></i></span>
                <span class="src-n">{{ s.n }}</span>
              </div>
            </div>

            <h2 class="sec-h">原文节选（{{ snipsOf(l.name).length }} 条）</h2>
            <div class="snips">
              <div
                v-for="(sn, si) in snipsOf(l.name).slice(0, allSnips ? undefined : 4)" :key="si"
                class="snip" :class="{ open: expandSnip === si }"
                @click="expandSnip = expandSnip === si ? null : si; sfx.blip()"
              >
                <span class="tag">{{ sn.book }}</span>
                <p class="snip-text">{{ sn.text.replace(/⏎/g, '\n') }}</p>
                <span v-if="sn.text.length > 120" class="more-hint">{{ expandSnip === si ? '收起 ▴' : '展开全文 ▾' }}</span>
              </div>
            </div>
            <button v-if="snipsOf(l.name).length > 4" class="ghost small more-btn" @click="allSnips = !allSnips; sfx.toggle()">
              {{ allSnips ? '只看前四条 ▴' : `展开全部 ${snipsOf(l.name).length} 条 ▾` }}
            </button>
          </template>
        </div>
      </transition>
    </template>
  </main>
</template>

<style scoped>
/* 格局辞典 · v3「朱墨刻本」
   v2 的账：49 张格局卡是 165deg 渐变 + 12px 圆角，悬停整块上抬 3px 并挂
   0 8px 22px rgba(0,0,0,0.4) 的投影（浅纸主题上就是一圈脏）；选中类别的筹码
   是 140deg 金渐变压 #201804 深字；格局名挂 0 0 12px 的金色光晕；关系链的
   节点圆圈悬停时 drop-shadow(0 0 6px currentColor)，相生线是霓虹青 rgba(94,234,212)、
   相克线是 rgba(248,113,113) 的红；详情弹入用 cubic-bezier(0.34,1.56,0.64,1) 回弹。
   v3：卡＝纸片，深浅只由 1px 界线与纸色分；相生朱、相克墨虚线（与五行天穹的
   图例同一套）；一切光晕投影回弹删净，动的只剩条长与一次淡入。 */
.header-split {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sp-4);
  flex-wrap: wrap;
}

.view-toggles {
  display: flex;
  gap: 4px;
  background: var(--inset);
  padding: 3px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
}

.toggle-btn {
  padding: 5px 14px;
  background: none;
  border: none;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
  border-radius: 2px;
  cursor: pointer;
  min-height: 0;
  transition: all var(--dur-fast) var(--ease-out);
}
.toggle-btn.on {
  background: var(--panel);
  color: var(--gold);
  font-weight: 700;
  box-shadow: 0 1px 5px rgba(0, 0, 0, 0.1);
}

.stats { display: flex; gap: var(--sp-5); margin-top: var(--sp-3); flex-wrap: wrap; }
.stat { display: flex; align-items: baseline; gap: 7px; }
.stat .big-num { font-size: var(--fs-h1); }

.filter-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: var(--sp-2); }
/* 类别筹码：平时一枚素章，选中改朱边朱字，不做渐变不抬升 */
.cat-tag {
  cursor: pointer;
  padding: 4px var(--sp-3);
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.cat-tag:hover { border-color: var(--gold); color: var(--gold); }
.cat-tag.on { border-color: var(--gold); color: var(--gold); background: color-mix(in srgb, var(--gold) 8%, var(--inset)); }
.random-btn { color: var(--gold); border-color: color-mix(in srgb, var(--gold) 40%, var(--line)); }
.random-btn:hover { border-color: var(--gold); }
.q { max-width: 240px; margin-left: auto; }

.g-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(178px, 1fr)); gap: var(--sp-2); }
/* 格局卡：一张纸片。全局按钮基线的 700 字重与 0.18em 字距会把格局名挤散，四件中和 */
.g-card {
  position: relative;
  display: flex; flex-direction: column; align-items: flex-start; gap: 5px;
  text-align: left;
  background: var(--card-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-3);
  min-height: 0;
  color: var(--fg);
  font-family: inherit; font-weight: 400; letter-spacing: normal; font-size: var(--fs-sub);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.g-card:hover { border-color: var(--gold); background: var(--panel-3); }
.g-card:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }
/* 展开中的那张＝被朱笔勾了顶线；同五行的邻卡只淡淡一层朱底 */
.g-card.on { border-color: var(--gold); border-top: var(--rule-head) solid var(--gold); }
.g-card.kin { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 6%, var(--inset)); }

/* 五行关系链 */
.chain-cap { margin-bottom: 4px; }
.cap-hint { color: var(--dim); }
.lg { display: inline-block; width: 18px; border-top: var(--rule-mid) solid; vertical-align: middle; margin: 0 5px 0 var(--sp-3); }
.lg.gen { border-color: var(--gold); }
.lg.ke { border-color: var(--fg); border-top-style: dashed; }
.chain-wrap { overflow-x: auto; }
.chain-svg {
  display: block; width: 100%; min-width: 760px; height: auto;
  opacity: 0;
  transition: opacity var(--dur-med) var(--ease-out);
}
.chain-svg.in { opacity: 1; }
.chain-node { outline: none; }
/* 圆圈：纸底，描边取本行五行色（.ele-* 给的 currentColor） */
.chain-node circle { fill: var(--inset); stroke: currentColor; stroke-width: var(--rule-hair); transition: stroke-width var(--dur-fast) var(--ease-out); }
.chain-node .node-ch { font-family: var(--display); font-size: var(--fs-sub); fill: currentColor; text-anchor: middle; pointer-events: none; }
.chain-node .node-name { font-size: var(--fs-note); fill: var(--dim); text-anchor: middle; transition: fill var(--dur-fast) var(--ease-out); }
.chain-node:hover circle, .chain-node:focus-visible circle { stroke-width: var(--rule-head); }
.chain-node:hover .node-name, .chain-node:focus-visible .node-name { fill: var(--fg); }
.edge-gen { stroke: var(--gold); stroke-width: var(--rule-hair); }
.edge-ke { stroke: var(--fg); stroke-width: var(--rule-hair); stroke-dasharray: 4 4; }
.edge-label { font-size: var(--fs-note); fill: var(--dim); }

@media (prefers-reduced-motion: reduce) {
  .chain-svg { opacity: 1; transition: none; }
  .cat-tag, .g-card, .chain-node circle, .chain-node .node-name, .snip, .pop-enter-active { transition: none; }
}
.g-head { display: flex; align-items: center; justify-content: space-between; width: 100%; }
/* 格局名＝这张卡上唯一一处朱。原来还挂 0 0 12px 的金光 */
.g-name { font-family: var(--display); font-size: var(--fs-body); color: var(--gold); }
/* 「互证」＝次强调的靛章，方口细线，不是胶囊 */
.ancient {
  font-style: normal;
  font-size: var(--fs-note);
  color: var(--teal);
  border: var(--rule-hair) solid var(--teal);
  border-radius: var(--r-sm);
  padding: 1px 6px;
  letter-spacing: var(--ls-cap);
}
.ancient.big { margin-left: var(--sp-2); vertical-align: middle; }
.g-era { font-size: var(--fs-note); }
.g-bar { width: 100%; margin: 2px 0; height: 7px; }
.g-count { color: var(--dim); font-size: var(--fs-note); }

.cat-inline { margin-left: var(--sp-2); }
.sec-h { margin-top: var(--sp-4); }
.more-btn { margin-top: var(--sp-2); }
/* 全局没有 .small，这枚展开按钮的 class 原来是空挂的 */
.small { padding: 5px var(--sp-3); font-size: var(--fs-note); min-height: 0; }

.detail-card { border-color: color-mix(in srgb, var(--gold) 45%, var(--line)); }
.src-list { display: flex; flex-direction: column; gap: 7px; max-width: 520px; }
.src-row { display: flex; align-items: center; gap: var(--sp-3); }
/* 书名原来各染一色，现在只是一行墨字——条长才是那本书的分量 */
.src-book { width: 108px; font-size: var(--fs-sub); text-align: right; white-space: nowrap; }
.src-row .bar { flex: 1; margin: 0; }
.src-n { width: 34px; text-align: right; font-family: var(--mono); color: var(--gold); }

.snips { display: flex; flex-direction: column; gap: var(--sp-2); }
.snip {
  position: relative;
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel);
  padding: var(--sp-2) var(--sp-3);
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out);
}
.snip:hover { border-color: var(--teal); }
.snip-text { margin-top: 7px; color: var(--fg); font-size: var(--fs-sub); line-height: var(--lh-loose); white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.snip.open .snip-text { display: block; -webkit-line-clamp: unset; }
.more-hint { position: absolute; right: var(--sp-3); bottom: var(--sp-2); font-size: var(--fs-note); color: var(--teal); }

.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; }
.pop-leave-active { display: none; }

@media (max-width: 720px) {
  .g-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
  .q { margin-left: 0; width: 100%; }
}
</style>
