<script setup lang="ts">
/**
 * 一炷香 · 案头卷轴阅读进尺 (ScrollProgress)
 * =========================================
 * 中国传统文人案头以「一炷香」计研读晨昏。
 * 长幅卷轴或典籍长文页面（如易道长卷、命例库、规则库、经典语料）右缘，
 * 竖立一道宋刻细线尺规与一炷青烟香灰。
 * - 实时映射长页阅读进尺百分比（如「已读三成」）
 * - 支持点击尺规或拖动香珠任意滑翔穿行长卷，附带木刻卡点轻响
 * - 页面过短时自动隐退；页面快速滑动时逸出轻微烟缕微粒
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

const visible = ref(false)
const progress = ref(0)
const isDragging = ref(false)
const railRef = ref<HTMLDivElement | null>(null)
const labelText = ref('卷首')

interface SmokePuff {
  id: number
  x: number
  y: number
  alpha: number
}
const smokePuffs = ref<SmokePuff[]>([])

let lastScrollY = 0
let lastTickProgress = -1
let smokeCount = 0

function calcProgress(): void {
  if (typeof window === 'undefined') return
  const docH = document.documentElement.scrollHeight
  const winH = window.innerHeight
  const maxScroll = docH - winH

  if (maxScroll < 400) {
    visible.value = false
    return
  }
  visible.value = true

  const cur = Math.max(0, Math.min(window.scrollY, maxScroll))
  const p = maxScroll > 0 ? cur / maxScroll : 0
  progress.value = Math.min(1, Math.max(0, p))

  // 更新文雅成数
  const pct = Math.round(progress.value * 100)
  if (pct <= 2) labelText.value = '卷首'
  else if (pct >= 98) labelText.value = '卷末'
  else {
    const tens = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
    const tenIdx = Math.floor(pct / 10)
    labelText.value = `已读 ${tens[tenIdx] ?? '三'}成`
  }

  // 步进轻声：每跃过 10% 进尺触碰微声
  const currentInterval = Math.floor(progress.value * 10)
  if (currentInterval !== lastTickProgress && lastTickProgress !== -1) {
    sfx.tick()
  }
  lastTickProgress = currentInterval

  // 卷轴快速飞滚时生成轻盈香烟
  const dy = Math.abs(window.scrollY - lastScrollY)
  lastScrollY = window.scrollY
  if (dy > 30 && smokePuffs.value.length < 8) {
    addSmoke()
  }
}

function addSmoke(): void {
  const id = ++smokeCount
  smokePuffs.value.push({
    id,
    x: (Math.random() - 0.5) * 6,
    y: (Math.random() - 0.5) * 4,
    alpha: 0.65,
  })
  window.setTimeout(() => {
    smokePuffs.value = smokePuffs.value.filter((p) => p.id !== id)
  }, 650)
}

function scrollToRatio(ratio: number): void {
  const docH = document.documentElement.scrollHeight
  const winH = window.innerHeight
  const maxScroll = docH - winH
  const target = Math.max(0, Math.min(ratio * maxScroll, maxScroll))
  window.scrollTo({ top: target, behavior: 'smooth' })
  sfx.flip(0.02)
}

function onRailClick(e: MouseEvent): void {
  if (!railRef.value) return
  const rect = railRef.value.getBoundingClientRect()
  const y = e.clientY - rect.top
  const ratio = Math.max(0, Math.min(1, y / rect.height))
  scrollToRatio(ratio)
}

// 拖曳香珠控制
function onPointerDown(e: PointerEvent): void {
  isDragging.value = true
  ;(e.target as HTMLElement)?.setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!isDragging.value || !railRef.value) return
  const rect = railRef.value.getBoundingClientRect()
  const y = e.clientY - rect.top
  const ratio = Math.max(0, Math.min(1, y / rect.height))
  scrollToRatio(ratio)
}

function onPointerUp(e: PointerEvent): void {
  if (isDragging.value) {
    isDragging.value = false
    try {
      ;(e.target as HTMLElement)?.releasePointerCapture(e.pointerId)
    } catch {
      // noop
    }
  }
}

onMounted(() => {
  calcProgress()
  window.addEventListener('scroll', calcProgress, { passive: true })
  window.addEventListener('resize', calcProgress)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', calcProgress)
  window.removeEventListener('resize', calcProgress)
})
</script>

<template>
  <aside
    v-if="visible"
    class="scroll-progress-aside"
    :class="{ dragging: isDragging }"
    aria-label="案头一炷香阅读进尺"
  >
    <!-- 香炉底座与刻度轨 -->
    <div
      ref="railRef"
      class="incense-rail"
      title="点击或拖拽跳转卷轴进度"
      @click="onRailClick"
    >
      <!-- 刻度槽线 -->
      <div class="rail-line"></div>

      <!-- 十等分折页刻度点 -->
      <div class="ticks">
        <span v-for="i in 9" :key="i" class="tick" :style="{ top: `${i * 10}%` }"></span>
      </div>

      <!-- 燃香进度珠与青烟 -->
      <div
        class="incense-bead"
        :style="{ top: `${progress * 100}%` }"
        @pointerdown.stop="onPointerDown"
        @pointermove.stop="onPointerMove"
        @pointerup.stop="onPointerUp"
      >
        <span class="bead-core"></span>
        <span class="bead-glow"></span>

        <!-- 香烟微升 -->
        <span
          v-for="s in smokePuffs"
          :key="s.id"
          class="smoke-wisp"
          :style="{ transform: `translate(${s.x}px, ${s.y - 14}px)` }"
        ></span>

        <!-- 悬浮进尺气泡 -->
        <div class="bead-tip">
          <span class="tip-char">{{ labelText }}</span>
          <span class="tip-pct">{{ Math.round(progress * 100) }}%</span>
        </div>
      </div>
    </div>

    <!-- 底部铜炉座 -->
    <div class="burner-base" title="案头定盘">
      <span class="base-glyph">香</span>
    </div>
  </aside>
</template>

<style scoped>
.scroll-progress-aside {
  position: fixed;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 85;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-1);
  user-select: none;
  touch-action: none;
}

.incense-rail {
  position: relative;
  width: 22px;
  height: 200px;
  cursor: pointer;
  display: flex;
  justify-content: center;
}

.rail-line {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--rule-mid);
  opacity: 0.45;
  transition: opacity 0.2s ease;
}
.incense-rail:hover .rail-line {
  opacity: 0.85;
  background: var(--gold);
}

.ticks {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.tick {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 7px;
  height: 1px;
  background: var(--fg);
  opacity: 0.3;
}
.tick:nth-child(5) {
  width: 11px;
  opacity: 0.6;
}

/* 香珠节点（燃香落灰点） */
.incense-bead {
  position: absolute;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 14px;
  height: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  z-index: 2;
}
.incense-bead:active {
  cursor: grabbing;
}

.bead-core {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--vermilion, #b83b26);
  border: 1px solid var(--bg);
  box-shadow: 0 0 4px rgba(184, 59, 38, 0.4);
}

.bead-glow {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1px solid var(--vermilion, #b83b26);
  opacity: 0.35;
  animation: bead-pulse 2.2s infinite ease-in-out;
}

@keyframes bead-pulse {
  0%, 100% { transform: scale(1); opacity: 0.25; }
  50% { transform: scale(1.35); opacity: 0.55; }
}

/* 袅袅青烟 */
.smoke-wisp {
  position: absolute;
  top: 0;
  left: 50%;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--fg);
  opacity: 0.25;
  pointer-events: none;
  animation: smoke-rise 0.65s ease-out forwards;
}

@keyframes smoke-rise {
  0% { opacity: 0.45; transform: translate(0, 0) scale(1); }
  100% { opacity: 0; transform: translate(var(--dx, 3px), -18px) scale(2.2); }
}

/* 进尺浮签提示 */
.bead-tip {
  position: absolute;
  right: 22px;
  white-space: nowrap;
  background: var(--bg);
  border: 1px solid var(--fg);
  padding: 1px 6px;
  display: flex;
  align-items: center;
  gap: 4px;
  font-family: var(--font-serif, serif);
  font-size: 0.68rem;
  color: var(--fg);
  opacity: 0;
  transform: translateX(4px);
  transition: opacity 0.18s ease, transform 0.18s ease;
  pointer-events: none;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}
.incense-rail:hover .bead-tip,
.scroll-progress-aside.dragging .bead-tip {
  opacity: 1;
  transform: translateX(0);
}
.tip-char {
  color: var(--vermilion, #b83b26);
  font-weight: bold;
}
.tip-pct {
  font-size: 0.62rem;
  color: var(--muted);
}

/* 炉座款识 */
.burner-base {
  width: 18px;
  height: 18px;
  border: 1px solid var(--rule-mid);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
}
.base-glyph {
  font-family: var(--font-serif, serif);
  font-size: 0.62rem;
  color: var(--gold);
  line-height: 1;
}

@media (max-width: 768px) {
  .scroll-progress-aside {
    display: none;
  }
}
</style>
