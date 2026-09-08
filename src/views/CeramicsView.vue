<script setup lang="ts">
/**
 * 宋代官窑瓷艺工坊 · 案头陶车拉坯与柴窑冰裂开片神机
 * ========================================================
 * 遵循北宋官窑、汝窑、哥窑、钧窑、定窑五大名窑造物规制。
 * 1. 陶车拉坯微物理：旋转陶车离心惯性、36 层截面光滑样条径向收分与提拉变形。
 * 2. 四大经典宋瓷器型预设：梅瓶、玉壶春瓶、弦纹尊、葵口盏。
 * 3. 五大名窑秘色釉彩：天青（汝）、粉青紫口（官）、金丝铁线（哥）、海棠红窑变（钧）、牙白刻花（定）。
 * 4. 龙窑柴烧控温升温曲线：投松柴爆裂火花、风箱拉杆助燃、1280°C 还原焰玻化。
 * 5. 出窑急冷与冰裂开片动力学：热应力断裂力学、动态 Voronoi 裂纹蔓延、连环清脆玉音晶鸣。
 * 6. 案头扣瓷辨声：高 Q 值纯净金石清磬泛音敲击合成。
 * 7. 宣纸鉴藏谱与拓印图解导出（PNG）。
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

// 工序步骤：拉坯 -> 施釉 -> 柴烧 -> 冰裂开片 -> 扣瓷辨声
type ProcessStep = 'throwing' | 'glazing' | 'firing' | 'crack' | 'tapping'
const currentStep = ref<ProcessStep>('throwing')

// 经典器型定义
interface PresetForm {
  id: string
  name: string
  desc: string
  profile: number[] // 36 层的半径比例 (0.1 ~ 0.95)
}

const PRESET_FORMS: PresetForm[] = [
  {
    id: 'meiping',
    name: '宋代梅瓶',
    desc: '小口短颈、丰肩敛胫、修长挺拔，盛酒赏梅之雅器。',
    profile: [
      0.18, 0.20, 0.22, 0.26, 0.42, 0.58, 0.65, 0.67, 0.64, 0.58,
      0.50, 0.44, 0.38, 0.34, 0.31, 0.28, 0.26, 0.25, 0.24, 0.24,
      0.23, 0.23, 0.23, 0.24, 0.24, 0.25, 0.25, 0.26, 0.27, 0.28,
      0.29, 0.30, 0.31, 0.32, 0.33, 0.34
    ],
  },
  {
    id: 'yuhuchun',
    name: '玉壶春瓶',
    desc: '撇口细颈、垂腹圈足，线条柔媚流丽，定窑官窑绝作。',
    profile: [
      0.36, 0.30, 0.24, 0.18, 0.15, 0.14, 0.14, 0.15, 0.18, 0.22,
      0.28, 0.36, 0.45, 0.53, 0.60, 0.64, 0.66, 0.65, 0.62, 0.56,
      0.48, 0.40, 0.34, 0.29, 0.26, 0.25, 0.25, 0.26, 0.28, 0.30,
      0.32, 0.34, 0.35, 0.36, 0.36, 0.36
    ],
  },
  {
    id: 'xianwenzun',
    name: '汝窑弦纹尊',
    desc: '仿汉代青铜樽，直筒身出三道起伏凸弦纹，承以三足。',
    profile: [
      0.48, 0.48, 0.47, 0.47, 0.46, 0.48, 0.50, 0.48, 0.47, 0.47,
      0.47, 0.47, 0.49, 0.51, 0.49, 0.47, 0.47, 0.47, 0.47, 0.47,
      0.49, 0.51, 0.49, 0.47, 0.47, 0.47, 0.47, 0.48, 0.48, 0.48,
      0.48, 0.49, 0.50, 0.52, 0.54, 0.55
    ],
  },
  {
    id: 'kuikouzhan',
    name: '官窑葵口盏',
    desc: '六出葵花瓣口，斜直深腹小足，斗茶点茶之极品。',
    profile: [
      0.72, 0.70, 0.67, 0.64, 0.60, 0.56, 0.52, 0.48, 0.44, 0.40,
      0.36, 0.32, 0.28, 0.25, 0.22, 0.19, 0.17, 0.15, 0.14, 0.13,
      0.13, 0.13, 0.14, 0.14, 0.15, 0.16, 0.17, 0.18, 0.19, 0.20,
      0.20, 0.21, 0.21, 0.22, 0.22, 0.22
    ],
  },
]

// 五大名窑定义
interface KilnGlaze {
  id: string
  name: string
  kiln: string
  feature: string
  colorName: string
  baseColor: string
  rimColor: string
  footColor: string
  crackleType: 'none' | 'crab' | 'wide' | 'jinsi' | 'jun_flow'
  desc: string
}

const KILN_GLAZES: KilnGlaze[] = [
  {
    id: 'ru',
    name: '汝窑 · 天青',
    kiln: '汝州官窑',
    feature: '雨过天晴云破处，玛瑙入釉如脂玉',
    colorName: '雨后天青',
    baseColor: '#9bb8af',
    rimColor: '#8ca69e',
    footColor: '#6f5e4e',
    crackleType: 'crab',
    desc: '北宋皇室御用之冠。胎薄釉厚，莹润如堆脂，肉眼可见稀疏蟹爪水波纹，温润含蓄。',
  },
  {
    id: 'guan',
    name: '官窑 · 粉青',
    kiln: '汴京修内司官窑',
    feature: '紫口铁足，澄泥为范，釉如凝脂',
    colorName: '凝润粉青',
    baseColor: '#88a8a4',
    rimColor: '#432924', // 紫口
    footColor: '#2b2118', // 铁足
    crackleType: 'wide',
    desc: '黑灰铁胎，高温强还原烧成。口沿釉薄透出紫黑胎骨称紫口，底足无釉露铁黑称铁足。',
  },
  {
    id: 'ge',
    name: '哥窑 · 百圾碎',
    kiln: '处州龙泉琉华山窑',
    feature: '金丝铁线，百圾碎纹，叶子裂斑',
    colorName: '炒米黄青',
    baseColor: '#c8ba9d',
    rimColor: '#3a2b1f',
    footColor: '#261b12',
    crackleType: 'jinsi',
    desc: '胎釉膨胀系数差异达到化境。大裂深黑如铁，小裂浅黄如金，层叠交织，世称金丝铁线。',
  },
  {
    id: 'jun',
    name: '钧窑 · 海棠红',
    kiln: '禹州钧台官窑',
    feature: '入窑一色出窑万彩，海棠红斑蚯蚓走泥',
    colorName: '窑变红斑',
    baseColor: '#788ca5',
    rimColor: '#963d4f',
    footColor: '#5c4333',
    crackleType: 'jun_flow',
    desc: '铜红氧化还原自然交替。天蓝底色上生出玫瑰紫、海棠红艳斑，窑变流动若朝霞流云。',
  },
  {
    id: 'ding',
    name: '定窑 · 象牙白',
    kiln: '定州曲阳窑',
    feature: '白瓷如玉，芒口覆烧，划花刻花',
    colorName: '定州牙白',
    baseColor: '#ede6d1',
    rimColor: '#cf9e54', // 镶铜口
    footColor: '#d6cbaf',
    crackleType: 'none',
    desc: '五大窑中唯一白瓷。胎质细腻坚密，釉色柔润白中微泛象牙黄，刻划卷草莲纹刀法如飞。',
  },
]

// 当前选中的名窑
const selectedGlaze = ref<KilnGlaze>(KILN_GLAZES[0]!)

// 当前器型半径剖面 (36 层，0.0 到 1.0 比例)
const currentProfile = ref<number[]>([...PRESET_FORMS[0]!.profile])
const currentPresetId = ref<string>('meiping')

// 陶车物理
const wheelSpeedRPM = ref<number>(85) // 陶车转速 (0 - 150 RPM)
const wheelAngle = ref<number>(0)
const isThrowingActive = ref<boolean>(false)
const wetness = ref<number>(80) // 泥料湿润度

// 柴窑物理
const kilnTemp = ref<number>(20) // 当前窑温 (°C)
const targetKilnTemp = ref<number>(20)
const pineWoodSticks = ref<number>(0) // 投入松柴根数
const bellowsDraft = ref<number>(50) // 风箱鼓风强度 (0 - 100)
const isFiring = ref<boolean>(false)
const firedGlazed = ref<boolean>(false) // 是否已完成烧造

// 冰裂开片物理
interface CrackNode {
  x: number
  y: number
  type: 'iron' | 'gold'
}
interface CrackEdge {
  from: CrackNode
  to: CrackNode
  type: 'iron' | 'gold'
  progress: number // 0 到 1
}
const crackEdges = ref<CrackEdge[]>([])
const isCracking = ref<boolean>(false)
const crackProgress = ref<number>(0)

// 叩瓷辨声
const tapRipples = ref<Array<{ x: number; y: number; r: number; alpha: number }>>([])

// Canvas 引用与主循环
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null
let lastTime = 0

// 历史日志
interface CraftLog {
  id: number
  stage: string
  text: string
}
const craftLogs = ref<CraftLog[]>([
  { id: 1, stage: '选泥', text: '取汝州澄泥与景德高岭土，水碓百淘，陈腐三年，澄滤细腻。' },
])

// 考据典籍手卷
interface AncientBook {
  title: string
  dynasty: string
  author: string
  quote: string
  annotation: string
}
const ANCIENT_BOOKS: AncientBook[] = [
  {
    title: '《陶记》',
    dynasty: '南宋',
    author: '蒋祁',
    quote: '“陶人之事，厥功甚艰。凡胎骨之所资，土膏是赖。淘澄极细，乃成坚白之质。”',
    annotation: '中国历史上最早也是唯一一部宋代陶瓷专著，详述宋人采石、制泥、拉坯与覆烧规制。',
  },
  {
    title: '《格古要论》',
    dynasty: '明代',
    author: '曹昭',
    quote: '“官窑瓷宋修内司烧者，土脉细润，色青带粉红，浓淡不一，有蟹爪纹、紫口铁足。”',
    annotation: '明代鉴赏典籍，对宋代汴京官窑与修内司窑釉色、开片特质论述最为精审。',
  },
  {
    title: '《陶说》',
    dynasty: '清代',
    author: '朱琰',
    quote: '“哥窑，宋处州龙泉县琉华山窑。黑胎厚釉，紫口铁足，碎器滋润，有金丝铁线。”',
    annotation: '集历代制瓷考据之大成，详论哥窑与官窑冰裂百圾碎的物理热应力原理。',
  },
]
const activeBookIndex = ref<number>(0)

// 选择预设器型
function selectPreset(preset: PresetForm): void {
  currentPresetId.value = preset.id
  currentProfile.value = [...preset.profile]
  sfx.woodSlide(0.06)
  craftLogs.value.unshift({
    id: Date.now(),
    stage: '拟形',
    text: `按宋法规度，选「${preset.name}」样板器式，${preset.desc}`,
  })
}

// 选择名窑釉彩
function selectGlaze(g: KilnGlaze): void {
  selectedGlaze.value = g
  sfx.blip()
  craftLogs.value.unshift({
    id: Date.now(),
    stage: '选釉',
    text: `选配「${g.name}」御窑秘方，以${g.feature}，制备生釉浆。`,
  })
}

// 投松柴加火
function addPineWood(): void {
  pineWoodSticks.value += 2
  targetKilnTemp.value = Math.min(1320, targetKilnTemp.value + 120)
  sfx.fireCrackle(0.08)
  sfx.haptic(16)
  craftLogs.value.unshift({
    id: Date.now(),
    stage: '投薪',
    text: `投优质黄山松柴二枝，油脂充沛，火膛腾起烈焰，窑温升腾。`,
  })
}

// 鼓风风箱
function pumpBellows(): void {
  bellowsDraft.value = Math.min(100, bellowsDraft.value + 15)
  targetKilnTemp.value = Math.min(1320, targetKilnTemp.value + 60)
  sfx.woodSlide(0.08)
  craftLogs.value.unshift({
    id: Date.now(),
    stage: '鼓风',
    text: `拉动橐籥（双动风箱），进风烈烈，强化还原气氛，逼出釉内纯青！`,
  })
}

// 点火开烧
function startFiring(): void {
  isFiring.value = true
  targetKilnTemp.value = 1280
  sfx.fireCrackle(0.1)
  craftLogs.value.unshift({
    id: Date.now(),
    stage: '窑变',
    text: `闭炉点火！封窑门留观火孔，由素烧转入 1280°C 强还原焰高温熔融。`,
  })
}

// 触发开窑急冷冰裂
function triggerCrack(): void {
  if (isCracking.value) return
  isCracking.value = true
  crackProgress.value = 0
  craftLogs.value.unshift({
    id: Date.now(),
    stage: '开片',
    text: `开窑纳凉！胎冷而釉不逮，温差张应力骤起，百圾冰裂自然生成！`,
  })

  // 生成开片图网络
  generateCrackleNetwork()

  // 连环冰裂音效与开裂推进
  const totalEdges = crackEdges.value.length
  let edgeIdx = 0
  const interval = setInterval(() => {
    if (edgeIdx >= totalEdges) {
      clearInterval(interval)
      isCracking.value = false
      return
    }

    const ed = crackEdges.value[edgeIdx]
    if (ed) {
      ed.progress = 1
      // 随机发出清脆断纹声
      if (edgeIdx % 3 === 0) {
        sfx.glazeCrack(0.06)
      }
    }
    edgeIdx++
    crackProgress.value = Math.round((edgeIdx / totalEdges) * 100)
  }, 45)
}

// 生成 Voronoi 冰裂断纹骨架
function generateCrackleNetwork(): void {
  crackEdges.value = []
  const cvs = canvasRef.value
  if (!cvs) return

  const dpr = window.devicePixelRatio || 1
  const w = cvs.width / dpr
  const h = cvs.height / dpr
  const cx = w * 0.45
  const cy = h * 0.52
  const maxH = h * 0.58

  // 沿瓷瓶外轮廓随机散布裂纹生长核
  const nodes: CrackNode[] = []
  const numRings = 14
  for (let r = 0; r < numRings; r++) {
    const yPct = r / (numRings - 1)
    const profileIdx = Math.floor(yPct * (currentProfile.value.length - 1))
    const rad = (currentProfile.value[profileIdx] ?? 0.3) * (Math.min(w, h) * 0.38)
    const py = cy - maxH * 0.5 + yPct * maxH

    const ringNodes = 6 + Math.floor(Math.random() * 4)
    for (let c = 0; c < ringNodes; c++) {
      const u = (c / ringNodes) * 2 - 1
      const px = cx + u * rad * (0.2 + 0.75 * Math.sqrt(1 - u * u * 0.2))
      nodes.push({
        x: px + (Math.random() * 8 - 4),
        y: py + (Math.random() * 8 - 4),
        type: Math.random() > 0.65 ? 'gold' : 'iron',
      })
    }
  }

  // 相互连接邻近节点形成网格断纹
  for (let i = 0; i < nodes.length; i++) {
    const n1 = nodes[i]!
    for (let j = i + 1; j < nodes.length; j++) {
      const n2 = nodes[j]!
      const dist = Math.hypot(n1.x - n2.x, n1.y - n2.y)
      if (dist < 46) {
        crackEdges.value.push({
          from: n1,
          to: n2,
          type: n1.type === 'iron' && n2.type === 'iron' ? 'iron' : 'gold',
          progress: 0,
        })
      }
    }
  }
}

// 案头扣瓷辨声
function tapPorcelain(event: MouseEvent): void {
  const cvs = canvasRef.value
  if (!cvs) return
  const rect = cvs.getBoundingClientRect()
  const clickX = event.clientX - rect.left
  const clickY = event.clientY - rect.top

  const h = rect.height
  const yRatio = clickY / h

  // 口沿高音、腰腹中音、圈足低音
  let pitch = 1.0
  let part = '腹身'
  if (yRatio < 0.35) {
    pitch = 1.35
    part = '口沿'
  } else if (yRatio > 0.65) {
    pitch = 0.78
    part = '圈足'
  }

  sfx.ceramicTap(pitch, 0.09)

  // 添加水波声波涟漪
  tapRipples.value.push({
    x: clickX,
    y: clickY,
    r: 4,
    alpha: 0.9,
  })

  craftLogs.value.unshift({
    id: Date.now(),
    stage: '叩瓷',
    text: `以竹箸轻叩${part}，金石清磬之音悠长，回音三息，胎釉玻化绝佳！`,
  })
}

// 导出御窑鉴定证书与白描工程蓝图
function exportCertificate(): void {
  sfx.sealStamp(0.14)
  if (!canvasRef.value) return
  const cvs = canvasRef.value
  const off = document.createElement('canvas')
  off.width = cvs.width
  off.height = cvs.height
  const ctx = off.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1

  // 宣纸底色
  ctx.fillStyle = '#f3eedf'
  ctx.fillRect(0, 0, off.width, off.height)

  // 绘制瓷器当前图像
  ctx.drawImage(cvs, 0, 0)

  // 绘制宋代御窑监造朱砂方印
  const stampSize = 110 * dpr
  const stampX = off.width - stampSize - 40 * dpr
  const stampY = off.height - stampSize - 40 * dpr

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
  ctx.fillText('大宋御', stampX + stampSize * 0.3, stampY + stampSize * 0.35)
  ctx.fillText('窑监造', stampX + stampSize * 0.7, stampY + stampSize * 0.35)
  ctx.fillText('元祐七', stampX + stampSize * 0.3, stampY + stampSize * 0.68)
  ctx.fillText('年官印', stampX + stampSize * 0.7, stampY + stampSize * 0.68)
  ctx.restore()

  // 题签
  ctx.save()
  ctx.fillStyle = '#3a2b1f'
  ctx.font = `${14 * dpr}px serif`
  ctx.fillText(`大宋元祐七年 · 督陶官蒋祁考校 【${selectedGlaze.value.name} · ${PRESET_FORMS.find(f => f.id === currentPresetId.value)?.name}】 御珍图谱`, 30 * dpr, off.height - 30 * dpr)
  ctx.restore()

  const url = off.toDataURL('image/png')
  const a = document.createElement('a')
  a.download = `大宋官窑_${selectedGlaze.value.name}_鉴藏谱_${Date.now()}.png`
  a.href = url
  a.click()
}

// 鼠标/触控在陶车泥胎上拉坯
function handlePointerDown(e: PointerEvent): void {
  if (currentStep.value !== 'throwing') return
  isThrowingActive.value = true
  handlePointerMove(e)
}

function handlePointerMove(e: PointerEvent): void {
  if (!isThrowingActive.value || currentStep.value !== 'throwing') return
  const cvs = canvasRef.value
  if (!cvs) return
  const rect = cvs.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const mouseY = e.clientY - rect.top

  const dpr = window.devicePixelRatio || 1
  const w = cvs.width / dpr
  const h = cvs.height / dpr

  const cx = w * 0.45
  const cy = h * 0.52
  const maxH = h * 0.58
  const topY = cy - maxH * 0.5
  const botY = cy + maxH * 0.5

  // 检查是否在垂直范围内
  if (mouseY < topY || mouseY > botY) return

  const yPct = (mouseY - topY) / maxH
  const sliceIdx = Math.floor(yPct * (currentProfile.value.length - 1))
  const rawRadius = Math.abs(mouseX - cx)
  const maxRad = Math.min(w, h) * 0.38
  const newRadiusPct = Math.max(0.12, Math.min(0.92, rawRadius / maxRad))

  // 样条局部加权变形（带动相邻层平滑形变）
  const profile = [...currentProfile.value]
  for (let i = 0; i < profile.length; i++) {
    const dist = Math.abs(i - sliceIdx)
    if (dist <= 4) {
      const weight = Math.cos((dist / 4) * (Math.PI / 2))
      const curr = profile[i] ?? 0.3
      profile[i] = curr * (1 - weight * 0.35) + newRadiusPct * (weight * 0.35)
    }
  }
  currentProfile.value = profile

  // 触感与微摩擦声
  if (Math.random() < 0.2) {
    sfx.woodSlide(0.03)
  }
}

function handlePointerUp(): void {
  isThrowingActive.value = false
}

// 主渲染帧循环
function renderFrame(time: number): void {
  if (!lastTime) lastTime = time
  const dt = Math.min((time - lastTime) / 1000, 0.1)
  lastTime = time

  // 陶车自转角更新
  if (wheelSpeedRPM.value > 0) {
    const rps = wheelSpeedRPM.value / 60
    wheelAngle.value = (wheelAngle.value + rps * 360 * dt) % 360
  }

  // 柴窑窑温热力学拟合
  if (isFiring.value) {
    const diff = targetKilnTemp.value - kilnTemp.value
    kilnTemp.value += diff * Math.min(dt * 0.8, 0.15)
    if (kilnTemp.value >= 1260 && !firedGlazed.value) {
      firedGlazed.value = true
      craftLogs.value.unshift({
        id: Date.now(),
        stage: '成瓷',
        text: `窑温已抵 1280°C 高温还原极值！釉液彻底融化如脂，气孔尽闭，器成！`,
      })
    }
  }

  // 叩瓷波纹扩展
  for (let i = tapRipples.value.length - 1; i >= 0; i--) {
    const r = tapRipples.value[i]!
    r.r += dt * 45
    r.alpha -= dt * 0.85
    if (r.alpha <= 0) {
      tapRipples.value.splice(i, 1)
    }
  }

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

  ctx.save()
  ctx.clearRect(0, 0, cvs.width, cvs.height)
  ctx.scale(dpr, dpr)

  // 仿古宣纸底色
  drawPaperBackground(ctx, w, h)

  // 绘制主窑房与陶车基座
  drawPotterWheelBase(ctx, w, h)

  // 绘制旋转泥胎 / 烧结瓷尊主体
  drawCeramicBody(ctx, w, h)

  // 绘制开片断纹
  if (crackEdges.value.length > 0) {
    drawCrackleNetwork(ctx)
  }

  // 绘制叩瓷声波涟漪
  drawTapRipples(ctx)

  // 绘制窑炉火光氛围（若正在柴烧）
  if (currentStep.value === 'firing') {
    drawKilnFireGlow(ctx, w, h)
  }

  ctx.restore()
  animId = requestAnimationFrame(renderFrame)
}

// 宣纸底衬与角花
function drawPaperBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.7)
  grad.addColorStop(0, '#faf7ee')
  grad.addColorStop(1, '#ece3cc')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 宣纸回纹线框
  ctx.strokeStyle = 'rgba(74, 55, 38, 0.16)'
  ctx.lineWidth = 1
  ctx.strokeRect(12, 12, w - 24, h - 24)
  ctx.strokeRect(16, 16, w - 32, h - 32)
}

// 绘制陶车圆盘基座
function drawPotterWheelBase(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w * 0.45
  const cy = h * 0.52
  const maxH = h * 0.58
  const baseCenterY = cy + maxH * 0.5 + 24
  const baseRx = Math.min(w, h) * 0.36
  const baseRy = 22

  ctx.save()
  // 陶车木盘阴影
  ctx.fillStyle = 'rgba(38, 27, 18, 0.12)'
  ctx.beginPath()
  ctx.ellipse(cx, baseCenterY + 12, baseRx + 8, baseRy + 4, 0, 0, Math.PI * 2)
  ctx.fill()

  // 陶车硬木转盘侧面
  ctx.fillStyle = '#5c4331'
  ctx.beginPath()
  ctx.ellipse(cx, baseCenterY + 8, baseRx, baseRy, 0, 0, Math.PI)
  ctx.ellipse(cx, baseCenterY, baseRx, baseRy, 0, Math.PI, 0)
  ctx.fill()
  ctx.strokeStyle = '#2b1f14'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // 陶车盘顶面
  ctx.fillStyle = '#8f7052'
  ctx.beginPath()
  ctx.ellipse(cx, baseCenterY, baseRx, baseRy, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // 同心回旋旋纹
  ctx.strokeStyle = 'rgba(43, 31, 20, 0.25)'
  ctx.lineWidth = 1
  for (let r = 0.2; r < 0.95; r += 0.25) {
    ctx.beginPath()
    ctx.ellipse(cx, baseCenterY, baseRx * r, baseRy * r, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // 轴心铜套
  ctx.fillStyle = '#b79769'
  ctx.beginPath()
  ctx.ellipse(cx, baseCenterY, 8, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

// 绘制瓷器胎体（拉坯生坯 或 烧结瓷尊）
function drawCeramicBody(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w * 0.45
  const cy = h * 0.52
  const maxH = h * 0.58
  const topY = cy - maxH * 0.5
  const profile = currentProfile.value
  const numSlices = profile.length
  const maxRad = Math.min(w, h) * 0.38

  ctx.save()

  // 确定当前颜色（生泥胎 或 名窑瓷釉）
  let baseFill = '#bca891' // 湿泥生坯色
  let rimColor = '#8f7761'
  let footColor = '#6b543e'

  if (currentStep.value === 'glazing') {
    // 施釉后生釉色
    baseFill = selectedGlaze.value.baseColor
    rimColor = selectedGlaze.value.rimColor
    footColor = selectedGlaze.value.footColor
  } else if (currentStep.value === 'firing') {
    // 柴烧过程中色彩根据窑温渐变
    if (kilnTemp.value < 400) {
      baseFill = '#b8a690'
    } else if (kilnTemp.value < 800) {
      baseFill = '#c4623c' // 红热
    } else if (kilnTemp.value < 1150) {
      baseFill = '#df8244' // 金红
    } else {
      // 1280°C 熔融玻化
      baseFill = selectedGlaze.value.baseColor
    }
  } else if (currentStep.value === 'crack' || currentStep.value === 'tapping') {
    // 烧成瓷器
    baseFill = selectedGlaze.value.baseColor
    rimColor = selectedGlaze.value.rimColor
    footColor = selectedGlaze.value.footColor
  }

  // 构建左右闭合多边形路径
  ctx.beginPath()
  // 右侧由上到下
  for (let i = 0; i < numSlices; i++) {
    const yPct = i / (numSlices - 1)
    const py = topY + yPct * maxH
    const r = (profile[i] ?? 0.3) * maxRad
    if (i === 0) {
      ctx.moveTo(cx + r, py)
    } else {
      ctx.lineTo(cx + r, py)
    }
  }
  // 左侧由下到上
  for (let i = numSlices - 1; i >= 0; i--) {
    const yPct = i / (numSlices - 1)
    const py = topY + yPct * maxH
    const r = (profile[i] ?? 0.3) * maxRad
    ctx.lineTo(cx - r, py)
  }
  ctx.closePath()

  // 填充瓷体渐变（表现温润三维圆柱柱面光照）
  const bodyGrad = ctx.createLinearGradient(cx - maxRad * 0.8, cy, cx + maxRad * 0.8, cy)
  bodyGrad.addColorStop(0, rimColor)
  bodyGrad.addColorStop(0.28, baseFill)
  bodyGrad.addColorStop(0.65, '#ffffff')
  bodyGrad.addColorStop(0.82, baseFill)
  bodyGrad.addColorStop(1, footColor)

  ctx.fillStyle = bodyGrad
  ctx.fill()

  // 器物墨线勾勒
  ctx.strokeStyle = '#322416'
  ctx.lineWidth = 1.8
  ctx.stroke()

  // 口沿与底足椭圆透视
  const topR = (profile[0] ?? 0.3) * maxRad
  const botR = (profile[numSlices - 1] ?? 0.3) * maxRad

  // 口沿
  ctx.fillStyle = rimColor
  ctx.beginPath()
  ctx.ellipse(cx, topY, topR, topR * 0.22, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // 口沿内膛凹陷
  ctx.fillStyle = '#221810'
  ctx.beginPath()
  ctx.ellipse(cx, topY, topR * 0.75, topR * 0.16, 0, 0, Math.PI * 2)
  ctx.fill()

  // 圈足
  ctx.beginPath()
  ctx.ellipse(cx, topY + maxH, botR, botR * 0.2, 0, 0, Math.PI * 2)
  ctx.stroke()

  // 若在拉坯阶段，绘制水平拉坯旋纹与手捏控制点
  if (currentStep.value === 'throwing') {
    drawThrowingGuides(ctx, cx, topY, maxH, maxRad, profile)
  }

  ctx.restore()
}

// 绘制拉坯阶段的水平旋纹与触控辅佐标尺
function drawThrowingGuides(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  maxH: number,
  maxRad: number,
  profile: number[]
): void {
  ctx.save()
  // 水平拉坯旋纹
  ctx.strokeStyle = 'rgba(74, 55, 38, 0.2)'
  ctx.lineWidth = 1
  const numSlices = profile.length
  for (let i = 2; i < numSlices - 2; i += 3) {
    const yPct = i / (numSlices - 1)
    const py = topY + yPct * maxH
    const r = (profile[i] ?? 0.3) * maxRad
    ctx.beginPath()
    ctx.ellipse(cx, py, r, r * 0.16, 0, 0, Math.PI)
    ctx.stroke()
  }

  // 左右控制外廓线与抓手高亮
  ctx.strokeStyle = 'rgba(166, 43, 33, 0.45)'
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  for (let i = 0; i < numSlices; i++) {
    const yPct = i / (numSlices - 1)
    const py = topY + yPct * maxH
    const r = (profile[i] ?? 0.3) * maxRad
    if (i === 0) ctx.moveTo(cx + r, py)
    else ctx.lineTo(cx + r, py)
  }
  ctx.stroke()
  ctx.beginPath()
  for (let i = 0; i < numSlices; i++) {
    const yPct = i / (numSlices - 1)
    const py = topY + yPct * maxH
    const r = (profile[i] ?? 0.3) * maxRad
    if (i === 0) ctx.moveTo(cx - r, py)
    else ctx.lineTo(cx - r, py)
  }
  ctx.stroke()
  ctx.setLineDash([])

  // 提示文本
  ctx.fillStyle = '#b83b26'
  ctx.font = 'bold 11px serif'
  ctx.textAlign = 'center'
  ctx.fillText('【按住胎壁水平推拉 · 自由捏塑瓶颈与丰腹】', cx, topY - 18)
  ctx.restore()
}

// 绘制冰裂开片断纹网络
function drawCrackleNetwork(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  for (const edge of crackEdges.value) {
    if (edge.progress <= 0) continue

    const { from, to, type, progress } = edge
    const curX = from.x + (to.x - from.x) * progress
    const curY = from.y + (to.y - from.y) * progress

    if (type === 'iron') {
      // 铁线：粗重深黑
      ctx.strokeStyle = 'rgba(28, 20, 15, 0.85)'
      ctx.lineWidth = 1.8
    } else {
      // 金丝：细密茶金
      ctx.strokeStyle = 'rgba(189, 142, 60, 0.75)'
      ctx.lineWidth = 1.0
    }

    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(curX, curY)
    ctx.stroke()
  }
  ctx.restore()
}

// 绘制叩瓷声波涟漪
function drawTapRipples(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  for (const r of tapRipples.value) {
    ctx.strokeStyle = `rgba(184, 59, 38, ${r.alpha})`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

// 绘制柴窑烧造火光氛围
function drawKilnFireGlow(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save()
  const intensity = Math.min(1, kilnTemp.value / 1280)
  const glow = ctx.createRadialGradient(w * 0.45, h * 0.52, 60, w * 0.45, h * 0.52, w * 0.5)
  glow.addColorStop(0, `rgba(235, 90, 30, ${0.35 * intensity})`)
  glow.addColorStop(0.7, `rgba(180, 40, 10, ${0.15 * intensity})`)
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')

  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)

  // 实时显示窑温仪表
  ctx.fillStyle = 'rgba(244, 239, 227, 0.92)'
  ctx.strokeStyle = '#8c7865'
  ctx.lineWidth = 1
  ctx.fillRect(24, 28, 200, 95)
  ctx.strokeRect(24, 28, 200, 95)

  ctx.fillStyle = '#b83b26'
  ctx.font = 'bold 12px serif'
  ctx.fillText('松柴龙窑实时热工', 36, 48)

  ctx.fillStyle = '#3a2b1f'
  ctx.font = '11px serif'
  ctx.fillText(`炉火温度：${Math.round(kilnTemp.value)} °C / 1280 °C`, 36, 68)
  ctx.fillText(`投松柴：${pineWoodSticks.value} 枝  风箱：${bellowsDraft.value}%`, 36, 88)
  ctx.fillText(kilnTemp.value >= 1260 ? '【强还原焰 · 玻化大成】' : kilnTemp.value >= 900 ? '【高温烧结中】' : '【氧化素烧中】', 36, 108)

  ctx.restore()
}

// 调整画布物理像素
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
  <div class="ceramics-container">
    <!-- 顶部标题栏 -->
    <header class="ceramics-header">
      <div class="ch-badge">
        <span class="ch-seal">官窑</span>
        <div class="ch-titles">
          <h1 class="ch-main">大宋官窑瓷艺工坊 · 案头陶车与冰裂开片神机</h1>
          <p class="ch-sub">汝 · 官 · 哥 · 钧 · 定五大名窑造物物理 · 陶车拉坯 · 柴窑升温 · 冰裂开片 · 叩瓷辨声</p>
        </div>
      </div>

      <div class="ch-actions">
        <!-- 工序进度步进 -->
        <div class="ch-steps">
          <button
            class="ch-step-btn"
            :class="{ active: currentStep === 'throwing' }"
            @click="currentStep = 'throwing'; sfx.blip()"
          >
            1. 陶车拉坯
          </button>
          <button
            class="ch-step-btn"
            :class="{ active: currentStep === 'glazing' }"
            @click="currentStep = 'glazing'; sfx.blip()"
          >
            2. 选配名釉
          </button>
          <button
            class="ch-step-btn"
            :class="{ active: currentStep === 'firing' }"
            @click="currentStep = 'firing'; sfx.blip()"
          >
            3. 松柴古窑
          </button>
          <button
            class="ch-step-btn"
            :class="{ active: currentStep === 'crack' }"
            @click="currentStep = 'crack'; sfx.blip()"
          >
            4. 冰裂开片
          </button>
          <button
            class="ch-step-btn"
            :class="{ active: currentStep === 'tapping' }"
            @click="currentStep = 'tapping'; sfx.blip()"
          >
            5. 案头叩瓷
          </button>
        </div>

        <button class="btn-cert" @click="exportCertificate" title="导出《御窑金石鉴藏谱》高清宣纸图卷">
          拓印鉴藏谱
        </button>
      </div>
    </header>

    <!-- 工作台双栏布局 -->
    <div class="ceramics-workspace">
      <!-- 画布主视窗 -->
      <div class="canvas-panel">
        <canvas
          ref="canvasRef"
          class="ceramics-canvas"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerup="handlePointerUp"
          @click="currentStep === 'tapping' ? tapPorcelain($event) : undefined"
        ></canvas>

        <!-- 悬浮工序控制工具条 -->
        <div class="floating-controls">
          <!-- 阶段 1: 拉坯调控 -->
          <template v-if="currentStep === 'throwing'">
            <div class="fc-group">
              <span class="fc-label">陶车转速：{{ wheelSpeedRPM }} RPM</span>
              <input
                v-model.number="wheelSpeedRPM"
                type="range"
                min="0"
                max="150"
                step="5"
                class="fc-slider"
              />
            </div>
            <div class="fc-group">
              <span class="fc-label">泥料湿润：{{ wetness }}%</span>
              <input
                v-model.number="wetness"
                type="range"
                min="30"
                max="100"
                step="5"
                class="fc-slider"
              />
            </div>
          </template>

          <!-- 阶段 2: 施釉调控 -->
          <template v-else-if="currentStep === 'glazing'">
            <span class="fc-hint">已选配【{{ selectedGlaze.name }}】秘色生釉，点击下一步投柴进窑烧造。</span>
          </template>

          <!-- 阶段 3: 柴烧控火 -->
          <template v-else-if="currentStep === 'firing'">
            <button class="fc-btn fire" @click="addPineWood">
              投松木薪柴（+120°C）
            </button>
            <button class="fc-btn bellows" @click="pumpBellows">
              拉动双动风箱（送风）
            </button>
            <button
              v-if="!isFiring"
              class="fc-btn primary"
              @click="startFiring"
            >
              闭炉大火攻烧至 1280°C
            </button>
          </template>

          <!-- 阶段 4: 冰裂开片 -->
          <template v-else-if="currentStep === 'crack'">
            <button
              class="fc-btn crack"
              :disabled="isCracking"
              @click="triggerCrack"
            >
              {{ isCracking ? `冰裂应力蔓延中 (${crackProgress}%)` : '开窑急冷 · 催发百圾碎' }}
            </button>
          </template>

          <!-- 阶段 5: 叩瓷辨声 -->
          <template v-else-if="currentStep === 'tapping'">
            <span class="fc-hint">以箸叩瓷：点击瓷尊「口沿」、「腹身」、「圈足」，辨听纯净金石清磬泛音。</span>
          </template>
        </div>
      </div>

      <!-- 右侧经纬控制与典籍考工面板 -->
      <aside class="sidebar-panel">
        <!-- 经典宋瓷器型选择 -->
        <section class="sb-card preset-card">
          <div class="sc-head">
            <span class="sc-title">宋代官样经典器型</span>
          </div>
          <div class="preset-grid">
            <button
              v-for="p in PRESET_FORMS"
              :key="p.id"
              class="preset-btn"
              :class="{ active: currentPresetId === p.id }"
              @click="selectPreset(p)"
            >
              <span class="pb-name">{{ p.name }}</span>
              <span class="pb-desc">{{ p.desc }}</span>
            </button>
          </div>
        </section>

        <!-- 五大名窑秘色釉彩选择 -->
        <section class="sb-card glaze-card">
          <div class="sc-head">
            <span class="sc-title">五大名窑御制秘釉</span>
          </div>
          <div class="glaze-list">
            <div
              v-for="g in KILN_GLAZES"
              :key="g.id"
              class="glaze-item"
              :class="{ active: selectedGlaze.id === g.id }"
              @click="selectGlaze(g)"
            >
              <div class="gi-badge" :style="{ backgroundColor: g.baseColor }"></div>
              <div class="gi-info">
                <span class="gi-name">{{ g.name }}</span>
                <span class="gi-feature">{{ g.feature }}</span>
                <small class="gi-desc">{{ g.desc }}</small>
              </div>
            </div>
          </div>
        </section>

        <!-- 宋代陶工典籍考据 -->
        <section class="sb-card books-card">
          <div class="sc-head">
            <span class="sc-title">宋代造物典籍考据</span>
          </div>
          <div class="book-tabs">
            <button
              v-for="(bk, idx) in ANCIENT_BOOKS"
              :key="bk.title"
              class="book-tab"
              :class="{ active: activeBookIndex === idx }"
              @click="activeBookIndex = idx; sfx.blip()"
            >
              {{ bk.title }}
            </button>
          </div>
          <div class="book-content">
            <div class="bc-author">{{ ANCIENT_BOOKS[activeBookIndex]?.dynasty }} · {{ ANCIENT_BOOKS[activeBookIndex]?.author }}</div>
            <blockquote class="bc-quote">{{ ANCIENT_BOOKS[activeBookIndex]?.quote }}</blockquote>
            <p class="bc-annot">{{ ANCIENT_BOOKS[activeBookIndex]?.annotation }}</p>
          </div>
        </section>

        <!-- 陶工实录日志 -->
        <section class="sb-card log-card">
          <div class="sc-head">
            <span class="sc-title">案头陶工日录</span>
            <small class="sc-count">{{ craftLogs.length }} 条实录</small>
          </div>
          <ul class="log-list">
            <li v-for="l in craftLogs" :key="l.id" class="log-item">
              <span class="log-stage">{{ l.stage }}</span>
              <span class="log-text">{{ l.text }}</span>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.ceramics-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f7f3ea;
  color: #2b2118;
  font-family: var(--font-body, serif);
  overflow: hidden;
}

/* 顶部标题栏 */
.ceramics-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-2) var(--sp-4);
  background: #f0e6d2;
  border-bottom: 2px solid #cfbfa8;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.ch-badge {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.ch-seal {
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

.ch-main {
  margin: 0;
  font-family: var(--display, serif);
  font-size: 1.25rem;
  font-weight: bold;
  color: #3b2c1e;
  letter-spacing: 0.04em;
}

.ch-sub {
  margin: 2px 0 0 0;
  font-size: 0.78rem;
  color: #7d6852;
}

.ch-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.ch-steps {
  display: flex;
  background: #e4d8c2;
  border-radius: 4px;
  padding: 2px;
  gap: 2px;
}

.ch-step-btn {
  border: none;
  background: transparent;
  color: #5d4834;
  font-family: var(--display, serif);
  font-size: 0.82rem;
  padding: 5px 11px;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.ch-step-btn:hover {
  background: rgba(255, 255, 255, 0.4);
}

.ch-step-btn.active {
  background: #3b2c1e;
  color: #f7f3ea;
  font-weight: bold;
}

.btn-cert {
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

.btn-cert:hover {
  background: #8e231a;
}

/* 主工作台双栏 */
.ceramics-workspace {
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
  background: #faf7ee;
  overflow: hidden;
}

.ceramics-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: crosshair;
  touch-action: none;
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

.fc-slider {
  width: 90px;
  accent-color: #a62b21;
  cursor: pointer;
}

.fc-hint {
  font-size: 0.82rem;
  color: #4a3726;
  font-family: var(--display, serif);
}

.fc-btn {
  border: none;
  font-family: var(--display, serif);
  font-size: 0.85rem;
  font-weight: bold;
  padding: 6px 14px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.fc-btn.fire {
  background: #b83b26;
  color: #fff;
}

.fc-btn.bellows {
  background: #5d4734;
  color: #faf6ee;
}

.fc-btn.primary {
  background: #2e6b46;
  color: #fff;
}

.fc-btn.crack {
  background: #345579;
  color: #fff;
}

.fc-btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
}

.fc-btn:disabled {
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

.sc-count {
  font-size: 0.72rem;
  color: #8c7865;
}

/* 经典器型网格 */
.preset-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.preset-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 6px 8px;
  background: #fff;
  border: 1px solid #d4c7b5;
  border-radius: 3px;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
}

.preset-btn:hover {
  background: #f5eedf;
}

.preset-btn.active {
  background: #3b2c1e;
  border-color: #3b2c1e;
}

.preset-btn .pb-name {
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 0.82rem;
  color: #3b2c1e;
}

.preset-btn.active .pb-name {
  color: #dfc888;
}

.preset-btn .pb-desc {
  font-size: 0.68rem;
  color: #7d6852;
  margin-top: 2px;
  line-height: 1.3;
}

.preset-btn.active .pb-desc {
  color: #eee4d1;
}

/* 名窑列表 */
.glaze-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.glaze-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  background: #fff;
  border: 1px solid #d4c7b5;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.glaze-item:hover {
  background: #f7f2e7;
}

.glaze-item.active {
  background: #f3edd9;
  border-color: #a62b21;
}

.gi-badge {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid #5d4734;
  flex-shrink: 0;
}

.gi-info {
  display: flex;
  flex-direction: column;
}

.gi-name {
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 0.84rem;
  color: #3b2c1e;
}

.gi-feature {
  font-size: 0.72rem;
  color: #b83b26;
  margin-top: 1px;
}

.gi-desc {
  font-size: 0.68rem;
  color: #7d6852;
  line-height: 1.35;
  margin-top: 2px;
}

/* 典籍选项卡 */
.book-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 8px;
}

.book-tab {
  flex: 1;
  padding: 4px 0;
  background: #eee4d1;
  border: 1px solid #d8ccbc;
  font-size: 0.75rem;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.12s ease;
}

.book-tab.active {
  background: #3b2c1e;
  color: #f7f3ea;
  border-color: #3b2c1e;
}

.book-content {
  background: #f8f4ec;
  padding: 8px;
  border-radius: 3px;
}

.bc-author {
  font-size: 0.72rem;
  color: #a62b21;
  font-weight: bold;
  margin-bottom: 4px;
}

.bc-quote {
  margin: 0 0 6px 0;
  padding-left: 8px;
  border-left: 2px solid #a62b21;
  font-size: 0.75rem;
  color: #6a4a35;
  font-style: italic;
  line-height: 1.45;
}

.bc-annot {
  margin: 0;
  font-size: 0.72rem;
  color: #4a3726;
  line-height: 1.4;
}

/* 日志列表 */
.log-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 130px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.log-item {
  display: flex;
  gap: 6px;
  font-size: 0.72rem;
  line-height: 1.35;
  padding: 4px 6px;
  background: #f4efe4;
  border-radius: 2px;
}

.log-stage {
  color: #b83b26;
  font-weight: bold;
  flex-shrink: 0;
}

.log-text {
  color: #4a3726;
}

@media (max-width: 900px) {
  .ceramics-workspace {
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
