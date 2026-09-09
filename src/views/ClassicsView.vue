<script setup lang="ts">
import DecryptTitle from '../components/DecryptTitle.vue'
import ScrollProgress from '../components/ScrollProgress.vue'
import { computed, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import ClassicsReader from '../components/ClassicsReader.vue'

interface CorpusMap {
  topics: string[]
  density_per_wanzi: Record<string, number[]>
}

interface Chapter {
  book: string
  chapter: string
  chars: number
  top_topic: string
  [topic: string]: string | number
}

/* v2 这里有一张 TOPIC_COLORS：八个主题词族各配一个硬编码十六进制（#5eead4 青、
   #e8c473 金、#ef7d57 橙、#f0a6ca 粉、#64a7e8 蓝…），矩阵表头、56 格密度条、
   书档标签、章节明细条全靠那八个色区分。八大主题不是五行——全站没有为它们定过
   主题 token，那八个色六套纸墨换皮时一动不动，八色同屏本身就是一张调色板。
   而这张表里色是纯冗余的一路：主题写在列头上，量写在条长上，行列位置就是身份。
   整张表删掉，条一律走朱。 */
// corpus_chapters.json 的键是两字/四字混合主题名，映射到八大主题
const KEY_ALIAS: Record<string, string> = {
  旺衰: '旺衰强弱',
  格局: '格局成败',
  六亲: '六亲',
  女命: '女命',
  岁运: '岁运',
  神煞: '神煞',
  调候: '调候寒暖',
  十神: '十神',
}
const TOPIC_KEYS = ['旺衰', '格局', '六亲', '女命', '岁运', '神煞', '调候', '十神']

const map = ref<CorpusMap | null>(null)
const chapters = ref<Chapter[]>([])
const loading = ref(true)
const selBook = ref<string | null>(null)
const query = ref('')
const openChapter = ref<number | null>(null)
const entered = ref(false)
const hovCol = ref<number | null>(null)

const loadErr = ref(false)

onMounted(async () => {
  try {
    const [m, ch] = await Promise.all([
      fetch('./data/corpus_map.json').then((r) => r.json()),
      fetch('./data/corpus_chapters.json').then((r) => r.json()),
    ])
    map.value = m
    chapters.value = ch
  } catch (e) {
    console.warn('语料数据装载失败:', e)
    loadErr.value = true
  } finally {
    loading.value = false
    requestAnimationFrame(() => (entered.value = true))
  }
})

const books = computed(() => (map.value ? Object.keys(map.value.density_per_wanzi) : []))

/** 某书在某主题的密度（万字频次），用于总览条形图 */
function density(book: string, ti: number): number {
  if (!map.value) return 0
  return map.value.density_per_wanzi[book]?.[ti] ?? 0
}
function maxDensity(ti: number): number {
  return books.value.reduce((mx, b) => Math.max(mx, density(b, ti)), 0.0001)
}

const totalChars = computed(() =>
  chapters.value.reduce((s, c) => s + Number(c.chars || 0), 0),
)

const filtered = computed<Chapter[]>(() => {
  const q = query.value.trim().toLowerCase()
  let rows = chapters.value
  if (selBook.value) rows = rows.filter((c) => c.book === selBook.value)
  if (!q) return rows
  return rows.filter((c) => `${c.book} ${c.chapter} ${c.top_topic}`.toLowerCase().includes(q))
})

function pickBook(b: string): void {
  sfx.blip()
  selBook.value = selBook.value === b ? null : b
  openChapter.value = null
}

/** 书档：选中书目后的档案卡数据 */
const bookProfile = computed(() => {
  const b = selBook.value
  if (!b) return null
  const rows = chapters.value.filter((c) => c.book === b)
  const chars = rows.reduce((s, c) => s + Number(c.chars || 0), 0)
  const topicSum = TOPIC_KEYS.map((k) => ({
    name: k,
    alias: KEY_ALIAS[k]!,
    v: rows.reduce((s, c) => s + Number(c[k] ?? 0), 0),
  })).sort((x, y) => y.v - x.v)
  const longest = [...rows].sort((x, y) => Number(y.chars) - Number(x.chars)).slice(0, 3)
  return { book: b, n: rows.length, chars, top: topicSum.slice(0, 3), maxV: Math.max(1, topicSum[0]?.v ?? 1), longest }
})

function toggleChapter(i: number): void {
  sfx.pop()
  openChapter.value = openChapter.value === i ? null : i
}

function chapterTopics(c: Chapter): { name: string; v: number; alias: string }[] {
  return TOPIC_KEYS.map((k) => ({
    name: k,
    alias: KEY_ALIAS[k],
    v: Number(c[k] ?? 0),
  })).sort((a, b) => b.v - a.v)
}

function barW(v: number, mx: number, enteredOn: boolean): string {
  return enteredOn ? `${Math.max(2, (v / mx) * 100)}%` : '0%'
}
</script>

<template>
  <main class="page">
    <div v-reveal="0" class="card hoverable">
      <h2><DecryptTitle text="子平宗门典籍 · 七大古籍数字考据" /></h2>
      <p class="sub">
        《滴天髓阐微》《三命通会》《穷通宝鉴》《子平真诠评注》《渊海子平》《神峰通考》《千里命稿》七大宗门巨著全文入库，按章节切分考校，以八大主题词族密度刻画每部古籍之微言大义与法度流派。
      </p>
      <div class="stats">
        <div class="stat"><span class="big-num">7</span><span class="note">部典籍</span></div>
        <div class="stat"><span class="big-num">{{ chapters.length }}</span><span class="note">个章节</span></div>
        <div class="stat"><span class="big-num">{{ (totalChars / 10000).toFixed(0) }}万</span><span class="note">校对字数</span></div>
        <div class="stat"><span class="big-num">8</span><span class="note">大主题词族</span></div>
      </div>
    </div>

    <div v-if="loading" class="card"><p class="sub">语料装载中…</p></div>
    <div v-else-if="loadErr" class="card"><p class="sub">语料装载失败，请检查网络后刷新重试。</p></div>

    <template v-if="map && !loading && !loadErr">
      <!-- 八大主题 × 七书 密度矩阵。v2 这里 56 格各挂一条 transitionDelay
           （bi*60 + ti*30，最迟 570ms）依次长出来，一进屏就是一片爬行的条；
           条长的 0.34s 增长留着——那是数据本身在长。 -->
      <div class="card hoverable">
        <h2>八大主题密度矩阵 <small class="sub">单位：每万字命中次数 · 点击书名筛选下方章节</small></h2>
        <div class="table-scroll">
          <table class="matrix" @mouseleave="hovCol = null">
          <thead>
            <tr>
              <th>典籍 \ 主题</th>
              <th v-for="(t, ti) in map.topics" :key="t" :class="{ 'col-on': hovCol === ti }">
                {{ t.replace(/强弱|成败|寒暖/, '') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="b in books" :key="b"
              :class="{ on: selBook === b }"
              @click="pickBook(b)"
            >
              <th>{{ b }}</th>
              <td
                v-for="(t, ti) in map.topics" :key="t"
                :class="{ 'col-on': hovCol === ti }"
                @mouseenter="hovCol = ti"
              >
                <div class="cellbar" :title="`${b} · ${t}：${density(b, ti).toFixed(1)}/万字`">
                  <i :style="{ width: barW(density(b, ti), maxDensity(ti), entered) }"></i>
                  <em v-if="density(b, ti) >= maxDensity(ti) * 0.999">{{ density(b, ti).toFixed(0) }}</em>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        </div>
        <p class="note read-hint">
          读法示例：《滴天髓阐微》旺衰密度 103.5 次/万字，是典型"讲原理"的书；
          《千里命稿》十神密度 94.9，因为它几乎每段都在用十神语言写实例。
        </p>
      </div>

      <transition name="pop">
        <div v-if="bookProfile" class="card book-profile">
          <h2>书档 · {{ bookProfile.book }}</h2>
          <p class="bp-line">
            <span class="tag gold">{{ bookProfile.n }} 章</span>
            <span class="tag teal">{{ (bookProfile.chars / 10000).toFixed(1) }} 万字</span>
            <span v-for="tp in bookProfile.top" :key="tp.name" class="bp-topic" :title="tp.alias">
              {{ tp.name }}·{{ tp.v.toFixed(0) }}
            </span>
          </p>
          <div class="bp-bars">
            <div v-for="tp in bookProfile.top" :key="'b' + tp.name" class="bp-bar-row">
              <span class="bp-name">{{ tp.name }}</span>
              <span class="bar"><i :style="{ width: `${(tp.v / bookProfile.maxV) * 100}%` }"></i></span>
            </div>
          </div>
          <p class="note">最长三章：{{ bookProfile.longest.map((c) => `${c.chapter}（${Number(c.chars).toLocaleString()}字）`).join(' · ') }}</p>
        </div>
      </transition>

      <div class="card hoverable">
        <h2>原文阅读 · 藏经阁开卷</h2>
        <p class="sub">三本理论书全文入库，按需加载。支持切段、调字号、术语描金。</p>
        <ClassicsReader />
      </div>

      <!-- 章节检索 -->
      <div class="card hoverable">
        <h2>章节检索 <small class="sub">共 {{ filtered.length }} / {{ chapters.length }} 节{{ selBook ? ` · 已限定「${selBook}」` : '' }}</small></h2>
        <div class="search-row">
          <input v-model="query" type="text" placeholder="搜索书名 / 章节名 / 主题，如：天道、女命、调候…" @input="openChapter = null" />
          <button v-if="selBook" class="ghost" @click="selBook = null; openChapter = null; sfx.toggle()">清除书筛</button>
        </div>

        <transition-group name="rowfade" tag="div" class="ch-list">
          <div
            v-for="(c, i) in filtered.slice(0, 60)" :key="c.book + c.chapter"
            class="ch-item"
            :class="{ open: openChapter === i }"
            @click="toggleChapter(i)"
          >
            <div class="ch-head">
              <span class="tag gold">{{ c.book }}</span>
              <span class="ch-name">{{ c.chapter }}</span>
              <span class="ch-meta">
                <span class="tag teal">{{ c.top_topic }}</span>
                <span class="note">{{ Number(c.chars).toLocaleString() }} 字</span>
              </span>
            </div>
            <transition name="pop">
              <div v-if="openChapter === i" class="ch-detail">
                <div v-for="tp in chapterTopics(c)" :key="tp.name" class="mini-row">
                  <span class="mini-name" :title="tp.alias">{{ tp.name }}</span>
                  <span class="bar mini"><i :style="{ width: `${Math.min(100, tp.v * 12.5)}%` }"></i></span>
                  <span class="note mini-v">{{ tp.v.toFixed(1) }}%</span>
                </div>
                <p class="note">占比为该章内各主题词族的相对密度，最高者即章节标签「{{ c.top_topic }}」。</p>
              </div>
            </transition>
          </div>
        </transition-group>
        <p v-if="filtered.length > 60" class="note cap-more">
          仅展示前 60 条，请继续缩小关键词。
        </p>
      </div>
      <ScrollProgress />
    </template>
  </main>
</template>

<style scoped>
/* 典籍语料 · v3「朱墨刻本」
   v2 的账：八个主题各一个硬编码色（那张表的下场记在 script 顶部），矩阵 56 格的条、
   书档标签、章节明细条全染那八色；行悬停 rgba(232,196,115,0.05)、选中 0.09 再加一圈
   0.35 的金描边，列悬停是 rgba(94,234,212,0.06) 的霓虹青；格内条 4px 圆角、opacity 0.85、
   0.85s 增长且逐格延迟；章节行 10px 圆角、悬停整行向右挪 3px；书档边框
   rgba(var(--acc-rgb),0.4)；两处弹入都带 translateY 位移。
   v3：色退场——主题写在列头、量写在条长，条一律走朱；选中的行是一圈朱描边，
   悬停的列是一层薄靛；章节行不挪位，展开＝朱笔勾顶线。 */
.stats { display: flex; gap: var(--sp-5); margin-top: var(--sp-3); flex-wrap: wrap; }
.stat { display: flex; align-items: baseline; gap: 7px; }
.stat .big-num { font-size: var(--fs-h1); }
.read-hint, .cap-more { margin-top: var(--sp-2); }

/* 表格骨架走全站那张账簿表（顶栏重墨线、行间细线），这里只补列宽与格内条。
   横向滚动也交给全局 .table-scroll，本地那份 .matrix-scroll 是重复的 */
.matrix { min-width: 640px; }
.matrix th, .matrix td { padding: 7px 8px; transition: background-color var(--dur-fast) var(--ease-out); }
.matrix tbody tr { cursor: pointer; transition: background-color var(--dur-fast) var(--ease-out); }
/* 选中那一行＝被朱笔圈一道；底色只留极薄一层，免得压住条 */
.matrix tbody tr.on { background: color-mix(in srgb, var(--gold) 7%, transparent); outline: var(--rule-hair) solid var(--gold); }
/* 悬停那一列＝一层薄靛，与朱的行分得开 */
.matrix .col-on { background: color-mix(in srgb, var(--teal) 9%, transparent); }
.cellbar { position: relative; height: 14px; min-width: 74px; background: var(--bar-bg); overflow: hidden; }
.cellbar i { display: block; height: 100%; background: var(--gold); transition: width var(--dur-med) var(--ease-out); }
/* 一列里的最大值直接写在那道朱上，用反底色的字 */
.cellbar em {
  position: absolute; right: 4px; top: 0;
  font-style: normal; font-size: var(--fs-note); line-height: 14px;
  color: var(--on-accent); font-family: var(--mono);
}

.book-profile { border-color: color-mix(in srgb, var(--gold) 45%, var(--line)); }
.bp-line { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: var(--sp-2); }
.bp-topic { font-family: var(--display); font-size: var(--fs-sub); color: var(--fg); }
.bp-bars { max-width: 460px; display: flex; flex-direction: column; gap: 5px; margin-bottom: var(--sp-2); }
.bp-bar-row { display: flex; align-items: center; gap: var(--sp-3); }
.bp-name { width: 56px; text-align: right; font-size: var(--fs-note); }
.bp-bar-row .bar { flex: 1; margin: 0; }

.search-row { display: flex; gap: var(--sp-2); margin-bottom: var(--sp-3); }
.search-row input { flex: 1; }

.ch-list { display: flex; flex-direction: column; gap: var(--sp-1); max-height: 560px; overflow-y: auto; padding-right: 4px; }
/* 章节行＝一条纸签。原来 10px 圆角，悬停时整行向右挪 3px */
.ch-item {
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel);
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out);
}
.ch-item:hover { border-color: var(--teal); }
.ch-item.open { border-color: var(--gold); border-top: var(--rule-head) solid var(--gold); }
.ch-head { display: flex; align-items: center; gap: var(--sp-2); padding: var(--sp-2) var(--sp-3); flex-wrap: wrap; }
.ch-name { flex: 1; font-size: var(--fs-body); color: var(--fg); }
.ch-meta { display: flex; align-items: center; gap: var(--sp-2); }
.ch-detail { padding: var(--sp-1) var(--sp-3) var(--sp-3); border-top: var(--rule-hair) dashed var(--line); }
.mini-row { display: flex; align-items: center; gap: var(--sp-2); margin-top: var(--sp-2); }
.mini-name { width: 34px; font-size: var(--fs-note); text-align: right; }
.bar.mini { flex: 1; margin: 0; height: 7px; }
.mini-v { width: 46px; }

/* 检索结果与书档都只淡进；原来两处都带 translateY 位移 */
.rowfade-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.rowfade-enter-from { opacity: 0; }
.rowfade-leave-active { display: none; }

.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; }
.pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .matrix th, .matrix td, .matrix tbody tr, .ch-item, .cellbar i,
  .rowfade-enter-active, .pop-enter-active { transition: none; }
}

@media (max-width: 560px) {
  .search-row { flex-direction: column; }
  .stats { gap: var(--sp-3); }
  .matrix th, .matrix td { padding: 6px 5px; font-size: var(--fs-note); }
  .bp-bar-row { gap: var(--sp-2); }
}
</style>
