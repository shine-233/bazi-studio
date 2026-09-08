<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

// 历史朝代岁差数据（基于 25,772 年天极自转轴进动，每年西移 50.2 角秒）
const HISTORICAL_ERAS = [
  { name: '西汉元光', year: -130, poleStar: '右枢（天龙座）', shiftDeg: -18.2, note: '落下闳造浑仪，太初历成' },
  { name: '东晋咸康', year: 330, poleStar: '天柱（小熊座）', shiftDeg: -11.7, note: '虞喜首创发见“岁差”天理' },
  { name: '大唐开元', year: 720, poleStar: '帝星（小熊座β）', shiftDeg: -6.4, note: '僧一行与南宫说实测子午线' },
  { name: '大宋绍熙', year: 1193, poleStar: '天枢（小熊座）', shiftDeg: 0.0, note: '黄裳石刻天文图，碑立苏州' },
  { name: '明万历朝', year: 1600, poleStar: '勾陈一（北极星）', shiftDeg: 5.7, note: '朱载堉律历融通，利玛窦来华' },
  { name: '今夕当代', year: 2026, poleStar: '勾陈一（现代极星）', shiftDeg: 11.6, note: '中国空间站巡天，北斗组网' },
]

const currentEraIndex = ref(3) // 默认大宋绍熙 1193 年
const currentEra = computed(() => HISTORICAL_ERAS[currentEraIndex.value]!)

// 三垣与二十八宿分类筛选
type StarFilter = 'all' | 'sanyuan' | 'qinglong' | 'xuanwu' | 'baihu' | 'zhuque'
const currentFilter = ref<StarFilter>('all')

const filteredConstellations = computed(() => {
  if (currentFilter.value === 'all') return CONSTELLATIONS
  return CONSTELLATIONS.filter((c) => c.group === currentFilter.value)
})

// 核心中国古代名星官数据（坐标：赤经 RA 小时 0-24，赤纬 Dec 度数 -90 到 +90）
interface Constellation {
  id: string
  name: string
  group: 'sanyuan' | 'qinglong' | 'xuanwu' | 'baihu' | 'zhuque'
  stars: Array<{ ra: number; dec: number; mag: number; name: string }>
  lines: Array<[number, number]>
  meaning: string
  bayer: string
  tone: 'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'
}

const CONSTELLATIONS: Constellation[] = [
  // 三垣
  {
    id: 'beidou',
    name: '北斗七星',
    group: 'sanyuan',
    meaning: '天帝之车，运于中央，临制四乡。分阴阳，建四时，均五行。',
    bayer: '大熊座 α, β, γ, δ, ε, ζ, η',
    tone: 'gong',
    stars: [
      { ra: 11.06, dec: 61.75, mag: 1.8, name: '天枢' },
      { ra: 11.03, dec: 56.38, mag: 2.3, name: '天璇' },
      { ra: 11.90, dec: 53.69, mag: 2.4, name: '天玑' },
      { ra: 12.25, dec: 57.03, mag: 3.3, name: '天权' },
      { ra: 12.90, dec: 55.96, mag: 1.7, name: '玉衡' },
      { ra: 13.40, dec: 54.92, mag: 2.2, name: '开阳' },
      { ra: 13.79, dec: 49.31, mag: 1.8, name: '摇光' },
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
  },
  {
    id: 'ziwei',
    name: '紫微垣 · 帝星',
    group: 'sanyuan',
    meaning: '紫宫为中垣，天子之常居，北极五星，主中宫正位。',
    bayer: '小熊座 β (Kochab)',
    tone: 'gong',
    stars: [
      { ra: 14.85, dec: 74.15, mag: 2.0, name: '帝星' },
      { ra: 15.35, dec: 77.79, mag: 3.0, name: '太子' },
      { ra: 15.75, dec: 71.83, mag: 4.2, name: '庶子' },
      { ra: 15.10, dec: 71.80, mag: 4.0, name: '后宫' },
    ],
    lines: [[0, 1], [0, 2], [2, 3]],
  },
  {
    id: 'taiwei',
    name: '太微垣 · 五帝座',
    group: 'sanyuan',
    meaning: '太微为南垣，天子之廷，主听政与诸侯之命。',
    bayer: '狮子座 β (Denebola) 等',
    tone: 'shang',
    stars: [
      { ra: 11.82, dec: 14.57, mag: 2.1, name: '五帝座一' },
      { ra: 11.90, dec: 15.80, mag: 3.8, name: '座二' },
      { ra: 11.75, dec: 13.20, mag: 4.0, name: '座三' },
      { ra: 11.95, dec: 13.50, mag: 4.1, name: '座四' },
    ],
    lines: [[0, 1], [0, 2], [0, 3]],
  },
  // 东方青龙
  {
    id: 'jiao',
    name: '角宿 · 天门大角',
    group: 'qinglong',
    meaning: '东方苍龙之角，春回大地，万物萌发。大角者，天王栋梁之座。',
    bayer: '室女座 α (角宿一 Spica) / 牧夫座 α (大角 Arcturus)',
    tone: 'jiao',
    stars: [
      { ra: 13.42, dec: -11.16, mag: 0.98, name: '角宿一' },
      { ra: 13.33, dec: -0.90, mag: 3.4, name: '角宿二' },
      { ra: 14.26, dec: 19.18, mag: -0.05, name: '大角星' },
    ],
    lines: [[0, 1], [1, 2]],
  },
  {
    id: 'xin',
    name: '心宿 · 商星大火',
    group: 'qinglong',
    meaning: '苍龙之心，大火星也。“七月流火，九月授衣”，见心宿知时序。',
    bayer: '天蝎座 α (Antares / 心宿二)',
    tone: 'zhi',
    stars: [
      { ra: 16.49, dec: -26.43, mag: 1.0, name: '心宿二 (大火)' },
      { ra: 16.35, dec: -25.58, mag: 2.9, name: '心宿一' },
      { ra: 16.59, dec: -28.21, mag: 2.8, name: '心宿三' },
    ],
    lines: [[1, 0], [0, 2]],
  },
  // 北方玄武
  {
    id: 'dou',
    name: '斗宿 · 南斗六星',
    group: 'xuanwu',
    meaning: '北方玄武之首。“南斗主生，北斗主死”，道教长生吉宿。',
    bayer: '人马座 φ, λ, μ, σ, τ, ζ',
    tone: 'yu',
    stars: [
      { ra: 18.76, dec: -26.98, mag: 2.0, name: '斗宿一' },
      { ra: 18.46, dec: -25.42, mag: 2.8, name: '斗宿二' },
      { ra: 18.29, dec: -29.83, mag: 2.7, name: '斗宿三' },
      { ra: 18.92, dec: -26.30, mag: 3.1, name: '斗宿四' },
      { ra: 19.11, dec: -27.67, mag: 3.3, name: '斗宿五' },
      { ra: 19.04, dec: -29.88, mag: 2.6, name: '斗宿六' },
    ],
    lines: [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5]],
  },
  {
    id: 'xuanwu_niu',
    name: '牛宿 · 织女与牵牛',
    group: 'xuanwu',
    meaning: '天河两岸，千古传诵。织女抚琴，河鼓牵牛，星汉迢迢。',
    bayer: '天琴座 α (Vega / 织女一) ｜ 天鹰座 α (Altair / 河鼓二)',
    tone: 'gong',
    stars: [
      { ra: 18.61, dec: 38.78, mag: 0.03, name: '织女一' },
      { ra: 18.83, dec: 36.97, mag: 4.2, name: '织女二' },
      { ra: 18.74, dec: 37.60, mag: 4.3, name: '织女三' },
      { ra: 19.84, dec: 8.87, mag: 0.77, name: '河鼓二 (牛郎)' },
      { ra: 19.77, dec: 10.61, mag: 2.7, name: '河鼓一' },
      { ra: 19.92, dec: 6.40, mag: 3.7, name: '河鼓三' },
    ],
    lines: [[0, 1], [0, 2], [4, 3], [3, 5]],
  },
  // 西方白虎
  {
    id: 'shen',
    name: '参宿 · 参商两曜',
    group: 'baihu',
    meaning: '西方白虎之躯，三星高照。“人生不相见，动如参与商”。',
    bayer: '猎户座 α (Betelgeuse) ｜ β (Rigel)',
    tone: 'shang',
    stars: [
      { ra: 5.92, dec: 7.41, mag: 0.45, name: '参宿四' },
      { ra: 5.24, dec: -8.20, mag: 0.18, name: '参宿七' },
      { ra: 5.53, dec: -0.30, mag: 2.2, name: '参宿一' },
      { ra: 5.60, dec: -1.20, mag: 1.7, name: '参宿二' },
      { ra: 5.68, dec: -1.94, mag: 2.2, name: '参宿三' },
    ],
    lines: [[0, 2], [2, 3], [3, 4], [4, 1]],
  },
  // 南方朱雀
  {
    id: 'jing',
    name: '井宿 · 天狼伴客',
    group: 'zhuque',
    meaning: '南方朱雀之首冠。南有天狼，西北望，射天狼。',
    bayer: '大犬座 α (Sirius / 天狼星)',
    tone: 'zhi',
    stars: [
      { ra: 6.75, dec: -16.72, mag: -1.46, name: '天狼星' },
      { ra: 6.37, dec: 16.51, mag: 3.2, name: '井宿一' },
      { ra: 6.63, dec: 16.48, mag: 3.5, name: '井宿二' },
    ],
    lines: [[1, 2]],
  },
]

// 选中的星官
const selectedConstellation = ref<Constellation>(CONSTELLATIONS[0]!)

// 天球旋转与缩放微物理
const sphereRotation = ref({ x: 0, y: 0 })
const sphereScale = ref(1.0)
let angularVel = { x: 0, y: 0 }
let isDragging = false
let lastMousePos = { x: 0, y: 0 }
let lastDragTime = 0

// 银河粒子（1,200 颗微晶粒子）
interface MilkyWayParticle {
  ra: number
  dec: number
  size: number
  opacity: number
}
let milkyWayParticles: MilkyWayParticle[] = []

// Canvas 容器
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null

// 视图控制
const showEquator = ref(true)
const showEcliptic = ref(true)
const showPrecessionTrack = ref(true)
const showConstellationLines = ref(true)

// 初始化银河粒子带
function initMilkyWay(): void {
  milkyWayParticles = []
  const count = 1200
  for (let i = 0; i < count; i++) {
    // 银河在赤道坐标系中是一条大圆带，倾角约 62.8°
    const l = Math.random() * Math.PI * 2
    const b = (Math.random() - 0.5) * 0.28 // 银道纬度，集中在银道面附近
    // 银道坐标转赤道坐标近似
    const ra = ((l * 180) / Math.PI / 15 + 18.0) % 24
    const dec = Math.sin(l) * 60 + b * 100
    milkyWayParticles.push({
      ra,
      dec,
      size: 0.8 + Math.random() * 2.2,
      opacity: 0.15 + Math.random() * 0.45,
    })
  }
}

// 选中并点亮星官
function selectConstellation(c: Constellation): void {
  selectedConstellation.value = c
  sfx.pentatonic(c.tone)
}

// 切换历史纪元
function setEra(idx: number): void {
  currentEraIndex.value = idx
  sfx.flip(0.04)
}

// 触控/鼠标交互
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
  isDragging = true
  lastMousePos = { x, y }
  lastDragTime = performance.now()
  angularVel = { x: 0, y: 0 }
}

function handlePointerMove(e: MouseEvent | TouchEvent): void {
  if (!isDragging) return
  const { x, y } = getCanvasCoords(e)
  const dx = x - lastMousePos.x
  const dy = y - lastMousePos.y
  const now = performance.now()
  const dt = Math.max(1, now - lastDragTime) / 1000

  sphereRotation.value.x += dy * 0.005
  sphereRotation.value.y += dx * 0.005

  angularVel = {
    x: (dy * 0.005) / dt,
    y: (dx * 0.005) / dt,
  }

  lastMousePos = { x, y }
  lastDragTime = now
}

function handlePointerUp(): void {
  isDragging = false
  // 限制最大旋转角速度
  angularVel.x = Math.max(-5, Math.min(5, angularVel.x))
  angularVel.y = Math.max(-5, Math.min(5, angularVel.y))
  if (Math.hypot(angularVel.x, angularVel.y) > 0.8) {
    sfx.stoneClack(0.04)
  }
}

function handleWheel(e: WheelEvent): void {
  e.preventDefault()
  const delta = e.deltaY > 0 ? -0.08 : 0.08
  sphereScale.value = Math.max(0.65, Math.min(2.4, sphereScale.value + delta))
}

// 主渲染仿真
function startSimulation(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  const cx = w / 2
  const cy = h / 2

  initMilkyWay()

  let lastTime = performance.now()

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000)
    lastTime = now

    // 惯性旋转阻尼
    if (!isDragging) {
      sphereRotation.value.x += angularVel.x * dt
      sphereRotation.value.y += angularVel.y * dt
      angularVel.x *= Math.max(0, 1 - 2.2 * dt)
      angularVel.y *= Math.max(0, 1 - 2.2 * dt)
    }

    // 清屏（深沉金石拓本墨底色）
    ctx.fillStyle = '#0f0e0c'
    ctx.fillRect(0, 0, w, h)

    // 1. 绘制石刻同心圆规线（极赤道环、恒显圈、恒隐圈、二十八宿分线）
    drawAstrolabeGrid(ctx, cx, cy)

    // 2. 绘制银汉天河算法粒子
    drawMilkyWay(ctx, cx, cy)

    // 3. 绘制岁差进动轨道（虞喜 25,772 年天极圆环）
    if (showPrecessionTrack.value) {
      drawPrecessionCircle(ctx, cx, cy)
    }

    // 4. 绘制星官骨架连线与恒星实体
    drawConstellations(ctx, cx, cy)

    // 5. 绘制外圈四象二十八宿象限篆文
    drawQuadrantNames(ctx, cx, cy)

    animId = requestAnimationFrame(loop)
  }

  animId = requestAnimationFrame(loop)
}

// 极射赤平投影：赤经 RA (0-24h) 与 赤纬 Dec (-90 到 +90) 转屏幕平面 (x, y)
function projectStar(ra: number, dec: number, cx: number, cy: number): { x: number; y: number; visible: boolean } {
  // 加上岁差偏移
  const shiftRad = (currentEra.value.shiftDeg * Math.PI) / 180
  const raRad = (ra * 15 * Math.PI) / 180 + shiftRad + sphereRotation.value.y
  const decRad = (dec * Math.PI) / 180 + sphereRotation.value.x

  // 极射赤平投影：半径 r = 2 * R * tan((90 - dec) / 2)
  const baseR = 195 * sphereScale.value
  const coDecRad = (Math.PI / 2 - decRad) / 2
  const r = baseR * Math.tan(coDecRad)

  const x = cx + r * Math.sin(raRad)
  const y = cy - r * Math.cos(raRad)

  // 视锥剪裁
  const visible = r < 270 * sphereScale.value && decRad > -60
  return { x, y, visible }
}

// 绘制石刻同心圆网格
function drawAstrolabeGrid(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  const baseR = 210 * sphereScale.value

  // 外围二十八宿分金重圈
  ctx.strokeStyle = '#382f25'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, baseR, 0, Math.PI * 2)
  ctx.arc(cx, cy, baseR + 28, 0, Math.PI * 2)
  ctx.stroke()

  // 恒显圈（常显圈，约 35° 纬度以内不落恒星环）
  ctx.strokeStyle = 'rgba(175, 140, 95, 0.45)'
  ctx.setLineDash([3, 4])
  ctx.beginPath()
  ctx.arc(cx, cy, baseR * 0.42, 0, Math.PI * 2)
  ctx.stroke()

  // 赤道圆环
  if (showEquator.value) {
    ctx.strokeStyle = 'rgba(215, 60, 45, 0.55)'
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(cx, cy, baseR * 0.72, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 黄道偏心圆环（交角约 23.5°）
  if (showEcliptic.value) {
    ctx.strokeStyle = 'rgba(230, 185, 75, 0.55)'
    ctx.beginPath()
    // 黄道偏心圆在极平投影中为微偏圆
    ctx.arc(cx, cy + 24 * sphereScale.value, baseR * 0.72, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 二十八宿分野径向辐射分割线
  ctx.strokeStyle = 'rgba(80, 68, 55, 0.28)'
  ctx.lineWidth = 1
  for (let i = 0; i < 28; i++) {
    const angle = (i * (Math.PI * 2)) / 28 + sphereRotation.value.y
    ctx.beginPath()
    ctx.moveTo(cx + (baseR * 0.35) * Math.cos(angle), cy + (baseR * 0.35) * Math.sin(angle))
    ctx.lineTo(cx + (baseR + 28) * Math.cos(angle), cy + (baseR + 28) * Math.sin(angle))
    ctx.stroke()
  }

  ctx.setLineDash([])
  ctx.restore()
}

// 绘制天河（银河）星尘流体粒子
function drawMilkyWay(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  for (const p of milkyWayParticles) {
    const pt = projectStar(p.ra, p.dec, cx, cy)
    if (pt.visible) {
      ctx.fillStyle = `rgba(220, 235, 250, ${p.opacity * 0.55})`
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, p.size * sphereScale.value, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

// 绘制虞喜岁差进动轨迹（天球北极在恒星间巡回圆弧）
function drawPrecessionCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  // 进动圆心位于黄极（赤纬 66.5°）
  const eclipticPole = projectStar(18.0, 66.5, cx, cy)
  if (eclipticPole.visible) {
    const precR = 48 * sphereScale.value
    ctx.strokeStyle = 'rgba(235, 120, 50, 0.45)'
    ctx.setLineDash([4, 4])
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(eclipticPole.x, eclipticPole.y, precR, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])

    // 当前历史时期的天极位置
    const currentPole = projectStar(0, 90, cx, cy)
    if (currentPole.visible) {
      ctx.fillStyle = '#ff4d4d'
      ctx.beginPath()
      ctx.arc(currentPole.x, currentPole.y, 4, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#ffb380'
      ctx.font = '10px "STSong", serif'
      ctx.fillText(`${currentEra.value.name}·天极`, currentPole.x + 8, currentPole.y + 3)
    }
  }
  ctx.restore()
}

// 绘制星官与恒星
function drawConstellations(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()

  for (const c of CONSTELLATIONS) {
    const isSelected = selectedConstellation.value.id === c.id

    // 1. 骨架连线
    if (showConstellationLines.value) {
      ctx.lineWidth = isSelected ? 2.2 : 1.0
      ctx.strokeStyle = isSelected ? '#d13a29' : 'rgba(165, 140, 105, 0.4)'
      if (isSelected) {
        ctx.shadowColor = 'rgba(215, 60, 45, 0.6)'
        ctx.shadowBlur = 8
      } else {
        ctx.shadowBlur = 0
      }

      for (const [i1, i2] of c.lines) {
        const s1 = c.stars[i1]!
        const s2 = c.stars[i2]!
        const p1 = projectStar(s1.ra, s1.dec, cx, cy)
        const p2 = projectStar(s2.ra, s2.dec, cx, cy)
        if (p1.visible && p2.visible) {
          ctx.beginPath()
          ctx.moveTo(p1.x, p1.y)
          ctx.lineTo(p2.x, p2.y)
          ctx.stroke()
        }
      }
    }

    // 2. 恒星实体与光晕
    for (const s of c.stars) {
      const p = projectStar(s.ra, s.dec, cx, cy)
      if (p.visible) {
        // 根据星等算半径
        const starR = Math.max(1.5, (4.2 - s.mag * 0.65) * sphereScale.value)

        // 高光光晕
        if (isSelected || s.mag < 1.0) {
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, starR * 3.5)
          glow.addColorStop(0, isSelected ? 'rgba(255, 100, 70, 0.9)' : 'rgba(255, 235, 180, 0.8)')
          glow.addColorStop(1, 'rgba(255, 100, 70, 0)')
          ctx.fillStyle = glow
          ctx.beginPath()
          ctx.arc(p.x, p.y, starR * 3.5, 0, Math.PI * 2)
          ctx.fill()
        }

        // 核心白亮星体
        ctx.fillStyle = isSelected ? '#fff5eb' : '#e8dcc8'
        ctx.beginPath()
        ctx.arc(p.x, p.y, starR, 0, Math.PI * 2)
        ctx.fill()

        // 星名标注
        if (isSelected || s.mag <= 1.5) {
          ctx.fillStyle = isSelected ? '#ff9980' : '#b0a08d'
          ctx.font = '11px "STKaiti", "KaiTi", serif'
          ctx.fillText(s.name, p.x + 6, p.y - 4)
        }
      }
    }
  }

  ctx.restore()
}

// 绘制外圈四象二十八宿象限篆文
function drawQuadrantNames(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  const r = 224 * sphereScale.value
  ctx.font = 'bold 12px "STKaiti", "KaiTi", serif'
  ctx.fillStyle = '#8f7b65'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const quadrants = [
    { name: '东方青龙七宿', angle: 0 },
    { name: '北方玄武七宿', angle: Math.PI / 2 },
    { name: '西方白虎七宿', angle: Math.PI },
    { name: '南方朱雀七宿', angle: -Math.PI / 2 },
  ]

  for (const q of quadrants) {
    const rad = q.angle + sphereRotation.value.y
    const qx = cx + r * Math.cos(rad)
    const qy = cy + r * Math.sin(rad)
    ctx.fillText(q.name, qx, qy)
  }

  ctx.restore()
}

// 导出大宋苏州石刻星图拓本
function exportRubbing(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  sfx.sealStamp(0.08)

  const out = document.createElement('canvas')
  out.width = 720
  out.height = 920
  const ctx = out.getContext('2d')
  if (!ctx) return

  // 仿古生宣拓本黑底
  ctx.fillStyle = '#141210'
  ctx.fillRect(0, 0, out.width, out.height)

  // 宣纸帘纹
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)'
  for (let y = 0; y < out.height; y += 8) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(out.width, y)
    ctx.stroke()
  }

  // 绘制星盘
  ctx.drawImage(canvas, 80, 70, 560, 560)

  // 碑刻款识
  ctx.strokeStyle = '#4a3d31'
  ctx.lineWidth = 2
  ctx.strokeRect(36, 36, 648, 848)

  ctx.fillStyle = '#eedcc5'
  ctx.font = 'bold 22px "STKaiti", "KaiTi", serif'
  ctx.textAlign = 'center'
  ctx.fillText('大宋绍熙四年 · 苏州石刻天文图金石谱', 360, 680)

  ctx.font = '13px "STSong", "SimSun", serif'
  ctx.fillStyle = '#9c8c7d'
  ctx.fillText('“仰观天文，俯察地理。天体浑圆，周天三百六十五度四分度之一。”', 360, 715)
  ctx.fillText(`纪元考定：${currentEra.value.name}（${currentEra.value.year}年） ｜ 当值极星：${currentEra.value.poleStar} ｜ 岁差偏角：${currentEra.value.shiftDeg}°`, 360, 740)

  // 碑文释名
  ctx.fillStyle = '#8a7764'
  ctx.font = '12px "STSong", serif'
  ctx.fillText('三垣二十八宿全天恒星一千四百三十四星 · 黄裳进呈 · 王致远刻石', 360, 768)

  // 朱砂钤印
  ctx.fillStyle = '#ba2b20'
  ctx.fillRect(560, 785, 52, 52)
  ctx.fillStyle = '#fff'
  ctx.font = '13px "STKaiti", serif'
  ctx.fillText('司天', 586, 807)
  ctx.fillText('监正', 586, 827)

  const url = out.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `天机阁_大宋石刻天文图_${Date.now()}.png`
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
  <div class="staratlas-page">
    <div class="staratlas-container">
      <!-- 页面顶部雅集标题 -->
      <header class="atlas-header">
        <div class="header-fish" aria-hidden="true">
          <span class="line"></span>
          <span class="knot">❖</span>
          <span class="line"></span>
        </div>
        <h1 class="header-title">大宋苏州石刻天文图 · 巡天星图工坊</h1>
        <p class="header-desc">
          南宋绍熙四年黄裳进呈、王致远摹刻。世界上现存最早最完整之石刻星图，绘一千四百三十四星，三垣二十八宿与银汉天河毕备。
        </p>

        <!-- 历史纪元岁差流转选择 -->
        <div class="era-selector-wrap">
          <div class="era-label">
            <span class="era-tag">虞喜岁差推演</span>
            <span class="era-val">天球进动偏角：{{ currentEra.shiftDeg }}° ｜ 极星：{{ currentEra.poleStar }}</span>
          </div>
          <div class="era-buttons" role="tablist">
            <button
              v-for="(era, eIdx) in HISTORICAL_ERAS"
              :key="era.name"
              class="era-btn"
              :class="{ active: eIdx === currentEraIndex }"
              @click="setEra(eIdx)"
            >
              <span class="era-btn-name">{{ era.name }}</span>
              <span class="era-btn-yr">{{ era.year > 0 ? `${era.year}年` : `前${Math.abs(era.year)}年` }}</span>
            </button>
          </div>
        </div>
      </header>

      <!-- 主工坊两栏布局 -->
      <div class="atlas-workbench">
        <!-- 左侧：3D 天球星盘 Canvas -->
        <div class="canvas-panel">
          <div class="canvas-wrapper">
            <canvas
              ref="canvasRef"
              width="560"
              height="560"
              class="atlas-canvas"
              @mousedown="handlePointerDown"
              @mousemove="handlePointerMove"
              @mouseup="handlePointerUp"
              @mouseleave="handlePointerUp"
              @touchstart.passive="handlePointerDown"
              @touchmove.passive="handlePointerMove"
              @touchend.passive="handlePointerUp"
              @wheel.passive="handleWheel"
            ></canvas>

            <!-- 案头悬浮星官读数牌 -->
            <div class="star-readout">
              <span class="readout-title">{{ selectedConstellation.name }}</span>
              <span class="readout-bayer">{{ selectedConstellation.bayer }}</span>
              <span class="readout-tone">五音谐振：【{{ selectedConstellation.tone }}音】</span>
            </div>

            <!-- 操作引导 -->
            <div class="canvas-hint">
              <span>✦ 鼠标/手指拖拽天球旋转 ｜ 滚轮缩放深空 ｜ 点击右侧星官鸣乐</span>
            </div>
          </div>

          <!-- 底部工具栏 -->
          <div class="desk-toolbar">
            <button
              class="tool-btn"
              :class="{ active: showEquator }"
              @click="showEquator = !showEquator; sfx.blip()"
            >
              赤道天圈
            </button>
            <button
              class="tool-btn"
              :class="{ active: showEcliptic }"
              @click="showEcliptic = !showEcliptic; sfx.blip()"
            >
              黄道日躔
            </button>
            <button
              class="tool-btn"
              :class="{ active: showPrecessionTrack }"
              @click="showPrecessionTrack = !showPrecessionTrack; sfx.blip()"
            >
              岁差进动环
            </button>
            <button
              class="tool-btn"
              :class="{ active: showConstellationLines }"
              @click="showConstellationLines = !showConstellationLines; sfx.blip()"
            >
              骨骼连线
            </button>
            <button class="tool-btn export-btn" @click="exportRubbing">
              <span class="btn-icon">📜</span> 导出金石星谱
            </button>
          </div>
        </div>

        <!-- 右侧：三垣二十八宿星官详勘与原碑释文 -->
        <div class="control-panel">
          <!-- 选中星官详勘卡 -->
          <div class="info-card star-card">
            <div class="card-header">
              <span class="card-tag">名宿详勘</span>
              <h3 class="card-title">{{ selectedConstellation.name }}</h3>
            </div>
            <p class="card-meaning">
              {{ selectedConstellation.meaning }}
            </p>
            <div class="card-stars-list">
              <span class="sub-label">包含名星：</span>
              <div class="chips-row">
                <span
                  v-for="st in selectedConstellation.stars"
                  :key="st.name"
                  class="star-chip"
                >
                  {{ st.name }} ({{ st.mag }}等)
                </span>
              </div>
            </div>
          </div>

          <!-- 星官寻星总览面板 -->
          <div class="info-card constellations-list-card">
            <div class="card-header">
              <span class="card-tag">三垣二十八宿寻星</span>
              <h3 class="card-title">点击星官 · 金线贯注</h3>
            </div>
            <!-- 四象三垣筛选行 -->
            <div class="filter-tab-row" role="tablist">
              <button
                class="filter-tab-btn"
                :class="{ active: currentFilter === 'all' }"
                @click="currentFilter = 'all'; sfx.blip()"
              >全宿</button>
              <button
                class="filter-tab-btn"
                :class="{ active: currentFilter === 'sanyuan' }"
                @click="currentFilter = 'sanyuan'; sfx.blip()"
              >三垣</button>
              <button
                class="filter-tab-btn"
                :class="{ active: currentFilter === 'qinglong' }"
                @click="currentFilter = 'qinglong'; sfx.blip()"
              >青龙</button>
              <button
                class="filter-tab-btn"
                :class="{ active: currentFilter === 'xuanwu' }"
                @click="currentFilter = 'xuanwu'; sfx.blip()"
              >玄武</button>
              <button
                class="filter-tab-btn"
                :class="{ active: currentFilter === 'baihu' }"
                @click="currentFilter = 'baihu'; sfx.blip()"
              >白虎</button>
              <button
                class="filter-tab-btn"
                :class="{ active: currentFilter === 'zhuque' }"
                @click="currentFilter = 'zhuque'; sfx.blip()"
              >朱雀</button>
            </div>
            <div class="constellations-grid">
              <button
                v-for="c in filteredConstellations"
                :key="c.id"
                class="const-btn"
                :class="{ active: selectedConstellation.id === c.id }"
                @click="selectConstellation(c)"
              >
                <span class="const-name">{{ c.name }}</span>
                <span class="const-bayer">{{ c.bayer.split(' ')[0] }}</span>
              </button>
            </div>
          </div>

          <!-- 苏州石刻天文图原碑三千字经解摘录 -->
          <div class="info-card stele-doc-card">
            <div class="card-header">
              <span class="card-tag">碑刻原经</span>
              <h3 class="card-title">黄裳《天文图》进呈奏表</h3>
            </div>
            <blockquote class="stele-quote">
              “天体浑圆，周天三百六十五度四分度之一。天枢不动，二十八宿回旋周遭。
              自北极至南极，枢纽相望。日行黄道，月行白道，交错而行，岁差千载，理不可易也。”
            </blockquote>
            <p class="stele-note">
              —— 南宋绍熙四年（1193年）国子监祭酒黄裳撰文
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.staratlas-page {
  min-height: 100vh;
  padding: 2.5rem 1.5rem 5rem;
  background-color: var(--color-bg, #fbf7ee);
  color: var(--color-text, #2c2520);
  font-family: var(--font-body, "STSong", "SimSun", serif);
}

.staratlas-container {
  max-width: 1200px;
  margin: 0 auto;
}

/* 顶部标题与标签 */
.atlas-header {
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

/* 纪元岁差滑块行 */
.era-selector-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.era-label {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.92rem;
}

.era-tag {
  padding: 0.15rem 0.5rem;
  background: rgba(184, 59, 46, 0.12);
  color: var(--color-vermilion, #b83b2e);
  border-radius: 3px;
  font-weight: 600;
}

.era-val {
  color: var(--color-text-muted, #554639);
}

.era-buttons {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  background: rgba(60, 45, 30, 0.06);
  padding: 0.35rem;
  border-radius: 6px;
  border: 1px solid rgba(140, 115, 85, 0.25);
}

.era-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.35rem 0.8rem;
  border: none;
  background: transparent;
  font-family: inherit;
  cursor: pointer;
  border-radius: 4px;
  color: var(--color-text-muted, #554639);
  transition: all 0.2s ease;
}

.era-btn-name {
  font-size: 0.88rem;
  font-weight: 600;
}

.era-btn-yr {
  font-size: 0.72rem;
  opacity: 0.75;
}

.era-btn.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  box-shadow: 0 2px 8px rgba(184, 59, 46, 0.25);
}

/* 两栏主案台 */
.atlas-workbench {
  display: grid;
  grid-template-columns: 580px 1fr;
  gap: 2.2rem;
  align-items: start;
}

@media (max-width: 1040px) {
  .atlas-workbench {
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
  box-shadow: 0 12px 36px rgba(30, 20, 10, 0.25);
}

.atlas-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: grab;
}

.atlas-canvas:active {
  cursor: grabbing;
}

.star-readout {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(20, 18, 16, 0.9);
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

.readout-title {
  font-family: var(--font-display, "STKaiti", serif);
  font-weight: 700;
  color: #ff5544;
  font-size: 1.05rem;
}

.readout-bayer {
  font-size: 0.78rem;
  color: #a8947e;
}

.readout-tone {
  color: #e5bf7d;
  font-size: 0.78rem;
}

.canvas-hint {
  position: absolute;
  bottom: 12px;
  left: 0;
  width: 100%;
  text-align: center;
  font-size: 0.76rem;
  color: rgba(255, 255, 255, 0.65);
  pointer-events: none;
}

/* 底部工具栏 */
.desk-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  justify-content: center;
}

.tool-btn {
  padding: 0.45rem 0.9rem;
  border-radius: 4px;
  border: 1px solid rgba(140, 115, 85, 0.35);
  background-color: rgba(255, 255, 255, 0.8);
  color: var(--color-text, #2c2520);
  font-family: inherit;
  font-size: 0.88rem;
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

.tool-btn.export-btn {
  background-color: rgba(184, 59, 46, 0.12);
  color: var(--color-vermilion, #b83b2e);
  border-color: var(--color-vermilion, #b83b2e);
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

.card-meaning {
  font-size: 0.95rem;
  line-height: 1.7;
  color: var(--color-text, #3a2e24);
  margin-bottom: 0.8rem;
  border-left: 2px solid var(--color-vermilion, #b83b2e);
  padding-left: 0.75rem;
}

.card-stars-list {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.88rem;
}

.chips-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.star-chip {
  padding: 0.15rem 0.45rem;
  background: rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(140, 115, 85, 0.2);
  border-radius: 3px;
  font-size: 0.82rem;
  color: #5c4838;
}

/* 星官分类标签栏 */
.filter-tab-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.7rem;
}

.filter-tab-btn {
  padding: 0.3rem 0.65rem;
  border: 1px solid rgba(140, 115, 85, 0.25);
  background: rgba(0, 0, 0, 0.02);
  border-radius: 3px;
  font-family: inherit;
  font-size: 0.8rem;
  color: #5c4838;
  cursor: pointer;
  transition: all 0.18s ease;
}

.filter-tab-btn:hover {
  background: rgba(184, 59, 46, 0.08);
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

.filter-tab-btn.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border-color: var(--color-vermilion, #b83b2e);
  font-weight: 600;
}

/* 星官网格 */
.constellations-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin-top: 0.4rem;
}

.const-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0.55rem 0.7rem;
  border: 1px solid rgba(140, 115, 85, 0.2);
  background: rgba(0, 0, 0, 0.02);
  border-radius: 4px;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.18s ease;
  text-align: left;
}

.const-btn:hover {
  background: rgba(184, 59, 46, 0.08);
  border-color: var(--color-vermilion, #b83b2e);
}

.const-btn.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

.const-name {
  font-size: 0.95rem;
  font-weight: 700;
  font-family: var(--font-display, "STKaiti", serif);
}

.const-bayer {
  font-size: 0.72rem;
  opacity: 0.8;
}

/* 碑刻原经 */
.stele-quote {
  font-size: 0.92rem;
  line-height: 1.75;
  color: #4a3b2f;
  margin: 0 0 0.5rem;
  font-style: italic;
}

.stele-note {
  font-size: 0.82rem;
  color: var(--color-text-muted, #7c6c5e);
  text-align: right;
  margin: 0;
}
</style>
