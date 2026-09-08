<script setup lang="ts">
/**
 * 案头影戏云台 · 华县皮影多关节操弄工坊
 * ========================================
 * 人类非物质文化遗产 · 中国皮影戏（Shadow Puppetry）
 * 2D Canvas 60FPS 骨骼动力学与双骨骼反向运动学（2-Bone IK）解算引擎。
 * 纯 Web Audio 戏曲武场「锣鼓经」物理建模合成（堂鼓、大锣、小锣、梆子、齐钹）。
 * 三竹签实时操弄、下肢重力单摆惯性、油灯摇曳与半影漫射、大宋朱墨刻本戏折子导出。
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

type HeroId = 'sun' | 'guan' | 'mu'

interface HeroInfo {
  id: HeroId
  name: string
  title: string
  dynasty: string
  weaponName: string
  quote: string
  source: string
  desc: string
  primaryColor: string
  accentColor: string
}

const HEROES: Record<HeroId, HeroInfo> = {
  sun: {
    id: 'sun',
    name: '齐天大圣 · 美猴王',
    title: '大闹天宫 · 灵动神巧',
    dynasty: '明 · 吴承恩《西游记》',
    weaponName: '如意金箍棒',
    quote: '三尺生绢做戏台，全凭十指逞诙谐。一口道尽千古事，双手对舞百万兵。',
    source: '陕西华县皮影老艺人唱词',
    desc: '猴王头戴紫金冠、双插雉鸡翎，身着黄金锁子甲，手持如意金箍棒。肢节灵动翻飞，可腾云舞棍，活泼机巧至极。',
    primaryColor: '#c28b28',
    accentColor: '#a62424',
  },
  guan: {
    id: 'guan',
    name: '关圣帝君 · 关云长',
    title: '单刀赴会 · 威武忠义',
    dynasty: '元明 · 罗贯中《三国演义》',
    weaponName: '青龙偃月刀',
    quote: '青龙刀横斩奸佞，赤兔马踏破关山。灯下读春秋，千秋凛凛生。',
    source: '关公折子戏唱本',
    desc: '红脸丹凤眼，卧蚕眉五绺长髯，头戴夫子巾，身披鹦哥绿蟒袍。青龙偃月刀挥洒威猛霸气，举手投足尽显武圣雄风。',
    primaryColor: '#2b5e40',
    accentColor: '#962b2b',
  },
  mu: {
    id: 'mu',
    name: '巾帼英烈 · 穆桂英',
    title: '大破天门 · 飒爽英姿',
    dynasty: '宋元 · 杨家将演义',
    weaponName: '梨花双头枪',
    quote: '辕门斩子定军谋，天门阵前显奇能。谁说女子不如男，披挂上阵扫边关。',
    source: '杨门女将评书残卷',
    desc: '七星额子插双凤翎，粉面桃花点朱唇，身扎四面靠旗，手握红缨双枪。进退如电，枪花如落雪，尽显巾帼风采。',
    primaryColor: '#943242',
    accentColor: '#305c75',
  },
}

const currentHeroId = ref<HeroId>('sun')
const currentHero = computed(() => HEROES[currentHeroId.value])

// 亮子（幕布）光影属性
const closeness = ref(92) // 贴幕度 0%~100%（越贴近幕布影越清晰，越远半影虚化越大）

// 动作特技状态
const isSpinningWeapon = ref(false)
const isPosing = ref(false)
const isAcrobating = ref(false)
const isAutoShow = ref(false)
let autoShowTimer: number | null = null

// Canvas 引用与物理系统
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null

// 皮影骨骼物理坐标（以影幕世界坐标为基准）
interface PuppetSkeleton {
  // 躯干大签挂点（脖颈中心）
  bodyX: number
  bodyY: number
  bodyAngle: number
  bodyVx: number
  bodyVy: number

  // 控制棒把手位置
  rodBodyX: number
  rodBodyY: number
  rodHandLX: number
  rodHandLY: number
  rodHandRX: number
  rodHandRY: number

  // 下肢关节（单摆物理驱动）
  hipAngleL: number
  kneeAngleL: number
  hipAngleR: number
  kneeAngleR: number
  legVelL: number
  legVelR: number

  // 武器与飘带状态
  weaponAngle: number
  ribbonPhases: number[]
}

const skeleton = ref<PuppetSkeleton>({
  bodyX: 420,
  bodyY: 260,
  bodyAngle: 0,
  bodyVx: 0,
  bodyVy: 0,

  rodBodyX: 420,
  rodBodyY: 260,
  rodHandLX: 330,
  rodHandLY: 270,
  rodHandRX: 510,
  rodHandRY: 230,

  hipAngleL: 0.1,
  kneeAngleL: 0.1,
  hipAngleR: -0.1,
  kneeAngleR: 0.05,
  legVelL: 0,
  legVelR: 0,

  weaponAngle: -0.4,
  ribbonPhases: [0, 0, 0, 0],
})

// 鼠标/手势拖拽竹签交互
type DragTarget = 'body' | 'handL' | 'handR' | null
const activeDrag = ref<DragTarget>(null)
let dragOffsetX = 0
let dragOffsetY = 0

// 戏曲打击乐锣鼓点
interface PercussionItem {
  id: string
  name: string
  key: string
  sound: () => void
  desc: string
}

const PERCUSSIONS: PercussionItem[] = [
  { id: 'drum', name: '堂鼓 (咚)', key: 'D', sound: () => sfx.tanggu(0.09), desc: '低沉浑厚，号令三军' },
  { id: 'daluo', name: '大锣 (仓)', key: 'G', sound: () => sfx.daluo(0.095), desc: '雄浑滑音，将帅出场' },
  { id: 'xiaoluo', name: '小锣 (台)', key: 'X', sound: () => sfx.xiaoluo(0.065), desc: '清脆上扬，生旦碎步' },
  { id: 'bangzi', name: '梆子 (笃)', key: 'B', sound: () => sfx.bangzi(0.075), desc: '硬木清脆，节拍骨干' },
  { id: 'cymbals', name: '齐钹 (齐)', key: 'C', sound: () => sfx.cymbals(0.07), desc: '铜片相击，金铁交鸣' },
]

function hitPercussion(p: PercussionItem): void {
  p.sound()
}

// 演奏传世锣鼓经
function playPattern(pattern: 'jijifeng' | 'sijitou' | 'fengyun'): void {
  sfx.tick()
  let seq: Array<{ delay: number; act: () => void }> = []

  if (pattern === 'jijifeng') {
    // 急急风：仓-仓-仓-仓-台-仓！
    seq = [
      { delay: 0, act: () => sfx.daluo() },
      { delay: 180, act: () => sfx.daluo() },
      { delay: 360, act: () => sfx.daluo() },
      { delay: 540, act: () => sfx.xiaoluo() },
      { delay: 720, act: () => sfx.cymbals() },
      { delay: 900, act: () => { sfx.daluo(); sfx.tanggu() } },
    ]
  } else if (pattern === 'sijitou') {
    // 四击头：仓-七-台-仓！
    seq = [
      { delay: 0, act: () => sfx.daluo() },
      { delay: 280, act: () => sfx.cymbals() },
      { delay: 560, act: () => sfx.xiaoluo() },
      { delay: 840, act: () => { sfx.daluo(); sfx.tanggu() } },
    ]
  } else {
    // 风云骤：连环堂鼓密击
    seq = [
      { delay: 0, act: () => sfx.bangzi() },
      { delay: 120, act: () => sfx.tanggu() },
      { delay: 220, act: () => sfx.tanggu() },
      { delay: 310, act: () => sfx.tanggu() },
      { delay: 390, act: () => sfx.tanggu() },
      { delay: 460, act: () => sfx.cymbals() },
      { delay: 600, act: () => sfx.daluo() },
    ]
  }

  seq.forEach((item) => {
    window.setTimeout(() => {
      item.act()
    }, item.delay)
  })
}

// 招式 1：舞棍 / 挥刀
function triggerSpinWeapon(): void {
  if (isSpinningWeapon.value) return
  isSpinningWeapon.value = true
  playPattern('jijifeng')

  let count = 0
  const timer = window.setInterval(() => {
    skeleton.value.weaponAngle += 0.8
    // 左右手随之交替摆动
    skeleton.value.rodHandRX += Math.sin(count) * 12
    skeleton.value.rodHandRY += Math.cos(count) * 12
    count++
    if (count > 16) {
      clearInterval(timer)
      isSpinningWeapon.value = false
      skeleton.value.weaponAngle = -0.4
    }
  }, 40)
}

// 招式 2：起霸亮相
function triggerPose(): void {
  if (isPosing.value) return
  isPosing.value = true
  sfx.tanggu()
  window.setTimeout(() => sfx.cymbals(), 250)
  window.setTimeout(() => sfx.daluo(), 500)

  // 亮相造型：右手高擎，左手按剑/叉腰，昂首展胸
  skeleton.value.rodHandRX = skeleton.value.bodyX + 90
  skeleton.value.rodHandRY = skeleton.value.bodyY - 100
  skeleton.value.rodHandLX = skeleton.value.bodyX - 80
  skeleton.value.rodHandLY = skeleton.value.bodyY + 30
  skeleton.value.bodyAngle = -0.15

  window.setTimeout(() => {
    skeleton.value.bodyAngle = 0
    isPosing.value = false
  }, 1600)
}

// 招式 3：筋斗云腾空
function triggerAcrobat(): void {
  if (isAcrobating.value) return
  isAcrobating.value = true
  playPattern('sijitou')

  const startY = skeleton.value.bodyY
  let t = 0
  const jumpTimer = window.setInterval(() => {
    t += 0.08
    const jumpH = Math.sin(t * Math.PI) * 140
    skeleton.value.bodyY = startY - jumpH
    skeleton.value.rodBodyY = skeleton.value.bodyY
    skeleton.value.bodyAngle = t * Math.PI * 2 // 360 度后空翻

    if (t >= 1) {
      clearInterval(jumpTimer)
      skeleton.value.bodyY = startY
      skeleton.value.rodBodyY = startY
      skeleton.value.bodyAngle = 0
      isAcrobating.value = false
      sfx.tanggu(0.1)
    }
  }, 30)
}

// 自动演戏模式
function toggleAutoShow(): void {
  if (isAutoShow.value) {
    isAutoShow.value = false
    if (autoShowTimer !== null) clearInterval(autoShowTimer)
  } else {
    isAutoShow.value = true
    let phase = 0
    autoShowTimer = window.setInterval(() => {
      phase++
      if (phase % 4 === 1) triggerSpinWeapon()
      else if (phase % 4 === 2) triggerPose()
      else if (phase % 4 === 3) triggerAcrobat()
      else {
        // 自主踱步
        skeleton.value.bodyX = 360 + Math.sin(phase) * 120
        skeleton.value.rodBodyX = skeleton.value.bodyX
      }
    }, 2800)
  }
}

// 双骨骼解析反向运动学 (2-Bone Analytical IK)
function solve2BoneIK(
  rootX: number,
  rootY: number,
  targetX: number,
  targetY: number,
  l1: number,
  l2: number,
  flip = false
): { elbowX: number; elbowY: number } {
  const dx = targetX - rootX
  const dy = targetY - rootY
  const dist = Math.min(l1 + l2 - 0.001, Math.max(Math.abs(l1 - l2) + 0.001, Math.hypot(dx, dy)))

  const baseAngle = Math.atan2(dy, dx)
  const cosAlpha = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)
  const alpha = Math.acos(Math.max(-1, Math.min(1, cosAlpha)))

  const shoulderAngle = flip ? baseAngle - alpha : baseAngle + alpha
  const elbowX = rootX + Math.cos(shoulderAngle) * l1
  const elbowY = rootY + Math.sin(shoulderAngle) * l1

  return { elbowX, elbowY }
}

// 渲染循环与骨骼物理
let flameWave = 0
function drawPuppet(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  flameWave += 0.05
  const s = skeleton.value
  const hero = currentHero.value

  // 1. 白布影幕（亮子）底色与桐油青灯光斑
  const grad = ctx.createRadialGradient(
    w / 2 + Math.sin(flameWave) * 10,
    h / 2 + Math.cos(flameWave * 0.8) * 8,
    40,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.65
  )
  grad.addColorStop(0, '#faf2e3')
  grad.addColorStop(0.5, '#ede0c8')
  grad.addColorStop(1, '#cbba9f')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 影幕木质四周边框
  ctx.strokeStyle = '#2b1e16'
  ctx.lineWidth = 14
  ctx.strokeRect(7, 7, w - 14, h - 14)
  ctx.lineWidth = 2
  ctx.strokeStyle = '#dfc888'
  ctx.strokeRect(16, 16, w - 32, h - 32)

  // 2. 半影虚化与投影滤镜（依据贴幕度 closeness）
  const blurPx = Math.max(0, (100 - closeness.value) * 0.18)
  ctx.save()
  ctx.filter = `blur(${blurPx.toFixed(1)}px)`

  // 3. 躯干跟随大签
  s.bodyX += (s.rodBodyX - s.bodyX) * 0.18
  s.bodyY += (s.rodBodyY - s.bodyY) * 0.18

  // 下肢单摆重力与惯性
  const bodyVx = s.rodBodyX - s.bodyX
  s.legVelL = (s.legVelL - s.hipAngleL * 0.06 - bodyVx * 0.015) * 0.94
  s.hipAngleL += s.legVelL
  s.legVelR = (s.legVelR - s.hipAngleR * 0.06 + bodyVx * 0.015) * 0.94
  s.hipAngleR += s.legVelR

  ctx.save()
  ctx.translate(s.bodyX, s.bodyY)
  ctx.rotate(s.bodyAngle)

  // A. 披风与带饰 (背后层)
  ctx.fillStyle = hero.accentColor
  ctx.beginPath()
  ctx.moveTo(-10, -20)
  ctx.quadraticCurveTo(-45 - Math.sin(flameWave) * 8, 40, -35, 90)
  ctx.lineTo(-5, 80)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // B. 下肢（左右大腿与小腿）
  const drawLeg = (isRight: boolean) => {
    const hipX = isRight ? 12 : -12
    const hipY = 40
    const hipA = isRight ? s.hipAngleR : s.hipAngleL

    ctx.save()
    ctx.translate(hipX, hipY)
    ctx.rotate(hipA)

    // 大腿
    ctx.fillStyle = '#1c1917'
    ctx.strokeStyle = hero.primaryColor
    ctx.lineWidth = 3
    ctx.fillRect(-6, 0, 12, 45)
    ctx.strokeRect(-6, 0, 12, 45)

    // 膝盖与小腿
    ctx.translate(0, 45)
    ctx.rotate(isRight ? 0.1 : 0.15)
    ctx.fillStyle = '#2d251e'
    ctx.fillRect(-5, 0, 10, 48)
    ctx.strokeRect(-5, 0, 10, 48)

    // 戏靴
    ctx.fillStyle = '#111'
    ctx.beginPath()
    ctx.moveTo(-6, 48)
    ctx.lineTo(16, 56)
    ctx.lineTo(14, 62)
    ctx.lineTo(-6, 60)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }
  drawLeg(false)
  drawLeg(true)

  // C. 躯干胸甲 (镂空雕花质感)
  ctx.fillStyle = hero.primaryColor
  ctx.strokeStyle = '#1a140e'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-22, -35)
  ctx.lineTo(22, -35)
  ctx.lineTo(16, 40)
  ctx.lineTo(-16, 40)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // 胸前兽面甲纹饰
  ctx.fillStyle = '#dfc888'
  ctx.beginPath()
  ctx.arc(0, 2, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // D. 头部与冠羽
  ctx.save()
  ctx.translate(0, -56)
  // 头部剪影
  ctx.fillStyle = '#1c1917'
  ctx.beginPath()
  ctx.arc(0, 0, 20, 0, Math.PI * 2)
  ctx.fill()

  // 面具雕花朱砂彩绘
  ctx.fillStyle = '#991b1b'
  ctx.beginPath()
  ctx.arc(4, 0, 8, 0, Math.PI * 2)
  ctx.fill()

  // 雉鸡翎 (双翎飘动)
  ctx.strokeStyle = '#c9ab6f'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, -18)
  ctx.quadraticCurveTo(-40 + Math.sin(flameWave * 1.2) * 15, -90, -70, -130)
  ctx.moveTo(0, -18)
  ctx.quadraticCurveTo(30 + Math.sin(flameWave * 1.5) * 15, -85, 60, -125)
  ctx.stroke()
  ctx.restore()

  ctx.restore() // 结束躯干坐标系

  // E. 双臂与双手（2-Bone IK 解算）
  const armLen1 = 44
  const armLen2 = 42

  // 左手臂
  const shoulderLX = s.bodyX - 22
  const shoulderLY = s.bodyY - 30
  const ikLeft = solve2BoneIK(shoulderLX, shoulderLY, s.rodHandLX, s.rodHandLY, armLen1, armLen2, true)

  ctx.strokeStyle = '#1c1917'
  ctx.lineWidth = 9
  ctx.lineCap = 'round'
  // 大臂
  ctx.beginPath()
  ctx.moveTo(shoulderLX, shoulderLY)
  ctx.lineTo(ikLeft.elbowX, ikLeft.elbowY)
  ctx.stroke()
  // 小臂
  ctx.beginPath()
  ctx.moveTo(ikLeft.elbowX, ikLeft.elbowY)
  ctx.lineTo(s.rodHandLX, s.rodHandLY)
  ctx.stroke()

  // 右手臂 (持武器)
  const shoulderRX = s.bodyX + 22
  const shoulderRY = s.bodyY - 30
  const ikRight = solve2BoneIK(shoulderRX, shoulderRY, s.rodHandRX, s.rodHandRY, armLen1, armLen2, false)

  ctx.strokeStyle = '#1c1917'
  ctx.lineWidth = 9
  ctx.beginPath()
  ctx.moveTo(shoulderRX, shoulderRY)
  ctx.lineTo(ikRight.elbowX, ikRight.elbowY)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(ikRight.elbowX, ikRight.elbowY)
  ctx.lineTo(s.rodHandRX, s.rodHandRY)
  ctx.stroke()

  // F. 兵刃与武器绘制
  ctx.save()
  ctx.translate(s.rodHandRX, s.rodHandRY)
  ctx.rotate(s.weaponAngle)

  if (currentHeroId.value === 'sun') {
    // 如意金箍棒 (两头金箍中一段乌铁)
    ctx.lineWidth = 7
    ctx.strokeStyle = '#1c1917'
    ctx.beginPath()
    ctx.moveTo(0, -95)
    ctx.lineTo(0, 95)
    ctx.stroke()
    // 金箍
    ctx.strokeStyle = '#dfc888'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(0, -95)
    ctx.lineTo(0, -70)
    ctx.moveTo(0, 70)
    ctx.lineTo(0, 95)
    ctx.stroke()
  } else if (currentHeroId.value === 'guan') {
    // 青龙偃月刀
    ctx.lineWidth = 5
    ctx.strokeStyle = '#3d2b1f'
    ctx.beginPath()
    ctx.moveTo(0, 110)
    ctx.lineTo(0, -75)
    ctx.stroke()
    // 刀头
    ctx.fillStyle = '#2c4a3e'
    ctx.strokeStyle = '#dfc888'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-4, -75)
    ctx.quadraticCurveTo(-35, -110, -2, -145)
    ctx.quadraticCurveTo(15, -110, 4, -75)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else {
    // 穆桂英双头枪
    ctx.lineWidth = 4
    ctx.strokeStyle = '#221c17'
    ctx.beginPath()
    ctx.moveTo(0, -90)
    ctx.lineTo(0, 90)
    ctx.stroke()
    // 红缨
    ctx.fillStyle = '#8b1e1e'
    ctx.beginPath()
    ctx.arc(0, -75, 7, 0, Math.PI * 2)
    ctx.arc(0, 75, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  ctx.restore() // 结束半影滤镜

  // 4. 操弄竹签（真实呈现连接手柄的细竹签）
  ctx.strokeStyle = 'rgba(92, 64, 40, 0.65)'
  ctx.lineWidth = 2
  // 大签 (脖颈)
  ctx.beginPath()
  ctx.moveTo(s.bodyX, s.bodyY - 40)
  ctx.lineTo(s.bodyX - 25, h - 15)
  ctx.stroke()

  // 左手签
  ctx.beginPath()
  ctx.moveTo(s.rodHandLX, s.rodHandLY)
  ctx.lineTo(s.rodHandLX - 45, h - 15)
  ctx.stroke()

  // 右手签
  ctx.beginPath()
  ctx.moveTo(s.rodHandRX, s.rodHandRY)
  ctx.lineTo(s.rodHandRX + 35, h - 15)
  ctx.stroke()

  // 竹签手柄圆珠提示
  const drawRodHandle = (x: number, y: number, active: boolean) => {
    ctx.fillStyle = active ? '#8b1e1e' : '#5c4028'
    ctx.beginPath()
    ctx.arc(x, y, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  drawRodHandle(s.bodyX, s.bodyY - 40, activeDrag.value === 'body')
  drawRodHandle(s.rodHandLX, s.rodHandLY, activeDrag.value === 'handL')
  drawRodHandle(s.rodHandRX, s.rodHandRY, activeDrag.value === 'handR')
}

// 物理主循环
function renderLoop(): void {
  const cvs = canvasRef.value
  if (cvs) {
    const ctx = cvs.getContext('2d')
    if (ctx) {
      drawPuppet(ctx, cvs.width, cvs.height)
    }
  }
  animId = requestAnimationFrame(renderLoop)
}

// 鼠标/触控操签拖拽
function onPointerDown(e: MouseEvent | TouchEvent): void {
  const cvs = canvasRef.value
  if (!cvs) return
  const rect = cvs.getBoundingClientRect()
  const clientX = 'touches' in e ? e.touches[0]!.clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0]!.clientY : e.clientY
  const px = clientX - rect.left
  const py = clientY - rect.top

  const s = skeleton.value
  // 碰撞判定：手把或身体
  const dBody = Math.hypot(px - s.bodyX, py - (s.bodyY - 40))
  const dHandL = Math.hypot(px - s.rodHandLX, py - s.rodHandLY)
  const dHandR = Math.hypot(px - s.rodHandRX, py - s.rodHandRY)

  if (dHandR < 35) {
    activeDrag.value = 'handR'
    dragOffsetX = px - s.rodHandRX
    dragOffsetY = py - s.rodHandRY
    sfx.woodSlide(0.04)
  } else if (dHandL < 35) {
    activeDrag.value = 'handL'
    dragOffsetX = px - s.rodHandLX
    dragOffsetY = py - s.rodHandLY
    sfx.woodSlide(0.04)
  } else if (dBody < 45 || py > s.bodyY - 30) {
    activeDrag.value = 'body'
    dragOffsetX = px - s.rodBodyX
    dragOffsetY = py - s.rodBodyY
    sfx.woodSlide(0.04)
  }
}

function onPointerMove(e: MouseEvent | TouchEvent): void {
  if (!activeDrag.value || !canvasRef.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  const clientX = 'touches' in e ? e.touches[0]!.clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0]!.clientY : e.clientY
  const px = clientX - rect.left - dragOffsetX
  const py = clientY - rect.top - dragOffsetY

  const s = skeleton.value
  if (activeDrag.value === 'body') {
    const dx = px - s.rodBodyX
    const dy = py - s.rodBodyY
    s.rodBodyX = px
    s.rodBodyY = py
    // 手部随身体平移
    s.rodHandLX += dx
    s.rodHandLY += dy
    s.rodHandRX += dx
    s.rodHandRY += dy
  } else if (activeDrag.value === 'handL') {
    s.rodHandLX = px
    s.rodHandLY = py
  } else if (activeDrag.value === 'handR') {
    s.rodHandRX = px
    s.rodHandRY = py
    // 武器朝向自适应
    s.weaponAngle = Math.atan2(py - (s.bodyY - 30), px - (s.bodyX + 22)) - Math.PI / 2
  }
}

function onPointerUp(): void {
  if (activeDrag.value) {
    sfx.bangzi(0.06)
  }
  activeDrag.value = null
}

// 键盘敲击快捷控制
function onKeyDown(e: KeyboardEvent): void {
  if (e.target instanceof HTMLInputElement) return
  const k = e.key.toUpperCase()

  const matchP = PERCUSSIONS.find((p) => p.key === k)
  if (matchP) {
    hitPercussion(matchP)
    return
  }

  if (k === '1') triggerSpinWeapon()
  else if (k === '2') triggerPose()
  else if (k === '3') triggerAcrobat()
}

// 导出大宋双色朱墨刻本戏折子画卷 (PNG)
function exportPlaybill(): void {
  const cvs = document.createElement('canvas')
  const w = 920
  const h = 640
  cvs.width = w
  cvs.height = h
  const ctx = cvs.getContext('2d')
  if (!ctx) return

  // 1. 仿宋宣纸底色
  ctx.fillStyle = '#f5efe3'
  ctx.fillRect(0, 0, w, h)

  // 宣纸麻丝微噪
  ctx.fillStyle = 'rgba(100, 70, 35, 0.03)'
  for (let i = 0; i < 4500; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5)
  }

  // 2. 双边木刻方框
  ctx.strokeStyle = '#221b16'
  ctx.lineWidth = 4
  ctx.strokeRect(26, 26, w - 52, h - 52)
  ctx.lineWidth = 1.2
  ctx.strokeRect(34, 34, w - 68, h - 68)

  // 3. 卷首大字
  ctx.fillStyle = '#1c1917'
  ctx.font = 'bold 24px "Songti SC", "SimSun", serif'
  ctx.textAlign = 'center'
  ctx.fillText(`天机阁 · 华县皮影【${currentHero.value.name}】戏折子`, w / 2, 78)

  ctx.font = '14px "Songti SC", serif'
  ctx.fillStyle = '#6e5e50'
  ctx.fillText('大宋瓦舍勾栏演习图本 · 影戏三签操弄图谱', w / 2, 104)

  // 版心鱼尾
  ctx.beginPath()
  ctx.moveTo(w / 2 - 20, 116)
  ctx.lineTo(w / 2, 126)
  ctx.lineTo(w / 2 + 20, 116)
  ctx.stroke()

  // 4. 左侧曲牌唱词与折子
  ctx.textAlign = 'left'
  ctx.font = 'bold 16px "Songti SC", serif'
  ctx.fillStyle = '#8b1e1e'
  ctx.fillText('【曲牌戏文与锣鼓经】', 65, 160)

  ctx.font = '14px "Songti SC", serif'
  ctx.fillStyle = '#221c17'
  ctx.fillText(`· 剧目行当：${currentHero.value.title}`, 75, 195)
  ctx.fillText(`· 掌中神兵：${currentHero.value.weaponName}`, 75, 230)
  ctx.fillText(`· 锣鼓点次：急急风（仓-仓-仓-台-仓）、四击头`, 75, 265)

  ctx.fillStyle = '#4a3d32'
  ctx.font = '13px "Songti SC", serif'
  ctx.fillText(`老艺人云：“一口述说千古事，两手对舞百万兵。一张牛皮雕镂尽，青灯幕影照人生。”`, 65, 480)

  // 5. 右侧抓取皮影剪影图形
  if (canvasRef.value) {
    ctx.drawImage(canvasRef.value, w - 460, 130, 410, 310)

    // 朱砂戏班大印
    ctx.strokeStyle = '#991b1b'
    ctx.lineWidth = 3
    ctx.strokeRect(65, h - 110, 72, 72)
    ctx.fillStyle = '#991b1b'
    ctx.font = 'bold 15px "Songti SC", serif'
    ctx.textAlign = 'center'
    ctx.fillText('影戏', 101, h - 80)
    ctx.fillText('通玄', 101, h - 54)

    const url = cvs.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `天机阁_华县皮影戏折子_${currentHero.value.name}_${Date.now()}.png`
    a.click()
    sfx.sealStamp()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  animId = requestAnimationFrame(renderLoop)
  sfx.tanggu(0.06)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  if (animId !== null) cancelAnimationFrame(animId)
  if (autoShowTimer !== null) clearInterval(autoShowTimer)
})
</script>

<template>
  <div class="py-page" role="main" aria-label="案头影戏云台 · 华县皮影多关节操弄工坊">
    <!-- 顶栏题头 -->
    <header class="py-header">
      <div class="py-title-row">
        <span class="py-glyph">影</span>
        <div class="py-title-text">
          <h1 class="py-title">案头影戏云台 · 华县皮影多关节操弄工坊</h1>
          <p class="py-subtitle">非遗皮影戏 · 双骨骼反向运动学（IK）解算 · 纯 Web Audio 戏曲锣鼓经打击乐</p>
        </div>
      </div>

      <!-- 工具栏 -->
      <div class="py-toolbar">
        <!-- 角色名录 -->
        <div class="py-hero-tabs" role="tablist">
          <button
            v-for="(h, key) in HEROES"
            :key="key"
            class="py-tab-btn"
            :class="{ active: currentHeroId === key }"
            @click="currentHeroId = key; sfx.bangzi()"
          >
            {{ h.name }}
          </button>
        </div>

        <div class="py-tool-actions">
          <!-- 动作特技 -->
          <button class="py-action-btn" :class="{ pressed: isSpinningWeapon }" @click="triggerSpinWeapon">
            舞棍挥刀 (1)
          </button>
          <button class="py-action-btn" :class="{ pressed: isPosing }" @click="triggerPose">
            起霸亮相 (2)
          </button>
          <button class="py-action-btn" :class="{ pressed: isAcrobating }" @click="triggerAcrobat">
            翻腾跟斗 (3)
          </button>
          <button class="py-action-btn" :class="{ pressed: isAutoShow }" @click="toggleAutoShow">
            {{ isAutoShow ? '停演戏文' : '仙人唱影' }}
          </button>

          <!-- 导出戏折子 -->
          <button class="py-action-btn py-export-btn" @click="exportPlaybill">
            戏折子谱牒导出 (PNG)
          </button>
        </div>
      </div>
    </header>

    <!-- 工作区主体 -->
    <div class="py-workspace">
      <!-- 左侧影幕舞台 -->
      <section class="py-stage-panel">
        <div class="stage-canvas-wrap">
          <canvas
            ref="canvasRef"
            width="820"
            height="520"
            class="shadow-screen-canvas"
            @mousedown="onPointerDown"
            @mousemove="onPointerMove"
            @mouseup="onPointerUp"
            @mouseleave="onPointerUp"
            @touchstart.passive="onPointerDown"
            @touchmove.passive="onPointerMove"
            @touchend.passive="onPointerUp"
          ></canvas>

          <!-- 影幕上层戏曲唱词浮层 -->
          <div class="stage-over-text">
            <span class="st-quote">「{{ currentHero.quote }}」</span>
            <span class="st-src">—— {{ currentHero.source }}</span>
          </div>

          <!-- 操弄指引 -->
          <div class="stage-hint">
            <span>拖拽红点竹签把手操弄手臂与身躯 · 键盘敲击 D/G/X/B/C 鸣响锣鼓经</span>
          </div>
        </div>

        <!-- 亮子光影调节托盘 -->
        <div class="py-light-tray">
          <div class="plt-row">
            <span class="plt-title">贴幕度 (Closeness / 虚实漫射)</span>
            <span class="plt-val">{{ closeness }}% ({{ closeness > 80 ? '刀刻锐利' : '漫射云翳' }})</span>
          </div>
          <input
            v-model.number="closeness"
            type="range"
            min="10"
            max="100"
            class="py-range-input"
            aria-label="贴幕度调节"
          />
        </div>
      </section>

      <!-- 右侧戏曲武场与唱本卡片 -->
      <aside class="py-sidebar">
        <!-- 戏曲锣鼓经音效面板 -->
        <div class="py-card percussion-card">
          <div class="card-head">
            <span class="card-title">戏曲武场 · 锣鼓经</span>
            <small class="card-tip">纯代码物理合成</small>
          </div>

          <div class="perc-grid">
            <button
              v-for="p in PERCUSSIONS"
              :key="p.id"
              class="perc-btn"
              @click="hitPercussion(p)"
            >
              <span class="p-name">{{ p.name }}</span>
              <span class="p-key">[{{ p.key }}]</span>
            </button>
          </div>

          <!-- 锣鼓套路 -->
          <div class="pattern-row">
            <button class="pattern-btn" @click="playPattern('jijifeng')">【急急风】</button>
            <button class="pattern-btn" @click="playPattern('sijitou')">【四击头】</button>
            <button class="pattern-btn" @click="playPattern('fengyun')">【风云骤】</button>
          </div>
        </div>

        <!-- 当前名角折子 -->
        <div class="py-card hero-card">
          <div class="card-head">
            <span class="card-title">{{ currentHero.name }}</span>
            <span class="card-dynasty">{{ currentHero.dynasty }}</span>
          </div>
          <p class="hero-desc">{{ currentHero.desc }}</p>
        </div>

        <!-- 皮影非遗物性考 -->
        <div class="py-card info-card">
          <div class="card-head">
            <span class="card-title">华县皮影物性考</span>
          </div>
          <p class="py-prose">
            华州皮影选用<b>秦川上等秦川牛皮</b>，经刮薄、浆皮、描样、过稿、镂雕、敷彩、发汗熨平、缀结十一道工序方成。皮影周身以牛筋线回旋缀合，仅凭三根细竹签即可牵动万般风云，是东方造型艺术与机械联动的无上巅峰。
          </p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.py-page {
  max-width: 1360px;
  margin: 0 auto;
  padding: 1.5rem 1rem 4rem;
  color: var(--theme-text, #2c2520);
  user-select: none;
}

/* 顶栏 */
.py-header {
  border-bottom: 2px solid var(--theme-border, #d1c5b4);
  padding-bottom: 1.25rem;
  margin-bottom: 1.5rem;
}

.py-title-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.py-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: #8b1e1e;
  color: #f7f4ed;
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.75rem;
  font-weight: bold;
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(139, 30, 30, 0.25);
}

.py-title {
  font-family: 'Songti SC', 'SimSun', 'Noto Serif SC', serif;
  font-size: 1.6rem;
  font-weight: bold;
  margin: 0;
  color: var(--theme-heading, #1c1917);
  letter-spacing: 0.05em;
}

.py-subtitle {
  font-size: 0.88rem;
  color: var(--theme-text-muted, #6e6259);
  margin: 0.25rem 0 0;
}

/* 工具栏 */
.py-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.py-hero-tabs {
  display: flex;
  background: var(--theme-surface-alt, #e8dfd3);
  padding: 3px;
  border-radius: 6px;
  border: 1px solid var(--theme-border, #d1c5b4);
}

.py-tab-btn {
  padding: 0.4rem 0.9rem;
  border: none;
  background: transparent;
  color: var(--theme-text-muted, #55483d);
  font-family: 'Songti SC', serif;
  font-size: 0.88rem;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  min-height: 38px;
}

.py-tab-btn.active {
  background: var(--theme-surface, #fff);
  color: var(--theme-heading, #1c1917);
  font-weight: bold;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.py-tool-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.py-action-btn {
  padding: 0.4rem 0.85rem;
  border: 1px solid var(--theme-border, #c4b5a2);
  background: var(--theme-surface, #fcfbf8);
  color: var(--theme-text, #2c2520);
  font-family: 'Songti SC', serif;
  font-size: 0.85rem;
  cursor: pointer;
  border-radius: 4px;
  min-height: 38px;
  transition: all 0.15s;
}

.py-action-btn:hover {
  background: var(--theme-surface-hover, #ede5d8);
  border-color: #8b1e1e;
}

.py-action-btn.pressed {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
}

.py-export-btn {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
  font-weight: 500;
}

.py-export-btn:hover {
  background: #731818;
}

/* 主工作区 */
.py-workspace {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 1.5rem;
  align-items: start;
}

/* 舞台面板 */
.py-stage-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.stage-canvas-wrap {
  position: relative;
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  border: 2px solid var(--theme-border, #cfbfac);
}

.shadow-screen-canvas {
  width: 100%;
  height: auto;
  display: block;
  cursor: grab;
}

.shadow-screen-canvas:active {
  cursor: grabbing;
}

.stage-over-text {
  position: absolute;
  top: 1.25rem;
  left: 1.5rem;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  font-family: 'Songti SC', serif;
}

.st-quote {
  font-size: 1rem;
  font-weight: bold;
  color: #3b2c22;
  letter-spacing: 0.05em;
}

.st-src {
  font-size: 0.76rem;
  color: #7a6a5b;
  margin-top: 0.2rem;
}

.stage-hint {
  position: absolute;
  bottom: 0.85rem;
  right: 1.25rem;
  pointer-events: none;
  font-size: 0.74rem;
  color: #7a6a5b;
  background: rgba(255, 255, 255, 0.75);
  padding: 2px 8px;
  border-radius: 3px;
  border: 1px solid #d9ccbe;
}

/* 亮子调节托盘 */
.py-light-tray {
  background: var(--theme-surface, #fff);
  border: 1px solid var(--theme-border, #d9ccbe);
  border-radius: 6px;
  padding: 0.75rem 1.25rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.plt-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.4rem;
}

.plt-title {
  font-family: 'Songti SC', serif;
  font-size: 0.9rem;
  font-weight: bold;
}

.plt-val {
  font-size: 0.85rem;
  color: #8b1e1e;
  font-weight: 500;
}

.py-range-input {
  width: 100%;
  accent-color: #8b1e1e;
  cursor: pointer;
}

/* 侧边栏 */
.py-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.py-card {
  background: var(--theme-surface, #fff);
  border: 1px solid var(--theme-border, #d9ccbe);
  border-radius: 6px;
  padding: 1rem 1.15rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.card-title {
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.05rem;
  font-weight: bold;
  color: var(--theme-heading, #1c1917);
}

.card-tip, .card-dynasty {
  font-size: 0.76rem;
  color: #8b7a6b;
}

.perc-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.45rem;
  margin-bottom: 0.75rem;
}

.perc-btn {
  padding: 0.5rem;
  border: 1px solid var(--theme-border, #d1c5b4);
  background: var(--theme-surface-alt, #faf7f2);
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: all 0.12s;
}

.perc-btn:hover {
  background: #ede3d4;
  border-color: #8b1e1e;
}

.p-name {
  font-family: 'Songti SC', serif;
  font-size: 0.82rem;
  font-weight: bold;
  color: #2b1e16;
}

.p-key {
  font-size: 0.7rem;
  color: #8b7a6b;
}

.pattern-row {
  display: flex;
  gap: 0.35rem;
}

.pattern-btn {
  flex: 1;
  padding: 0.35rem 0.2rem;
  border: 1px solid var(--theme-border, #c9bdae);
  background: #f7f3ec;
  font-family: 'Songti SC', serif;
  font-size: 0.78rem;
  cursor: pointer;
  border-radius: 3px;
}

.pattern-btn:hover {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
}

.hero-desc, .py-prose {
  font-family: 'Songti SC', serif;
  font-size: 0.84rem;
  line-height: 1.6;
  color: #4a3d32;
  margin: 0;
}

/* 响应式 */
@media (max-width: 1080px) {
  .py-workspace {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .py-title {
    font-size: 1.25rem;
  }
  .py-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .py-tool-actions {
    justify-content: space-between;
  }
}
</style>
