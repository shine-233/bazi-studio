<script setup lang="ts">
/* 规则库 · v3「朱墨刻本」
   v2 这一页最扎眼的是两张写死的色表：八个主题各一种色（#5eead4 蓝绿、
   #f0a6ca 粉、#64a7e8 天蓝…），七部典籍又各一种色，标签底色、边框色
   全靠内联 :style 拼出来。六套纸墨换皮时它们一动不动——朱墨纸上飘一排
   马卡龙色胶囊，正是"难看"的来源。
   v3 的做法：条文页只有两种墨。书名走朱（.tag.gold），主题走墨（.tag）；
   筛选选中态＝转朱 + 一圈朱框，和全站 .chip.on / .lib-cell.on 同一套语言。
   同时去掉：条文卡的 165deg 渐变面、悬停 translateX(3px) + 0 6px 18px 黑影、
   抽中条目的 lucky-glow 光晕呼吸、⇓ 箭头的无限上下浮动、用神字的
   0 0 14px 光晕、9/10/11px 圆角、var(--cute) 与所有裸 rem。 */
import DecryptTitle from '../components/DecryptTitle.vue'
import ScrollProgress from '../components/ScrollProgress.vue'
import BambooSlipsScroll from '../components/BambooSlipsScroll.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Directive } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

interface RuleRow {
  book: string
  chapter: string
  topic: string
  rule: string
  condition: string
  conclusion: string
  type: string
  quality: string
}
interface NvRule { book: string; kw: string[]; rule: string }
interface TiaohouRow { yongshen: string; verb: string; dm_hint: string; month_hint: string; ctx: string }
interface SixRelRow { book: string; rule: string }

const rules = ref<RuleRow[]>([])
const nv = ref<NvRule[]>([])
const tiaohou = ref<TiaohouRow[]>([])
const sixrel = ref<SixRelRow[]>([])
const loading = ref(true)

const selTopic = ref<string | null>(null)
const selBook = ref<string | null>(null)
const query = ref('')
const openIdx = ref<number | null>(null)
const luckyIdx = ref<number | null>(null)
const rolling = ref(false)

/** 调候速查 */
const thDm = ref('甲')
const thOpen = ref<number | null>(null)

/** 六亲断语 */
const srBook = ref<string | null>(null)
const srQuery = ref('')
const srLimit = ref(12)

const DM_ORDER = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']

const loadErr = ref(false)

onMounted(async () => {
  try {
    const [r, n, t, s] = await Promise.all([
      fetch('./data/rules_clean_v2.json').then((x) => x.json()),
      fetch('./data/nvming_rules.json').then((x) => x.json()),
      fetch('./data/qiongtong_tiaohou_table.json').then((x) => x.json()),
      fetch('./data/six_relations_rules.json').then((x) => x.json()),
    ])
    rules.value = r
    nv.value = n
    tiaohou.value = t
    sixrel.value = Object.values(s)[0] as SixRelRow[]
  } catch (e) {
    console.warn('规则库数据装载失败:', e)
    loadErr.value = true
  } finally {
    loading.value = false
  }
})

const topics = computed(() => {
  const m = new Map<string, number>()
  rules.value.forEach((r) => m.set(r.topic, (m.get(r.topic) ?? 0) + 1))
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: k, n: v }))
})

const books = computed(() => [...new Set(rules.value.map((r) => r.book))])

const condN = computed(() => rules.value.filter((r) => r.type === '条件结论').length)

const filtered = computed(() => {
  const q = query.value.trim()
  return rules.value.filter((r) => {
    if (selTopic.value && r.topic !== selTopic.value) return false
    if (selBook.value && r.book !== selBook.value) return false
    if (!q) return true
    return r.rule.includes(q) || r.chapter.includes(q) || r.book.includes(q)
  })
})

/** ── 虚拟分组折叠：按主题把渲染中的条文分组，开合状态存 sessionStorage，回跳还原 ── */
interface RGroup { topic: string; items: { r: RuleRow; gi: number }[] }
const GRP_KEY = 'bs-rules-open-groups'
let savedOpen: unknown = null
try {
  savedOpen = JSON.parse(sessionStorage.getItem(GRP_KEY) ?? 'null')
} catch { /* 隐私模式等场景下忽略 */ }
const openGroups = ref<Set<string> | null>(
  Array.isArray(savedOpen) ? new Set(savedOpen.filter((x): x is string => typeof x === 'string')) : null,
)
function groupOpen(t: string): boolean {
  return openGroups.value === null || openGroups.value.has(t)
}
function toggleGroup(t: string, silent = false): void {
  if (!silent) sfx.toggle()
  const cur = openGroups.value === null ? new Set(topics.value.map((x) => x.name)) : new Set(openGroups.value)
  if (cur.has(t)) cur.delete(t)
  else cur.add(t)
  openGroups.value = cur
  try {
    sessionStorage.setItem(GRP_KEY, JSON.stringify([...cur]))
  } catch { /* noop */ }
}
function ensureGroupOpen(t: string): void {
  if (!groupOpen(t)) toggleGroup(t, true)
}

const groupedRender = computed<RGroup[]>(() => {
  const slice = filtered.value.slice(0, RENDER_N)
  const groups: RGroup[] = []
  const map = new Map<string, RGroup>()
  slice.forEach((r, gi) => {
    let g = map.get(r.topic)
    if (!g) {
      g = { topic: r.topic, items: [] }
      map.set(r.topic, g)
      groups.push(g)
    }
    g.items.push({ r, gi })
  })
  return groups
})

/** ── 渐进入场：单个共享 IntersectionObserver，首次入视口 reveal 一次即 unobserve。
 *  兜底同 lib/reveal.ts：IO 在后台标签页/路由切换后偶发不回调，一旦不回调，
 *  80 条条文会一直停在 opacity:0——整份规则库变成空白。所以挂载时已在视口内的
 *  行立即落定，其余最多等 1.4s 强制可见。动效可以丢，内容不能丢。 ── */
let listIO: IntersectionObserver | null = null
const rinFallbacks = new WeakMap<HTMLElement, number>()
function rinSettle(el: HTMLElement): void {
  el.style.transitionDelay = el.style.getPropertyValue('--rvd')
  el.classList.remove('rv-hide')
  window.setTimeout(() => {
    el.style.transitionDelay = ''
    el.style.removeProperty('--rvd')
  }, 80)
  const t = rinFallbacks.get(el)
  if (t !== undefined) {
    window.clearTimeout(t)
    rinFallbacks.delete(el)
  }
}
function ensureListIO(): IntersectionObserver {
  if (!listIO) {
    listIO = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue
          const el = en.target as HTMLElement
          listIO!.unobserve(el)
          rinSettle(el)
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -6% 0px' },
    )
  }
  return listIO
}
const vRin: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!('IntersectionObserver' in window)) return
    el.style.setProperty('--rvd', `${binding.value ?? 0}ms`)
    el.classList.add('rv-hide')
    const r = el.getBoundingClientRect()
    if (r.top < (window.innerHeight || 800) && r.bottom > 0) {
      rinSettle(el)
      return
    }
    rinFallbacks.set(el, window.setTimeout(() => rinSettle(el), 1400))
    ensureListIO().observe(el)
  },
  unmounted(el) {
    listIO?.unobserve(el)
    const t = rinFallbacks.get(el)
    if (t !== undefined) {
      window.clearTimeout(t)
      rinFallbacks.delete(el)
    }
  },
}


function pickTopic(t: string): void {
  sfx.blip()
  selTopic.value = selTopic.value === t ? null : t
}

function pickBook(b: string): void {
  sfx.blip()
  selBook.value = selBook.value === b ? null : b
}

function toggle(i: number): void {
  sfx.pop()
  openIdx.value = openIdx.value === i ? null : i
}

async function copyRule(r: RuleRow): Promise<void> {
  const text = `《${r.book}·${r.chapter}》${r.rule}`
  try {
    await navigator.clipboard.writeText(text)
    sfx.ding()
    toast(`已复制条文：${text}`)
  } catch {
    toast('复制失败，请手动选取文字')
  }
}

/** 主列表一次渲染的条数上限；抽签也从这里取，保证中奖条目一定可见 */
const RENDER_N = 80

let rollTimer: number | null = null

function lucky(): void {
  const poolN = Math.min(filtered.value.length, RENDER_N)
  if (rolling.value || poolN === 0) return
  rolling.value = true
  sfx.toggle()
  let ticks = 9 + Math.floor(Math.random() * 4)
  rollTimer = window.setInterval(() => {
    luckyIdx.value = Math.floor(Math.random() * poolN)
    sfx.blip()
    ticks--
    if (ticks <= 0) {
      if (rollTimer !== null) window.clearInterval(rollTimer)
      rollTimer = null
      rolling.value = false
      sfx.ding()
      openIdx.value = luckyIdx.value
      const picked = filtered.value[luckyIdx.value]
      if (picked) {
        ensureGroupOpen(picked.topic)
        toast(`抽中《${picked.book}》一条${picked.topic}条文，细读比多读有用。`, 4200)
      }
      document.getElementById('lucky-rule')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, 90)
}

onBeforeUnmount(() => {
  if (rollTimer !== null) window.clearInterval(rollTimer)
  rollTimer = null
})

/** 女命关键词统计 */
const nvKw = computed(() => {
  const m = new Map<string, number>()
  nv.value.forEach((n) => n.kw.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1)))
  return [...m.entries()].sort((a, b) => b[1] - a[1])
})

/** 调候：当前日主的条目，按月序排 */
const thRows = computed(() => {
  const list = tiaohou.value.filter((t) => t.dm_hint === thDm.value)
  const num = (s: string): number => {
    const cn = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
    const i = cn.indexOf(s)
    return i >= 0 ? i : 99
  }
  return [...list].sort((a, b) => num(a.month_hint) - num(b.month_hint))
})

const thDmAvail = computed(() => {
  const set = new Set(tiaohou.value.map((t) => t.dm_hint))
  return DM_ORDER.filter((d) => set.has(d))
})

function pickThDm(d: string): void {
  sfx.blip()
  thDm.value = d
  thOpen.value = null
}

/** 六亲断语：书目筛选 + 搜索 */
const srBooks = computed(() => [...new Set(sixrel.value.map((r) => r.book))])
const srFiltered = computed(() => {
  const q = srQuery.value.trim()
  return sixrel.value.filter((r) => {
    if (srBook.value && r.book !== srBook.value) return false
    return !q || r.rule.includes(q)
  })
})
function pickSrBook(b: string): void {
  sfx.blip()
  srBook.value = srBook.value === b ? null : b
}
function moreSr(): void {
  sfx.pop()
  srLimit.value += 16
}
</script>

<template>
  <main class="page">
    <div class="card hoverable">
      <h2><DecryptTitle text="子平规则库 · 古法条文结构化考据" /></h2>
      <p class="sub">
        《渊海子平》《滴天髓》《三命通会》《穷通宝鉴》等七部宗门巨著，抽取七百九十九条正统经旨，拆解为「因果条理 · 条件推步 → 结论准绳」之数理图谱。
        点击任意条文可展开解剖视图；亦可诚心随缘抽取条目考据研读。
      </p>
      <div class="stats">
        <div class="stat"><span class="big-num">{{ rules.length }}</span><span class="note">条规则</span></div>
        <div class="stat"><span class="big-num">{{ books.length }}</span><span class="note">部典籍</span></div>
        <div class="stat"><span class="big-num">{{ topics.length }}</span><span class="note">大主题</span></div>
        <div class="stat"><span class="big-num">{{ rules.length ? Math.round(condN / rules.length * 100) : 0 }}%</span><span class="note">含条件结论</span></div>
      </div>
    </div>

    <div v-if="loading" class="card"><p class="sub">规则库装载中…</p></div>
    <div v-else-if="loadErr" class="card"><p class="sub">规则库装载失败，请检查网络后刷新重试。</p></div>

    <template v-if="!loading && !loadErr">
      <!-- 先秦绳编简牍 · 案头韦编抽策推演台 -->
      <BambooSlipsScroll />

      <!-- 筛选：主题与书名都是墨字方章，选中转朱。v2 在这里给每个主题/每部书
           内联一种写死的色，八种主题八种色、七部书七种色，换皮不跟。 -->
      <div class="card">
        <h2>主题筛选 <small class="sub">点击主题 / 书名过滤下方条文</small></h2>
        <div class="filter-row">
          <span
            v-for="t in topics" :key="t.name"
            class="tag cat-tag" :class="{ on: selTopic === t.name }"
            @click="pickTopic(t.name)"
          >{{ t.name }} <b>{{ t.n }}</b></span>
        </div>
        <div class="filter-row">
          <span
            v-for="b in books" :key="b"
            class="tag cat-tag" :class="{ on: selBook === b }"
            @click="pickBook(b)"
          >{{ b }}</span>
        </div>
        <div class="search-row">
          <input v-model="query" type="text" placeholder="搜索条文关键词，如：中和、用神、妻、子…" />
          <button class="ghost luck-btn" :class="{ rolling }" @click="lucky()">抽古法签</button>
        </div>
        <p class="note">当前 {{ filtered.length }} 条{{ selTopic ? ` · 「${selTopic}」` : '' }}{{ selBook ? ` · 《${selBook}》` : '' }}</p>
      </div>

      <!-- 规则列表：虚拟分组 + 折叠记忆 -->
      <div class="r-groups">
        <template v-for="g in groupedRender" :key="g.topic">
          <button
            class="grp-head" type="button"
            :aria-expanded="groupOpen(g.topic)"
            @click="toggleGroup(g.topic)"
          >
            <span class="tag">{{ g.topic }}</span>
            <span class="note">{{ g.items.length }} 条</span>
            <span class="caret-t">{{ groupOpen(g.topic) ? '▾' : '▸' }}</span>
          </button>
          <transition-group name="rowfade" tag="div" class="r-list grp-items" v-show="groupOpen(g.topic)">
            <div
              v-for="it in g.items" :key="it.gi"
              v-rin="(it.gi % 20) * 18"
              :id="luckyIdx === it.gi ? 'lucky-rule' : undefined"
              class="r-item" :class="{ open: openIdx === it.gi, lucky: luckyIdx === it.gi }"
              @click="toggle(it.gi)"
            >
              <div class="r-head">
                <span class="tag gold r-book">{{ it.r.book }}</span>
                <span class="tag">{{ it.r.topic }}</span>
                <span class="note">{{ it.r.chapter }}</span>
                <span class="caret-t">{{ openIdx === it.gi ? '▾' : '▸' }}</span>
              </div>
              <p class="rule-text">{{ it.r.rule }}</p>
              <transition name="pop">
                <div v-if="openIdx === it.gi" class="dissect">
                  <template v-if="it.r.type === '条件结论' && it.r.condition && it.r.conclusion">
                    <div class="d-block cond">
                      <span class="d-label">条件 IF</span>
                      <p>{{ it.r.condition }}</p>
                    </div>
                    <div class="d-arrow">⇓ 推出 ⇓</div>
                    <div class="d-block conc">
                      <span class="d-label">结论 THEN</span>
                      <p>{{ it.r.conclusion }}</p>
                    </div>
                  </template>
                  <template v-else>
                    <div class="d-block plain">
                      <span class="d-label">{{ it.r.type || '原则' }}</span>
                      <p>{{ it.r.rule }}</p>
                    </div>
                  </template>
                  <div class="d-meta">
                    <span class="tag">类型：{{ it.r.type || '—' }}</span>
                    <span class="tag">质量：{{ it.r.quality || '—' }}</span>
                    <button class="ghost rule-copy-btn" @click.stop="copyRule(it.r)">📋 复制条文</button>
                  </div>
                </div>
              </transition>
            </div>
          </transition-group>
        </template>
      </div>
      <p v-if="filtered.length > 80" class="note over-note">
        仅展示前 80 条——共 {{ filtered.length }} 条，请用主题/书名/关键词缩小范围。
      </p>

      <!-- 女命专题 -->
      <div v-if="nv.length" class="card hoverable">
        <h2>女命专题 <small class="sub">nvming_rules · 关键词标注 {{ nvKw.length }} 类</small></h2>
        <div class="filter-row gap-below">
          <span v-for="[k, n] in nvKw.slice(0, 12)" :key="k" class="tag teal">{{ k }}·{{ n }}</span>
        </div>
        <div class="nv-list">
          <div v-for="(n2, i2) in nv.slice(0, 8)" :key="i2" class="nv-item">
            <span class="tag gold">{{ n2.book }}</span>
            <p class="rule-text">{{ n2.rule }}</p>
          </div>
        </div>
        <p class="note">共 {{ nv.length }} 条女命相关条文，此处展示前 8 条。</p>
      </div>
      <!-- 调候速查表 -->
      <div v-if="tiaohou.length" class="card hoverable">
        <h2>调候速查表 <small class="sub">穷通宝鉴 · {{ tiaohou.length }} 条调候用神</small></h2>
        <p class="sub gap-below">
          选日主，看每个月该用什么字来「调气候」。先取为第一用神，次用为辅助——寒者暖之，燥者润之，全书宗旨不过此一句。
        </p>
        <div class="filter-row">
          <button
            v-for="d in thDmAvail" :key="d"
            class="ghost dm-btn" :class="{ on: thDm === d }"
            @click="pickThDm(d)"
          >{{ d }}</button>
        </div>
        <div class="th-list">
          <div
            v-for="(t, i) in thRows" :key="i"
            class="th-item" :class="{ open: thOpen === i }"
            @click="thOpen = thOpen === i ? null : i; sfx.pop()"
          >
            <span class="tag teal th-month">{{ t.month_hint }}月</span>
            <span class="th-core">
              <b class="gold-t">{{ t.verb === '先' ? '先取' : '次用' }}</b>
              <b class="th-yongshen ele" :class="{ 'ele-水': '壬癸'.includes(t.yongshen), 'ele-木': '甲乙'.includes(t.yongshen), 'ele-火': '丙丁'.includes(t.yongshen), 'ele-金': '庚辛'.includes(t.yongshen), 'ele-土': '戊己'.includes(t.yongshen) }">{{ t.yongshen }}</b>
            </span>
            <span class="caret-t">{{ thOpen === i ? '▾' : '▸' }}</span>
            <transition name="pop">
              <p v-if="thOpen === i" class="note th-ctx">{{ t.ctx.replace(/▸/g, '') }}</p>
            </transition>
          </div>
          <p v-if="!thRows.length" class="note">该日主暂无条目。</p>
        </div>
      </div>

      <!-- 六亲断语 -->
      <div v-if="sixrel.length" class="card hoverable">
        <h2>六亲断语 · 妻 <small class="sub">五书互证 · {{ sixrel.length }} 条</small></h2>
        <p class="sub gap-below">
          古人论妻妾、论婚姻的原始条文，按书目分栏。断语带着时代的滤镜，读它是为了懂古人的推理，不是照搬结论。
        </p>
        <div class="filter-row">
          <span
            v-for="b in srBooks" :key="b"
            class="tag cat-tag" :class="{ on: srBook === b }"
            @click="pickSrBook(b)"
          >{{ b }}</span>
        </div>
        <div class="search-row">
          <input v-model="srQuery" type="text" placeholder="搜索断语关键词，如：妻星、财、宫…" />
        </div>
        <p class="note">当前 {{ srFiltered.length }} 条{{ srBook ? ` · 《${srBook}》` : '' }}</p>
        <div class="nv-list">
          <div v-for="(r, i) in srFiltered.slice(0, srLimit)" :key="i" class="nv-item">
            <span class="tag gold">{{ r.book }}</span>
            <p class="rule-text">{{ r.rule.trim() }}</p>
          </div>
        </div>
        <div v-if="srFiltered.length > srLimit" class="more-row">
          <button class="ghost" @click="moreSr()">再看 {{ Math.min(16, srFiltered.length - srLimit) }} 条 ↓</button>
        </div>
      </div>
      <ScrollProgress />
    </template>
  </main>
</template>

<style scoped>
.stats { display: flex; gap: var(--sp-6); margin-top: var(--sp-4); flex-wrap: wrap; }
.stat { display: flex; align-items: baseline; gap: var(--sp-2); }
.stat .big-num { font-size: var(--fs-h1); }
.gap-below { margin-bottom: var(--sp-3); }
.over-note { margin-top: var(--sp-2); }
.more-row { text-align: center; margin-top: var(--sp-3); }

/* 筛选章：墨字方章，选中转朱＋一圈朱框。不位移、不换字重（字重一变就抖行） */
.filter-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: var(--sp-2); }
.cat-tag {
  cursor: pointer;
  padding: 2px var(--sp-3);
  transition: border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out);
}
.cat-tag:hover { border-color: var(--gold); color: var(--gold); }
.cat-tag.on {
  border-color: var(--gold);
  outline: var(--rule-hair) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
  color: var(--gold);
}
.cat-tag b { font-family: var(--mono); font-weight: 400; opacity: 0.7; margin-left: 3px; }

.search-row { display: flex; gap: var(--sp-3); margin: var(--sp-3) 0 var(--sp-2); }
.search-row input { flex: 1; }
.luck-btn { white-space: nowrap; }
/* 摇签时按钮轻摆：这是"摇"这个动作本身，不是装饰，留着但收窄幅度 */
.luck-btn.rolling { animation: shake 0.25s linear infinite; }
@keyframes shake {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-2deg); }
  75% { transform: rotate(2deg); }
}

/* 主题分组头：一条虚线的骑缝，点开合。悬停只换线色与字色 */
.r-groups { display: flex; flex-direction: column; gap: var(--sp-3); }
.grp-head {
  display: flex; align-items: center; gap: var(--sp-3);
  width: 100%; text-align: left;
  background: transparent;
  border: var(--rule-hair) dashed var(--line);
  border-radius: var(--r-sm);
  padding: 6px var(--sp-3); cursor: pointer; color: var(--dim);
  font-family: var(--serif); font-size: var(--fs-sub);
  font-weight: 400; letter-spacing: normal; min-height: 0;
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.grp-head:hover { background: transparent; border-color: var(--gold); color: var(--fg); }
.grp-head .caret-t { margin-left: auto; }
.r-list { display: flex; flex-direction: column; gap: 6px; }
/* 条文行＝一张纸条。原来是 165deg 渐变面 + 11px 圆角，悬停右移 3px 并压
   一层 0 6px 18px 的黑影；现在悬停只把左边那道墨线换成朱线。 */
.r-item {
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel);
  padding: var(--sp-3) var(--sp-4); cursor: pointer;
  transition: opacity var(--dur-med) var(--ease-out),
              transform var(--dur-med) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out);
}
.r-item.rv-hide { opacity: 0; transform: translateY(8px); }
.grp-items { animation: grp-in var(--dur-med) var(--ease-out) both; }
@keyframes grp-in {
  from { opacity: 0; transform: translateY(-4px); }
}
.r-item:hover { border-left-color: var(--gold); background: var(--panel-3); }
.r-item.open { border-color: var(--gold); border-left-color: var(--gold); }
/* 抽中的那一条：块首朱线 + 一圈朱框，替掉 lucky-glow 的光晕呼吸 */
.r-item.lucky {
  border-top: var(--rule-head) solid var(--gold);
  outline: var(--rule-hair) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
}

.r-head { display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; margin-bottom: 6px; }
.r-book { white-space: nowrap; }
.caret-t { margin-left: auto; color: var(--dim); width: 14px; }
.rule-text { color: var(--fg); font-size: var(--fs-sub); line-height: var(--lh-loose); }

/* 解剖视图：条件用墨框，结论用朱框——一眼看出哪半是前提、哪半是断语。
   原来两块分别刷 rgba(94,234,212,.07) 与 rgba(232,196,115,.07) 的写死底色。 */
.dissect { margin-top: var(--sp-3); border-top: var(--rule-hair) dashed var(--line); padding-top: var(--sp-3); }
.d-block {
  border-radius: var(--r-sm);
  padding: var(--sp-3); margin-bottom: 6px; position: relative;
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
}
.d-block.cond { border-left: var(--rule-mid) solid var(--fg); }
.d-block.conc { border-left: var(--rule-mid) solid var(--gold); background: color-mix(in srgb, var(--gold) 5%, var(--inset)); }
.d-block.plain { border-left: var(--rule-mid) solid var(--line); }
.d-block p { color: var(--fg); font-size: var(--fs-sub); line-height: var(--lh-loose); }
.d-label {
  display: inline-block; font-family: var(--display); font-size: var(--fs-note);
  margin-bottom: 4px; letter-spacing: var(--ls-cap);
}
.cond .d-label { color: var(--fg); }
.conc .d-label { color: var(--gold); }
.plain .d-label { color: var(--dim); }
/* 推出箭头：原来无限上下浮动，现在是一行静止的小字 */
.d-meta { display: flex; gap: 6px; margin-top: var(--sp-2); align-items: center; }
.rule-copy-btn {
  margin-left: auto;
  font-size: var(--fs-note);
  padding: 2px var(--sp-2);
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 40%, var(--line));
}
.rule-copy-btn:hover {
  border-color: var(--gold);
}

.nv-list { display: flex; flex-direction: column; gap: var(--sp-2); }
.nv-item {
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--line);
  border-radius: var(--r-sm); background: var(--panel); padding: var(--sp-2) var(--sp-4);
}
.nv-item .rule-text { margin-top: 4px; }

/* 日主十字：一排空心印，选中的那个转朱 */
.dm-btn {
  padding: 6px var(--sp-4); font-size: var(--fs-body); border-radius: var(--r-sm);
  min-height: 0; font-weight: 400; letter-spacing: normal;
  transition: border-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out);
}
.dm-btn.on {
  border-color: var(--gold); color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}
.th-list { display: flex; flex-direction: column; gap: 6px; }
.th-item {
  display: flex; align-items: center; gap: var(--sp-3); flex-wrap: wrap;
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel);
  padding: var(--sp-2) var(--sp-4); cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.th-item:hover { border-left-color: var(--gold); background: var(--panel-3); }
.th-item.open { border-color: var(--gold); border-left-color: var(--gold); }
.th-month { white-space: nowrap; }
.th-core { display: flex; align-items: baseline; gap: 6px; font-size: var(--fs-body); }
/* 用神那一个字：靠字号立住，原来挂 0 0 14px currentColor 的光晕 */
.th-yongshen { font-family: var(--display); font-size: var(--fs-glyph); }
.th-item .caret-t { margin-left: auto; color: var(--dim); }
.th-ctx { flex-basis: 100%; margin: 2px 4px 0; line-height: var(--lh-loose); }

.rowfade-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.rowfade-enter-from { opacity: 0 !important; transform: translateY(-6px) !important; }
.rowfade-leave-active { display: none; }
.rowfade-move { transition: transform var(--dur-med) var(--ease-out); }

.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; transform: translateY(-8px); }
.pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .grp-items { animation: none; }
  .luck-btn.rolling { animation: none; }
  .r-item, .th-item, .rowfade-enter-active, .rowfade-move, .pop-enter-active { transition: none; }
}

@media (max-width: 720px) {
  .search-row { flex-direction: column; }
}
</style>
