<script setup lang="ts">
/**
 * 西汉透光古镜 · 微曲率光学焦散投影工坊 (TouguangView.vue)
 * =======================================================
 * 严格遵照 v3「朱墨刻本」古典视觉美学与沈括《梦溪笔谈》物理考释。
 *
 * 核心物理与交互系统：
 * 1. 3D 古镜双面三维空间旋转、俯仰与正反翻转 (Front 镜面 / Back 镜背)
 * 2. 案头熟鹿皮除锈与磨镜药抛光微物理：Canvas 像素擦除、抛光度计算与声学联动
 * 3. 粉白素壁光学微曲率焦散投影：根据焦距、倾角与抛光度动态汇聚汉篆铭文与四神
 * 4. 三大古典光源：日光直射 (Parallel Solar)、夜室秉烛 (Flickering Candle)、秋夜清辉 (Silver Moon)
 * 5. 四种古青铜材质与锈斑：水银沁、黑漆古、孔雀绿、新磨高锡青铜
 * 6. 沈括微应力剖面示踪模式：展示铸造冷却差异收缩与微米凹凸光路汇聚几何
 * 7. 纯 Web Audio 物理建模声学：高锡青铜玉音拍频、熟鹿皮摩擦声、焦散对焦扫频
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// === 光源环境 ===
type LightSource = 'sun' | 'candle' | 'moon'
const currentLight = ref<LightSource>('sun')

// === 青铜材质与皮壳 ===
type BronzePatina = 'mercury' | 'black' | 'malachite' | 'gold'
const currentPatina = ref<BronzePatina>('malachite')

// === 镜面状态 ===
// 0: 镜面正面, 180: 镜背铭文
const flipAngle = ref<number>(0)
const tiltX = ref<number>(8) // 上下俯仰 (-30 ~ 30 deg)
const tiltY = ref<number>(-12) // 左右偏转 (-40 ~ 40 deg)
const isDraggingMirror = ref(false)
let dragStartX = 0
let dragStartY = 0
let initialTiltX = 0
let initialTiltY = 0

// === 焦散物距调节 ===
const wallDistance = ref<number>(3.2) // 最佳聚焦在 3.0 ~ 3.4 尺
const optimalDistance = 3.2

// 计算光学聚焦度 (0.0 ~ 1.0)
const opticalFocusRatio = computed(() => {
  const distDelta = Math.abs(wallDistance.value - optimalDistance)
  const distFactor = Math.max(0.15, 1 - distDelta * 0.45)
  // 镜面法线偏角对聚焦光斑强度的影响
  const normalFactor = Math.max(0.2, Math.cos((tiltX.value * Math.PI) / 180) * Math.cos((tiltY.value * Math.PI) / 180))
  return distFactor * normalFactor
})

// === 鹿皮抛光擦拭画布系统 ===
const polishCanvasRef = ref<HTMLCanvasElement | null>(null)
const polishRatio = ref<number>(0.15) // 初始生坑 15% 洁净度
const isPolishing = ref(false)
const polishModeActive = ref(false)
const polishParticles = ref<Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>>([])
let lastRubTime = 0

// === 汉镜铭文与四神数据 ===
interface InscriptionChar {
  char: string
  seal: string
  pinyin: string
  meaning: string
  quarter: string
}

const INSCRIPTION: InscriptionChar[] = [
  { char: '见', seal: '󰩐', pinyin: 'jiàn', meaning: '初见、感应', quarter: '见日之光' },
  { char: '日', seal: '󰩑', pinyin: 'rì', meaning: '大日、乾阳', quarter: '见日之光' },
  { char: '之', seal: '󰩒', pinyin: 'zhī', meaning: '助词、通达', quarter: '见日之光' },
  { char: '光', seal: '󰩓', pinyin: 'guāng', meaning: '光辉、朗照', quarter: '见日之光' },
  { char: '天', seal: '󰩔', pinyin: 'tiān', meaning: '天道、造化', quarter: '天下大明' },
  { char: '下', seal: '󰩕', pinyin: 'xià', meaning: '万邦、苍生', quarter: '天下大明' },
  { char: '大', seal: '󰩖', pinyin: 'dà', meaning: '盛大、至广', quarter: '天下大明' },
  { char: '明', seal: '󰩗', pinyin: 'míng', meaning: '清明、光明', quarter: '天下大明' },
  { char: '长', seal: '󰩘', pinyin: 'cháng', meaning: '悠远、延绵', quarter: '长乐未央' },
  { char: '乐', seal: '󰩙', pinyin: 'lè', meaning: '欢愉、吉庆', quarter: '长乐未央' },
  { char: '未', seal: '󰩚', pinyin: 'wèi', meaning: '未始、无有', quarter: '长乐未央' },
  { char: '央', seal: '󰩛', pinyin: 'yāng', meaning: '穷尽、边界', quarter: '长乐未央' },
  { char: '长', seal: '󰩘', pinyin: 'cháng', meaning: '长久、永矢', quarter: '长毋相忘' },
  { char: '毋', seal: '󰩜', pinyin: 'wú', meaning: '切勿、莫负', quarter: '长毋相忘' },
  { char: '相', seal: '󰩝', pinyin: 'xiāng', meaning: '彼此、相依', quarter: '长毋相忘' },
  { char: '忘', seal: '󰩞', pinyin: 'wàng', meaning: '相忘、淡忘', quarter: '长毋相忘' },
]

const activeQuarter = ref<string | null>(null)
const selectedChar = ref<InscriptionChar | null>(null)

// === 示踪应力剖面抽屉 ===
const showStressModal = ref(false)

// === 初始化磨镜绿锈画布 ===
function initRustCanvas(): void {
  const cvs = polishCanvasRef.value
  if (!cvs) return
  const ctx = cvs.getContext('2d')
  if (!ctx) return

  const w = cvs.width
  const h = cvs.height
  ctx.clearRect(0, 0, w, h)

  // 绘制斑驳古青铜出土锈层
  const cx = w / 2
  const cy = h / 2
  const r = w * 0.46

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.clip()

  // 绿锈基底
  const grad = ctx.createRadialGradient(cx * 0.9, cy * 0.85, 10, cx, cy, r)
  if (currentPatina.value === 'malachite') {
    grad.addColorStop(0, '#2e4a3d')
    grad.addColorStop(0.4, '#1b3429')
    grad.addColorStop(0.8, '#142820')
    grad.addColorStop(1, '#0e1c16')
  } else if (currentPatina.value === 'black') {
    grad.addColorStop(0, '#2b2927')
    grad.addColorStop(0.5, '#1e1c1b')
    grad.addColorStop(1, '#121110')
  } else if (currentPatina.value === 'mercury') {
    grad.addColorStop(0, '#757e7a')
    grad.addColorStop(0.5, '#4a524e')
    grad.addColorStop(1, '#2f3633')
  } else {
    grad.addColorStop(0, '#8c7340')
    grad.addColorStop(0.5, '#5c4923')
    grad.addColorStop(1, '#3a2d12')
  }

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 叠加千年出土水银沁斑、绿松石晶体与点状侵蚀
  for (let i = 0; i < 400; i++) {
    const pr = Math.random() * r * 0.95
    const pth = Math.random() * Math.PI * 2
    const px = cx + Math.cos(pth) * pr
    const py = cy + Math.sin(pth) * pr
    const pSize = 1.5 + Math.random() * 5

    ctx.fillStyle = Math.random() > 0.4 ? 'rgba(74, 120, 95, 0.75)' : 'rgba(30, 60, 45, 0.85)'
    ctx.beginPath()
    ctx.arc(px, py, pSize, 0, Math.PI * 2)
    ctx.fill()
  }

  // 已经抛光过的小部分亮斑
  if (polishRatio.value > 0.15) {
    ctx.globalCompositeOperation = 'destination-out'
    const clearCount = Math.floor(polishRatio.value * 30)
    for (let i = 0; i < clearCount; i++) {
      const cr = Math.random() * r * 0.7
      const cth = Math.random() * Math.PI * 2
      ctx.beginPath()
      ctx.arc(cx + Math.cos(cth) * cr, cy + Math.sin(cth) * cr, 18 + Math.random() * 24, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  ctx.restore()
}

// 重新计算擦拭洁净度
function evaluatePolish(): void {
  const cvs = polishCanvasRef.value
  if (!cvs) return
  const ctx = cvs.getContext('2d')
  if (!ctx) return

  const w = cvs.width
  const h = cvs.height
  const cx = w / 2
  const cy = h / 2
  const r = w * 0.44

  const imgData = ctx.getImageData(0, 0, w, h)
  const data = imgData.data

  let totalSampled = 0
  let clearedSampled = 0

  // 采样步长 6 像素
  for (let y = 0; y < h; y += 6) {
    for (let x = 0; x < w; x += 6) {
      const dx = x - cx
      const dy = y - cy
      if (dx * dx + dy * dy < r * r) {
        totalSampled++
        const idx = (y * w + x) * 4 + 3 // Alpha 通道
        if (data[idx]! < 50) {
          clearedSampled++
        }
      }
    }
  }

  const prev = polishRatio.value
  const next = totalSampled > 0 ? clearedSampled / totalSampled : 0.15
  polishRatio.value = Math.max(0.15, Math.min(1.0, next))

  // 首次达到 95% 满额抛光时触发声学共鸣与开光祝贺
  if (prev < 0.95 && polishRatio.value >= 0.95) {
    sfx.opticalFocus(0.08)
    sfx.ding()
  }
}

// 鹿皮擦拭物理动作
function onPolishPointerDown(e: PointerEvent): void {
  if (!polishModeActive.value) return
  isPolishing.value = true
  lastRubTime = Date.now()
  onPolishPointerMove(e)
}

function onPolishPointerMove(e: PointerEvent): void {
  if (!isPolishing.value || !polishModeActive.value) return
  const cvs = polishCanvasRef.value
  if (!cvs) return
  const rect = cvs.getBoundingClientRect()
  const x = (e.clientX - rect.left) * (cvs.width / rect.width)
  const y = (e.clientY - rect.top) * (cvs.height / rect.height)

  const ctx = cvs.getContext('2d')
  if (!ctx) return

  // 擦除绿锈
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  const brushRad = 26 + Math.random() * 8
  const grad = ctx.createRadialGradient(x, y, 4, x, y, brushRad)
  grad.addColorStop(0, 'rgba(0,0,0,1)')
  grad.addColorStop(0.7, 'rgba(0,0,0,0.85)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(x, y, brushRad, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 产生飞溅铜绿粉尘粒子
  for (let i = 0; i < 3; i++) {
    const ang = Math.random() * Math.PI * 2
    const spd = 1 + Math.random() * 3
    polishParticles.value.push({
      x: e.clientX,
      y: e.clientY,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.5,
      life: 1.0,
      color: Math.random() > 0.5 ? '#43735c' : '#8fa878',
    })
  }

  const now = Date.now()
  if (now - lastRubTime > 80) {
    sfx.leatherRub(0.045)
    lastRubTime = now
  }
}

function onPolishPointerUp(): void {
  if (isPolishing.value) {
    isPolishing.value = false
    evaluatePolish()
  }
}

// 一键完全抛光或重置出土
function restoreFullAntique(): void {
  polishRatio.value = 0.15
  initRustCanvas()
  sfx.woodClack(0.06)
}

function instantFullPolish(): void {
  const cvs = polishCanvasRef.value
  if (!cvs) return
  const ctx = cvs.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, cvs.width, cvs.height)
  polishRatio.value = 1.0
  sfx.opticalFocus(0.07)
  sfx.mirrorChime(0.08)
}

// === 镜体 3D 拖拽操弄 ===
function onMirrorPointerDown(e: MouseEvent): void {
  if (polishModeActive.value) return
  isDraggingMirror.value = true
  dragStartX = e.clientX
  dragStartY = e.clientY
  initialTiltX = tiltX.value
  initialTiltY = tiltY.value
  window.addEventListener('mousemove', onMirrorPointerMove)
  window.addEventListener('mouseup', onMirrorPointerUp)
}

function onMirrorPointerMove(e: MouseEvent): void {
  if (!isDraggingMirror.value) return
  const dx = e.clientX - dragStartX
  const dy = e.clientY - dragStartY

  // 阻尼映射
  tiltY.value = Math.max(-45, Math.min(45, initialTiltY + dx * 0.25))
  tiltX.value = Math.max(-35, Math.min(35, initialTiltX - dy * 0.25))
}

function onMirrorPointerUp(): void {
  if (isDraggingMirror.value) {
    isDraggingMirror.value = false
    window.removeEventListener('mousemove', onMirrorPointerMove)
    window.removeEventListener('mouseup', onMirrorPointerUp)
    sfx.blip()
  }
}

// 翻转镜面正反
function toggleFlip(): void {
  flipAngle.value = flipAngle.value === 0 ? 180 : 0
  sfx.flip(0.05)
  sfx.mirrorChime(0.06)
}

// 敲击古镜听玉音
function tapMirror(): void {
  sfx.mirrorChime(0.08)
}

// 选择铭文 quarter
function selectQuarter(q: string): void {
  if (activeQuarter.value === q) {
    activeQuarter.value = null
  } else {
    activeQuarter.value = q
    sfx.bronzeBell(1046, 'gu', 0.8)
  }
}

function inspectChar(c: InscriptionChar): void {
  selectedChar.value = c
  sfx.tick()
}

// 粒子飞溅动效
let animFrame: number | null = null
function updateParticles(): void {
  for (let i = polishParticles.value.length - 1; i >= 0; i--) {
    const p = polishParticles.value[i]!
    p.x += p.vx
    p.y += p.vy
    p.vy += 0.15 // 重力
    p.life -= 0.035
    if (p.life <= 0) {
      polishParticles.value.splice(i, 1)
    }
  }
  animFrame = requestAnimationFrame(updateParticles)
}

watch(currentPatina, () => {
  initRustCanvas()
})

onMounted(() => {
  initRustCanvas()
  updateParticles()
})

onBeforeUnmount(() => {
  if (animFrame !== null) cancelAnimationFrame(animFrame)
  window.removeEventListener('mousemove', onMirrorPointerMove)
  window.removeEventListener('mouseup', onMirrorPointerUp)
})
</script>

<template>
  <div class="tg-page" :class="[`light-${currentLight}`, `patina-${currentPatina}`]">
    <!-- 顶栏：宋刻版心与文人标头 -->
    <header class="tg-head">
      <div class="tg-head-wrap">
        <button class="tg-back" @click="router.back()">
          <span class="back-arrow">←</span>
          <span>还案</span>
        </button>
        <div class="tg-title-box">
          <div class="tg-fishtail">
            <span class="ft-line"></span>
            <span class="ft-label">【 西 汉 透 光 鉴 】</span>
            <span class="ft-line"></span>
          </div>
          <h1 class="tg-title">汉镜透光 · 微曲率焦散投影神机</h1>
          <p class="tg-subtitle">沈括《梦溪笔谈》考释：薄处先冷缩少微洼，厚处后冷缩多微隆，日光反射素壁通明</p>
        </div>
        <div class="tg-actions">
          <button
            class="tg-act-btn"
            :class="{ active: showStressModal }"
            title="查看沈括冷却应力几何光路图"
            @click="showStressModal = !showStressModal; sfx.ding()"
          >
            <span class="act-icon">📐</span>
            <span>梦溪剖面</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 主工坊双区交互矩阵 -->
    <main class="tg-workbench">
      <!-- 左区：粉白素壁 · 光学焦散显影白墙 -->
      <section class="tg-wall-section" aria-label="粉白素壁光学投影">
        <div class="wall-frame">
          <div class="wall-header">
            <div class="wall-badge">
              <span class="badge-dot"></span>
              <span class="badge-text">照壁粉墙 · 承光素壁</span>
            </div>
            <div class="wall-status">
              <span>物距 {{ wallDistance.toFixed(1) }} 尺</span>
              <span class="status-sep">|</span>
              <span :class="{ 'focus-hit': opticalFocusRatio > 0.85 }">
                焦度 {{ Math.round(opticalFocusRatio * 100) }}%
              </span>
            </div>
          </div>

          <!-- 投影成像区 -->
          <div class="wall-plaster">
            <!-- 墙面宣纸与微裂纹肌理 -->
            <div class="wall-texture" aria-hidden="true"></div>

            <!-- 光斑与微曲率焦散投影 -->
            <div
              class="caustic-projection"
              :style="{
                transform: `translate(${tiltY * 3.2}px, ${-tiltX * 3.2}px) scale(${0.85 + (wallDistance - 2) * 0.1})`,
                opacity: 0.1 + (polishRatio * 0.9) * (flipAngle === 0 ? 1 : 0.2),
                filter: `blur(${Math.max(0, (1 - opticalFocusRatio) * 14)}px)`,
              }"
            >
              <!-- 漫射光芒晕环 (Ambient Glare) -->
              <div
                class="caustic-halo"
                :class="currentLight"
                :style="{ transform: `scale(${1 + (1 - opticalFocusRatio) * 0.3})` }"
              ></div>

              <!-- 聚焦后的金色焦散实像 (Caustic Inscription Image) -->
              <div class="caustic-content" :class="{ 'in-focus': opticalFocusRatio > 0.75 }">
                <!-- 汉镜背文四区铭文 -->
                <div class="caustic-inscription">
                  <!-- 北区：见日之光 -->
                  <div class="quarter-box north" :class="{ active: activeQuarter === '见日之光' }">
                    <span v-for="c in INSCRIPTION.slice(0, 4)" :key="c.char" class="c-char" @click="inspectChar(c)">
                      {{ c.char }}
                    </span>
                  </div>
                  <!-- 东区：天下大明 -->
                  <div class="quarter-box east" :class="{ active: activeQuarter === '天下大明' }">
                    <span v-for="c in INSCRIPTION.slice(4, 8)" :key="c.char" class="c-char" @click="inspectChar(c)">
                      {{ c.char }}
                    </span>
                  </div>
                  <!-- 南区：长乐未央 -->
                  <div class="quarter-box south" :class="{ active: activeQuarter === '长乐未央' }">
                    <span v-for="c in INSCRIPTION.slice(8, 12)" :key="c.char" class="c-char" @click="inspectChar(c)">
                      {{ c.char }}
                    </span>
                  </div>
                  <!-- 西区：长毋相忘 -->
                  <div class="quarter-box west" :class="{ active: activeQuarter === '长毋相忘' }">
                    <span v-for="c in INSCRIPTION.slice(12, 16)" :key="c.char" class="c-char" @click="inspectChar(c)">
                      {{ c.char }}
                    </span>
                  </div>
                </div>

                <!-- 核心四神规矩纹线图 (SVG 焦散光丝) -->
                <svg class="caustic-lines" viewBox="0 0 320 320" aria-hidden="true">
                  <!-- 同心弦纹与日光芒刺 -->
                  <circle cx="160" cy="160" r="148" class="line-outer" />
                  <circle cx="160" cy="160" r="136" class="line-sawtooth" />
                  <circle cx="160" cy="160" r="92" class="line-inner" />
                  <!-- 汉式规矩纹 (TLV 纹) -->
                  <path d="M 160 30 L 160 80 M 160 240 L 160 290" class="line-tlv" />
                  <path d="M 30 160 L 80 160 M 240 160 L 290 160" class="line-tlv" />
                  <path d="M 80 80 L 110 80 L 110 110" class="line-tlv" />
                  <path d="M 240 80 L 210 80 L 210 110" class="line-tlv" />
                  <path d="M 80 240 L 110 240 L 110 210" class="line-tlv" />
                  <path d="M 240 240 L 210 240 L 210 210" class="line-tlv" />
                  <!-- 中心半球纽圈 -->
                  <circle cx="160" cy="160" r="28" class="line-boss" />
                </svg>

                <!-- 四神剪影提示 -->
                <div class="beast-indicators" aria-hidden="true">
                  <span class="beast b-north">玄武</span>
                  <span class="beast b-east">青龙</span>
                  <span class="beast b-south">朱雀</span>
                  <span class="beast b-west">白虎</span>
                </div>
              </div>
            </div>

            <!-- 投射光束提示 -->
            <div class="ray-vector-tip">
              <span>入射光源：{{ currentLight === 'sun' ? '太阳平行光 (5500K)' : currentLight === 'candle' ? '烛火发散点光 (2200K)' : '秋夜清辉 (4100K)' }}</span>
            </div>
          </div>

          <!-- 物距调节轨道 -->
          <div class="wall-controls">
            <div class="ctrl-group">
              <label class="ctrl-label">
                <span>承光素壁物距</span>
                <span class="val-tag">{{ wallDistance.toFixed(1) }} 尺</span>
              </label>
              <input
                v-model.number="wallDistance"
                type="range"
                min="1.5"
                max="6.0"
                step="0.1"
                class="dist-slider"
                @input="sfx.tick()"
              />
              <div class="dist-ticks">
                <span>近壁 (1.5尺)</span>
                <span class="tick-opt">最佳聚焦点 (3.2尺)</span>
                <span>远壁 (6.0尺)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 右区：案头青铜古镜 3D 操弄与研磨台 -->
      <section class="tg-mirror-section" aria-label="古镜三维交互与抛光工坊">
        <div class="mirror-panel">
          <!-- 案台顶层操纵把手 -->
          <div class="mirror-toolbar">
            <div class="tb-left">
              <button
                class="mode-btn"
                :class="{ active: !polishModeActive }"
                @click="polishModeActive = false; sfx.toggle()"
              >
                <span class="btn-icon">🖐️</span>
                <span>把玩翻转</span>
              </button>
              <button
                class="mode-btn"
                :class="{ active: polishModeActive }"
                @click="polishModeActive = true; sfx.toggle()"
              >
                <span class="btn-icon">🦌</span>
                <span>熟鹿皮擦拭</span>
              </button>
            </div>

            <div class="tb-right">
              <button class="tb-act" title="翻转镜面 (正/反面)" @click="toggleFlip()">
                <span>🔄 翻折镜身 ({{ flipAngle === 0 ? '正' : '背' }})</span>
              </button>
              <button class="tb-act" title="轻叩古镜辨音" @click="tapMirror()">
                <span>🔔 叩镜听玉</span>
              </button>
            </div>
          </div>

          <!-- 3D 古镜把玩核心视口 -->
          <div
            class="mirror-stage"
            :class="{ 'mode-polish': polishModeActive }"
            @mousedown="onMirrorPointerDown"
          >
            <!-- 3D 转换容器 -->
            <div
              class="mirror-pivot"
              :style="{
                transform: `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY + flipAngle}deg)`,
              }"
            >
              <!-- 镜缘与朱红丝绶挂绳 -->
              <div class="silk-ribbon" :style="{ transform: `rotate(${-tiltY * 0.4}deg)` }">
                <span class="ribbon-knot"></span>
                <span class="ribbon-tail left"></span>
                <span class="ribbon-tail right"></span>
              </div>

              <!-- 古镜主体 (双面结构) -->
              <div class="mirror-body">
                <!-- 正面：高反光青铜镜面 + 熟鹿皮擦拭遮罩 -->
                <div class="mirror-face front">
                  <!-- 青铜高锡基底镜面 -->
                  <div class="bronze-surface" :class="currentPatina">
                    <!-- 金属镜面强光斑 (Specular Reflection Glare) -->
                    <div
                      class="specular-glare"
                      :style="{
                        transform: `translate(${tiltY * 1.8}px, ${tiltX * 1.8}px)`,
                      }"
                    ></div>

                    <!-- 隐然浮现的微曲率应力暗纹 (Sub-micron Stress Relief) -->
                    <div class="latent-stress-lines" :style="{ opacity: 0.15 + (1 - opticalFocusRatio) * 0.15 }"></div>

                    <!-- 鹿皮擦除绿锈 Canvas 层 -->
                    <canvas
                      ref="polishCanvasRef"
                      width="380"
                      height="380"
                      class="polish-canvas"
                      @pointerdown="onPolishPointerDown"
                      @pointermove="onPolishPointerMove"
                      @pointerup="onPolishPointerUp"
                      @pointerleave="onPolishPointerUp"
                    ></canvas>
                  </div>

                  <!-- 镜缘重圈弦纹凸起铜框 -->
                  <div class="mirror-rim">
                    <span class="rim-outer"></span>
                    <span class="rim-inner"></span>
                  </div>
                </div>

                <!-- 背面：汉镜精雕铭文与四神规矩纹浮雕 -->
                <div class="mirror-face back">
                  <div class="relief-back" :class="currentPatina">
                    <!-- 中心半球纽与穿孔朱带 -->
                    <div class="central-boss" @click.stop="tapMirror()">
                      <div class="boss-dome"></div>
                      <div class="boss-base"></div>
                    </div>

                    <!-- 汉篆十六字回环铭文圈 -->
                    <div class="back-inscription-ring">
                      <div
                        v-for="(c, idx) in INSCRIPTION"
                        :key="idx"
                        class="back-char"
                        :class="{ active: selectedChar?.char === c.char }"
                        :style="{
                          transform: `rotate(${idx * 22.5}deg) translateY(-112px) rotate(${-idx * 22.5}deg)`,
                        }"
                        @click.stop="inspectChar(c)"
                      >
                        {{ c.char }}
                      </div>
                    </div>

                    <!-- 四神与规矩纹浮雕凸起 -->
                    <svg class="back-relief-svg" viewBox="0 0 340 340">
                      <circle cx="170" cy="170" r="160" class="rel-rim" />
                      <circle cx="170" cy="170" r="148" class="rel-saw" />
                      <circle cx="170" cy="170" r="98" class="rel-ring" />
                      <circle cx="170" cy="170" r="32" class="rel-boss-seat" />

                      <!-- TLV 纹 -->
                      <g class="rel-tlv-group">
                        <line x1="170" y1="36" x2="170" y2="84" />
                        <line x1="170" y1="256" x2="170" y2="304" />
                        <line x1="36" y1="170" x2="84" y2="170" />
                        <line x1="256" y1="170" x2="304" y2="170" />
                        <path d="M 84 84 L 114 84 L 114 114" />
                        <path d="M 256 84 L 226 84 L 226 114" />
                        <path d="M 84 256 L 114 256 L 114 226" />
                        <path d="M 256 256 L 226 256 L 226 226" />
                      </g>
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <!-- 飞溅铜绿微粒容器 -->
            <div class="particle-overlay" aria-hidden="true">
              <span
                v-for="(p, i) in polishParticles"
                :key="i"
                class="rust-particle"
                :style="{
                  left: `${p.x}px`,
                  top: `${p.y}px`,
                  opacity: p.life,
                  backgroundColor: p.color,
                }"
              ></span>
            </div>

            <!-- 操弄提示浮层 -->
            <div class="stage-guide">
              <span v-if="polishModeActive" class="guide-text">
                🖌️ 提示：按住鼠标/手指在铜镜上打圈擦拭，抹去孔雀石绿锈
              </span>
              <span v-else class="guide-text">
                🖐️ 提示：按住拖拽倾斜俯仰镜身，观察粉壁反射光斑位移
              </span>
            </div>
          </div>

          <!-- 研磨与抛光状态控制条 -->
          <div class="polish-dashboard">
            <div class="dash-row">
              <div class="dash-item">
                <span class="dash-label">镜面洁净澄明度</span>
                <div class="polish-progress-bar">
                  <div class="bar-fill" :style="{ width: `${polishRatio * 100}%` }"></div>
                </div>
                <span class="dash-val">{{ Math.round(polishRatio * 100) }}%</span>
              </div>

              <div class="dash-actions">
                <button class="dash-btn" title="一键还野生坑斑驳" @click="restoreFullAntique()">
                  <span>复还原锈</span>
                </button>
                <button class="dash-btn highlight" title="一键大功告成澄澈照人" @click="instantFullPolish()">
                  <span>一键磨亮</span>
                </button>
              </div>
            </div>
          </div>

          <!-- 案头参数调理台 (光源 / 材质皮壳 / 铭文考释) -->
          <div class="mirror-meta-tabs">
            <!-- 光源切换 -->
            <div class="meta-section">
              <span class="meta-title">天时光源：</span>
              <div class="pill-group">
                <button
                  class="pill-btn"
                  :class="{ active: currentLight === 'sun' }"
                  @click="currentLight = 'sun'; sfx.toggle()"
                >
                  <span>☀️ 日光直射</span>
                </button>
                <button
                  class="pill-btn"
                  :class="{ active: currentLight === 'candle' }"
                  @click="currentLight = 'candle'; sfx.fireCrackle()"
                >
                  <span>🕯️ 秉烛夜观</span>
                </button>
                <button
                  class="pill-btn"
                  :class="{ active: currentLight === 'moon' }"
                  @click="currentLight = 'moon'; sfx.chime(520, 1.8, 0.04)"
                >
                  <span>🌙 月华清辉</span>
                </button>
              </div>
            </div>

            <!-- 青铜材质皮壳 -->
            <div class="meta-section">
              <span class="meta-title">青铜皮壳：</span>
              <div class="pill-group">
                <button
                  class="pill-btn"
                  :class="{ active: currentPatina === 'malachite' }"
                  @click="currentPatina = 'malachite'; sfx.tick()"
                >
                  <span>孔雀绿锈</span>
                </button>
                <button
                  class="pill-btn"
                  :class="{ active: currentPatina === 'black' }"
                  @click="currentPatina = 'black'; sfx.tick()"
                >
                  <span>黑漆古</span>
                </button>
                <button
                  class="pill-btn"
                  :class="{ active: currentPatina === 'mercury' }"
                  @click="currentPatina = 'mercury'; sfx.tick()"
                >
                  <span>水银沁</span>
                </button>
                <button
                  class="pill-btn"
                  :class="{ active: currentPatina === 'gold' }"
                  @click="currentPatina = 'gold'; sfx.tick()"
                >
                  <span>响铜本色</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- 下方：汉镜铭文典故与沈括考释长卷 -->
    <section class="tg-lore-section">
      <div class="lore-card">
        <header class="lore-head">
          <span class="lh-mark">【 汉 镜 金 石 铭 文 】</span>
          <h3 class="lh-title">西汉「日光镜」十六字吉语全释</h3>
          <p class="lh-desc">汉代文人将至深家国情怀与天地乾阳熔铸于青铜之中，随身佩鉴，见日生明</p>
        </header>

        <div class="lore-quarters">
          <div
            class="quarter-card"
            :class="{ active: activeQuarter === '见日之光' }"
            @click="selectQuarter('见日之光')"
          >
            <div class="qc-head">
              <span class="qc-tag">乾阳初照</span>
              <h4 class="qc-title">见日之光</h4>
            </div>
            <p class="qc-body">天人感应，破晓拂云。古镜受天地日光直照，则金石生辉，微曲通明。</p>
          </div>

          <div
            class="quarter-card"
            :class="{ active: activeQuarter === '天下大明' }"
            @click="selectQuarter('天下大明')"
          >
            <div class="qc-head">
              <span class="qc-tag">盛治承平</span>
              <h4 class="qc-title">天下大明</h4>
            </div>
            <p class="qc-body">日出旸谷，普照八荒。汉代海内一统之宏愿，政平讼理，天下皎然。</p>
          </div>

          <div
            class="quarter-card"
            :class="{ active: activeQuarter === '长乐未央' }"
            @click="selectQuarter('长乐未央')"
          >
            <div class="qc-head">
              <span class="qc-tag">宫阙吉语</span>
              <h4 class="qc-title">长乐未央</h4>
            </div>
            <p class="qc-body">取汉代长乐宫、未央宫之名，祝颂长生无极、喜乐永固、福泽千秋。</p>
          </div>

          <div
            class="quarter-card"
            :class="{ active: activeQuarter === '长毋相忘' }"
            @click="selectQuarter('长毋相忘')"
          >
            <div class="qc-head">
              <span class="qc-tag">千里相思</span>
              <h4 class="qc-title">长毋相忘</h4>
            </div>
            <p class="qc-body">关山迢递，征人离别。赠镜为信，揽镜如面，相思绵延，永矢弗忘。</p>
          </div>
        </div>

        <!-- 选中单字详情弹框 (Popover) -->
        <div v-if="selectedChar" class="char-detail-box">
          <div class="cdb-left">
            <span class="cdb-char">{{ selectedChar.char }}</span>
            <span class="cdb-pinyin">{{ selectedChar.pinyin }}</span>
          </div>
          <div class="cdb-right">
            <span class="cdb-quarter">所属文段：{{ selectedChar.quarter }}</span>
            <p class="cdb-meaning">{{ selectedChar.meaning }}</p>
          </div>
          <button class="cdb-close" @click="selectedChar = null">✕</button>
        </div>
      </div>
    </section>

    <!-- 沈括《梦溪笔谈》微应力剖面与几何光路示踪抽屉 (Modal) -->
    <div v-if="showStressModal" class="tg-modal-mask" @click.self="showStressModal = false">
      <div class="stress-dialog" role="dialog" aria-label="沈括微应力剖面示踪">
        <header class="sd-head">
          <div class="sd-fishtail">
            <span class="ft-line"></span>
            <span class="ft-label">【 梦 溪 笔 谈 · 卷 十 九 】</span>
            <span class="ft-line"></span>
          </div>
          <h2 class="sd-title">沈括论古鉴透光之理与几何光路</h2>
          <button class="sd-close" @click="showStressModal = false; sfx.blip()">✕</button>
        </header>

        <div class="sd-body">
          <div class="sd-quote">
            <p>
              “人有疑其薄处透光者，鉴大数寸，重十余斤，安得薄处透光？此盖铸时薄处先冷，唯背文厚处后冷，铜缩多，肉薄处铜缩少；薄处微洼，厚处微隆，虽平莹若镜，而隐然有文，因日光而发焉。”
            </p>
            <span class="quote-src">——北宋 · 沈括《梦溪笔谈·器用》</span>
          </div>

          <!-- 剖面应力与反射光路矢量图 -->
          <div class="sd-diagram">
            <svg viewBox="0 0 600 240" class="diagram-svg">
              <!-- 入射平行光束 -->
              <g class="diag-rays-in">
                <line x1="80" y1="20" x2="80" y2="120" />
                <line x1="160" y1="20" x2="160" y2="120" />
                <line x1="240" y1="20" x2="240" y2="120" />
                <line x1="320" y1="20" x2="320" y2="120" />
                <line x1="400" y1="20" x2="400" y2="120" />
                <line x1="480" y1="20" x2="480" y2="120" />
              </g>

              <!-- 镜体剖面 (青铜厚度不均) -->
              <path
                d="M 60 120 Q 150 122 240 119 Q 330 122 420 119 Q 500 122 540 120 L 540 160 Q 420 180 300 160 Q 180 180 60 160 Z"
                class="diag-bronze-body"
              />

              <!-- 背部厚文突起 -->
              <rect x="150" y="160" width="40" height="24" rx="2" class="diag-rib" />
              <rect x="310" y="160" width="40" height="24" rx="2" class="diag-rib" />
              <rect x="470" y="160" width="40" height="24" rx="2" class="diag-rib" />

              <!-- 反射汇聚焦散光线 (Ray Convergence) -->
              <g class="diag-rays-out">
                <line x1="150" y1="120" x2="220" y2="40" class="ray-converge" />
                <line x1="190" y1="120" x2="220" y2="40" class="ray-converge" />
                <line x1="310" y1="120" x2="380" y2="40" class="ray-converge" />
                <line x1="350" y1="120" x2="380" y2="40" class="ray-converge" />
              </g>

              <!-- 标注文字 -->
              <text x="170" y="205" class="diag-txt">背文厚处 (冷缩多)</text>
              <text x="330" y="205" class="diag-txt">背文厚处 (冷缩多)</text>
              <text x="70" y="105" class="diag-txt-sub">微凹陷区 (曲率汇聚)</text>
              <text x="210" y="30" class="diag-txt-focus">焦散亮点 (Caustic Focus)</text>
            </svg>
          </div>

          <div class="sd-lore-points">
            <div class="point-item">
              <span class="pt-num">01</span>
              <div class="pt-info">
                <b>纳米微曲率 ($\Delta z pprox 0.1\,\mu	ext{m}$)</b>
                <p>镜面宏观平整如砥，但背文厚实部位在铸造凝固时产生更大拉应力，导致正面出现肉眼不可见的微米级微凹曲率。</p>
              </div>
            </div>

            <div class="point-item">
              <span class="pt-num">02</span>
              <div class="pt-info">
                <b>非线性几何光学焦散 (Caustic Optics)</b>
                <p>微凹区域如同微型凹面镜汇聚光线，微凸区域发散光线。在 1 米左右的物距处，反射光斑形成与镜背纹样完全对应的光强分布。</p>
              </div>
            </div>

            <div class="point-item">
              <span class="pt-num">03</span>
              <div class="pt-info">
                <b>现代激光干涉验证 (1975 年上海科技史考证)</b>
                <p>上海博物馆、复旦大学与上海光机所联合用氦氖激光干涉仪对西汉透光镜进行曲率干涉测量，完全证实了沈括九百年前的洞见。</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* =====================================================================
 * v3「朱墨刻本」古典视觉材质体系 (西汉透光古镜工坊)
 * ===================================================================== */
.tg-page {
  min-height: 100vh;
  background-color: var(--color-bg, #f4efe6);
  color: var(--color-text, #1c1815);
  display: flex;
  flex-direction: column;
  position: relative;
  overflow-x: hidden;
  user-select: none;
}

/* 光照环境变体 */
.tg-page.light-sun {
  --beam-color: rgba(235, 175, 45, 0.45);
  --halo-glow: rgba(255, 210, 100, 0.25);
}
.tg-page.light-candle {
  --beam-color: rgba(240, 110, 40, 0.5);
  --halo-glow: rgba(255, 140, 60, 0.3);
}
.tg-page.light-moon {
  --beam-color: rgba(180, 210, 240, 0.4);
  --halo-glow: rgba(210, 235, 255, 0.22);
}

/* 顶栏 */
.tg-head {
  border-bottom: 2px solid var(--color-ink, #231f1d);
  background: var(--color-surface, #ece5d8);
  padding: 0.75rem 1.5rem;
}
.tg-head-wrap {
  max-width: 1380px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.tg-back {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  color: var(--color-text, #1c1815);
  font-family: inherit;
  font-size: 0.88rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.tg-back:hover {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
}
.tg-title-box {
  text-align: center;
}
.tg-fishtail {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.2rem;
}
.ft-line {
  width: 28px;
  height: 1px;
  background: var(--color-vermilion, #b83b26);
}
.ft-label {
  font-size: 0.78rem;
  color: var(--color-vermilion, #b83b26);
  letter-spacing: 0.12em;
  font-weight: 600;
}
.tg-title {
  font-size: 1.32rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  margin: 0;
  font-family: 'Songti SC', 'SimSun', serif;
}
.tg-subtitle {
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0.2rem 0 0;
}
.tg-act-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  color: var(--color-text, #1c1815);
  font-size: 0.85rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.tg-act-btn:hover,
.tg-act-btn.active {
  border-color: var(--color-vermilion, #b83b26);
  background: rgba(184, 59, 38, 0.08);
  color: var(--color-vermilion, #b83b26);
}

/* 工坊核心双区 */
.tg-workbench {
  max-width: 1380px;
  width: 100%;
  margin: 1.5rem auto;
  padding: 0 1.5rem;
  display: grid;
  grid-template-columns: 1fr 1.08fr;
  gap: 1.5rem;
  align-items: start;
}

/* 左区：照壁素壁 */
.tg-wall-section {
  display: flex;
  flex-direction: column;
}
.wall-frame {
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 3px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.wall-header {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.82rem;
}
.wall-badge {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-weight: 600;
  color: var(--color-ink, #231f1d);
}
.badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-vermilion, #b83b26);
}
.wall-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-text-muted, #7c7267);
  font-family: monospace;
}
.status-sep {
  opacity: 0.4;
}
.focus-hit {
  color: #a46d18;
  font-weight: bold;
}

/* 素壁粉墙画布 */
.wall-plaster {
  height: 480px;
  background: #ede7dc;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
}
.wall-texture {
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(rgba(0, 0, 0, 0.03) 1px, transparent 1px),
    linear-gradient(to right, rgba(0, 0, 0, 0.01) 1px, transparent 1px);
  background-size: 16px 16px, 32px 32px;
  pointer-events: none;
}

/* 焦散投影母体 */
.caustic-projection {
  width: 320px;
  height: 320px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.08s ease-out, opacity 0.2s ease;
  pointer-events: auto;
}

/* 晕光散辉 */
.caustic-halo {
  position: absolute;
  inset: -20px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--beam-color) 0%, var(--halo-glow) 50%, transparent 75%);
  filter: blur(14px);
  pointer-events: none;
}

/* 焦散铭文核心图 */
.caustic-content {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #7a5015;
  filter: drop-shadow(0 0 6px rgba(212, 160, 48, 0.7));
}
.caustic-content.in-focus {
  color: #5c3809;
  filter: drop-shadow(0 0 10px rgba(245, 185, 45, 0.95)) drop-shadow(0 0 2px #fff6c7);
}

/* 铭文文字圈 */
.caustic-inscription {
  position: absolute;
  inset: 0;
  z-index: 2;
  font-family: 'Songti SC', 'SimSun', serif;
  font-weight: 700;
  pointer-events: auto;
}
.quarter-box {
  position: absolute;
  display: flex;
  gap: 0.6rem;
  letter-spacing: 0.15em;
  font-size: 1.15rem;
  cursor: pointer;
  transition: all 0.2s ease;
}
.quarter-box:hover,
.quarter-box.active {
  color: var(--color-vermilion, #b83b26);
  transform: scale(1.08);
}
.quarter-box.north {
  top: 48px;
  left: 50%;
  transform: translateX(-50%);
}
.quarter-box.south {
  bottom: 48px;
  left: 50%;
  transform: translateX(-50%);
}
.quarter-box.east {
  right: 28px;
  top: 50%;
  transform: translateY(-50%) rotate(90deg);
}
.quarter-box.west {
  left: 28px;
  top: 50%;
  transform: translateY(-50%) rotate(-90deg);
}
.c-char {
  transition: transform 0.15s ease;
}
.c-char:hover {
  transform: scale(1.2);
}

/* SVG 焦散光丝 */
.caustic-lines {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  stroke: currentColor;
  fill: none;
  opacity: 0.65;
  stroke-linecap: round;
}
.line-outer { stroke-width: 2.2; }
.line-sawtooth { stroke-width: 1.5; stroke-dasharray: 4 3; }
.line-inner { stroke-width: 1.8; }
.line-tlv { stroke-width: 2.4; }
.line-boss { stroke-width: 2.5; fill: rgba(220, 160, 40, 0.15); }

/* 四神方位剪影 */
.beast-indicators {
  position: absolute;
  inset: 0;
  pointer-events: none;
  font-size: 0.72rem;
  opacity: 0.55;
  color: inherit;
}
.beast {
  position: absolute;
  font-family: serif;
}
.b-north { top: 96px; left: 50%; transform: translateX(-50%); }
.b-south { bottom: 96px; left: 50%; transform: translateX(-50%); }
.b-east { right: 88px; top: 50%; transform: translateY(-50%); }
.b-west { left: 88px; top: 50%; transform: translateY(-50%); }

.ray-vector-tip {
  position: absolute;
  bottom: 0.7rem;
  left: 1rem;
  font-size: 0.75rem;
  color: var(--color-text-muted, #7c7267);
  background: rgba(255, 255, 255, 0.6);
  padding: 0.2rem 0.6rem;
  border-radius: 2px;
}

/* 控焦轨 */
.wall-controls {
  padding: 0.85rem 1.2rem;
  background: var(--color-card, #fbf8f2);
}
.ctrl-group {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.ctrl-label {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  font-weight: 600;
}
.val-tag {
  color: var(--color-vermilion, #b83b26);
  font-family: monospace;
}
.dist-slider {
  width: 100%;
  accent-color: var(--color-vermilion, #b83b26);
  cursor: pointer;
}
.dist-ticks {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: var(--color-text-muted, #7c7267);
}
.tick-opt {
  color: #a46d18;
  font-weight: 600;
}

/* 右区：案头青铜古镜 */
.tg-mirror-section {
  display: flex;
  flex-direction: column;
}
.mirror-panel {
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 3px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 工具栏 */
.mirror-toolbar {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.tb-left, .tb-right {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}
.mode-btn, .tb-act {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.8rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  color: var(--color-text, #1c1815);
  font-size: 0.82rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.mode-btn.active {
  border-color: var(--color-vermilion, #b83b26);
  background: rgba(184, 59, 38, 0.1);
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}
.tb-act:hover {
  border-color: var(--color-ink, #231f1d);
}

/* 3D 把玩舞台 */
.mirror-stage {
  height: 480px;
  background: radial-gradient(circle, #3d352e 0%, #1f1a17 100%);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
  touch-action: none;
}
.mirror-stage:active {
  cursor: grabbing;
}
.mirror-stage.mode-polish {
  cursor: crosshair;
}

/* 3D 旋转容器 */
.mirror-pivot {
  width: 380px;
  height: 380px;
  position: relative;
  transform-style: preserve-3d;
  transition: transform 0.06s ease-out;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 丝绶挂带 */
.silk-ribbon {
  position: absolute;
  top: -42px;
  left: 50%;
  transform-origin: top center;
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
  z-index: 10;
}
.ribbon-knot {
  width: 14px;
  height: 14px;
  background: #a9281e;
  border-radius: 50%;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
}
.ribbon-tail {
  position: absolute;
  top: 10px;
  width: 6px;
  height: 48px;
  background: linear-gradient(to bottom, #a9281e 0%, #7d1c15 100%);
  border-radius: 1px;
}
.ribbon-tail.left { left: -3px; transform: rotate(12deg); }
.ribbon-tail.right { right: -3px; transform: rotate(-12deg); }

/* 镜体双面翻转结构 */
.mirror-body {
  width: 100%;
  height: 100%;
  position: relative;
  transform-style: preserve-3d;
}
.mirror-face {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  backface-visibility: hidden;
  box-shadow: 0 12px 35px rgba(0, 0, 0, 0.65);
}
.mirror-face.front {
  transform: rotateY(0deg);
}
.mirror-face.back {
  transform: rotateY(180deg);
}

/* 青铜基底镜面 */
.bronze-surface {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  overflow: hidden;
}
.bronze-surface.malachite { background: radial-gradient(circle, #5b7362 0%, #2f4537 70%, #1a2920 100%); }
.bronze-surface.black { background: radial-gradient(circle, #3d3935 0%, #22201e 70%, #141312 100%); }
.bronze-surface.mercury { background: radial-gradient(circle, #a2ada8 0%, #68726e 70%, #3e4542 100%); }
.bronze-surface.gold { background: radial-gradient(circle, #cca658 0%, #8c6e32 70%, #4a3814 100%); }

/* 镜面耀斑 */
.specular-glare {
  position: absolute;
  width: 180px;
  height: 180px;
  top: 20%;
  left: 20%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.45) 0%, rgba(255, 240, 200, 0.15) 50%, transparent 80%);
  border-radius: 50%;
  pointer-events: none;
  filter: blur(12px);
}

/* 隐应力线 */
.latent-stress-lines {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px dashed rgba(255, 255, 255, 0.12);
  pointer-events: none;
}

/* 抛光擦拭画布 */
.polish-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: crosshair;
}

/* 外框铜圈 */
.mirror-rim {
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: 8px solid #4a3e2e;
  box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.6), 0 4px 12px rgba(0, 0, 0, 0.5);
  pointer-events: none;
}

/* 背面浮雕 */
.relief-back {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 25px rgba(0, 0, 0, 0.7);
}
.relief-back.malachite { background: radial-gradient(circle, #385243 0%, #1f3026 80%); color: #7cb392; }
.relief-back.black { background: radial-gradient(circle, #2d2926 0%, #171513 80%); color: #857d77; }
.relief-back.mercury { background: radial-gradient(circle, #68736f 0%, #353b39 80%); color: #cfded9; }
.relief-back.gold { background: radial-gradient(circle, #856930 0%, #473614 80%); color: #f0cb78; }

/* 纽座 */
.central-boss {
  width: 64px;
  height: 64px;
  position: relative;
  z-index: 5;
  cursor: pointer;
}
.boss-dome {
  position: absolute;
  inset: 8px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #eedc98 0%, #5e4719 75%, #2a1f0a 100%);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
}

/* 铭文文字回环 */
.back-inscription-ring {
  position: absolute;
  inset: 0;
  z-index: 4;
}
.back-char {
  position: absolute;
  top: 50%;
  left: 50%;
  margin-top: -10px;
  margin-left: -10px;
  width: 20px;
  height: 20px;
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 0.95rem;
  font-weight: 700;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}
.back-char:hover, .back-char.active {
  color: #fff;
  text-shadow: 0 0 8px #ffdf79;
}

/* 背部 SVG 纹饰 */
.back-relief-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  stroke: currentColor;
  fill: none;
  stroke-linecap: round;
}
.rel-rim { stroke-width: 4; }
.rel-saw { stroke-width: 1.5; stroke-dasharray: 5 4; }
.rel-ring { stroke-width: 2.5; }
.rel-boss-seat { stroke-width: 3; fill: rgba(0, 0, 0, 0.25); }
.rel-tlv-group { stroke-width: 3; }

/* 飞溅粒子 */
.particle-overlay {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 999;
}
.rust-particle {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}

.stage-guide {
  position: absolute;
  bottom: 0.8rem;
  font-size: 0.76rem;
  color: rgba(255, 255, 255, 0.7);
  background: rgba(0, 0, 0, 0.4);
  padding: 0.25rem 0.8rem;
  border-radius: 20px;
  backdrop-filter: blur(4px);
  pointer-events: none;
}

/* 研磨仪表板 */
.polish-dashboard {
  padding: 0.75rem 1.2rem;
  background: var(--color-card, #fbf8f2);
  border-bottom: 1px solid var(--color-border, #cfc6b6);
}
.dash-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.dash-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
}
.dash-label {
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
}
.polish-progress-bar {
  flex: 1;
  max-width: 240px;
  height: 8px;
  background: #e2dac9;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--color-border, #cfc6b6);
}
.bar-fill {
  height: 100%;
  background: linear-gradient(to right, #43735c 0%, #b83b26 60%, #e5a93b 100%);
  transition: width 0.15s ease;
}
.dash-val {
  font-family: monospace;
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--color-vermilion, #b83b26);
}
.dash-actions {
  display: flex;
  gap: 0.5rem;
}
.dash-btn {
  padding: 0.35rem 0.75rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-surface, #ece5d8);
  font-size: 0.78rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.dash-btn:hover {
  border-color: var(--color-ink, #231f1d);
}
.dash-btn.highlight {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}

/* 底部属性胶囊 */
.mirror-meta-tabs {
  padding: 0.75rem 1.2rem;
  background: var(--color-surface, #ece5d8);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.meta-section {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.82rem;
}
.meta-title {
  color: var(--color-text-muted, #7c7267);
  white-space: nowrap;
}
.pill-group {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}
.pill-btn {
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  color: var(--color-text, #1c1815);
  font-size: 0.76rem;
  cursor: pointer;
  border-radius: 12px;
  transition: all 0.2s ease;
}
.pill-btn:hover, .pill-btn.active {
  border-color: var(--color-vermilion, #b83b26);
  background: rgba(184, 59, 38, 0.08);
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}

/* 铭文典故长卷 */
.tg-lore-section {
  max-width: 1380px;
  margin: 1rem auto 2.5rem;
  padding: 0 1.5rem;
  width: 100%;
}
.lore-card {
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 3px;
  padding: 1.5rem;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.05);
}
.lore-head {
  text-align: center;
  margin-bottom: 1.2rem;
}
.lh-mark {
  font-size: 0.78rem;
  color: var(--color-vermilion, #b83b26);
  letter-spacing: 0.12em;
  font-weight: 600;
}
.lh-title {
  font-size: 1.2rem;
  margin: 0.2rem 0;
  font-family: 'Songti SC', 'SimSun', serif;
}
.lh-desc {
  font-size: 0.8rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0;
}
.lore-quarters {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}
.quarter-card {
  background: var(--color-card, #fbf8f2);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 2px;
  padding: 1rem;
  cursor: pointer;
  transition: all 0.2s ease;
}
.quarter-card:hover, .quarter-card.active {
  border-color: var(--color-vermilion, #b83b26);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(184, 59, 38, 0.12);
}
.qc-tag {
  font-size: 0.72rem;
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}
.qc-title {
  font-size: 1.05rem;
  font-family: 'Songti SC', 'SimSun', serif;
  margin: 0.2rem 0 0.4rem;
}
.qc-body {
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  line-height: 1.5;
  margin: 0;
}

/* 弹出单字详情 */
.char-detail-box {
  margin-top: 1.2rem;
  background: var(--color-card, #fbf8f2);
  border: 1px solid var(--color-vermilion, #b83b26);
  border-radius: 2px;
  padding: 0.8rem 1.2rem;
  display: flex;
  align-items: center;
  gap: 1.2rem;
  position: relative;
  animation: fadeIn 0.2s ease;
}
.cdb-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-right: 1.2rem;
  border-right: 1px solid var(--color-border, #cfc6b6);
}
.cdb-char {
  font-size: 2rem;
  font-family: 'Songti SC', 'SimSun', serif;
  font-weight: bold;
  color: var(--color-vermilion, #b83b26);
}
.cdb-pinyin {
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
}
.cdb-right {
  flex: 1;
}
.cdb-quarter {
  font-size: 0.78rem;
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}
.cdb-meaning {
  font-size: 0.85rem;
  margin: 0.2rem 0 0;
}
.cdb-close {
  background: none;
  border: none;
  font-size: 1.1rem;
  cursor: pointer;
  color: var(--color-text-muted, #7c7267);
}

/* 沈括示踪弹窗 (Modal) */
.tg-modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(18, 16, 14, 0.7);
  backdrop-filter: blur(4px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}
.stress-dialog {
  background: var(--color-surface, #ece5d8);
  border: 2px solid var(--color-ink, #231f1d);
  max-width: 720px;
  width: 100%;
  border-radius: 3px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.4);
  overflow: hidden;
  animation: modalScale 0.25s ease;
}
.sd-head {
  padding: 1rem 1.5rem;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--color-card, #fbf8f2);
}
.sd-title {
  font-size: 1.15rem;
  margin: 0.15rem 0 0;
  font-family: 'Songti SC', 'SimSun', serif;
}
.sd-close {
  background: none;
  border: none;
  font-size: 1.3rem;
  cursor: pointer;
  color: var(--color-text-muted, #7c7267);
}
.sd-body {
  padding: 1.2rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-height: 75vh;
  overflow-y: auto;
}
.sd-quote {
  background: var(--color-card, #fbf8f2);
  border-left: 3px solid var(--color-vermilion, #b83b26);
  padding: 0.8rem 1rem;
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--color-text, #1c1815);
}
.quote-src {
  display: block;
  text-align: right;
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  margin-top: 0.35rem;
}

/* 光路矢量图 */
.sd-diagram {
  background: #25221f;
  border-radius: 3px;
  padding: 0.75rem;
}
.diagram-svg {
  width: 100%;
  height: auto;
}
.diag-rays-in line {
  stroke: #e6b34a;
  stroke-width: 1.5;
  stroke-dasharray: 4 2;
  opacity: 0.7;
}
.diag-bronze-body {
  fill: #425246;
  stroke: #667c6d;
  stroke-width: 1.5;
}
.diag-rib {
  fill: #2d3830;
  stroke: #7c9483;
  stroke-width: 1.5;
}
.diag-rays-out line {
  stroke: #ffda6a;
  stroke-width: 2;
  opacity: 0.9;
}
.diag-txt {
  fill: #a5b5aa;
  font-size: 11px;
}
.diag-txt-sub {
  fill: #e0b467;
  font-size: 11px;
}
.diag-txt-focus {
  fill: #ffdf79;
  font-size: 12px;
  font-weight: bold;
}

.sd-lore-points {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.point-item {
  display: flex;
  gap: 0.8rem;
  align-items: flex-start;
}
.pt-num {
  font-family: monospace;
  font-size: 1.1rem;
  font-weight: bold;
  color: var(--color-vermilion, #b83b26);
  line-height: 1;
  padding-top: 0.15rem;
}
.pt-info b {
  font-size: 0.88rem;
  color: var(--color-text, #1c1815);
}
.pt-info p {
  font-size: 0.78rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0.2rem 0 0;
  line-height: 1.5;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes modalScale {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: scale(1); }
}

/* 窄屏与移动端适配 */
@media (max-width: 1024px) {
  .tg-workbench {
    grid-template-columns: 1fr;
  }
  .lore-quarters {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .wall-plaster, .mirror-stage {
    height: 380px;
  }
  .mirror-pivot {
    width: 300px;
    height: 300px;
  }
  .lore-quarters {
    grid-template-columns: 1fr;
  }
  .dash-row {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
