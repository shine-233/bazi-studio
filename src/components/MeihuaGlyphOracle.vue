<template>
  <div class="glyph-oracle" aria-label="邵康节先生测字触机起卦仪">
    <!-- 顶栏介绍与典籍指引 -->
    <div class="glyph-header">
      <div class="gh-titles">
        <span class="gh-badge">正统易占 · 象数拆解</span>
        <h3 class="gh-name">邵康节测字起卦仪</h3>
      </div>
      <p class="gh-sub">
        《梅花易数·字占篇》：凡测字，左右上下可拆者，分阴阳取卦；不可拆者，平分笔画，阳奇少而阴偶多。
        心动字落，濡墨成卦。
      </p>
    </div>

    <!-- 典故快捷启发标签 -->
    <div class="classic-presets">
      <span class="cp-lead">古案触机：</span>
      <button
        v-for="item in CLASSIC_GLYPH_CASES"
        :key="item.name"
        type="button"
        class="cp-pill"
        :class="{ active: inputText === item.char }"
        @click="loadCase(item)"
      >
        <span class="cp-char">{{ item.char }}</span>
        <span class="cp-label">{{ item.name }}</span>
      </button>
    </div>

    <!-- 书写台与字形拆解器 -->
    <div class="writing-desk-grid">
      <!-- 左侧：米字格宣纸落墨书写区 -->
      <div class="paper-pad">
        <div class="mizige-box" :class="{ writing: isWriting }">
          <!-- 米字格辅助虚线 -->
          <svg class="mizige-grid-lines" viewBox="0 0 160 160">
            <line x1="0" y1="0" x2="160" y2="160" stroke="rgba(139,38,21,0.18)" stroke-dasharray="3,3" />
            <line x1="160" y1="0" x2="0" y2="160" stroke="rgba(139,38,21,0.18)" stroke-dasharray="3,3" />
            <line x1="80" y1="0" x2="80" y2="160" stroke="rgba(139,38,21,0.22)" stroke-dasharray="3,3" />
            <line x1="0" y1="80" x2="160" y2="80" stroke="rgba(139,38,21,0.22)" stroke-dasharray="3,3" />
            <rect x="1" y="1" width="158" height="158" fill="none" stroke="rgba(139,38,21,0.35)" stroke-width="1.5" />
          </svg>

          <!-- 汉字墨迹渲染 -->
          <div class="char-display">
            <span v-if="inputText.trim()" class="ink-glyph">{{ inputText.trim()[0] }}</span>
            <span v-else class="ink-placeholder">落墨</span>
          </div>

          <!-- 双字次字浮标 (若输入两个字) -->
          <div v-if="inputText.trim().length >= 2" class="second-char-badge" title="二字合占之次字">
            {{ inputText.trim()[1] }}
          </div>
        </div>

        <!-- 文本输入与起卦控制条 -->
        <div class="input-controls">
          <div class="ic-field">
            <label class="ic-label">触机汉字（支持 1~2 字）：</label>
            <input
              v-model="inputText"
              type="text"
              maxlength="4"
              class="glyph-input"
              placeholder="如：申、梅、问、明…"
              @input="onInputChanged"
            />
          </div>

          <div class="ic-field">
            <label class="ic-label">动爻时辰加数：</label>
            <select v-model="selectedHourZhi" class="hour-select" @change="sfx.toggle()">
              <option v-for="(zhi, idx) in ZHI_LIST" :key="zhi" :value="idx + 1">
                {{ zhi }}时（{{ idx + 1 }}数）{{ idx + 1 === currentHourZhi ? ' · 现时' : '' }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- 右侧：象数拆解与康熙笔画微调 -->
      <div class="analysis-panel">
        <div class="ap-card">
          <div class="ap-header">
            <span class="ap-tag">象数辨证</span>
            <span class="ap-method">{{ currentResult.method }}</span>
          </div>

          <!-- 笔画微调工具条 -->
          <div class="stroke-tuner">
            <div class="st-item">
              <span class="st-name">首字「{{ currentResult.glyphA.char }}」笔画：</span>
              <div class="st-stepper">
                <button type="button" class="btn-step" @click="adjustStrokes('A', -1)">-</button>
                <span class="st-val">{{ currentResult.glyphA.strokes }} 画</span>
                <button type="button" class="btn-step" @click="adjustStrokes('A', 1)">+</button>
              </div>
              <span class="st-ele" :class="`ele-${currentResult.glyphA.element}`">{{ currentResult.glyphA.element }}行</span>
            </div>

            <div v-if="currentResult.glyphB" class="st-item">
              <span class="st-name">次字「{{ currentResult.glyphB.char }}」笔画：</span>
              <div class="st-stepper">
                <button type="button" class="btn-step" @click="adjustStrokes('B', -1)">-</button>
                <span class="st-val">{{ currentResult.glyphB.strokes }} 画</span>
                <button type="button" class="btn-step" @click="adjustStrokes('B', 1)">+</button>
              </div>
              <span class="st-ele" :class="`ele-${currentResult.glyphB.element}`">{{ currentResult.glyphB.element }}行</span>
            </div>
          </div>

          <!-- 卦象推导公式条 -->
          <div class="formula-box">
            <span class="fb-icon">📜</span>
            <div class="fb-content">
              <strong>拆解契机：</strong>
              <p>{{ currentResult.formula }}</p>
            </div>
          </div>

          <!-- 字象秘传断语 -->
          <div class="omen-box">
            <strong class="ob-title">《字触机秘要》辞象：</strong>
            <p class="ob-text">{{ currentResult.glyphA.omen }}</p>
          </div>

          <!-- 起卦动作按钮 -->
          <div class="action-row">
            <button type="button" class="btn-cast" @click="castGlyph">
              <span class="bc-seal">印</span>
              <span class="bc-text">濡墨起卦 · 辨明体用</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'
import {
  CLASSIC_GLYPH_CASES,
  glyphToChart,
  type GlyphAnalysis,
} from '../lib/meihuaGlyph'
import type { MeihuaChart } from '../lib/meihua'

const emit = defineEmits<{
  (e: 'oracle', chart: MeihuaChart, meta: { glyphA: GlyphAnalysis; glyphB?: GlyphAnalysis; formula: string; method: string }): void
}>()

const ZHI_LIST = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

// 当前时辰地支数
const currentHourZhi = computed(() => {
  const l = Solar.fromDate(new Date()).getLunar()
  const zhi = l.getTimeZhi()
  const idx = ZHI_LIST.indexOf(zhi)
  return idx >= 0 ? idx + 1 : 1
})

const inputText = ref('申')
const selectedHourZhi = ref<number>(currentHourZhi.value)
const isWriting = ref(false)

// 笔画微调偏移量
const strokeDeltaA = ref<number>(0)
const strokeDeltaB = ref<number>(0)

// 当前测字演算结果
const currentResult = computed(() => {
  const text = inputText.value.trim() || '申'
  return glyphToChart(
    text,
    selectedHourZhi.value,
    strokeDeltaA.value !== 0 ? Math.max(1, (glyphToChart(text, 1).glyphA.strokes + strokeDeltaA.value)) : undefined,
    strokeDeltaB.value !== 0 && glyphToChart(text, 1).glyphB ? Math.max(1, (glyphToChart(text, 1).glyphB!.strokes + strokeDeltaB.value)) : undefined
  )
})

function onInputChanged(): void {
  strokeDeltaA.value = 0
  strokeDeltaB.value = 0
  isWriting.value = true
  sfx.brush(0.035)
  setTimeout(() => {
    isWriting.value = false
  }, 200)
}

function adjustStrokes(target: 'A' | 'B', delta: number): void {
  if (target === 'A') {
    strokeDeltaA.value += delta
  } else {
    strokeDeltaB.value += delta
  }
  sfx.woodClack(0.05)
}

function loadCase(item: typeof CLASSIC_GLYPH_CASES[0]): void {
  inputText.value = item.char
  const zhiIdx = ZHI_LIST.indexOf(item.hourZhi)
  selectedHourZhi.value = zhiIdx >= 0 ? zhiIdx + 1 : 7
  strokeDeltaA.value = 0
  strokeDeltaB.value = 0
  sfx.flip(0.04)
}

function castGlyph(): void {
  sfx.brush(0.04)
  setTimeout(() => {
    sfx.sealStamp(0.08)
    sfx.pentatonic(currentResult.value.glyphA.element, 0.08)
  }, 80)

  emit('oracle', currentResult.value.chart, {
    glyphA: currentResult.value.glyphA,
    glyphB: currentResult.value.glyphB,
    formula: currentResult.value.formula,
    method: currentResult.value.method,
  })
}
</script>

<style scoped>
.glyph-oracle {
  margin-bottom: 24px;
  background: var(--bg-card, #fcfbf9);
  border: 1px solid rgba(139, 38, 21, 0.22);
  padding: 20px;
  box-shadow: 0 4px 16px rgba(44, 40, 37, 0.04);
}

.glyph-header {
  border-bottom: 1px solid rgba(139, 38, 21, 0.12);
  padding-bottom: 14px;
  margin-bottom: 16px;
}

.gh-titles {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.gh-badge {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--vermilion, #8b2615);
  border: 1px solid var(--vermilion, #8b2615);
  padding: 1px 6px;
  font-family: var(--font-serif, serif);
}

.gh-name {
  margin: 0;
  font-size: 19px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
  font-weight: normal;
}

.gh-sub {
  margin: 0;
  font-size: 13px;
  color: var(--text-secondary, #6e6557);
  line-height: 1.6;
}

/* 经典古案快捷 pill */
.classic-presets {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  font-size: 12px;
}

.cp-lead {
  color: var(--text-secondary, #6e6557);
  font-weight: 500;
}

.cp-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(139, 38, 21, 0.04);
  border: 1px solid rgba(139, 38, 21, 0.18);
  padding: 4px 10px;
  color: var(--text-primary, #2c2825);
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: var(--font-serif, serif);
}

.cp-pill:hover,
.cp-pill.active {
  background: rgba(139, 38, 21, 0.1);
  border-color: var(--vermilion, #8b2615);
  color: var(--vermilion, #8b2615);
}

.cp-char {
  font-weight: bold;
  color: var(--vermilion, #8b2615);
}

/* 书写台网格 */
.writing-desk-grid {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 24px;
}

@media (max-width: 680px) {
  .writing-desk-grid {
    grid-template-columns: 1fr;
  }
}

/* 米字格宣纸 */
.paper-pad {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}

.mizige-box {
  position: relative;
  width: 160px;
  height: 160px;
  background: #fdfaf3;
  box-shadow: inset 0 0 10px rgba(139, 38, 21, 0.06), 0 2px 8px rgba(0, 0, 0, 0.04);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  transition: transform 0.2s ease;
}

.mizige-box.writing {
  transform: scale(0.98);
}

.mizige-grid-lines {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.char-display {
  position: relative;
  z-index: 2;
  user-select: none;
}

.ink-glyph {
  font-size: 88px;
  font-family: 'Kaiti', 'STKaiti', 'KaiTi_GB2312', serif;
  color: #1a1715;
  text-shadow: 0 0 1px rgba(0, 0, 0, 0.4);
  line-height: 1;
  display: inline-block;
}

.ink-placeholder {
  font-size: 28px;
  color: rgba(139, 38, 21, 0.25);
  font-family: var(--font-serif, serif);
  letter-spacing: 0.1em;
}

.second-char-badge {
  position: absolute;
  bottom: 6px;
  right: 6px;
  width: 26px;
  height: 26px;
  background: rgba(139, 38, 21, 0.12);
  border: 1px solid var(--vermilion, #8b2615);
  color: var(--vermilion, #8b2615);
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif, serif);
  font-weight: bold;
}

/* 控制表单 */
.input-controls {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ic-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ic-label {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
}

.glyph-input {
  width: 100%;
  padding: 6px 10px;
  font-size: 16px;
  font-family: var(--font-serif, serif);
  border: 1px solid rgba(139, 38, 21, 0.25);
  background: #ffffff;
  color: var(--text-primary, #2c2825);
  text-align: center;
  box-sizing: border-box;
}

.glyph-input:focus {
  outline: none;
  border-color: var(--vermilion, #8b2615);
  box-shadow: 0 0 0 2px rgba(139, 38, 21, 0.1);
}

.hour-select {
  width: 100%;
  padding: 6px 8px;
  font-size: 12px;
  font-family: var(--font-serif, serif);
  border: 1px solid rgba(139, 38, 21, 0.25);
  background: #ffffff;
  color: var(--text-primary, #2c2825);
}

/* 象数拆解面板 */
.analysis-panel {
  display: flex;
  flex-direction: column;
}

.ap-card {
  background: rgba(247, 244, 238, 0.6);
  border: 1px solid rgba(139, 38, 21, 0.16);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  box-sizing: border-box;
}

.ap-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed rgba(139, 38, 21, 0.15);
  padding-bottom: 8px;
}

.ap-tag {
  font-size: 12px;
  font-weight: bold;
  color: var(--vermilion, #8b2615);
  letter-spacing: 0.05em;
}

.ap-method {
  font-size: 12px;
  color: var(--text-secondary, #6e6557);
}

/* 笔画微调 */
.stroke-tuner {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.st-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.st-name {
  color: var(--text-primary, #2c2825);
}

.st-stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid rgba(139, 38, 21, 0.2);
  background: #ffffff;
}

.btn-step {
  width: 22px;
  height: 22px;
  background: transparent;
  border: none;
  font-size: 14px;
  font-weight: bold;
  color: var(--vermilion, #8b2615);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-step:hover {
  background: rgba(139, 38, 21, 0.08);
}

.st-val {
  padding: 0 8px;
  font-family: var(--font-serif, serif);
  font-weight: bold;
}

.st-ele {
  font-size: 11px;
  padding: 1px 6px;
  border: 1px solid currentColor;
}
.ele-木 { color: #2e7d32; }
.ele-火 { color: #c62828; }
.ele-土 { color: #8d6e63; }
.ele-金 { color: #b78103; }
.ele-水 { color: #1565c0; }

/* 公式条 */
.formula-box {
  display: flex;
  gap: 10px;
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.14);
  padding: 8px 12px;
  font-size: 12px;
  line-height: 1.5;
}

.fb-icon {
  font-size: 16px;
}

.fb-content p {
  margin: 2px 0 0;
  color: var(--text-secondary, #6e6557);
}

/* 字象断语 */
.omen-box {
  font-size: 13px;
  background: rgba(139, 38, 21, 0.03);
  border-left: 2px solid var(--vermilion, #8b2615);
  padding: 8px 12px;
  line-height: 1.6;
}

.ob-title {
  color: var(--vermilion, #8b2615);
  display: block;
  margin-bottom: 2px;
}

.ob-text {
  margin: 0;
  color: var(--text-primary, #2c2825);
  font-style: italic;
}

/* 起卦按钮 */
.action-row {
  margin-top: auto;
  padding-top: 6px;
}

.btn-cast {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--vermilion, #8b2615);
  color: #ffffff;
  border: 1px solid #701c0e;
  padding: 10px 16px;
  font-size: 14px;
  font-family: var(--font-serif, serif);
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-cast:hover {
  background: #a32d19;
  box-shadow: 0 4px 12px rgba(139, 38, 21, 0.25);
}

.bc-seal {
  display: inline-block;
  font-size: 11px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  padding: 0 3px;
  border-radius: 2px;
}
</style>
