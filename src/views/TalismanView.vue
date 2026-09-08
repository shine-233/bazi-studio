<script setup lang="ts">
/**
 * 案头朱砂画符 · 道门灵符工坊
 * ==============================
 * 仿道门正统灵符工坊：太清黄裱纸 / 雷击桃木符板。
 * 支持 4 种传世灵符范本描红与自由无相绘制。
 * 配备高精度贝塞尔压感画笔、敕符大印开光、焚香化符粒子升空动效与高清锦囊护身符导出。
 */
import { computed, onMounted, ref, watch } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

interface TalismanTemplate {
  id: string
  name: string
  deity: string
  purpose: string
  chant: string
  guidePath: string // SVG 符胆骨架路径
}

const TEMPLATES: TalismanTemplate[] = [
  {
    id: 'peace',
    name: '太上老君镇宅平安符',
    deity: '太上混元老君',
    purpose: '驱邪避凶 · 家宅安宁 · 气运升腾',
    chant: '太上敕令，超汝孤魂。天地自然，秽气分散。洞中玄虚，晃朗太元。急急如律令！',
    guidePath: 'M 150 40 L 130 70 L 170 70 Z M 150 80 L 150 160 M 120 120 Q 150 140 180 120 M 130 180 L 170 180 M 150 180 L 150 280 Q 120 320 150 360 Q 180 320 150 280 M 110 240 Q 150 220 190 240 M 130 380 L 150 410 L 170 380',
  },
  {
    id: 'wisdom',
    name: '文昌魁星点斗智慧符',
    deity: '梓潼文昌帝君',
    purpose: '金榜题名 · 开智明理 · 魁星踢斗',
    chant: '奎星朗照，文光万丈。独占鳌头，朱笔点元。所向通达，万事顺遂。急急如律令！',
    guidePath: 'M 150 40 L 150 100 M 120 70 L 180 70 M 130 110 Q 150 130 170 110 M 150 130 L 150 220 M 110 160 L 190 160 M 120 220 L 180 220 M 150 220 Q 110 270 130 340 Q 150 380 170 340 L 180 300',
  },
  {
    id: 'wealth',
    name: '紫微星君聚宝招财符',
    deity: '中天紫微北极太皇大帝',
    purpose: '财源广进 · 货殖通利 · 贵人扶持',
    chant: '北斗注生，紫微高照。五方财童，引财入库。利涉大川，富室如山。急急如律令！',
    guidePath: 'M 150 35 L 140 60 L 160 60 Z M 130 80 Q 150 65 170 80 M 150 80 L 150 180 M 120 130 L 180 130 M 110 190 Q 150 210 190 190 M 150 210 L 150 320 M 120 270 L 180 270 M 130 350 Q 150 390 170 350',
  },
  {
    id: 'health',
    name: '天官赐福延寿益算符',
    deity: '上元赐福一品天官大帝',
    purpose: '身心安和 · 祛病延年 · 灾愆消除',
    chant: '天官赐福，地官赦罪。水官解厄，保命延年。元神稳固，万病回春。急急如律令！',
    guidePath: 'M 150 40 Q 120 60 150 80 Q 180 60 150 40 M 150 80 L 150 200 M 120 140 Q 150 160 180 140 M 115 220 L 185 220 M 150 220 Q 110 290 150 360 Q 190 290 150 220 M 130 380 L 170 380',
  },
  {
    id: 'free',
    name: '无相自化·随心自由真符',
    deity: '道法自然',
    purpose: '直抒胸臆 · 默祷自化 · 挥毫寄意',
    chant: '人法地，地法天，天法道，道法自然。心之所念，万神咸听。',
    guidePath: '',
  },
]

// 底材与墨色选项
type SubstrateType = 'huangbiao' | 'taomu' | 'wumu' | 'gold'
type InkColor = 'cinnabar' | 'gold' | 'ink'

const currentTemplateId = ref<string>('peace')
const currentSubstrate = ref<SubstrateType>('huangbiao')
const currentInk = ref<InkColor>('cinnabar')
const brushSize = ref<number>(5)

const isConsecrated = ref<boolean>(false)
const isBurning = ref<boolean>(false)
const isBurnComplete = ref<boolean>(false)
const showIncenseSmoke = ref<boolean>(true)

const currentTemplate = computed(() => {
  return TEMPLATES.find((t) => t.id === currentTemplateId.value) ?? TEMPLATES[0]!
})

// 画布相关
const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let isDrawing = false
let lastX = 0
let lastY = 0
let strokeHistory: ImageData[] = []

const inkColorsMap: Record<InkColor, string> = {
  cinnabar: '#c93b2b',
  gold: '#d4a34b',
  ink: '#1c1917',
}

function initCanvas(): void {
  const cvs = canvasRef.value
  if (!cvs) return
  const rect = cvs.getBoundingClientRect()
  cvs.width = rect.width * 2
  cvs.height = rect.height * 2
  ctx = cvs.getContext('2d')
  if (ctx) {
    ctx.scale(2, 2)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }
}

function saveState(): void {
  if (!ctx || !canvasRef.value) return
  const cvs = canvasRef.value
  const imgData = ctx.getImageData(0, 0, cvs.width, cvs.height)
  strokeHistory.push(imgData)
  if (strokeHistory.length > 20) strokeHistory.shift()
}

function undo(): void {
  if (!ctx || !canvasRef.value || strokeHistory.length === 0) return
  strokeHistory.pop() // 当前状态
  const prev = strokeHistory[strokeHistory.length - 1]
  const cvs = canvasRef.value
  ctx.clearRect(0, 0, cvs.width, cvs.height)
  if (prev) {
    ctx.putImageData(prev, 0, 0)
  }
  sfx.flip(0.04)
}

function clearCanvas(): void {
  if (!ctx || !canvasRef.value) return
  const cvs = canvasRef.value
  ctx.clearRect(0, 0, cvs.width, cvs.height)
  strokeHistory = []
  isConsecrated.value = false
  isBurnComplete.value = false
  sfx.woodClack(0.06)
}

function startDraw(e: MouseEvent | TouchEvent): void {
  if (isBurning.value || isBurnComplete.value) return
  isDrawing = true
  const pos = getPos(e)
  lastX = pos.x
  lastY = pos.y
  saveState()
  sfx.brush(0.02)
  sfx.haptic(8)
}

function draw(e: MouseEvent | TouchEvent): void {
  if (!isDrawing || !ctx) return
  const pos = getPos(e)
  
  ctx.strokeStyle = inkColorsMap[currentInk.value]
  ctx.lineWidth = brushSize.value
  ctx.shadowColor = currentInk.value === 'gold' ? 'rgba(212, 163, 75, 0.4)' : 'rgba(201, 59, 43, 0.3)'
  ctx.shadowBlur = currentInk.value === 'gold' ? 3 : 1

  ctx.beginPath()
  ctx.moveTo(lastX, lastY)
  // 二次贝塞尔曲线平滑连接
  const midX = (lastX + pos.x) / 2
  const midY = (lastY + pos.y) / 2
  ctx.quadraticCurveTo(lastX, lastY, midX, midY)
  ctx.stroke()

  lastX = pos.x
  lastY = pos.y

  if (Math.random() < 0.15) {
    sfx.brush(0.015)
  }
}

function endDraw(): void {
  isDrawing = false
}

function getPos(e: MouseEvent | TouchEvent): { x: number; y: number } {
  const cvs = canvasRef.value
  if (!cvs) return { x: 0, y: 0 }
  const r = cvs.getBoundingClientRect()
  if ('touches' in e && e.touches[0]) {
    return {
      x: e.touches[0].clientX - r.left,
      y: e.touches[0].clientY - r.top,
    }
  }
  const me = e as MouseEvent
  return {
    x: me.clientX - r.left,
    y: me.clientY - r.top,
  }
}

// 敕符开光：盖朱砂道印
function consecrate(): void {
  if (isConsecrated.value) return
  isConsecrated.value = true
  sfx.sealStamp(0.12)
  sfx.incantation(0.09)
  sfx.haptic([20, 50, 30])
  toast('已受太上法印敕令开光 · 威灵内蕴')
}

// 焚香化符：烟灰升空粒子动效
const embers = ref<Array<{ id: number; x: number; y: number; speedY: number; size: number; opacity: number }>>([])
function burnTalisman(): void {
  if (isBurning.value) return
  isBurning.value = true
  sfx.fireCrackle(0.08)
  sfx.haptic([10, 40, 10, 50])

  // 生成升空火星粒子
  embers.value = Array.from({ length: 45 }, (_, i) => ({
    id: i,
    x: Math.random() * 260 + 20,
    y: Math.random() * 80 + 360,
    speedY: Math.random() * 2.5 + 1.5,
    size: Math.random() * 4 + 2,
    opacity: Math.random() * 0.8 + 0.2,
  }))

  setTimeout(() => {
    isBurning.value = false
    isBurnComplete.value = true
    embers.value = []
    sfx.chime(528, 2.0, 0.06)
  }, 2200)
}

function resetTalisman(): void {
  clearCanvas()
  isBurnComplete.value = false
  isConsecrated.value = false
  sfx.flip(0.06)
}

// 结缘请符：导出符箓图片
function exportAmulet(): void {
  const cvs = canvasRef.value
  if (!cvs) return
  sfx.ding()
  sfx.haptic(15)

  // 创建合成离屏画布（带有宣纸底色与印章）
  const offCvs = document.createElement('canvas')
  offCvs.width = 600
  offCvs.height = 960
  const offCtx = offCvs.getContext('2d')
  if (!offCtx) return

  // 1. 底色
  if (currentSubstrate.value === 'huangbiao') {
    offCtx.fillStyle = '#f5dfa2'
  } else if (currentSubstrate.value === 'taomu') {
    offCtx.fillStyle = '#8f4f36'
  } else if (currentSubstrate.value === 'wumu') {
    offCtx.fillStyle = '#2b231d'
  } else {
    offCtx.fillStyle = '#faf4df'
  }
  offCtx.fillRect(0, 0, 600, 960)

  // 2. 双边框
  offCtx.strokeStyle = '#c93b2b'
  offCtx.lineWidth = 4
  offCtx.strokeRect(24, 24, 552, 912)
  offCtx.lineWidth = 1
  offCtx.strokeRect(32, 32, 536, 896)

  // 3. 符文
  offCtx.drawImage(cvs, 0, 0, cvs.width, cvs.height, 50, 100, 500, 750)

  // 4. 印章
  if (isConsecrated.value) {
    offCtx.fillStyle = '#c93b2b'
    offCtx.font = 'bold 36px serif'
    offCtx.fillText('道經師寶', 220, 840)
  }

  // 5. 导出
  const url = offCvs.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `天机阁·${currentTemplate.value.name}.png`
  a.click()
  toast('灵符已结缘请下，可存入手机护身')
}

watch(currentTemplateId, () => {
  clearCanvas()
  sfx.flip(0.05)
})

onMounted(() => {
  initCanvas()
  window.addEventListener('resize', initCanvas)
  sfx.incantation(0.06)
})
</script>

<template>
  <div class="talisman-page">
    <div class="talisman-container safe-x">
      <!-- 卷头版首 -->
      <header class="tal-header">
        <div class="tal-title-box">
          <span class="tal-badge" aria-hidden="true">敕令</span>
          <div>
            <h1 class="tal-title">案头朱砂画符 · 道门灵符工坊</h1>
            <p class="tal-subtitle">黄裱桃木为胎 · 丹砂泥金为骨 · 遵奉真科手书灵符</p>
          </div>
        </div>

        <div class="incense-banner">
          <div class="incense-pot" title="案头一炷心香">
            <span class="incense-stick"></span>
            <span v-if="showIncenseSmoke" class="smoke-wisp wisp-1"></span>
            <span v-if="showIncenseSmoke" class="smoke-wisp wisp-2"></span>
          </div>
          <span class="incense-label">案前凝神清气 · 诚心则灵</span>
        </div>
      </header>

      <!-- 双栏工作台 -->
      <div class="tal-workbench">
        <!-- 左侧：画符法案台 -->
        <main class="tal-altar card">
          <div class="altar-top-bar">
            <span class="altar-tag">【 {{ currentTemplate.name }} 】</span>
            <span class="altar-deity">{{ currentTemplate.deity }}</span>
          </div>

          <p class="tal-chant">诵咒：{{ currentTemplate.chant }}</p>

          <!-- 灵符画卷本尊 -->
          <div
            class="talisman-paper-box"
            :class="[currentSubstrate, { burning: isBurning, burned: isBurnComplete }]"
          >
            <!-- 符头八卦与云纹装饰 -->
            <div class="paper-ornaments">
              <span class="t-corner tl">卍</span>
              <span class="t-head">太 上 敕 令</span>
              <span class="t-corner tr">卍</span>
            </div>

            <!-- 底层范本描红参考路径 (SVG Watermark) -->
            <svg
              v-if="currentTemplate.guidePath && !isBurnComplete"
              class="guide-svg"
              viewBox="0 0 300 460"
            >
              <path :d="currentTemplate.guidePath" class="guide-path" />
            </svg>

            <!-- 手写高灵敏 Canvas -->
            <canvas
              ref="canvasRef"
              class="tal-canvas"
              @mousedown="startDraw"
              @mousemove="draw"
              @mouseup="endDraw"
              @mouseleave="endDraw"
              @touchstart.passive="startDraw"
              @touchmove.passive="draw"
              @touchend.passive="endDraw"
            ></canvas>

            <!-- 敕符印章朱印 -->
            <transition name="seal-drop">
              <div v-if="isConsecrated && !isBurnComplete" class="consecrated-seal" aria-hidden="true">
                <div class="cs-inner">
                  <span>道經</span>
                  <span>師寶</span>
                </div>
              </div>
            </transition>

            <!-- 焚香化符升空火星粒子 -->
            <div v-if="isBurning" class="embers-field" aria-hidden="true">
              <div
                v-for="em in embers"
                :key="em.id"
                class="ember"
                :style="{
                  left: em.x + 'px',
                  top: em.y + 'px',
                  width: em.size + 'px',
                  height: em.size + 'px',
                  opacity: em.opacity,
                  animationDuration: (1.2 / em.speedY) + 's'
                }"
              ></div>
            </div>

            <!-- 化符完成后羽化寄语 -->
            <div v-if="isBurnComplete" class="burn-verdict">
              <span class="verdict-seal">圓滿</span>
              <h3 class="verdict-title">神符已达九天</h3>
              <p class="verdict-text">「香烟缥缈透重霄，所愿所求尽感应」</p>
              <button class="tal-btn primary" @click="resetTalisman">
                再请一符 (洁案重书)
              </button>
            </div>
          </div>

          <!-- 画布操作工具条 -->
          <div class="canvas-controls">
            <div class="brush-size-group">
              <span class="ctrl-label">笔毫：</span>
              <button
                class="size-btn" :class="{ active: brushSize === 3 }"
                @click="brushSize = 3; sfx.tick()"
              >
                细毫 (3px)
              </button>
              <button
                class="size-btn" :class="{ active: brushSize === 6 }"
                @click="brushSize = 6; sfx.tick()"
              >
                中锋 (6px)
              </button>
              <button
                class="size-btn" :class="{ active: brushSize === 10 }"
                @click="brushSize = 10; sfx.tick()"
              >
                大抓笔 (10px)
              </button>
            </div>

            <div class="ctrl-actions">
              <button class="ctrl-btn" title="撤销一笔" @click="undo">撤回</button>
              <button class="ctrl-btn" title="清空符纸" @click="clearCanvas">洗砚清案</button>
            </div>
          </div>
        </main>

        <!-- 右侧：法器与材质选择控制台 -->
        <aside class="tal-sidebar card">
          <!-- 1. 范本选择 -->
          <section class="ctrl-section">
            <h3 class="sec-title">一、择传世正统符胆</h3>
            <div class="template-list">
              <button
                v-for="tmpl in TEMPLATES" :key="tmpl.id"
                class="tmpl-card" :class="{ active: currentTemplateId === tmpl.id }"
                @click="currentTemplateId = tmpl.id"
              >
                <div class="tc-head">
                  <b class="tc-name">{{ tmpl.name }}</b>
                  <span class="tc-deity">{{ tmpl.deity }}</span>
                </div>
                <p class="tc-purpose">{{ tmpl.purpose }}</p>
              </button>
            </div>
          </section>

          <!-- 2. 底板材质 -->
          <section class="ctrl-section">
            <h3 class="sec-title">二、承符神材质</h3>
            <div class="opts-row">
              <button
                class="opt-btn" :class="{ active: currentSubstrate === 'huangbiao' }"
                @click="currentSubstrate = 'huangbiao'; sfx.tick()"
              >
                太清黄裱纸
              </button>
              <button
                class="opt-btn" :class="{ active: currentSubstrate === 'taomu' }"
                @click="currentSubstrate = 'taomu'; sfx.tick()"
              >
                雷击桃木符
              </button>
              <button
                class="opt-btn" :class="{ active: currentSubstrate === 'wumu' }"
                @click="currentSubstrate = 'wumu'; sfx.tick()"
              >
                沉香乌木符
              </button>
              <button
                class="opt-btn" :class="{ active: currentSubstrate === 'gold' }"
                @click="currentSubstrate = 'gold'; sfx.tick()"
              >
                泥金洒金笺
              </button>
            </div>
          </section>

          <!-- 3. 丹墨法水 -->
          <section class="ctrl-section">
            <h3 class="sec-title">三、蘸运笔丹墨</h3>
            <div class="opts-row">
              <button
                class="opt-btn ink cinnabar" :class="{ active: currentInk === 'cinnabar' }"
                @click="currentInk = 'cinnabar'; sfx.tick()"
              >
                雄黄真朱砂
              </button>
              <button
                class="opt-btn ink gold" :class="{ active: currentInk === 'gold' }"
                @click="currentInk = 'gold'; sfx.tick()"
              >
                道门泥金
              </button>
              <button
                class="opt-btn ink pine" :class="{ active: currentInk === 'ink' }"
                @click="currentInk = 'ink'; sfx.tick()"
              >
                徽州焦墨
              </button>
            </div>
          </section>

          <!-- 4. 法事仪轨行动 -->
          <section class="ctrl-section ceremony-section">
            <h3 class="sec-title">四、道法自然 · 敕令行持</h3>
            <div class="ceremony-actions">
              <button
                class="ceremony-btn stamp"
                :disabled="isConsecrated || isBurnComplete"
                @click="consecrate"
              >
                {{ isConsecrated ? '✓ 已加盖道经师宝印' : '按捺大印 · 敕符开光' }}
              </button>

              <button
                class="ceremony-btn burn"
                :disabled="isBurning || isBurnComplete"
                @click="burnTalisman"
              >
                {{ isBurning ? '焚香化符中…' : '焚香化符 · 寄语九天' }}
              </button>

              <button class="ceremony-btn export" @click="exportAmulet">
                结缘请符 · 存锦囊护身图 ↓
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.talisman-page {
  min-height: 100vh;
  padding: var(--sp-4) 0 var(--sp-8);
  background: var(--bg, #f4eee2);
  color: var(--fg, #221c16);
  font-family: var(--serif, serif);
}

.talisman-container {
  max-width: 1200px;
  margin: 0 auto;
}

.tal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.15));
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-4);
  flex-wrap: wrap;
  gap: var(--sp-3);
}

.tal-title-box {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.tal-badge {
  font-family: var(--display, serif);
  background: var(--gold, #b83b26);
  color: #fff;
  font-size: 1.1rem;
  padding: 4px 8px;
  border-radius: 3px;
  box-shadow: inset 0 0 4px rgba(0,0,0,0.3);
}

.tal-title {
  margin: 0;
  font-family: var(--display, serif);
  font-size: var(--fs-display, 1.8rem);
  color: var(--fg, #221c16);
}

.tal-subtitle {
  margin: 2px 0 0;
  font-size: var(--fs-note, 0.85rem);
  color: var(--dim, #665b4f);
}

.incense-banner {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  background: var(--panel-2, rgba(0,0,0,0.03));
  border: 1px solid var(--line, rgba(0,0,0,0.1));
  padding: 6px 14px;
  border-radius: 4px;
}

.incense-pot {
  position: relative;
  width: 18px;
  height: 24px;
  border-bottom: 3px solid #8b5a2b;
  display: flex;
  justify-content: center;
}
.incense-stick {
  width: 2px;
  height: 20px;
  background: #a04020;
  position: relative;
}
.incense-stick::before {
  content: '';
  position: absolute;
  top: 0;
  left: -1px;
  width: 4px;
  height: 4px;
  background: #ff5500;
  border-radius: 50%;
  box-shadow: 0 0 5px #ff5500;
}
.smoke-wisp {
  position: absolute;
  top: -12px;
  width: 6px;
  height: 14px;
  background: radial-gradient(circle, rgba(200,200,200,0.6), transparent);
  border-radius: 50%;
  animation: smokeRise 2.5s infinite ease-out;
}
.wisp-2 {
  animation-delay: 1.2s;
}
@keyframes smokeRise {
  0% { transform: translateY(0) scale(1); opacity: 0.8; }
  100% { transform: translateY(-24px) scale(2.2); opacity: 0; }
}

.incense-label {
  font-size: 0.82rem;
  color: var(--dim, #665b4f);
}

/* 工作台双栏 */
.tal-workbench {
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: var(--sp-4);
  align-items: start;
}
@media (max-width: 860px) {
  .tal-workbench {
    grid-template-columns: 1fr;
  }
}

/* 左侧祭案 */
.tal-altar {
  padding: var(--sp-4);
  background: var(--panel, #fff);
  display: flex;
  flex-direction: column;
  align-items: center;
}
.altar-top-bar {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed var(--line, rgba(0,0,0,0.15));
  padding-bottom: 6px;
  margin-bottom: 6px;
}
.altar-tag {
  font-family: var(--display, serif);
  font-weight: 700;
  color: var(--gold, #b83b26);
  font-size: 1.05rem;
}
.altar-deity {
  font-size: 0.82rem;
  color: var(--dim, #665b4f);
}
.tal-chant {
  font-size: 0.82rem;
  color: var(--dim, #665b4f);
  margin: 0 0 var(--sp-3);
  font-style: italic;
  text-align: center;
  max-width: 440px;
}

/* 符纸外观与材质 */
.talisman-paper-box {
  width: 320px;
  height: 520px;
  position: relative;
  box-shadow: 0 12px 28px rgba(0,0,0,0.18);
  border-radius: 2px;
  margin-bottom: var(--sp-3);
  overflow: hidden;
  transition: all 0.3s ease;
  user-select: none;
}

/* 黄裱纸材质 */
.talisman-paper-box.huangbiao {
  background: #f4dc96;
  border: 4px solid #b89843;
  background-image: radial-gradient(#ead084 15%, transparent 16%);
  background-size: 16px 16px;
}
/* 雷击桃木符材质 */
.talisman-paper-box.taomu {
  background: #6e3a24;
  border: 4px solid #4a2414;
  color: #eed5c2;
}
/* 沉香乌木符材质 */
.talisman-paper-box.wumu {
  background: #231c18;
  border: 4px solid #140f0c;
  color: #dfd3cb;
}
/* 泥金洒金笺 */
.talisman-paper-box.gold {
  background: #fbf6e6;
  border: 4px solid #c8a355;
  background-image: radial-gradient(#d4af37 10%, transparent 11%);
  background-size: 24px 24px;
}

/* 焚香化符动效 */
.talisman-paper-box.burning {
  animation: paperBurn 2.2s forwards ease-in-out;
}
@keyframes paperBurn {
  0% { filter: brightness(1); }
  50% { filter: brightness(1.4) sepia(0.8) hue-rotate(-20deg); transform: scale(1.02); }
  100% { filter: brightness(0.2); opacity: 0.1; transform: scale(0.95) translateY(-20px); }
}

.paper-ornaments {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px 4px;
  font-family: var(--display, serif);
  font-size: 0.84rem;
  color: rgba(184, 59, 38, 0.7);
  letter-spacing: 0.12em;
}

/* 描红引导层 */
.guide-svg {
  position: absolute;
  top: 40px;
  left: 10px;
  width: 300px;
  height: 460px;
  pointer-events: none;
  opacity: 0.22;
}
.guide-path {
  fill: none;
  stroke: var(--gold, #b83b26);
  stroke-width: 6;
  stroke-dasharray: 4 4;
}

.tal-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  cursor: crosshair;
  touch-action: none;
}

/* 敕符大印 */
.consecrated-seal {
  position: absolute;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  width: 72px;
  height: 72px;
  border: 3px solid #c93b2b;
  display: grid;
  place-items: center;
  pointer-events: none;
  background: rgba(201, 59, 43, 0.1);
}
.cs-inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  font-family: var(--display, serif);
  font-weight: 700;
  color: #c93b2b;
  font-size: 1.15rem;
  letter-spacing: 2px;
}
.seal-drop-enter-active {
  animation: sealSlam 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
@keyframes sealSlam {
  0% { transform: translateX(-50%) scale(2); opacity: 0; }
  100% { transform: translateX(-50%) scale(1); opacity: 1; }
}

/* 火星升空 */
.embers-field {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.ember {
  position: absolute;
  background: #ff5500;
  border-radius: 50%;
  box-shadow: 0 0 6px #ff7700;
  animation: emberFly linear infinite;
}
@keyframes emberFly {
  from { transform: translateY(0); opacity: 1; }
  to { transform: translateY(-400px); opacity: 0; }
}

/* 化符完结提示 */
.burn-verdict {
  position: absolute;
  inset: 0;
  background: rgba(18, 14, 10, 0.85);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 24px;
  color: #f0e6d6;
  animation: verdictFade 0.4s ease;
}
@keyframes verdictFade {
  from { opacity: 0; }
  to { opacity: 1; }
}
.verdict-seal {
  font-family: var(--display, serif);
  font-size: 1.4rem;
  color: #e25845;
  border: 2px solid #e25845;
  padding: 4px 10px;
  border-radius: 3px;
  margin-bottom: 12px;
}
.verdict-title {
  margin: 0 0 8px;
  font-family: var(--display, serif);
  font-size: 1.3rem;
}
.verdict-text {
  font-size: 0.88rem;
  color: #c2b5a5;
  margin-bottom: 20px;
}

/* 笔刷控制 */
.canvas-controls {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: var(--sp-2);
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.brush-size-group {
  display: flex;
  align-items: center;
  gap: 4px;
}
.ctrl-label {
  font-size: 0.82rem;
  color: var(--dim, #665b4f);
}
.size-btn {
  background: var(--panel-2, rgba(0,0,0,0.04));
  border: 1px solid var(--line, rgba(0,0,0,0.15));
  font-size: 0.76rem;
  padding: 3px 8px;
  cursor: pointer;
  border-radius: 2px;
}
.size-btn.active {
  background: var(--gold, #b83b26);
  color: #fff;
  border-color: var(--gold, #b83b26);
}
.ctrl-actions {
  display: flex;
  gap: 6px;
}
.ctrl-btn {
  background: transparent;
  border: 1px solid var(--line, rgba(0,0,0,0.2));
  font-size: 0.78rem;
  padding: 3px 10px;
  cursor: pointer;
  border-radius: 2px;
}
.ctrl-btn:hover {
  border-color: var(--gold, #b83b26);
  color: var(--gold, #b83b26);
}

/* 右侧控制栏 */
.tal-sidebar {
  padding: var(--sp-4);
  background: var(--panel, #fff);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.sec-title {
  margin: 0 0 var(--sp-2);
  font-family: var(--display, serif);
  font-size: 0.95rem;
  color: var(--gold, #b83b26);
  border-bottom: 1px solid var(--line, rgba(0,0,0,0.1));
  padding-bottom: 4px;
}

/* 范本卡片列表 */
.template-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tmpl-card {
  text-align: left;
  background: var(--panel-2, rgba(0,0,0,0.02));
  border: 1px solid var(--line, rgba(0,0,0,0.15));
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.tmpl-card:hover {
  border-color: var(--gold, #b83b26);
}
.tmpl-card.active {
  border-color: var(--gold, #b83b26);
  background: var(--panel-3, rgba(184, 59, 38, 0.05));
  box-shadow: inset 3px 0 0 var(--gold, #b83b26);
}
.tc-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 2px;
}
.tc-name {
  font-family: var(--display, serif);
  font-size: 0.88rem;
  color: var(--fg, #221c16);
}
.tc-deity {
  font-size: 0.72rem;
  color: var(--dim, #665b4f);
}
.tc-purpose {
  margin: 0;
  font-size: 0.76rem;
  color: var(--dim, #665b4f);
}

/* 材质与墨色选项按钮 */
.opts-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.opt-btn {
  background: var(--panel-2, rgba(0,0,0,0.02));
  border: 1px solid var(--line, rgba(0,0,0,0.15));
  font-size: 0.8rem;
  padding: 4px 10px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.opt-btn:hover {
  border-color: var(--gold, #b83b26);
}
.opt-btn.active {
  background: var(--gold, #b83b26);
  color: #fff;
  border-color: var(--gold, #b83b26);
}

/* 行持仪轨按钮 */
.ceremony-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ceremony-btn {
  font-family: var(--display, serif);
  font-size: 0.92rem;
  padding: 8px;
  border: 1px solid var(--gold, #b83b26);
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.ceremony-btn.stamp {
  background: var(--panel-2, #fff);
  color: var(--gold, #b83b26);
}
.ceremony-btn.stamp:hover:not(:disabled) {
  background: var(--gold, #b83b26);
  color: #fff;
}
.ceremony-btn.burn {
  background: #382417;
  color: #f5d4b5;
  border-color: #55341f;
}
.ceremony-btn.burn:hover:not(:disabled) {
  background: #50311c;
}
.ceremony-btn.export {
  background: var(--gold, #b83b26);
  color: #fff;
}
.ceremony-btn.export:hover {
  background: #a02f1c;
}
.ceremony-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.tal-btn.primary {
  background: var(--gold, #b83b26);
  color: #fff;
  border: none;
  font-family: var(--display, serif);
  padding: 8px 18px;
  border-radius: 2px;
  cursor: pointer;
}
</style>\n