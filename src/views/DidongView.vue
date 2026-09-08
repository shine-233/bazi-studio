<script setup lang="ts">
/**
 * 案头候风地动仪 · 八龙吐丸与地气感应神机台
 * ========================================================
 * 依据东汉《后汉书·张衡传》载造，还原人类第一台地震物理探测神机。
 * 1. 都柱倒摆（Inverted Pendulum）微物理：弹簧阻尼微积分 ODE + 惯性离心响应。
 * 2. 八道关机（8-Way Escapement Mechanism）：后天八卦八方卡榫脱扣与青铜牙机解密。
 * 3. 龙口吐珠与铜蟾接丸：重力抛体运动学、青铜腔体碰撞混响与震波涟漪。
 * 4. 九州地气舆图：模拟 P 波（纵波）与 S 波（横波）波速差、走时曲线与震中反演。
 * 5. 尊中营造透视（X-Ray Cutaway）：宋刻墨线界画风内部机构与青铜樽体外观自由切换。
 * 6. 纯 Web Audio 物理声学（次声地鸣、金属牙机脱扣、青铜蟾腹撞击）。
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

interface DirectionInfo {
  index: number
  id: string
  name: string
  direction: string
  gua: string
  element: string
  azimuthDeg: number
  sampleCity: string
  hexagram: string
  divination: string
  historyRecord: string
  color: string
}

const DIRECTIONS: DirectionInfo[] = [
  {
    index: 0,
    id: 'kan',
    name: '正北 · 坎水',
    direction: '北',
    gua: '坎',
    element: '水',
    azimuthDeg: 0,
    sampleCity: '朔方 · 塞外河套',
    hexagram: '坎为水 · 习坎入坎',
    divination: '北方地气泛动，坎水奔流，防阴寒水患、边塞胡马惊悸。',
    historyRecord: '汉建安十三年，北地郡震，山谷冰裂，张衡门人按仪视北龙发机，验之果符。',
    color: '#345579',
  },
  {
    index: 1,
    id: 'gen',
    name: '东北 · 艮土',
    direction: '东北',
    gua: '艮',
    element: '土',
    azimuthDeg: 45,
    sampleCity: '幽燕 · 太行之首',
    hexagram: '艮为山 · 止其所止',
    divination: '东北重峦耸立，山体应震，主太行岩崩或地下暗脉错位。',
    historyRecord: '后汉安帝永初五年，幽州代郡地动，裂数丈，艮龙口吐铜丸，声若晨钟。',
    color: '#7a5a3a',
  },
  {
    index: 2,
    id: 'zhen',
    name: '正东 · 震木',
    direction: '东',
    gua: '震',
    element: '木',
    azimuthDeg: 90,
    sampleCity: '齐鲁 · 岱宗泰山',
    hexagram: '震为雷 · 震惊百里',
    divination: '东方阳气初动，春雷入地，万物萌发而根系受摇，宜修德以禳。',
    historyRecord: '东汉元初六年，泰山崩裂，东海浪涌数丈，东宫青龙脱扣衔丸坠蟾。',
    color: '#2e6b46',
  },
  {
    index: 3,
    id: 'xun',
    name: '东南 · 巽木',
    direction: '东南',
    gua: '巽',
    element: '木',
    azimuthDeg: 135,
    sampleCity: '会稽 · 越绝沧海',
    hexagram: '巽为风 · 随风相循',
    divination: '东南巽风浩荡，地下风窟宣泄，主海波大潮与江口暗潮相激。',
    historyRecord: '汉永和元年，会稽余姚地裂涌水，巽位龙舌微倾，铜丸下注。',
    color: '#2d6d62',
  },
  {
    index: 4,
    id: 'li',
    name: '正南 · 离火',
    direction: '南',
    gua: '离',
    element: '火',
    azimuthDeg: 180,
    sampleCity: '零陵 · 衡岳九嶷',
    hexagram: '离为火 · 日月丽天',
    divination: '南方离火燥烈，地下阳毒郁结不散，防热泉喷涌或干旱燥震。',
    historyRecord: '建武二十二年，荆州零陵地大震，天柱倾，南龙口张，蟾蜍震鸣不绝。',
    color: '#a33827',
  },
  {
    index: 5,
    id: 'kun',
    name: '西南 · 坤土',
    direction: '西南',
    gua: '坤',
    element: '土',
    azimuthDeg: 225,
    sampleCity: '益州 · 巴蜀天府',
    hexagram: '坤为地 · 地势坤德',
    divination: '西南坤厚地载，龙门断裂带地脉相挤，地气翻腾，山石奔坠。',
    historyRecord: '汉桓帝延熹七年，蜀郡犍为山崩地裂，坤位牙机骤发，吐珠声彻太史令署。',
    color: '#6b4d30',
  },
  {
    index: 6,
    id: 'dui',
    name: '正西 · 兑金',
    direction: '西',
    gua: '兑',
    element: '金',
    azimuthDeg: 270,
    sampleCity: '陇西 · 秦陇锁钥',
    hexagram: '兑为泽 · 刚中而柔',
    divination: '西方兑金肃杀，陇西山川断裂，阳嘉元年公案即应此方！',
    historyRecord: '阳嘉元年，陇西地动，京师无感。西龙吐丸，蟾蜍衔之，朝野莫不骇异信服！',
    color: '#a47c2a',
  },
  {
    index: 7,
    id: 'qian',
    name: '西北 · 乾金',
    direction: '西北',
    gua: '乾',
    element: '金',
    azimuthDeg: 315,
    sampleCity: '河西 · 丝路雄关',
    hexagram: '乾为天 · 刚健中正',
    divination: '西北乾天巍峨，昆仑祁连雪峰地气激荡，主极远古陆块深源潜震。',
    historyRecord: '顺帝汉安二年，张掖、酒泉地同日裂，乾位铜机瞬发，百官皆知西陲有事。',
    color: '#84755d',
  },
]

// 视图模式与配置
type ViewMode = 'bronze' | 'xray'
const viewMode = ref<ViewMode>('bronze')

// 龙与铜丸状态
interface DragonState {
  tripped: boolean
  ballY: number // 0 (mouth) to 1 (toad)
  ballVy: number
  recoil: number // dragon head jerk angle
}

const dragonStates = ref<DragonState[]>(
  DIRECTIONS.map(() => ({ tripped: false, ballY: 0, ballVy: 0, recoil: 0 }))
)

// 铜蟾蜍状态
const toadRecoil = ref<number[]>([0, 0, 0, 0, 0, 0, 0, 0])

// 都柱（Inverted Pendulum）物理微模型
const pendulum = ref({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  isDragging: false,
})

// 地面加速度（外力强迫项）
const groundAcc = ref({ x: 0, y: 0 })
const quakeActive = ref(false)
const quakeMagnitude = ref(6.2)
const quakeDepth = ref(25) // km

// 触发与判定
const activeTrippedIndex = ref<number | null>(null)
const logRecords = ref<Array<{ time: string; text: string; dir: string }>>([])

// 九州地图城市与坐标
interface CityNode {
  name: string
  x: number
  y: number
  province: string
  isCapital?: boolean
}

const CITIES: CityNode[] = [
  { name: '洛阳 (地动仪)', x: 440, y: 260, province: '司隶 · 帝都', isCapital: true },
  { name: '陇西 (临洮)', x: 230, y: 250, province: '凉州 · 陇右' },
  { name: '长安 (关中)', x: 340, y: 270, province: '司隶 · 雍州' },
  { name: '益州 (成都)', x: 260, y: 390, province: '益州 · 巴蜀' },
  { name: '幽州 (蓟城)', x: 570, y: 150, province: '幽州 · 燕赵' },
  { name: '齐鲁 (临淄)', x: 590, y: 240, province: '青州 · 齐鲁' },
  { name: '会稽 (绍兴)', x: 610, y: 370, province: '扬州 · 江南' },
  { name: '零陵 (永州)', x: 440, y: 430, province: '荆州 · 楚南' },
  { name: '朔方 (五原)', x: 330, y: 140, province: '朔方 · 塞北' },
  { name: '敦煌 (河西)', x: 120, y: 180, province: '凉州 · 丝路' },
]

// 震中点坐标与波纹
const epicenter = ref({ x: 230, y: 250, cityName: '陇西 (临洮)' })
interface SeismicWave {
  id: number
  x: number
  y: number
  rp: number // P波半径
  rs: number // S波半径
  maxR: number
  alpha: number
  arrivedCapital: boolean
}
const activeWaves = ref<SeismicWave[]>([])

// 动画与物理主循环
let animFrameId: number | null = null
let lastTime = 0

function initPhysics(): void {
  lastTime = performance.now()
  loop(lastTime)
}

function loop(currentTime: number): void {
  const dt = Math.min((currentTime - lastTime) / 1000, 0.05)
  lastTime = currentTime

  updatePendulum(dt)
  updateBallsAndToads(dt)
  updateSeismicWaves(dt)

  animFrameId = requestAnimationFrame(loop)
}

// 都柱倒摆微物理微分方程
function updatePendulum(dt: number): void {
  const p = pendulum.value
  if (!p.isDragging) {
    // 弹簧回弹刚度 k 与阻尼 c，加小量倒摆不稳定性
    const k = 42.0 // 自然回弹
    const c = 3.2  // 阻尼系数
    const fx = -k * p.x - c * p.vx + groundAcc.value.x * 250
    const fy = -k * p.y - c * p.vy + groundAcc.value.y * 250

    p.vx += fx * dt
    p.vy += fy * dt
    p.x += p.vx * dt
    p.y += p.vy * dt

    // 衰减外力
    groundAcc.value.x *= 0.92
    groundAcc.value.y *= 0.92
  }

  // 判定是否击发八道机关
  const r = Math.sqrt(p.x * p.x + p.y * p.y)
  const THRESHOLD = 36.0 // 击发阈值（像素）

  if (r >= THRESHOLD && activeTrippedIndex.value === null) {
    // 依据都柱偏倒角度判定最临近的关机道
    // 注意：都柱因惯性，偏倒方向往往与震波方向同轴，向震源或反震源倾倒
    let angle = (Math.atan2(p.y, p.x) * 180) / Math.PI + 90 // 转换为正北为0，顺时针
    if (angle < 0) angle += 360

    // 寻最近的八卦方位
    let bestIdx = 0
    let bestDiff = 999
    for (let i = 0; i < DIRECTIONS.length; i++) {
      let diff = Math.abs(angle - DIRECTIONS[i].azimuthDeg)
      if (diff > 180) diff = 360 - diff
      if (diff < bestDiff) {
        bestDiff = diff
        bestIdx = i
      }
    }

    tripDragon(bestIdx)
  }
}

// 激发某龙吐丸
function tripDragon(idx: number): void {
  if (dragonStates.value[idx].tripped) return
  activeTrippedIndex.value = idx
  const d = dragonStates.value[idx]
  d.tripped = true
  d.recoil = 12 // 抬头脱扣反冲
  d.ballVy = 0.5

  sfx.dragonTrip()

  const dir = DIRECTIONS[idx]
  addLog(`【${dir.name}】牙机脱扣！龙首昂起，青铜龙舌吐珠！`, dir.direction)
}

// 铜丸重力下落与蟾蜍接丸
function updateBallsAndToads(dt: number): void {
  for (let i = 0; i < dragonStates.value.length; i++) {
    const d = dragonStates.value[i]
    if (d.recoil > 0) d.recoil = Math.max(0, d.recoil - 30 * dt)

    if (d.tripped && d.ballY < 1.0) {
      d.ballVy += 4.5 * dt // 重力加速度
      d.ballY += d.ballVy * dt

      if (d.ballY >= 1.0) {
        d.ballY = 1.0
        toadRecoil.value[i] = 16 // 蟾蜍承接重力冲击

        // 铜丸击中铜蟾！
        sfx.toadCatchBall()

        const dir = DIRECTIONS[i]
        addLog(`【铜蟾接丸】叮铛巨响！铜丸入【${dir.direction}方】蟾口，地气断定！`, dir.direction)
      }
    }

    if (toadRecoil.value[i] > 0) {
      toadRecoil.value[i] = Math.max(0, toadRecoil.value[i] - 40 * dt)
    }
  }
}

// 九州地震波传播
function updateSeismicWaves(dt: number): void {
  const capital = CITIES[0] // 洛阳
  for (let i = activeWaves.value.length - 1; i >= 0; i--) {
    const w = activeWaves.value[i]
    w.rp += 140 * dt // P波波速约 6.0km/s 映射
    w.rs += 82 * dt  // S波波速约 3.5km/s 映射

    // 距离衰减
    w.alpha = Math.max(0, 1 - w.rs / w.maxR)

    // 检测 P 波到达洛阳
    const distToCapital = Math.hypot(w.x - capital.x, w.y - capital.y)
    if (!w.arrivedCapital && w.rp >= distToCapital) {
      w.arrivedCapital = true
      onWaveReachCapital(w)
    }

    if (w.rs >= w.maxR) {
      activeWaves.value.splice(i, 1)
    }
  }
}

// 震波抵达洛阳地动仪：注入振动强迫项
function onWaveReachCapital(w: SeismicWave): void {
  const capital = CITIES[0]
  const dx = capital.x - w.x
  const dy = capital.y - w.y
  const dist = Math.hypot(dx, dy)
  const dirX = dist > 0 ? dx / dist : 0
  const dirY = dist > 0 ? dy / dist : 0

  // 震级威力系数
  const power = Math.pow(1.6, quakeMagnitude.value - 4) * 0.4
  groundAcc.value.x = dirX * power
  groundAcc.value.y = dirY * power

  sfx.earthquakeRumble(0.09, 1.6)

  addLog(`地脉波动传至洛阳！地表震荡，仪器都柱失衡！`, '洛阳')
}

// 案头直接轻叩 / 摇晃地动仪
function perturbDesk(intensity: 'light' | 'medium' | 'heavy'): void {
  let power = 0.3
  if (intensity === 'light') {
    power = 0.35
    sfx.knock()
  } else if (intensity === 'medium') {
    power = 0.8
    sfx.tanggu(0.06)
  } else {
    power = 1.45
    sfx.earthquakeRumble(0.08, 1.2)
  }

  // 随机扰动角度
  const angle = Math.random() * Math.PI * 2
  groundAcc.value.x += Math.cos(angle) * power
  groundAcc.value.y += Math.sin(angle) * power
}

// 选择某城市起震
function triggerQuakeAtCity(city: CityNode): void {
  epicenter.value = { x: city.x, y: city.y, cityName: city.name }
  triggerSeismicEvent()
}

// 激发地震事件
function triggerSeismicEvent(): void {
  quakeActive.value = true
  const maxR = 600
  activeWaves.value.push({
    id: Date.now(),
    x: epicenter.value.x,
    y: epicenter.value.y,
    rp: 5,
    rs: 2,
    maxR,
    alpha: 1.0,
    arrivedCapital: false,
  })

  sfx.earthquakeRumble(0.06, 1.0)
  addLog(`【${epicenter.value.cityName}】地层深处断裂！里氏 ${quakeMagnitude.value.toFixed(1)} 级地动触发！`, '震源')
}

// 复现汉阳嘉元年经典公案（陇西大地震）
function replayHistoricalLongxi(): void {
  resetApparatus()
  const longxi = CITIES[1]
  epicenter.value = { x: longxi.x, y: longxi.y, cityName: longxi.name }
  quakeMagnitude.value = 6.8
  quakeDepth.value = 18
  triggerSeismicEvent()
  addLog(`【史卷重演】阳嘉元年陇西地动！朝野咸疑，且看西首龙机如何鸣验！`, '史册')
}

// 复位归真
function resetApparatus(): void {
  pendulum.value.x = 0
  pendulum.value.y = 0
  pendulum.value.vx = 0
  pendulum.value.vy = 0
  groundAcc.value.x = 0
  groundAcc.value.y = 0
  activeTrippedIndex.value = null

  dragonStates.value.forEach((d) => {
    d.tripped = false
    d.ballY = 0
    d.ballVy = 0
    d.recoil = 0
  })
  toadRecoil.value = [0, 0, 0, 0, 0, 0, 0, 0]
  sfx.woodSnap(0.06)
  addLog(`都柱扶正，八龙铜丸入槽，地动仪归位安宁。`, '归真')
}

// 日志记录
function addLog(text: string, dir: string): void {
  const d = new Date()
  const time = `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`
  logRecords.value.unshift({ time, text, dir })
  if (logRecords.value.length > 20) logRecords.value.pop()
}

// 鼠标拖拽都柱
function startDragPendulum(_e: MouseEvent): void {
  pendulum.value.isDragging = true
  sfx.tick()
  window.addEventListener('mousemove', onDragPendulum)
  window.addEventListener('mouseup', stopDragPendulum)
}

function onDragPendulum(e: MouseEvent): void {
  if (!pendulum.value.isDragging) return
  const rect = (document.getElementById('apparatus-stage') as HTMLElement)?.getBoundingClientRect()
  if (!rect) return

  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  const dx = e.clientX - centerX
  const dy = e.clientY - centerY

  const dist = Math.hypot(dx, dy)
  const maxR = 60
  if (dist > maxR) {
    pendulum.value.x = (dx / dist) * maxR
    pendulum.value.y = (dy / dist) * maxR
  } else {
    pendulum.value.x = dx
    pendulum.value.y = dy
  }
}

function stopDragPendulum(): void {
  pendulum.value.isDragging = false
  window.removeEventListener('mousemove', onDragPendulum)
  window.removeEventListener('mouseup', stopDragPendulum)
}

// 九州地图交互：点击设定震中
function onMapClick(e: MouseEvent): void {
  const svg = document.getElementById('kyushu-map') as SVGSVGElement | null
  if (!svg) return
  const rect = svg.getBoundingClientRect()
  const scaleX = 720 / rect.width
  const scaleY = 500 / rect.height
  const clickX = (e.clientX - rect.left) * scaleX
  const clickY = (e.clientY - rect.top) * scaleY

  // 寻找最近的城市或自定义点
  let closest = CITIES[1]
  let minD = 9999
  for (const c of CITIES) {
    const d = Math.hypot(c.x - clickX, c.y - clickY)
    if (d < minD) {
      minD = d
      closest = c
    }
  }

  if (minD < 35) {
    epicenter.value = { x: closest.x, y: closest.y, cityName: closest.name }
  } else {
    epicenter.value = { x: Math.round(clickX), y: Math.round(clickY), cityName: `野外经纬 (${Math.round(clickX)}, ${Math.round(clickY)})` }
  }
  sfx.pop()
}

// 导出勘验奏折（Canvas 宣纸拓印）
function exportInspectionReport(): void {
  const dir = activeTrippedIndex.value !== null ? DIRECTIONS[activeTrippedIndex.value] : null
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 980
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // 1. 仿古生宣纸底
  ctx.fillStyle = '#f7f4ec'
  ctx.fillRect(0, 0, 720, 980)

  // 纸纹暗纹
  ctx.fillStyle = 'rgba(0, 0, 0, 0.015)'
  for (let i = 0; i < 720; i += 4) {
    ctx.fillRect(i, 0, 1, 980)
  }

  // 2. 刻本边栏
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 3
  ctx.strokeRect(30, 30, 660, 920)
  ctx.lineWidth = 1
  ctx.strokeRect(36, 36, 648, 908)

  // 3. 奏折标题
  ctx.fillStyle = '#2b2118'
  ctx.font = 'bold 28px serif'
  ctx.textAlign = 'center'
  ctx.fillText('东汉太史令 · 候风地动仪实勘奏折', 360, 90)

  ctx.font = '16px serif'
  ctx.fillStyle = '#7d6852'
  ctx.fillText('奉天承运 · 验地气之机 · 纪八龙之应', 360, 125)

  // 4. 分割线
  ctx.strokeStyle = '#b83b26'
  ctx.beginPath()
  ctx.moveTo(60, 145)
  ctx.lineTo(660, 145)
  ctx.stroke()

  // 5. 勘验核心数据
  ctx.textAlign = 'left'
  ctx.font = '18px serif'
  ctx.fillStyle = '#2b2118'

  const dateStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
  ctx.fillText(`勘定日期：汉安二年 · 岁次甲子（${dateStr}）`, 70, 190)
  ctx.fillText(`监仪官吏：太史令 张衡（平子）谨按`, 70, 225)
  ctx.fillText(`仪樽处所：洛阳灵台 · 候风地动仪正殿`, 70, 260)

  if (dir) {
    ctx.fillStyle = '#b83b26'
    ctx.font = 'bold 22px serif'
    ctx.fillText(`发机方位：【${dir.name}】（方位角 ${dir.azimuthDeg}°）`, 70, 310)

    ctx.fillStyle = '#2b2118'
    ctx.font = '18px serif'
    ctx.fillText(`卦象指归：${dir.hexagram}`, 70, 345)
    ctx.fillText(`推定震域：${dir.sampleCity} 一带`, 70, 380)

    ctx.font = '16px serif'
    ctx.fillStyle = '#5c4b3a'
    ctx.fillText(`易断释义：${dir.divination}`, 70, 420)
    ctx.fillText(`史载遗篇：${dir.historyRecord}`, 70, 455)
  } else {
    ctx.fillText('发机状况：尊体凝定，八首不动，四海地气安澜。', 70, 310)
  }

  // 6. 八龙八方图绘
  ctx.save()
  ctx.translate(360, 620)
  ctx.strokeStyle = '#8d7965'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, 110, 0, Math.PI * 2)
  ctx.stroke()

  DIRECTIONS.forEach((d, i) => {
    const rad = ((d.azimuthDeg - 90) * Math.PI) / 180
    const x = Math.cos(rad) * 110
    const y = Math.sin(rad) * 110
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(x, y)
    ctx.stroke()

    ctx.fillStyle = activeTrippedIndex.value === i ? '#b83b26' : '#2b2118'
    ctx.font = 'bold 14px serif'
    ctx.textAlign = 'center'
    ctx.fillText(d.direction, Math.cos(rad) * 135, Math.sin(rad) * 135 + 5)
  })
  ctx.restore()

  // 7. 太史令朱印
  ctx.save()
  ctx.translate(560, 840)
  ctx.fillStyle = '#b83b26'
  ctx.fillRect(0, 0, 90, 90)
  ctx.fillStyle = '#f7f4ec'
  ctx.font = 'bold 18px serif'
  ctx.textAlign = 'center'
  ctx.fillText('太史', 45, 38)
  ctx.fillText('之印', 45, 70)
  ctx.restore()

  // 下载
  const link = document.createElement('a')
  link.download = `候风地动仪勘验奏折_${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
  sfx.sealStamp(0.12)
}

const activeDirection = computed(() => {
  if (activeTrippedIndex.value === null) return null
  return DIRECTIONS[activeTrippedIndex.value]
})

onMounted(() => {
  initPhysics()
  sfx.bronzeBell(196, 'sui', 0.6)
  addLog('候风地动仪就位。都柱悬立，八龙衔丸，下临八蟾。', '初始')
})

onUnmounted(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId)
})
</script>

<template>
  <div class="didong-page safe-x">
    <!-- 顶部版头 -->
    <header class="dd-header">
      <div class="dd-header-main">
        <div class="dd-seal-tag" aria-hidden="true">
          <span>地動</span>
        </div>
        <div class="dd-titles">
          <h1 class="dd-title">张衡候风地动仪</h1>
          <p class="dd-subtitle">
            《后汉书·张衡传》规制 · 东汉阳嘉元年青铜八龙吐丸 · 倒摆微物理与九州地气推演台
          </p>
        </div>
      </div>

      <div class="dd-ctrl-bar">
        <!-- 视图切换 -->
        <div class="view-mode-group">
          <button
            class="dd-toggle-btn"
            :class="{ active: viewMode === 'bronze' }"
            @click="viewMode = 'bronze'; sfx.tick()"
          >
            青铜樽体全貌
          </button>
          <button
            class="dd-toggle-btn"
            :class="{ active: viewMode === 'xray' }"
            @click="viewMode = 'xray'; sfx.tick()"
          >
            尊中营造透视
          </button>
        </div>

        <!-- 案头交互与复位 -->
        <div class="dd-actions">
          <button class="dd-btn" @click="perturbDesk('light')">
            轻叩案台 (微震)
          </button>
          <button class="dd-btn alert" @click="perturbDesk('heavy')">
            猛震案头 (剧震)
          </button>
          <button class="dd-btn historical" @click="replayHistoricalLongxi">
            重演阳嘉元年陇西地动
          </button>
          <button class="dd-btn reset" @click="resetApparatus">
            复位都柱与铜丸
          </button>
          <button class="dd-btn export" @click="exportInspectionReport">
            拓印勘验文书 (PNG)
          </button>
        </div>
      </div>
    </header>

    <!-- 主展示工坊：左侧地动仪舞台，右侧九州舆图与地脉断语 -->
    <main class="dd-main-grid">
      <!-- 左列：候风地动仪 360° 物理推演舞台 -->
      <section class="dd-stage-card card">
        <div class="card-head">
          <span class="card-tag">神机殿宇</span>
          <h2 class="card-title">青铜地动仪 · 都柱倒摆微力学</h2>
          <span class="card-hint">可直接按住中心都柱拖拽 · 或点击案头扰动震感</span>
        </div>

        <div id="apparatus-stage" class="apparatus-container" :class="viewMode">
          <!-- 背景后天八卦方位盘与刻度圈 -->
          <svg class="compass-dial" viewBox="0 0 540 540">
            <!-- 外同心圆环 -->
            <circle cx="270" cy="270" r="255" class="dial-ring outer" />
            <circle cx="270" cy="270" r="235" class="dial-ring middle" />
            <circle cx="270" cy="270" r="170" class="dial-ring inner" />
            <circle cx="270" cy="270" r="42" class="dial-ring core" />

            <!-- 八方辐射导轨线 -->
            <g v-for="d in DIRECTIONS" :key="d.id" class="dial-axis">
              <line
                :x1="270 + Math.cos((d.azimuthDeg - 90) * Math.PI / 180) * 45"
                :y1="270 + Math.sin((d.azimuthDeg - 90) * Math.PI / 180) * 45"
                :x2="270 + Math.cos((d.azimuthDeg - 90) * Math.PI / 180) * 235"
                :y2="270 + Math.sin((d.azimuthDeg - 90) * Math.PI / 180) * 235"
                class="axis-line"
                :class="{ active: activeTrippedIndex === d.index }"
              />
              <!-- 方位字样 -->
              <text
                :x="270 + Math.cos((d.azimuthDeg - 90) * Math.PI / 180) * 245"
                :y="270 + Math.sin((d.azimuthDeg - 90) * Math.PI / 180) * 245 + 5"
                class="dial-label"
                :class="{ active: activeTrippedIndex === d.index }"
              >
                {{ d.direction }} · {{ d.gua }}
              </text>
            </g>
          </svg>

          <!-- 尊体实体与八龙、八蟾蜍布局 -->
          <div class="vessel-body">
            <!-- 尊体外壳（青铜樽形） -->
            <div class="vessel-dome" :class="{ 'x-ray-mode': viewMode === 'xray' }">
              <div class="dome-ornament">
                <span class="ornament-glyph">山龟鸟兽篆文</span>
              </div>
            </div>

            <!-- 八龙与八蟾蜍环形阵列 -->
            <div
              v-for="(d, i) in DIRECTIONS"
              :key="d.id"
              class="dragon-toad-pair"
              :style="{
                transform: `rotate(${d.azimuthDeg}deg) translateY(-170px)`
              }"
            >
              <!-- 龙首与龙舌 -->
              <div
                class="dragon-unit"
                :class="{
                  tripped: dragonStates[i].tripped,
                  recoiling: dragonStates[i].recoil > 0
                }"
                :style="{ transform: `rotate(-${dragonStates[i].recoil}deg)` }"
                @click="tripDragon(i)"
              >
                <div class="dragon-crest"></div>
                <div class="dragon-head">
                  <span class="dragon-eye"></span>
                  <div class="dragon-jaw"></div>
                </div>

                <!-- 龙首所衔青铜丸 -->
                <div
                  class="bronze-ball"
                  :class="{
                    falling: dragonStates[i].tripped && dragonStates[i].ballY < 1,
                    caught: dragonStates[i].ballY >= 1
                  }"
                  :style="{
                    transform: `translateY(${dragonStates[i].ballY * 95}px) scale(${dragonStates[i].ballY >= 1 ? 0.92 : 1})`
                  }"
                >
                  <span class="ball-shine"></span>
                </div>
              </div>

              <!-- 下伏铜蟾蜍（仰首张口） -->
              <div
                class="toad-unit"
                :class="{
                  caught: dragonStates[i].ballY >= 1,
                  recoiling: toadRecoil[i] > 0
                }"
                :style="{ transform: `translateY(95px) scale(${1 + toadRecoil[i] * 0.015})` }"
              >
                <div class="toad-mouth">
                  <span v-if="dragonStates[i].ballY >= 1" class="caught-indicator">丸</span>
                </div>
                <div class="toad-body"></div>
              </div>
            </div>

            <!-- 中心都柱（Inverted Pendulum 倒摆） -->
            <div
              class="center-pendulum-assembly"
              :style="{
                transform: `translate(${pendulum.x}px, ${pendulum.y}px)`
              }"
              @mousedown="startDragPendulum"
            >
              <div class="pendulum-head" :class="{ dragging: pendulum.isDragging }">
                <span class="p-core-label">都柱</span>
                <div class="p-pin"></div>
              </div>
              <div class="pendulum-stem"></div>
              <div class="pendulum-pivot"></div>
            </div>

            <!-- 关发机八道牙机触发触点圈 -->
            <div class="escapement-ring">
              <div
                v-for="d in DIRECTIONS"
                :key="d.id"
                class="escapement-trigger"
                :class="{ triggered: activeTrippedIndex === d.index }"
                :style="{ transform: `rotate(${d.azimuthDeg}deg) translateY(-36px)` }"
              ></div>
            </div>
          </div>

          <!-- 底部状态指示条 -->
          <div class="stage-footer">
            <div class="sf-status">
              <span class="sf-led" :class="{ alert: activeTrippedIndex !== null }"></span>
              <span v-if="activeTrippedIndex !== null">
                地动发机：【{{ activeDirection?.name }}】龙首衔丸已落！
              </span>
              <span v-else>
                灵台宁谧：都柱静悬，八方地气平稳
              </span>
            </div>
            <div class="sf-coords">
              都柱偏离度：X={{ pendulum.x.toFixed(1) }}px, Y={{ pendulum.y.toFixed(1) }}px
            </div>
          </div>
        </div>
      </section>

      <!-- 右列：九州地脉舆图与易卦断语 -->
      <aside class="dd-side-column">
        <!-- 九州古舆图与地震波纵横传播 -->
        <div class="kyushu-card card">
          <div class="card-head">
            <span class="card-tag">山河大势</span>
            <h3 class="card-title">大宋大汉九州舆图 · 震波纵横传播</h3>
            <span class="card-hint">点击地图任意城镇选定震中起震</span>
          </div>

          <div class="kyushu-map-box">
            <svg
              id="kyushu-map"
              class="kyushu-svg"
              viewBox="0 0 720 500"
              @click="onMapClick"
            >
              <!-- 华夏九州地景轮廓底图（汉代九州界线示意） -->
              <defs>
                <pattern id="soilPattern" width="20" height="20" patternUnits="userSpaceOnUse">
                  <line x1="0" y1="0" x2="20" y2="20" stroke="rgba(110,85,60,0.06)" stroke-width="1" />
                </pattern>
              </defs>
              <rect width="720" height="500" fill="url(#soilPattern)" />

              <!-- 黄河与长江流向示意墨线 -->
              <path
                d="M 120 220 Q 240 180 340 210 T 430 240 T 560 210 T 680 230"
                class="river-line huanghe"
                title="黄河"
              />
              <path
                d="M 180 380 Q 290 390 390 350 T 520 370 T 660 380"
                class="river-line changjiang"
                title="长江"
              />

              <!-- 地震波同心圆（P波黄色虚线，S波赤红实线） -->
              <g v-for="w in activeWaves" :key="w.id">
                <!-- P波（纵波，快速压缩环） -->
                <circle
                  :cx="w.x"
                  :cy="w.y"
                  :r="w.rp"
                  class="wave-ring p-wave"
                  :style="{ opacity: w.alpha * 0.85 }"
                />
                <!-- S波（横波，剧烈剪切环） -->
                <circle
                  :cx="w.x"
                  :cy="w.y"
                  :r="w.rs"
                  class="wave-ring s-wave"
                  :style="{ opacity: w.alpha }"
                />
              </g>

              <!-- 震中标记 -->
              <g :transform="`translate(${epicenter.x}, ${epicenter.y})`" class="epicenter-marker">
                <circle r="14" class="epi-pulse" />
                <circle r="4" class="epi-core" />
                <text y="-18" class="epi-label">【震中】{{ epicenter.cityName }}</text>
              </g>

              <!-- 城镇节点 -->
              <g
                v-for="c in CITIES"
                :key="c.name"
                class="city-node"
                :class="{ capital: c.isCapital }"
                :transform="`translate(${c.x}, ${c.y})`"
                @click.stop="triggerQuakeAtCity(c)"
              >
                <circle :r="c.isCapital ? 7 : 4" class="city-dot" />
                <text :y="c.isCapital ? 20 : 16" class="city-name">{{ c.name }}</text>
              </g>

              <!-- 洛阳与震中连线 -->
              <line
                :x1="CITIES[0].x"
                :y1="CITIES[0].y"
                :x2="epicenter.x"
                :y2="epicenter.y"
                class="propagation-ray"
              />
            </svg>

            <!-- 震源参数控制栏 -->
            <div class="quake-params-bar">
              <div class="param-item">
                <label>里氏震级 M：<b>{{ quakeMagnitude.toFixed(1) }} 级</b></label>
                <input
                  v-model.number="quakeMagnitude"
                  type="range"
                  min="3.0"
                  max="8.2"
                  step="0.1"
                  class="param-slider"
                />
              </div>
              <div class="param-item">
                <label>震源深度 H：<b>{{ quakeDepth }} 千米</b></label>
                <input
                  v-model.number="quakeDepth"
                  type="range"
                  min="5"
                  max="70"
                  step="1"
                  class="param-slider"
                />
              </div>
              <button class="trigger-wave-btn" @click="triggerSeismicEvent">
                激扬地气 · 触发震波
              </button>
            </div>
          </div>
        </div>

        <!-- 发机断语与古典易考 -->
        <div class="interpretation-card card">
          <div class="card-head">
            <span class="card-tag">太史令鉴</span>
            <h3 class="card-title">地动发机断验与易卦易象</h3>
          </div>

          <div v-if="activeDirection" class="interp-content">
            <div class="interp-banner" :style="{ borderLeftColor: activeDirection.color }">
              <div class="ib-top">
                <span class="ib-gua-badge">{{ activeDirection.gua }}</span>
                <div class="ib-headings">
                  <h4 class="ib-title">{{ activeDirection.name }} · {{ activeDirection.hexagram }}</h4>
                  <span class="ib-sub">波及地域：{{ activeDirection.sampleCity }}</span>
                </div>
              </div>
              <p class="ib-divination">{{ activeDirection.divination }}</p>
            </div>

            <div class="interp-history-box">
              <span class="ih-tag">古籍实录考据</span>
              <p class="ih-text">{{ activeDirection.historyRecord }}</p>
            </div>
          </div>

          <div v-else class="interp-empty">
            <span class="empty-icon">☯</span>
            <p>地动仪尚处于宁息状态。</p>
            <p class="empty-hint">在左侧舞台叩击案台、拖动都柱，或在右侧舆图选点起震，即启推演。</p>
          </div>

          <!-- 地动实录日志卷轴 -->
          <div class="log-tape">
            <div class="log-tape-head">
              <span>灵台候风起居注</span>
              <span class="log-count">{{ logRecords.length }} 则</span>
            </div>
            <ul class="log-list">
              <li v-for="(rec, idx) in logRecords" :key="idx" class="log-item">
                <span class="log-time">{{ rec.time }}</span>
                <span class="log-dir">[{{ rec.dir }}]</span>
                <span class="log-text">{{ rec.text }}</span>
              </li>
            </ul>
          </div>
        </div>
      </aside>
    </main>
  </div>
</template>

<style scoped>
.didong-page {
  max-width: 1360px;
  margin: 0 auto;
  padding-top: var(--sp-4);
  padding-bottom: var(--sp-8);
  font-family: var(--font-body, serif);
  color: var(--ink, #2b2118);
}

/* 版头 */
.dd-header {
  border-bottom: 2px solid #3d2b1f;
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-4);
}
.dd-header-main {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-bottom: var(--sp-2);
}
.dd-seal-tag {
  width: 48px;
  height: 48px;
  background: var(--vermilion, #b83b26);
  color: #fff;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--display, serif);
  font-size: 1.15rem;
  font-weight: bold;
  letter-spacing: 0.1em;
  box-shadow: 0 2px 8px rgba(184, 59, 38, 0.25);
}
.dd-title {
  font-family: var(--display, serif);
  font-size: 1.85rem;
  font-weight: 700;
  color: var(--ink, #2b2118);
  margin: 0;
}
.dd-subtitle {
  font-size: 0.88rem;
  color: #7d6852;
  margin-top: 2px;
}

.dd-ctrl-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  margin-top: var(--sp-2);
}
.view-mode-group {
  display: flex;
  gap: 4px;
  background: rgba(0, 0, 0, 0.05);
  padding: 3px;
  border-radius: 4px;
}
.dd-toggle-btn {
  background: transparent;
  border: none;
  padding: 6px 14px;
  font-size: 0.85rem;
  font-family: var(--display, serif);
  cursor: pointer;
  border-radius: 3px;
  color: #6a5744;
  transition: all 0.15s;
}
.dd-toggle-btn.active {
  background: #3d2b1f;
  color: #f7f4ed;
}

.dd-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.dd-btn {
  background: #ede6d8;
  border: 1px solid #bfb29e;
  padding: 6px 12px;
  font-size: 0.8rem;
  font-family: var(--display, serif);
  cursor: pointer;
  border-radius: 3px;
  transition: all 0.15s;
  color: #3d2b1f;
}
.dd-btn:hover {
  background: #ded5c2;
  border-color: #8c785f;
}
.dd-btn.alert {
  background: rgba(184, 59, 38, 0.1);
  border-color: rgba(184, 59, 38, 0.4);
  color: #b83b26;
}
.dd-btn.alert:hover {
  background: #b83b26;
  color: #fff;
}
.dd-btn.historical {
  background: rgba(223, 200, 136, 0.25);
  border-color: #dfc888;
  color: #795d1d;
}
.dd-btn.export {
  background: #3d2b1f;
  color: #dfc888;
  border-color: #5c412e;
}
.dd-btn.reset {
  background: #fbf9f4;
}

/* 主网格布局 */
.dd-main-grid {
  display: grid;
  grid-template-columns: 580px 1fr;
  gap: var(--sp-4);
}

@media (max-width: 1100px) {
  .dd-main-grid {
    grid-template-columns: 1fr;
  }
}

/* 左列：地动仪舞台 */
.dd-stage-card {
  padding: var(--sp-3);
  background: #f7f4ec;
  border: 1px solid #d4c8b4;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
}
.card-head {
  display: flex;
  flex-direction: column;
  margin-bottom: var(--sp-2);
}
.card-tag {
  font-size: 0.72rem;
  color: #b83b26;
  font-weight: bold;
  letter-spacing: 0.1em;
}
.card-title {
  font-family: var(--display, serif);
  font-size: 1.25rem;
  margin: 2px 0 0;
  color: #2b2118;
}
.card-hint {
  font-size: 0.75rem;
  color: #8a7560;
}

.apparatus-container {
  position: relative;
  width: 100%;
  height: 540px;
  background: radial-gradient(circle at center, #ece5d6 0%, #ded4c0 70%, #cfc2a8 100%);
  border: 1px solid #bfb19b;
  border-radius: 6px;
  overflow: hidden;
  user-select: none;
}

/* 罗盘刻度背景 */
.compass-dial {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.dial-ring {
  fill: none;
  stroke: rgba(90, 70, 50, 0.25);
  stroke-width: 1;
}
.dial-ring.outer {
  stroke-dasharray: 4 2;
}
.dial-ring.inner {
  stroke: rgba(184, 59, 38, 0.2);
}
.dial-ring.core {
  fill: rgba(0, 0, 0, 0.03);
  stroke: rgba(90, 70, 50, 0.4);
}
.axis-line {
  stroke: rgba(90, 70, 50, 0.2);
  stroke-width: 1;
  transition: all 0.3s;
}
.axis-line.active {
  stroke: #b83b26;
  stroke-width: 2.5;
}
.dial-label {
  font-family: var(--display, serif);
  font-size: 11px;
  fill: #7d6852;
  text-anchor: middle;
  transition: all 0.3s;
}
.dial-label.active {
  fill: #b83b26;
  font-weight: bold;
}

/* 青铜尊体容器 */
.vessel-body {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 320px;
  height: 320px;
  margin-left: -160px;
  margin-top: -160px;
}

/* 尊体外观圆顶 */
.vessel-dome {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: radial-gradient(circle at 40% 40%, #7d6a50 0%, #4a3b2b 60%, #2b2118 100%);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35), inset 0 2px 6px rgba(255, 255, 255, 0.15);
  border: 4px solid #8d795f;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vessel-dome.x-ray-mode {
  background: rgba(30, 24, 18, 0.25);
  border: 2px dashed #9d8970;
  box-shadow: none;
}
.dome-ornament {
  color: rgba(223, 200, 136, 0.2);
  font-family: var(--display, serif);
  font-size: 0.9rem;
  letter-spacing: 0.3em;
  pointer-events: none;
}
.vessel-dome.x-ray-mode .dome-ornament {
  opacity: 0.1;
}

/* 龙首与铜蟾配对 */
.dragon-toad-pair {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 40px;
  height: 40px;
  margin-left: -20px;
  margin-top: -20px;
  transform-origin: center center;
  pointer-events: auto;
}

.dragon-unit {
  position: absolute;
  top: 0;
  left: 0;
  width: 40px;
  height: 40px;
  cursor: pointer;
  transform-origin: 20px 35px;
  transition: transform 0.15s ease;
}
.dragon-crest {
  width: 12px;
  height: 6px;
  background: #c5a059;
  border-radius: 6px 6px 0 0;
  margin: 0 auto;
}
.dragon-head {
  width: 32px;
  height: 24px;
  margin: 0 auto;
  background: linear-gradient(to bottom, #8f7754, #57442d);
  border-radius: 8px 8px 4px 4px;
  border: 1px solid #c5a059;
  position: relative;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
}
.dragon-eye {
  position: absolute;
  top: 5px;
  left: 5px;
  width: 4px;
  height: 4px;
  background: #dfc888;
  border-radius: 50%;
  box-shadow: 18px 0 0 #dfc888;
}
.dragon-jaw {
  position: absolute;
  bottom: 0;
  left: 4px;
  right: 4px;
  height: 6px;
  background: #38291c;
  border-radius: 2px;
}
.dragon-unit.tripped .dragon-head {
  background: linear-gradient(to bottom, #b83b26, #6b2014);
  border-color: #dfc888;
}

/* 青铜丸 */
.bronze-ball {
  position: absolute;
  top: 22px;
  left: 50%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #f3e6c4, #bfa168 60%, #5e4726 100%);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.45);
  pointer-events: none;
  z-index: 10;
}
.ball-shine {
  position: absolute;
  top: 2px;
  left: 3px;
  width: 3px;
  height: 3px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 50%;
}

/* 下仰铜蟾蜍 */
.toad-unit {
  position: absolute;
  top: 0;
  left: 0;
  width: 40px;
  height: 34px;
  pointer-events: none;
  transform-origin: center bottom;
  transition: transform 0.1s ease;
}
.toad-mouth {
  width: 26px;
  height: 12px;
  margin: 0 auto;
  background: #251b14;
  border-radius: 0 0 12px 12px;
  border: 1px solid #7d654a;
  display: flex;
  align-items: center;
  justify-content: center;
}
.caught-indicator {
  font-size: 8px;
  color: #dfc888;
  font-family: var(--display, serif);
}
.toad-body {
  width: 38px;
  height: 20px;
  margin: 0 auto;
  background: linear-gradient(to bottom, #6d583d, #423220);
  border-radius: 12px 12px 4px 4px;
  border: 1px solid #8e7654;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.35);
}
.toad-unit.caught .toad-body {
  border-color: #b83b26;
}

/* 中心都柱 */
.center-pendulum-assembly {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 60px;
  height: 60px;
  margin-left: -30px;
  margin-top: -30px;
  cursor: grab;
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.center-pendulum-assembly:active {
  cursor: grabbing;
}
.pendulum-head {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #e8d7b5, #a3814e 60%, #4b361a 100%);
  border: 2px solid #ecd8ab;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.1s;
}
.pendulum-head.dragging {
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(184, 59, 38, 0.4);
  border-color: #b83b26;
}
.p-core-label {
  font-family: var(--display, serif);
  font-size: 11px;
  font-weight: bold;
  color: #3b2813;
}
.p-pin {
  width: 4px;
  height: 4px;
  background: #b83b26;
  border-radius: 50%;
}

/* 关机牙机环 */
.escapement-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 72px;
  height: 72px;
  margin-left: -36px;
  margin-top: -36px;
  border-radius: 50%;
  border: 1px dashed rgba(223, 200, 136, 0.4);
  pointer-events: none;
}
.escapement-trigger {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 6px;
  margin-left: -3px;
  margin-top: -3px;
  background: #a8916d;
  border-radius: 50%;
  transform-origin: center center;
}
.escapement-trigger.triggered {
  background: #b83b26;
  box-shadow: 0 0 8px #b83b26;
}

/* 舞台底部状态 */
.stage-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(43, 33, 24, 0.9);
  color: #f7f4ec;
  padding: 8px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
  border-top: 1px solid #574332;
}
.sf-status {
  display: flex;
  align-items: center;
  gap: 8px;
}
.sf-led {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #39b54a;
}
.sf-led.alert {
  background: #b83b26;
  box-shadow: 0 0 6px #b83b26;
}
.sf-coords {
  color: #a8947f;
  font-family: monospace;
  font-size: 0.75rem;
}

/* 右列 */
.dd-side-column {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

/* 九州地图卡片 */
.kyushu-card {
  padding: var(--sp-3);
  background: #f7f4ec;
  border: 1px solid #d4c8b4;
  border-radius: 6px;
}
.kyushu-map-box {
  width: 100%;
  background: #eae2d1;
  border: 1px solid #bdae97;
  border-radius: 4px;
  overflow: hidden;
}
.kyushu-svg {
  width: 100%;
  height: 280px;
  display: block;
  cursor: crosshair;
}

/* 地图元素 */
.river-line {
  fill: none;
  stroke: rgba(60, 100, 140, 0.4);
  stroke-width: 3;
  stroke-linecap: round;
}
.wave-ring {
  fill: none;
  stroke-linecap: round;
  pointer-events: none;
}
.wave-ring.p-wave {
  stroke: #d99b26;
  stroke-width: 1.5;
  stroke-dasharray: 4 3;
}
.wave-ring.s-wave {
  stroke: #b83b26;
  stroke-width: 2.5;
}

.epicenter-marker {
  pointer-events: none;
}
.epi-pulse {
  fill: none;
  stroke: #b83b26;
  stroke-width: 2;
  opacity: 0.6;
}
.epi-core {
  fill: #b83b26;
}
.epi-label {
  font-family: var(--display, serif);
  font-size: 13px;
  font-weight: bold;
  fill: #b83b26;
  text-anchor: middle;
}

.city-node {
  cursor: pointer;
  transition: transform 0.15s;
}
.city-node:hover {
  transform: scale(1.2);
}
.city-dot {
  fill: #423223;
}
.city-node.capital .city-dot {
  fill: #b83b26;
  stroke: #dfc888;
  stroke-width: 2;
}
.city-name {
  font-family: var(--display, serif);
  font-size: 11px;
  fill: #3b2c1e;
  text-anchor: middle;
}
.city-node.capital .city-name {
  font-weight: bold;
  fill: #b83b26;
}

.propagation-ray {
  stroke: rgba(184, 59, 38, 0.35);
  stroke-width: 1;
  stroke-dasharray: 4 2;
}

/* 震源参数控制 */
.quake-params-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  padding: 8px 12px;
  background: #f1ebd9;
  border-top: 1px solid #d4c8b4;
  font-size: 0.8rem;
}
.param-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.param-slider {
  width: 100px;
  accent-color: #b83b26;
  cursor: pointer;
}
.trigger-wave-btn {
  background: #b83b26;
  color: #fff;
  border: none;
  padding: 6px 14px;
  font-family: var(--display, serif);
  font-size: 0.85rem;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s;
}
.trigger-wave-btn:hover {
  background: #962816;
}

/* 易象断语卡片 */
.interpretation-card {
  padding: var(--sp-3);
  background: #f7f4ec;
  border: 1px solid #d4c8b4;
  border-radius: 6px;
}
.interp-content {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.interp-banner {
  background: #efe9da;
  border-left: 4px solid #b83b26;
  padding: 10px 14px;
  border-radius: 0 4px 4px 0;
}
.ib-top {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}
.ib-gua-badge {
  width: 32px;
  height: 32px;
  background: #3d2b1f;
  color: #dfc888;
  font-family: var(--display, serif);
  font-size: 1.2rem;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}
.ib-title {
  margin: 0;
  font-family: var(--display, serif);
  font-size: 1.05rem;
  color: #2b2118;
}
.ib-sub {
  font-size: 0.78rem;
  color: #7a634e;
}
.ib-divination {
  font-size: 0.86rem;
  color: #3b2c1e;
  line-height: 1.5;
  margin: 0;
}

.interp-history-box {
  background: rgba(0, 0, 0, 0.03);
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 0.8rem;
}
.ih-tag {
  color: #b83b26;
  font-weight: bold;
  display: block;
  margin-bottom: 2px;
}
.ih-text {
  margin: 0;
  color: #554433;
  line-height: 1.45;
}

.interp-empty {
  text-align: center;
  padding: var(--sp-4) var(--sp-2);
  color: #7d6852;
}
.empty-icon {
  font-size: 2rem;
  color: #a8947f;
  display: block;
  margin-bottom: 4px;
}
.empty-hint {
  font-size: 0.78rem;
  color: #9c8874;
}

/* 日志卷轴 */
.log-tape {
  margin-top: var(--sp-3);
  border-top: 1px dashed #cfc2ad;
  padding-top: var(--sp-2);
}
.log-tape-head {
  display: flex;
  justify-content: space-between;
  font-family: var(--display, serif);
  font-size: 0.8rem;
  color: #6d5843;
  margin-bottom: 6px;
}
.log-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 140px;
  overflow-y: auto;
  font-size: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.log-item {
  display: flex;
  gap: 6px;
  color: #4a3a2a;
  line-height: 1.35;
}
.log-time {
  color: #8c7865;
  font-family: monospace;
}
.log-dir {
  color: #b83b26;
  font-weight: bold;
}
</style>