<script setup lang="ts">
/**
 * 案头治印 · 金石篆刻印床 (SealWorkbench)
 * =====================================
 * 文人案头，印石为伴，铁笔生花。
 * 提供沉浸式古法篆刻与治印全流程体验：
 * 1. 甄选印石：寿山朱砂冻、青田灯光冻、昌化鸡血石、老坑松烟墨玉；
 * 2. 裁定印文：2~4 字印文，自由切换「朱文阳刻」与「白文阴刻」；
 * 3. 铁笔运刀微物理：鼠标拖拽执刀冲切刻划、石屑飞溅与金石脆响，支持「一键神工镌刻」；
 * 4. 蘸泥试印：古铜印泥盒蘸取朱砂，在宣纸上沉稳钤盖留痕；
 * 5. 全站专属私印：持久化存储，与随手朱批（B）和排盘报告无缝互通。
 */
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

export interface CustomSeal {
  text: string
  style: 'zhu' | 'bai'
  stone: 'shoushan' | 'qingtian' | 'jixue' | 'moyu'
  border: 'thin' | 'thick' | 'double'
  updatedAt: number
}

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [val: boolean]
  'seal-changed': [seal: CustomSeal]
}>()

const STONE_TYPES = [
  { id: 'shoushan', name: '寿山朱砂冻', color: '#8c2d19', sub: '温润凝脂，朱砂点点' },
  { id: 'qingtian', name: '青田灯光冻', color: '#4a6b5d', sub: '微青似玉，灯下通莹' },
  { id: 'jixue', name: '昌化鸡血冻', color: '#a62424', sub: '地如红霞，血脉鲜活' },
  { id: 'moyu', name: '老坑松烟墨玉', color: '#2b2c28', sub: '深邃沉穆，墨色光华' },
] as const

const sealText = ref('天机藏本')
const sealStyle = ref<'zhu' | 'bai'>('zhu')
const sealStone = ref<'shoushan' | 'qingtian' | 'jixue' | 'moyu'>('shoushan')
const sealBorder = ref<'thin' | 'thick' | 'double'>('thin')

// 雕刻进度 0..100
const carveProgress = ref(100)
const isCarving = ref(false)
const inkReady = ref(true)
const stampedImpressions = ref<Array<{ id: number; x: number; y: number; rot: number }>>([])

interface StoneChip {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
}
const chips = ref<StoneChip[]>([])
let chipRaf = 0

const LOCAL_KEY = 'tianji_custom_seal'

function loadSavedSeal(): void {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw) {
      const s = JSON.parse(raw) as Partial<CustomSeal>
      if (s.text) sealText.value = s.text.slice(0, 4)
      if (s.style) sealStyle.value = s.style
      if (s.stone) sealStone.value = s.stone
      if (s.border) sealBorder.value = s.border
    }
  } catch {
    /* noop */
  }
}

function saveSeal(): void {
  const current: CustomSeal = {
    text: sealText.value.trim() || '天机',
    style: sealStyle.value,
    stone: sealStone.value,
    border: sealBorder.value,
    updatedAt: Date.now(),
  }
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(current))
  } catch {
    /* noop */
  }
  emit('seal-changed', current)
}

const cleanText = computed(() => {
  const t = sealText.value.trim()
  return t ? t.slice(0, 4) : '天机'
})

const sealChars = computed(() => {
  const chars = cleanText.value.split('')
  if (chars.length === 2) return [chars[1]!, chars[0]!]
  if (chars.length === 3) return [chars[2]!, chars[1]!, chars[0]!, '印']
  if (chars.length === 4) return [chars[2]!, chars[0]!, chars[3]!, chars[1]!]
  return ['机', '天']
})

function close(): void {
  emit('update:open', false)
  sfx.toggle()
}

function onKeydown(e: KeyboardEvent): void {
  if (props.open && e.key === 'Escape') {
    close()
  }
}

const stonePad = ref<HTMLElement | null>(null)
let isDraggingChisel = false
let lastChiselX = 0
let lastChiselY = 0

function spawnChips(x: number, y: number, count = 6): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 1.5 + Math.random() * 3.5
    chips.value.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      size: 1.5 + Math.random() * 2.5,
      alpha: 1,
    })
  }
}

function updateChips(): void {
  for (let i = chips.value.length - 1; i >= 0; i--) {
    const p = chips.value[i]!
    p.x += p.vx
    p.y += p.vy
    p.vy += 0.15
    p.alpha -= 0.035
    if (p.alpha <= 0) chips.value.splice(i, 1)
  }
  if (chips.value.length > 0) {
    chipRaf = requestAnimationFrame(updateChips)
  }
}

function onStonePointerDown(e: PointerEvent): void {
  isDraggingChisel = true
  lastChiselX = e.clientX
  lastChiselY = e.clientY
  const rect = stonePad.value?.getBoundingClientRect()
  if (rect) {
    spawnChips(e.clientX - rect.left, e.clientY - rect.top, 5)
    if (chips.value.length === 5) updateChips()
  }
  sfx.woodClack(0.06)
  ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onStonePointerMove(e: PointerEvent): void {
  if (!isDraggingChisel) return
  const dx = e.clientX - lastChiselX
  const dy = e.clientY - lastChiselY
  const dist = Math.hypot(dx, dy)
  if (dist > 8) {
    lastChiselX = e.clientX
    lastChiselY = e.clientY
    const rect = stonePad.value?.getBoundingClientRect()
    if (rect) {
      spawnChips(e.clientX - rect.left, e.clientY - rect.top, 4)
      if (chips.value.length <= 4) updateChips()
    }
    carveProgress.value = Math.min(100, carveProgress.value + 4)
    if (Math.random() > 0.4) sfx.tick()
  }
}

function onStonePointerUp(e: PointerEvent): void {
  if (!isDraggingChisel) return
  isDraggingChisel = false
  try {
    ;(e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch {
    /* noop */
  }
  saveSeal()
}

function autoCarve(): void {
  if (isCarving.value) return
  isCarving.value = true
  carveProgress.value = 10
  sfx.chime(280, 1.2, 0.05)

  let step = 0
  const timer = setInterval(() => {
    step++
    carveProgress.value = Math.min(100, carveProgress.value + 9)
    const rect = stonePad.value?.getBoundingClientRect()
    if (rect) {
      spawnChips(rect.width * 0.5 + (Math.random() - 0.5) * 60, rect.height * 0.5 + (Math.random() - 0.5) * 60, 5)
      updateChips()
    }
    sfx.tick()

    if (carveProgress.value >= 100 || step > 14) {
      clearInterval(timer)
      carveProgress.value = 100
      isCarving.value = false
      sfx.woodClack(0.08)
      toast('印面金石镌镂已成，请在印泥盒中蘸墨试印～')
      saveSeal()
    }
  }, 100)
}

function dipInk(): void {
  inkReady.value = true
  sfx.toggle()
  toast('已饱蘸古法朱砂印泥，可在试印台试钤！')
}

function stampOnPaper(e: MouseEvent): void {
  if (!inkReady.value) {
    toast('印面未蘸印泥，请先点击朱砂印泥盒～')
    sfx.knock()
    return
  }
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = Math.round(e.clientX - rect.left)
  const y = Math.round(e.clientY - rect.top)
  const rot = Math.round((Math.random() - 0.5) * 4)

  stampedImpressions.value.push({
    id: Date.now() + Math.random(),
    x,
    y,
    rot,
  })
  sfx.sealStamp(0.05)
  inkReady.value = false
}

function clearPaper(): void {
  stampedImpressions.value = []
  sfx.flip(0.04)
}

onMounted(() => {
  loadSavedSeal()
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  cancelAnimationFrame(chipRaf)
})
</script>

<template>
  <transition name="veil-fade">
    <div v-if="open" class="seal-workbench-mask" role="dialog" aria-modal="true" aria-label="案头金石治印印床">
      <div class="workbench-modal card">
        <header class="wb-head">
          <div class="head-title">
            <span class="seal-badge">案头治印</span>
            <h2>金石篆刻印床 · 案头私印</h2>
          </div>
          <button class="ghost mini close-btn" title="收回印床 (Esc)" @click="close">✕</button>
        </header>

        <div class="wb-body">
          <!-- 左侧：参数与印石工坊 -->
          <div class="wb-config">
            <div class="cfg-group">
              <label class="cfg-label">印文设定（二至四字）：</label>
              <div class="input-row">
                <input
                  v-model="sealText"
                  maxlength="4"
                  placeholder="如：天机藏书"
                  class="seal-input"
                  @change="saveSeal"
                />
                <button class="ghost mini" @click="autoCarve">神工镌刻</button>
              </div>
            </div>

            <div class="cfg-group">
              <label class="cfg-label">挑选印石材质：</label>
              <div class="stone-grid">
                <button
                  v-for="st in STONE_TYPES"
                  :key="st.id"
                  class="stone-btn"
                  :class="{ active: sealStone === st.id }"
                  :style="{ '--st-color': st.color }"
                  @click="sealStone = st.id; saveSeal(); sfx.tick()"
                >
                  <i class="stone-swatch"></i>
                  <div class="st-meta">
                    <span class="st-name">{{ st.name }}</span>
                    <span class="st-sub">{{ st.sub }}</span>
                  </div>
                </button>
              </div>
            </div>

            <div class="cfg-group">
              <label class="cfg-label">印体章法与边栏：</label>
              <div class="style-row">
                <button
                  class="ghost mini"
                  :class="{ active: sealStyle === 'zhu' }"
                  @click="sealStyle = 'zhu'; saveSeal(); sfx.blip()"
                >
                  朱文（阳刻·红字）
                </button>
                <button
                  class="ghost mini"
                  :class="{ active: sealStyle === 'bai' }"
                  @click="sealStyle = 'bai'; saveSeal(); sfx.blip()"
                >
                  白文（阴刻·白字）
                </button>
              </div>
              <div class="style-row" style="margin-top: 6px;">
                <button
                  class="ghost mini"
                  :class="{ active: sealBorder === 'thin' }"
                  @click="sealBorder = 'thin'; saveSeal(); sfx.blip()"
                >
                  细边宋式
                </button>
                <button
                  class="ghost mini"
                  :class="{ active: sealBorder === 'thick' }"
                  @click="sealBorder = 'thick'; saveSeal(); sfx.blip()"
                >
                  宽边汉玺
                </button>
                <button
                  class="ghost mini"
                  :class="{ active: sealBorder === 'double' }"
                  @click="sealBorder = 'double'; saveSeal(); sfx.blip()"
                >
                  双重回纹
                </button>
              </div>
            </div>

            <div class="seal-prompt-box note">
              <span class="gold-t">◈ 案头心决：</span>
              刻就之私印将即刻沉淀为您的案头身份，在全局提笔朱批（快捷键 B）及排盘结印时皆可随心钤盖。
            </div>
          </div>

          <!-- 中间：刻石印床微物理舞台 -->
          <div class="wb-stone-stage">
            <div class="stage-label">
              <span>印面镌镂台</span>
              <span class="carve-hint">{{ isCarving ? '铁笔运刀中…' : '指针按住印面拖拽可手工运刀冲削' }}</span>
            </div>

            <div
              ref="stonePad"
              class="stone-pillar"
              :data-stone="sealStone"
              @pointerdown="onStonePointerDown"
              @pointermove="onStonePointerMove"
              @pointerup="onStonePointerUp"
              @pointercancel="onStonePointerUp"
            >
              <!-- 印石顶面 (印面) -->
              <div
                class="seal-face"
                :class="[sealStyle, sealBorder, { carved: carveProgress >= 100 }]"
              >
                <div class="face-border">
                  <div class="chars-grid" :class="`chars-${cleanText.length}`">
                    <span v-for="(ch, idx) in sealChars" :key="idx" class="seal-char">{{ ch }}</span>
                  </div>
                </div>
                <!-- 运刀雕凿划痕纹理 -->
                <div
                  class="carve-mask"
                  :style="{ opacity: (100 - carveProgress) / 100 }"
                >
                  <span class="uncarved-hint">尚未完全镌镂</span>
                </div>
              </div>

              <!-- 迸发的石屑粒子 -->
              <span
                v-for="(chip, i) in chips"
                :key="i"
                class="stone-chip"
                :style="{
                  left: `${chip.x}px`,
                  top: `${chip.y}px`,
                  width: `${chip.size}px`,
                  height: `${chip.size}px`,
                  opacity: chip.alpha,
                }"
              ></span>
            </div>

            <!-- 印泥蘸料区 -->
            <div class="inkpad-dock">
              <button
                class="inkpad-box"
                :class="{ 'ink-wet': inkReady }"
                title="点击印泥盒蘸墨"
                @click="dipInk"
              >
                <div class="inkpad-paste"></div>
                <span class="inkpad-label">{{ inkReady ? '朱砂已饱' : '点击蘸泥' }}</span>
              </button>
            </div>
          </div>

          <!-- 右侧：宣纸试印台 -->
          <div class="wb-paper-stage">
            <div class="paper-head">
              <span>宣纸试印台</span>
              <button class="ghost mini clear-btn" @click="clearPaper">净纸</button>
            </div>
            <div
              class="test-paper"
              title="点击在宣纸上钤印"
              @click="stampOnPaper"
            >
              <div class="paper-watermark">文心试墨 · 案头留真</div>
              <!-- 已钤盖的印痕 -->
              <div
                v-for="imp in stampedImpressions"
                :key="imp.id"
                class="stamped-mark"
                :class="[sealStyle, sealBorder]"
                :style="{
                  left: `${imp.x}px`,
                  top: `${imp.y}px`,
                  transform: `translate(-50%, -50%) rotate(${imp.rot}deg)`,
                }"
              >
                <div class="mark-border">
                  <div class="mark-grid" :class="`chars-${cleanText.length}`">
                    <span v-for="(ch, idx) in sealChars" :key="idx" class="mark-char">{{ ch }}</span>
                  </div>
                </div>
              </div>
            </div>
            <p class="sub stamp-tip">
              {{ inkReady ? '印面已有红泥，轻叩宣纸即可钤印' : '请先在左侧印泥盒蘸泥' }}
            </p>
          </div>
        </div>

        <footer class="wb-foot">
          <span class="note">快捷操作：按 Esc 键即可收刀归案</span>
          <button class="primary small" @click="close">治印完成 · 收案</button>
        </footer>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.seal-workbench-mask {
  position: fixed;
  inset: 0;
  z-index: 950;
  background: rgba(18, 19, 17, 0.72);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--sp-4);
}

.workbench-modal {
  width: 920px;
  max-width: 100%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  border: 1px solid var(--line);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.36);
  padding: var(--sp-5);
  overflow-y: auto;
}

.wb-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--sp-3);
  border-bottom: 1px solid var(--line);
}

.head-title {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.seal-badge {
  font-size: var(--fs-xs);
  padding: 2px 8px;
  background: var(--red);
  color: var(--paper, #fff);
  font-family: var(--font-serif);
  letter-spacing: 0.1em;
}

.wb-head h2 {
  font-size: var(--fs-lg);
  margin: 0;
  color: var(--fg);
}

.wb-body {
  display: grid;
  grid-template-columns: 290px 240px 1fr;
  gap: var(--sp-4);
  padding: var(--sp-4) 0;
}

@media (max-width: 860px) {
  .wb-body {
    grid-template-columns: 1fr;
  }
}

.wb-config {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.cfg-group {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.cfg-label {
  font-size: var(--fs-xs);
  color: var(--dim);
  font-weight: 500;
}

.input-row {
  display: flex;
  gap: var(--sp-2);
}

.seal-input {
  flex: 1;
  padding: 6px 10px;
  font-size: var(--fs-base);
  font-family: var(--font-serif);
  letter-spacing: 0.2em;
  background: var(--inset);
  border: 1px solid var(--line);
  color: var(--fg);
  text-align: center;
}

.stone-grid {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.stone-btn {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: 6px 10px;
  background: var(--inset);
  border: 1px solid var(--line);
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
}

.stone-btn.active {
  border-color: var(--red);
  background: rgba(184, 54, 43, 0.06);
}

.stone-swatch {
  width: 14px;
  height: 28px;
  background: var(--st-color);
  box-shadow: inset 0 0 4px rgba(0, 0, 0, 0.35);
}

.st-meta {
  display: flex;
  flex-direction: column;
}

.st-name {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--fg);
}

.st-sub {
  font-size: 11px;
  color: var(--dim);
}

.style-row {
  display: flex;
  gap: var(--sp-2);
}

.style-row .ghost.active {
  background: var(--red);
  color: var(--paper, #fff);
  border-color: var(--red);
}

.seal-prompt-box {
  padding: 8px 12px;
  background: var(--inset);
  border-left: 3px solid var(--red);
  line-height: 1.6;
}

/* 中间石柱镌刻舞台 */
.wb-stone-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-3);
  background: var(--inset);
  border: 1px solid var(--line);
  padding: var(--sp-3);
}

.stage-label {
  width: 100%;
  display: flex;
  justify-content: space-between;
  font-size: var(--fs-xs);
  color: var(--dim);
}

.carve-hint {
  font-size: 11px;
  color: var(--red);
}

.stone-pillar {
  width: 130px;
  height: 170px;
  position: relative;
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.22);
  border: 1px solid rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: crosshair;
  user-select: none;
  touch-action: none;
  overflow: hidden;
}

.stone-pillar[data-stone="shoushan"] {
  background: linear-gradient(180deg, #b03822 0%, #852614 100%);
}
.stone-pillar[data-stone="qingtian"] {
  background: linear-gradient(180deg, #5b7c6e 0%, #3e584d 100%);
}
.stone-pillar[data-stone="jixue"] {
  background: linear-gradient(180deg, #c42929 0%, #7d1515 50%, #4a1818 100%);
}
.stone-pillar[data-stone="moyu"] {
  background: linear-gradient(180deg, #383935 0%, #1f201d 100%);
}

.seal-face {
  width: 100px;
  height: 100px;
  margin-top: 15px;
  background: #a32c1b;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.45);
}

.seal-face.bai {
  background: #942415;
}

.face-border {
  width: 86%;
  height: 86%;
  border: 2px solid rgba(255, 255, 255, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

.seal-face.thick .face-border {
  border-width: 5px;
}
.seal-face.double .face-border {
  border: 4px double rgba(255, 255, 255, 0.75);
}

.chars-grid {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  justify-items: center;
}

.seal-char {
  font-size: 22px;
  font-family: var(--font-serif);
  font-weight: 700;
  line-height: 1;
  color: #fff;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.3));
}

.seal-face.zhu .seal-char {
  color: #fff;
}
.seal-face.bai .seal-char {
  color: #38120c;
  background: #edd8bf;
  width: 78%;
  height: 78%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.carve-mask {
  position: absolute;
  inset: 0;
  background: rgba(40, 30, 20, 0.82);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  transition: opacity 0.2s ease;
}

.uncarved-hint {
  font-size: 11px;
  color: #eeddbb;
  writing-mode: vertical-rl;
  letter-spacing: 0.3em;
}

.stone-chip {
  position: absolute;
  border-radius: 50%;
  background: #f7e6d0;
  pointer-events: none;
  box-shadow: 0 0 2px rgba(0, 0, 0, 0.5);
}

.inkpad-dock {
  margin-top: auto;
  display: flex;
  justify-content: center;
}

.inkpad-box {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: radial-gradient(circle, #544535 0%, #2b2319 100%);
  border: 3px solid #8c7352;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.28);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
}

.inkpad-paste {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: radial-gradient(circle, #c92c1c 0%, #8f170b 100%);
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.5);
}

.inkpad-label {
  font-size: 10px;
  color: #fff;
  margin-top: 2px;
  letter-spacing: 0.05em;
}

/* 宣纸试印舞台 */
.wb-paper-stage {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.paper-head {
  display: flex;
  justify-content: space-between;
  font-size: var(--fs-xs);
  color: var(--dim);
}

.test-paper {
  flex: 1;
  min-height: 220px;
  background: var(--paper, #fbfbf8);
  border: 1px solid var(--line);
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.03);
  position: relative;
  overflow: hidden;
  cursor: pointer;
}

.paper-watermark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-family: var(--font-serif);
  color: var(--line);
  opacity: 0.35;
  letter-spacing: 0.3em;
  user-select: none;
  pointer-events: none;
}

.stamped-mark {
  position: absolute;
  width: 72px;
  height: 72px;
  background: #b8362b;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.92;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  pointer-events: none;
}

.stamped-mark.bai {
  background: #b8362b;
}

.mark-border {
  width: 86%;
  height: 86%;
  border: 2px solid rgba(251, 251, 248, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stamped-mark.thick .mark-border {
  border-width: 4px;
}
.stamped-mark.double .mark-border {
  border: 3px double rgba(251, 251, 248, 0.9);
}

.mark-grid {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  justify-items: center;
}

.mark-char {
  font-size: 16px;
  font-family: var(--font-serif);
  font-weight: 700;
  color: #fff;
  line-height: 1;
}

.stamped-mark.bai .mark-char {
  color: #b8362b;
  background: #fbfbf8;
  width: 82%;
  height: 82%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stamp-tip {
  margin: 0;
  font-size: 12px;
  color: var(--dim);
}

.wb-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: var(--sp-4);
  padding-top: var(--sp-3);
  border-top: 1px solid var(--line);
}
</style>