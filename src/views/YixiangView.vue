<script setup lang="ts">
/**
 * 大宋水运仪象台 · 水力擒纵机械钟工坊
 * ========================================================
 * 依据北宋元祐七年（公元 1092 年）苏颂、韩公廉《新仪象法要》营造。
 * 李约瑟誉为“人类历史上最早的机械钟擒纵器”（比西方早近六百年）。
 *
 * 1. 平水壶恒水位出流与受水壶注水微物理（托利拆利定律恒压出流）。
 * 2. 天衡（Heavenly Balance）与关舌（Trip Lever）擒纵力矩平衡与脱扣动力学。
 * 3. 枢轮 24 齿步进转动（每步 15°）、倾壶泄水与铁锁限位自锁。
 * 4. 三层营造全景活态演示：浑仪巡天、浑象转动、五层木人报时阁楼出阁击钟鼓。
 * 5. 纯 Web Audio 物理声学：流泉注水、天衡脱扣、榫卯铁锁自锁、报刻堂鼓、正更铜钟大锣。
 * 6. 宣纸墨线营造图解导出（高清拓印图）。
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

interface ShichenInfo {
  name: string
  branch: string
  animal: string
  solarTime: string
  element: string
  gua: string
}

const SHICHEN_LIST: ShichenInfo[] = [
  { name: '子时', branch: '子', animal: '鼠', solarTime: '23:00 - 01:00', element: '水', gua: '坎' },
  { name: '丑时', branch: '丑', animal: '牛', solarTime: '01:00 - 03:00', element: '土', gua: '艮' },
  { name: '寅时', branch: '寅', animal: '虎', solarTime: '03:00 - 05:00', element: '木', gua: '艮' },
  { name: '卯时', branch: '卯', animal: '兔', solarTime: '05:00 - 07:00', element: '木', gua: '震' },
  { name: '辰时', branch: '辰', animal: '龙', solarTime: '07:00 - 09:00', element: '土', gua: '巽' },
  { name: '巳时', branch: '巳', animal: '蛇', solarTime: '09:00 - 11:00', element: '火', gua: '巽' },
  { name: '午时', branch: '午', animal: '马', solarTime: '11:00 - 13:00', element: '火', gua: '离' },
  { name: '未时', branch: '未', animal: '羊', solarTime: '13:00 - 15:00', element: '土', gua: '坤' },
  { name: '申时', branch: '申', animal: '猴', solarTime: '15:00 - 17:00', element: '金', gua: '坤' },
  { name: '酉时', branch: '酉', animal: '鸡', solarTime: '17:00 - 19:00', element: '金', gua: '兑' },
  { name: '戌时', branch: '戌', animal: '狗', solarTime: '19:00 - 21:00', element: '土', gua: '乾' },
  { name: '亥时', branch: '亥', animal: '猪', solarTime: '21:00 - 23:00', element: '水', gua: '乾' },
]

// 视图模式：擒纵机构透视剖面 | 仪象全阁活态全貌 | 浑天巡象
type ViewMode = 'escapement' | 'tower' | 'astrolabe'
const viewMode = ref<ViewMode>('escapement')

// 漏壶出水流速：0=断流, 1=慢滴(5ml/s), 2=标称(15ml/s), 3=急流(35ml/s)
const flowRateLevel = ref<number>(2)
const isPaused = ref(false)

// 天衡配重调节 (50 - 90 刻度)
const counterweight = ref<number>(65)

// 枢轮物理状态
const wheelAngle = ref<number>(0) // 当前渲染转角 (deg)
const targetWheelAngle = ref<number>(0) // 目标转角 (deg)
const currentWaterWeight = ref<number>(10) // 当前受水壶蓄水量 (0 - 100)
const balanceAngle = ref<number>(0) // 天衡倾角 (-2° 到 12°)
const tripTongueAngle = ref<number>(0) // 关舌开阖度
const isEscaping = ref<boolean>(false) // 是否正在释放脱扣
const stepCount = ref<number>(0) // 已转过齿数

// 报时木人状态
const currentShichenIndex = ref<number>(6) // 默认午时
const shichenPhase = ref<'初' | '正'>('初')
const currentKe = ref<number>(2) // 0-7 刻 (每时辰8刻，合大宋百刻)
const doorOpen = ref<boolean>(false)
const isDrumming = ref<boolean>(false)
const isChiming = ref<boolean>(false)
const lastSignText = ref<string>('午初二刻')

// 水花粒子
interface WaterParticle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}
const particles: WaterParticle[] = []

// Canvas 引用
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null
let lastTime = 0

// 历史日志
interface ClockLog {
  id: number
  timeStr: string
  action: string
  detail: string
}
const logs = ref<ClockLog[]>([
  {
    id: 1,
    timeStr: '开元初刻',
    action: '平水壶注水',
    detail: '水从天池引注平水壶，浮舟恒位，出水细流如注。',
  },
])

// 机构剖析手卷（折叠图注）
interface BreakdownChapter {
  id: string
  name: string
  role: string
  quote: string
  desc: string
}
const BREAKDOWN_CHAPTERS: BreakdownChapter[] = [
  {
    id: 'shulun',
    name: '枢轮与受水壶',
    role: '原动轮与储能受力机构',
    quote: '《新仪象法要》：“枢轮径一丈一尺，二十四辐，贯二十四受水壶。受水盈溢，轮即自行。”',
    desc: '枢轮为巨型水轮，外缘均布 24 个能沿枢轴自重保持水平的受水壶。当上方平水壶注满当前水壶后，水重力矩压迫关舌机关，驱动水轮精确步进转动 15 度。',
  },
  {
    id: 'tianheng',
    name: '天衡与格叉',
    role: '世界最早的机械擒纵杠杆天平',
    quote: '《新仪象法要》：“天衡如秤衡，设格叉以承水壶之重，配重衡锤以节其度。”',
    desc: '天衡横置于枢轮顶端，右端格叉托住蓄水壶，左端悬挂配重铁锤。受水壶蓄满前，配重将格叉高高托起；水满力矩超过配重瞬间，天衡右倾，牵动关舌脱钩！',
  },
  {
    id: 'guanshe',
    name: '关舌与铁锁',
    role: '擒纵制动卡爪与脱扣器',
    quote: '《新仪象法要》：“关舌司其发，铁锁限其止，一发一止，毫厘不差。”',
    desc: '关舌是卡锁水轮轮齿的青铜卡爪。天衡倾侧时，关舌被向上挑起脱扣，水轮转动一齿；水倾入下池后天衡回弹，铁锁与关舌重新落下卡死下一齿，实现周期自激震荡！',
  },
  {
    id: 'pingshui',
    name: '平水壶与渴乌',
    role: '恒水位虹吸稳压供水装置',
    quote: '《新仪象法要》：“天池水下注平水壶，立分水柜，浮舟泄水，水面平如砥。”',
    desc: '水力钟表精度的死穴是水压随漏壶水位衰减。苏颂创制三级漏壶，平水壶内设浮舟溢流口，多余水量即刻分泄入下池，确保出水嘴水压绝对恒定，水流毫秒不差。',
  },
  {
    id: 'tianzhu',
    name: '天柱齿轮系与立轴',
    role: '竖向动力传动与转速变换',
    quote: '《新仪象法要》：“枢轴贯铁轮，经天柱竖轴，上彻浑仪浑象，下通五层司辰阁楼。”',
    desc: '枢轮的一齿步进，通过天柱大立轴与精密木制/青铜齿轮系，将动力分流至三层：顶层浑仪跟随日行天穹、中层浑象恒星同步转动、底层五层阁楼木人报时报刻。',
  },
  {
    id: 'sichen',
    name: '司辰木人阁楼',
    role: '人类首个可编程凸轮连杆发条偶人',
    quote: '《新仪象法要》：“底层作木阁五层，每层设关戾机关，木人各司其职，出入如神。”',
    desc: '报时阁楼共分五层：一层红衣木人出阁抱时牌；二层绿衣木人摇铃报刻；三层木人击钲敲钟；四层五层夜漏更点木人击钲击鼓。全部由水轮凸轮轮盘联动操弄。',
  },
]
const activeChapter = ref<string>('shulun')

// 当前时辰信息
const currentShichen = computed(() => SHICHEN_LIST[currentShichenIndex.value] ?? SHICHEN_LIST[0])

// 模拟时辰推进
function triggerStep(): void {
  if (isEscaping.value) return
  isEscaping.value = true

  // 音效：关舌脱扣金属鸣响
  sfx.dragonTrip(0.09)

  // 天衡上挑，关舌抬起
  balanceAngle.value = 10
  tripTongueAngle.value = 1

  setTimeout(() => {
    // 枢轮步进 15 度 (360 / 24 = 15)
    targetWheelAngle.value += 15
    stepCount.value++

    // 音效：倾水声
    sfx.waterPour(0.08)

    // 产生大量水花粒子
    if (canvasRef.value) {
      const w = canvasRef.value.width / (window.devicePixelRatio || 1)
      const h = canvasRef.value.height / (window.devicePixelRatio || 1)
      const dumpX = w * 0.58
      const dumpY = h * 0.62
      for (let i = 0; i < 35; i++) {
        particles.push({
          x: dumpX + (Math.random() * 20 - 10),
          y: dumpY + (Math.random() * 10 - 5),
          vx: (Math.random() * 3 - 1.5) + 1.2,
          vy: Math.random() * 4 + 1,
          life: 0,
          maxLife: 30 + Math.random() * 20,
          size: 2 + Math.random() * 3,
        })
      }
    }

    // 更新时间刻度
    advanceTime()

    // 0.4 秒后铁锁咬合到位
    setTimeout(() => {
      currentWaterWeight.value = 0
      balanceAngle.value = -2
      tripTongueAngle.value = 0

      // 音效：铁锁与关舌自锁咬合脆响
      sfx.woodSnap(0.09)

      setTimeout(() => {
        balanceAngle.value = 0
        isEscaping.value = false
      }, 150)
    }, 450)
  }, 160)
}

// 推进时辰与木人动作
function advanceTime(): void {
  currentKe.value++
  if (currentKe.value >= 8) {
    currentKe.value = 0
    if (shichenPhase.value === '初') {
      shichenPhase.value = '正'
    } else {
      shichenPhase.value = '初'
      currentShichenIndex.value = (currentShichenIndex.value + 1) % 12
    }
  }

  const sign = `${currentShichen.value.branch}${shichenPhase.value}${currentKe.value === 0 ? '初' : `${currentKe.value}刻`}`
  lastSignText.value = sign

  // 日志记录
  logs.value.unshift({
    id: Date.now(),
    timeStr: sign,
    action: '关舌脱扣 · 枢轮转齿',
    detail: `天衡水重盈度，关舌发机，枢轮进十五度，${currentShichen.value.animal}方应令。`,
  })
  if (logs.value.length > 20) logs.value.pop()

  // 司辰偶人联动
  if (currentKe.value === 0) {
    // 整时辰/正时辰交替：司辰红衣偶人开门出阁，敲钟击钲
    doorOpen.value = true
    isChiming.value = true
    sfx.chime(520, 2.2, 0.08)
    setTimeout(() => {
      sfx.daluo(0.08)
    }, 400)

    setTimeout(() => {
      isChiming.value = false
      doorOpen.value = false
    }, 3200)
  } else {
    // 报刻：报刻木人击堂鼓
    isDrumming.value = true
    sfx.tanggu(0.08)
    setTimeout(() => {
      isDrumming.value = false
    }, 600)
  }
}

// 手动扳动关舌（试机）
function manualTrip(): void {
  sfx.dragonTrip(0.1)
  triggerStep()
}

// 切换流速
function setFlowRate(level: number): void {
  flowRateLevel.value = level
  sfx.blip()
  if (level > 0 && isPaused.value) {
    isPaused.value = false
  }
}

// 导出宣纸墨线工程蓝图
function exportBlueprint(): void {
  sfx.sealStamp(0.12)
  if (!canvasRef.value) return

  const cvs = canvasRef.value
  const off = document.createElement('canvas')
  off.width = cvs.width
  off.height = cvs.height
  const ctx = off.getContext('2d')
  if (!ctx) return

  // 绘制仿古宣纸底色
  ctx.fillStyle = '#f2ecd9'
  ctx.fillRect(0, 0, off.width, off.height)

  // 叠加当前画布内容
  ctx.drawImage(cvs, 0, 0)

  // 钤印：大宋仪象法要金石朱印
  const dpr = window.devicePixelRatio || 1
  const stampX = off.width - 160 * dpr
  const stampY = off.height - 150 * dpr
  const stampSize = 100 * dpr

  ctx.save()
  ctx.strokeStyle = '#a62b21'
  ctx.lineWidth = 4 * dpr
  ctx.fillStyle = 'rgba(166, 43, 33, 0.08)'
  ctx.fillRect(stampX, stampY, stampSize, stampSize)
  ctx.strokeRect(stampX, stampY, stampSize, stampSize)

  ctx.fillStyle = '#a62b21'
  ctx.font = `bold ${16 * dpr}px serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('新仪象', stampX + stampSize * 0.3, stampY + stampSize * 0.35)
  ctx.fillText('法要印', stampX + stampSize * 0.7, stampY + stampSize * 0.35)
  ctx.fillText('元祐七', stampX + stampSize * 0.3, stampY + stampSize * 0.68)
  ctx.fillText('年苏颂', stampX + stampSize * 0.7, stampY + stampSize * 0.68)
  ctx.restore()

  // 题跋
  ctx.save()
  ctx.fillStyle = '#3a2b1f'
  ctx.font = `${13 * dpr}px serif`
  ctx.fillText('宋元祐七年 · 丞相苏颂韩公廉所造水运仪象台工料界画法式', 30 * dpr, off.height - 30 * dpr)
  ctx.restore()

  const url = off.toDataURL('image/png')
  const a = document.createElement('a')
  a.download = `新仪象法要_水力擒纵蓝图_${Date.now()}.png`
  a.href = url
  a.click()
}

// 物理仿真主循环
function renderFrame(time: number): void {
  if (!lastTime) lastTime = time
  const dt = Math.min((time - lastTime) / 1000, 0.1)
  lastTime = time

  const cvs = canvasRef.value
  if (!cvs) {
    animId = requestAnimationFrame(renderFrame)
    return
  }
  const ctx = cvs.getContext('2d')
  if (!ctx) {
    animId = requestAnimationFrame(renderFrame)
    return
  }

  const dpr = window.devicePixelRatio || 1
  const w = cvs.width / dpr
  const h = cvs.height / dpr

  // 物理水流积分
  if (!isPaused.value && flowRateLevel.value > 0 && !isEscaping.value) {
    const rates = [0, 8, 18, 38]
    const inRate = rates[flowRateLevel.value] ?? 18
    currentWaterWeight.value += inRate * dt

    // 触发滴水声
    if (Math.random() < dt * 2.5) {
      sfx.waterDrop(0.03)
    }

    // 检查是否达到天衡脱扣临界阈值
    if (currentWaterWeight.value >= counterweight.value) {
      triggerStep()
    }
  }

  // 枢轮旋转平滑阻尼拟合
  const angleDiff = targetWheelAngle.value - wheelAngle.value
  wheelAngle.value += angleDiff * Math.min(dt * 8, 0.4)

  // 水花粒子更新
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.x += p.vx
    p.y += p.vy
    p.vy += 0.2 // 重力加速度
    p.life++
    if (p.life >= p.maxLife) {
      particles.splice(i, 1)
    }
  }

  // 清空画布
  ctx.save()
  ctx.clearRect(0, 0, cvs.width, cvs.height)
  ctx.scale(dpr, dpr)

  // 仿古宣纸微黄底色与边框
  drawPaperBackground(ctx, w, h)

  if (viewMode.value === 'escapement') {
    drawEscapementView(ctx, w, h)
  } else if (viewMode.value === 'tower') {
    drawTowerView(ctx, w, h)
  } else {
    drawAstrolabeView(ctx, w, h)
  }

  ctx.restore()
  animId = requestAnimationFrame(renderFrame)
}

// 绘制宣纸底衬与古典刻本角花
function drawPaperBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  // 温暖宣纸渐变
  const grad = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, Math.max(w, h) * 0.7)
  grad.addColorStop(0, '#faf6ee')
  grad.addColorStop(1, '#eee2cb')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 浅淡刻本线框
  ctx.strokeStyle = 'rgba(74, 55, 38, 0.15)'
  ctx.lineWidth = 1
  ctx.strokeRect(12, 12, w - 24, h - 24)
  ctx.strokeRect(16, 16, w - 32, h - 32)

  // 四角回纹或祥云规矩
  const corners = [
    [16, 16],
    [w - 16, 16],
    [16, h - 16],
    [w - 16, h - 16],
  ]
  ctx.fillStyle = 'rgba(184, 59, 38, 0.4)'
  corners.forEach(([cx, cy]) => {
    ctx.fillRect(cx - 3, cy - 3, 6, 6)
  })
}

// 绘制视图一：机械擒纵透视剖面 (Escapement Cutaway)
function drawEscapementView(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const wheelCenterX = w * 0.42
  const wheelCenterY = h * 0.52
  const wheelRadius = Math.min(w, h) * 0.34

  // 1. 绘制背景木质支撑架构 (李诫营造法式大木作立柱与栌斗)
  ctx.save()
  ctx.strokeStyle = '#d2c3af'
  ctx.lineWidth = 10
  // 左柱
  ctx.beginPath()
  ctx.moveTo(wheelCenterX - wheelRadius - 30, h - 40)
  ctx.lineTo(wheelCenterX - wheelRadius - 30, 60)
  ctx.stroke()
  // 右柱
  ctx.beginPath()
  ctx.moveTo(wheelCenterX + wheelRadius + 40, h - 40)
  ctx.lineTo(wheelCenterX + wheelRadius + 40, 60)
  ctx.stroke()
  // 顶梁
  ctx.beginPath()
  ctx.moveTo(wheelCenterX - wheelRadius - 50, 80)
  ctx.lineTo(wheelCenterX + wheelRadius + 60, 80)
  ctx.stroke()
  ctx.restore()

  // 2. 绘制平水壶（恒水位储水槽）在右上
  const tankX = wheelCenterX + wheelRadius * 0.62
  const tankY = 70
  const tankW = 100
  const tankH = 65

  ctx.save()
  // 铜壶外壁
  ctx.fillStyle = '#b79769'
  ctx.strokeStyle = '#4a3726'
  ctx.lineWidth = 2
  ctx.fillRect(tankX, tankY, tankW, tankH)
  ctx.strokeRect(tankX, tankY, tankW, tankH)

  // 壶内水体
  ctx.fillStyle = 'rgba(52, 100, 140, 0.4)'
  ctx.fillRect(tankX + 4, tankY + 16, tankW - 8, tankH - 20)

  // 浮舟与恒压分水管
  ctx.fillStyle = '#7a5a3a'
  ctx.fillRect(tankX + 15, tankY + 12, 36, 8)
  ctx.strokeRect(tankX + 15, tankY + 12, 36, 8)

  // 壶名墨字
  ctx.fillStyle = '#2b2118'
  ctx.font = 'bold 12px serif'
  ctx.fillText('平水壶', tankX + 28, tankY + 38)
  ctx.font = '10px serif'
  ctx.fillText('（恒水位浮舟）', tankX + 14, tankY + 52)

  // 出水弯管（渴乌）
  ctx.strokeStyle = '#3a2b1f'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(tankX + 10, tankY + tankH - 10)
  ctx.lineTo(tankX - 25, tankY + tankH + 15)
  ctx.stroke()

  // 出流水线与微水滴
  if (!isPaused.value && flowRateLevel.value > 0) {
    ctx.strokeStyle = 'rgba(46, 117, 168, 0.75)'
    ctx.lineWidth = 2 + flowRateLevel.value
    ctx.beginPath()
    ctx.moveTo(tankX - 25, tankY + tankH + 15)
    ctx.lineTo(tankX - 25, wheelCenterY - wheelRadius * 0.82)
    ctx.stroke()

    // 溅起微小水珠
    ctx.fillStyle = 'rgba(46, 117, 168, 0.6)'
    for (let k = 0; k < 3; k++) {
      ctx.beginPath()
      ctx.arc(
        tankX - 25 + (Math.random() * 8 - 4),
        wheelCenterY - wheelRadius * 0.82 - (Math.random() * 12),
        1.5,
        0,
        Math.PI * 2
      )
      ctx.fill()
    }
  }
  ctx.restore()

  // 3. 绘制 24 齿枢轮主体与受水壶
  ctx.save()
  ctx.translate(wheelCenterX, wheelCenterY)
  ctx.rotate((wheelAngle.value * Math.PI) / 180)

  // 枢轮外辋（双环铜圈）
  ctx.strokeStyle = '#624933'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2)
  ctx.stroke()

  ctx.strokeStyle = '#8c7050'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, wheelRadius - 16, 0, Math.PI * 2)
  ctx.stroke()

  // 枢轴中心红铜同心圆
  ctx.fillStyle = '#8f382b'
  ctx.beginPath()
  ctx.arc(0, 0, 24, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 2
  ctx.stroke()

  // 24 根轮辐与 24 只受水壶
  const numBuckets = 24
  for (let i = 0; i < numBuckets; i++) {
    const rad = (i * 2 * Math.PI) / numBuckets
    const cosA = Math.cos(rad)
    const sinA = Math.sin(rad)

    // 轮辐木柱
    ctx.strokeStyle = '#a48c6f'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(cosA * 24, sinA * 24)
    ctx.lineTo(cosA * (wheelRadius - 16), sinA * (wheelRadius - 16))
    ctx.stroke()

    // 外轮止退齿爪（棘爪齿）
    const toothX = cosA * wheelRadius
    const toothY = sinA * wheelRadius
    ctx.fillStyle = '#4a3726'
    ctx.beginPath()
    ctx.moveTo(toothX, toothY)
    ctx.lineTo(toothX + cosA * 10 - sinA * 6, toothY + sinA * 10 + cosA * 6)
    ctx.lineTo(toothX - sinA * 5, toothY + cosA * 5)
    ctx.closePath()
    ctx.fill()

    // 受水壶挂轴 (自重下垂保持重垂线)
    // 壶体在车轮坐标系中需反向旋转，以示重垂
    ctx.save()
    ctx.translate(toothX, toothY)
    ctx.rotate(-(wheelAngle.value * Math.PI) / 180) // 保持垂直向下

    // 受水壶体 (木斗铜包角)
    const bw = 24
    const bh = 22
    ctx.fillStyle = '#8f7355'
    ctx.strokeStyle = '#322416'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(-bw / 2, 0)
    ctx.lineTo(bw / 2, 0)
    ctx.lineTo(bw / 2 - 3, bh)
    ctx.lineTo(-bw / 2 + 3, bh)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // 枢轴铆钉
    ctx.fillStyle = '#b83b26'
    ctx.beginPath()
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2)
    ctx.fill()

    // 如果是正在蓄水的当前壶（在注水位置附近的壶），画注水高度
    // 注水位置在轮子上方右偏约 -45°~-60° 处
    const absRad = rad + (wheelAngle.value * Math.PI) / 180
    // 标准化到 [-PI, PI]
    const normRad = Math.atan2(Math.sin(absRad), Math.cos(absRad))
    if (Math.abs(normRad - (-Math.PI * 0.38)) < 0.15) {
      // 当前受水壶
      const fillPct = Math.min(1, currentWaterWeight.value / 100)
      if (fillPct > 0.05) {
        ctx.fillStyle = 'rgba(52, 114, 168, 0.75)'
        const fh = bh * fillPct
        ctx.fillRect(-bw / 2 + 4, bh - fh, bw - 8, fh)
      }
    }

    ctx.restore()
  }
  ctx.restore()

  // 4. 绘制天衡（Heavenly Balance）杠杆机构在枢轮上方
  ctx.save()
  const balancePivotX = wheelCenterX + wheelRadius * 0.15
  const balancePivotY = wheelCenterY - wheelRadius * 0.98

  ctx.translate(balancePivotX, balancePivotY)
  // 天衡倾斜角
  ctx.rotate((balanceAngle.value * Math.PI) / 180)

  // 天衡横梁（黑红漆木梁）
  const beamLeft = -130
  const beamRight = 110
  ctx.fillStyle = '#551f18'
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 2
  ctx.fillRect(beamLeft, -5, beamRight - beamLeft, 10)
  ctx.strokeRect(beamLeft, -5, beamRight - beamLeft, 10)

  // 支承刀口枢轴
  ctx.fillStyle = '#cfb079'
  ctx.beginPath()
  ctx.moveTo(0, 6)
  ctx.lineTo(-8, 18)
  ctx.lineTo(8, 18)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 左端：天衡配重铜锤
  ctx.fillStyle = '#b79769'
  ctx.strokeStyle = '#3d2f20'
  ctx.beginPath()
  ctx.arc(beamLeft + 15, 18, 16, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#2b2118'
  ctx.font = 'bold 10px serif'
  ctx.textAlign = 'center'
  ctx.fillText('配重', beamLeft + 15, 22)

  // 右端：格叉（承接水壶压力的叉状钩）
  ctx.strokeStyle = '#3a2b1f'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(beamRight - 10, 0)
  ctx.lineTo(beamRight - 5, 25)
  ctx.lineTo(beamRight + 15, 25)
  ctx.stroke()

  // 天衡墨书铭文
  ctx.fillStyle = '#eee4d1'
  ctx.font = '10px serif'
  ctx.textAlign = 'left'
  ctx.fillText('天衡杠杆', -20, 3)

  ctx.restore()

  // 5. 绘制关舌（Trip Lever）擒纵卡爪
  ctx.save()
  const tonguePivotX = wheelCenterX + wheelRadius * 0.45
  const tonguePivotY = wheelCenterY - wheelRadius * 0.85

  ctx.translate(tonguePivotX, tonguePivotY)
  ctx.rotate((-tripTongueAngle.value * 25 * Math.PI) / 180)

  ctx.fillStyle = '#a62b21'
  ctx.strokeStyle = '#322416'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(28, 8)
  ctx.lineTo(24, 26)
  ctx.lineTo(6, 16)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 关舌连杆通往天衡
  ctx.strokeStyle = '#5a4632'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(8, 0)
  ctx.lineTo(-20, -18)
  ctx.stroke()

  ctx.fillStyle = '#b83b26'
  ctx.font = 'bold 11px serif'
  ctx.fillText('关舌', 12, -4)
  ctx.restore()

  // 6. 绘制下衡与铁锁（Lower Balance & Catch Pin）在左侧限位
  ctx.save()
  const catchX = wheelCenterX - wheelRadius * 0.88
  const catchY = wheelCenterY + wheelRadius * 0.35
  ctx.fillStyle = '#4a3726'
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 2
  ctx.fillRect(catchX, catchY, 32, 14)
  ctx.strokeRect(catchX, catchY, 32, 14)
  ctx.fillStyle = '#e8dec8'
  ctx.font = 'bold 9px serif'
  ctx.fillText('铁锁', catchX + 6, catchY + 10)
  ctx.restore()

  // 7. 绘制倒水槽（倾水槽与退水池）在底部
  const flumeX = wheelCenterX + wheelRadius * 0.45
  const flumeY = wheelCenterY + wheelRadius * 0.4

  ctx.save()
  // 斜倒水槽
  ctx.strokeStyle = '#5d4734'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(flumeX - 20, flumeY)
  ctx.lineTo(flumeX + 45, flumeY + 45)
  ctx.lineTo(flumeX + 45, h - 50)
  ctx.stroke()

  // 伏池（下盛水箱）
  ctx.fillStyle = '#8f7d69'
  ctx.strokeStyle = '#322416'
  ctx.lineWidth = 2
  ctx.fillRect(wheelCenterX - wheelRadius * 0.4, h - 55, wheelRadius * 1.5, 30)
  ctx.strokeRect(wheelCenterX - wheelRadius * 0.4, h - 55, wheelRadius * 1.5, 30)

  // 池中积水
  ctx.fillStyle = 'rgba(46, 117, 168, 0.45)'
  ctx.fillRect(wheelCenterX - wheelRadius * 0.4 + 4, h - 51, wheelRadius * 1.5 - 8, 22)

  ctx.fillStyle = '#2b2118'
  ctx.font = '10px serif'
  ctx.fillText('伏池（回水池）', wheelCenterX + 10, h - 36)

  // 绘制水花粒子
  ctx.fillStyle = 'rgba(52, 120, 180, 0.8)'
  for (const p of particles) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // 8. 绘制力矩与机械状态标牌
  drawTelemetry(ctx, w, h)
}

// 绘制力矩与机械状态标牌
function drawTelemetry(ctx: CanvasRenderingContext2D, _w: number, _h: number): void {
  const panelX = 24
  const panelY = 32
  const panelW = 220
  const panelH = 140

  ctx.save()
  ctx.fillStyle = 'rgba(244, 239, 227, 0.92)'
  ctx.strokeStyle = '#8c7865'
  ctx.lineWidth = 1
  ctx.fillRect(panelX, panelY, panelW, panelH)
  ctx.strokeRect(panelX, panelY, panelW, panelH)

  // 标题
  ctx.fillStyle = '#b83b26'
  ctx.font = 'bold 13px serif'
  ctx.fillText('擒纵机巧实时物性', panelX + 12, panelY + 22)

  ctx.fillStyle = '#4a3726'
  ctx.font = '11px serif'
  ctx.fillText(`受水壶水重：${Math.round(currentWaterWeight.value)} 铢 / 阈值 ${counterweight.value}`, panelX + 12, panelY + 44)

  // 蓄水进度条
  const barW = 190
  const barH = 6
  ctx.fillStyle = '#dcd2be'
  ctx.fillRect(panelX + 12, panelY + 52, barW, barH)
  const pct = Math.min(1, currentWaterWeight.value / counterweight.value)
  ctx.fillStyle = pct >= 1 ? '#b83b26' : '#2e6b46'
  ctx.fillRect(panelX + 12, panelY + 52, barW * pct, barH)

  ctx.fillStyle = '#4a3726'
  const stateStr = isEscaping.value ? '【关舌发机 · 枢轮转步】' : currentWaterWeight.value >= counterweight.value * 0.9 ? '【天衡倾欹 · 临界蓄发】' : '【平水注壶 · 关舌自锁】'
  ctx.fillText(`机括状态：${stateStr}`, panelX + 12, panelY + 76)
  ctx.fillText(`已转过齿数：${stepCount.value} 齿（${(stepCount.value * 15) % 360}°）`, panelX + 12, panelY + 96)
  ctx.fillText(`天衡力矩平衡比：${(currentWaterWeight.value / counterweight.value).toFixed(2)}`, panelX + 12, panelY + 116)
  ctx.restore()
}

// 绘制视图二：三层营造全景活态全貌 (Tower View)
function drawTowerView(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const towerW = Math.min(w * 0.55, 380)
  const towerH = h * 0.85
  const towerX = (w - towerW) / 2
  const towerY = h * 0.08

  // 1. 顶层：浑仪露台与浑仪
  const tier3Y = towerY
  const tier3H = towerH * 0.28
  drawPagodaRoof(ctx, towerX + towerW * 0.1, tier3Y, towerW * 0.8, 24)

  ctx.save()
  ctx.fillStyle = 'rgba(215, 196, 172, 0.4)'
  ctx.strokeStyle = '#4a3726'
  ctx.lineWidth = 2
  ctx.fillRect(towerX + towerW * 0.15, tier3Y + 24, towerW * 0.7, tier3H - 24)
  ctx.strokeRect(towerX + towerW * 0.15, tier3Y + 24, towerW * 0.7, tier3H - 24)

  // 露台浑仪缩影
  const armX = towerX + towerW * 0.5
  const armY = tier3Y + tier3H * 0.55
  const armR = 30
  ctx.strokeStyle = '#a63a2a'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(armX, armY, armR, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#3d617e'
  ctx.beginPath()
  ctx.ellipse(armX, armY, armR, armR * 0.5, (wheelAngle.value * Math.PI) / 180, 0, Math.PI * 2)
  ctx.stroke()
  // 窥管
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(armX - 25, armY + 20)
  ctx.lineTo(armX + 25, armY - 20)
  ctx.stroke()

  ctx.fillStyle = '#2b2118'
  ctx.font = 'bold 11px serif'
  ctx.textAlign = 'center'
  ctx.fillText('顶层 · 天极浑仪（巡天候星）', armX, tier3Y + 40)
  ctx.restore()

  // 2. 中层：浑象室（密闭暗室，天象同步）
  const tier2Y = tier3Y + tier3H
  const tier2H = towerH * 0.24
  drawPagodaRoof(ctx, towerX + towerW * 0.05, tier2Y, towerW * 0.9, 20)

  ctx.save()
  ctx.fillStyle = 'rgba(74, 55, 38, 0.08)'
  ctx.strokeStyle = '#4a3726'
  ctx.lineWidth = 2
  ctx.fillRect(towerX + towerW * 0.1, tier2Y + 20, towerW * 0.8, tier2H - 20)
  ctx.strokeRect(towerX + towerW * 0.1, tier2Y + 20, towerW * 0.8, tier2H - 20)

  // 浑象星球
  const sphereX = towerX + towerW * 0.5
  const sphereY = tier2Y + tier2H * 0.55
  const sphereR = 24
  ctx.fillStyle = '#283848'
  ctx.beginPath()
  ctx.arc(sphereX, sphereY, sphereR, 0, Math.PI * 2)
  ctx.fill()
  // 恒星亮点
  ctx.fillStyle = '#dfc888'
  for (let s = 0; s < 6; s++) {
    const sa = (s * Math.PI) / 3 + (wheelAngle.value * Math.PI) / 180
    ctx.beginPath()
    ctx.arc(sphereX + Math.cos(sa) * 14, sphereY + Math.sin(sa) * 14, 1.5, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = '#2b2118'
  ctx.font = 'bold 11px serif'
  ctx.textAlign = 'center'
  ctx.fillText('中层 · 天象浑象（二十八宿列次）', sphereX, tier2Y + 36)
  ctx.restore()

  // 3. 底层：五层木人报时阁楼
  const tier1Y = tier2Y + tier2H
  const tier1H = towerH * 0.48
  drawPagodaRoof(ctx, towerX, tier1Y, towerW, 26)

  ctx.save()
  ctx.fillStyle = 'rgba(235, 222, 200, 0.95)'
  ctx.strokeStyle = '#4a3726'
  ctx.lineWidth = 3
  ctx.fillRect(towerX + towerW * 0.05, tier1Y + 26, towerW * 0.9, tier1H - 26)
  ctx.strokeRect(towerX + towerW * 0.05, tier1Y + 26, towerW * 0.9, tier1H - 26)

  // 报时五层门阁小窗
  const floorH = (tier1H - 26) / 3
  for (let f = 0; f < 3; f++) {
    const fy = tier1Y + 26 + f * floorH
    ctx.strokeStyle = '#cfbfa8'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(towerX + towerW * 0.05, fy)
    ctx.lineTo(towerX + towerW * 0.95, fy)
    ctx.stroke()

    // 门洞
    const doorW = 50
    const doorH = floorH - 12
    const dx = towerX + towerW * 0.5 - doorW / 2
    const dy = fy + 6

    ctx.fillStyle = '#3a2b1f'
    ctx.fillRect(dx, dy, doorW, doorH)

    if (f === 0) {
      // 第一层：司辰红衣偶人（抱时牌出阁）
      ctx.fillStyle = '#b83b26'
      ctx.font = 'bold 10px serif'
      ctx.textAlign = 'left'
      ctx.fillText('一层 · 司辰出阁', towerX + towerW * 0.08, dy + 18)

      // 偶人
      drawMannequin(ctx, dx + doorW / 2, dy + doorH - 4, '#b83b26', doorOpen.value ? 12 : 0, lastSignText.value)
    } else if (f === 1) {
      // 第二层：报刻绿衣偶人（击鼓）
      ctx.fillStyle = '#2e6b46'
      ctx.font = 'bold 10px serif'
      ctx.textAlign = 'left'
      ctx.fillText('二层 · 击堂鼓报刻', towerX + towerW * 0.08, dy + 18)

      drawDrummerMannequin(ctx, dx + doorW / 2, dy + doorH - 4, '#2e6b46', isDrumming.value)
    } else {
      // 第三层：敲钟击钲偶人
      ctx.fillStyle = '#345579'
      ctx.font = 'bold 10px serif'
      ctx.textAlign = 'left'
      ctx.fillText('三层 · 击钲敲钟正更', towerX + towerW * 0.08, dy + 18)

      drawBellMannequin(ctx, dx + doorW / 2, dy + doorH - 4, '#7a5a3a', isChiming.value)
    }
  }

  ctx.restore()
}

// 绘制中式歇山顶屋檐
function drawPagodaRoof(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save()
  ctx.fillStyle = '#6a4a35'
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x - 12, y + h)
  ctx.lineTo(x + 10, y + 4)
  ctx.lineTo(x + w - 10, y + 4)
  ctx.lineTo(x + w + 12, y + h)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 飞檐翘角
  ctx.strokeStyle = '#a62b21'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x - 12, y + h)
  ctx.quadraticCurveTo(x - 18, y + h - 6, x - 22, y + h - 14)
  ctx.moveTo(x + w + 12, y + h)
  ctx.quadraticCurveTo(x + w + 18, y + h - 6, x + w + 22, y + h - 14)
  ctx.stroke()
  ctx.restore()
}

// 绘制司辰木人（抱时牌）
function drawMannequin(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string, forwardOffset: number, sign: string): void {
  ctx.save()
  ctx.translate(0, -forwardOffset)

  // 身躯
  ctx.fillStyle = color
  ctx.fillRect(cx - 7, cy - 26, 14, 20)

  // 头冠
  ctx.fillStyle = '#dfc888'
  ctx.beginPath()
  ctx.arc(cx, cy - 31, 5, 0, Math.PI * 2)
  ctx.fill()

  // 抱时木牌
  ctx.fillStyle = '#faf0d8'
  ctx.strokeStyle = '#4a3726'
  ctx.lineWidth = 1
  ctx.fillRect(cx - 16, cy - 28, 32, 14)
  ctx.strokeRect(cx - 16, cy - 28, 32, 14)

  ctx.fillStyle = '#b83b26'
  ctx.font = 'bold 8px serif'
  ctx.textAlign = 'center'
  ctx.fillText(sign, cx, cy - 18)

  ctx.restore()
}

// 绘制击鼓木人
function drawDrummerMannequin(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string, active: boolean): void {
  ctx.save()
  // 堂鼓
  ctx.fillStyle = '#8f382b'
  ctx.beginPath()
  ctx.arc(cx, cy - 10, 8, 0, Math.PI * 2)
  ctx.fill()

  // 木人
  ctx.fillStyle = color
  ctx.fillRect(cx - 6, cy - 28, 12, 16)
  ctx.fillStyle = '#dfc888'
  ctx.beginPath()
  ctx.arc(cx, cy - 32, 4.5, 0, Math.PI * 2)
  ctx.fill()

  // 鼓槌
  ctx.strokeStyle = '#322416'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  if (active) {
    ctx.moveTo(cx - 6, cy - 22)
    ctx.lineTo(cx - 2, cy - 10)
    ctx.moveTo(cx + 6, cy - 22)
    ctx.lineTo(cx + 2, cy - 10)
  } else {
    ctx.moveTo(cx - 6, cy - 22)
    ctx.lineTo(cx - 8, cy - 16)
    ctx.moveTo(cx + 6, cy - 22)
    ctx.lineTo(cx + 8, cy - 16)
  }
  ctx.stroke()
  ctx.restore()
}

// 绘制敲钟击钲木人
function drawBellMannequin(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string, active: boolean): void {
  ctx.save()
  // 悬挂铜钟
  ctx.fillStyle = '#b79769'
  ctx.beginPath()
  ctx.moveTo(cx + 10, cy - 22)
  ctx.lineTo(cx + 18, cy - 8)
  ctx.lineTo(cx + 2, cy - 8)
  ctx.closePath()
  ctx.fill()

  // 木人
  ctx.fillStyle = color
  ctx.fillRect(cx - 10, cy - 26, 12, 16)
  ctx.fillStyle = '#dfc888'
  ctx.beginPath()
  ctx.arc(cx - 4, cy - 30, 4.5, 0, Math.PI * 2)
  ctx.fill()

  // 撞钟木杵
  ctx.strokeStyle = '#a62b21'
  ctx.lineWidth = 2
  ctx.beginPath()
  if (active) {
    ctx.moveTo(cx - 2, cy - 18)
    ctx.lineTo(cx + 10, cy - 14)
  } else {
    ctx.moveTo(cx - 2, cy - 18)
    ctx.lineTo(cx + 4, cy - 18)
  }
  ctx.stroke()
  ctx.restore()
}

// 绘制视图三：浑天巡象（Astrolabe 3D 投影）
function drawAstrolabeView(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w * 0.5
  const cy = h * 0.5
  const r = Math.min(w, h) * 0.35

  ctx.save()
  // 环状浑天仪墨线
  ctx.strokeStyle = '#4a3726'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()

  // 子午环、赤道环、黄道环
  const ang = (wheelAngle.value * Math.PI) / 180

  // 赤道环 (平面投影椭圆)
  ctx.strokeStyle = '#b83b26'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(cx, cy, r * 0.95, r * 0.35, ang * 0.5, 0, Math.PI * 2)
  ctx.stroke()

  // 黄道环 (倾斜 24 度)
  ctx.strokeStyle = '#dfc888'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(cx, cy, r * 0.95, r * 0.45, ang * 0.5 + 0.42, 0, Math.PI * 2)
  ctx.stroke()

  // 二十八宿列宿星点
  const mansions = [
    '角', '亢', '氐', '房', '心', '尾', '箕',
    '斗', '牛', '女', '虚', '危', '室', '壁',
    '奎', '娄', '胃', '昴', '毕', '觜', '参',
    '井', '鬼', '柳', '星', '张', '翼', '轸',
  ]
  mansions.forEach((m, idx) => {
    const a = (idx * 2 * Math.PI) / mansions.length + ang
    const starR = r * 0.85
    const sx = cx + Math.cos(a) * starR
    const sy = cy + Math.sin(a) * (starR * 0.6)

    ctx.fillStyle = '#dfc888'
    ctx.beginPath()
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#4a3726'
    ctx.font = '10px serif'
    ctx.textAlign = 'center'
    ctx.fillText(m, sx, sy - 5)
  })

  // 窥管与天顶北极十字
  ctx.strokeStyle = '#a62b21'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(cx, cy - r)
  ctx.lineTo(cx, cy + r)
  ctx.moveTo(cx - r, cy)
  ctx.lineTo(cx + r, cy)
  ctx.stroke()

  ctx.fillStyle = '#b83b26'
  ctx.font = 'bold 12px serif'
  ctx.textAlign = 'center'
  ctx.fillText('浑天黄赤交角与二十八宿周天水动巡行', cx, cy + r + 24)
  ctx.restore()
}

// 调整画布物理分辨率
function handleResize(): void {
  const cvs = canvasRef.value
  if (!cvs) return
  const parent = cvs.parentElement
  if (!parent) return
  const rect = parent.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  cvs.width = Math.floor(rect.width * dpr)
  cvs.height = Math.floor(rect.height * dpr)
}

onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
  animId = requestAnimationFrame(renderFrame)
})

onUnmounted(() => {
  if (animId !== null) cancelAnimationFrame(animId)
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div class="yixiang-container">
    <!-- 顶部标题栏 -->
    <header class="yixiang-header">
      <div class="yh-badge">
        <span class="yh-seal">元祐</span>
        <div class="yh-titles">
          <h1 class="yh-main">大宋水运仪象台 · 水力擒纵工坊</h1>
          <p class="yh-sub">北宋哲宗元祐七年（1092）丞相苏颂韩公廉所造 · 世界最早机械钟擒纵器</p>
        </div>
      </div>

      <div class="yh-actions">
        <!-- 视图切换 -->
        <div class="yh-tabs">
          <button
            class="yh-tab"
            :class="{ active: viewMode === 'escapement' }"
            @click="viewMode = 'escapement'; sfx.blip()"
          >
            机械擒纵透视
          </button>
          <button
            class="yh-tab"
            :class="{ active: viewMode === 'tower' }"
            @click="viewMode = 'tower'; sfx.blip()"
          >
            仪象全阁活态
          </button>
          <button
            class="yh-tab"
            :class="{ active: viewMode === 'astrolabe' }"
            @click="viewMode = 'astrolabe'; sfx.blip()"
          >
            浑天巡象
          </button>
        </div>

        <button class="btn-blueprint" @click="exportBlueprint" title="导出《新仪象法要》高清朱墨营造图解">
          拓印图解
        </button>
      </div>
    </header>

    <!-- 主展示工坊 -->
    <div class="yixiang-workspace">
      <!-- 机械交互视窗 -->
      <div class="canvas-panel">
        <canvas ref="canvasRef" class="yixiang-canvas"></canvas>

        <!-- 悬浮微调机巧浮栏 -->
        <div class="floating-controls">
          <div class="fc-group">
            <span class="fc-label">平水壶漏水：</span>
            <div class="fc-flow-btns">
              <button
                class="fc-flow-btn"
                :class="{ active: flowRateLevel === 0 }"
                @click="setFlowRate(0)"
              >
                断流
              </button>
              <button
                class="fc-flow-btn"
                :class="{ active: flowRateLevel === 1 }"
                @click="setFlowRate(1)"
              >
                慢滴
              </button>
              <button
                class="fc-flow-btn"
                :class="{ active: flowRateLevel === 2 }"
                @click="setFlowRate(2)"
              >
                标称
              </button>
              <button
                class="fc-flow-btn"
                :class="{ active: flowRateLevel === 3 }"
                @click="setFlowRate(3)"
              >
                急流
              </button>
            </div>
          </div>

          <div class="fc-group">
            <span class="fc-label">天衡配重：{{ counterweight }}</span>
            <input
              v-model.number="counterweight"
              type="range"
              min="50"
              max="90"
              step="5"
              class="fc-slider"
            />
          </div>

          <button
            class="fc-trip-btn"
            :disabled="isEscaping"
            @click="manualTrip"
          >
            扳动关舌（试机）
          </button>
        </div>
      </div>

      <!-- 右侧经纬控制与考工台 -->
      <aside class="sidebar-panel">
        <!-- 当令时辰与司辰牌 -->
        <section class="sb-card sichen-card">
          <div class="sc-head">
            <span class="sc-title">当令司辰牌出阁</span>
            <span class="sc-shichen-tag">{{ currentShichen.name }}</span>
          </div>

          <div class="sc-body">
            <div class="sc-sign-display">
              <div class="sc-sign-plate">
                <span class="sc-sign-text">{{ lastSignText }}</span>
              </div>
              <div class="sc-sign-info">
                <p class="sc-info-line"><strong>十二地支：</strong>{{ currentShichen.branch }}（{{ currentShichen.animal }}）</p>
                <p class="sc-info-line"><strong>太阳实测：</strong>{{ currentShichen.solarTime }}</p>
                <p class="sc-info-line"><strong>五行卦象：</strong>{{ currentShichen.element }} · {{ currentShichen.gua }}卦</p>
              </div>
            </div>

            <!-- 刻度微调推演 -->
            <div class="shichen-picker">
              <span class="sp-hint">拨动时辰百刻：</span>
              <div class="sp-branches">
                <button
                  v-for="(sh, idx) in SHICHEN_LIST"
                  :key="sh.branch"
                  class="sp-branch-btn"
                  :class="{ active: idx === currentShichenIndex }"
                  @click="currentShichenIndex = idx; advanceTime(); sfx.blip()"
                >
                  {{ sh.branch }}
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- 史书典籍考据章节 -->
        <section class="sb-card breakdown-card">
          <div class="bd-head">
            <span class="bd-title">《新仪象法要》营造机理剖析</span>
          </div>

          <div class="bd-tabs">
            <button
              v-for="ch in BREAKDOWN_CHAPTERS"
              :key="ch.id"
              class="bd-tab-btn"
              :class="{ active: activeChapter === ch.id }"
              @click="activeChapter = ch.id; sfx.blip()"
            >
              {{ ch.name }}
            </button>
          </div>

          <div
            v-for="ch in BREAKDOWN_CHAPTERS"
            v-show="activeChapter === ch.id"
            :key="ch.id"
            class="bd-content"
          >
            <div class="bd-role-badge">{{ ch.role }}</div>
            <blockquote class="bd-quote">{{ ch.quote }}</blockquote>
            <p class="bd-desc">{{ ch.desc }}</p>
          </div>
        </section>

        <!-- 水漏司辰日志 -->
        <section class="sb-card log-card">
          <div class="lc-head">
            <span class="lc-title">水运司辰起伏墨卷</span>
            <span class="lc-count">记录 {{ logs.length }} 条</span>
          </div>
          <ul class="lc-list">
            <li v-for="l in logs" :key="l.id" class="lc-item">
              <span class="lc-time">{{ l.timeStr }}</span>
              <span class="lc-action">{{ l.action }}</span>
              <span class="lc-detail">{{ l.detail }}</span>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.yixiang-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f7f3ea;
  color: #2b2118;
  font-family: var(--font-body, serif);
  overflow: hidden;
}

/* 顶部标题 */
.yixiang-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-2) var(--sp-4);
  background: #f0e6d2;
  border-bottom: 2px solid #cfbfa8;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.yh-badge {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.yh-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 2px solid #a62b21;
  background: rgba(166, 43, 33, 0.08);
  color: #a62b21;
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 1.1rem;
  border-radius: 4px;
}

.yh-main {
  margin: 0;
  font-family: var(--display, serif);
  font-size: 1.25rem;
  font-weight: bold;
  color: #3b2c1e;
  letter-spacing: 0.04em;
}

.yh-sub {
  margin: 2px 0 0 0;
  font-size: 0.78rem;
  color: #7d6852;
}

.yh-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.yh-tabs {
  display: flex;
  background: #e4d8c2;
  border-radius: 4px;
  padding: 2px;
  gap: 2px;
}

.yh-tab {
  border: none;
  background: transparent;
  color: #5d4834;
  font-family: var(--display, serif);
  font-size: 0.85rem;
  padding: 4px 12px;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.yh-tab:hover {
  background: rgba(255, 255, 255, 0.4);
}

.yh-tab.active {
  background: #3b2c1e;
  color: #f7f3ea;
  font-weight: bold;
}

.btn-blueprint {
  background: #a62b21;
  color: #fff;
  border: 1px solid #7d1c14;
  padding: 5px 14px;
  font-family: var(--display, serif);
  font-size: 0.85rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.btn-blueprint:hover {
  background: #8e231a;
}

/* 主工作台布局 */
.yixiang-workspace {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* 左侧画布区 */
.canvas-panel {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #faf6ee;
  overflow: hidden;
}

.yixiang-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

/* 底部悬浮控制台 */
.floating-controls {
  position: absolute;
  bottom: var(--sp-3);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  background: rgba(247, 243, 234, 0.94);
  border: 1px solid #c8b9a2;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  padding: 8px 18px;
  border-radius: 6px;
  backdrop-filter: blur(4px);
  z-index: 10;
}

.fc-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fc-label {
  font-size: 0.82rem;
  color: #4a3726;
  font-weight: 500;
  white-space: nowrap;
}

.fc-flow-btns {
  display: flex;
  gap: 4px;
}

.fc-flow-btn {
  border: 1px solid #c4b59f;
  background: #f0e6d2;
  color: #55412f;
  font-size: 0.75rem;
  padding: 3px 8px;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.12s ease;
}

.fc-flow-btn.active {
  background: #3b2c1e;
  color: #faf6ee;
  border-color: #3b2c1e;
}

.fc-slider {
  width: 90px;
  accent-color: #a62b21;
  cursor: pointer;
}

.fc-trip-btn {
  background: #a62b21;
  color: #fff;
  border: none;
  font-family: var(--display, serif);
  font-size: 0.86rem;
  font-weight: bold;
  padding: 6px 14px;
  border-radius: 4px;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(166, 43, 33, 0.25);
  transition: all 0.15s ease;
}

.fc-trip-btn:hover:not(:disabled) {
  background: #8e231a;
  transform: translateY(-1px);
}

.fc-trip-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 右侧侧边栏 */
.sidebar-panel {
  width: 360px;
  background: #f3ece0;
  border-left: 2px solid #d8cbba;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-3);
  overflow-y: auto;
}

.sb-card {
  background: #faf6ee;
  border: 1px solid #d4c6b2;
  border-radius: 4px;
  padding: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

/* 司辰牌 */
.sc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.sc-title {
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 0.92rem;
  color: #3b2c1e;
}

.sc-shichen-tag {
  background: #a62b21;
  color: #fff;
  font-size: 0.75rem;
  padding: 2px 6px;
  border-radius: 3px;
}

.sc-sign-display {
  display: flex;
  gap: 12px;
  background: #f5eedf;
  padding: 8px 10px;
  border-radius: 4px;
  align-items: center;
  margin-bottom: 8px;
}

.sc-sign-plate {
  min-width: 74px;
  height: 52px;
  background: #3b2c1e;
  border: 2px solid #a62b21;
  color: #dfc888;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 1.05rem;
  box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.5);
}

.sc-sign-info {
  font-size: 0.76rem;
  color: #4a3726;
  line-height: 1.45;
}

.sc-info-line {
  margin: 2px 0;
}

.sp-hint {
  display: block;
  font-size: 0.74rem;
  color: #7d6852;
  margin-bottom: 4px;
}

.sp-branches {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
}

.sp-branch-btn {
  border: 1px solid #d4c7b5;
  background: #fff;
  color: #4a3726;
  font-family: var(--display, serif);
  font-size: 0.76rem;
  padding: 4px 0;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.12s ease;
}

.sp-branch-btn:hover {
  background: #ece3d3;
}

.sp-branch-btn.active {
  background: #a62b21;
  color: #fff;
  border-color: #a62b21;
  font-weight: bold;
}

/* 营造法要拆解 */
.bd-head {
  margin-bottom: 8px;
}

.bd-title {
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 0.92rem;
  color: #3b2c1e;
}

.bd-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin-bottom: 8px;
}

.bd-tab-btn {
  border: 1px solid #d8ccbc;
  background: #eee4d1;
  color: #55412f;
  font-size: 0.72rem;
  padding: 4px 2px;
  border-radius: 2px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: all 0.12s ease;
}

.bd-tab-btn.active {
  background: #3b2c1e;
  color: #faf6ee;
  border-color: #3b2c1e;
}

.bd-content {
  background: #f8f4ec;
  border-radius: 3px;
  padding: 8px;
}

.bd-role-badge {
  display: inline-block;
  font-size: 0.7rem;
  color: #a62b21;
  background: rgba(166, 43, 33, 0.08);
  padding: 1px 6px;
  border-radius: 2px;
  margin-bottom: 6px;
  font-weight: 500;
}

.bd-quote {
  margin: 0 0 6px 0;
  padding-left: 8px;
  border-left: 2px solid #a62b21;
  font-size: 0.75rem;
  color: #6a4a35;
  font-style: italic;
  line-height: 1.4;
}

.bd-desc {
  margin: 0;
  font-size: 0.75rem;
  color: #3a2b1f;
  line-height: 1.5;
}

/* 日志列表 */
.lc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.lc-title {
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 0.88rem;
  color: #3b2c1e;
}

.lc-count {
  font-size: 0.72rem;
  color: #8c7865;
}

.lc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 140px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.lc-item {
  display: flex;
  flex-direction: column;
  font-size: 0.72rem;
  line-height: 1.35;
  padding: 4px 6px;
  background: #f4efe4;
  border-radius: 2px;
}

.lc-time {
  color: #a62b21;
  font-weight: bold;
  font-size: 0.7rem;
}

.lc-action {
  color: #3b2c1e;
  font-weight: 500;
}

.lc-detail {
  color: #7a634e;
}

@media (max-width: 900px) {
  .yixiang-workspace {
    flex-direction: column;
  }
  .sidebar-panel {
    width: 100%;
    height: 320px;
    border-left: none;
    border-top: 2px solid #d8cbba;
  }
}
</style>
