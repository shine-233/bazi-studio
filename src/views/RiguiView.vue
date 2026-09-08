<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

// 日晷类型：赤道式 vs 地平式
type DialType = 'equatorial' | 'horizontal'
const dialType = ref<DialType>('equatorial')

// 盘面朝向：阳面（上盘面，春夏） vs 阴面（下盘面，秋冬）
const diskFace = ref<'upper' | 'lower'>('upper')

// 二十四节气数据与近似赤纬
const SOLAR_TERMS = [
  { name: '春分', day: 81, dec: 0.0, season: '春' },
  { name: '清明', day: 96, dec: 5.9, season: '春' },
  { name: '谷雨', day: 111, dec: 11.5, season: '春' },
  { name: '立夏', day: 126, dec: 16.3, season: '夏' },
  { name: '小满', day: 141, dec: 20.1, season: '夏' },
  { name: '芒种', day: 156, dec: 22.6, season: '夏' },
  { name: '夏至', day: 172, dec: 23.44, season: '夏' },
  { name: '小暑', day: 188, dec: 22.6, season: '夏' },
  { name: '大暑', day: 204, dec: 20.1, season: '夏' },
  { name: '立秋', day: 220, dec: 16.3, season: '秋' },
  { name: '处暑', day: 235, dec: 11.5, season: '秋' },
  { name: '白露', day: 251, dec: 5.9, season: '秋' },
  { name: '秋分', day: 266, dec: 0.0, season: '秋' },
  { name: '寒露', day: 281, dec: -5.9, season: '秋' },
  { name: '霜降', day: 296, dec: -11.5, season: '秋' },
  { name: '立冬', day: 311, dec: -16.3, season: '冬' },
  { name: '小雪', day: 326, dec: -20.1, season: '冬' },
  { name: '大雪', day: 341, dec: -22.6, season: '冬' },
  { name: '冬至', day: 356, dec: -23.44, season: '冬' },
  { name: '小寒', day: 6, dec: -22.6, season: '冬' },
  { name: '大寒', day: 21, dec: -20.1, season: '冬' },
  { name: '立春', day: 36, dec: -16.3, season: '春' },
  { name: '雨水', day: 51, dec: -11.5, season: '春' },
  { name: '惊蛰', day: 66, dec: -5.9, season: '春' },
]

// 当前选中的节气索引（默认夏至，光线最好）
const currentTermIndex = ref(6) // 夏至
const currentTerm = computed(() => SOLAR_TERMS[currentTermIndex.value]!)

// 太阳时间（小时：5.0 到 19.0，默认正午 12.0）
const solarHour = ref(12.0)

// 当地地理纬度（默认北宋汴京/大宋临安/北京约 39.9°）
const latitude = ref(39.9)

// 自动巡天赶日计时器
const isAutoSweeping = ref(false)
let sweepTimer: number | null = null

// Canvas 容器
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null

// 十二时辰初正
const DOUBLE_HOURS = [
  { name: '卯初', h: 6.0, tip: '日出东方，晨光熹微' },
  { name: '卯正', h: 7.0, tip: '破晓启明，万象昭苏' },
  { name: '辰初', h: 8.0, tip: '朝食之时，旭日东升' },
  { name: '辰正', h: 9.0, tip: '禺中初临，晨雾尽散' },
  { name: '巳初', h: 10.0, tip: '日已方中，正阳普照' },
  { name: '巳正', h: 11.0, tip: '邻近正午，阳气渐鼎' },
  { name: '午初', h: 11.5, tip: '日中将至，天道赫赫' },
  { name: '午正', h: 12.0, tip: '日丽中天，晷影正南' },
  { name: '未初', h: 13.0, tip: '日昳向西，气机调顺' },
  { name: '未正', h: 14.0, tip: '盛阳微敛，阴气始生' },
  { name: '申初', h: 15.0, tip: '晡时安神，斜阳穿柳' },
  { name: '申正', h: 16.0, tip: '西照向晚，晚霞初成' },
  { name: '酉初', h: 17.0, tip: '日落西山，霞光万道' },
  { name: '酉正', h: 18.0, tip: '薄暮冥冥，归鸟入林' },
]

// 均时差计算（Equation of Time，单位：分钟）
const equationOfTimeMin = computed(() => {
  const d = currentTerm.value.day
  const b = (2 * Math.PI * (d - 81)) / 365
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
  return Math.round(eot * 10) / 10
})

// 当前时辰刻度读数
const currentShichenStr = computed(() => {
  const h = solarHour.value
  const wholeH = Math.floor(h)
  const min = Math.round((h - wholeH) * 60)
  // 百刻制：1 刻 = 14.4 分钟
  const ke = Math.floor(min / 14.4) + 1

  // 找最靠近的时辰
  let best = DOUBLE_HOURS[0]!
  let minDiff = 999
  for (const item of DOUBLE_HOURS) {
    const diff = Math.abs(item.h - h)
    if (diff < minDiff) {
      minDiff = diff
      best = item
    }
  }
  return {
    shichen: best.name,
    ke: `${ke}刻`,
    clock: `${String(wholeH).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    tip: best.tip,
  }
})

// 是否处于二分正日（分无影）
const isEquinoxGraze = computed(() => {
  return Math.abs(currentTerm.value.dec) < 0.2
})

// 根据赤纬自动调整推荐盘面
function autoSyncDiskFace(): void {
  if (currentTerm.value.dec >= 0) {
    diskFace.value = 'upper'
  } else {
    diskFace.value = 'lower'
  }
}

// 切换节气
function setTerm(idx: number): void {
  currentTermIndex.value = idx
  autoSyncDiskFace()
  sfx.flip(0.04)
}

// 切换上盘面/下盘面
function toggleDiskFace(): void {
  diskFace.value = diskFace.value === 'upper' ? 'lower' : 'upper'
  sfx.toggle()
}

// 切换日晷形式
function toggleDialType(type: DialType): void {
  dialType.value = type
  sfx.woodClack(0.08)
}

// 巡天赶日动画
function toggleAutoSweep(): void {
  isAutoSweeping.value = !isAutoSweeping.value
  if (isAutoSweeping.value) {
    sfx.chime(520, 1.0, 0.05)
    sweepTimer = window.setInterval(() => {
      solarHour.value += 0.08
      if (solarHour.value > 18.5) {
        solarHour.value = 5.5
      }
      if (Math.abs(solarHour.value - 12.0) < 0.05) {
        sfx.chime(880, 1.5, 0.06)
      }
    }, 45)
  } else {
    if (sweepTimer) clearInterval(sweepTimer)
    sfx.blip()
  }
}

// 拨弄太阳
let isDraggingSun = false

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
  // 检查是否点中太阳或天穹滑动条
  const cx = 280
  const cy = 280
  const dist = Math.hypot(x - cx, y - cy)
  if (dist > 120 && dist < 260) {
    isDraggingSun = true
    updateSunFromAngle(x, y)
    sfx.blip()
  }
}

function handlePointerMove(e: MouseEvent | TouchEvent): void {
  if (!isDraggingSun) return
  const { x, y } = getCanvasCoords(e)
  updateSunFromAngle(x, y)
}

function handlePointerUp(): void {
  isDraggingSun = false
}

function updateSunFromAngle(x: number, y: number): void {
  const cx = 280
  const cy = 280
  const rad = Math.atan2(y - cy, x - cx)
  // rad 从 -PI 到 PI，映射到 5:00 - 19:00
  // 日出卯初 (约 -PI/2 - 0.9) 到 日落酉正 (约 -PI/2 + 0.9)
  let deg = (rad * 180) / Math.PI
  // 转换成时角
  let h = 12 + deg / 15
  if (h < 5.0) h = 5.0
  if (h > 19.0) h = 19.0
  solarHour.value = Math.round(h * 100) / 100
}

// 主渲染逻辑
function renderSundial(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  const cx = w / 2
  const cy = h / 2

  const loop = () => {
    ctx.clearRect(0, 0, w, h)

    // 1. 汉白玉晷盘底座（须弥座）
    drawSumeruBase(ctx, cx, cy)

    // 2. 绘制晷盘圆盘（汉白玉双面刻字）
    drawDialPlate(ctx, cx, cy)

    // 3. 绘制太阳天穹与当前太阳实体
    drawSolarSkyArc(ctx, cx, cy)

    // 4. 计算并绘制晷针日影（Ray Traced Shadow）
    drawGnomonShadow(ctx, cx, cy)

    // 5. 绘制青铜晷针（立于圆心中心）
    drawBronzeGnomon(ctx, cx, cy)

    animId = requestAnimationFrame(loop)
  }

  animId = requestAnimationFrame(loop)
}

// 绘制汉白玉须弥座晷座
function drawSumeruBase(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  // 底座沉稳阴影
  ctx.shadowColor = 'rgba(20, 15, 10, 0.35)'
  ctx.shadowBlur = 20
  ctx.shadowOffsetY = 12

  // 束腰须弥座上层
  const baseGrad = ctx.createLinearGradient(cx - 150, cy + 140, cx + 150, cy + 240)
  baseGrad.addColorStop(0, '#e5ded1')
  baseGrad.addColorStop(0.5, '#f4efe4')
  baseGrad.addColorStop(1, '#cdc3b4')

  ctx.fillStyle = baseGrad
  ctx.beginPath()
  // 仿古汉白玉雕花折角台座
  ctx.moveTo(cx - 140, cy + 190)
  ctx.lineTo(cx - 120, cy + 175)
  ctx.lineTo(cx + 120, cy + 175)
  ctx.lineTo(cx + 140, cy + 190)
  ctx.lineTo(cx + 160, cy + 245)
  ctx.lineTo(cx - 160, cy + 245)
  ctx.closePath()
  ctx.fill()

  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  // 莲瓣柱头与铜箍支撑架（倾斜 50.1° 迎合赤道）
  ctx.fillStyle = '#6e5842'
  ctx.fillRect(cx - 14, cy + 80, 28, 95)

  ctx.strokeStyle = '#c9a25b'
  ctx.lineWidth = 2
  ctx.strokeRect(cx - 14, cy + 80, 28, 95)

  ctx.restore()
}

// 绘制汉白玉晷盘
function drawDialPlate(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  const diskR = 175

  // 晷盘阴影
  ctx.shadowColor = 'rgba(20, 15, 10, 0.45)'
  ctx.shadowBlur = 18
  ctx.shadowOffsetY = 8

  // 晷盘质感（汉白玉微斑与金丝纹）
  const plateGrad = ctx.createRadialGradient(cx - 40, cy - 40, 10, cx, cy, diskR)
  if (diskFace.value === 'upper') {
    // 阳面：明朗温润如脂
    plateGrad.addColorStop(0, '#fefcf8')
    plateGrad.addColorStop(0.6, '#f3ede1')
    plateGrad.addColorStop(1, '#ddd3c2')
  } else {
    // 阴面：微背光幽润青白
    plateGrad.addColorStop(0, '#ede7dc')
    plateGrad.addColorStop(0.6, '#dad2c2')
    plateGrad.addColorStop(1, '#b5ac9d')
  }

  ctx.fillStyle = plateGrad
  ctx.beginPath()
  ctx.arc(cx, cy, diskR, 0, Math.PI * 2)
  ctx.fill()

  ctx.shadowBlur = 0
  ctx.shadowOffsetY = 0

  // 汉白玉外圈青铜箍带
  ctx.strokeStyle = '#7c684e'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.strokeStyle = 'rgba(200, 160, 90, 0.5)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(cx, cy, diskR - 6, 0, Math.PI * 2)
  ctx.stroke()

  // 绘制十二时辰径向分金刻度线与初正
  // 赤道式：每小时匀速 15°
  // 地平式：角位移按照 tan(theta) = sin(lat) * tan(H)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const hours = [
    { name: '子', h: 0 },
    { name: '丑', h: 2 },
    { name: '寅', h: 4 },
    { name: '卯', h: 6 },
    { name: '辰', h: 8 },
    { name: '巳', h: 10 },
    { name: '午', h: 12 },
    { name: '未', h: 14 },
    { name: '申', h: 16 },
    { name: '酉', h: 18 },
    { name: '戌', h: 20 },
    { name: '亥', h: 22 },
  ]

  for (let i = 0; i < 24; i++) {
    const h = i
    const hourAngleDeg = (h - 12) * 15 // 正午在下方 (180°) 或上方
    // 传统晷盘：子在正上方，午在正下方
    let rad = ((hourAngleDeg + 90) * Math.PI) / 180

    if (dialType.value === 'horizontal') {
      const latRad = (latitude.value * Math.PI) / 180
      const hRad = ((h - 12) * 15 * Math.PI) / 180
      const theta = Math.atan(Math.sin(latRad) * Math.tan(hRad))
      rad = (h >= 6 && h <= 18) ? theta + Math.PI / 2 : theta - Math.PI / 2
    }

    // 阴面文字镜像反转
    if (diskFace.value === 'lower') {
      rad = Math.PI - rad
    }

    // 刻度线
    const r1 = diskR - 8
    const r2 = i % 2 === 0 ? diskR - 26 : diskR - 16
    const x1 = cx + r1 * Math.cos(rad)
    const y1 = cy + r1 * Math.sin(rad)
    const x2 = cx + r2 * Math.cos(rad)
    const y2 = cy + r2 * Math.sin(rad)

    ctx.beginPath()
    ctx.strokeStyle = i % 2 === 0 ? '#4a3b2b' : '#8c7653'
    ctx.lineWidth = i % 2 === 0 ? 1.8 : 0.9
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()

    // 文字标注（偶数时辰写大字）
    if (i % 2 === 0) {
      const sh = hours.find((x) => x.h === i)
      if (sh) {
        const tr = diskR - 38
        const tx = cx + tr * Math.cos(rad)
        const ty = cy + tr * Math.sin(rad)

        ctx.save()
        ctx.translate(tx, ty)
        ctx.font = 'bold 13px "STKaiti", "KaiTi", serif'
        // 当前时辰高亮
        if (Math.abs(solarHour.value - i) <= 1.0) {
          ctx.fillStyle = '#bd3124'
        } else {
          ctx.fillStyle = '#2c221a'
        }
        ctx.fillText(sh.name, 0, 0)
        ctx.restore()
      }
    }
  }

  // 盘心铭刻
  ctx.fillStyle = 'rgba(100, 80, 60, 0.5)'
  ctx.font = '11px "STSong", serif'
  ctx.fillText(diskFace.value === 'upper' ? '大宋赤道日晷 · 阳面' : '大宋赤道日晷 · 阴面', cx, cy + 48)
  ctx.fillText(`北纬 ${latitude.value}° ｜ 节气：${currentTerm.value.name}`, cx, cy + 64)

  ctx.restore()
}

// 绘制天穹轨道与可拖拽的太阳
function drawSolarSkyArc(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  const arcR = 225

  // 晨昏天穹虚线轨道
  ctx.strokeStyle = 'rgba(235, 175, 75, 0.25)'
  ctx.setLineDash([4, 6])
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy, arcR, -Math.PI * 0.9, Math.PI * 0.1)
  ctx.stroke()
  ctx.setLineDash([])

  // 根据当前太阳时计算太阳位置
  // 6:00 (卯初) 在东方 (-Math.PI * 0.85)，12:00 (午正) 在中天 (-Math.PI * 0.4)，18:00 (酉正) 在西方 (Math.PI * 0.05)
  const h = solarHour.value
  const progress = (h - 5.0) / 14.0 // 0 to 1
  const sunAngle = -Math.PI * 0.9 + progress * (Math.PI * 1.0)

  const sunX = cx + arcR * Math.cos(sunAngle)
  const sunY = cy + arcR * Math.sin(sunAngle)

  // 太阳金光漫射光晕
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 32)
  sunGlow.addColorStop(0, 'rgba(255, 240, 180, 0.95)')
  sunGlow.addColorStop(0.3, 'rgba(245, 175, 50, 0.55)')
  sunGlow.addColorStop(0.7, 'rgba(235, 110, 30, 0.18)')
  sunGlow.addColorStop(1, 'rgba(235, 100, 20, 0)')

  ctx.fillStyle = sunGlow
  ctx.beginPath()
  ctx.arc(sunX, sunY, 32, 0, Math.PI * 2)
  ctx.fill()

  // 太阳金核
  ctx.fillStyle = '#fff4d0'
  ctx.beginPath()
  ctx.arc(sunX, sunY, 7.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#e5952b'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.restore()
}

// 绘制晷针日影 (Ray Traced Shadow)
function drawGnomonShadow(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  // 如果是二分正日且无影
  if (isEquinoxGraze.value) {
    ctx.save()
    ctx.fillStyle = '#b83b2e'
    ctx.font = '12px "STKaiti", serif'
    ctx.textAlign = 'center'
    ctx.fillText('【二分日正·日光行于盘缘·两面皆无晷影】', cx, cy - 70)
    ctx.restore()
    return
  }

  // 检查阳光是否照在当前观察的盘面上
  const dec = currentTerm.value.dec
  const isSunOnCurrentFace =
    (diskFace.value === 'upper' && dec > 0) ||
    (diskFace.value === 'lower' && dec < 0)

  if (!isSunOnCurrentFace) {
    ctx.save()
    ctx.fillStyle = '#8c7d6f'
    ctx.font = '12px "STSong", serif'
    ctx.textAlign = 'center'
    ctx.fillText('【日光照于背盘·请点击下方“翻转晷盘”查勘】', cx, cy - 70)
    ctx.restore()
    return
  }

  ctx.save()

  // 影子角度：赤道日晷上，日影方向正对太阳时角 H
  // 正午 12:00 影子指向正下方 (180° = Math.PI / 2 in canvas)
  const h = solarHour.value
  const hourAngleDeg = (h - 12) * 15
  let shadowRad = ((hourAngleDeg + 90) * Math.PI) / 180

  if (dialType.value === 'horizontal') {
    const latRad = (latitude.value * Math.PI) / 180
    const hRad = ((h - 12) * 15 * Math.PI) / 180
    const theta = Math.atan(Math.sin(latRad) * Math.tan(hRad))
    shadowRad = (h >= 6 && h <= 18) ? theta + Math.PI / 2 : theta - Math.PI / 2
  }

  if (diskFace.value === 'lower') {
    shadowRad = Math.PI - shadowRad
  }

  // 影子长度（取决于太阳赤纬高度，赤纬越高影子越短）
  const absDec = Math.max(1.0, Math.abs(dec))
  const shadowLen = Math.min(155, 38 / Math.tan((absDec * Math.PI) / 180))

  const sx = cx + shadowLen * Math.cos(shadowRad)
  const sy = cy + shadowLen * Math.sin(shadowRad)

  // 影子带有真实的羽化半影
  ctx.shadowColor = 'rgba(30, 20, 10, 0.45)'
  ctx.shadowBlur = 6

  const shadowGrad = ctx.createLinearGradient(cx, cy, sx, sy)
  shadowGrad.addColorStop(0, 'rgba(25, 18, 12, 0.75)')
  shadowGrad.addColorStop(0.7, 'rgba(35, 24, 16, 0.55)')
  shadowGrad.addColorStop(1, 'rgba(50, 35, 22, 0.15)')

  ctx.strokeStyle = shadowGrad
  ctx.lineWidth = 4.5
  ctx.lineCap = 'round'

  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(sx, sy)
  ctx.stroke()

  ctx.restore()
}

// 绘制青铜晷针
function drawBronzeGnomon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  // 针眼中心基座（青铜鎏金宝珠）
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 3

  const baseGrad = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 12)
  baseGrad.addColorStop(0, '#f2d28a')
  baseGrad.addColorStop(0.6, '#a87932')
  baseGrad.addColorStop(1, '#573d16')

  ctx.fillStyle = baseGrad
  ctx.beginPath()
  ctx.arc(cx, cy, 10, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#2b1b08'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // 晷针穿心投影（青铜细针立体感）
  ctx.fillStyle = '#ffd88a'
  ctx.beginPath()
  ctx.arc(cx, cy, 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

// 导出宣纸金石日晷图牒
function exportRubbing(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  sfx.sealStamp(0.08)

  const out = document.createElement('canvas')
  out.width = 720
  out.height = 880
  const ctx = out.getContext('2d')
  if (!ctx) return

  // 宣纸底色
  ctx.fillStyle = '#f6f0e4'
  ctx.fillRect(0, 0, out.width, out.height)

  // 帘纹
  ctx.strokeStyle = 'rgba(160, 130, 95, 0.08)'
  for (let y = 0; y < out.height; y += 7) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(out.width, y)
    ctx.stroke()
  }

  // 绘制中心日晷图形
  ctx.drawImage(canvas, 80, 80, 560, 560)

  // 边框金石篆刻
  ctx.strokeStyle = '#2c221c'
  ctx.lineWidth = 3
  ctx.strokeRect(40, 40, 640, 800)
  ctx.strokeStyle = '#8c7653'
  ctx.lineWidth = 1
  ctx.strokeRect(46, 46, 628, 788)

  ctx.fillStyle = '#1c1511'
  ctx.font = 'bold 24px "STKaiti", serif'
  ctx.textAlign = 'center'
  ctx.fillText('大宋赤道日晷 · 案头晷影测时金石图牒', 360, 690)

  ctx.font = '14px "STSong", serif'
  ctx.fillStyle = '#5c4838'
  ctx.fillText(`“天行有常，以赤道立针。” ｜ 节气：【${currentTerm.value.name}】 ｜ 盘面：${diskFace.value === 'upper' ? '阳面（上盘）' : '阴面（下盘）'}`, 360, 725)
  ctx.fillText(`测定时刻：${currentShichenStr.value.shichen} ${currentShichenStr.value.ke}（${currentShichenStr.value.clock}） ｜ 均时差修正：${equationOfTimeMin.value}分`, 360, 750)

  // 朱砂钤印
  ctx.fillStyle = '#ba2b20'
  ctx.fillRect(560, 700, 52, 52)
  ctx.fillStyle = '#fff'
  ctx.font = '13px "STKaiti", serif'
  ctx.fillText('天机', 586, 722)
  ctx.fillText('司天', 586, 742)

  const url = out.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `天机阁_大宋赤道日晷谱_${Date.now()}.png`
  a.click()
}

onMounted(() => {
  autoSyncDiskFace()
  renderSundial()
})

onBeforeUnmount(() => {
  if (animId) cancelAnimationFrame(animId)
  if (sweepTimer) clearInterval(sweepTimer)
})
</script>

<template>
  <div class="rigui-page">
    <div class="rigui-container">
      <!-- 页面顶部雅集标题 -->
      <header class="rigui-header">
        <div class="header-fish" aria-hidden="true">
          <span class="line"></span>
          <span class="knot">❖</span>
          <span class="line"></span>
        </div>
        <h1 class="header-title">大宋赤道日晷 · 案头测影工坊</h1>
        <p class="header-desc">
          “以天极立针，以赤道置盘。” 春分至秋分日影投于阳面上盘，秋分至冬至日影投于阴面下盘。百刻初正，天道循行。
        </p>

        <!-- 形式切换与翻转盘面 -->
        <div class="mode-bar">
          <div class="type-toggle" role="tablist">
            <button
              class="type-btn"
              :class="{ active: dialType === 'equatorial' }"
              @click="toggleDialType('equatorial')"
            >
              赤道式日晷（匀等分刻）
            </button>
            <button
              class="type-btn"
              :class="{ active: dialType === 'horizontal' }"
              @click="toggleDialType('horizontal')"
            >
              地平式日晷（投影变角）
            </button>
          </div>

          <button
            class="flip-face-btn"
            :class="{ active: diskFace === 'lower' }"
            @click="toggleDiskFace"
          >
            <span class="btn-icon">🔄</span>
            翻转盘面：当前勘【{{ diskFace === 'upper' ? '阳面 · 上盘' : '阴面 · 下盘' }}】
          </button>
        </div>
      </header>

      <!-- 主工坊工作台 -->
      <div class="rigui-workbench">
        <!-- 左侧：3D 光线示踪 Canvas -->
        <div class="canvas-panel">
          <div class="canvas-wrapper">
            <canvas
              ref="canvasRef"
              width="560"
              height="560"
              class="rigui-canvas"
              @mousedown="handlePointerDown"
              @mousemove="handlePointerMove"
              @mouseup="handlePointerUp"
              @mouseleave="handlePointerUp"
              @touchstart.passive="handlePointerDown"
              @touchmove.passive="handlePointerMove"
              @touchend.passive="handlePointerUp"
            ></canvas>

            <!-- 案头悬浮时辰读数牌 -->
            <div class="sundial-readout">
              <span class="readout-shichen">{{ currentShichenStr.shichen }} · {{ currentShichenStr.ke }}</span>
              <span class="readout-clock">{{ currentShichenStr.clock }}</span>
              <span class="readout-eot">均时差：{{ equationOfTimeMin }}分</span>
            </div>

            <!-- 天穹太阳拖拽引导提示 -->
            <div class="sun-drag-hint">
              <span>☀ 拖拽天穹太阳或滑动下方条尺赶日</span>
            </div>
          </div>

          <!-- 工具栏 -->
          <div class="desk-toolbar">
            <button
              class="tool-btn"
              :class="{ active: isAutoSweeping }"
              @click="toggleAutoSweep"
            >
              <span class="btn-icon">{{ isAutoSweeping ? '⏸' : '▶' }}</span>
              {{ isAutoSweeping ? '停歇巡天' : '巡天赶日 (日出至日暮)' }}
            </button>
            <button class="tool-btn" @click="exportRubbing">
              <span class="btn-icon">📜</span> 导出金石晷影谱
            </button>
          </div>
        </div>

        <!-- 右侧：节气流转、刻度推演与天文原理解析 -->
        <div class="control-panel">
          <!-- 二十四节气滑动选择 -->
          <div class="info-card terms-card">
            <div class="card-header">
              <span class="card-tag">四时气运</span>
              <h3 class="card-title">二十四节气流转（太阳赤纬变换）</h3>
            </div>
            <p class="card-desc">
              当前节气：<b class="highlight-term">{{ currentTerm.name }}</b>（赤纬 {{ currentTerm.dec }}° ｜ 季节：{{ currentTerm.season }}季）
            </p>
            <div class="terms-grid">
              <button
                v-for="(t, idx) in SOLAR_TERMS"
                :key="t.name"
                class="term-btn"
                :class="{ active: idx === currentTermIndex }"
                @click="setTerm(idx)"
              >
                {{ t.name }}
              </button>
            </div>
          </div>

          <!-- 太阳时间无级滑尺 -->
          <div class="info-card time-slider-card">
            <div class="card-header">
              <span class="card-tag">视运动</span>
              <h3 class="card-title">真太阳时滑轨（初正百刻）</h3>
            </div>
            <div class="slider-row">
              <div class="slider-label-row">
                <span>日出卯初 (05:00)</span>
                <span class="curr-time">{{ currentShichenStr.clock }}</span>
                <span>日没酉正 (19:00)</span>
              </div>
              <input
                v-model.number="solarHour"
                type="range"
                min="5.0"
                max="19.0"
                step="0.05"
                class="hour-slider"
                @input="sfx.tick()"
              />
            </div>
            <p class="shichen-tip">
              “{{ currentShichenStr.tip }}”
            </p>
          </div>

          <!-- 赤道日晷两面照科学原理卡 -->
          <div class="info-card principle-card">
            <div class="card-header">
              <span class="card-tag">古代天文学绝妙构思</span>
              <h3 class="card-title">赤道晷面阴阳交替机理</h3>
            </div>
            <ul class="principle-list">
              <li>
                <b>春分至秋分（夏半年，赤纬 $\delta > 0$）</b>：阳光照在晷盘上表面，日影在<b>阳面</b>匀速顺时针移动。
              </li>
              <li>
                <b>秋分至翌年春分（冬半年，赤纬 $\delta < 0$）</b>：阳光从晷盘下边缘照上，日影在<b>阴面</b>移动。
              </li>
              <li>
                <b>春分、秋分正日（$\delta = 0$）</b>：太阳直射赤道，日光与晷盘完全平行，两面皆无日影，古籍称之“分无日影”。
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rigui-page {
  min-height: 100vh;
  padding: 2.5rem 1.5rem 5rem;
  background-color: var(--color-bg, #fbf7ee);
  color: var(--color-text, #2c2520);
  font-family: var(--font-body, "STSong", "SimSun", serif);
}

.rigui-container {
  max-width: 1200px;
  margin: 0 auto;
}

/* 顶部标题与标签 */
.rigui-header {
  text-align: center;
  margin-bottom: 2.2rem;
}

.header-fish {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  color: var(--color-vermilion, #b83b2e);
  margin-bottom: 0.75rem;
}

.header-fish .line {
  width: 48px;
  height: 1px;
  background-color: currentColor;
}

.header-title {
  font-family: var(--font-display, "STKaiti", "KaiTi", serif);
  font-size: 2.3rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  margin-bottom: 0.5rem;
  color: var(--color-text, #1c1612);
}

.header-desc {
  max-width: 760px;
  margin: 0 auto 1.5rem;
  font-size: 1.05rem;
  line-height: 1.7;
  color: var(--color-text-muted, #685a4e);
}

.mode-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.type-toggle {
  display: inline-flex;
  background: rgba(60, 45, 30, 0.06);
  padding: 0.3rem;
  border-radius: 6px;
  border: 1px solid rgba(140, 115, 85, 0.25);
}

.type-btn {
  padding: 0.45rem 1rem;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 0.92rem;
  cursor: pointer;
  border-radius: 4px;
  color: var(--color-text-muted, #554639);
  transition: all 0.2s ease;
}

.type-btn.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  box-shadow: 0 2px 8px rgba(184, 59, 46, 0.25);
}

.flip-face-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1.1rem;
  border-radius: 6px;
  border: 1px solid rgba(184, 59, 46, 0.35);
  background: rgba(255, 255, 255, 0.85);
  font-family: inherit;
  font-size: 0.92rem;
  cursor: pointer;
  color: var(--color-vermilion, #b83b2e);
  transition: all 0.2s ease;
}

.flip-face-btn:hover {
  background: rgba(184, 59, 46, 0.08);
}

.flip-face-btn.active {
  background: #2b221a;
  color: #eedcc5;
  border-color: #9c8360;
}

/* 左右分栏 */
.rigui-workbench {
  display: grid;
  grid-template-columns: 580px 1fr;
  gap: 2.2rem;
  align-items: start;
}

@media (max-width: 1040px) {
  .rigui-workbench {
    grid-template-columns: 1fr;
  }
}

/* 左侧面板 */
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

.rigui-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: crosshair;
}

.sundial-readout {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(24, 20, 16, 0.88);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(190, 155, 110, 0.4);
  padding: 0.55rem 0.95rem;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  color: #eeddc5;
  font-size: 0.85rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
}

.readout-shichen {
  font-family: var(--font-display, "STKaiti", serif);
  font-weight: 700;
  color: #ff5544;
  font-size: 1.05rem;
}

.readout-clock {
  font-family: monospace;
  font-size: 1.15rem;
  color: #e5bf7d;
}

.readout-eot {
  color: #aaa;
  font-size: 0.76rem;
}

.sun-drag-hint {
  position: absolute;
  bottom: 12px;
  left: 0;
  width: 100%;
  text-align: center;
  font-size: 0.78rem;
  color: rgba(255, 255, 255, 0.65);
  pointer-events: none;
}

/* 底部工具栏 */
.desk-toolbar {
  display: flex;
  gap: 0.8rem;
}

.tool-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1.2rem;
  border-radius: 4px;
  border: 1px solid rgba(140, 115, 85, 0.35);
  background-color: rgba(255, 255, 255, 0.8);
  color: var(--color-text, #2c2520);
  font-family: inherit;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tool-btn:hover {
  background-color: rgba(184, 59, 46, 0.08);
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

.tool-btn.active {
  background-color: #2c241e;
  color: #eedbb8;
  border-color: #a88d68;
}

/* 右侧面板 */
.control-panel {
  display: flex;
  flex-direction: column;
  gap: 1.3rem;
}

.info-card {
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(140, 115, 85, 0.25);
  border-radius: 6px;
  padding: 1.3rem;
  box-shadow: 0 4px 16px rgba(40, 30, 20, 0.05);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.6rem;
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
  font-size: 1.25rem;
  margin: 0;
  color: var(--color-text, #1c1612);
}

.card-desc {
  font-size: 0.95rem;
  margin-bottom: 0.8rem;
  color: var(--color-text, #44372c);
}

.highlight-term {
  color: var(--color-vermilion, #b83b2e);
  font-size: 1.05rem;
}

/* 二十四节气网格 */
.terms-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.35rem;
}

@media (max-width: 600px) {
  .terms-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

.term-btn {
  padding: 0.4rem 0.2rem;
  border: 1px solid rgba(140, 115, 85, 0.2);
  background: rgba(0, 0, 0, 0.02);
  border-radius: 3px;
  font-family: inherit;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.18s ease;
  color: var(--color-text, #3a3028);
}

.term-btn:hover {
  background: rgba(184, 59, 46, 0.08);
  color: var(--color-vermilion, #b83b2e);
}

.term-btn.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

/* 时间滑块 */
.slider-row {
  margin-top: 0.8rem;
}

.slider-label-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.82rem;
  color: var(--color-text-muted, #7c6b5e);
  margin-bottom: 0.4rem;
}

.curr-time {
  font-family: monospace;
  font-size: 1rem;
  font-weight: 700;
  color: var(--color-vermilion, #b83b2e);
}

.hour-slider {
  width: 100%;
  accent-color: var(--color-vermilion, #b83b2e);
}

.shichen-tip {
  font-size: 0.88rem;
  font-style: italic;
  color: #7a634e;
  margin-top: 0.6rem;
}

/* 原理列表 */
.principle-list {
  margin: 0;
  padding-left: 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--color-text, #382c22);
}
</style>
