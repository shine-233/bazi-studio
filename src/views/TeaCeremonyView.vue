<script setup lang="ts">
/**
 * 案头煮茶品茗 · 焚香论道工坊
 * ==============================
 * 仿宋明文人雅集茶席：紫砂西施壶、汝窑天青盖碗、宣德沉香炉。
 * 还原铜铫注水流体水声、盖碗茶叶温润舒展微物理、出汤分茶、焚香缕烟微粒子与浅啜回甘签语。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

interface Tea {
  id: string
  name: string
  origin: string
  type: string
  color: string
  aroma: string
  desc: string
  quote: string
  author: string
}

const TEAS: Tea[] = [
  {
    id: 'longjing',
    name: '明前西湖龙井',
    origin: '浙江 · 狮峰山',
    type: '绿茶 · 烘青',
    color: '#8ba870',
    aroma: '鲜嫩豆香 · 兰花冷香',
    desc: '一芽一叶初展，扁平光滑，翠微带黄。入水如雀舌翩跹，汤色嫩绿清莹，回甘清冽。',
    quote: '白云峰下两旗新，腻绿长鲜谷雨春。静坐且啜龙井露，不知身在万重尘。',
    author: '宋 · 苏轼',
  },
  {
    id: 'dahongpao',
    name: '武夷岩茶大红袍',
    origin: '福建 · 武夷山九龙窠',
    type: '乌龙茶 · 炭焙',
    color: '#c98a3c',
    aroma: '岩骨花香 · 焦糖果香',
    desc: '条索紧结重实，色泽青褐油润。传统足火炭焙，香气馥郁有兰花香，岩韵醇厚回甘悠长。',
    quote: '被褐怀玉古仙子，武夷绝顶煮清波。一啜齿颊流春意，始信奇岩生太和。',
    author: '明 · 徐渭',
  },
  {
    id: 'puer',
    name: '云南古树老普洱',
    origin: '云南 · 澜沧江临沧',
    type: '黑茶 · 紧压陈化',
    color: '#843224',
    aroma: '陈香樟韵 · 枣香甘露',
    desc: '百年乔木大叶种，干仓陈化二十载。汤如红浓琥珀，润滑黏稠，落喉如温玉贯通百骸。',
    quote: '山居偏喜瀹茶饮，古树香从石罅生。一碗破孤闷，两碗涤心冰。',
    author: '唐 · 卢仝',
  },
  {
    id: 'yinzhen',
    name: '福鼎白毫银针',
    origin: '福建 · 太姥山',
    type: '白茶 · 自然萎凋',
    color: '#d6c88f',
    aroma: '毫香清鲜 · 杏仁甜润',
    desc: '满披白毫，挺直如针，如初生之羽。只经日晒微发酵，天然纯净，甘甜如山谷清晨朝露。',
    quote: '寒夜客来茶当酒，竹炉汤沸火初红。寻常一样窗前月，才有梅花便不同。',
    author: '宋 · 杜耒',
  },
]

interface Teaware {
  id: string
  name: string
  material: string
  desc: string
}

const TEAWARES: Teaware[] = [
  { id: 'gaiwan', name: '汝窑天青盖碗', material: '原矿玛瑙入釉 · 蝉翼开片', desc: '天青过雨，透亮聚香，最适细赏叶形与茶汤明暗变化。' },
  { id: 'zisha', name: '宜兴紫砂西施壶', material: '黄龙山底槽青紫泥', desc: '双重气孔双向透气，吸香聚热，养之日久则温润如脂。' },
  { id: 'jianzhan', name: '水吉油滴兔毫盏', material: '含铁高铁胎 · 窑变结晶', desc: '黑釉沉郁，银毫斑斓，宋人斗茶首选，茶白汤黑交相辉映。' },
]

interface Incense {
  id: string
  name: string
  character: string
  desc: string
}

const INCENSES: Incense[] = [
  { id: 'chenxiang', name: '海南琼脂沉香', character: '清凉甘甜 · 宁神定志', desc: '天地正气凝结，气韵清甜幽远，文人雅集定神之君。' },
  { id: 'tanxiang', name: '印度老山檀香', character: '温醇奶韵 · 沉稳温厚', desc: '经年檀木心材，沉静稳重，助通周天经络。' },
  { id: 'eli', name: '江南鹅梨帐中香', character: '果香蜜意 · 宫廷典雅', desc: '沉香配以江南熟鹅梨清蒸，梨汁与蜜香交织，宛若晚唐画境。' },
]

// 状态
const selectedTeaId = ref<string>('longjing')
const selectedTeawareId = ref<string>('gaiwan')
const selectedIncenseId = ref<string>('chenxiang')

const brewRound = ref<number>(0)
const isPouring = ref<boolean>(false)
const isSteeping = ref<boolean>(false)
const steepingProgress = ref<number>(0)
const cupFull = ref<boolean>(false)
const incenseLit = ref<boolean>(true)

const selectedTea = computed(() => {
  return TEAS.find((t) => t.id === selectedTeaId.value) ?? TEAS[0]!
})
const selectedTeaware = computed(() => {
  return TEAWARES.find((w) => w.id === selectedTeawareId.value) ?? TEAWARES[0]!
})
const selectedIncense = computed(() => {
  return INCENSES.find((i) => i.id === selectedIncenseId.value) ?? INCENSES[0]!
})

// 注水物理
let steepTimer = 0
function pourWater(): void {
  if (isPouring.value || isSteeping.value) return
  isPouring.value = true
  sfx.waterPour(0.08)
  sfx.haptic([15, 30, 20])

  setTimeout(() => {
    isPouring.value = false
    startSteeping()
  }, 1200)
}

function startSteeping(): void {
  isSteeping.value = true
  steepingProgress.value = 0
  brewRound.value++

  const total = 40
  let count = 0
  steepTimer = window.setInterval(() => {
    count++
    steepingProgress.value = (count / total) * 100
    if (count >= total) {
      clearInterval(steepTimer)
      isSteeping.value = false
      cupFull.value = true
      sfx.ding()
      sfx.haptic(20)
      toast(`第 ${brewRound.value} 泡完成，茶汤温润已可分茶品啜`)
    }
  }, 50)
}

function sipTea(): void {
  if (!cupFull.value) {
    toast('请先执壶注水，候汤出香后再饮')
    return
  }
  sfx.teaSip(0.06)
  sfx.haptic(18)
  cupFull.value = false
  toast(`饮得「${selectedTea.value.name}」第 ${brewRound.value} 泡 · 齿颊留芳`)
}

// 焚香烟丝动画 (Canvas)
const smokeCanvasRef = ref<HTMLCanvasElement | null>(null)
let smokeCtx: CanvasRenderingContext2D | null = null
let smokeRaf = 0
let smokeMouseX = 0
let smokeMouseY = 0

interface SmokeParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  phase: number
}
let smokeParticles: SmokeParticle[] = []

function initSmoke(): void {
  smokeParticles = []
}

function updateSmoke(): void {
  if (!smokeCtx || !smokeCanvasRef.value) return
  const cvs = smokeCanvasRef.value
  smokeCtx.clearRect(0, 0, cvs.width, cvs.height)

  if (incenseLit.value) {
    // 炉口生烟
    if (Math.random() < 0.35) {
      smokeParticles.push({
        x: cvs.width / 2 + (Math.random() - 0.5) * 6,
        y: cvs.height - 20,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -Math.random() * 0.9 - 0.7,
        size: Math.random() * 6 + 4,
        alpha: 0.5,
        phase: Math.random() * Math.PI * 2,
      })
    }
  }

  for (let i = smokeParticles.length - 1; i >= 0; i--) {
    const p = smokeParticles[i]!
    p.phase += 0.02
    p.x += p.vx + Math.sin(p.phase) * 0.6
    p.y += p.vy
    p.size += 0.12
    p.alpha -= 0.0035

    // 鼠标扰动缕烟
    const dx = p.x - smokeMouseX
    const dy = p.y - smokeMouseY
    const dSq = dx * dx + dy * dy
    if (dSq < 60 * 60 && dSq > 1) {
      const d = Math.sqrt(dSq)
      p.x += (dx / d) * 1.5
      p.alpha -= 0.01
    }

    if (p.alpha <= 0 || p.y < 0) {
      smokeParticles.splice(i, 1)
      continue
    }

    smokeCtx.save()
    smokeCtx.globalAlpha = Math.max(0, p.alpha)
    smokeCtx.fillStyle = '#b8aa98'
    smokeCtx.beginPath()
    smokeCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    smokeCtx.fill()
    smokeCtx.restore()
  }

  smokeRaf = requestAnimationFrame(updateSmoke)
}

function onSmokeMouseMove(e: MouseEvent): void {
  if (!smokeCanvasRef.value) return
  const r = smokeCanvasRef.value.getBoundingClientRect()
  smokeMouseX = e.clientX - r.left
  smokeMouseY = e.clientY - r.top
}

function toggleIncense(): void {
  incenseLit.value = !incenseLit.value
  sfx.flip(0.04)
  if (incenseLit.value) {
    sfx.fireCrackle(0.05)
    toast(`已点燃「${selectedIncense.value.name}」· 缕烟生香`)
  } else {
    toast('香炉已歇火静息')
  }
}

onMounted(() => {
  if (smokeCanvasRef.value) {
    smokeCtx = smokeCanvasRef.value.getContext('2d')
    smokeCanvasRef.value.width = 160
    smokeCanvasRef.value.height = 240
    initSmoke()
    smokeRaf = requestAnimationFrame(updateSmoke)
  }
  sfx.chime(480, 1.4, 0.05)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(smokeRaf)
  clearInterval(steepTimer)
})
</script>

<template>
  <div class="tea-page">
    <div class="tea-container safe-x">
      <!-- 卷首版头 -->
      <header class="tea-header">
        <div class="th-title-box">
          <span class="th-seal" aria-hidden="true">品茗</span>
          <div>
            <h1 class="th-title">案头煮茶 · 焚香论道工坊</h1>
            <p class="th-subtitle">寒夜客来茶当酒 · 竹炉汤沸火初红 · 文人雅集七事之一</p>
          </div>
        </div>

        <div class="th-status-pill">
          <span class="th-leaf">🍃</span>
          <span>当前冲泡：第 <b>{{ brewRound }}</b> 泡</span>
        </div>
      </header>

      <!-- 双栏主工坊 -->
      <div class="tea-layout">
        <!-- 左侧：文人茶席实操台 -->
        <main class="tea-stage card">
          <div class="stage-top">
            <div class="stage-label">
              <span class="stage-name">【 {{ selectedTeaware.name }} · {{ selectedTea.name }} 】</span>
              <span class="stage-sub">{{ selectedTea.type }}</span>
            </div>
            <div class="incense-quick-toggle">
              <button class="iq-btn" :class="{ lit: incenseLit }" @click="toggleIncense">
                {{ incenseLit ? '香炉正燃' : '点燃香炉' }}
              </button>
            </div>
          </div>

          <!-- 茶席中央操作台 -->
          <div class="tea-board">
            <!-- 沉香宣德炉 (左上侧) -->
            <div class="burner-seat" @mousemove="onSmokeMouseMove">
              <canvas ref="smokeCanvasRef" class="smoke-canvas"></canvas>
              <div class="xuande-burner" :class="{ lit: incenseLit }" @click="toggleIncense">
                <span class="burner-lid"></span>
                <span class="burner-body">
                  <i class="burner-mark">宣德</i>
                  <i v-if="incenseLit" class="burner-glow"></i>
                </span>
                <span class="burner-legs"></span>
              </div>
              <span class="burner-name">{{ selectedIncense.name }}</span>
            </div>

            <!-- 铜铫注水流体展示 -->
            <div class="kettle-pour-zone">
              <div class="copper-kettle" :class="{ pouring: isPouring }" @click="pourWater">
                <div class="kettle-steam" v-if="isPouring"></div>
                <div class="water-stream" v-if="isPouring"></div>
                <span class="kettle-handle"></span>
                <span class="kettle-body">铜铫沸泉</span>
                <span class="kettle-spout"></span>
              </div>
              <button class="kettle-btn" :disabled="isPouring || isSteeping" @click="pourWater">
                {{ isPouring ? '山泉注水中…' : isSteeping ? '茶叶温润舒展中…' : '执壶注入沸泉' }}
              </button>
            </div>

            <!-- 主茶器（盖碗 / 紫砂壶）与茶叶舒展腔体 -->
            <div class="teaware-seat">
              <div class="teaware-vessel" :class="selectedTeaware.id">
                <!-- 舒展的茶叶叶片模拟 (SVG) -->
                <div class="leaves-steep-chamber" :style="{ backgroundColor: isSteeping || cupFull ? selectedTea.color : undefined }">
                  <div
                    v-for="i in 9" :key="i"
                    class="tea-leaf"
                    :class="{ unfurled: steepingProgress > 20 }"
                    :style="{
                      transform: `translate(${(i % 3 - 1) * 16}px, ${Math.sin(i + steepingProgress * 0.1) * 12}px) rotate(${i * 42}deg)`,
                      opacity: steepingProgress > 5 || cupFull ? 0.9 : 0.4
                    }"
                  ></div>
                </div>
                <div class="vessel-rim"></div>
                <div class="vessel-base"></div>
              </div>

              <!-- 泡茶进度条 -->
              <div v-if="isSteeping" class="steep-bar-wrap">
                <div class="steep-bar" :style="{ width: steepingProgress + '%' }"></div>
                <span class="steep-txt">蕴香萃聚 {{ Math.round(steepingProgress) }}%</span>
              </div>
            </div>

            <!-- 分茶建盏 / 茶杯 (右下侧) -->
            <div class="cup-seat">
              <button class="jianzhan-cup" :class="{ filled: cupFull }" @click="sipTea">
                <div class="cup-liquor" :style="{ backgroundColor: cupFull ? selectedTea.color : 'transparent' }">
                  <span v-if="cupFull" class="liquor-ripple"></span>
                </div>
                <span class="cup-edge"></span>
              </button>
              <button class="sip-action-btn" :class="{ active: cupFull }" @click="sipTea">
                {{ cupFull ? '浅啜品茗 (饮尽)' : '请先注水出汤' }}
              </button>
            </div>
          </div>

          <!-- 先贤诗意与品茗心得卡 -->
          <blockquote class="tea-quote-card">
            <p class="tq-text">「{{ selectedTea.quote }}」</p>
            <cite class="tq-author">—— {{ selectedTea.author }}</cite>
          </blockquote>
        </main>

        <!-- 右侧：选茶、选器、选香控制面板 -->
        <aside class="tea-panel card">
          <!-- 1. 择名茶 -->
          <section class="panel-sec">
            <h3 class="sec-title">一、择山林名茶</h3>
            <div class="tea-selector">
              <button
                v-for="t in TEAS" :key="t.id"
                class="tea-opt-btn" :class="{ active: selectedTeaId === t.id }"
                @click="selectedTeaId = t.id; sfx.tick()"
              >
                <span class="t-color-dot" :style="{ backgroundColor: t.color }"></span>
                <div class="t-opt-meta">
                  <b class="t-opt-name">{{ t.name }}</b>
                  <small class="t-opt-sub">{{ t.origin }} · {{ t.aroma }}</small>
                </div>
              </button>
            </div>
            <p class="tea-desc-hint">{{ selectedTea.desc }}</p>
          </section>

          <!-- 2. 选文人茶器 -->
          <section class="panel-sec">
            <h3 class="sec-title">二、配传世茶器</h3>
            <div class="opts-grid">
              <button
                v-for="w in TEAWARES" :key="w.id"
                class="ware-btn" :class="{ active: selectedTeawareId === w.id }"
                @click="selectedTeawareId = w.id; sfx.tick()"
              >
                <b>{{ w.name }}</b>
                <small>{{ w.material }}</small>
              </button>
            </div>
          </section>

          <!-- 3. 案头宣德炉焚香 -->
          <section class="panel-sec">
            <h3 class="sec-title">三、案头焚香</h3>
            <div class="opts-grid">
              <button
                v-for="inc in INCENSES" :key="inc.id"
                class="ware-btn" :class="{ active: selectedIncenseId === inc.id }"
                @click="selectedIncenseId = inc.id; sfx.tick()"
              >
                <b>{{ inc.name }}</b>
                <small>{{ inc.character }}</small>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tea-page {
  min-height: 100vh;
  padding: var(--sp-4) 0 var(--sp-8);
  background: var(--bg, #f4eee2);
  color: var(--fg, #221c16);
  font-family: var(--serif, serif);
}

.tea-container {
  max-width: 1200px;
  margin: 0 auto;
}

.tea-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.15));
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-4);
  flex-wrap: wrap;
  gap: var(--sp-3);
}

.th-title-box {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.th-seal {
  font-family: var(--display, serif);
  background: var(--gold, #b83b26);
  color: #fff;
  font-size: 1.1rem;
  padding: 4px 8px;
  border-radius: 3px;
  box-shadow: inset 0 0 4px rgba(0,0,0,0.3);
}

.th-title {
  margin: 0;
  font-family: var(--display, serif);
  font-size: var(--fs-display, 1.8rem);
  color: var(--fg, #221c16);
}

.th-subtitle {
  margin: 2px 0 0;
  font-size: var(--fs-note, 0.85rem);
  color: var(--dim, #665b4f);
}

.th-status-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--panel, #fff);
  border: 1px solid var(--line, rgba(0,0,0,0.15));
  padding: 4px 12px;
  border-radius: var(--r-pill, 16px);
  font-size: 0.85rem;
}
.th-status-pill b {
  color: var(--gold, #b83b26);
}

/* 布局 */
.tea-layout {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: var(--sp-4);
  align-items: start;
}
@media (max-width: 900px) {
  .tea-layout {
    grid-template-columns: 1fr;
  }
}

/* 主操作台 */
.tea-stage {
  padding: var(--sp-4);
  background: var(--panel, #fff);
}
.stage-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-bottom: 1px dashed var(--line, rgba(0,0,0,0.15));
  padding-bottom: 8px;
  margin-bottom: var(--sp-4);
}
.stage-name {
  font-family: var(--display, serif);
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--fg, #221c16);
}
.stage-sub {
  font-size: 0.8rem;
  color: var(--dim, #665b4f);
  margin-left: 6px;
}
.iq-btn {
  background: transparent;
  border: 1px solid var(--line, rgba(0,0,0,0.2));
  font-size: 0.76rem;
  padding: 2px 8px;
  border-radius: 2px;
  cursor: pointer;
}
.iq-btn.lit {
  border-color: var(--gold, #b83b26);
  color: var(--gold, #b83b26);
}

/* 茶席木质操作台 */
.tea-board {
  position: relative;
  background: #36241a;
  border: 4px solid #23160e;
  box-shadow: inset 0 0 24px rgba(0,0,0,0.6), 0 12px 28px rgba(0,0,0,0.2);
  border-radius: 4px;
  padding: var(--sp-4);
  min-height: 380px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

/* 宣德炉 */
.burner-seat {
  position: absolute;
  top: 14px;
  left: 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.smoke-canvas {
  position: absolute;
  bottom: 30px;
  left: -40px;
  pointer-events: auto;
  cursor: pointer;
}
.xuande-burner {
  width: 54px;
  height: 42px;
  background: radial-gradient(circle, #8c6a46, #4d3822);
  border: 2px solid #b39268;
  border-radius: 50% 50% 40% 40%;
  position: relative;
  cursor: pointer;
  box-shadow: 0 4px 8px rgba(0,0,0,0.4);
}
.burner-body {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}
.burner-mark {
  font-size: 0.62rem;
  font-style: normal;
  color: #c9ab86;
  opacity: 0.6;
}
.burner-glow {
  position: absolute;
  top: 4px;
  width: 6px;
  height: 6px;
  background: #ff5500;
  border-radius: 50%;
  box-shadow: 0 0 8px #ff7700;
  animation: glowPulse 2s infinite alternate;
}
@keyframes glowPulse {
  from { opacity: 0.6; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1.2); }
}
.burner-name {
  font-size: 0.72rem;
  color: #c5b29f;
  margin-top: 4px;
}

/* 铜壶 */
.kettle-pour-zone {
  position: absolute;
  top: 20px;
  right: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.copper-kettle {
  width: 72px;
  height: 56px;
  background: radial-gradient(circle, #b86e3f, #6d3a1a);
  border: 2px solid #df9a6b;
  border-radius: 12px 12px 24px 24px;
  cursor: pointer;
  position: relative;
  display: grid;
  place-items: center;
  color: #f7d5be;
  font-size: 0.76rem;
  box-shadow: 0 6px 14px rgba(0,0,0,0.35);
  transition: transform 0.3s ease;
}
.copper-kettle.pouring {
  transform: rotate(-30deg) translate(-20px, 20px);
}
.water-stream {
  position: absolute;
  bottom: -40px;
  left: -10px;
  width: 6px;
  height: 60px;
  background: rgba(220, 240, 255, 0.7);
  border-radius: 3px;
  animation: streamFlow 0.15s infinite linear;
}
@keyframes streamFlow {
  from { transform: scaleY(0.9); }
  to { transform: scaleY(1.1); }
}
.kettle-btn {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.25);
  color: #e8d9cc;
  font-family: var(--display, serif);
  font-size: 0.78rem;
  padding: 4px 12px;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.kettle-btn:hover:not(:disabled) {
  background: var(--gold, #b83b26);
  border-color: var(--gold, #b83b26);
  color: #fff;
}

/* 泡茶主器与舒展腔体 */
.teaware-seat {
  margin: 90px auto 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.teaware-vessel {
  width: 140px;
  height: 110px;
  border-radius: 50% 50% 40% 40%;
  position: relative;
  box-shadow: 0 8px 24px rgba(0,0,0,0.45);
  display: grid;
  place-items: center;
  overflow: hidden;
}
.teaware-vessel.gaiwan {
  background: #a4c4bc;
  border: 3px solid #7ea89e;
}
.teaware-vessel.zisha {
  background: #733e2b;
  border: 3px solid #4a2214;
}
.teaware-vessel.jianzhan {
  background: #1f1b18;
  border: 3px solid #423831;
}

.leaves-steep-chamber {
  width: 90px;
  height: 70px;
  border-radius: 50%;
  background: rgba(0,0,0,0.15);
  position: relative;
  display: grid;
  place-items: center;
  transition: background-color 0.8s ease;
}
.tea-leaf {
  position: absolute;
  width: 14px;
  height: 6px;
  background: #4a5d36;
  border-radius: 50% 0 50% 0;
  transition: all 0.8s ease;
}
.tea-leaf.unfurled {
  width: 22px;
  height: 10px;
  background: #5b7540;
}

.steep-bar-wrap {
  width: 140px;
  height: 8px;
  background: rgba(0,0,0,0.4);
  border-radius: 4px;
  position: relative;
  overflow: hidden;
}
.steep-bar {
  height: 100%;
  background: var(--gold, #b83b26);
  transition: width 0.05s linear;
}
.steep-txt {
  display: block;
  font-size: 0.72rem;
  color: #d1c0b0;
  margin-top: 4px;
  text-align: center;
}

/* 分茶杯 */
.cup-seat {
  align-self: flex-end;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
.jianzhan-cup {
  width: 68px;
  height: 52px;
  background: #1a1614;
  border: 2px solid #5a4b41;
  border-radius: 0 0 50% 50%;
  position: relative;
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0,0,0,0.4);
  padding: 0;
}
.cup-liquor {
  width: 50px;
  height: 34px;
  border-radius: 0 0 50% 50%;
  position: relative;
  display: grid;
  place-items: center;
  transition: background-color 0.5s ease;
}
.liquor-ripple {
  width: 20px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid rgba(255,255,255,0.4);
  animation: rippleSpread 1.6s infinite ease-out;
}
@keyframes rippleSpread {
  from { transform: scale(0.6); opacity: 1; }
  to { transform: scale(2); opacity: 0; }
}

.sip-action-btn {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.25);
  color: #dfd0c2;
  font-family: var(--display, serif);
  font-size: 0.78rem;
  padding: 4px 10px;
  border-radius: 2px;
  cursor: pointer;
}
.sip-action-btn.active {
  background: var(--gold, #b83b26);
  border-color: var(--gold, #b83b26);
  color: #fff;
}

/* 诗意卡 */
.tea-quote-card {
  margin: var(--sp-4) 0 0;
  padding: var(--sp-2) var(--sp-3);
  background: var(--panel-2, rgba(0,0,0,0.03));
  border-left: var(--rule-head, 3px) solid var(--gold, #b83b26);
}
.tq-text {
  margin: 0 0 4px;
  font-family: var(--display, serif);
  font-size: 0.95rem;
  line-height: 1.5;
  color: var(--fg, #221c16);
}
.tq-author {
  font-size: 0.78rem;
  color: var(--dim, #665b4f);
  font-style: normal;
}

/* 右侧面板 */
.tea-panel {
  padding: var(--sp-4);
  background: var(--panel, #fff);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.panel-sec {
  border-bottom: 1px dashed var(--line, rgba(0,0,0,0.12));
  padding-bottom: var(--sp-3);
}
.panel-sec:last-child {
  border-bottom: none;
}
.sec-title {
  margin: 0 0 var(--sp-2);
  font-family: var(--display, serif);
  font-size: 0.95rem;
  color: var(--gold, #b83b26);
}

.tea-selector {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: var(--sp-2);
}
.tea-opt-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--panel-2, rgba(0,0,0,0.02));
  border: 1px solid var(--line, rgba(0,0,0,0.12));
  padding: 8px 10px;
  border-radius: 2px;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
}
.tea-opt-btn:hover {
  border-color: var(--gold, #b83b26);
}
.tea-opt-btn.active {
  border-color: var(--gold, #b83b26);
  background: var(--panel-3, rgba(184, 59, 38, 0.05));
  box-shadow: inset 3px 0 0 var(--gold, #b83b26);
}
.t-color-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid rgba(0,0,0,0.15);
}
.t-opt-meta {
  display: flex;
  flex-direction: column;
}
.t-opt-name {
  font-size: 0.88rem;
  font-family: var(--display, serif);
  color: var(--fg, #221c16);
}
.t-opt-sub {
  font-size: 0.74rem;
  color: var(--dim, #665b4f);
}

.tea-desc-hint {
  font-size: 0.8rem;
  color: var(--dim, #665b4f);
  line-height: 1.5;
  margin: 0;
}

.opts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 6px;
}
.ware-btn {
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: var(--panel-2, rgba(0,0,0,0.02));
  border: 1px solid var(--line, rgba(0,0,0,0.12));
  padding: 6px 8px;
  cursor: pointer;
  border-radius: 2px;
  text-align: left;
  transition: all 0.15s ease;
}
.ware-btn:hover {
  border-color: var(--gold, #b83b26);
}
.ware-btn.active {
  border-color: var(--gold, #b83b26);
  background: var(--panel-3, rgba(184, 59, 38, 0.06));
}
.ware-btn b {
  font-size: 0.84rem;
  font-family: var(--display, serif);
  color: var(--fg, #221c16);
}
.ware-btn small {
  font-size: 0.7rem;
  color: var(--dim, #665b4f);
}
</style>\n