<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

// 模式：司南勺、水浮法、碗唇旋定法、缕悬法
type CompassMode = 'spoon' | 'water' | 'lip' | 'silk'
const currentMode = ref<CompassMode>('spoon')

// 地盘方位
const DIRECTIONS_24 = [
  { name: '子', angle: 0, type: 'branch', element: '水', pinyin: 'zǐ' },
  { name: '癸', angle: 15, type: 'stem', element: '水', pinyin: 'guǐ' },
  { name: '丑', angle: 30, type: 'branch', element: '土', pinyin: 'chǒu' },
  { name: '艮', angle: 45, type: 'trigram', element: '土', pinyin: 'gèn' },
  { name: '寅', angle: 60, type: 'branch', element: '木', pinyin: 'yín' },
  { name: '甲', angle: 75, type: 'stem', element: '木', pinyin: 'jiǎ' },
  { name: '卯', angle: 90, type: 'branch', element: '木', pinyin: 'mǎo' },
  { name: '乙', angle: 105, type: 'stem', element: '木', pinyin: 'yǐ' },
  { name: '辰', angle: 120, type: 'branch', element: '土', pinyin: 'chén' },
  { name: '巽', angle: 135, type: 'trigram', element: '木', pinyin: 'xùn' },
  { name: '巳', angle: 150, type: 'branch', element: '火', pinyin: 'sì' },
  { name: '丙', angle: 165, type: 'stem', element: '火', pinyin: 'bǐng' },
  { name: '午', angle: 180, type: 'branch', element: '火', pinyin: 'wǔ' },
  { name: '丁', angle: 195, type: 'stem', element: '火', pinyin: 'dīng' },
  { name: '未', angle: 210, type: 'branch', element: '土', pinyin: 'wèi' },
  { name: '坤', angle: 225, type: 'trigram', element: '土', pinyin: 'kūn' },
  { name: '申', angle: 240, type: 'branch', element: '金', pinyin: 'shēn' },
  { name: '庚', angle: 255, type: 'stem', element: '金', pinyin: 'gēng' },
  { name: '酉', angle: 270, type: 'branch', element: '金', pinyin: 'yǒu' },
  { name: '辛', angle: 285, type: 'stem', element: '金', pinyin: 'xīn' },
  { name: '戌', angle: 300, type: 'branch', element: '土', pinyin: 'xū' },
  { name: '乾', angle: 315, type: 'trigram', element: '金', pinyin: 'qián' },
  { name: '亥', angle: 330, type: 'branch', element: '水', pinyin: 'hài' },
  { name: '壬', angle: 345, type: 'stem', element: '水', pinyin: 'rén' },
]

// Canvas 容器
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null

// 司南勺与磁针物理状态
const spoonAngle = ref(Math.PI) // 弧度，指向南方为 PI
let angularVel = 0
let isDragging = false
let dragStartAngle = 0
let lastDragAngle = 0
let lastDragTime = 0

// 地磁偏角（沈括发现：常微偏东，不全南也，单位：度）
const magneticDeclination = ref(5.4) // 默认北宋开封/杭州偏东 5.4 度

// 外部磁石扰动
const showMagnet = ref(false)
const magnetPos = ref({ x: 380, y: 120 })
let isDraggingMagnet = false

// 水波微物理（用于水浮法）
const waveGridSize = 64
let waveCurrent: Float32Array = new Float32Array(waveGridSize * waveGridSize)
let wavePrevious: Float32Array = new Float32Array(waveGridSize * waveGridSize)

// 铁屑微粒 (500 粒)
interface IronFiling {
  x: number
  y: number
  angle: number
  len: number
}
let ironFilings: IronFiling[] = []

// 磨针生磁微交互
const magnetizeProgress = ref(0)
const isMagnetizing = ref(false)
let needleStrokeCount = 0

// 模式说明
const MODE_DESCS = {
  spoon: {
    title: '汉代磁石司南 · 杓投于地',
    doc: '东汉王充《论衡·是应篇》载：“司南之杓，投之于地，其柢指南。”天然磁石琢磨成勺，置于青铜地盘，利用地磁偶极子力矩定向。',
    tip: '按住磁石勺在青铜盘内划圈甩动，松手后观察微物理摩擦阻尼与地磁恢复力矩',
  },
  water: {
    title: '北宋沈括水浮法 · 浮萍浮叶',
    doc: '《梦溪笔谈》：“水浮多荡，剪沉木如芥子许，贯针其中，浮于水面。”水波微澜，磁针随水波动荡后自趋子午。',
    tip: '点击青瓷水盂激荡涟漪，水波波动方程扩散，磁针轻浮回转',
  },
  lip: {
    title: '北宋沈括碗唇法 · 滑利旋定',
    doc: '《梦溪笔谈》：“碗唇上皆可为之，运转尤速，但坚滑易坠。”瓷盏口沿为刀口支点，摩擦系数极小，微力即转。',
    tip: '轻触碗唇两端施加切向微冲量，观察高灵敏度低阻尼微摆',
  },
  silk: {
    title: '北宋沈括缕悬法 · 地磁偏角首见',
    doc: '《梦溪笔谈》：“以独茧缕，用芥子许蜡缀于针腰，悬于无风处，则指南，然常微偏东，不全南也。”人类历史上首次科学记载地磁偏角！',
    tip: '调节下方地磁偏角滑块，对比真北（地理正子午）与磁北的微偏度数',
  },
}

// 当前指向度数计算
const currentAzimuthDeg = computed(() => {
  let deg = (spoonAngle.value * 180 / Math.PI) % 360
  if (deg < 0) deg += 360
  return Math.round(deg * 10) / 10
})

// 当前最接近的地盘二十四山
const closestDirection = computed(() => {
  const deg = currentAzimuthDeg.value
  let best = DIRECTIONS_24[0]
  let minDiff = 999
  for (const d of DIRECTIONS_24) {
    let diff = Math.abs(d.angle - deg)
    if (diff > 180) diff = 360 - diff
    if (diff < minDiff) {
      minDiff = diff
      best = d
    }
  }
  return best
})

// 初始化铁屑微粒
function initIronFilings(w: number, h: number): void {
  ironFilings = []
  const count = 380
  for (let i = 0; i < count; i++) {
    // 环绕地盘分布
    const r = 40 + Math.random() * 220
    const th = Math.random() * Math.PI * 2
    ironFilings.push({
      x: w / 2 + r * Math.cos(th),
      y: h / 2 + r * Math.sin(th),
      angle: 0,
      len: 5 + Math.random() * 7,
    })
  }
}

// 激发水波扰动
function triggerWaterDrop(cx: number, cy: number, strength = 18): void {
  const gx = Math.floor((cx / (canvasRef.value?.width || 560)) * waveGridSize)
  const gy = Math.floor((cy / (canvasRef.value?.height || 560)) * waveGridSize)
  if (gx >= 2 && gx < waveGridSize - 2 && gy >= 2 && gy < waveGridSize - 2) {
    waveCurrent[gy * waveGridSize + gx] = strength
    waveCurrent[gy * waveGridSize + (gx + 1)] = strength * 0.7
    waveCurrent[(gy + 1) * waveGridSize + gx] = strength * 0.7
  }
  sfx.waterRipple(0.04)
}

// 拨动司南勺或磁针
function flickCompass(impulse?: number): void {
  const p = impulse ?? (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 12)
  angularVel = p
  if (currentMode.value === 'spoon') {
    sfx.spoonSpin(Math.abs(p) / 10, 0.06)
  } else if (currentMode.value === 'water') {
    triggerWaterDrop(280, 280, 24)
    sfx.waterRipple(0.05)
  } else {
    sfx.needleBuzz(0.05)
  }
}

// 切换模式
function switchMode(m: CompassMode): void {
  currentMode.value = m
  sfx.toggle()
  if (m === 'water') {
    triggerWaterDrop(280, 280, 30)
  } else if (m === 'spoon') {
    flickCompass(5)
  }
}

// 摩擦生磁
function doStrokeNeedle(): void {
  if (isMagnetizing.value) return
  isMagnetizing.value = true
  needleStrokeCount++
  sfx.leatherRub(0.05)
  magnetizeProgress.value = Math.min(100, needleStrokeCount * 25)
  setTimeout(() => {
    isMagnetizing.value = false
    if (magnetizeProgress.value >= 100) {
      sfx.magnetSnap(0.08)
    }
  }, 220)
}

// 重置磁化
function resetMagnetize(): void {
  needleStrokeCount = 0
  magnetizeProgress.value = 0
  sfx.woodSlide(0.04)
}

// 鼠标/触控交互
function getCanvasCoords(e: MouseEvent | TouchEvent): { x: number; y: number } {
  if (!canvasRef.value) return { x: 0, y: 0 }
  const rect = canvasRef.value.getBoundingClientRect()
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
  const scaleX = canvasRef.value.width / rect.width
  const scaleY = canvasRef.value.height / rect.height
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  }
}

function handlePointerDown(e: MouseEvent | TouchEvent): void {
  const { x, y } = getCanvasCoords(e)
  const cx = 280
  const cy = 280

  // 检查是否点中外部磁石
  if (showMagnet.value) {
    const distToMag = Math.hypot(x - magnetPos.value.x, y - magnetPos.value.y)
    if (distToMag < 42) {
      isDraggingMagnet = true
      sfx.magnetSnap(0.05)
      return
    }
  }

  // 检查是否点中罗盘中心
  const distToCenter = Math.hypot(x - cx, y - cy)
  if (distToCenter < 140) {
    isDragging = true
    dragStartAngle = Math.atan2(y - cy, x - cx)
    lastDragAngle = dragStartAngle
    lastDragTime = performance.now()
    angularVel = 0
    if (currentMode.value === 'water') {
      triggerWaterDrop(x, y, 16)
    } else {
      sfx.spoonSpin(0.8, 0.03)
    }
  }
}

function handlePointerMove(e: MouseEvent | TouchEvent): void {
  const { x, y } = getCanvasCoords(e)
  const cx = 280
  const cy = 280

  if (isDraggingMagnet) {
    magnetPos.value = { x, y }
    return
  }

  if (isDragging) {
    const currentAngle = Math.atan2(y - cy, x - cx)
    let dTh = currentAngle - lastDragAngle
    while (dTh > Math.PI) dTh -= Math.PI * 2
    while (dTh < -Math.PI) dTh += Math.PI * 2

    spoonAngle.value += dTh
    const now = performance.now()
    const dt = Math.max(1, now - lastDragTime) / 1000
    angularVel = dTh / dt
    lastDragAngle = currentAngle
    lastDragTime = now

    if (currentMode.value === 'water' && Math.random() < 0.25) {
      triggerWaterDrop(x, y, 8)
    }
  }
}

function handlePointerUp(): void {
  if (isDragging) {
    isDragging = false
    // 限制最大释放角速度
    angularVel = Math.max(-20, Math.min(20, angularVel))
    if (Math.abs(angularVel) > 3) {
      sfx.spoonSpin(Math.min(1.5, Math.abs(angularVel) / 8), 0.05)
    }
  }
  isDraggingMagnet = false
}

// 物理渲染主循环
function startSimulation(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  const cx = w / 2
  const cy = h / 2

  initIronFilings(w, h)

  let lastTime = performance.now()

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000)
    lastTime = now

    // 1. 物理更新
    if (!isDragging) {
      // 目标指南方向（包含地磁偏角转换）
      // 南方在画布下方，即 PI/2 或根据刻度定义，设南为 180 度 (PI)
      const targetDeclinationRad = (magneticDeclination.value * Math.PI) / 180
      let targetRad = Math.PI + targetDeclinationRad // 指向正南 + 偏角

      // 若有外部磁石，计算外部磁场矢量叠加
      if (showMagnet.value) {
        const dx = magnetPos.value.x - cx
        const dy = magnetPos.value.y - cy
        const dist = Math.hypot(dx, dy)
        if (dist > 10) {
          const magStrength = Math.min(30, 45000 / (dist * dist))
          const magAngle = Math.atan2(dy, dx)
          // 磁石对勺柄/针尖施加引力/斥力
          const fieldX = Math.cos(targetRad) * 4 + Math.cos(magAngle) * magStrength
          const fieldY = Math.sin(targetRad) * 4 + Math.sin(magAngle) * magStrength
          targetRad = Math.atan2(fieldY, fieldX)
        }
      }

      // 地磁恢复力矩 (Restoring torque: tau = -k * sin(theta - target))
      let angleDiff = spoonAngle.value - targetRad
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2

      // 不同模式的力学参数
      let kRestore = 12.0 // 地磁刚度系数
      let damping = 2.4   // 摩擦阻尼系数

      if (currentMode.value === 'spoon') {
        kRestore = 14.0
        damping = 2.8 // 青铜盘干摩擦阻尼
      } else if (currentMode.value === 'water') {
        kRestore = 6.5
        damping = 1.4 // 水面低阻尼黏性
      } else if (currentMode.value === 'lip') {
        kRestore = 9.0
        damping = 0.9 // 瓷盏口沿超低阻尼
      } else if (currentMode.value === 'silk') {
        kRestore = 16.0
        damping = 1.6 // 悬丝微扭转阻尼
      }

      const torque = -kRestore * Math.sin(angleDiff)
      angularVel += torque * dt
      angularVel *= Math.max(0, 1 - damping * dt)
      spoonAngle.value += angularVel * dt
    }

    // 2. 水波方程解算 (Wave equation update)
    if (currentMode.value === 'water') {
      const c2 = 0.12 // 波速平方
      const damp = 0.965 // 衰减系数
      const next = new Float32Array(waveGridSize * waveGridSize)
      for (let y = 1; y < waveGridSize - 1; y++) {
        for (let x = 1; x < waveGridSize - 1; x++) {
          const idx = y * waveGridSize + x
          const laplacian =
            waveCurrent[idx - 1] +
            waveCurrent[idx + 1] +
            waveCurrent[idx - waveGridSize] +
            waveCurrent[idx + waveGridSize] -
            4 * waveCurrent[idx]
          next[idx] = (2 * waveCurrent[idx] - wavePrevious[idx] + c2 * laplacian) * damp
        }
      }
      wavePrevious = waveCurrent
      waveCurrent = next
    }

    // 3. 画面清屏
    ctx.clearRect(0, 0, w, h)

    // 4. 绘制底衬与青铜二十四向地盘
    drawDiPan(ctx, cx, cy)

    // 5. 绘制铁屑磁感线微粒（若启用磁石或模式）
    if (showMagnet.value) {
      drawIronFilings(ctx)
    }

    // 6. 根据模式绘制核心指南器物
    if (currentMode.value === 'spoon') {
      drawLodestoneSpoon(ctx, cx, cy, spoonAngle.value)
    } else if (currentMode.value === 'water') {
      drawWaterCeladonBowl(ctx, cx, cy, spoonAngle.value)
    } else if (currentMode.value === 'lip') {
      drawPorcelainLipNeedle(ctx, cx, cy, spoonAngle.value)
    } else if (currentMode.value === 'silk') {
      drawSuspendedSilkNeedle(ctx, cx, cy, spoonAngle.value)
    }

    // 7. 绘制外部强磁石（可拖拽）
    if (showMagnet.value) {
      drawLodestoneChunk(ctx, magnetPos.value.x, magnetPos.value.y)
    }

    animId = requestAnimationFrame(loop)
  }

  animId = requestAnimationFrame(loop)
}

// 绘制青铜地盘（外方内圆，篆书二十四向）
function drawDiPan(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // 外方：汉代髹漆/青铜铸盘边框
  const boardR = 265
  ctx.save()

  // 盘底阴影
  ctx.shadowColor = 'rgba(20, 16, 12, 0.45)'
  ctx.shadowBlur = 24
  ctx.shadowOffsetY = 8

  // 外方底板（朱黑漆器质感）
  ctx.fillStyle = '#1c1714'
  ctx.fillRect(cx - boardR, cy - boardR, boardR * 2, boardR * 2)
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  // 四周金石弦纹双道
  ctx.strokeStyle = '#4a3d31'
  ctx.lineWidth = 3
  ctx.strokeRect(cx - boardR + 10, cy - boardR + 10, (boardR - 10) * 2, (boardR - 10) * 2)
  ctx.strokeStyle = '#8c7653'
  ctx.lineWidth = 1
  ctx.strokeRect(cx - boardR + 16, cy - boardR + 16, (boardR - 16) * 2, (boardR - 16) * 2)

  // 四角勾连汉云纹
  ctx.fillStyle = '#6b583f'
  ctx.font = '11px "STSong", "SimSun", serif'
  ctx.textAlign = 'center'
  ctx.fillText('天圆地方', cx - boardR + 42, cy - boardR + 32)
  ctx.fillText('律历司南', cx + boardR - 42, cy - boardR + 32)
  ctx.fillText('其柢指南', cx + boardR - 42, cy + boardR - 22)
  ctx.fillText('汉制地盘', cx - boardR + 42, cy + boardR - 22)

  // 内圆：青铜精磨盘
  const diskR = 210
  const diskGrad = ctx.createRadialGradient(cx - 30, cy - 30, 20, cx, cy, diskR)
  diskGrad.addColorStop(0, '#3f382f')
  diskGrad.addColorStop(0.6, '#28241e')
  diskGrad.addColorStop(1, '#181512')
  ctx.fillStyle = diskGrad
  ctx.beginPath()
  ctx.arc(cx, cy, diskR, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#7c674b'
  ctx.lineWidth = 2
  ctx.stroke()

  // 二十四向刻度与八干、十二支、四维文字
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (let i = 0; i < DIRECTIONS_24.length; i++) {
    const item = DIRECTIONS_24[i]
    // 刻度角度（以子为正北 270 度或 0 度）
    // 此处设子为 0 度（正北上方：270 deg in standard Canvas, 即 -PI/2）
    const rad = ((item.angle - 90) * Math.PI) / 180

    // 外圈短刻线
    const r1 = diskR - 4
    const r2 = item.angle % 90 === 0 ? diskR - 24 : item.angle % 30 === 0 ? diskR - 16 : diskR - 10
    const x1 = cx + r1 * Math.cos(rad)
    const y1 = cy + r1 * Math.sin(rad)
    const x2 = cx + r2 * Math.cos(rad)
    const y2 = cy + r2 * Math.sin(rad)

    ctx.beginPath()
    ctx.strokeStyle = item.angle % 90 === 0 ? '#d4af37' : '#8c7653'
    ctx.lineWidth = item.angle % 90 === 0 ? 2 : 1
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()

    // 铭刻汉字
    const tr = diskR - 36
    const tx = cx + tr * Math.cos(rad)
    const ty = cy + tr * Math.sin(rad)

    ctx.save()
    ctx.translate(tx, ty)
    ctx.rotate(rad + Math.PI / 2)

    // 文字高亮
    if (item.name === closestDirection.value.name) {
      ctx.fillStyle = '#ff4d4d'
      ctx.shadowColor = 'rgba(230, 0, 0, 0.6)'
      ctx.shadowBlur = 6
    } else if (item.angle % 90 === 0) {
      ctx.fillStyle = '#e8c27a'
      ctx.shadowBlur = 0
    } else {
      ctx.fillStyle = '#a69076'
      ctx.shadowBlur = 0
    }
    ctx.font = 'bold 13px "STKaiti", "KaiTi", serif'
    ctx.fillText(item.name, 0, 0)
    ctx.restore()
  }

  // 中心天池：研磨如镜的青铜圆镜
  const poolR = 125
  const poolGrad = ctx.createRadialGradient(cx - 30, cy - 30, 15, cx, cy, poolR)
  poolGrad.addColorStop(0, '#5a4f3e')
  poolGrad.addColorStop(0.5, '#3b3429')
  poolGrad.addColorStop(1, '#221e17')
  ctx.fillStyle = poolGrad
  ctx.beginPath()
  ctx.arc(cx, cy, poolR, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#9c8360'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // 天池十字定位线
  ctx.strokeStyle = 'rgba(160, 130, 90, 0.25)'
  ctx.setLineDash([3, 4])
  ctx.beginPath()
  ctx.moveTo(cx - poolR + 10, cy)
  ctx.lineTo(cx + poolR - 10, cy)
  ctx.moveTo(cx, cy - poolR + 10)
  ctx.lineTo(cx, cy + poolR - 10)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.restore()
}

// 绘制汉代天然磁石勺 (Lodestone Spoon)
function drawLodestoneSpoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number): void {
  ctx.save()
  ctx.translate(cx, cy)
  // angle 设南方为 PI，Canvas 零度指向右侧 (+X)，正南指向下方 (+Y = PI/2)
  // 因此旋转角为 angle - PI/2
  ctx.rotate(angle - Math.PI / 2)

  // 1. 勺底投影（随勺身旋转）
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)'
  ctx.shadowBlur = 14
  ctx.shadowOffsetY = 6
  ctx.fillStyle = '#0f0e0c'
  ctx.beginPath()
  ctx.arc(0, 0, 36, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 2. 天然磁石勺底球体（天然磁铁矿 Fe3O4 粗粝暗褐带微反光质感）
  const spoonGrad = ctx.createRadialGradient(-10, -12, 4, 0, 0, 38)
  spoonGrad.addColorStop(0, '#665548')
  spoonGrad.addColorStop(0.35, '#45382e')
  spoonGrad.addColorStop(0.75, '#2b231d')
  spoonGrad.addColorStop(1, '#171310')

  ctx.fillStyle = spoonGrad
  ctx.beginPath()
  ctx.arc(0, 0, 34, 0, Math.PI * 2)
  ctx.fill()

  // 3. 勺身凹面（勺斗内部研磨光滑）
  const innerGrad = ctx.createRadialGradient(6, 6, 2, 0, 0, 26)
  innerGrad.addColorStop(0, '#241e19')
  innerGrad.addColorStop(0.8, '#3d332a')
  innerGrad.addColorStop(1, '#57493c')
  ctx.fillStyle = innerGrad
  ctx.beginPath()
  ctx.arc(0, 0, 25, 0, Math.PI * 2)
  ctx.fill()

  // 4. 天然磁石斑驳杂质脉络
  ctx.strokeStyle = 'rgba(150, 120, 95, 0.3)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-14, -8)
  ctx.lineTo(12, 10)
  ctx.moveTo(-8, 12)
  ctx.lineTo(8, -14)
  ctx.stroke()

  // 5. 磁石长柄（柄端指向南方）
  const handleLen = 110
  const handleGrad = ctx.createLinearGradient(0, 20, 0, handleLen)
  handleGrad.addColorStop(0, '#4a3d33')
  handleGrad.addColorStop(0.5, '#382e26')
  handleGrad.addColorStop(1, '#221b16')

  ctx.fillStyle = handleGrad
  ctx.beginPath()
  ctx.moveTo(-9, 24)
  // 流线型长柄，前端略粗，柄尾收尖圆滑
  ctx.quadraticCurveTo(-11, 65, -5, handleLen - 12)
  ctx.quadraticCurveTo(0, handleLen + 4, 5, handleLen - 12)
  ctx.quadraticCurveTo(11, 65, 9, 24)
  ctx.closePath()
  ctx.fill()

  // 柄身高光脊线
  ctx.strokeStyle = 'rgba(215, 185, 150, 0.45)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, 28)
  ctx.lineTo(0, handleLen - 10)
  ctx.stroke()

  // 柄尾指南赤色标记微线
  ctx.fillStyle = '#bd3124'
  ctx.beginPath()
  ctx.arc(0, handleLen - 8, 3.5, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

// 绘制水浮法青瓷水盂与水波浮针
function drawWaterCeladonBowl(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number): void {
  ctx.save()

  // 1. 青瓷水盂口沿（龙泉天青釉）
  const bowlR = 115
  ctx.shadowColor = 'rgba(10, 24, 20, 0.5)'
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 6

  const rimGrad = ctx.createRadialGradient(cx - 20, cy - 20, 20, cx, cy, bowlR)
  rimGrad.addColorStop(0, '#5f847c')
  rimGrad.addColorStop(0.8, '#3d6159')
  rimGrad.addColorStop(1, '#25443d')
  ctx.fillStyle = rimGrad
  ctx.beginPath()
  ctx.arc(cx, cy, bowlR, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  // 2. 盂内清水与水波渲染（2D 网格微波动）
  const waterR = 98
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, waterR, 0, Math.PI * 2)
  ctx.clip()

  // 水体深幽色泽
  const waterGrad = ctx.createRadialGradient(cx - 15, cy - 15, 10, cx, cy, waterR)
  waterGrad.addColorStop(0, '#3d6c64')
  waterGrad.addColorStop(0.6, '#234a43')
  waterGrad.addColorStop(1, '#14312c')
  ctx.fillStyle = waterGrad
  ctx.fillRect(cx - waterR, cy - waterR, waterR * 2, waterR * 2)

  // 绘制水波高光网格点
  const step = (waterR * 2) / waveGridSize
  ctx.fillStyle = 'rgba(200, 245, 235, 0.28)'
  for (let y = 3; y < waveGridSize - 3; y += 2) {
    for (let x = 3; x < waveGridSize - 3; x += 2) {
      const val = waveCurrent[y * waveGridSize + x]
      if (Math.abs(val) > 0.4) {
        const px = cx - waterR + x * step
        const py = cy - waterR + y * step
        const r = Math.min(6, Math.abs(val) * 0.4)
        ctx.beginPath()
        ctx.arc(px, py, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.restore()

  // 3. 浮于水面的薄草叶/芦苇灯芯草浮托
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle - Math.PI / 2)

  // 浮草叶
  ctx.fillStyle = '#5c7a42'
  ctx.beginPath()
  ctx.ellipse(0, 0, 9, 38, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#3d522a'
  ctx.lineWidth = 1
  ctx.stroke()

  // 浮草叶中脊脉络
  ctx.strokeStyle = '#85a864'
  ctx.beginPath()
  ctx.moveTo(0, -32)
  ctx.lineTo(0, 32)
  ctx.stroke()

  // 4. 穿心钢针（沈括水浮法穿芦钢针）
  const needleLen = 82
  ctx.strokeStyle = '#d9d3c7'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(0, -needleLen)
  ctx.lineTo(0, needleLen)
  ctx.stroke()

  // 针尖（南极朱砂点染赤色）
  ctx.fillStyle = '#cc2a1e'
  ctx.beginPath()
  ctx.moveTo(0, needleLen + 5)
  ctx.lineTo(-3, needleLen - 12)
  ctx.lineTo(3, needleLen - 12)
  ctx.closePath()
  ctx.fill()

  // 针尾（穿线孔眼）
  ctx.fillStyle = '#222'
  ctx.beginPath()
  ctx.ellipse(0, -needleLen + 8, 1.2, 3, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
  ctx.restore()
}

// 绘制碗唇旋定法磁针
function drawPorcelainLipNeedle(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number): void {
  ctx.save()

  // 1. 定窑白瓷小盏口沿
  const cupR = 100
  ctx.shadowColor = 'rgba(0, 0, 0, 0.4)'
  ctx.shadowBlur = 14
  ctx.strokeStyle = '#e3ded4'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.arc(cx, cy, cupR, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#b8b09f'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy, cupR - 4, 0, Math.PI * 2)
  ctx.arc(cx, cy, cupR + 4, 0, Math.PI * 2)
  ctx.stroke()

  // 2. 磁针横卧于口沿之上（刀口支点）
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle - Math.PI / 2)

  // 针身投影
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 4

  // 精钢磁针
  const nLen = cupR + 25
  const nGrad = ctx.createLinearGradient(-3, 0, 3, 0)
  nGrad.addColorStop(0, '#a39b8c')
  nGrad.addColorStop(0.5, '#f4efe6')
  nGrad.addColorStop(1, '#827a6d')

  ctx.fillStyle = nGrad
  ctx.beginPath()
  ctx.moveTo(0, nLen)
  ctx.lineTo(2.5, nLen - 15)
  ctx.lineTo(2.5, -nLen + 15)
  ctx.lineTo(0, -nLen)
  ctx.lineTo(-2.5, -nLen + 15)
  ctx.lineTo(-2.5, nLen - 15)
  ctx.closePath()
  ctx.fill()

  // 南极朱红
  ctx.fillStyle = '#cf2b1f'
  ctx.beginPath()
  ctx.moveTo(0, nLen)
  ctx.lineTo(2.5, nLen - 18)
  ctx.lineTo(-2.5, nLen - 18)
  ctx.closePath()
  ctx.fill()

  // 支点微接触反光
  ctx.fillStyle = '#fffae8'
  ctx.beginPath()
  ctx.arc(0, cupR, 2, 0, Math.PI * 2)
  ctx.arc(0, -cupR, 2, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
  ctx.restore()
}

// 绘制缕悬法（悬丝与黄蜡缀针，沈括首创）
function drawSuspendedSilkNeedle(ctx: CanvasRenderingContext2D, cx: number, cy: number, angle: number): void {
  ctx.save()

  // 1. 上方悬丝木支架
  ctx.strokeStyle = '#5a4632'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(cx - 70, cy - 140)
  ctx.lineTo(cx, cy - 140)
  ctx.lineTo(cx, cy)
  ctx.stroke()

  // 独茧熟丝（极细白线）
  ctx.strokeStyle = 'rgba(245, 240, 230, 0.75)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(cx, cy - 140)
  ctx.lineTo(cx, cy)
  ctx.stroke()

  // 2. 磁针旋转
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle - Math.PI / 2)

  // 针身
  const sLen = 95
  ctx.strokeStyle = '#e6dfd1'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(0, -sLen)
  ctx.lineTo(0, sLen)
  ctx.stroke()

  // 南端赤色
  ctx.fillStyle = '#d12e21'
  ctx.beginPath()
  ctx.moveTo(0, sLen + 6)
  ctx.lineTo(-3.5, sLen - 16)
  ctx.lineTo(3.5, sLen - 16)
  ctx.closePath()
  ctx.fill()

  // 芥子许蜂蜡（针腰固定处蜜黄蜡滴）
  ctx.fillStyle = '#e8b835'
  ctx.beginPath()
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#9c771b'
  ctx.lineWidth = 1
  ctx.stroke()

  // 3. 标注真北与磁北偏角虚线
  ctx.restore()

  // 地理正子午线（正北正南）
  ctx.save()
  ctx.strokeStyle = 'rgba(200, 200, 200, 0.35)'
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(cx, cy - 130)
  ctx.lineTo(cx, cy + 130)
  ctx.stroke()

  // 磁北磁南线
  const declRad = (magneticDeclination.value * Math.PI) / 180
  ctx.strokeStyle = 'rgba(230, 50, 40, 0.65)'
  ctx.beginPath()
  ctx.moveTo(cx + 130 * Math.sin(declRad), cy - 130 * Math.cos(declRad))
  ctx.lineTo(cx - 130 * Math.sin(declRad), cy + 130 * Math.cos(declRad))
  ctx.stroke()
  ctx.setLineDash([])

  // 偏角弧度指示
  ctx.strokeStyle = '#ff9933'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy, 100, Math.PI / 2, Math.PI / 2 + declRad, declRad < 0)
  ctx.stroke()

  ctx.fillStyle = '#ff9933'
  ctx.font = '11px "STSong", serif'
  ctx.fillText(`偏角 ${magneticDeclination.value > 0 ? '东' : '西'}${Math.abs(magneticDeclination.value)}°`, cx + 35, cy + 90)

  ctx.restore()
  ctx.restore()
}

// 绘制铁屑微粒（沿合成磁场切向排列）
function drawIronFilings(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.lineWidth = 1.2

  const mx = magnetPos.value.x
  const my = magnetPos.value.y

  for (const f of ironFilings) {
    // 计算机械偶极子场方向
    // B = 3(m.r)r - m
    const dx = f.x - mx
    const dy = f.y - my
    const dist = Math.max(15, Math.hypot(dx, dy))
    const alpha = Math.max(0.1, Math.min(0.65, 120 / dist))
    ctx.strokeStyle = `rgba(175, 160, 140, ${alpha})`

    // 磁石偶极子磁力线切向角
    const th = Math.atan2(dy, dx)
    // 偶极场切向近似为 2*th
    const fieldAngle = th + Math.PI / 2 + Math.sin(th) * 0.4

    ctx.beginPath()
    const hx = (f.len / 2) * Math.cos(fieldAngle)
    const hy = (f.len / 2) * Math.sin(fieldAngle)
    ctx.moveTo(f.x - hx, f.y - hy)
    ctx.lineTo(f.x + hx, f.y + hy)
    ctx.stroke()
  }
  ctx.restore()
}

// 绘制外部天然强磁石块（玄铁吸石）
function drawLodestoneChunk(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 4

  // 不规则多边形天然磁铁矿石
  ctx.fillStyle = '#221e1a'
  ctx.beginPath()
  ctx.moveTo(x - 24, y - 18)
  ctx.lineTo(x + 18, y - 26)
  ctx.lineTo(x + 28, y + 8)
  ctx.lineTo(x + 12, y + 26)
  ctx.lineTo(x - 22, y + 22)
  ctx.closePath()
  ctx.fill()

  // 矿石高光脉络
  ctx.strokeStyle = '#5a4f43'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.fillStyle = '#a8947d'
  ctx.font = 'bold 11px "STKaiti", serif'
  ctx.textAlign = 'center'
  ctx.fillText('天然磁石', x, y + 4)
  ctx.restore()
}

// 导出宣纸金石勘印图牒
function exportRubbing(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  sfx.sealStamp(0.08)

  const out = document.createElement('canvas')
  out.width = 720
  out.height = 880
  const ctx = out.getContext('2d')
  if (!ctx) return

  // 仿古生宣底色
  ctx.fillStyle = '#f5efe4'
  ctx.fillRect(0, 0, out.width, out.height)

  // 宣纸帘纹
  ctx.strokeStyle = 'rgba(160, 140, 110, 0.08)'
  ctx.lineWidth = 1
  for (let y = 0; y < out.height; y += 7) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(out.width, y)
    ctx.stroke()
  }

  // 绘制中心司南图形
  ctx.drawImage(canvas, 80, 80, 560, 560)

  // 边框金石篆刻款识
  ctx.strokeStyle = '#2c221c'
  ctx.lineWidth = 3
  ctx.strokeRect(40, 40, 640, 800)
  ctx.strokeStyle = '#8c7653'
  ctx.lineWidth = 1
  ctx.strokeRect(46, 46, 628, 788)

  ctx.fillStyle = '#1c1511'
  ctx.font = 'bold 24px "STKaiti", "KaiTi", serif'
  ctx.textAlign = 'center'
  ctx.fillText('汉代磁石司南 · 二十四向地盘金石谱', 360, 690)

  ctx.font = '14px "STSong", "SimSun", serif'
  ctx.fillStyle = '#5c4838'
  ctx.fillText('“司南之杓，投之于地，其柢指南。” —— 东汉·王充《论衡》', 360, 725)
  ctx.fillText(`当前模式：${MODE_DESCS[currentMode.value].title} ｜ 指向：${closestDirection.value.name}山（${currentAzimuthDeg.value}°）`, 360, 750)

  // 朱砂钤印
  ctx.fillStyle = '#ba2b20'
  ctx.fillRect(560, 700, 52, 52)
  ctx.fillStyle = '#fff'
  ctx.font = '13px "STKaiti", serif'
  ctx.fillText('天机', 586, 722)
  ctx.fillText('金石', 586, 742)

  const url = out.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `天机阁_汉代司南地盘谱_${Date.now()}.png`
  a.click()
}

onMounted(() => {
  startSimulation()
})

onBeforeUnmount(() => {
  if (animId) cancelAnimationFrame(animId)
})
</script>

<template>
  <div class="sinan-page">
    <div class="sinan-container">
      <!-- 页面顶部雅集标题 -->
      <header class="sinan-header">
        <div class="header-fish" aria-hidden="true">
          <span class="line"></span>
          <span class="knot">❖</span>
          <span class="line"></span>
        </div>
        <h1 class="header-title">汉代磁石司南 · 地磁感应工坊</h1>
        <p class="header-desc">
          “司南之杓，投之于地，其柢指南。” 兼考北宋沈括《梦溪笔谈》水浮、碗唇、指甲、缕悬四法与地磁偏角。
        </p>

        <!-- 四大古法导航标签 -->
        <div class="mode-tabs" role="tablist">
          <button
            class="tab-btn"
            :class="{ active: currentMode === 'spoon' }"
            role="tab"
            :aria-selected="currentMode === 'spoon'"
            @click="switchMode('spoon')"
          >
            <span class="tab-badge">汉制</span>
            <span class="tab-text">磁石司南勺</span>
          </button>
          <button
            class="tab-btn"
            :class="{ active: currentMode === 'water' }"
            role="tab"
            :aria-selected="currentMode === 'water'"
            @click="switchMode('water')"
          >
            <span class="tab-badge">宋制</span>
            <span class="tab-text">青瓷水浮法</span>
          </button>
          <button
            class="tab-btn"
            :class="{ active: currentMode === 'lip' }"
            role="tab"
            :aria-selected="currentMode === 'lip'"
            @click="switchMode('lip')"
          >
            <span class="tab-badge">宋制</span>
            <span class="tab-text">瓷盏碗唇法</span>
          </button>
          <button
            class="tab-btn"
            :class="{ active: currentMode === 'silk' }"
            role="tab"
            :aria-selected="currentMode === 'silk'"
            @click="switchMode('silk')"
          >
            <span class="tab-badge">秘传</span>
            <span class="tab-text">单茧缕悬法</span>
          </button>
        </div>
      </header>

      <!-- 主互动案台：左侧物理 Canvas，右侧推演与文献案牍 -->
      <div class="sinan-workbench">
        <!-- 左侧：青铜二十四向盘与司南 Canvas -->
        <div class="canvas-panel">
          <div class="canvas-wrapper">
            <canvas
              ref="canvasRef"
              width="560"
              height="560"
              class="sinan-canvas"
              @mousedown="handlePointerDown"
              @mousemove="handlePointerMove"
              @mouseup="handlePointerUp"
              @mouseleave="handlePointerUp"
              @touchstart.passive="handlePointerDown"
              @touchmove.passive="handlePointerMove"
              @touchend.passive="handlePointerUp"
            ></canvas>

            <!-- 案头悬浮指南读数刻度 -->
            <div class="compass-readout">
              <span class="readout-dir">坐向：{{ closestDirection.name }}山</span>
              <span class="readout-deg">{{ currentAzimuthDeg }}°</span>
              <span class="readout-elem">五行：{{ closestDirection.element }}</span>
            </div>
          </div>

          <!-- 案台操作小工具栏 -->
          <div class="desk-toolbar">
            <button class="tool-action-btn" @click="flickCompass()">
              <span class="btn-icon">↺</span> 拨动旋转
            </button>
            <button
              class="tool-action-btn"
              :class="{ active: showMagnet }"
              @click="showMagnet = !showMagnet; sfx.magnetSnap(0.06)"
            >
              <span class="btn-icon">🧲</span> {{ showMagnet ? '收回磁石' : '请出磁石扰动' }}
            </button>
            <button class="tool-action-btn" @click="exportRubbing()">
              <span class="btn-icon">📜</span> 导出金石拓本
            </button>
          </div>
        </div>

        <!-- 右侧：推演详情、力学考据与互动磨针台 -->
        <div class="control-panel">
          <!-- 模式原典与原理卡片 -->
          <div class="info-card">
            <div class="card-header">
              <span class="card-tag">典籍考据</span>
              <h3 class="card-title">{{ MODE_DESCS[currentMode].title }}</h3>
            </div>
            <p class="card-doc">{{ MODE_DESCS[currentMode].doc }}</p>
            <div class="card-tip">
              <span class="tip-icon">💡</span>
              <span class="tip-text">{{ MODE_DESCS[currentMode].tip }}</span>
            </div>
          </div>

          <!-- 缕悬法专享：沈括地磁偏角推演 -->
          <div v-if="currentMode === 'silk'" class="info-card declination-card">
            <div class="card-header">
              <span class="card-tag">沈括世界首创</span>
              <h3 class="card-title">地磁偏角演算（常微偏东）</h3>
            </div>
            <p class="card-desc">
              北宋沈括在杭州与开封实测，发现悬丝磁针并不指向几何真北，而是向东偏斜五度有余，比欧洲哥伦布发现磁偏角早了 400 年！
            </p>
            <div class="slider-row">
              <label for="decl-range" class="slider-label">
                偏角调整：
                <span class="decl-val">{{ magneticDeclination > 0 ? '东偏' : '西偏' }} {{ Math.abs(magneticDeclination) }}°</span>
              </label>
              <input
                id="decl-range"
                v-model.number="magneticDeclination"
                type="range"
                min="-15"
                max="15"
                step="0.1"
                class="decl-slider"
                @input="sfx.tick()"
              />
            </div>
          </div>

          <!-- 钢针磁化互动工坊 (Needle Magnetization) -->
          <div class="info-card magnetize-card">
            <div class="card-header">
              <span class="card-tag">古代磁化工艺</span>
              <h3 class="card-title">以磁石磨针锋</h3>
            </div>
            <p class="card-desc">
              《梦溪笔谈》：“方家以磁石磨针锋，则能指南。”取生铁/精钢缝衣针在天然磁石上沿单一方向反复顺抚，内部微观磁畴逐步取向一致。
            </p>

            <div class="magnetize-stage">
              <div class="progress-bar-wrap">
                <div class="progress-bar-inner" :style="{ width: `${magnetizeProgress}%` }"></div>
              </div>
              <div class="progress-stats">
                <span>磁畴整流度：{{ magnetizeProgress }}%</span>
                <span>{{ magnetizeProgress >= 100 ? '已获饱满磁性' : '磁畴杂乱待磨' }}</span>
              </div>

              <div class="magnetize-actions">
                <button
                  class="stroke-btn"
                  :disabled="isMagnetizing || magnetizeProgress >= 100"
                  @click="doStrokeNeedle()"
                >
                  {{ isMagnetizing ? '磨抚中...' : magnetizeProgress >= 100 ? '磁化已毕' : '持针顺抚磁石' }}
                </button>
                <button
                  v-if="magnetizeProgress > 0"
                  class="reset-btn"
                  @click="resetMagnetize()"
                >
                  消磁重置
                </button>
              </div>
            </div>
          </div>

          <!-- 二十四山理气要览 -->
          <div class="info-card stems-card">
            <div class="card-header">
              <span class="card-tag">罗经分金</span>
              <h3 class="card-title">天圆地方二十四向</h3>
            </div>
            <div class="stems-grid">
              <div
                v-for="d in DIRECTIONS_24"
                :key="d.name"
                class="stem-chip"
                :class="{ active: d.name === closestDirection.name }"
              >
                <span class="chip-name">{{ d.name }}</span>
                <span class="chip-deg">{{ d.angle }}°</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sinan-page {
  min-height: 100vh;
  padding: 2.5rem 1.5rem 5rem;
  background-color: var(--color-bg, #fbf7ee);
  color: var(--color-text, #2c2520);
  font-family: var(--font-body, "STSong", "SimSun", serif);
}

.sinan-container {
  max-width: 1200px;
  margin: 0 auto;
}

/* 顶部标题 */
.sinan-header {
  text-align: center;
  margin-bottom: 2.5rem;
}

.header-fish {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  color: var(--color-vermilion, #b83b2e);
  margin-bottom: 0.75rem;
  opacity: 0.85;
}

.header-fish .line {
  width: 48px;
  height: 1px;
  background-color: currentColor;
}

.header-title {
  font-family: var(--font-display, "STKaiti", "KaiTi", serif);
  font-size: 2.4rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  margin-bottom: 0.6rem;
  color: var(--color-text, #1c1612);
}

.header-desc {
  max-width: 760px;
  margin: 0 auto 1.8rem;
  font-size: 1.05rem;
  line-height: 1.7;
  color: var(--color-text-muted, #685a4e);
}

/* 模式标签 */
.mode-tabs {
  display: inline-flex;
  gap: 0.6rem;
  background-color: rgba(60, 45, 30, 0.05);
  padding: 0.35rem;
  border-radius: 6px;
  border: 1px solid rgba(140, 115, 85, 0.25);
}

.tab-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1.1rem;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: 4px;
  font-family: inherit;
  font-size: 0.95rem;
  color: var(--color-text-muted, #554639);
  transition: all 0.2s ease;
}

.tab-btn:hover {
  background-color: rgba(184, 59, 46, 0.08);
  color: var(--color-vermilion, #b83b2e);
}

.tab-btn.active {
  background-color: var(--color-vermilion, #b83b2e);
  color: #fff;
  box-shadow: 0 2px 8px rgba(184, 59, 46, 0.28);
}

.tab-badge {
  font-size: 0.75rem;
  padding: 0.1rem 0.35rem;
  border-radius: 3px;
  background-color: rgba(0, 0, 0, 0.12);
}

.tab-btn.active .tab-badge {
  background-color: rgba(255, 255, 255, 0.25);
}

/* 案台左右两列布局 */
.sinan-workbench {
  display: grid;
  grid-template-columns: 580px 1fr;
  gap: 2.2rem;
  align-items: start;
}

@media (max-width: 1040px) {
  .sinan-workbench {
    grid-template-columns: 1fr;
  }
}

/* 左侧 Canvas 面板 */
.canvas-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.2rem;
}

.canvas-wrapper {
  position: relative;
  width: 560px;
  height: 560px;
  max-width: 100%;
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 12px 36px rgba(30, 20, 10, 0.22);
}

.sinan-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: grab;
}

.sinan-canvas:active {
  cursor: grabbing;
}

/* 案头读数悬浮标尺 */
.compass-readout {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(24, 20, 16, 0.88);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(190, 155, 110, 0.4);
  padding: 0.5rem 0.9rem;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  color: #eeddc5;
  font-size: 0.85rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
}

.readout-dir {
  font-family: var(--font-display, "STKaiti", serif);
  font-weight: 700;
  color: #ff5544;
}

.readout-deg {
  font-size: 1.15rem;
  font-family: monospace;
  color: #e5bf7d;
}

.readout-elem {
  color: #aaa;
  font-size: 0.78rem;
}

/* 案台操作按钮行 */
.desk-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
  justify-content: center;
}

.tool-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1.2rem;
  border-radius: 4px;
  border: 1px solid rgba(140, 115, 85, 0.35);
  background-color: rgba(255, 255, 255, 0.75);
  color: var(--color-text, #2c2520);
  font-family: inherit;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tool-action-btn:hover {
  background-color: rgba(184, 59, 46, 0.08);
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

.tool-action-btn.active {
  background-color: #2c241e;
  color: #eedbb8;
  border-color: #a88d68;
}

/* 右侧面板与卡片 */
.control-panel {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
}

.info-card {
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(140, 115, 85, 0.25);
  border-radius: 6px;
  padding: 1.4rem;
  box-shadow: 0 4px 16px rgba(40, 30, 20, 0.05);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.75rem;
}

.card-tag {
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
  background-color: rgba(184, 59, 46, 0.1);
  color: var(--color-vermilion, #b83b2e);
  border-radius: 3px;
  font-weight: 600;
}

.card-title {
  font-family: var(--font-display, "STKaiti", serif);
  font-size: 1.3rem;
  margin: 0;
  color: var(--color-text, #1c1612);
}

.card-doc {
  font-size: 0.96rem;
  line-height: 1.7;
  color: var(--color-text, #3a3028);
  margin-bottom: 0.8rem;
  border-left: 2px solid var(--color-vermilion, #b83b2e);
  padding-left: 0.75rem;
}

.card-tip {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: rgba(180, 140, 90, 0.1);
  padding: 0.5rem 0.8rem;
  border-radius: 4px;
  font-size: 0.88rem;
  color: #6a533c;
}

/* 偏角滑块 */
.declination-card .slider-row {
  margin-top: 1rem;
}

.slider-label {
  display: flex;
  justify-content: space-between;
  font-size: 0.95rem;
  margin-bottom: 0.4rem;
}

.decl-val {
  font-weight: 700;
  color: var(--color-vermilion, #b83b2e);
}

.decl-slider {
  width: 100%;
  accent-color: var(--color-vermilion, #b83b2e);
}

/* 磨针工坊 */
.magnetize-stage {
  margin-top: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.progress-bar-wrap {
  height: 8px;
  background-color: rgba(0, 0, 0, 0.08);
  border-radius: 4px;
  overflow: hidden;
}

.progress-bar-inner {
  height: 100%;
  background: linear-gradient(90deg, #996633, #b83b2e);
  transition: width 0.2s ease;
}

.progress-stats {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: var(--color-text-muted, #7a6b5e);
}

.magnetize-actions {
  display: flex;
  gap: 0.8rem;
}

.stroke-btn {
  flex: 1;
  padding: 0.6rem;
  background-color: var(--color-vermilion, #b83b2e);
  color: #fff;
  border: none;
  border-radius: 4px;
  font-family: inherit;
  font-size: 0.95rem;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.stroke-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.reset-btn {
  padding: 0.6rem 1rem;
  background: transparent;
  border: 1px solid rgba(140, 115, 85, 0.35);
  border-radius: 4px;
  font-family: inherit;
  cursor: pointer;
  color: var(--color-text-muted, #6a5b4f);
}

/* 二十四向列表徽章 */
.stems-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.4rem;
  margin-top: 0.8rem;
}

@media (max-width: 600px) {
  .stems-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

.stem-chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.4rem 0.2rem;
  border-radius: 3px;
  background-color: rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(140, 115, 85, 0.15);
  transition: all 0.2s ease;
}

.stem-chip.active {
  background-color: var(--color-vermilion, #b83b2e);
  color: #fff;
  border-color: var(--color-vermilion, #b83b2e);
  transform: scale(1.05);
}

.chip-name {
  font-family: var(--font-display, "STKaiti", serif);
  font-size: 1rem;
  font-weight: 700;
}

.chip-deg {
  font-size: 0.72rem;
  opacity: 0.8;
}
</style>
