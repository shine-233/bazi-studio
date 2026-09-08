<script setup lang="ts">
/**
 * 宣纸朱砂木刻拓印工坊 (Interactive Woodblock Rubbing Desk)
 * =========================================================
 * 遵循 v3「朱墨刻本」物性微物理：
 * - 梨木雕版：阴刻凹陷古字与回字锦纹边框
 * - 生宣蒙纸：白净柔韧的宣纸覆于木版之上
 * - 丝绢拓包：手执拓包在纸面上扑打摩擦，动态抹匀朱砂印泥
 * - 真实声学：运拓时发出羊毫/丝绢擦过宣纸的沙沙微响（sfx.brush）
 * - 揭裱仪式：拓成后点击「揭裱」，伴随揭纸折皱微动效（sfx.flip）与落款钤印（sfx.sealStamp）
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

export interface SignData {
  no: number
  tier: string
  title?: string
  poem: string[]
  mean?: string
  source?: string
}

const props = defineProps<{
  sign: SignData
}>()

const emit = defineEmits<{
  close: []
  peeled: []
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const rubbingProgress = ref(0)
const isPeeled = ref(false)
const isRubbing = ref(false)
const dauberPos = ref({ x: -100, y: -100, down: false })

let ctx: CanvasRenderingContext2D | null = null
let lastSoundTime = 0
let totalRubbedPixels = 0

function initCanvas(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const w = canvas.parentElement?.clientWidth || 360
  const h = canvas.parentElement?.clientHeight || 460
  canvas.width = w
  canvas.height = h
  ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return

  // 初始蒙版：半透明未着朱砂的宣纸灰白底
  ctx.fillStyle = 'rgba(247, 245, 238, 0.94)'
  ctx.fillRect(0, 0, w, h)
}

function rub(x: number, y: number): void {
  if (!ctx || isPeeled.value) return
  ctx.save()
  // 擦除蒙版露出下方的朱墨雕版
  ctx.globalCompositeOperation = 'destination-out'
  const radius = 28
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius)
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.75)')
  grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.45)')
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 摩擦声学反馈 (节流约 120ms 一次)
  const now = performance.now()
  if (now - lastSoundTime > 110) {
    sfx.brush(0.035)
    lastSoundTime = now
  }

  totalRubbedPixels += 1
  if (rubbingProgress.value < 100 && totalRubbedPixels % 4 === 0) {
    rubbingProgress.value = Math.min(100, Math.round((totalRubbedPixels / 140) * 100))
    if (rubbingProgress.value === 100) {
      sfx.ding()
      toast('签文已完全拓出！可点击下方「揭裱拓片」入册收藏')
    }
  }
}

function onPointerDown(e: PointerEvent): void {
  if (isPeeled.value) return
  isRubbing.value = true
  const rect = canvasRef.value?.getBoundingClientRect()
  if (!rect) return
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  dauberPos.value = { x, y, down: true }
  rub(x, y)
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  const rect = canvasRef.value?.getBoundingClientRect()
  if (!rect) return
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  dauberPos.value = { x, y, down: isRubbing.value }
  if (isRubbing.value) {
    rub(x, y)
  }
}

function onPointerUp(): void {
  isRubbing.value = false
  dauberPos.value.down = false
}

/** 自动拓满全版（省心一键拓印） */
function autoRub(): void {
  if (!ctx || isPeeled.value) return
  sfx.brush(0.05)
  setTimeout(() => sfx.brush(0.05), 120)
  setTimeout(() => sfx.brush(0.05), 240)
  const canvas = canvasRef.value
  if (!canvas) return

  let step = 0
  const timer = setInterval(() => {
    step++
    ctx!.clearRect(0, 0, canvas.width, (canvas.height / 10) * step)
    rubbingProgress.value = Math.min(100, step * 10)
    if (step >= 10) {
      clearInterval(timer)
      sfx.ding()
      toast('神工拓毕！签诗完好显影')
    }
  }, 45)
}

/** 揭裱仪式 */
function peelRubbing(): void {
  if (isPeeled.value) return
  isPeeled.value = true
  sfx.flip(0.07)
  setTimeout(() => {
    sfx.sealStamp(0.08)
    toast('拓片已揭裱，加盖「天机阁藏」朱砂鉴藏印', 3600)
    emit('peeled')
  }, 650)
}

onMounted(() => {
  initCanvas()
  window.addEventListener('resize', initCanvas)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', initCanvas)
})
</script>

<template>
  <div class="rubbing-modal" role="dialog" aria-label="宣纸朱砂木刻拓印台">
    <div class="rubbing-backdrop" @click="emit('close')"></div>

    <div class="rubbing-dialog">
      <!-- 弹窗顶栏 -->
      <div class="dialog-header">
        <div class="header-tag">
          <span class="wood-seal">拓坊</span>
          <b class="header-title">朱砂木刻拓印 · 第 {{ sign.no }} 签</b>
        </div>
        <button class="ghost close-btn" aria-label="关闭" @click="emit('close')">✕</button>
      </div>

      <!-- 案头主拓台 -->
      <div class="rubbing-stage">
        <!-- 下层：梨木雕版（已刻入朱砂字句） -->
        <div class="woodblock-panel" :class="{ peeled: isPeeled }">
          <div class="wood-frame-border" aria-hidden="true">
            <div class="corner-knot tl"></div>
            <div class="corner-knot tr"></div>
            <div class="corner-knot bl"></div>
            <div class="corner-knot br"></div>
          </div>

          <div class="wood-content">
            <div class="sign-top-meta">
              <span class="wood-tier">{{ sign.tier }}</span>
              <span class="wood-num">第{{ sign.no }}签</span>
              <span class="wood-title">{{ sign.title || '灵签吉断' }}</span>
            </div>

            <!-- 四句签诗 -->
            <div class="wood-poem">
              <p v-for="(line, idx) in sign.poem" :key="idx" class="poem-line">
                {{ line }}
              </p>
            </div>

            <div class="wood-footer-seal">
              <span class="sub-mean" v-if="sign.mean">{{ sign.mean }}</span>
              <div class="vermilion-chop" aria-hidden="true">
                <span>天机</span>
                <span>印宝</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 覆在木板上的宣纸与蒙版画布 -->
        <canvas
          ref="canvasRef"
          class="rubbing-canvas"
          :class="{ hidden: isPeeled }"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
        ></canvas>

        <!-- 丝绢拓包（光标跟随） -->
        <div
          v-if="!isPeeled && dauberPos.x > 0"
          class="silk-dauber"
          :class="{ pressed: dauberPos.down }"
          :style="{
            left: `${dauberPos.x}px`,
            top: `${dauberPos.y}px`,
          }"
          aria-hidden="true"
        >
          <div class="dauber-handle"></div>
          <div class="dauber-bag"></div>
        </div>

        <div v-if="!isPeeled" class="stage-guide">
          <span>{{ rubbingProgress < 100 ? '拿拓包在纸面上摩擦涂拓 · 显现朱砂签文' : '拓印已就绪 · 点击右下角揭裱' }}</span>
        </div>
      </div>

      <!-- 底部控制栏 -->
      <div class="dialog-footer">
        <div class="progress-info">
          <span class="prog-label">墨度：</span>
          <div class="prog-bar-track">
            <div class="prog-bar-fill" :style="{ width: `${rubbingProgress}%` }"></div>
          </div>
          <span class="prog-num num">{{ rubbingProgress }}%</span>
        </div>

        <div class="footer-actions">
          <button v-if="!isPeeled && rubbingProgress < 100" class="ghost" @click="autoRub">
            神工拓印
          </button>
          <button
            v-if="!isPeeled"
            class="primary peel-btn"
            :disabled="rubbingProgress < 40"
            @click="peelRubbing"
          >
            揭裱拓片
          </button>
          <button v-else class="primary done-btn" @click="emit('close')">
            收起藏签
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rubbing-modal {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: var(--sp-3);
}

.rubbing-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(18, 16, 14, 0.72);
  backdrop-filter: blur(4px);
}

.rubbing-dialog {
  position: relative;
  z-index: 1;
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
  width: 100%;
  max-width: 440px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--sp-3) var(--sp-4);
  border-bottom: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
}

.header-tag {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.wood-seal {
  font-family: var(--display);
  font-size: var(--fs-note);
  background: var(--gold);
  color: var(--on-accent);
  padding: 1px 6px;
  border-radius: var(--r-sm);
  font-weight: 700;
}

.header-title {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}

.close-btn {
  font-size: 1.1rem;
  padding: 2px 8px;
  color: var(--dim);
}

/* ---- 案头木版主操作区 ---- */
.rubbing-stage {
  position: relative;
  height: 480px;
  background: #1e1814;
  overflow: hidden;
  user-select: none;
  touch-action: none;
}

.woodblock-panel {
  position: absolute;
  inset: 14px;
  background: radial-gradient(circle, #3d2b1f 0%, #291b12 80%, #1c120c 100%);
  border: 4px solid #5a3e29;
  box-shadow: inset 0 0 16px rgba(0, 0, 0, 0.8), 0 4px 14px rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: var(--sp-4);
  transition: transform 0.65s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.65s ease;
}

.woodblock-panel.peeled {
  transform: translateY(-8px) scale(0.98);
  box-shadow: 0 16px 28px rgba(0, 0, 0, 0.4), inset 0 0 8px rgba(0, 0, 0, 0.3);
  background: var(--panel);
  border-color: var(--gold);
}

.wood-frame-border {
  position: absolute;
  inset: 6px;
  border: 1px solid rgba(212, 175, 55, 0.35);
  pointer-events: none;
}

.wood-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  justify-content: space-between;
  text-align: center;
}

.sign-top-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed rgba(212, 175, 55, 0.3);
  padding-bottom: 8px;
}

.wood-tier {
  font-family: var(--display);
  font-size: 1rem;
  color: #e65a4c;
  font-weight: 700;
  border: 1px solid #e65a4c;
  padding: 1px 6px;
}

.wood-num {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: #dfb746;
}

.wood-title {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: #a89476;
}

.wood-poem {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  margin: var(--sp-4) 0;
}

.poem-line {
  font-family: var(--display);
  font-size: 1.34rem;
  line-height: 1.4;
  letter-spacing: 0.16em;
  color: #d84535;
  text-shadow: 0 0 1px rgba(255, 255, 255, 0.2);
  margin: 0;
}

.wood-footer-seal {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  border-top: 1px dashed rgba(212, 175, 55, 0.3);
  padding-top: 8px;
}

.sub-mean {
  font-size: var(--fs-note);
  color: #8c785e;
  max-width: 70%;
  text-align: left;
}

.vermilion-chop {
  width: 36px;
  height: 36px;
  border: 2px solid #d84535;
  display: grid;
  grid-template-columns: 1fr 1fr;
  font-family: var(--display);
  font-size: 10px;
  font-weight: 700;
  color: #d84535;
  line-height: 16px;
}

/* 蒙版画布覆盖 */
.rubbing-canvas {
  position: absolute;
  inset: 14px;
  cursor: grab;
  touch-action: none;
}
.rubbing-canvas:active {
  cursor: grabbing;
}
.rubbing-canvas.hidden {
  display: none;
}

/* 丝绢拓包 */
.silk-dauber {
  position: absolute;
  pointer-events: none;
  transform: translate(-50%, -50%);
  transition: transform 0.05s ease-out;
}
.silk-dauber.pressed {
  transform: translate(-50%, -50%) scale(0.92);
}

.dauber-handle {
  width: 14px;
  height: 24px;
  background: linear-gradient(90deg, #5c3a28 0%, #8a573c 50%, #3e2417 100%);
  margin: 0 auto;
  border-radius: 4px 4px 0 0;
}

.dauber-bag {
  width: 52px;
  height: 38px;
  background: radial-gradient(circle, #b8362b 0%, #852219 75%, #4a120c 100%);
  border-radius: 50% 50% 45% 45% / 60% 60% 40% 40%;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
}

.stage-guide {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--fs-note);
  color: rgba(255, 255, 255, 0.6);
  pointer-events: none;
  white-space: nowrap;
}

/* 底部进度与操作 */
.dialog-footer {
  padding: var(--sp-3) var(--sp-4);
  border-top: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.progress-info {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.prog-label {
  font-size: var(--fs-note);
  color: var(--dim);
}

.prog-bar-track {
  width: 80px;
  height: 6px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: 3px;
  overflow: hidden;
}

.prog-bar-fill {
  height: 100%;
  background: var(--gold);
  transition: width 0.15s linear;
}

.prog-num {
  font-size: var(--fs-note);
  color: var(--fg);
  min-width: 2.5em;
}

.footer-actions {
  display: flex;
  gap: var(--sp-2);
}

.peel-btn {
  padding: 4px 14px;
}

.done-btn {
  padding: 4px 16px;
}
</style>
