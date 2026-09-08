<script setup lang="ts">
/** 古籍原文阅读器：按需拉取 txt，客户端切章，字号可调，术语高亮+点词看释义，文人朱批圈点系统 */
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

// === 朱批圈点系统 ===
type BrushMode = 'none' | 'circle' | 'dot' | 'line'
const brushMode = ref<BrushMode>('none')
// 存储格式：key = `${bookId}_${chapter}_${segIdx}`, value = BrushMode
const annotations = ref<Record<string, BrushMode>>({})

function loadAnnotations(): void {
  try {
    const saved = localStorage.getItem('tianji-classics-annotations')
    if (saved) annotations.value = JSON.parse(saved)
  } catch { /* noop */ }
}

function saveAnnotations(): void {
  try {
    localStorage.setItem('tianji-classics-annotations', JSON.stringify(annotations.value))
  } catch { /* noop */ }
}

function setBrush(mode: BrushMode): void {
  brushMode.value = brushMode.value === mode ? 'none' : mode
  sfx.blip()
}

function annotateSeg(segKey: string): void {
  if (brushMode.value === 'none') return
  if (annotations.value[segKey] === brushMode.value) {
    delete annotations.value[segKey]
    sfx.tick()
  } else {
    annotations.value[segKey] = brushMode.value
    sfx.sealStamp(0.04)
  }
  saveAnnotations()
}

const currentAnnoKey = (idx: number): string => `${bookId.value}_${chapter.value}_${idx}`

const hasAnnotations = computed(() => {
  const prefix = `${bookId.value}_${chapter.value}_`
  return Object.keys(annotations.value).some((k) => k.startsWith(prefix))
})

function clearCurrentAnnotations(): void {
  const prefix = `${bookId.value}_${chapter.value}_`
  Object.keys(annotations.value).forEach((k) => {
    if (k.startsWith(prefix)) delete annotations.value[k]
  })
  saveAnnotations()
  sfx.knock()
}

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

onMounted(() => {
  loadAnnotations()
  void loadBook(bookId.value)
})

watch(bookId, (id) => {
  sfx.flip()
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
  sfx.flip(0.06)
}

/** 术语高亮：把命理关键词描金 */
const TERM_RE = new RegExp(
  `(${Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).join('|')})`,
  'g',
)
const highlighted = computed(() => {
  if (!cur.value) return []
  const parts = cur.value.body.split(TERM_RE)
  return parts.map((p) => ({ text: p, term: GLOSSARY[p] ? p : null }))
})

// === 宋刻筒子页双页排布与翻折微物理 ===
const viewMode = ref<'scroll' | 'folio'>('folio')
const isDraggingPage = ref(false)
const flipDir = ref<'next' | 'prev'>('next')
const pageDragX = ref(0)
let dragStartClientX = 0

const folioPages = computed(() => {
  if (!cur.value) return { right: [], left: [] }
  const segs = highlight.value
    ? highlighted.value
    : cur.value.body.split(TERM_RE).map((t) => ({ text: t, term: null }))
  const mid = Math.ceil(segs.length / 2)
  return {
    right: segs.slice(0, mid),
    left: segs.slice(mid),
  }
})

function onPagePointerDown(dir: 'next' | 'prev', e: PointerEvent): void {
  isDraggingPage.value = true
  flipDir.value = dir
  dragStartClientX = e.clientX
  pageDragX.value = 0
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onPagePointerMove(e: PointerEvent): void {
  if (!isDraggingPage.value) return
  const dx = e.clientX - dragStartClientX
  if (flipDir.value === 'next') {
    pageDragX.value = Math.max(-100, Math.min(0, dx))
  } else {
    pageDragX.value = Math.max(0, Math.min(100, dx))
  }
}

function onPagePointerUp(e: PointerEvent): void {
  if (!isDraggingPage.value) return
  isDraggingPage.value = false
  try {
    ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch {
    /* noop */
  }
  const dist = Math.abs(pageDragX.value)
  pageDragX.value = 0
  if (dist > 30) {
    if (flipDir.value === 'next') {
      go(1)
    } else {
      go(-1)
    }
  }
}

function onReaderKeydown(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null
  if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
  if (e.key === 'ArrowRight') {
    go(-1) // 古籍从右往左翻
  } else if (e.key === 'ArrowLeft') {
    go(1)
  }
}

/** 点词释义 */
interface TipState { name: string; left: number; top: number }
const tip = ref<TipState | null>(null)
let lastPointerType = 'mouse'
const TIP_W = () => (document.documentElement.clientWidth <= 720 ? 224 : 264)

function openTip(el: HTMLElement, name: string): void {
  if (brushMode.value !== 'none') return
  const entry = lookup(name)
  if (!entry) return
  const r = el.getBoundingClientRect()
  const w = TIP_W()
  const vw = document.documentElement.clientWidth
  const left = Math.max(8, Math.min(vw - w - 8, r.left + r.width / 2 - w / 2))
  const top = r.top < 190 ? r.bottom + 10 : Math.max(10, r.top - 168)
  if (!tip.value) sfx.tick()
  tip.value = { name, left, top }
}
function closeTip(): void {
  tip.value = null
}
function onMarkEnter(e: MouseEvent): void {
  if (lastPointerType === 'touch' || brushMode.value !== 'none') return
  const el = e.currentTarget as HTMLElement
  const name = (el.dataset.term ?? '').trim()
  if (name) openTip(el, name)
}
function onMarkTap(e: Event): void {
  if (brushMode.value !== 'none') return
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
  window.addEventListener('keydown', onReaderKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('scroll', onBodyScroll, true)
  window.removeEventListener('keydown', onReaderKeydown)
})
</script>

<template>
  <div class="reader">
    <!-- 主工具条 -->
    <div class="toolbar">
      <select v-model="bookId" class="book-sel">
        <option v-for="b in BOOKS" :key="b.id" :value="b.id">{{ b.name }}（{{ b.size }}）</option>
      </select>
      <span v-if="chapters.length" class="note">共 {{ chapters.length }} 段</span>
      <span class="spacer"></span>
      <button
        class="ghost mini"
        :class="{ active: viewMode === 'folio' }"
        title="切换宋刻双页筒子页与长卷通读"
        @click="viewMode = viewMode === 'folio' ? 'scroll' : 'folio'; sfx.toggle()"
      >
        {{ viewMode === 'folio' ? '宋刻双页' : '长卷通读' }}
      </button>
      <button class="ghost mini" :class="{ off: !highlight }" @click="highlight = !highlight; sfx.blip()">
        {{ highlight ? '高亮开' : '高亮关' }}
      </button>
      <button class="ghost mini" :disabled="fontSize <= 13" @click="fontSize = Math.max(13, fontSize - 1); sfx.tick()">A-</button>
      <button class="ghost mini" :disabled="fontSize >= 26" @click="fontSize = Math.min(26, fontSize + 1); sfx.tick()">A+</button>
    </div>

    <!-- 文人朱批工具条 (Cinnabar Annotation Toolbar) -->
    <div class="brush-toolbar">
      <span class="brush-lead">丹黄朱批：</span>
      <button
        class="ghost mini brush-btn"
        :class="{ active: brushMode === 'circle' }"
        title="点按句子打红圈"
        @click="setBrush('circle')"
      >
        ○ 圈句
      </button>
      <button
        class="ghost mini brush-btn"
        :class="{ active: brushMode === 'dot' }"
        title="点按字词落朱点"
        @click="setBrush('dot')"
      >
        • 句读
      </button>
      <button
        class="ghost mini brush-btn"
        :class="{ active: brushMode === 'line' }"
        title="点按划朱线"
        @click="setBrush('line')"
      >
        ━ 丹线
      </button>
      <button
        v-if="brushMode !== 'none'"
        class="ghost mini stop-brush"
        @click="setBrush('none')"
      >
        ✕ 罢笔
      </button>
      <button
        v-if="hasAnnotations"
        class="ghost mini clear-brush"
        title="清除本卷全部朱批"
        @click="clearCurrentAnnotations"
      >
        拭去本段朱批
      </button>
      <span v-if="brushMode !== 'none'" class="brush-hint">正握朱笔：点按正文字句即可圈点</span>
    </div>

    <p v-if="loading" class="sub">从藏经阁搬书…</p>
    <p v-else-if="!cur" class="sub">这本书暂时打不开。</p>

    <template v-else>
      <h3 class="ch-title">{{ cur.title }}</h3>

      <!-- 宋刻双页 (Folio Mode) -->
      <div v-if="viewMode === 'folio'" class="song-folio-wrapper">
        <div class="song-book">
          <!-- 包背丝线装订 -->
          <div class="book-spine-binding">
            <i v-for="n in 4" :key="n" class="silk-stitch"></i>
          </div>

          <!-- 左页 (古籍自右向左读：左页为后半段) -->
          <div
            class="book-page left"
            :style="{
              transform: isDraggingPage && flipDir === 'prev' ? `perspective(1000px) rotateY(${pageDragX * 0.25}deg)` : '',
            }"
            @pointerdown="onPagePointerDown('prev', $event)"
            @pointermove="onPagePointerMove"
            @pointerup="onPagePointerUp"
            @pointercancel="onPagePointerUp"
          >
            <div class="page-inner" :style="{ fontSize: fontSize + 'px' }">
              <template v-for="(seg, i) in folioPages.left" :key="i">
                <mark
                  v-if="seg.term"
                  class="term-hit"
                  :class="[annotations[currentAnnoKey(i + folioPages.right.length)] ? `anno-${annotations[currentAnnoKey(i + folioPages.right.length)]}` : '']"
                  role="button"
                  tabindex="0"
                  :data-term="seg.text"
                  @mouseenter="onMarkEnter"
                  @mouseleave="closeTip"
                  @click.stop="brushMode !== 'none' ? annotateSeg(currentAnnoKey(i + folioPages.right.length)) : onMarkTap($event)"
                >{{ seg.text }}</mark>
                <span
                  v-else
                  class="text-seg"
                  :class="[annotations[currentAnnoKey(i + folioPages.right.length)] ? `anno-${annotations[currentAnnoKey(i + folioPages.right.length)]}` : '']"
                  @click="annotateSeg(currentAnnoKey(i + folioPages.right.length))"
                >{{ seg.text }}</span>
              </template>
            </div>
            <div class="page-footer">
              <span>第 {{ chapter + 1 }} 卷 · 左半</span>
            </div>
            <!-- 翻书纸角 -->
            <div class="page-peel-corner left-corner" title="拖拽或点击翻回上一卷" @click.stop="go(-1)">
              <span class="corner-fold">‹ 上卷</span>
            </div>
          </div>

          <!-- 版心鱼尾中缝折痕 -->
          <div class="banxin-crease">
            <div class="yuwei-top">▲</div>
            <span class="banxin-text">{{ BOOKS.find((b) => b.id === bookId)?.name.slice(0, 4) }}</span>
            <span class="banxin-ch">{{ cur.title.slice(0, 4) }}</span>
            <span class="banxin-num">卷{{ chapter + 1 }}</span>
            <div class="yuwei-bottom">▼</div>
          </div>

          <!-- 右页 (前半段 - 古籍右起) -->
          <div
            class="book-page right"
            :style="{
              transform: isDraggingPage && flipDir === 'next' ? `perspective(1000px) rotateY(${pageDragX * 0.25}deg)` : '',
            }"
            @pointerdown="onPagePointerDown('next', $event)"
            @pointermove="onPagePointerMove"
            @pointerup="onPagePointerUp"
            @pointercancel="onPagePointerUp"
          >
            <div class="page-inner" :style="{ fontSize: fontSize + 'px' }">
              <template v-for="(seg, i) in folioPages.right" :key="i">
                <mark
                  v-if="seg.term"
                  class="term-hit"
                  :class="[annotations[currentAnnoKey(i)] ? `anno-${annotations[currentAnnoKey(i)]}` : '']"
                  role="button"
                  tabindex="0"
                  :data-term="seg.text"
                  @mouseenter="onMarkEnter"
                  @mouseleave="closeTip"
                  @click.stop="brushMode !== 'none' ? annotateSeg(currentAnnoKey(i)) : onMarkTap($event)"
                >{{ seg.text }}</mark>
                <span
                  v-else
                  class="text-seg"
                  :class="[annotations[currentAnnoKey(i)] ? `anno-${annotations[currentAnnoKey(i)]}` : '']"
                  @click="annotateSeg(currentAnnoKey(i))"
                >{{ seg.text }}</span>
              </template>
            </div>
            <div class="page-footer">
              <span>第 {{ chapter + 1 }} 卷 · 右半</span>
            </div>
            <!-- 翻书纸角 -->
            <div class="page-peel-corner right-corner" title="拖拽或点击翻向下一卷" @click.stop="go(1)">
              <span class="corner-fold">下卷 ›</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 长卷通读模式 (Scroll Mode) -->
      <article
        v-else
        class="body"
        :class="{ 'in-brush-mode': brushMode !== 'none' }"
        tabindex="0"
        :style="{ fontSize: fontSize + 'px' }"
      >
        <template v-for="(seg, i) in (highlight ? highlighted : cur.body.split(TERM_RE).map((t) => ({ text: t, term: null })))" :key="i">
          <mark
            v-if="seg.term"
            class="term-hit"
            :class="[annotations[currentAnnoKey(i)] ? `anno-${annotations[currentAnnoKey(i)]}` : '']"
            role="button"
            tabindex="0"
            :data-term="seg.text"
            aria-haspopup="dialog"
            @mouseenter="onMarkEnter"
            @mouseleave="closeTip"
            @click.stop="brushMode !== 'none' ? annotateSeg(currentAnnoKey(i)) : onMarkTap($event)"
            @keydown.enter.prevent="onMarkTap($event)"
            @keydown.esc="closeTip"
          >{{ seg.text }}</mark>
          <span
            v-else
            class="text-seg"
            :class="[annotations[currentAnnoKey(i)] ? `anno-${annotations[currentAnnoKey(i)]}` : '']"
            @click="annotateSeg(currentAnnoKey(i))"
          >{{ seg.text }}</span>
        </template>
      </article>

      <transition name="tipfade">
        <div
          v-if="tip && lookup(tip.name)"
          class="reader-tip"
          role="dialog"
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
      <p class="note">
        {{ brushMode !== 'none' ? '正处朱批状态，点击任意字句直接盖印批注。' : '朱色圈点的词都收在术语通典里——悬停或点一下，释义就弹出来。' }}
      </p>
    </template>
  </div>
</template>

<style scoped>
.reader { margin-top: var(--sp-1); }
.toolbar { display: flex; align-items: center; gap: var(--sp-2); flex-wrap: wrap; margin-bottom: var(--sp-2); }
.book-sel { max-width: 240px; }
.spacer { flex: 1; }
.mini { padding: 4px var(--sp-2); font-size: var(--fs-note); }
.mini.off { color: var(--dim); }

/* 朱批工具栏 */
.brush-toolbar {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
  padding: 6px var(--sp-3);
  margin-bottom: var(--sp-2);
  border-radius: var(--r-sm);
  background: color-mix(in srgb, var(--gold) 6%, var(--inset));
  border: var(--rule-hair) dashed color-mix(in srgb, var(--gold) 40%, var(--line));
}
.brush-lead {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--gold);
}
.brush-btn.active {
  color: var(--on-accent);
  background: var(--gold);
  border-color: var(--gold);
}
.stop-brush {
  color: var(--red);
  border-color: var(--red);
}
.clear-brush {
  color: var(--dim);
}
.brush-hint {
  font-size: var(--fs-note);
  color: var(--gold);
  margin-left: auto;
}

.ch-title {
  font-family: var(--display);
  color: var(--gold);
  font-size: var(--fs-h2);
  margin: var(--sp-1) 0 var(--sp-2);
}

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
  transition: cursor var(--dur-fast) var(--ease-out);
}
.body.in-brush-mode {
  cursor: crosshair;
}
.body:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }

/* 文本段落与朱批样式 */
.text-seg {
  position: relative;
  transition: background-color var(--dur-fast) var(--ease-out);
}
.body.in-brush-mode .text-seg:hover {
  background: color-mix(in srgb, var(--gold) 15%, transparent);
}

/* 朱笔圈字：宋刻朱砂方圆圈 */
.anno-circle {
  border: 1.5px solid var(--gold);
  border-radius: 50%;
  padding: 0 3px;
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, transparent);
}

/* 朱点：句末/词侧落点 */
.anno-dot {
  position: relative;
  color: var(--gold);
  font-weight: 700;
}
.anno-dot::after {
  content: '•';
  color: var(--gold);
  font-size: 1.4em;
  line-height: 0;
  vertical-align: super;
  margin-left: 2px;
}

/* 丹线：底下一道朱砂墨线 */
.anno-line {
  border-bottom: 2px solid var(--gold);
  color: var(--gold);
}

/* 术语 */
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

.tipfade-enter-active,
.tipfade-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.tipfade-enter-from,
.tipfade-leave-to { opacity: 0; }

.pager { display: flex; align-items: center; justify-content: center; gap: var(--sp-3); margin-top: var(--sp-2); }

/* 宋刻筒子页双页册页样式 */
.song-folio-wrapper {
  position: relative;
  margin: var(--sp-2) 0;
  perspective: 1200px;
}

.song-book {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 36px 1fr;
  background: var(--paper, #fbfbf8);
  border: 1px solid var(--line);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12);
  min-height: 420px;
  overflow: hidden;
}

.book-spine-binding {
  position: absolute;
  right: 6px;
  top: 0;
  bottom: 0;
  width: 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  pointer-events: none;
  z-index: 10;
}

.silk-stitch {
  width: 10px;
  height: 2px;
  background: color-mix(in srgb, var(--gold) 65%, #664422);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.book-page {
  position: relative;
  padding: var(--sp-4) var(--sp-5);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  background: var(--panel-2);
  border-left: 1px solid rgba(0, 0, 0, 0.05);
  border-right: 1px solid rgba(0, 0, 0, 0.05);
  cursor: grab;
  user-select: none;
  touch-action: pan-y;
  transition: transform 0.15s ease-out;
}

.book-page:active {
  cursor: grabbing;
}

.page-inner {
  line-height: var(--lh-loose);
  color: var(--fg);
  white-space: pre-wrap;
  min-height: 320px;
}

.page-footer {
  font-size: 11px;
  color: var(--dim);
  text-align: center;
  border-top: var(--rule-hair) solid var(--line);
  padding-top: var(--sp-1);
  margin-top: var(--sp-2);
}

.banxin-crease {
  background: color-mix(in srgb, var(--gold) 14%, var(--inset));
  border-left: 1px dashed var(--line);
  border-right: 1px dashed var(--line);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-2) 2px;
  font-family: var(--font-serif);
  font-size: 11px;
  color: var(--dim);
  writing-mode: vertical-rl;
  letter-spacing: 0.18em;
  user-select: none;
}

.yuwei-top,
.yuwei-bottom {
  font-size: 8px;
  color: var(--gold);
}

.page-peel-corner {
  position: absolute;
  bottom: 0;
  width: 58px;
  height: 28px;
  background: color-mix(in srgb, var(--gold) 18%, var(--inset));
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: var(--gold);
  cursor: pointer;
  transition: all 0.18s ease;
  z-index: 5;
}

.left-corner {
  left: 0;
  border-right: 1px solid var(--line);
}

.right-corner {
  right: 0;
  border-left: 1px solid var(--line);
}

.page-peel-corner:hover {
  background: var(--gold);
  color: var(--on-accent);
}

@media (max-width: 760px) {
  .song-book {
    grid-template-columns: 1fr;
  }
  .banxin-crease {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .term-hit, .tipfade-enter-active, .tipfade-leave-active, .book-page { transition: none; }
}
</style>
