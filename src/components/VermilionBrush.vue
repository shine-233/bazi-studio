<script setup lang="ts">
/**
 * 案头提笔 · 随手朱批 (VermilionBrush)
 * =====================================
 * 古籍善本之妙，半在先贤墨宝朱批。
 * 读者在研读八字干支、六爻卦画、命例断语时，可随时在案头「提笔」：
 * - 毫端蘸朱砂、松烟或泥金，在纸面上圈点（⭕）、生克引线、随手批注
 * - 贝塞尔平滑轨迹与运笔速度压感算法（运笔迅疾则见飞白纤细，顿挫迟缓则见饱满润墨）
 * - 伴随羊毫掠过生宣的物性沙沙声 (sfx.brush)
 * - 笔架工具栏：撤回、清砚、调和朱墨、收笔归鞘；支持快捷键（B 提笔/收笔、Ctrl+Z 撤回、Esc 归鞘）
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { sfx } from '../lib/sfx'

const active = ref(false)
const brushColor = ref<'vermilion' | 'ink' | 'gold'>('vermilion')
const strokeWidth = ref<'thin' | 'mid' | 'bold'>('mid')

const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null

interface Point {
  x: number
  y: number
  t: number
  w: number
}

interface Stroke {
  type: 'stroke'
  points: Point[]
  color: string
  width: number
}

interface Stamp {
  type: 'stamp'
  x: number
  y: number
  text: string
  style: 'zhu' | 'bai'
  border: 'thin' | 'thick' | 'double'
  rot: number
}

type DrawItem = Stroke | Stamp

const toolMode = ref<'brush' | 'seal'>('brush')
const items = ref<DrawItem[]>([])
let currentStroke: Point[] = []
let isDrawing = false
let lastSoundTime = 0

const COLOR_MAP = {
  vermilion: 'rgba(184, 59, 38, 0.88)',
  ink: 'rgba(38, 34, 30, 0.88)',
  gold: 'rgba(179, 136, 77, 0.88)',
}

const WIDTH_MAP = {
  thin: 2.2,
  mid: 4.5,
  bold: 8.5,
}

function resize(): void {
  if (!canvasRef.value) return
  const c = canvasRef.value
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = window.innerWidth
  const h = window.innerHeight
  c.width = w * dpr
  c.height = h * dpr
  c.style.width = `${w}px`
  c.style.height = `${h}px`
  ctx = c.getContext('2d')
  if (ctx) {
    ctx.scale(dpr, dpr)
    redrawAll()
  }
}

function redrawAll(): void {
  if (!ctx || !canvasRef.value) return
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)

  for (const it of items.value) {
    if (it.type === 'stroke') {
      if (it.points.length < 2) continue
      drawCurve(ctx, it.points, it.color)
    } else if (it.type === 'stamp') {
      drawStamp(ctx, it)
    }
  }
}

function drawStamp(c: CanvasRenderingContext2D, s: Stamp): void {
  c.save()
  c.translate(s.x, s.y)
  c.rotate((s.rot * Math.PI) / 180)
  const size = 52
  const half = size / 2

  c.fillStyle = '#b8362b'
  c.fillRect(-half, -half, size, size)

  c.strokeStyle = s.style === 'zhu' ? 'rgba(255,255,255,0.85)' : '#edd8bf'
  c.lineWidth = s.border === 'thick' ? 3.5 : s.border === 'double' ? 2.5 : 1.5
  c.strokeRect(-half + 3, -half + 3, size - 6, size - 6)
  if (s.border === 'double') {
    c.strokeRect(-half + 6, -half + 6, size - 12, size - 12)
  }

  const chars = s.text.slice(0, 4).split('')
  const order =
    chars.length === 2
      ? [chars[1]!, chars[0]!]
      : chars.length === 3
        ? [chars[2]!, chars[1]!, chars[0]!, '印']
        : [chars[2]!, chars[0]!, chars[3]!, chars[1]!]

  c.font = 'bold 13px "Noto Serif SC", serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'

  const pos = [
    { x: half * 0.44, y: -half * 0.44 },
    { x: half * 0.44, y: half * 0.44 },
    { x: -half * 0.44, y: -half * 0.44 },
    { x: -half * 0.44, y: half * 0.44 },
  ]

  for (let i = 0; i < 4; i++) {
    const ch = order[i]
    if (!ch) continue
    const p = pos[i]!
    if (s.style === 'bai') {
      c.fillStyle = '#fbfbf8'
      c.fillRect(p.x - 9, p.y - 9, 18, 18)
      c.fillStyle = '#b8362b'
    } else {
      c.fillStyle = '#ffffff'
    }
    c.fillText(ch, p.x, p.y)
  }
  c.restore()
}

function drawCurve(c: CanvasRenderingContext2D, points: Point[], color: string): void {
  c.beginPath()
  c.strokeStyle = color
  c.fillStyle = color
  c.lineCap = 'round'
  c.lineJoin = 'round'

  // 单点画圆墨滴
  if (points.length === 1) {
    const p = points[0]!
    c.arc(p.x, p.y, p.w * 0.6, 0, Math.PI * 2)
    c.fill()
    return
  }

  // 贝塞尔压感平滑连线
  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1]!
    const p1 = points[i]!
    c.beginPath()
    c.lineWidth = (p0.w + p1.w) * 0.5
    c.moveTo(p0.x, p0.y)
    c.lineTo(p1.x, p1.y)
    c.stroke()
  }
}

function onPointerDown(e: PointerEvent): void {
  if (!active.value) return

  if (toolMode.value === 'seal') {
    let text = '天机藏本'
    let style: 'zhu' | 'bai' = 'zhu'
    let border: 'thin' | 'thick' | 'double' = 'thin'
    try {
      const raw = localStorage.getItem('tianji_custom_seal')
      if (raw) {
        const s = JSON.parse(raw) as { text?: string; style?: 'zhu' | 'bai'; border?: 'thin' | 'thick' | 'double' }
        if (s.text) text = s.text
        if (s.style) style = s.style
        if (s.border) border = s.border
      }
    } catch {
      /* noop */
    }

    const rot = Math.round((Math.random() - 0.5) * 4)
    const stamp: Stamp = {
      type: 'stamp',
      x: e.clientX,
      y: e.clientY,
      text,
      style,
      border,
      rot,
    }
    items.value.push(stamp)
    if (ctx) drawStamp(ctx, stamp)
    sfx.sealStamp(0.04)
    return
  }

  isDrawing = true
  const now = performance.now()
  const baseW = WIDTH_MAP[strokeWidth.value]
  currentStroke = [{ x: e.clientX, y: e.clientY, t: now, w: baseW }]
  sfx.brush(0.02)
  lastSoundTime = now
}

function onPointerMove(e: PointerEvent): void {
  if (!isDrawing || !ctx || toolMode.value === 'seal') return
  const now = performance.now()
  const last = currentStroke[currentStroke.length - 1]
  if (!last) return

  const dx = e.clientX - last.x
  const dy = e.clientY - last.y
  const dist = Math.sqrt(dx * dx + dy * dy)
  if (dist < 2.5) return // 微小抖动忽略

  const dt = Math.max(1, now - last.t)
  const speed = dist / dt // 像素/毫秒
  const baseW = WIDTH_MAP[strokeWidth.value]
  // 速度越快笔锋越细，迟缓顿挫则墨重
  const dynamicW = Math.max(baseW * 0.45, Math.min(baseW * 1.5, baseW * (1.1 - speed * 0.28)))

  const p: Point = { x: e.clientX, y: e.clientY, t: now, w: dynamicW }
  currentStroke.push(p)

  // 增量绘制最后这一笔段
  ctx.beginPath()
  ctx.strokeStyle = COLOR_MAP[brushColor.value]
  ctx.lineWidth = (last.w + dynamicW) * 0.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.moveTo(last.x, last.y)
  ctx.lineTo(p.x, p.y)
  ctx.stroke()

  // 运笔纸声
  if (now - lastSoundTime > 90) {
    sfx.brush(0.018)
    lastSoundTime = now
  }
}

function onPointerUp(): void {
  if (!isDrawing) return
  isDrawing = false
  if (currentStroke.length > 0) {
    items.value.push({
      type: 'stroke',
      points: [...currentStroke],
      color: COLOR_MAP[brushColor.value],
      width: WIDTH_MAP[strokeWidth.value],
    })
    currentStroke = []
  }
}

function undo(): void {
  if (items.value.length === 0) return
  items.value.pop()
  redrawAll()
  sfx.flip(0.02)
}

function clearAll(): void {
  if (items.value.length === 0) return
  items.value = []
  redrawAll()
  sfx.pop()
}

function toggleBrush(): void {
  active.value = !active.value
  if (active.value) {
    sfx.brush(0.035)
    void nextTick(() => {
      resize()
    })
  } else {
    sfx.toggle()
  }
}

function onKeyDown(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null
  if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return

  if ((e.key === 'b' || e.key === 'B') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    toggleBrush()
  } else if (e.key === 'Escape' && active.value) {
    active.value = false
    sfx.toggle()
  } else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && active.value) {
    e.preventDefault()
    undo()
  }
}

watch(active, (val) => {
  if (val) {
    void nextTick(() => {
      resize()
    })
  }
})

onMounted(() => {
  window.addEventListener('resize', resize)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('toggle-vermilion-brush', toggleBrush)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('toggle-vermilion-brush', toggleBrush)
})
</script>

<template>
  <!-- 案头提笔常驻触发与批注画布 -->
  <div class="vermilion-brush-container" :class="{ 'is-active': active }">
    <!-- 全屏高精度朱批画布 -->
    <canvas
      v-show="active"
      ref="canvasRef"
      class="brush-canvas"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    ></canvas>

    <!-- 案头木质笔架悬浮控制台 -->
    <aside v-if="active" class="brush-palette" aria-label="朱批笔架">
      <div class="palette-inner">
        <div class="palette-brand">
          <span class="brand-seal">{{ toolMode === 'brush' ? '朱批' : '钤印' }}</span>
          <span class="brand-sub">{{ toolMode === 'brush' ? '案头挥毫' : '私印点章' }}</span>
        </div>

        <!-- 模式切换：挥毫 vs 钤印 -->
        <div class="palette-modes" role="radiogroup" aria-label="工具选择">
          <button
            class="mode-btn"
            :class="{ on: toolMode === 'brush' }"
            title="挥毫提笔"
            @click="toolMode = 'brush'; sfx.blip()"
          >笔</button>
          <button
            class="mode-btn"
            :class="{ on: toolMode === 'seal' }"
            title="案头盖印（点击纸面即可加盖专属印章）"
            @click="toolMode = 'seal'; sfx.toggle()"
          >印</button>
        </div>

        <!-- 调和朱墨 (挥毫模式下有效) -->
        <div v-show="toolMode === 'brush'" class="palette-colors" role="radiogroup" aria-label="墨色挑选">
          <button
            class="color-btn vermilion"
            :class="{ on: brushColor === 'vermilion' }"
            title="朱砂（圈点要义）"
            @click="brushColor = 'vermilion'; sfx.blip()"
          >朱</button>
          <button
            class="color-btn ink"
            :class="{ on: brushColor === 'ink' }"
            title="松烟（批注笔记）"
            @click="brushColor = 'ink'; sfx.blip()"
          >墨</button>
          <button
            class="color-btn gold"
            :class="{ on: brushColor === 'gold' }"
            title="泥金（点睛评述）"
            @click="brushColor = 'gold'; sfx.blip()"
          >金</button>
        </div>

        <!-- 毫锋粗细 (挥毫模式下有效) -->
        <div v-show="toolMode === 'brush'" class="palette-widths" role="radiogroup" aria-label="笔锋粗细">
          <button
            class="width-btn"
            :class="{ on: strokeWidth === 'thin' }"
            title="小楷细锋"
            @click="strokeWidth = 'thin'; sfx.tick()"
          >细</button>
          <button
            class="width-btn"
            :class="{ on: strokeWidth === 'mid' }"
            title="中楷润毫"
            @click="strokeWidth = 'mid'; sfx.tick()"
          >中</button>
          <button
            class="width-btn"
            :class="{ on: strokeWidth === 'bold' }"
            title="大字饱墨"
            @click="strokeWidth = 'bold'; sfx.tick()"
          >粗</button>
        </div>

        <!-- 动作操作 -->
        <div class="palette-actions">
          <button
            class="action-btn"
            :disabled="items.length === 0"
            title="撤回上一笔 (Ctrl+Z)"
            @click="undo"
          >
            撤回
          </button>
          <button
            class="action-btn"
            :disabled="items.length === 0"
            title="清砚涤笔"
            @click="clearAll"
          >
            清砚
          </button>
          <button
            class="action-btn exit-btn"
            title="收笔归鞘 (Esc)"
            @click="active = false; sfx.toggle()"
          >
            收案
          </button>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.vermilion-brush-container {
  position: relative;
  z-index: 1200;
}

/* 激活时全屏捕获涂鸦，光标化为紫毫笔尖 */
.brush-canvas {
  position: fixed;
  inset: 0;
  z-index: 1200;
  touch-action: none;
  cursor: crosshair;
  background: transparent;
}

/* 笔架浮窗：纯宋刻双木线结构 */
.brush-palette {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1250;
  background: var(--bg);
  border: 1px solid var(--fg);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.12);
  padding: var(--sp-2) var(--sp-4);
  user-select: none;
  animation: palette-slide 0.22s cubic-bezier(0.18, 0.9, 0.32, 1.1);
}

@keyframes palette-slide {
  from {
    opacity: 0;
    transform: translate(-50%, 14px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

.palette-inner {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
}

.palette-brand {
  display: flex;
  align-items: center;
  gap: 6px;
  border-right: 1px solid var(--rule-mid);
  padding-right: var(--sp-3);
}

.brand-seal {
  background: var(--vermilion, #b83b26);
  color: #fff;
  font-family: var(--font-serif, serif);
  font-size: 0.75rem;
  font-weight: 700;
  padding: 1px 4px;
  line-height: 1.2;
}

.brand-sub {
  font-size: 0.72rem;
  color: var(--muted);
  font-family: var(--font-serif, serif);
}

/* 颜色选择 */
.palette-colors,
.palette-widths,
.palette-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.color-btn {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1px solid var(--rule-mid);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif, serif);
  font-size: 0.72rem;
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease;
  background: var(--bg);
}

.color-btn.vermilion {
  color: var(--vermilion, #b83b26);
  border-color: rgba(184, 59, 38, 0.4);
}
.color-btn.vermilion.on {
  background: var(--vermilion, #b83b26);
  color: #fff;
  border-color: var(--vermilion, #b83b26);
  transform: scale(1.12);
}

.color-btn.ink {
  color: var(--fg);
  border-color: var(--rule-mid);
}
.color-btn.ink.on {
  background: var(--fg);
  color: var(--bg);
  border-color: var(--fg);
  transform: scale(1.12);
}

.color-btn.gold {
  color: var(--gold, #b3884d);
  border-color: rgba(179, 136, 77, 0.4);
}
.color-btn.gold.on {
  background: var(--gold, #b3884d);
  color: #fff;
  border-color: var(--gold, #b3884d);
  transform: scale(1.12);
}

/* 笔锋粗细 */
.width-btn {
  padding: 2px 7px;
  font-family: var(--font-serif, serif);
  font-size: 0.72rem;
  background: transparent;
  border: 1px solid var(--rule-mid);
  color: var(--fg);
  cursor: pointer;
  transition: all 0.15s ease;
}
.width-btn.on {
  background: var(--fg);
  color: var(--bg);
  border-color: var(--fg);
}

/* 动作按钮 */
.action-btn {
  padding: 2px 8px;
  font-family: var(--font-serif, serif);
  font-size: 0.72rem;
  background: transparent;
  border: 1px solid var(--rule-mid);
  color: var(--fg);
  cursor: pointer;
  transition: background 0.15s ease;
}
.action-btn:hover:not(:disabled) {
  background: var(--rule-hair);
}
.action-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.exit-btn {
  border-color: var(--vermilion, #b83b26);
  color: var(--vermilion, #b83b26);
}
.exit-btn:hover {
  background: rgba(184, 59, 38, 0.08);
}

/* 模式切换 (挥毫 / 钤印) */
.palette-modes {
  display: flex;
  gap: 4px;
  border-right: 1px solid var(--rule-mid);
  padding-right: var(--sp-2);
}
.mode-btn {
  padding: 2px 7px;
  font-family: var(--font-serif, serif);
  font-size: 0.72rem;
  background: transparent;
  border: 1px solid var(--rule-mid);
  color: var(--fg);
  cursor: pointer;
  transition: all 0.15s ease;
}
.mode-btn.on {
  background: var(--vermilion, #b83b26);
  color: #fff;
  border-color: var(--vermilion, #b83b26);
}

@media (max-width: 640px) {
  .palette-brand {
    display: none;
  }
  .brush-palette {
    bottom: 12px;
    padding: var(--sp-1) var(--sp-2);
  }
}
</style>
