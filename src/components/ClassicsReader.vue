<script setup lang="ts">
/** 古籍原文阅读器：按需拉取 txt，客户端切章，字号可调，术语高亮+点词看释义 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { sfx } from '../lib/sfx'
import { GLOSSARY, lookup } from '../lib/glossary'

const BOOKS = [
  { id: 'ziping', name: '子平真诠评注', file: './classics/ziping.txt', size: '81K' },
  { id: 'qiongtong', name: '穷通宝鉴', file: './classics/qiongtong.txt', size: '94K' },
  { id: 'yuanhai', name: '渊海子平', file: './classics/yuanhai.txt', size: '175K' },
]

const bookId = ref('ziping')
const raw = ref('')
const loading = ref(false)
const chapter = ref(0)
const fontSize = ref(17)
const highlight = ref(true)

async function loadBook(id: string): Promise<void> {
  const b = BOOKS.find((x) => x.id === id)!
  loading.value = true
  raw.value = ''
  chapter.value = 0
  try {
    raw.value = await fetch(b.file).then((r) => r.text())
  } catch {
    raw.value = ''
  }
  loading.value = false
}

onMounted(() => void loadBook(bookId.value))
watch(bookId, (id) => {
  sfx.blip()
  void loadBook(id)
})

/** 切章：优先按 第X卷/章/节 标题行；无标题则按 ~1400 字切片 */
interface Chapter { title: string; body: string }
const chapters = computed<Chapter[]>(() => {
  const text = raw.value.replace(/\r\n/g, '\n').trim()
  if (!text) return []
  const lines = text.split('\n')
  const headRe = /^(第[一二三四五六七八九十百千〇零0-9]+[卷章节回篇部])\s*(.*)$/
  const marks: number[] = []
  lines.forEach((l, i) => {
    if (marks.length >= 400) return
    if (headRe.test(l.trim()) && l.trim().length <= 40) marks.push(i)
  })
  if (marks.length >= 3) {
    const out: Chapter[] = []
    if (marks[0]! > 0) {
      const intro = lines.slice(0, marks[0]!).join('\n').trim()
      if (intro) out.push({ title: '卷首', body: intro })
    }
    marks.forEach((m, i) => {
      const end = i + 1 < marks.length ? marks[i + 1]! : lines.length
      out.push({ title: lines[m]!.trim(), body: lines.slice(m + 1, end).join('\n').trim() })
    })
    return out.filter((c) => c.body.length > 0 || c.title !== '卷首')
  }
  // 兜底：等长切片
  const paras = text.split(/\n{2,}/)
  const out: Chapter[] = []
  let buf: string[] = []
  let len = 0
  for (const p of paras) {
    buf.push(p)
    len += p.length
    if (len > 1400) {
      out.push({ title: `选段 ${out.length + 1}`, body: buf.join('\n\n') })
      buf = []
      len = 0
    }
  }
  if (buf.length) out.push({ title: `选段 ${out.length + 1}`, body: buf.join('\n\n') })
  return out
})

const cur = computed(() => chapters.value[chapter.value] ?? null)

function go(delta: number): void {
  const next = chapter.value + delta
  if (next < 0 || next >= chapters.value.length) return
  chapter.value = next
  sfx.tick()
}

/** 术语高亮：把命理关键词描金（全量词库，长词优先避免截断匹配） */
const TERM_RE = new RegExp(
  `(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).join('|')})`,
  'g',
)
const highlighted = computed(() => {
  if (!cur.value) return []
  const parts = cur.value.body.split(TERM_RE)
  return parts.map((p) => ({ text: p, term: GLOSSARY[p] ? p : null }))
})

/** 点词释义：全阅读器共用一枚浮层，fixed 定位 + 视口夹取，避免被滚动容器裁掉 */
interface TipState { name: string; left: number; top: number }
const tip = ref<TipState | null>(null)
let lastPointerType = 'mouse'
const TIP_W = () => (document.documentElement.clientWidth <= 720 ? 224 : 264)

function openTip(el: HTMLElement, name: string): void {
  const entry = lookup(name)
  if (!entry) return
  const r = el.getBoundingClientRect()
  const w = TIP_W()
  const vw = document.documentElement.clientWidth
  const left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2))
  // 词在屏幕上部时气泡朝下弹，其余朝上
  const top = r.top < 190 ? r.bottom + 10 : Math.max(10, r.top - 168)
  if (!tip.value) sfx.tick()
  tip.value = { name, left, top }
}
function closeTip(): void {
  tip.value = null
}
function onMarkEnter(e: MouseEvent): void {
  if (lastPointerType === 'touch') return
  const el = e.currentTarget as HTMLElement
  const name = (el.dataset.term ?? '').trim()
  if (name) openTip(el, name)
}
function onMarkTap(e: Event): void {
  const el = e.currentTarget as HTMLElement
  const name = (el.dataset.term ?? '').trim()
  if (!name) return
  if (tip.value?.name === name) { closeTip(); return }
  openTip(el, name)
}
function onBodyScroll(): void {
  if (tip.value) closeTip()
}
function onDocPointerDown(e: PointerEvent): void {
  lastPointerType = e.pointerType
  const t = e.target as HTMLElement | null
  if (tip.value && !t?.closest('.term-hit') && !t?.closest('.term-pop')) closeTip()
}
onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown, true)
  document.addEventListener('scroll', onBodyScroll, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('scroll', onBodyScroll, true)
})
</script>

<template>
  <div class="reader">
    <div class="toolbar">
      <select v-model="bookId" class="book-sel">
        <option v-for="b in BOOKS" :key="b.id" :value="b.id">{{ b.name }}（{{ b.size }}）</option>
      </select>
      <span v-if="chapters.length" class="note">共 {{ chapters.length }} 段</span>
      <span class="spacer"></span>
      <button class="ghost mini" :class="{ off: !highlight }" @click="highlight = !highlight; sfx.blip()">
        {{ highlight ? '高亮开' : '高亮关' }}
      </button>
      <button class="ghost mini" :disabled="fontSize <= 13" @click="fontSize = Math.max(13, fontSize - 1); sfx.tick()">A-</button>
      <button class="ghost mini" :disabled="fontSize >= 26" @click="fontSize = Math.min(26, fontSize + 1); sfx.tick()">A+</button>
    </div>

    <p v-if="loading" class="sub">从藏经阁搬书…</p>
    <p v-else-if="!cur" class="sub">这本书暂时打不开。</p>

    <template v-else>
      <h3 class="ch-title">{{ cur.title }}</h3>
      <article class="body" tabindex="0" :style="{ fontSize: fontSize + 'px' }">
        <template v-for="(seg, i) in (highlight ? highlighted : cur.body.split(TERM_RE).map((t) => ({ text: t, term: null })))" :key="i">
          <mark
            v-if="seg.term" class="term-hit" role="button" tabindex="0"
            :data-term="seg.text"
            aria-haspopup="dialog"
            @mouseenter="onMarkEnter" @mouseleave="closeTip"
            @click.stop="onMarkTap"
            @keydown.enter.prevent="onMarkTap($event)"
            @keydown.esc="closeTip"
          >{{ seg.text }}</mark>
          <template v-else>{{ seg.text }}</template>
        </template>
      </article>

      <transition name="tipfade">
        <div
          v-if="tip && lookup(tip.name)" class="reader-tip" role="dialog"
          :style="{ left: `${tip.left}px`, top: `${tip.top}px`, width: `${TIP_W()}px` }"
          @mouseleave="closeTip"
        >
          <b class="t-name">{{ tip.name }}</b>
          <p>{{ lookup(tip.name)!.text }}</p>
          <em class="src">—— {{ lookup(tip.name)!.src }}</em>
        </div>
      </transition>

      <div class="pager">
        <button class="ghost" :disabled="chapter === 0" @click="go(-1)">← 上一段</button>
        <span class="note">{{ chapter + 1 }} / {{ chapters.length }}</span>
        <button class="ghost" :disabled="chapter >= chapters.length - 1" @click="go(1)">下一段 →</button>
      </div>
      <p class="note">朱色圈点的词都收在术语通典里——悬停或点一下，释义就弹出来。</p>
    </template>
  </div>
</template>

<style scoped>
/* 古籍阅读器 · v3「朱墨刻本」
   v2 的账：章题与释义标题用 var(--cute) 压 var(--gold-bright)（v3 已无此 token）；
   正文框 12px 圆角，聚焦是 2px 霓虹青 outline；术语是一块 rgba(--acc-rgb,0.16) 的
   荧光笔底，4px 圆角，悬停加深到 0.3 还炸一层 text-shadow 0 0 12px rgba(232,196,115,0.6)；
   释义浮层是 160deg 的 #20263a→#161a28 深色渐变（六套皮肤全被它压成 v2 的夜色）、
   12px 圆角、rgba(232,196,115,0.45) 边、外挂 0 14px 34px rgba(0,0,0,0.5) 大投影，
   弹入是 transition: all 0.22s cubic-bezier(0.34,1.56,0.64,1) 带 translateY + scale；
   字号行距一路写死 rem/px；工具条与「搬书」提示各挂一个彩色 emoji。
   v3：正文＝一方抄在凹纸上的书页；术语不涂荧光，改朱字加一道朱色圈点线（刻本里
   要紧的词是圈出来的，不是刷出来的）；释义浮层＝一张贴上去的批注纸——素纸、
   细墨边、顶上一道朱线，靠不透明底与边界站住，不靠投影。 */
.reader { margin-top: var(--sp-1); }
.toolbar { display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; margin-bottom: var(--sp-2); }
.book-sel { max-width: 240px; }
.spacer { flex: 1; }
.mini { padding: 4px var(--sp-2); font-size: var(--fs-note); }
.mini.off { color: var(--dim); }

.ch-title {
  font-family: var(--display);
  color: var(--gold);
  font-size: var(--fs-h2);
  margin: var(--sp-1) 0 var(--sp-2);
}
/* 正文＝凹纸上的一页书。字号由 A-/A+ 现调（那是功能），行距走最松的一档 */
.body {
  max-height: 380px;
  overflow-y: auto;
  line-height: var(--lh-loose);
  color: var(--fg);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-4);
  white-space: pre-wrap;
}
.body:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }

/* 术语＝朱字加一道圈点线；原来是一块荧光笔底加辉光 */
.term-hit {
  background: transparent;
  color: var(--gold);
  border-bottom: var(--rule-hair) dotted currentColor;
  border-radius: var(--r-sm);
  padding: 0 2px;
  cursor: help;
  transition: background-color var(--dur-fast) var(--ease-out);
}
.term-hit:hover { background: color-mix(in srgb, var(--gold) 12%, transparent); outline: none; }
.term-hit:focus-visible { background: color-mix(in srgb, var(--gold) 12%, transparent); outline: var(--rule-mid) solid var(--gold); outline-offset: 1px; }

/* 共用释义浮层：fixed 定位，不随滚动容器裁切。
   ＝一张贴在书页上的批注纸：素纸底、细墨边、顶上一道朱线。 */
.reader-tip {
  position: fixed;
  z-index: 1200;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-top: var(--rule-head) solid var(--gold);
  border-radius: var(--r-sm);
  padding: var(--sp-2) var(--sp-3);
  pointer-events: auto;
}
.reader-tip .t-name { display: block; font-family: var(--display); color: var(--gold); font-size: var(--fs-body); margin-bottom: var(--sp-1); }
.reader-tip p { font-size: var(--fs-note); line-height: var(--lh-loose); color: var(--fg); margin: 0; }
.reader-tip .src { display: block; text-align: right; font-size: var(--fs-note); color: var(--dim); margin-top: var(--sp-1); }
/* 弹入只淡进；原来是 transition: all 0.22s 回弹带 translateY(6px) scale(0.96) */
.tipfade-enter-active,
.tipfade-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.tipfade-enter-from,
.tipfade-leave-to { opacity: 0; }

.pager { display: flex; align-items: center; justify-content: center; gap: var(--sp-3); margin-top: var(--sp-2); }

@media (prefers-reduced-motion: reduce) {
  .term-hit, .tipfade-enter-active, .tipfade-leave-active { transition: none; }
}
</style>
