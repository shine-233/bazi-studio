<template>
  <div class="scholar-desk-hero" aria-label="大宋文人案头实触雅集">
    <div class="desk-mat">
      <!-- 案头顶栏说明与工具 -->
      <div class="desk-header">
        <div class="dh-title">
          <span class="dh-tag">天机工坊 · 案头实触</span>
          <span class="dh-name">大宋士大夫书斋雅集</span>
        </div>
        <div class="dh-actions">
          <span class="dh-hint">💡 案头雅玩皆可点击上手把玩</span>
          <router-link to="/duobaoge" class="dh-link" @click="sfx.blip()">
            多宝阁全览 (33重器) →
          </router-link>
        </div>
      </div>

      <!-- 案头多格雅具工作台 -->
      <div class="desk-grid">
        <!-- 1. 红木微算盘 -->
        <div class="desk-card abacus-card" @mouseenter="sfx.woodBlockThud(0.04)">
          <div class="dc-head">
            <span class="dc-title">红木算盘</span>
            <span class="dc-tag font-mono">五档归除</span>
          </div>
          <div class="dc-body">
            <div class="mini-abacus-frame">
              <div
                v-for="(rod, ri) in abacusRods"
                :key="ri"
                class="mini-abacus-rod"
              >
                <!-- 上珠 (1颗, 值为5) -->
                <button
                  class="bead upper"
                  :class="{ active: rod.upper }"
                  @click="toggleUpper(ri)"
                  title="拨动上珠"
                ></button>
                <div class="beam"></div>
                <!-- 下珠 (4颗, 值为1) -->
                <div class="lower-beads">
                  <button
                    v-for="bi in 4"
                    :key="bi"
                    class="bead lower"
                    :class="{ active: rod.lower >= bi }"
                    @click="setLower(ri, bi)"
                    title="拨动下珠"
                  ></button>
                </div>
              </div>
            </div>
          </div>
          <div class="dc-foot">
            <span>读数: <b class="font-mono text-[#8c2d19] text-sm">{{ abacusValue }}</b></span>
            <button class="dc-btn" @click="clearAbacus">归零</button>
          </div>
        </div>

        <!-- 2. 青铜通宝三枚卜卦 -->
        <div class="desk-card coin-card">
          <div class="dc-head">
            <span class="dc-title">青铜通宝</span>
            <span class="dc-tag">{{ coinYaoText }}</span>
          </div>
          <div class="dc-body coins-body" @click="tossCoins">
            <div
              v-for="(c, ci) in coins"
              :key="ci"
              class="mini-coin-item"
              :class="{ tossing: isTossing, front: c === 'front', back: c === 'back' }"
              :style="{ transform: `rotate(${coinAngles[ci]}deg)` }"
            >
              <div class="coin-inner">
                <span v-if="c === 'front'">开元</span>
                <span v-else>通宝</span>
              </div>
            </div>
          </div>
          <div class="dc-foot">
            <span>{{ isTossing ? '翻滚占卜中...' : coinResultText }}</span>
            <button class="dc-btn primary" :disabled="isTossing" @click="tossCoins">掷三钱</button>
          </div>
        </div>

        <!-- 3. 生宣纸挥毫与朱砂盖印 -->
        <div class="desk-card paper-card">
          <div class="dc-head">
            <span class="dc-title">生宣试墨</span>
            <div class="ink-toggles">
              <button
                class="ink-dot black"
                :class="{ on: brushColor === 'black' }"
                @click="brushColor = 'black'; sfx.blip()"
                title="松烟墨"
              ></button>
              <button
                class="ink-dot vermilion"
                :class="{ on: brushColor === 'vermilion' }"
                @click="brushColor = 'vermilion'; sfx.blip()"
                title="朱砂墨"
              ></button>
            </div>
          </div>
          <div class="dc-body canvas-body">
            <canvas
              ref="brushCanvasRef"
              width="220"
              height="88"
              class="brush-canvas"
              @pointerdown="startDraw"
              @pointermove="drawing"
              @pointerup="endDraw"
              @pointerleave="endDraw"
            ></canvas>
            <div v-if="hasStamp" class="stamp-mark" :style="{ left: `${stampX}px`, top: `${stampY}px` }">
              天机
            </div>
          </div>
          <div class="dc-foot">
            <button class="dc-btn" @click="stampSeal">钤印</button>
            <button class="dc-btn" @click="clearCanvas">拂墨</button>
          </div>
        </div>

        <!-- 4. 双音编钟与金石清音 -->
        <div class="desk-card chime-card">
          <div class="dc-head">
            <span class="dc-title">战国编钟</span>
            <span class="dc-tag">一钟双音</span>
          </div>
          <div class="dc-body chime-body">
            <div class="mini-bell" :class="{ vibrating: bellVibrating }">
              <span class="bell-body">🔔</span>
              <div class="bell-zones">
                <button
                  class="hit-zone sui"
                  @click="strikeBell('sui')"
                  title="敲击正鼓音 (商音)"
                >正</button>
                <button
                  class="hit-zone gu"
                  @click="strikeBell('gu')"
                  title="敲击侧鼓音 (羽音)"
                >侧</button>
              </div>
            </div>
          </div>
          <div class="dc-foot">
            <span>{{ bellNoteText }}</span>
            <router-link to="/bianzhong" class="dc-btn">全套编钟</router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { sfx } from '../lib/sfx'

// 1. 算盘状态 (5档)
const abacusRods = ref([
  { upper: false, lower: 0 },
  { upper: false, lower: 0 },
  { upper: true, lower: 2 },
  { upper: false, lower: 4 },
  { upper: false, lower: 0 },
])

const abacusValue = computed(() => {
  return abacusRods.value.map(r => (r.upper ? 5 : 0) + r.lower).join('')
})

function toggleUpper(ri: number): void {
  const r = abacusRods.value[ri]
  if (!r) return
  r.upper = !r.upper
  sfx.woodBlockThud(0.08)
}

function setLower(ri: number, bi: number): void {
  const r = abacusRods.value[ri]
  if (!r) return
  r.lower = r.lower === bi ? bi - 1 : bi
  sfx.woodBlockThud(0.07)
}

function clearAbacus(): void {
  abacusRods.value.forEach(r => {
    r.upper = false
    r.lower = 0
  })
  sfx.woodClack(0.06)
}

// 2. 铜钱卜卦
type CoinFace = 'front' | 'back'
const coins = ref<CoinFace[]>(['front', 'front', 'front'])
const coinAngles = ref([12, -25, 40])
const isTossing = ref(false)
const coinYaoText = ref('开元初占')
const coinResultText = ref('三字正面 · 老阳 ▅▅▅▅▅ ◯')

function tossCoins(): void {
  if (isTossing.value) return
  isTossing.value = true
  sfx.coinClash(0.09)

  let count = 0
  const timer = setInterval(() => {
    coinAngles.value = [
      Math.floor(Math.random() * 360),
      Math.floor(Math.random() * 360),
      Math.floor(Math.random() * 360)
    ]
    count++
    if (count > 6) {
      clearInterval(timer)
      coins.value = [
        Math.random() > 0.5 ? 'front' : 'back',
        Math.random() > 0.5 ? 'front' : 'back',
        Math.random() > 0.5 ? 'front' : 'back'
      ]
      isTossing.value = false
      sfx.woodClack(0.08)

      const fronts = coins.value.filter(c => c === 'front').length
      if (fronts === 3) {
        coinYaoText.value = '老阳 · 变爻'
        coinResultText.value = '三字正面 · 乾变坤 ◯'
      } else if (fronts === 2) {
        coinYaoText.value = '少阴 · 阴爻'
        coinResultText.value = '二字一背 · ▅▅　▅▅'
      } else if (fronts === 1) {
        coinYaoText.value = '少阳 · 阳爻'
        coinResultText.value = '一字二背 · ▅▅▅▅▅'
      } else {
        coinYaoText.value = '老阴 · 变爻'
        coinResultText.value = '三背朝天 · 坤变乾 ✕'
      }
    }
  }, 70)
}

// 3. 生宣试墨 Canvas
const brushCanvasRef = ref<HTMLCanvasElement | null>(null)
const brushColor = ref<'black' | 'vermilion'>('black')
let isDrawing = false
let lastPt: { x: number; y: number } | null = null
const hasStamp = ref(false)
const stampX = ref(30)
const stampY = ref(20)

function startDraw(e: PointerEvent): void {
  isDrawing = true
  const rect = (e.target as HTMLElement).getBoundingClientRect()
  lastPt = { x: e.clientX - rect.left, y: e.clientY - rect.top }
  sfx.flip(0.015)
}

function drawing(e: PointerEvent): void {
  if (!isDrawing || !lastPt || !brushCanvasRef.value) return
  const ctx = brushCanvasRef.value.getContext('2d')
  if (!ctx) return
  const rect = brushCanvasRef.value.getBoundingClientRect()
  const curX = e.clientX - rect.left
  const curY = e.clientY - rect.top

  ctx.beginPath()
  ctx.moveTo(lastPt.x, lastPt.y)
  ctx.lineTo(curX, curY)
  ctx.strokeStyle = brushColor.value === 'black' ? 'rgba(30, 26, 20, 0.75)' : 'rgba(184, 54, 43, 0.85)'
  ctx.lineWidth = brushColor.value === 'black' ? 3.5 : 2.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()

  lastPt = { x: curX, y: curY }
}

function endDraw(): void {
  isDrawing = false
  lastPt = null
}

function clearCanvas(): void {
  const canvas = brushCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
  hasStamp.value = false
  sfx.flip(0.03)
}

function stampSeal(): void {
  hasStamp.value = true
  stampX.value = Math.floor(Math.random() * 140) + 20
  stampY.value = Math.floor(Math.random() * 40) + 15
  sfx.sealStamp(0.12)
}

// 4. 编钟
const bellVibrating = ref(false)
const bellNoteText = ref('正鼓为商 · 侧鼓为羽')

function strikeBell(type: 'sui' | 'gu'): void {
  bellVibrating.value = true
  if (type === 'sui') {
    sfx.bronzeBell(293.66, 'sui', 0.9)
    bellNoteText.value = '正鼓音：太簇 (商音 293.7Hz)'
  } else {
    sfx.bronzeBell(440.0, 'gu', 0.9)
    bellNoteText.value = '侧鼓音：南吕 (羽音 440.0Hz)'
  }
  setTimeout(() => {
    bellVibrating.value = false
  }, 350)
}

onMounted(() => {
  // 生宣纸上预留两笔淡淡的古画笔意
  const canvas = brushCanvasRef.value
  if (canvas) {
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.beginPath()
      ctx.moveTo(20, 60)
      ctx.bezierCurveTo(70, 30, 120, 80, 180, 35)
      ctx.strokeStyle = 'rgba(43, 38, 31, 0.25)'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.stroke()
    }
  }
})
</script>

<style scoped>
.scholar-desk-hero {
  width: 100%;
  margin: var(--sp-4, 16px) 0;
  display: flex;
  justify-content: center;
}

.desk-mat {
  width: 100%;
  max-width: 1060px;
  background: #35261d;
  border: 3px solid #221510;
  border-radius: 8px;
  padding: 16px;
  box-shadow: inset 0 2px 10px rgba(0,0,0,0.5), 0 8px 24px rgba(43,38,31,0.2);
  color: #f7f4eb;
  font-family: var(--serif, serif);
}

.desk-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-b: 1px solid rgba(255,255,255,0.12);
  padding-bottom: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
}

.dh-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dh-tag {
  font-size: 11px;
  padding: 2px 6px;
  border: 1px solid #b8362b;
  color: #ff9b90;
  border-radius: 3px;
}

.dh-name {
  font-size: 15px;
  font-weight: bold;
  letter-spacing: 0.08em;
  color: #fff2d6;
}

.dh-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
}

.dh-hint {
  color: #cbbba9;
  font-size: 11px;
}

.dh-link {
  color: #e6b980;
  text-decoration: none;
  border-bottom: 1px dashed #e6b980;
  transition: color 0.15s;
}
.dh-link:hover {
  color: #ffd700;
}

.desk-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}

.desk-card {
  background: #241710;
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 6px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.3);
}

.dc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.dc-title {
  font-size: 13px;
  font-weight: bold;
  color: #f2ede4;
}

.dc-tag {
  font-size: 10px;
  color: #bdaea0;
}

.dc-body {
  flex: 1;
  min-height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.dc-foot {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px solid rgba(255,255,255,0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: #bdaea0;
}

.dc-btn {
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.15);
  color: #f2ede4;
  padding: 3px 8px;
  border-radius: 3px;
  font-size: 11px;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.15s;
}
.dc-btn:hover {
  background: rgba(184, 54, 43, 0.3);
  border-color: #b8362b;
}
.dc-btn.primary {
  background: #8c2b22;
  border-color: #b8362b;
  color: #fff;
}

/* 算盘 */
.mini-abacus-frame {
  display: flex;
  gap: 8px;
  background: #180e0a;
  border: 2px solid #3c2a1a;
  padding: 6px 10px;
  border-radius: 4px;
}
.mini-abacus-rod {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  width: 14px;
}
.mini-abacus-rod::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #5a4230;
  z-index: 0;
}
.beam {
  width: 18px;
  height: 3px;
  background: #3c2a1a;
  margin: 3px 0;
  z-index: 1;
}
.bead {
  width: 14px;
  height: 7px;
  background: #a87954;
  border: 1px solid #4a301c;
  border-radius: 2px;
  cursor: pointer;
  z-index: 1;
  transition: transform 0.1s ease;
}
.bead.upper.active {
  transform: translateY(6px);
  background: #c58e65;
}
.lower-beads {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.bead.lower.active {
  transform: translateY(-5px);
  background: #c58e65;
}

/* 铜钱 */
.coins-body {
  display: flex;
  gap: 14px;
  cursor: pointer;
}
.mini-coin-item {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(circle, #8c734b, #55442a);
  border: 1.5px solid #d4b068;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 3px 6px rgba(0,0,0,0.4);
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mini-coin-item.tossing {
  animation: coinFlip 0.25s infinite linear;
}
@keyframes coinFlip {
  0% { transform: rotateY(0deg) scale(1.1); }
  50% { transform: rotateY(180deg) scale(0.9); }
  100% { transform: rotateY(360deg) scale(1.1); }
}
.coin-inner {
  width: 16px;
  height: 16px;
  border: 1px solid #3a2e1d;
  background: #241a10;
  font-size: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #e6d0aa;
}

/* 宣纸画板 */
.canvas-body {
  background: #f7f4eb;
  border: 1px solid #dcd3c1;
  border-radius: 4px;
  overflow: hidden;
  position: relative;
  cursor: crosshair;
}
.brush-canvas {
  width: 100%;
  height: 84px;
  display: block;
}
.ink-toggles {
  display: flex;
  gap: 4px;
}
.ink-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid rgba(255,255,255,0.4);
  cursor: pointer;
}
.ink-dot.black { background: #1a1714; }
.ink-dot.vermilion { background: #b8362b; }
.ink-dot.on { box-shadow: 0 0 0 2px #fff; }

.stamp-mark {
  position: absolute;
  width: 24px;
  height: 24px;
  border: 1.5px solid #b8362b;
  color: #b8362b;
  font-size: 9px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 2px;
  pointer-events: none;
  transform: rotate(-8deg);
}

/* 编钟 */
.chime-body {
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-bell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.mini-bell.vibrating {
  animation: bellVibe 0.15s infinite alternate;
}
@keyframes bellVibe {
  from { transform: rotate(-3deg); }
  to { transform: rotate(3deg); }
}
.bell-body {
  font-size: 38px;
  filter: drop-shadow(0 4px 6px rgba(0,0,0,0.4));
}
.bell-zones {
  display: flex;
  gap: 6px;
  margin-top: -6px;
}
.hit-zone {
  font-size: 9px;
  padding: 2px 5px;
  border-radius: 2px;
  background: rgba(255,255,255,0.15);
  border: 1px solid rgba(255,255,255,0.3);
  color: #ffd700;
  cursor: pointer;
  transition: all 0.15s;
}
.hit-zone:hover {
  background: #8c2b22;
  color: #fff;
}
</style>
