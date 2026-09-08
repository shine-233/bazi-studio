<script setup lang="ts">
import DecryptTitle from '../components/DecryptTitle.vue'
import ScrollProgress from '../components/ScrollProgress.vue'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ELE_B, ELE_S } from '../lib/constants'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import CaseExamBench from '../components/CaseExamBench.vue'

interface MasterCase {
  pillars: string
  sources: string[]
  tier: number | null
  kw: string
  conflict: boolean
  n_sources: number
  ctx: string
  teaching: boolean
}
interface QianliCase {
  pillars: string
  label: string
  ctx: string
}

const master = ref<MasterCase[]>([])
const qianli = ref<QianliCase[]>([])
const loading = ref(true)
const loadErr = ref(false)

const tab = ref<'master' | 'qianli'>('master')
const viewMode = ref<'bench' | 'catalog'>('bench')
const benchCase = ref<MasterCase | null>(null)
const selBook = ref<string | null>(null)
const selTier = ref<string>('all')
const query = ref('')
const openIdx = ref<number | null>(null)
const shown = ref(24)

function examineCase(c: MasterCase): void {
  benchCase.value = c
  viewMode.value = 'bench'
  sfx.sealStamp(0.08)
  toast(`已将命例【${c.pillars}】移入案台盲断实勘`)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const TIER_LABEL: Record<string, string> = {
  all: '全部',
  t1: '一级标注',
  t2: '二级标注',
  none: '未标注',
}

onMounted(async () => {
  try {
    const [m, q] = await Promise.all([
      fetch('./data/classics_master_final.json').then((x) => x.json()),
      fetch('./data/qianli_cases_v2.json').then((x) => x.json()),
    ])
    master.value = m
    qianli.value = q
  } catch (e) {
    console.warn('案例库数据装载失败:', e)
    loadErr.value = true
  } finally {
    loading.value = false
  }
})

function gan(c: string): string {
  return c[0] ?? ''
}
function zhi(c: string): string {
  return c[1] ?? ''
}
function ganClass(c: string): string {
  return ELE_S[gan(c)] ? `ele-${ELE_S[gan(c)]}` : ''
}
function zhiBg(c: string): string {
  return ELE_B[zhi(c)] ? `bg-${ELE_B[zhi(c)]}` : ''
}
function parts(pillars: string): string[] {
  return pillars.trim().split(/\s+/).slice(0, 4)
}

const books = computed(() => {
  const m = new Map<string, number>()
  master.value.forEach((c) => c.sources.forEach((s) => m.set(s, (m.get(s) ?? 0) + 1)))
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: k, n: v }))
})

const labeledN = computed(() => master.value.filter((c) => c.tier !== null).length)
const crossN = computed(() => master.value.filter((c) => c.n_sources > 1).length)

const filteredMaster = computed(() => {
  const q = query.value.trim()
  return master.value.filter((c) => {
    if (selBook.value && !c.sources.includes(selBook.value)) return false
    if (selTier.value === 't1' && c.tier !== 1) return false
    if (selTier.value === 't2' && c.tier !== 2) return false
    if (selTier.value === 'none' && c.tier !== null) return false
    if (!q) return true
    return c.pillars.includes(q) || c.kw.includes(q) || c.ctx.includes(q)
  })
})

const filteredQianli = computed(() => {
  const q = query.value.trim()
  if (!q) return qianli.value
  return qianli.value.filter((c) => c.pillars.includes(q) || c.ctx.includes(q))
})

const totalShown = computed(() =>
  tab.value === 'master' ? filteredMaster.value.length : filteredQianli.value.length,
)

function switchTab(t: 'master' | 'qianli'): void {
  sfx.toggle()
  tab.value = t
  openIdx.value = null
  shown.value = 24
}

function pickBook(b: string): void {
  sfx.blip()
  selBook.value = selBook.value === b ? null : b
  openIdx.value = null
  shown.value = 24
}

function pickTier(t: string): void {
  sfx.blip()
  selTier.value = t
  openIdx.value = null
  shown.value = 24
}

function toggle(i: number): void {
  sfx.pop()
  openIdx.value = openIdx.value === i ? null : i
}

function more(): void {
  sfx.blip()
  shown.value += 24
}

/** 把 ctx 里的 ⏎ 换成真实换行并截断 */
function fmtCtx(ctx: string): string {
  return ctx.replace(/⏎/g, '\n')
}

/* 标注关键词在数据里是竖线分隔，个别条目还拖着一个空尾巴（"状元|宰相|"）或把
   同一个词写两遍（"贵|贵"）。原来卡面写的是 kw.split('/')[0]，分隔符对不上，
   于是整串连尾巴一起印上去了 */
function kwParts(kw: string): string[] {
  return [...new Set(kw.split(/[|/、,，]/).map((s) => s.trim()).filter(Boolean))]
}
/** 卡面窄，只印第一个词 */
function kwFirst(kw: string): string {
  return kwParts(kw)[0] ?? ''
}
/** 详情里印全部，用间隔号连 */
function kwAll(kw: string): string {
  return kwParts(kw).join(' · ')
}

const router = useRouter()

function randomCase(): void {
  sfx.flip(0.08)
  const list = tab.value === 'master' ? filteredMaster.value : filteredQianli.value
  if (!list.length) return
  const randIdx = Math.floor(Math.random() * Math.min(list.length, shown.value))
  openIdx.value = randIdx
  const item = list[randIdx]
  toast(`随手翻得：${item.pillars}，已展开细阅`)
}

async function copyPillars(pillars: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(pillars)
    sfx.ding()
    toast(`已复制四柱干支：${pillars}`)
  } catch {
    toast('复制失败，请手动选取文字')
  }
}

function toChart(pillars: string): void {
  sfx.gong()
  toast(`即将前往八字排盘（四柱：${pillars}）…`)
  router.push(`/chart?q=${encodeURIComponent(pillars)}`)
}
</script>

<template>
  <main class="page">
    <div class="card hoverable">
      <div class="header-split">
        <div>
          <h2><DecryptTitle text="命案实勘 · 两千先贤造化谱" /></h2>
          <p class="sub">
            采辑《千里命稿》《滴天髓》《三命通会》《神峰通考》二千零三十七例真实古造。
            立案台盲断实勘，按格局层级考证先贤批语，明察富贵贫贱寿夭吉凶之微机。
          </p>
        </div>
        <div class="view-toggles">
          <button
            class="toggle-btn"
            :class="{ on: viewMode === 'bench' }"
            @click="viewMode = 'bench'; sfx.toggle()"
          >
            案台盲断实勘
          </button>
          <button
            class="toggle-btn"
            :class="{ on: viewMode === 'catalog' }"
            @click="viewMode = 'catalog'; sfx.toggle()"
          >
            古籍命案全录
          </button>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><span class="big-num">{{ master.length }}</span><span class="note">个典籍命例</span></div>
        <div class="stat"><span class="big-num">{{ labeledN }}</span><span class="note">个已标注</span></div>
        <div class="stat"><span class="big-num">{{ crossN }}</span><span class="note">个多书互证</span></div>
        <div class="stat"><span class="big-num">{{ qianli.length }}</span><span class="note">千里命稿例</span></div>
      </div>
    </div>

    <div v-if="loading" class="card"><p class="sub">案例库装载中…</p></div>
    <div v-else-if="loadErr" class="card"><p class="sub">案例库装载失败，请检查网络后刷新重试。</p></div>

    <template v-if="!loading && !loadErr">
      <!-- 先贤断案台模式 -->
      <CaseExamBench
        v-if="viewMode === 'bench'"
        :cases="master"
        :external-case="benchCase"
      />
      <!-- 标签页 -->
      <div class="tabs card">
        <button class="tab-btn" :class="{ on: tab === 'master' }" @click="switchTab('master')">典籍互证 · {{ filteredMaster.length }}</button>
        <button class="tab-btn" :class="{ on: tab === 'qianli' }" @click="switchTab('qianli')">千里命稿 · {{ filteredQianli.length }}</button>
        <button class="ghost tab-btn random-btn" title="随机翻阅一则命例" @click="randomCase()">🎲 随手抽阅</button>
        <input v-model="query" type="text" class="q" placeholder="搜索四柱 / 关键词 / 原文…" @input="openIdx = null; shown = 24" />
      </div>

      <!-- 筛选（仅典籍页） -->
      <div v-if="tab === 'master'" class="card">
        <div class="filter-row">
          <span
            v-for="[k, label] in Object.entries(TIER_LABEL)" :key="k"
            class="tag cat-tag" :class="{ on: selTier === k }"
            @click="pickTier(k)"
          >{{ label }}</span>
        </div>
        <div class="filter-row">
          <span
            v-for="b in books" :key="b.name"
            class="tag cat-tag" :class="{ on: selBook === b.name }"
            @click="pickBook(b.name)"
          >{{ b.name }} <b>{{ b.n }}</b></span>
        </div>
      </div>

      <!-- 典籍案例网格 -->
      <div v-if="tab === 'master'" class="c-grid">
        <button
          v-for="(c, i) in filteredMaster.slice(0, shown)" :key="i"
          v-tilt="3"
          class="c-card" :class="{ on: openIdx === i }"
          @click="toggle(i)"
        >
          <span class="pillars">
            <span v-for="(p, pi) in parts(c.pillars)" :key="pi" class="pillar">
              <i class="gan" :class="ganClass(p)">{{ gan(p) }}</i>
              <i class="zhi" :class="zhiBg(p)">{{ zhi(p) }}</i>
            </span>
          </span>
          <span class="badges">
            <span v-if="c.kw && c.tier" class="tag gold">{{ c.tier === 1 ? '★' : '☆' }} {{ kwFirst(c.kw) }}</span>
            <span v-if="c.n_sources > 1" class="tag teal">互证 ×{{ c.n_sources }}</span>
            <span v-if="c.conflict" class="tag red">冲突</span>
            <span v-if="!c.tier" class="tag">未标注</span>
          </span>
        </button>
      </div>
      <p v-else-if="totalShown === 0" class="card sub">没有匹配的案例，换个关键词试试。</p>

      <!-- 千里命稿列表 -->
      <div v-if="tab === 'qianli'" class="ql-list">
        <button
          v-for="(c, i) in filteredQianli.slice(0, shown)" :key="i"
          v-tilt="2.5"
          class="r-item" :class="{ on: openIdx === i }"
          @click="toggle(i)"
        >
          <span class="pillars inline">
            <span v-for="(p, pi) in parts(c.pillars)" :key="pi" class="pillar">
              <i class="gan" :class="ganClass(p)">{{ gan(p) }}</i>
              <i class="zhi" :class="zhiBg(p)">{{ zhi(p) }}</i>
            </span>
          </span>
          <span v-if="c.label" class="tag gold">{{ c.label }}</span>
          <span class="caret-t">{{ openIdx === i ? '▾' : '▸' }}</span>
        </button>
      </div>

      <!-- 加载更多 -->
      <div v-if="totalShown > shown" class="center-row">
        <button class="ghost" @click="more()">再展开 24 例 ↓（余 {{ totalShown - shown }}）</button>
      </div>

      <!-- 详情 -->
      <transition name="pop">
        <div v-if="openIdx !== null && tab === 'master' && filteredMaster[openIdx]" class="card detail-card">
          <h2>
            {{ filteredMaster[openIdx].pillars }}
            <span v-if="filteredMaster[openIdx].tier" class="tag gold after-h">
              {{ filteredMaster[openIdx].tier === 1 ? '一级标注' : '二级标注' }} · {{ kwAll(filteredMaster[openIdx].kw) }}
            </span>
            <span v-for="s in filteredMaster[openIdx].sources" :key="s" class="tag teal">{{ s }}</span>
          </h2>
          <p class="sub ctx">{{ fmtCtx(filteredMaster[openIdx].ctx) }}</p>
          <div class="case-actions">
            <button class="ghost action-btn" @click="copyPillars(filteredMaster[openIdx].pillars)">
              📋 复制四柱干支
            </button>
            <button class="action-btn bench-btn" @click="examineCase(filteredMaster[openIdx])">
              📜 移入案台盲断
            </button>
            <button class="action-btn" @click="toChart(filteredMaster[openIdx].pillars)">
              🧮 载入命盘推演
            </button>
          </div>
        </div>
      </transition>
      <transition name="pop">
        <div v-if="openIdx !== null && tab === 'qianli' && filteredQianli[openIdx]" class="card detail-card">
          <h2>{{ filteredQianli[openIdx].pillars }} <span v-if="filteredQianli[openIdx].label" class="tag gold after-h">{{ filteredQianli[openIdx].label }}</span></h2>
          <p class="sub ctx">{{ fmtCtx(filteredQianli[openIdx].ctx) }}</p>
          <div class="case-actions">
            <button class="ghost action-btn" @click="copyPillars(filteredQianli[openIdx].pillars)">
              📋 复制四柱干支
            </button>
            <button class="action-btn" @click="toChart(filteredQianli[openIdx].pillars)">
              🧮 载入命盘推演
            </button>
          </div>
        </div>
      </transition>
      <ScrollProgress />
    </template>
  </main>
</template>

<style scoped>
/* 案例库 · v3「朱墨刻本」
   v2 的账：两个标签页与选中的筛选筹码都是 140deg 金渐变（var(--gold)→#caa14f）压
   #201804 深字、边框透明；筹码悬停上抬 1px 并染 --gold-bright（v3 已无此 token）；
   案例卡是 165deg 渐变 + 12px 圆角，入场逐张 translateY(14px) 浮上（24ms 递增到
   420ms），悬停再上抬 3px 挂 0 8px 22px rgba(0,0,0,0.4)，选中是 2px 霓虹青 outline；
   千里命稿行同样渐变 + 11px 圆角、逐条浮入、悬停右移 3px 并染 rgba(94,234,212,0.45)；
   干支格 7px 圆角、干格底 rgba(255,255,255,0.04)（浅纸上根本看不见）；
   原文框 10px 圆角；详情弹入 translateY(-10px)；字号间距一路写死 rem/px。
   v3：一切卡与行都是纸片，选中＝朱笔勾顶线；筹码选中＝朱边朱字加一层薄朱；
   干支两格是纸与凹纸（干支的五行色由全站 .ele-*／.bg-* 给，那是有信息量的一路）；
   入场位移与逐条延迟删净——一屏 24 张卡的抖动不是数据在动。 */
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

.bench-btn {
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 45%, var(--line));
}
.bench-btn:hover {
  border-color: var(--gold);
}

.stats { display: flex; gap: var(--sp-5); margin-top: var(--sp-3); flex-wrap: wrap; }
.stat { display: flex; align-items: baseline; gap: 7px; }
.stat .big-num { font-size: var(--fs-h1); }

.tabs { display: flex; gap: var(--sp-2); align-items: center; padding: var(--sp-3) var(--sp-4); flex-wrap: wrap; }
.tab-btn {
  background: var(--card-2);
  border: var(--rule-hair) solid var(--line);
  color: var(--dim);
}
/* 当前那一页＝整块填朱；原来是金渐变压深字、边框透明 */
.tab-btn.on {
  background: var(--gold);
  color: var(--on-accent);
  border-color: var(--gold);
}
.q { flex: 1; min-width: 200px; max-width: 320px; margin-left: auto; }

.filter-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: var(--sp-2); }
/* 筛选筹码：平时一枚素章，选中改朱边朱字，不做渐变不抬升 */
.cat-tag {
  cursor: pointer;
  padding: 4px var(--sp-3);
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.cat-tag:hover { border-color: var(--gold); color: var(--gold); }
.cat-tag.on { border-color: var(--gold); color: var(--gold); background: color-mix(in srgb, var(--gold) 8%, var(--inset)); }
.cat-tag b { color: var(--dim); font-weight: 400; font-size: var(--fs-note); margin-left: 2px; }

.c-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: var(--sp-2); }
/* 案例卡：一张纸片。全局按钮基线的 700 字重与 0.18em 字距会把干支挤散，四件中和 */
.c-card {
  display: flex; flex-direction: column; align-items: center; gap: var(--sp-2);
  background: var(--card-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-3) var(--sp-2);
  min-height: 0;
  cursor: pointer; color: var(--fg);
  font-family: inherit; font-weight: 400; letter-spacing: normal;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.c-card:hover { border-color: var(--gold); background: var(--panel-3); }
.c-card:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }
/* 展开中的那张＝被朱笔勾了顶线；原来是 2px 霓虹青 outline */
.c-card.on { border-color: var(--gold); border-top: var(--rule-head) solid var(--gold); }

.pillars { display: flex; gap: var(--sp-2); justify-content: center; }
.pillars.inline { margin-right: 4px; }
/* 一柱两格：干在纸上、支在凹纸上，外一道细墨界 */
.pillar {
  display: flex; flex-direction: column; align-items: center;
  width: 30px;
  border-radius: var(--r-sm);
  overflow: hidden;
  border: var(--rule-hair) solid var(--line);
}
.pillar i { font-style: normal; font-size: var(--fs-sub); line-height: var(--lh-tight); width: 100%; text-align: center; }
.gan { background: var(--inset); }
.zhi { background: transparent; }

.badges { display: flex; gap: 4px; flex-wrap: wrap; justify-content: center; }

.ql-list { display: flex; flex-direction: column; gap: var(--sp-2); }
/* 千里命稿一行＝一条纸签 */
.ql-list .r-item {
  display: flex; align-items: center; gap: var(--sp-2); text-align: left;
  padding: var(--sp-2) var(--sp-3);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  min-height: 0;
  cursor: pointer; color: var(--fg);
  font-family: inherit; font-weight: 400; letter-spacing: normal; font-size: var(--fs-sub);
  transition: border-color var(--dur-fast) var(--ease-out);
}
.ql-list .r-item:hover { border-color: var(--teal); }
.ql-list .r-item:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }
.r-item.on { border-color: var(--gold); border-top: var(--rule-head) solid var(--gold); }
.caret-t { margin-left: auto; color: var(--dim); }

.center-row { display: flex; justify-content: center; margin: var(--sp-4) 0; }

.detail-card { border-color: color-mix(in srgb, var(--gold) 45%, var(--line)); }
.after-h { margin-left: var(--sp-2); }
/* 古籍原文＝一方抄在凹纸上的引文 */
.ctx {
  white-space: pre-line;
  max-height: 320px; overflow-y: auto;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-3) var(--sp-4);
  line-height: var(--lh-loose);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.case-actions {
  display: flex;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  flex-wrap: wrap;
}
.action-btn {
  font-size: var(--fs-sub);
  padding: 6px var(--sp-3);
}
.random-btn {
  font-size: var(--fs-sub);
  padding: 6px var(--sp-3);
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 40%, var(--line));
}
.random-btn:hover {
  border-color: var(--gold);
}

/* 详情只淡进；原来是 0.4s 带 translateY(-10px) */
.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; }
.pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .cat-tag, .c-card, .ql-list .r-item, .pop-enter-active { transition: none; }
}

@media (max-width: 720px) {
  .c-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
  .q { margin-left: 0; width: 100%; }
}
</style>
