<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// 刻漏制式
interface ClepsydraType {
  id: string
  name: string
  dynasty: string
  creator: string
  desc: string
  mode: 'lotus' | 'balance'
}

const CLEPSYDRAS: ClepsydraType[] = [
  {
    id: 'lotus',
    name: '北宋燕肃莲花刻漏',
    dynasty: '北宋 · 天圣八年 (1030)',
    creator: '龙图阁直学士 燕肃',
    desc: '平水壶侧设漫流口以保恒压，渴乌金针匀速滴水，箭尺穿莲心浮出。两宋司天监定为官漏。',
    mode: 'lotus',
  },
  {
    id: 'balance',
    name: '北宋沈括衡重秤漏',
    dynasty: '北宋 · 熙宁七年 (1074)',
    creator: '提举司天监 沈括',
    desc: '改浮舟水深为天平称重。以水重衡量时光流逝，排除了沉渣阻力与气温缩胀对水深的干扰。',
    mode: 'balance',
  },
]

const currentTypeIndex = ref(0)
const currentClepsydra = computed(() => CLEPSYDRAS[currentTypeIndex.value]!)

// 十二时辰与百刻系统 (宋代一日一百刻，每时辰八刻三分之一)
const SHICHEN_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const TOTAL_KE = 100 // 一天百刻

// 模拟状态
const waterLevelReservoir = ref(85) // 上水柜水量 %
const waterLevelBalance = ref(60) // 平水壶水量 % (漫流线在 60%)
const waterReceived = ref(18.5) // 受水壶已累积水量 % (0 ~ 100 对应 0 ~ 100 刻)
const timeSpeed = ref(1) // 演示倍速：1x, 5x, 20x
const siphonActive = ref(true)
const bubblesCount = ref(0)

// 计算当前时辰与刻数
const currentKe = computed(() => {
  return (waterReceived.value).toFixed(1)
})

const currentShichenIndex = computed(() => {
  const fraction = waterReceived.value / TOTAL_KE
  return Math.floor(fraction * 12) % 12
})

const currentShichenName = computed(() => {
  return SHICHEN_NAMES[currentShichenIndex.value]!
})

const currentShichenSub = computed(() => {
  const fraction = (waterReceived.value / TOTAL_KE) * 12
  const sub = fraction - Math.floor(fraction)
  return sub < 0.5 ? '初' : '正'
})

// 昼夜氛围色彩 (随当前时辰动态流转)
const diurnalAtmosphere = computed(() => {
  const sc = currentShichenIndex.value
  if (sc === 0 || sc === 11) return 'night' // 子、亥 (子夜深墨)
  if (sc === 1 || sc === 2) return 'dawn' // 丑、寅 (五更破晓)
  if (sc === 3 || sc === 4) return 'morning' // 卯、辰 (旭日初升)
  if (sc === 5 || sc === 6) return 'noon' // 巳、午 (正午朗曜)
  if (sc === 7 || sc === 8) return 'afternoon' // 未、申 (斜阳晚照)
  return 'dusk' // 酉、戌 (暮色苍茫)
})

// 物理滴水模拟
interface WaterDrop {
  x: number
  y: number
  vy: number
  alpha: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animFrameId: number | null = null
const drops: WaterDrop[] = []
let lastDropTime = 0
let lastHourReported = -1

// 添满上水柜
function refillReservoir(): void {
  waterLevelReservoir.value = 100
  sfx.waterPour(0.08)
  sfx.waterRipple(0.06)
}

// 疏通渴乌
function clearSiphon(): void {
  bubblesCount.value = 0
  siphonActive.value = true
  sfx.clepsydraSiphonGurgle(0.06)
  sfx.haptic(14)
}

// 倒空受水壶还初
function resetWaterPot(): void {
  waterReceived.value = 0
  sfx.waterPour(0.06)
  sfx.woodClack(0.06)
  sfx.haptic(20)
}

// 调节倍速
function setSpeed(sp: number): void {
  timeSpeed.value = sp
  sfx.tick()
}

// 切换刻漏制式
function switchClepsydra(idx: number): void {
  currentTypeIndex.value = idx
  sfx.chime(idx === 0 ? 523.25 : 440, 1.2, 0.07)
}

// 手动拔插箭尺
function adjustArrowStaff(val: number): void {
  waterReceived.value = Math.max(0, Math.min(100, val))
  sfx.woodSlide(0.03)
}

// 主渲染与物理步进循环
function render(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = canvas.width
  const height = canvas.height
  ctx.clearRect(0, 0, width, height)

  const now = performance.now()
  const dropInterval = (600 / timeSpeed.value)

  // 1. 滴水产生逻辑
  if (siphonActive.value && waterLevelReservoir.value > 0 && now - lastDropTime > dropInterval) {
    lastDropTime = now

    // 上水柜缓慢消耗
    waterLevelReservoir.value = Math.max(0, waterLevelReservoir.value - 0.03 * timeSpeed.value)

    // 受水壶匀速累积
    if (waterReceived.value < TOTAL_KE) {
      waterReceived.value = Math.min(TOTAL_KE, waterReceived.value + 0.065 * timeSpeed.value)
    }

    // 金针滴嘴坐标
    const nozzleX = width * 0.5
    const nozzleY = 175
    drops.push({
      x: nozzleX + (Math.random() - 0.5) * 2,
      y: nozzleY,
      vy: 1.8,
      alpha: 0.95,
    })

    // 水滴声 (倍速较高时降低频率以免轰鸣)
    if (timeSpeed.value <= 5 || Math.random() < 0.25) {
      sfx.clepsydraDrop(1.0 + (waterReceived.value / TOTAL_KE) * 0.4, 0.045)
    }

    // 整时辰鸣磬 (每度过一个时辰)
    const currentHour = currentShichenIndex.value
    if (currentHour !== lastHourReported && lastHourReported !== -1) {
      sfx.clepsydraHourBell(0.08)
    }
    lastHourReported = currentHour
  }

  // 2. 绘制装置背景架构与水柜 (Apparatus Structure)
  // 上柜 · 天池贮水柜 (Top Reservoir)
  const topBoxX = width * 0.3
  const topBoxY = 25
  const topBoxW = width * 0.4
  const topBoxH = 65

  // 柜体木框与青铜胆
  ctx.fillStyle = '#3a2b20'
  ctx.fillRect(topBoxX - 6, topBoxY - 4, topBoxW + 12, topBoxH + 8)
  ctx.fillStyle = '#1c2824'
  ctx.fillRect(topBoxX, topBoxY, topBoxW, topBoxH)

  // 天池水体
  const resH = (waterLevelReservoir.value / 100) * (topBoxH - 8)
  const resY = topBoxY + topBoxH - 4 - resH
  ctx.fillStyle = 'rgba(70, 135, 115, 0.75)'
  ctx.fillRect(topBoxX + 4, resY, topBoxW - 8, resH)

  ctx.font = '11px serif'
  ctx.fillStyle = '#d4af37'
  ctx.fillText('天池贮水柜', topBoxX + 10, topBoxY + 18)

  // 中层 · 平水壶与漫流管 (Middle Balancing Tank & Constant Siphon)
  const midBoxX = width * 0.36
  const midBoxY = 115
  const midBoxW = width * 0.28
  const midBoxH = 60

  ctx.fillStyle = '#2f241a'
  ctx.fillRect(midBoxX - 5, midBoxY - 3, midBoxW + 10, midBoxH + 6)
  ctx.fillStyle = '#19241f'
  ctx.fillRect(midBoxX, midBoxY, midBoxW, midBoxH)

  // 平水壶恒定水体
  const balH = 34
  const balY = midBoxY + midBoxH - 4 - balH
  ctx.fillStyle = 'rgba(80, 150, 130, 0.85)'
  ctx.fillRect(midBoxX + 4, balY, midBoxW - 8, balH)

  // 漫流孔与溢流虚线 (Overflow Spout on Left)
  ctx.strokeStyle = 'rgba(180, 220, 205, 0.6)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(midBoxX + 4, balY + 2)
  ctx.lineTo(midBoxX - 18, balY + 8)
  ctx.lineTo(midBoxX - 18, midBoxY + midBoxH + 12)
  ctx.stroke()

  ctx.fillStyle = '#a8947f'
  ctx.fillText('漫流保恒压', midBoxX - 68, balY + 6)

  // 铜渴乌虹吸曲管 (Siphon Pipe from Top to Mid)
  ctx.strokeStyle = '#c29a4a'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(topBoxX + topBoxW * 0.5, topBoxY + topBoxH - 12)
  ctx.lineTo(topBoxX + topBoxW * 0.5, topBoxY + topBoxH + 10)
  ctx.lineTo(midBoxX + midBoxW * 0.5, topBoxY + topBoxH + 10)
  ctx.lineTo(midBoxX + midBoxW * 0.5, midBoxY + 6)
  ctx.stroke()

  // 渴乌出水滴嘴 (Nozzle at Bottom of Mid Tank)
  ctx.fillStyle = '#d4af37'
  ctx.beginPath()
  ctx.moveTo(width * 0.5 - 4, midBoxY + midBoxH)
  ctx.lineTo(width * 0.5 + 4, midBoxY + midBoxH)
  ctx.lineTo(width * 0.5, midBoxY + midBoxH + 8)
  ctx.closePath()
  ctx.fill()

  // 3. 绘制落下水滴粒子
  for (let i = drops.length - 1; i >= 0; i--) {
    const drop = drops[i]!
    drop.y += drop.vy
    drop.vy += 0.22

    // 绘制水珠
    ctx.beginPath()
    ctx.arc(drop.x, drop.y, 2.8, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(185, 235, 220, ${drop.alpha.toFixed(2)})`
    ctx.fill()

    // 坠入下层受水壶水面
    const botWaterY = 240 + (1 - waterReceived.value / TOTAL_KE) * 110
    if (drop.y >= botWaterY) {
      drops.splice(i, 1)
    }
  }

  // 4. 下层 · 箭壶与莲花底座 (Bottom Receiving Pot)
  const botBoxX = width * 0.32
  const botBoxY = 220
  const botBoxW = width * 0.36
  const botBoxH = 145

  if (currentClepsydra.value.mode === 'lotus') {
    // 莲花漏模式：青铜箭壶 + 浮舟 + 莲心出箭
    ctx.fillStyle = '#3a2b20'
    ctx.fillRect(botBoxX - 6, botBoxY - 4, botBoxW + 12, botBoxH + 8)
    ctx.fillStyle = '#141d1a'
    ctx.fillRect(botBoxX, botBoxY, botBoxW, botBoxH)

    // 受水壶累积水体
    const recH = (waterReceived.value / TOTAL_KE) * 115
    const recY = botBoxY + botBoxH - 4 - recH
    ctx.fillStyle = 'rgba(65, 125, 105, 0.85)'
    ctx.fillRect(botBoxX + 4, recY, botBoxW - 8, recH)

    // 水面杉木浮舟 (Wooden Float)
    const floatY = recY - 6
    ctx.fillStyle = '#8a6542'
    ctx.strokeStyle = '#4a3320'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(botBoxX + 18, floatY, botBoxW - 36, 12, 3)
    ctx.fill()
    ctx.stroke()

    // 铜铸箭尺 (Graduated Bronze Arrow Staff rising from float)
    const staffX = width * 0.5
    const staffH = 220
    const staffTopY = floatY - staffH + 15
    ctx.fillStyle = '#d4af37'
    ctx.strokeStyle = '#6b5118'
    ctx.lineWidth = 1.5
    ctx.fillRect(staffX - 5, staffTopY, 10, staffH)
    ctx.strokeRect(staffX - 5, staffTopY, 10, staffH)

    // 箭尺刻度线 (Graduation Marks)
    ctx.strokeStyle = '#2a1e0b'
    ctx.lineWidth = 1
    for (let k = 0; k < 20; k++) {
      const yLine = staffTopY + k * 11
      ctx.beginPath()
      ctx.moveTo(staffX - 5, yLine)
      ctx.lineTo(staffX + (k % 5 === 0 ? 5 : 2), yLine)
      ctx.stroke()
    }

    // 壶顶青铜莲花瓣盖 (Lotus Petal Cap)
    ctx.save()
    ctx.translate(width * 0.5, botBoxY)
    ctx.fillStyle = '#4f6b55'
    ctx.strokeStyle = '#1d2a20'
    ctx.lineWidth = 2
    // 八瓣莲花造型
    for (let p = -3; p <= 3; p++) {
      ctx.beginPath()
      ctx.ellipse(p * 14, 0, 10, 16, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    // 莲花心指示红针 (Pointer at Lotus Core)
    ctx.fillStyle = 'var(--color-vermilion, #b83b2e)'
    ctx.beginPath()
    ctx.moveTo(-7, -4)
    ctx.lineTo(7, -4)
    ctx.lineTo(0, -14)
    ctx.closePath()
    ctx.fill()
    ctx.restore()

  } else {
    // 沈括衡重秤漏模式 (Shen Kuo's Steelyard Balance)
    const balanceX = width * 0.5
    const balanceY = botBoxY + 50
    // 天平秤杆倾角受重量影响
    const tilt = (waterReceived.value / TOTAL_KE) * 0.25 - 0.12

    ctx.save()
    ctx.translate(balanceX, balanceY)
    ctx.rotate(tilt)

    // 秤杆 (Scale Beam)
    ctx.strokeStyle = '#a87948'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-110, 0)
    ctx.lineTo(110, 0)
    ctx.stroke()

    // 承水秤盘 (Receiving Pan on Left)
    ctx.strokeStyle = '#d4af37'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-90, 0)
    ctx.lineTo(-105, 45)
    ctx.moveTo(-90, 0)
    ctx.lineTo(-75, 45)
    ctx.stroke()
    ctx.fillStyle = '#4a5d52'
    ctx.beginPath()
    ctx.ellipse(-90, 45, 24, 8, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // 铜秤砣 (Counterweight on Right)
    ctx.fillStyle = '#b89035'
    ctx.fillRect(60, -2, 22, 28)

    ctx.restore()

    // 支架底座 (Fulcrum Stand)
    ctx.fillStyle = '#3a2b20'
    ctx.fillRect(balanceX - 8, balanceY, 16, 75)
    ctx.fillRect(balanceX - 45, balanceY + 70, 90, 12)
  }

  animFrameId = requestAnimationFrame(render)
}

onMounted(() => {
  sfx.clepsydraHourBell(0.06)
  render()
})

onBeforeUnmount(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId)
})
</script>

<template>
  <div class="kelou-workbench" :class="diurnalAtmosphere">
    <div class="kl-container safe-x">
      <!-- 页面版口 -->
      <header class="kl-header">
        <div class="kl-colophon">
          <span class="kl-colo-tag">大宋天工律历 · 卷二十八</span>
          <span class="kl-colo-divider">/</span>
          <span class="kl-colo-title">北宋燕肃莲花刻漏 · 渴乌虹吸恒水位水钟工坊</span>
          <span class="kl-colo-divider">/</span>
          <span class="kl-colo-date">天圣八年直龙图阁定式</span>
        </div>

        <div class="kl-title-row">
          <div class="kl-title-group">
            <h1 class="kl-title">莲花漏与渴乌水钟</h1>
            <p class="kl-subtitle">平水壶漫流恒水头 · 渴乌金针匀滴 · 莲心浮舟箭尺 · 沈括衡重秤漏</p>
          </div>
          <div class="kl-actions">
            <button class="kl-btn ghost" @click="router.push('/duobaoge')">
              ← 案头多宝阁
            </button>
            <button class="kl-btn primary" @click="refillReservoir">
              💧 添满贮水天池
            </button>
          </div>
        </div>
      </header>

      <!-- 主网格分栏 -->
      <div class="kl-grid">
        <!-- 左侧水钟推演舞台 -->
        <div class="kl-stage-card">
          <!-- 顶部状态栏 -->
          <div class="kl-stage-head">
            <div class="kl-indicator-group">
              <span class="ind-shichen">
                当前时刻：<b>【{{ currentShichenName }}{{ currentShichenSub }}】</b>
              </span>
              <span class="ind-stat">
                百刻进程：<b>{{ currentKe }} 刻</b> / 100
              </span>
              <span class="ind-stat">
                天池储水：<b>{{ waterLevelReservoir.toFixed(0) }}%</b>
              </span>
              <span class="ind-stat">
                平水壶：<b>{{ waterLevelBalance }}% (漫流恒压)</b>
              </span>
              <span class="ind-stat">
                虹吸压强：<b>恒定 (ρgh₀)</b>
              </span>
            </div>

            <div class="kl-stage-quick-btns">
              <button class="sq-btn" title="消除虹吸气泡" @click="clearSiphon">
                疏通渴乌
              </button>
              <button class="sq-btn" title="倒空受水壶还初" @click="resetWaterPot">
                倾壶归零
              </button>
            </div>
          </div>

          <!-- Canvas 刻漏微物理架构视窗 -->
          <div class="kl-canvas-wrapper">
            <canvas
              ref="canvasRef"
              class="kl-canvas"
              width="600"
              height="390"
            ></canvas>

            <!-- 浮舟箭尺刻度指示卡 -->
            <div class="staff-indicator-panel">
              <div class="sip-title">莲心铜针读数</div>
              <div class="sip-clock">{{ currentShichenName }}时 · {{ currentShichenSub }}</div>
              <div class="sip-sub">一日百刻之第 {{ currentKe }} 刻</div>
            </div>
          </div>

          <!-- 底部时空调动滑块 -->
          <div class="kl-staff-slider-box">
            <div class="slider-head">
              <span>手工提拉箭尺 (巡历十二时辰)</span>
              <span class="slider-val">{{ currentShichenName }}时{{ currentShichenSub }} ({{ currentKe }} 刻)</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="0.5"
              :value="waterReceived"
              class="staff-range"
              @input="adjustArrowStaff(Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>

        <!-- 右侧物理与史料控制面板 -->
        <div class="kl-panel-card">
          <!-- 1. 刻漏制式选择 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">法</span>
              <h3 class="sec-title">大宋刻漏法度</h3>
            </div>
            <div class="clepsydra-list">
              <button
                v-for="(c, idx) in CLEPSYDRAS"
                :key="c.id"
                class="clep-btn"
                :class="{ active: currentTypeIndex === idx }"
                @click="switchClepsydra(idx)"
              >
                <div class="cb-name">{{ c.name }}</div>
                <div class="cb-sub">{{ c.dynasty }} ｜ {{ c.creator }}</div>
              </button>
            </div>
          </section>

          <!-- 2. 滴水倍速控制 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">律</span>
              <h3 class="sec-title">水流滴度与时光流速</h3>
            </div>
            <div class="speed-row">
              <button
                class="speed-btn"
                :class="{ active: timeSpeed === 1 }"
                @click="setSpeed(1)"
              >
                常律滴漏 (1x 真实古水钟)
              </button>
              <button
                class="speed-btn"
                :class="{ active: timeSpeed === 5 }"
                @click="setSpeed(5)"
              >
                观象五倍 (5x 水流微疾)
              </button>
              <button
                class="speed-btn"
                :class="{ active: timeSpeed === 20 }"
                @click="setSpeed(20)"
              >
                巡历飞流 (20x 昼夜流转)
              </button>
            </div>
          </section>

          <!-- 3. 先贤文献考证 -->
          <section class="panel-section scholarship">
            <div class="section-head">
              <span class="sec-glyph">经</span>
              <h3 class="sec-title">《宋史 · 律历志》原典考证</h3>
            </div>
            <blockquote class="kl-quote">
              “天圣八年，直龙图阁燕肃上莲花漏法。旧漏凡二十有二，其原同出于天池，而下注者浅深不常，故迟速不能齐。肃乃造平水壶，侧设溢流，使天池注平水壶者常均，平水壶注箭壶者恒平。”
            </blockquote>
            <div class="kl-quote-author">—— 元 · 脱脱《宋史 · 律历志》</div>

            <div class="physics-note">
              <b>流体力学解密：</b>托里拆利定律表明出水速度 $v = \sqrt{2gh}$。古法单漏因水位 $h$ 不断下沉导致滴速递减。燕肃在中层引入平水壶与侧面漫流口，使水平面始终溢流恒定在 $h_0$，形成世界科技史上最早的**恒定水头虹吸管（Constant Head Siphon）**，实现了极其精准的匀速物理时间基准。
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kelou-workbench {
  min-height: 100vh;
  background: var(--color-bg, #f7f4ed);
  color: var(--color-text, #2a2421);
  padding: 1.5rem 1rem 3rem;
  box-sizing: border-box;
  transition: background 0.6s ease;
}

/* 昼夜天光渐变 */
.kelou-workbench.night {
  background: #181c20;
  color: #dcd4c7;
}
.kelou-workbench.dawn {
  background: #252b30;
  color: #e5ddd2;
}
.kelou-workbench.morning {
  background: #f7f3e8;
}
.kelou-workbench.noon {
  background: #fdfaf2;
}
.kelou-workbench.afternoon {
  background: #f6eedf;
}
.kelou-workbench.dusk {
  background: #38302b;
  color: #eeddc8;
}

.kl-container {
  max-width: 1180px;
  margin: 0 auto;
}

/* 顶部版口 */
.kl-header {
  border-bottom: 2px solid var(--color-ink, #2a2421);
  padding-bottom: 1rem;
  margin-bottom: 1.5rem;
}

.kl-colophon {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.8rem;
  color: var(--color-text-muted, #7c6c5e);
  margin-bottom: 0.4rem;
  font-family: var(--font-display, "STKaiti", serif);
}

.kl-colo-tag {
  color: var(--color-vermilion, #b83b2e);
  font-weight: 700;
}

.kl-colo-divider {
  opacity: 0.4;
}

.kl-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
}

.kl-title {
  margin: 0;
  font-size: 1.85rem;
  font-weight: 800;
  font-family: var(--font-display, "STKaiti", serif);
  letter-spacing: 0.06em;
}

.kl-subtitle {
  margin: 0.3rem 0 0;
  font-size: 0.95rem;
  opacity: 0.85;
}

.kl-actions {
  display: flex;
  gap: 0.75rem;
}

.kl-btn {
  padding: 0.45rem 1.1rem;
  border-radius: 3px;
  font-size: 0.88rem;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.18s ease;
}

.kl-btn.primary {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border: 1px solid var(--color-vermilion, #b83b2e);
}

.kl-btn.primary:hover {
  background: #982a20;
}

.kl-btn.ghost {
  background: transparent;
  border: 1px solid rgba(140, 115, 85, 0.35);
  color: inherit;
}

.kl-btn.ghost:hover {
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

/* 主网格 */
.kl-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

@media (max-width: 960px) {
  .kl-grid {
    grid-template-columns: 1fr;
  }
}

/* 左侧舞台卡片 */
.kl-stage-card {
  background: rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(140, 115, 85, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  border-radius: 4px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
}

.kl-stage-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-bottom: 0.8rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed rgba(140, 115, 85, 0.25);
}

.kl-indicator-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.ind-shichen {
  padding: 0.2rem 0.6rem;
  background: rgba(184, 59, 46, 0.12);
  border: 1px solid var(--color-vermilion, #b83b2e);
  border-radius: 3px;
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--color-vermilion, #b83b2e);
}

.ind-stat {
  font-size: 0.82rem;
  opacity: 0.85;
}

.kl-stage-quick-btns {
  display: flex;
  gap: 0.4rem;
}

.sq-btn {
  padding: 0.25rem 0.65rem;
  font-size: 0.78rem;
  border: 1px solid rgba(140, 115, 85, 0.3);
  background: rgba(255, 255, 255, 0.6);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.sq-btn:hover {
  background: #fff;
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

/* 画布视口 */
.kl-canvas-wrapper {
  position: relative;
  width: 100%;
  background: rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(140, 115, 85, 0.3);
  border-radius: 4px;
  overflow: hidden;
}

.kl-canvas {
  width: 100%;
  height: auto;
  display: block;
}

.staff-indicator-panel {
  position: absolute;
  top: 14px;
  right: 14px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(140, 115, 85, 0.35);
  border-radius: 4px;
  padding: 0.6rem 0.85rem;
  text-align: right;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  color: #2a2421;
}

.sip-title {
  font-size: 0.72rem;
  color: #7c6856;
}

.sip-clock {
  font-size: 1.15rem;
  font-weight: 800;
  font-family: var(--font-display, "STKaiti", serif);
  color: var(--color-vermilion, #b83b2e);
}

.sip-sub {
  font-size: 0.76rem;
  color: #5c4a3d;
}

/* 箭尺滑块 */
.kl-staff-slider-box {
  margin-top: 1rem;
  padding: 0.65rem 0.85rem;
  background: rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(140, 115, 85, 0.2);
  border-radius: 4px;
}

.slider-head {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  margin-bottom: 0.4rem;
}

.slider-val {
  font-weight: 700;
  color: var(--color-vermilion, #b83b2e);
}

.staff-range {
  width: 100%;
  accent-color: var(--color-vermilion, #b83b2e);
  cursor: pointer;
}

/* 右侧面板 */
.kl-panel-card {
  background: rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(140, 115, 85, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  border-radius: 4px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.panel-section {
  border-bottom: 1px dashed rgba(140, 115, 85, 0.25);
  padding-bottom: 1.1rem;
}

.panel-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: 0.75rem;
}

.sec-glyph {
  width: 1.4rem;
  height: 1.4rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  font-size: 0.75rem;
  border-radius: 2px;
  font-family: var(--font-display, "STKaiti", serif);
}

.sec-title {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  font-family: var(--font-display, "STKaiti", serif);
  letter-spacing: 0.04em;
}

/* 刻漏按钮 */
.clepsydra-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.clep-btn {
  padding: 0.55rem 0.75rem;
  text-align: left;
  border: 1px solid rgba(140, 115, 85, 0.25);
  background: rgba(255, 255, 255, 0.4);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
  color: inherit;
}

.clep-btn:hover {
  background: rgba(255, 255, 255, 0.8);
  border-color: var(--color-vermilion, #b83b2e);
}

.clep-btn.active {
  border-color: var(--color-vermilion, #b83b2e);
  background: rgba(184, 59, 46, 0.08);
}

.cb-name {
  font-size: 0.92rem;
  font-weight: 700;
}

.cb-sub {
  font-size: 0.76rem;
  opacity: 0.75;
  margin-top: 0.2rem;
}

/* 速度按钮行 */
.speed-row {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.speed-btn {
  padding: 0.45rem 0.65rem;
  font-size: 0.82rem;
  text-align: left;
  border: 1px solid rgba(140, 115, 85, 0.25);
  background: rgba(255, 255, 255, 0.4);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
  color: inherit;
}

.speed-btn:hover {
  background: rgba(255, 255, 255, 0.8);
  border-color: var(--color-vermilion, #b83b2e);
}

.speed-btn.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

/* 经典文献 */
.kl-quote {
  margin: 0 0 0.5rem;
  padding: 0.6rem 0.85rem;
  background: rgba(0, 0, 0, 0.03);
  border-left: 3px solid var(--color-vermilion, #b83b2e);
  font-size: 0.86rem;
  line-height: 1.7;
  font-style: italic;
  border-radius: 0 3px 3px 0;
}

.kl-quote-author {
  font-size: 0.78rem;
  text-align: right;
  opacity: 0.75;
  margin-bottom: 0.75rem;
}

.physics-note {
  font-size: 0.8rem;
  line-height: 1.65;
  opacity: 0.85;
  background: rgba(255, 255, 255, 0.4);
  padding: 0.65rem 0.8rem;
  border-radius: 3px;
}
</style>
