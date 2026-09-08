<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// ==============================
// 1. 模式与状态
// ==============================
type ChariotMode = 'jili' | 'zhinan'
const currentMode = ref<ChariotMode>('jili')

// 动力源与速度 (0=静止, 1=信步徐行, 2=骏马驰骋, 3=御风飞扬)
const driveMode = ref<'manual' | 'cruise' | 'stepped'>('cruise')
const speedLevel = ref<number>(1) // 0~3
const isRunning = ref<boolean>(true)

// ==============================
// 2. 记里鼓车物理与轮系数学模型
// ==============================
// 宋代度量衡：1步 = 5尺 ≈ 1.55m；车轮周长16尺（约3.2步 ≈ 5m）；1里 = 300步 ≈ 465m；10里 = 3000步 ≈ 4.65km
const wheelCircumference = 5.0 // 米
const stepMeters = 1.55

// 累计物理行进量 (米)
const totalDistance = ref<number>(420.0) // 初始预设在接近1里的地方，便于快速看到击鼓
const currentSpeedMps = computed(() => {
  if (!isRunning.value) return 0
  if (driveMode.value === 'manual') return manualSpeed.value
  return [0, 2.5, 6.0, 11.0][speedLevel.value] ?? 2.5
})
const manualSpeed = ref<number>(0)

// 转换计量
const distanceLi = computed(() => Math.floor(totalDistance.value / 465))
const distanceSteps = computed(() => Math.floor((totalDistance.value % 465) / stepMeters))
const distanceBuFraction = computed(() => (totalDistance.value % 465) / 465) // 0~1 对应 1里
const distanceTenLiFraction = computed(() => (totalDistance.value % 4650) / 4650) // 0~1 对应 10里

// 击鼓与击镯计数与触发状态
const drumStrikes = ref<number>(0)
const bellStrikes = ref<number>(0)
const isDrumming = ref<boolean>(false)
const isBelling = ref<boolean>(false)
const lastLiMark = ref<number>(Math.floor(totalDistance.value / 465))
const lastTenLiMark = ref<number>(Math.floor(totalDistance.value / 4650))

// 齿轮实时旋转角度 (弧度)
const wheelAngle = ref<number>(0)
const gear1Angle = computed(() => wheelAngle.value) // 轴上附立齿 18齿
const gear2Angle = computed(() => wheelAngle.value / 3) // 下平轮 54齿 (1:3 减速)
const gear3Angle = computed(() => wheelAngle.value / 9) // 旋风立轮 (1:9)
const gearLiAngle = computed(() => (totalDistance.value / 465) * Math.PI * 2) // 一里卧轮 (整转一圈敲鼓)
const gearTenLiAngle = computed(() => (totalDistance.value / 4650) * Math.PI * 2) // 十里卧轮 (整转一圈击镯)

// ==============================
// 3. 指南车机械差速器数学模型
// ==============================
// 燕肃指南车：纯机械差速齿轮，木仙人朝向绝对锁定南方 (180°)
// 车身状态
interface ChariotPose {
  x: number // 沙盘坐标 (px)
  y: number
  heading: number // 车身绝对朝向 (rad, 0=东, pi/2=南, pi=西, -pi/2=北)
  leftWheelRot: number
  rightWheelRot: number
  steerAngle: number // 当前转角增量
}

const chariotPose = ref<ChariotPose>({
  x: 260,
  y: 190,
  heading: 0,
  leftWheelRot: 0,
  rightWheelRot: 0,
  steerAngle: 0,
})

const trackWidth = 70 // 轮距 (px)
const initialPointerHeading = Math.PI / 2 // 指向正南方 (90度 / pi/2)
// 差速齿轮累计补偿角 (仙人相对于车身的转角)
const pointerRelAngle = ref<number>(initialPointerHeading)
// 仙人的世界朝向：heading + pointerRelAngle，理想情况下恒等于 initialPointerHeading (正南)
const pointerWorldHeading = computed(() => chariotPose.value.heading + pointerRelAngle.value)

// 差动齿轮啮合状态：'neutral' (平直) | 'left-mesh' (左拐右轮带动) | 'right-mesh' (右拐左轮带动)
const differentialMesh = ref<'neutral' | 'left-mesh' | 'right-mesh'>('neutral')

// 预设路径演示
const activePresetPath = ref<'none' | 'circle' | 's-curve' | 'spin'>('none')

// ==============================
// 4. 画布 Canvas 渲染系统
// ==============================
const jiliCanvas = ref<HTMLCanvasElement | null>(null)
const gearCanvas = ref<HTMLCanvasElement | null>(null)
const zhinanCanvas = ref<HTMLCanvasElement | null>(null)

let animId: number | null = null
let lastTime = 0
let lastGearTickDist = 0
let lastWheelRollTime = 0

// 动画主循环
function tick(time: number): void {
  if (!lastTime) lastTime = time
  const dt = Math.min((time - lastTime) / 1000, 0.1)
  lastTime = time

  if (currentMode.value === 'jili') {
    updateJiliPhysics(dt)
    drawJiliScene()
    drawGearScene()
  } else {
    updateZhinanPhysics(dt)
    drawZhinanScene()
  }

  animId = requestAnimationFrame(tick)
}

// 记里鼓车物理步进
function updateJiliPhysics(dt: number): void {
  const speed = currentSpeedMps.value
  if (speed > 0.01) {
    const ds = speed * dt
    totalDistance.value += ds
    wheelAngle.value += ds / (wheelCircumference / (Math.PI * 2))

    // 齿轮喀嗒声 (每前进约 0.4 米齿齿啮合一次)
    if (totalDistance.value - lastGearTickDist > 0.42) {
      lastGearTickDist = totalDistance.value
      sfx.gearClick(0.9 + Math.random() * 0.2, 0.035)
    }

    // 车轮辘辘声
    if (Date.now() - lastWheelRollTime > 320) {
      lastWheelRollTime = Date.now()
      sfx.woodenWheelRoll(Math.min(0.06, speed * 0.008))
    }

    // 里程跨越检查：一里击鼓
    const currentLi = Math.floor(totalDistance.value / 465)
    if (currentLi > lastLiMark.value) {
      lastLiMark.value = currentLi
      triggerDrum()
    }

    // 十里跨越检查：十里击镯
    const currentTenLi = Math.floor(totalDistance.value / 4650)
    if (currentTenLi > lastTenLiMark.value) {
      lastTenLiMark.value = currentTenLi
      triggerBell()
    }
  }
}

function triggerDrum(): void {
  drumStrikes.value++
  isDrumming.value = true
  sfx.cartDrumBeat(0.09)
  setTimeout(() => {
    isDrumming.value = false
  }, 380)
}

function triggerBell(): void {
  bellStrikes.value++
  isBelling.value = true
  sfx.cartBellChime(0.08)
  setTimeout(() => {
    isBelling.value = false
  }, 500)
}

// 指南车物理步进
function updateZhinanPhysics(dt: number): void {
  let v = currentSpeedMps.value * 28 // 像素/秒
  let omega = 0 // 转向角速度

  if (activePresetPath.value === 'circle') {
    v = 60
    omega = 0.55 // 匀速圆周打转
  } else if (activePresetPath.value === 's-curve') {
    v = 70
    omega = Math.sin(Date.now() * 0.002) * 0.8 // 正弦蛇行
  } else if (activePresetPath.value === 'spin') {
    v = 15
    omega = 1.4 // 原地急转陀螺
  } else if (driveMode.value === 'cruise') {
    // 默认在沙盘中随边界缓和转向
    const p = chariotPose.value
    const margin = 80
    const w = 540
    const h = 380
    if (p.x < margin || p.x > w - margin || p.y < margin || p.y > h - margin) {
      const targetAngle = Math.atan2(h / 2 - p.y, w / 2 - p.x)
      let diff = targetAngle - p.heading
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      omega = Math.sign(diff) * 0.9
    } else {
      omega = Math.sin(Date.now() * 0.0008) * 0.2
    }
  }

  if (Math.abs(v) > 0.01 || Math.abs(omega) > 0.01) {
    const ds = v * dt
    const dTheta = omega * dt

    // 左右轮物理速度 (根据差速动力学)
    const vL = v - (omega * trackWidth) / 2
    const vR = v + (omega * trackWidth) / 2

    chariotPose.value.leftWheelRot += (vL * dt) / 18
    chariotPose.value.rightWheelRot += (vR * dt) / 18

    // 车身转向
    chariotPose.value.heading += dTheta
    chariotPose.value.x += Math.cos(chariotPose.value.heading) * ds
    chariotPose.value.y += Math.sin(chariotPose.value.heading) * ds

    // 【指南车核心机械差速反相补偿】：
    // 轮系反向补偿仙人相对朝向：dPointerRel = -dTheta
    pointerRelAngle.value -= dTheta

    // 差速齿轮箱咬合与声学反馈
    if (Math.abs(omega) > 0.08) {
      differentialMesh.value = omega > 0 ? 'left-mesh' : 'right-mesh'
      if (Math.random() < 0.25) {
        sfx.differentialGearSpin(1.0 + Math.abs(omega), 0.02)
      }
    } else {
      differentialMesh.value = 'neutral'
    }
  }
}

// ==============================
// 5. Canvas 渲染函数
// ==============================
// 绘制记里鼓车全景与木人动作
function drawJiliScene(): void {
  const canvas = jiliCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  // 1. 古典底色宣纸与地平线
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#f9f6f0')
  grad.addColorStop(0.7, '#f1ede4')
  grad.addColorStop(1, '#e3dcd1')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 远山淡影
  ctx.fillStyle = 'rgba(180, 168, 150, 0.2)'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.55)
  ctx.quadraticCurveTo(w * 0.25, h * 0.4, w * 0.5, h * 0.52)
  ctx.quadraticCurveTo(w * 0.75, h * 0.42, w, h * 0.54)
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.fill()

  // 官道地面 (青石板与夯土路面)
  const groundY = h * 0.74
  ctx.fillStyle = '#cfc5b4'
  ctx.fillRect(0, groundY, w, h - groundY)
  ctx.strokeStyle = 'rgba(120, 105, 90, 0.4)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, groundY)
  ctx.lineTo(w, groundY)
  ctx.stroke()

  // 沿途石板路纹与宋代一里界碑 (随里程流动)
  const offset = (totalDistance.value * 45) % 180
  ctx.strokeStyle = 'rgba(160, 145, 130, 0.25)'
  for (let x = -offset; x < w; x += 36) {
    ctx.beginPath()
    ctx.moveTo(x, groundY)
    ctx.lineTo(x - 20, h)
    ctx.stroke()
  }

  // 里程石碑 (每前进一段时间滑过一尊)
  const stoneX = (w + 100 - ((totalDistance.value * 30) % (w + 200)))
  ctx.fillStyle = '#9e9484'
  ctx.fillRect(stoneX, groundY - 32, 22, 32)
  ctx.fillStyle = '#b83b26'
  ctx.font = '9px STKaiti, serif'
  ctx.fillText('界碑', stoneX + 2, groundY - 14)

  // 2. 双轮记里鼓车主体 (侧面工笔造型)
  const cx = w * 0.48
  const cy = groundY - 60

  // 辕木与牵引绳
  ctx.strokeStyle = '#6a4e32'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(cx - 20, cy + 30)
  ctx.lineTo(cx + 120, cy + 32)
  ctx.stroke()

  // 牵引骏马简影 (宋画风骨)
  drawHorse(ctx, cx + 130, cy + 45)

  // 车厢两层木阁
  // 下层大车舆 (暗红漆木与青铜镶边)
  ctx.fillStyle = '#3a271d'
  ctx.fillRect(cx - 70, cy - 35, 120, 68)
  ctx.strokeStyle = '#c29b38'
  ctx.lineWidth = 2
  ctx.strokeRect(cx - 70, cy - 35, 120, 68)

  // 上层小木阁
  ctx.fillStyle = '#4e3527'
  ctx.fillRect(cx - 45, cy - 95, 75, 60)
  ctx.strokeRect(cx - 45, cy - 95, 75, 60)

  // 飞檐车顶 (歇山式两层顶)
  ctx.fillStyle = '#2c1e16'
  ctx.beginPath()
  ctx.moveTo(cx - 55, cy - 95)
  ctx.lineTo(cx - 7, cy - 110)
  ctx.lineTo(cx + 40, cy - 95)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 3. 上层木人与青铜金镯 (十里击镯)
  const upperHumanX = cx - 12
  const upperHumanY = cy - 58
  drawManWithStriker(
    ctx,
    upperHumanX,
    upperHumanY,
    isBelling.value,
    'bell',
    '#c29b38'
  )

  // 4. 下层木人与朱漆大鼓 (一里击鼓)
  const lowerHumanX = cx - 20
  const lowerHumanY = cy + 5
  drawManWithStriker(
    ctx,
    lowerHumanX,
    lowerHumanY,
    isDrumming.value,
    'drum',
    '#b83b26'
  )

  // 5. 大木轮 (宋代三十辐大木轮，纯物理旋转)
  drawCartWheel(ctx, cx - 10, cy + 35, 48, wheelAngle.value)

  // 击鼓冲击波动画 (波纹扩散)
  if (isDrumming.value) {
    ctx.strokeStyle = 'rgba(184, 59, 38, 0.7)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(lowerHumanX + 22, lowerHumanY - 4, 25, 0, Math.PI * 2)
    ctx.stroke()
  }
  if (isBelling.value) {
    ctx.strokeStyle = 'rgba(194, 155, 56, 0.8)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(upperHumanX + 18, upperHumanY - 6, 20, 0, Math.PI * 2)
    ctx.stroke()
  }
}

// 绘制木人挥槌
function drawManWithStriker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isStriking: boolean,
  type: 'drum' | 'bell',
  color: string
): void {
  // 木人躯干与冠戴
  ctx.fillStyle = '#1e1610'
  ctx.fillRect(x - 5, y - 18, 10, 20)
  // 木人头部
  ctx.beginPath()
  ctx.arc(x, y - 24, 6, 0, Math.PI * 2)
  ctx.fill()
  // 幞头巾帽
  ctx.fillStyle = '#b83b26'
  ctx.fillRect(x - 8, y - 30, 16, 4)

  // 目标器物 (大鼓 or 金镯)
  if (type === 'drum') {
    // 朱红牛皮鼓
    ctx.fillStyle = '#9e2e1c'
    ctx.beginPath()
    ctx.ellipse(x + 22, y - 5, 14, 18, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#c29b38'
    ctx.lineWidth = 1.5
    ctx.stroke()
  } else {
    // 青铜金镯金铃
    ctx.fillStyle = '#c29b38'
    ctx.beginPath()
    ctx.arc(x + 18, y - 8, 8, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#4e3527'
    ctx.stroke()
  }

  // 木人手臂与木槌/金杵 (击打时手臂向下敲，常态向上抬起)
  const armAngle = isStriking ? 0.35 : -0.45
  ctx.save()
  ctx.translate(x + 2, y - 12)
  ctx.rotate(armAngle)
  ctx.strokeStyle = '#3a271d'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(16, 0)
  ctx.stroke()

  // 槌头
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(16, 0, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

// 绘制古法三十辐大车轮
function drawCartWheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)

  // 外木圈 (辋)
  ctx.strokeStyle = '#4a3424'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.stroke()

  // 铁皮箍带
  ctx.strokeStyle = '#221913'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, radius + 2, 0, Math.PI * 2)
  ctx.stroke()

  // 轮毂 (毂中心)
  ctx.fillStyle = '#2c1e16'
  ctx.beginPath()
  ctx.arc(0, 0, 11, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#c29b38'
  ctx.beginPath()
  ctx.arc(0, 0, 4, 0, Math.PI * 2)
  ctx.fill()

  // 三十辐条 (宋制辐条连毂)
  ctx.strokeStyle = '#6a4e32'
  ctx.lineWidth = 1.6
  const numSpokes = 18 // 画18根以保持清晰
  for (let i = 0; i < numSpokes; i++) {
    const spAngle = (i * Math.PI * 2) / numSpokes
    ctx.beginPath()
    ctx.moveTo(Math.cos(spAngle) * 11, Math.sin(spAngle) * 11)
    ctx.lineTo(Math.cos(spAngle) * (radius - 3), Math.sin(spAngle) * (radius - 3))
    ctx.stroke()
  }
  ctx.restore()
}

// 简笔宋画骏马
function drawHorse(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = '#261b14'

  // 马身躯干
  ctx.beginPath()
  ctx.ellipse(0, -18, 26, 15, 0, 0, Math.PI * 2)
  ctx.fill()

  // 颈部与马首
  ctx.beginPath()
  ctx.moveTo(15, -24)
  ctx.lineTo(32, -42)
  ctx.lineTo(40, -36)
  ctx.lineTo(26, -15)
  ctx.closePath()
  ctx.fill()

  // 四蹄微动
  const runCycle = Math.sin(wheelAngle.value * 2) * 8
  ctx.lineWidth = 3.5
  ctx.strokeStyle = '#261b14'
  ctx.beginPath()
  ctx.moveTo(-16, -10)
  ctx.lineTo(-20 + runCycle, 15)
  ctx.moveTo(-8, -10)
  ctx.lineTo(-6 - runCycle, 15)
  ctx.moveTo(10, -10)
  ctx.lineTo(14 - runCycle, 15)
  ctx.moveTo(18, -10)
  ctx.lineTo(22 + runCycle, 15)
  ctx.stroke()

  // 马尾飘逸
  ctx.strokeStyle = '#18110d'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-25, -22)
  ctx.quadraticCurveTo(-42, -20 + runCycle * 0.5, -38, -5)
  ctx.stroke()
  ctx.restore()
}

// 绘制齿轮解构剖面
function drawGearScene(): void {
  const canvas = gearCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  // 背景
  ctx.fillStyle = 'rgba(28, 22, 16, 0.95)'
  ctx.fillRect(0, 0, w, h)

  // 标尺与齿轮系标题
  ctx.fillStyle = '#b83b26'
  ctx.font = '11px STKaiti, serif'
  ctx.fillText('《宋史·舆服志》卢道隆双层减速轮系解剖', 16, 22)

  // 1. 轮轴立齿 (18齿)
  drawSpurGear(ctx, 60, h * 0.72, 28, 18, gear1Angle.value, '#c29b38', '车轴附齿(18)')

  // 2. 下平轮 (54齿, 1:3)
  drawSpurGear(ctx, 132, h * 0.72, 46, 36, -gear2Angle.value, '#9e7932', '下平轮(54)')

  // 3. 旋风轮 (18齿与立轮54齿)
  drawSpurGear(ctx, 132, h * 0.38, 26, 18, gear2Angle.value, '#b5894b', '旋风立齿')
  drawSpurGear(ctx, 210, h * 0.38, 52, 42, -gear3Angle.value, '#8c6827', '平轮咬合')

  // 4. 一里卧轮与击鼓凸轮
  drawSpurGear(ctx, 320, h * 0.65, 58, 48, gearLiAngle.value, '#b83b26', '一里卧轮(百齿)')
  // 卧轮凸轮爪
  drawCamPin(ctx, 320, h * 0.65, 58, gearLiAngle.value, '#ff6b4a')

  // 5. 十里卧轮与击镯凸轮 (上层)
  drawSpurGear(ctx, 430, h * 0.32, 50, 40, gearTenLiAngle.value, '#c29b38', '十里卧轮')
  drawCamPin(ctx, 430, h * 0.32, 50, gearTenLiAngle.value, '#ffd700')
}

// 绘制单颗工笔齿轮
function drawSpurGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  teeth: number,
  angle: number,
  color: string,
  label: string
): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(angle)

  // 齿轮外圈轮齿
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < teeth; i++) {
    const a = (i * Math.PI * 2) / teeth
    const aNext = ((i + 0.5) * Math.PI * 2) / teeth
    const rOut = radius + 4
    const rIn = radius - 4
    if (i === 0) {
      ctx.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut)
    } else {
      ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut)
    }
    ctx.lineTo(Math.cos(aNext) * rIn, Math.sin(aNext) * rIn)
  }
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = '#1a140f'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // 中心铜轴
  ctx.fillStyle = '#1a140f'
  ctx.beginPath()
  ctx.arc(0, 0, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f4efe6'
  ctx.beginPath()
  ctx.arc(0, 0, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 标签
  ctx.fillStyle = '#d6cbba'
  ctx.font = '10px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(label, cx, cy + radius + 18)
}

// 绘制凸轮拨销
function drawCamPin(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  angle: number,
  color: string
): void {
  const pinX = cx + Math.cos(angle) * (radius - 8)
  const pinY = cy + Math.sin(angle) * (radius - 8)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(pinX, pinY, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1
  ctx.stroke()
}

// 绘制指南车沙盘与仙人指向
function drawZhinanScene(): void {
  const canvas = zhinanCanvas.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  // 沙盘地面底色
  const grad = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w / 2)
  grad.addColorStop(0, '#f2ece1')
  grad.addColorStop(1, '#dfd6c6')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 方位刻度盘 (四方八位：子北、午南、卯东、酉西)
  drawCompassRose(ctx, w / 2, h / 2, Math.min(w, h) * 0.42)

  // 小车车身
  const p = chariotPose.value
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.heading)

  // 左右两轮
  ctx.fillStyle = '#3a271d'
  // 左轮
  ctx.fillRect(-22, -trackWidth / 2 - 6, 44, 12)
  // 右轮
  ctx.fillRect(-22, trackWidth / 2 - 6, 44, 12)

  // 车体框架 (青铜与红木重舆)
  ctx.fillStyle = '#5c4028'
  ctx.fillRect(-28, -trackWidth / 2 + 10, 56, trackWidth - 20)
  ctx.strokeStyle = '#c29b38'
  ctx.lineWidth = 2
  ctx.strokeRect(-28, -trackWidth / 2 + 10, 56, trackWidth - 20)

  // 车头方向标记
  ctx.fillStyle = '#b83b26'
  ctx.beginPath()
  ctx.moveTo(32, 0)
  ctx.lineTo(24, -8)
  ctx.lineTo(24, 8)
  ctx.closePath()
  ctx.fill()

  // 车顶圆台 (天平差动齿轮箱盖)
  ctx.fillStyle = '#1c150f'
  ctx.beginPath()
  ctx.arc(0, 0, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 【车顶木仙人】：世界朝向保持恒定 (通过计算世界坐标旋转)
  drawWoodenImmortal(ctx, p.x, p.y, pointerWorldHeading.value)

  // 差速齿轮啮合状态图示
  drawDifferentialIndicator(ctx, w - 160, 24)
}

// 绘制高古木雕仙人 (食指指南)
function drawWoodenImmortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  worldHeading: number
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(worldHeading)

  // 仙人底盘红木圆座
  ctx.fillStyle = '#822416'
  ctx.beginPath()
  ctx.arc(0, 0, 11, 0, Math.PI * 2)
  ctx.fill()

  // 仙人宽袍大袖
  ctx.fillStyle = '#e8d9c5'
  ctx.beginPath()
  ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#2b1e15'
  ctx.lineWidth = 1.2
  ctx.stroke()

  // 仙人指正南的手臂与食指 (极度重要：指向前方 0 度，已旋转至 worldHeading)
  ctx.fillStyle = '#c29b38'
  ctx.fillRect(0, -3, 26, 6)
  // 指南食指
  ctx.fillStyle = '#b83b26'
  ctx.beginPath()
  ctx.moveTo(26, -3)
  ctx.lineTo(34, 0)
  ctx.lineTo(26, 3)
  ctx.closePath()
  ctx.fill()

  // 仙人发髻与道冠
  ctx.fillStyle = '#18120c'
  ctx.beginPath()
  ctx.arc(0, 0, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 指南虚线引出正南标尺
  ctx.save()
  ctx.strokeStyle = 'rgba(184, 59, 38, 0.4)'
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + Math.cos(worldHeading) * 90, y + Math.sin(worldHeading) * 90)
  ctx.stroke()
  ctx.restore()
}

// 绘制八卦与二十四向方位底盘
function drawCompassRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
): void {
  ctx.strokeStyle = 'rgba(120, 100, 80, 0.18)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.stroke()

  // 四正方位
  const dirs = [
    { label: '卯 · 正东', a: 0 },
    { label: '午 · 正南 (仙人恒指)', a: Math.PI / 2, highlight: true },
    { label: '酉 · 正西', a: Math.PI },
    { label: '子 · 正北', a: -Math.PI / 2 },
  ]
  ctx.font = '11px STKaiti, serif'
  dirs.forEach((d) => {
    const tx = cx + Math.cos(d.a) * (radius + 24)
    const ty = cy + Math.sin(d.a) * (radius + 24) + 4
    ctx.fillStyle = d.highlight ? '#b83b26' : '#736352'
    ctx.textAlign = 'center'
    ctx.fillText(d.label, tx, ty)

    // 刻度线
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(d.a) * (radius - 8), cy + Math.sin(d.a) * (radius - 8))
    ctx.lineTo(cx + Math.cos(d.a) * (radius + 8), cy + Math.sin(d.a) * (radius + 8))
    ctx.stroke()
  })
}

// 绘制差速器状态
function drawDifferentialIndicator(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): void {
  ctx.fillStyle = 'rgba(30, 24, 18, 0.85)'
  ctx.fillRect(x, y, 140, 52)
  ctx.strokeStyle = '#c29b38'
  ctx.lineWidth = 1
  ctx.strokeRect(x, y, 140, 52)

  ctx.fillStyle = '#f4efe6'
  ctx.font = '10px STKaiti, serif'
  ctx.textAlign = 'left'
  ctx.fillText('燕肃机械差动状态', x + 10, y + 18)

  ctx.font = '11px sans-serif'
  if (differentialMesh.value === 'neutral') {
    ctx.fillStyle = '#9fb89d'
    ctx.fillText('直行 · 离合空脱', x + 10, y + 38)
  } else if (differentialMesh.value === 'left-mesh') {
    ctx.fillStyle = '#e8a34b'
    ctx.fillText('左转 · 挂天平右齿', x + 10, y + 38)
  } else {
    ctx.fillStyle = '#e8a34b'
    ctx.fillText('右转 · 挂天平左齿', x + 10, y + 38)
  }
}

// ==============================
// 6. 交互事件处理
// ==============================
function setPreset(p: 'none' | 'circle' | 's-curve' | 'spin'): void {
  activePresetPath.value = p
  sfx.gearClick(1.2, 0.05)
}

function resetDistance(): void {
  totalDistance.value = 0
  wheelAngle.value = 0
  drumStrikes.value = 0
  bellStrikes.value = 0
  lastLiMark.value = 0
  lastTenLiMark.value = 0
  sfx.potBottomThud(0.8, 0.07)
}

function manualForward(meters: number): void {
  totalDistance.value += meters
  wheelAngle.value += meters / (wheelCircumference / (Math.PI * 2))
  sfx.gearClick(1.0, 0.05)
  // 检查敲击
  const curLi = Math.floor(totalDistance.value / 465)
  if (curLi > lastLiMark.value) {
    lastLiMark.value = curLi
    triggerDrum()
  }
}

// 鼠标拖拽方向盘或沙盘车身
let isDraggingZhinan = false
function onZhinanPointerDown(e: MouseEvent): void {
  isDraggingZhinan = true
  updateZhinanTarget(e)
}
function onZhinanPointerMove(e: MouseEvent): void {
  if (!isDraggingZhinan) return
  updateZhinanTarget(e)
}
function onZhinanPointerUp(): void {
  isDraggingZhinan = false
}
function updateZhinanTarget(e: MouseEvent): void {
  const canvas = zhinanCanvas.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width
  const mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height

  // 转向目标
  const dx = mouseX - chariotPose.value.x
  const dy = mouseY - chariotPose.value.y
  const dist = Math.hypot(dx, dy)

  if (dist > 8) {
    const targetHeading = Math.atan2(dy, dx)
    const diff = targetHeading - chariotPose.value.heading
    chariotPose.value.heading = targetHeading
    // 仙人反向差速补偿
    pointerRelAngle.value -= diff

    // 前移一小步
    const step = Math.min(dist, 14)
    chariotPose.value.x += Math.cos(targetHeading) * step
    chariotPose.value.y += Math.sin(targetHeading) * step

    sfx.woodenWheelRoll(0.025)
    if (Math.abs(diff) > 0.1) {
      sfx.differentialGearSpin(1.1, 0.03)
    }
  }
}

onMounted(() => {
  sfx.gong()
  animId = requestAnimationFrame(tick)
})

onBeforeUnmount(() => {
  if (animId) cancelAnimationFrame(animId)
})
</script>

<template>
  <div class="guche-page">
    <!-- 顶栏标题与宋史原典考据引言 -->
    <header class="guche-header">
      <div class="header-inner">
        <button class="back-btn" @click="router.push('/duobaoge')">
          ← 返回案头多宝阁
        </button>
        <div class="title-wrap">
          <span class="sub-badge">天工神机 · 机械差速与减速轮系</span>
          <h1 class="main-title">大宋指南车与记里鼓车工坊</h1>
          <p class="cite-text">
            《宋史·舆服志》：“车行一里，木人击鼓；十里，木人击镯。又造指南车，车行所向无常，仙人手常指南。”
          </p>
        </div>
        <div class="mode-toggles">
          <button
            class="mode-btn"
            :class="{ active: currentMode === 'jili' }"
            @click="currentMode = 'jili'; sfx.toggle()"
          >
            北宋卢道隆记里鼓车 (减速轮系)
          </button>
          <button
            class="mode-btn"
            :class="{ active: currentMode === 'zhinan' }"
            @click="currentMode = 'zhinan'; sfx.toggle()"
          >
            北宋燕肃指南车 (机械差速)
          </button>
        </div>
      </div>
    </header>

    <!-- 主工坊工作台 -->
    <main class="guche-main">
      <!-- 模式 1：记里鼓车 -->
      <section v-if="currentMode === 'jili'" class="workshop-panel">
        <div class="stage-grid">
          <!-- 主画布：官道巡游与木人击鼓击镯 -->
          <div class="canvas-card main-canvas-card">
            <div class="card-bar">
              <span class="bar-title">大宋官道巡游全景 (车行一里击鼓 ｜ 十里击镯)</span>
              <div class="bar-tags">
                <span class="tag-badge" :class="{ highlight: isDrumming }">
                  {{ isDrumming ? '⚡ 木人击鼓 (咚!)' : '一里待命' }}
                </span>
                <span class="tag-badge gold" :class="{ highlight: isBelling }">
                  {{ isBelling ? '✨ 木人击镯 (铿!)' : '十里待命' }}
                </span>
              </div>
            </div>
            <canvas
              ref="jiliCanvas"
              width="640"
              height="340"
              class="render-canvas"
            ></canvas>
          </div>

          <!-- 齿轮剖面画布：卢道隆双层减速轮系解剖 -->
          <div class="canvas-card gear-canvas-card">
            <div class="card-bar">
              <span class="bar-title">双层减速轮系透视 (立齿 · 旋风 · 凸轮撞锤)</span>
              <span class="ratio-text">总减速比 1:100 (每里车轮百转)</span>
            </div>
            <canvas
              ref="gearCanvas"
              width="500"
              height="340"
              class="render-canvas"
            ></canvas>
          </div>
        </div>

        <!-- 操控与参数仪表盘 -->
        <div class="controls-deck">
          <!-- 实时计量仪表 -->
          <div class="metric-group">
            <div class="metric-card">
              <span class="m-label">累计行进里数</span>
              <span class="m-val">{{ distanceLi }} <small>里</small> {{ distanceSteps }} <small>步</small></span>
              <div class="progress-bar">
                <div class="prog-fill" :style="{ width: `${distanceBuFraction * 100}%` }"></div>
              </div>
              <span class="m-sub">距下一击鼓还剩 {{ 300 - distanceSteps }} 步</span>
            </div>

            <div class="metric-card">
              <span class="m-label">十里击镯进程</span>
              <span class="m-val">{{ Math.floor(totalDistance / 4650) }} <small>十里</small></span>
              <div class="progress-bar gold">
                <div class="prog-fill gold" :style="{ width: `${distanceTenLiFraction * 100}%` }"></div>
              </div>
              <span class="m-sub">累计击鼓 {{ drumStrikes }} 次 ｜ 击镯 {{ bellStrikes }} 次</span>
            </div>

            <div class="metric-card">
              <span class="m-label">车轴转角与传动</span>
              <span class="m-val">{{ (wheelAngle % (Math.PI * 2)).toFixed(2) }} <small>rad</small></span>
              <span class="m-sub">车轮周长五米 (宋代十六尺)</span>
            </div>
          </div>

          <!-- 动力驱动控制器 -->
          <div class="action-buttons">
            <button
              class="ctrl-btn"
              :class="{ active: isRunning }"
              @click="isRunning = !isRunning; sfx.toggle()"
            >
              {{ isRunning ? '⏸ 暂歇挽车' : '▶ 纵马扬蹄' }}
            </button>
            <button
              class="ctrl-btn"
              @click="manualForward(15)"
            >
              踏前十步 (+15米)
            </button>
            <button
              class="ctrl-btn primary"
              @click="manualForward(465)"
            >
              极速疾行一整里 (直抵击鼓)
            </button>
            <button
              class="ctrl-btn"
              @click="resetDistance"
            >
              重置里程归零
            </button>
          </div>
        </div>
      </section>

      <!-- 模式 2：燕肃指南车 -->
      <section v-else class="workshop-panel">
        <div class="zhinan-layout">
          <!-- 演武沙盘画布 -->
          <div class="canvas-card zhinan-card">
            <div class="card-bar">
              <span class="bar-title">大宋演武指南沙盘 (鼠标在沙盘中拖拽车身，体验机械差速不变性)</span>
              <span class="indicator-tag">仙人绝对朝向：正南 180° 恒定</span>
            </div>
            <canvas
              ref="zhinanCanvas"
              width="600"
              height="380"
              class="render-canvas"
              @mousedown="onZhinanPointerDown"
              @mousemove="onZhinanPointerMove"
              @mouseup="onZhinanPointerUp"
            ></canvas>
          </div>

          <!-- 差速器原理与预设巡航演示 -->
          <div class="zhinan-sidebar">
            <div class="info-card">
              <h3 class="info-title">燕肃差速机构原理</h3>
              <p class="info-desc">
                《宋史》载：“若车行微偏，则天平左俯或右俯，挂轮与车轮并运，反折其轴。”
                燕肃指南车不依靠磁石，而是通过一套离合式差速齿轮箱。小车转弯时外轮行程大，挂齿啮合中央立轴，反向旋转仙人，精准抵消车体转角！
              </p>
              <div class="formula-box">
                <code>Δθ(仙人) = -Δψ(车身) ⟹ 绝对指向 ≡ 正南</code>
              </div>
            </div>

            <div class="preset-card">
              <span class="p-title">自动轨迹差速巡演：</span>
              <div class="preset-btns">
                <button
                  class="preset-btn"
                  :class="{ active: activePresetPath === 'circle' }"
                  @click="setPreset('circle')"
                >
                  方圆打转 (匀速回旋)
                </button>
                <button
                  class="preset-btn"
                  :class="{ active: activePresetPath === 's-curve' }"
                  @click="setPreset('s-curve')"
                >
                  九曲连环 (连续蛇行S弯)
                </button>
                <button
                  class="preset-btn"
                  :class="{ active: activePresetPath === 'spin' }"
                  @click="setPreset('spin')"
                >
                  急转陀螺 (原地360°自旋)
                </button>
                <button
                  class="preset-btn"
                  :class="{ active: activePresetPath === 'none' }"
                  @click="setPreset('none')"
                >
                  自由拖拽驾驭
                </button>
              </div>
            </div>

            <div class="manual-steer-box">
              <span class="p-title">车身与仙人朝向比对：</span>
              <div class="angle-compare">
                <div class="angle-row">
                  <span>车身当前朝向：</span>
                  <strong>{{ ((chariotPose.heading * 180) / Math.PI % 360).toFixed(1) }}°</strong>
                </div>
                <div class="angle-row">
                  <span>差速反相补偿：</span>
                  <strong>{{ ((pointerRelAngle * 180) / Math.PI % 360).toFixed(1) }}°</strong>
                </div>
                <div class="angle-row highlight">
                  <span>车顶仙人真实世界指向：</span>
                  <strong>正南方 (180.0°) 恒定无差</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 底部宋史舆服志工书考据 -->
      <footer class="history-scroll">
        <div class="scroll-inner">
          <div class="scroll-col">
            <h4>《宋史·志第一百0二·舆服一》</h4>
            <p>
              “天圣五年，工部郎中燕肃造指南车。道隆又奏造记里鼓车。赤质，四阿，轼上刻木为仙人。又刻木为二仙人，各执槌。车行一里，则击鼓；十里，则击镯。高超又重造之，咸加精密焉。”
            </p>
          </div>
          <div class="scroll-col">
            <h4>王振铎《指南车与记里鼓车考》</h4>
            <p>
              指南车是人类文明史上最早应用的机械差速器，其机构构思领先西方数百年。而记里鼓车通过一套严密齿轮减速比，将车轮周长精确化为里程计数，乃世界里程表之鼻祖。
            </p>
          </div>
        </div>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.guche-page {
  min-height: 100vh;
  background-color: var(--paper, #f7f3ec);
  color: var(--ink, #2a241e);
  font-family: var(--font-body, serif);
  display: flex;
  flex-direction: column;
}

/* 顶栏 */
.guche-header {
  border-bottom: 2px solid var(--border-color, #ded7cb);
  background: rgba(247, 243, 236, 0.95);
  backdrop-filter: blur(8px);
  padding: 1.2rem 2rem;
}
.header-inner {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.back-btn {
  align-self: flex-start;
  background: none;
  border: 1px solid var(--border-color, #c8beaf);
  color: var(--ink-faint, #6f6353);
  font-family: var(--display, serif);
  font-size: 0.85rem;
  padding: 4px 12px;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s;
}
.back-btn:hover {
  border-color: var(--gold, #b83b26);
  color: var(--gold, #b83b26);
}
.title-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.sub-badge {
  font-size: 0.8rem;
  color: var(--gold, #b83b26);
  letter-spacing: 0.12em;
  font-family: var(--display, serif);
}
.main-title {
  font-size: 1.85rem;
  font-family: var(--display, serif);
  font-weight: 700;
  margin: 0;
  letter-spacing: 0.06em;
}
.cite-text {
  font-size: 0.88rem;
  color: var(--ink-faint, #6f6353);
  margin: 0;
  font-style: italic;
}
.mode-toggles {
  display: flex;
  gap: 0.75rem;
}
.mode-btn {
  background: #ede6da;
  border: 1px solid #c8beaf;
  color: var(--ink, #2a241e);
  font-family: var(--display, serif);
  font-size: 0.95rem;
  padding: 8px 18px;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s;
}
.mode-btn.active {
  background: var(--gold, #b83b26);
  color: #fff;
  border-color: #962817;
  box-shadow: 0 2px 8px rgba(184, 59, 38, 0.25);
}

/* 主面板 */
.guche-main {
  max-width: 1200px;
  margin: 1.5rem auto;
  padding: 0 1.5rem;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
}
.stage-grid {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 1.25rem;
}
.canvas-card {
  background: #fff;
  border: 1px solid var(--border-color, #ded7cb);
  border-radius: 4px;
  overflow: hidden;
  box-shadow: 0 4px 14px rgba(40, 32, 24, 0.05);
}
.card-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 14px;
  background: #f3eee6;
  border-bottom: 1px solid #ded7cb;
  font-size: 0.82rem;
  font-family: var(--display, serif);
}
.bar-title {
  font-weight: 600;
  color: var(--ink, #2a241e);
}
.bar-tags {
  display: flex;
  gap: 8px;
}
.tag-badge {
  padding: 2px 8px;
  border-radius: 2px;
  background: #ded7cb;
  color: #4a3e31;
  font-size: 0.75rem;
  transition: all 0.2s;
}
.tag-badge.highlight {
  background: #b83b26;
  color: #fff;
  animation: pulse-drum 0.3s ease-out;
}
.tag-badge.gold.highlight {
  background: #c29b38;
  color: #fff;
}
@keyframes pulse-drum {
  0% { transform: scale(1.15); }
  100% { transform: scale(1); }
}
.render-canvas {
  width: 100%;
  height: auto;
  display: block;
}

/* 操控台 */
.controls-deck {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1.25rem;
}
.metric-group {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}
.metric-card {
  background: #fff;
  border: 1px solid var(--border-color, #ded7cb);
  padding: 12px 16px;
  border-radius: 3px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.m-label {
  font-size: 0.78rem;
  color: var(--ink-faint, #6f6353);
  font-family: var(--display, serif);
}
.m-val {
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--ink, #2a241e);
}
.m-val small {
  font-size: 0.85rem;
  font-weight: 400;
  color: #6f6353;
}
.progress-bar {
  width: 100%;
  height: 6px;
  background: #ebe4d8;
  border-radius: 3px;
  overflow: hidden;
  margin: 4px 0;
}
.prog-fill {
  height: 100%;
  background: #b83b26;
  transition: width 0.1s linear;
}
.prog-fill.gold {
  background: #c29b38;
}
.m-sub {
  font-size: 0.75rem;
  color: #8c7e6d;
}

.action-buttons {
  display: flex;
  gap: 0.85rem;
}
.ctrl-btn {
  flex: 1;
  background: #ede6da;
  border: 1px solid #c8beaf;
  padding: 10px;
  font-family: var(--display, serif);
  font-size: 0.92rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s;
}
.ctrl-btn:hover {
  background: #dfd5c4;
}
.ctrl-btn.active {
  background: #3a271d;
  color: #fff;
  border-color: #22160f;
}
.ctrl-btn.primary {
  background: #b83b26;
  color: #fff;
  border-color: #962817;
}
.ctrl-btn.primary:hover {
  background: #a32e1c;
}

/* 指南车布局 */
.zhinan-layout {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 1.25rem;
}
.zhinan-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.info-card, .preset-card, .manual-steer-box {
  background: #fff;
  border: 1px solid var(--border-color, #ded7cb);
  padding: 14px 16px;
  border-radius: 3px;
}
.info-title, .p-title {
  font-size: 0.95rem;
  font-family: var(--display, serif);
  font-weight: 600;
  margin: 0 0 8px 0;
}
.info-desc {
  font-size: 0.85rem;
  line-height: 1.55;
  color: #4a3e31;
  margin: 0 0 10px 0;
}
.formula-box {
  background: #f4efe6;
  border-left: 3px solid #b83b26;
  padding: 6px 10px;
  font-size: 0.82rem;
}
.preset-btns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.preset-btn {
  background: #ede6da;
  border: 1px solid #c8beaf;
  padding: 8px 6px;
  font-size: 0.82rem;
  font-family: var(--display, serif);
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s;
}
.preset-btn.active {
  background: #b83b26;
  color: #fff;
  border-color: #962817;
}
.angle-compare {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.84rem;
}
.angle-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
  border-bottom: 1px dashed #e4dccc;
}
.angle-row.highlight {
  color: #b83b26;
  border-bottom: none;
  font-weight: 600;
}

/* 考据卷轴底栏 */
.history-scroll {
  background: #f2ece1;
  border: 1px solid #ded7cb;
  border-radius: 4px;
  padding: 1.25rem 1.5rem;
}
.scroll-inner {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}
.scroll-col h4 {
  margin: 0 0 8px 0;
  font-size: 0.95rem;
  color: #b83b26;
  font-family: var(--display, serif);
}
.scroll-col p {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.6;
  color: #4e4235;
}

@media (max-width: 900px) {
  .stage-grid, .zhinan-layout, .scroll-inner {
    grid-template-columns: 1fr;
  }
}
</style>
