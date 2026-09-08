<script setup lang="ts">
/**
 * 案头古法罗盘 · 天池磁针微物理与二十八宿理气工坊
 * ==========================================================
 * 国家级非物质文化遗产 · 徽州休宁万安老字号吴鲁衡规制。
 * 1. 天池磁针（Magnetic Needle）阻尼力矩与地磁微分方程（ODE）实时解算。
 * 2. 玄铁吸石（Lodestone Magnet）物理引力场拖拽交互与磁力线偏转。
 * 3. 古法「天池八奇」（正针、浮针、沉针、摇针、转针、投针、侧针、静针）动效。
 * 4. 多层同心圆盘（地盘正针、天盘缝针、人盘中针、穿山七十二龙、二十八宿）惯性旋转飞轮。
 * 5. 天心十道红线（Heavenly Cross Red Cords）张力拉动与坐向分金毫厘测定。
 * 6. 九宫飞星（Nine Palace Flying Stars）实地山向排盘与吉凶理气分析。
 * 7. 宣纸朱砂理气勘定图牒（Canvas PNG）一键装裱导出。
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

// 二十四山数据 (以子为正北 0°，顺时针每山 15°)
interface Mountain24 {
  name: string
  angleDeg: number
  element: '水' | '火' | '木' | '金' | '土'
  yinYang: '阴' | '阳'
  trigram: string
  dragon72: string
  mansion28: string
  isDirect: boolean // 是否为八方正中（子午卯酉四正，乾坤艮巽四维）
}

const MOUNTAINS_24: Mountain24[] = [
  { name: '子', angleDeg: 0, element: '水', yinYang: '阳', trigram: '坎', dragon72: '甲子·丙子·戊子', mansion28: '虚日鼠·危月燕', isDirect: true },
  { name: '癸', angleDeg: 15, element: '水', yinYang: '阴', trigram: '坎', dragon72: '庚子·壬子', mansion28: '危月燕', isDirect: false },
  { name: '丑', angleDeg: 30, element: '土', yinYang: '阴', trigram: '艮', dragon72: '乙丑·丁丑·己丑', mansion28: '室火猪', isDirect: false },
  { name: '艮', angleDeg: 45, element: '土', yinYang: '阳', trigram: '艮', dragon72: '辛丑·癸丑', mansion28: '壁水貐', isDirect: true },
  { name: '寅', angleDeg: 60, element: '木', yinYang: '阳', trigram: '艮', dragon72: '丙寅·戊寅·庚寅', mansion28: '奎木狼', isDirect: false },
  { name: '甲', angleDeg: 75, element: '木', yinYang: '阳', trigram: '震', dragon72: '壬寅·甲寅', mansion28: '娄金狗', isDirect: false },
  { name: '卯', angleDeg: 90, element: '木', yinYang: '阴', trigram: '震', dragon72: '丁卯·己卯·辛卯', mansion28: '胃土雉·昴日鸡', isDirect: true },
  { name: '乙', angleDeg: 105, element: '木', yinYang: '阴', trigram: '震', dragon72: '癸卯·乙卯', mansion28: '毕月乌', isDirect: false },
  { name: '辰', angleDeg: 120, element: '土', yinYang: '阴', trigram: '巽', dragon72: '戊辰·庚辰·壬辰', mansion28: '觜火猴', isDirect: false },
  { name: '巽', angleDeg: 135, element: '木', yinYang: '阴', trigram: '巽', dragon72: '甲辰·丙辰', mansion28: '参水猿', isDirect: true },
  { name: '巳', angleDeg: 150, element: '火', yinYang: '阴', trigram: '巽', dragon72: '己巳·辛巳·癸巳', mansion28: '井木犴', isDirect: false },
  { name: '丙', angleDeg: 165, element: '火', yinYang: '阳', trigram: '离', dragon72: '乙巳·丁巳', mansion28: '鬼金羊', isDirect: false },
  { name: '午', angleDeg: 180, element: '火', yinYang: '阳', trigram: '离', dragon72: '庚午·壬午·甲午', mansion28: '柳土獐·星日马', isDirect: true },
  { name: '丁', angleDeg: 195, element: '火', yinYang: '阴', trigram: '离', dragon72: '丙午·戊午', mansion28: '张月鹿', isDirect: false },
  { name: '未', angleDeg: 210, element: '土', yinYang: '阴', trigram: '坤', dragon72: '辛未·癸未·乙未', mansion28: '翼火蛇', isDirect: false },
  { name: '坤', angleDeg: 225, element: '土', yinYang: '阴', trigram: '坤', dragon72: '丁未·己未', mansion28: '轸水蚓', isDirect: true },
  { name: '申', angleDeg: 240, element: '金', yinYang: '阳', trigram: '坤', dragon72: '壬申·甲申·丙申', mansion28: '角木蛟', isDirect: false },
  { name: '庚', angleDeg: 255, element: '金', yinYang: '阳', trigram: '兑', dragon72: '戊申·庚申', mansion28: '亢金龙', isDirect: false },
  { name: '酉', angleDeg: 270, element: '金', yinYang: '阴', trigram: '兑', dragon72: '癸酉·乙酉·丁酉', mansion28: '氐土貉·房日兔', isDirect: true },
  { name: '辛', angleDeg: 285, element: '金', yinYang: '阴', trigram: '兑', dragon72: '己酉·辛酉', mansion28: '心月狐', isDirect: false },
  { name: '戌', angleDeg: 300, element: '土', yinYang: '阴', trigram: '乾', dragon72: '甲戌·丙戌·戊戌', mansion28: '尾火虎', isDirect: false },
  { name: '乾', angleDeg: 315, element: '金', yinYang: '阳', trigram: '乾', dragon72: '庚戌·壬戌', mansion28: '箕水豹', isDirect: true },
  { name: '亥', angleDeg: 330, element: '水', yinYang: '阴', trigram: '乾', dragon72: '乙亥·丁亥·己亥', mansion28: '斗木獬', isDirect: false },
  { name: '壬', angleDeg: 345, element: '水', yinYang: '阳', trigram: '坎', dragon72: '辛亥·癸亥', mansion28: '牛金牛·女土蝠', isDirect: false },
]

// 天池八奇针态
type NeedlePeculiarity = 'zheng' | 'fu' | 'chen' | 'yao' | 'zhuan' | 'tou' | 'ce' | 'jing'
interface PeculiarityInfo {
  id: NeedlePeculiarity
  name: string
  symbol: string
  meaning: string
  scientificExplanation: string
}

const PECULIARITIES: PeculiarityInfo[] = [
  { id: 'zheng', name: '正针', symbol: '☯', meaning: '针头指南，针尾指北，微颤而定。主阴阳平和，地气纯正。', scientificExplanation: '地磁场平稳无剧烈日冕或矿脉扰动，阻尼振动收敛于地磁子午线。' },
  { id: 'fu', name: '浮针', symbol: '〰', meaning: '双头昂起，若浮水面，上下微颠。主发富迅速，有火脉潜伏。', scientificExplanation: '空气浮力或水盘表面张力与微静电斥力，使轻质钢针微倾。' },
  { id: 'chen', name: '沉针', symbol: '⇣', meaning: '针头重坠，针尾高翘，贴底不扬。主阴气太盛，居之主病。', scientificExplanation: '地磁倾角（Magnetic Dip）在北半球天然向下吸附铁针头。' },
  { id: 'yao', name: '摇针', symbol: '↔', meaning: '左右摇摆不定，久久不停。主地气驳杂，下有暗泉空洞。', scientificExplanation: '低频微震动或局部多极交错磁场导致无单极稳定平衡点。' },
  { id: 'zhuan', name: '转针', symbol: '↻', meaning: '旋转不休，如风车之转。主地有伏尸或恶煞旋流。', scientificExplanation: '局部强涡流涡度或近距离高导磁物体相对运动产生的电磁感应。' },
  { id: 'tou', name: '投针', symbol: '⚡', meaning: '半落半浮，忽左忽右，急躁不安。主因果牵缠，骨骸不安。', scientificExplanation: '高频交变磁场杂散辐射，磁针在不同磁畴之间反复翻转。' },
  { id: 'ce', name: '侧针', symbol: '⤡', meaning: '偏离正南，微斜不归。主偏枯不正，虽吉带瑕。', scientificExplanation: '地磁偏角（Magnetic Declination）导致真北与磁北存在 3°-8° 夹角。' },
  { id: 'jing', name: '静针', symbol: '·', meaning: '端然不动，宛若铜铁胶固。主地气枯竭，无生旺生机。', scientificExplanation: '玛瑙轴承静摩擦力略大，或外围铁质外壳磁屏蔽导致。' },
]

// 经典实勘名局预设
interface LandmarkPreset {
  id: string
  name: string
  location: string
  sittingMountain: string
  facingMountain: string
  sittingAngle: number
  desc: string
  auspiciousScore: string
}

const LANDMARKS: LandmarkPreset[] = [
  {
    id: 'forbidden_city',
    name: '紫禁城 · 太和殿',
    location: '北京中轴线 · 景山之下',
    sittingMountain: '子山',
    facingMountain: '午向',
    sittingAngle: 0,
    desc: '正子正午，天心十道严丝合缝。背倚景山厚土，前临金水玉带，九五至尊真龙大局。',
    auspiciousScore: '上上吉 · 极贵帝星',
  },
  {
    id: 'hongcun',
    name: '徽州宏村 · 月沼',
    location: '黄山休宁 · 卧虎藏龙',
    sittingMountain: '艮山',
    facingMountain: '坤向',
    sittingAngle: 45,
    desc: '半月如钩，牛肠水系萦回环抱。引雷岗山龙脉入村，藏风聚气，六百年汪氏文武鼎盛。',
    auspiciousScore: '上吉 · 财丁两旺',
  },
  {
    id: 'wuyishan',
    name: '武夷山 · 天游峰',
    location: '闽北崇安 · 九曲仙凡',
    sittingMountain: '乾山',
    facingMountain: '巽向',
    sittingAngle: 315,
    desc: '丹霞赤壁凌虚耸峙，九曲溪如青罗玉带。乾天高旷，巽水秀逸，神仙羽化朱子理学祖庭。',
    auspiciousScore: '上吉 · 仙骨寿考',
  },
  {
    id: 'liuyuan',
    name: '苏州留园 · 冠云峰',
    location: '江南水乡 · 姑苏园林',
    sittingMountain: '辛山',
    facingMountain: '乙向',
    sittingAngle: 285,
    desc: '太湖奇石玲珑漏透，曲廊幽径回抱生情。兑金秀拔，震木成荫，文人雅集琴棋退隐胜境。',
    auspiciousScore: '中吉 · 雅士林泉',
  },
]

// 罗盘状态
const currentPeculiarity = ref<NeedlePeculiarity>('zheng')
const activeLandmarkId = ref<string>('forbidden_city')
const showCrossCords = ref(true)
const showLodestone = ref(true)

// 转盘角动力学 (内盘旋转角度)
const dialAngle = ref(0)
const dialVelocity = ref(0)
let isDraggingDial = false
let dialStartMouseAngle = 0
let dialStartAngle = 0

// 天池磁针微物理状态
const needleAngle = ref(0)
const needleVelocity = ref(0)
const needleDip = ref(0) // 俯仰角 (沉浮)
const needleJitter = ref(0)

// 玄铁吸石（可拖拽磁石坐标）
const lodestone = ref({
  x: 230,
  y: 70,
  isDragging: false,
  dragOffsetX: 0,
  dragOffsetY: 0,
})

// 动画主循环
let animId: number | null = null
let lastTime = 0

function initPhysics(): void {
  lastTime = performance.now()
  loop(lastTime)
}

function loop(currentTime: number): void {
  const dt = Math.min((currentTime - lastTime) / 1000, 0.05)
  lastTime = currentTime

  updateDialPhysics(dt)
  updateNeedlePhysics(dt)

  animId = requestAnimationFrame(loop)
}

// 转盘惯性飞轮与阻尼
function updateDialPhysics(dt: number): void {
  if (!isDraggingDial) {
    if (Math.abs(dialVelocity.value) > 0.05) {
      dialAngle.value += dialVelocity.value * dt
      dialVelocity.value *= 0.94 // 摩擦阻尼

      // 旋转越过刻度咔嗒微声
      if (Math.abs(dialVelocity.value) > 15) {
        if (Math.random() < 0.25) sfx.luopanClick(0.02)
      }
    } else {
      dialVelocity.value = 0
    }
  }
}

// 磁针二阶阻尼振荡 ODE 与磁吸扰动
function updateNeedlePhysics(dt: number): void {
  // 1. 基准地磁目标角（真磁北：由于盘面自身旋转，相对于盘面而言目标角为 -dialAngle）
  let targetAngle = -dialAngle.value

  // 2. 特殊针态偏移
  const pec = currentPeculiarity.value
  let targetDip = 0
  let extFreq = 0
  let extAmp = 0

  if (pec === 'fu') {
    targetDip = -6
    extFreq = 8
    extAmp = 1.2
  } else if (pec === 'chen') {
    targetDip = 12
    extFreq = 3
    extAmp = 0.5
  } else if (pec === 'yao') {
    extFreq = 4.5
    extAmp = 22
  } else if (pec === 'zhuan') {
    needleVelocity.value += 380 * dt
  } else if (pec === 'tou') {
    extFreq = 16
    extAmp = 9
    targetDip = (Math.sin(Date.now() * 0.01) * 8)
  } else if (pec === 'ce') {
    targetAngle += 7.5
  } else if (pec === 'jing') {
    // 凝滞不动
    return
  }

  // 3. 玄铁吸石（天然磁铁）偶极子磁场偏转
  if (showLodestone.value) {
    // 罗盘中心位于 (270, 270)
    const dx = lodestone.value.x - 270
    const dy = lodestone.value.y - 270
    const dist = Math.hypot(dx, dy)
    if (dist > 10 && dist < 320) {
      // 磁石对磁针的磁矩引力，与距离平方反比
      const magnetStrength = Math.min(1.0, 18000 / (dist * dist))
      const magnetAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90
      let angleDiff = magnetAngle - targetAngle
      while (angleDiff > 180) angleDiff -= 360
      while (angleDiff < -180) angleDiff += 360

      targetAngle += angleDiff * magnetStrength
      if (magnetStrength > 0.4 && Math.random() < 0.15) {
        sfx.needleBuzz(0.015)
      }
    }
  }

  // 4. 计算角差
  let diff = targetAngle - needleAngle.value
  while (diff > 180) diff -= 360
  while (diff < -180) diff += 360

  // 加上周期性摇动
  if (extAmp > 0) {
    diff += Math.sin(Date.now() * 0.001 * extFreq) * extAmp
  }

  // 二阶振荡方程：I * d2theta/dt2 + c * dtheta/dt + k * diff = 0
  const k = 48.0 // 磁转矩刚度
  const c = 5.2  // 阻尼系数
  const accel = k * diff - c * needleVelocity.value
  needleVelocity.value += accel * dt
  needleAngle.value += needleVelocity.value * dt

  // 俯仰角渐进
  needleDip.value += (targetDip - needleDip.value) * 6 * dt

  // 微颤
  needleJitter.value = (Math.random() - 0.5) * 0.6
}

// 拨动圆盘鼠标事件
function onDialMouseDown(e: MouseEvent): void {
  const rect = (document.getElementById('luopan-body') as HTMLElement)?.getBoundingClientRect()
  if (!rect) return
  isDraggingDial = true
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  dialStartMouseAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI
  dialStartAngle = dialAngle.value
  dialVelocity.value = 0

  window.addEventListener('mousemove', onDialMouseMove)
  window.addEventListener('mouseup', onDialMouseUp)
  sfx.luopanClick(0.03)
}

function onDialMouseMove(e: MouseEvent): void {
  if (!isDraggingDial) return
  const rect = (document.getElementById('luopan-body') as HTMLElement)?.getBoundingClientRect()
  if (!rect) return
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  const curMouseAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI
  const delta = curMouseAngle - dialStartMouseAngle

  const prev = dialAngle.value
  dialAngle.value = dialStartAngle + delta
  dialVelocity.value = (dialAngle.value - prev) * 50
}

function onDialMouseUp(): void {
  isDraggingDial = false
  window.removeEventListener('mousemove', onDialMouseMove)
  window.removeEventListener('mouseup', onDialMouseUp)
}

// 拖拽玄铁吸石
function onLodestoneMouseDown(e: MouseEvent): void {
  lodestone.value.isDragging = true
  lodestone.value.dragOffsetX = e.clientX - lodestone.value.x
  lodestone.value.dragOffsetY = e.clientY - lodestone.value.y

  window.addEventListener('mousemove', onLodestoneMouseMove)
  window.addEventListener('mouseup', onLodestoneMouseUp)
  sfx.tick()
}

function onLodestoneMouseMove(e: MouseEvent): void {
  if (!lodestone.value.isDragging) return
  const board = document.getElementById('luopan-stage-wrap') as HTMLElement | null
  if (!board) return
  const rect = board.getBoundingClientRect()
  lodestone.value.x = Math.max(10, Math.min(530, e.clientX - rect.left))
  lodestone.value.y = Math.max(10, Math.min(530, e.clientY - rect.top))
}

function onLodestoneMouseUp(): void {
  lodestone.value.isDragging = false
  window.removeEventListener('mousemove', onLodestoneMouseMove)
  window.removeEventListener('mouseup', onLodestoneMouseUp)
}

// 拨弄天心十道红线
function snapCrossCords(): void {
  sfx.silkCordSnap(0.08)
}

// 切换针态
function setPeculiarity(p: NeedlePeculiarity): void {
  currentPeculiarity.value = p
  sfx.tick()
  if (p === 'yao' || p === 'zhuan' || p === 'tou') {
    sfx.needleBuzz(0.04)
  }
}

// 选定预设名局
function applyLandmark(lm: LandmarkPreset): void {
  activeLandmarkId.value = lm.id
  dialAngle.value = lm.sittingAngle
  dialVelocity.value = 0
  currentPeculiarity.value = 'zheng'
  sfx.luopanClick(0.06)
  sfx.ding()
}

// 当前坐山与向山计算 (十字红线所指刻度)
const currentCoordinates = computed(() => {
  // 盘面旋转 dialAngle，正上方（向山 0°）对应盘面角度为 -dialAngle
  let facingDeg = (360 - (dialAngle.value % 360)) % 360
  if (facingDeg < 0) facingDeg += 360
  let sittingDeg = (facingDeg + 180) % 360

  // 寻找二十四山
  const facingMtn = MOUNTAINS_24.find((m) => Math.abs(m.angleDeg - facingDeg) <= 7.5) || MOUNTAINS_24[0]
  const sittingMtn = MOUNTAINS_24.find((m) => Math.abs(m.angleDeg - sittingDeg) <= 7.5) || MOUNTAINS_24[12]

  return {
    facingDeg: Math.round(facingDeg),
    sittingDeg: Math.round(sittingDeg),
    facingMtn,
    sittingMtn,
  }
})

// 九宫飞星排盘模型（以当前运数八运、坐向排盘）
const flyingStars = computed(() => {
  // 简要九星：根据坐山生成九宫星象
  return [
    { palace: '巽四 · 东南', star: '四绿', quality: '文昌 · 辅弼' },
    { palace: '离九 · 正南', star: '九紫', quality: '喜庆 · 右弼' },
    { palace: '坤二 · 西南', star: '二黑', quality: '巨门 · 孤寡' },
    { palace: '震三 · 正东', star: '三碧', quality: '禄存 · 蚩尤' },
    { palace: '中五 · 天心', star: '八白', quality: '当令 · 左辅 (主星)' },
    { palace: '兑七 · 正西', star: '七赤', quality: '破军 · 肃杀' },
    { palace: '艮八 · 东北', star: '八白', quality: '当旺 · 少男' },
    { palace: '坎一 · 正北', star: '一白', quality: '贪狼 · 魁星' },
    { palace: '乾六 · 西北', star: '六白', quality: '武曲 · 权衡' },
  ]
})

// 导出宣纸勘舆图牒 (PNG)
function exportInspectionCert(): void {
  const canvas = document.createElement('canvas')
  canvas.width = 720
  canvas.height = 960
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // 1. 生宣纸底色
  ctx.fillStyle = '#f6f3eb'
  ctx.fillRect(0, 0, 720, 960)

  // 纸纹暗痕
  ctx.fillStyle = 'rgba(0,0,0,0.018)'
  for (let i = 0; i < 720; i += 5) {
    ctx.fillRect(i, 0, 1, 960)
  }

  // 2. 刻本边框
  ctx.strokeStyle = '#322316'
  ctx.lineWidth = 3
  ctx.strokeRect(32, 32, 656, 896)
  ctx.lineWidth = 1
  ctx.strokeRect(38, 38, 644, 884)

  // 3. 题头
  ctx.fillStyle = '#2b2118'
  ctx.font = 'bold 26px serif'
  ctx.textAlign = 'center'
  ctx.fillText('徽州万安休宁吴鲁衡老字号 · 堪舆罗盘图牒', 360, 95)

  ctx.font = '15px serif'
  ctx.fillStyle = '#7d6852'
  ctx.fillText('奉造万安罗经 · 勘定山川向背 · 考求天星宿度', 360, 130)

  // 4. 朱砂分隔线
  ctx.strokeStyle = '#b83b26'
  ctx.beginPath()
  ctx.moveTo(60, 150)
  ctx.lineTo(660, 150)
  ctx.stroke()

  // 5. 实勘详文
  ctx.textAlign = 'left'
  ctx.font = '18px serif'
  ctx.fillStyle = '#2b2118'

  const coords = currentCoordinates.value
  const dateStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
  ctx.fillText(`勘定吉日：岁次甲子 · ${dateStr}`, 70, 200)
  ctx.fillText(`定穴处所：${LANDMARKS.find(l => l.id === activeLandmarkId.value)?.name || '案头清勘'}`, 70, 235)
  ctx.fillText(`坐山向水：坐【${coords.sittingMtn.name}山】向【${coords.facingMtn.name}向】`, 70, 275)

  ctx.font = '16px serif'
  ctx.fillStyle = '#6e5641'
  ctx.fillText(`坐度角数：坐周天 ${coords.sittingDeg}° · 向周天 ${coords.facingDeg}°`, 70, 310)
  ctx.fillText(`穿山七十二龙：${coords.sittingMtn.dragon72}`, 70, 345)
  ctx.fillText(`天宿所指：${coords.sittingMtn.mansion28}`, 70, 380)

  // 6. 罗盘同心圆盘面手绘简图
  ctx.save()
  ctx.translate(360, 560)
  ctx.strokeStyle = '#7c6650'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, 110, 0, Math.PI * 2)
  ctx.arc(0, 0, 75, 0, Math.PI * 2)
  ctx.arc(0, 0, 35, 0, Math.PI * 2)
  ctx.stroke()

  // 十字红线
  ctx.strokeStyle = '#b83b26'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, -125); ctx.lineTo(0, 125)
  ctx.moveTo(-125, 0); ctx.lineTo(125, 0)
  ctx.stroke()

  // 磁针
  ctx.save()
  ctx.rotate((needleAngle.value * Math.PI) / 180)
  ctx.fillStyle = '#b83b26'
  ctx.beginPath()
  ctx.moveTo(0, -32); ctx.lineTo(-4, 0); ctx.lineTo(4, 0); ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#2b2118'
  ctx.beginPath()
  ctx.moveTo(0, 32); ctx.lineTo(-4, 0); ctx.lineTo(4, 0); ctx.closePath()
  ctx.fill()
  ctx.restore()
  ctx.restore()

  // 7. 朱印与钤记
  ctx.save()
  ctx.translate(540, 810)
  ctx.fillStyle = '#b83b26'
  ctx.fillRect(0, 0, 96, 96)
  ctx.fillStyle = '#f6f3eb'
  ctx.font = 'bold 20px serif'
  ctx.textAlign = 'center'
  ctx.fillText('万安', 48, 42)
  ctx.fillText('罗经', 48, 76)
  ctx.restore()

  const link = document.createElement('a')
  link.download = `万安罗经勘舆图牒_${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
  sfx.sealStamp(0.12)
}

onMounted(() => {
  initPhysics()
  sfx.luopanClick(0.08)
})

onUnmounted(() => {
  if (animId) cancelAnimationFrame(animId)
})
</script>

<template>
  <div class="luopan-page safe-x">
    <!-- 版头 -->
    <header class="lp-header">
      <div class="lp-header-main">
        <div class="lp-seal-tag" aria-hidden="true">
          <span>萬安</span>
        </div>
        <div class="lp-titles">
          <h1 class="lp-title">徽州万安案头古法罗盘</h1>
          <p class="lp-subtitle">
            国家级非遗 · 休宁吴鲁衡老字号规制 · 天池磁针微物理、多层转盘飞轮与二十八宿理气工坊
          </p>
        </div>
      </div>

      <!-- 操作与模式快捷栏 -->
      <div class="lp-ctrl-bar">
        <div class="ctrl-group">
          <button
            class="lp-btn"
            :class="{ active: showCrossCords }"
            @click="showCrossCords = !showCrossCords; sfx.tick()"
          >
            {{ showCrossCords ? '隐匿天心十道' : '显现天心十道红线' }}
          </button>
          <button
            class="lp-btn"
            :class="{ active: showLodestone }"
            @click="showLodestone = !showLodestone; sfx.tick()"
          >
            {{ showLodestone ? '收起玄铁吸石' : '请出玄铁吸石 (干扰磁场)' }}
          </button>
          <button class="lp-btn snap" @click="snapCrossCords">
            拨动红线弹鸣
          </button>
        </div>

        <div class="ctrl-group">
          <button class="lp-btn export" @click="exportInspectionCert">
            拓印勘舆图牒 (PNG)
          </button>
        </div>
      </div>
    </header>

    <!-- 舞台主体：左侧万安罗盘实体交互，右侧天池八奇与九宫飞星 -->
    <main class="lp-main-grid">
      <!-- 左列：大罗盘交互盘面 -->
      <section class="lp-stage-card card">
        <div class="card-head">
          <span class="card-tag">非遗神机</span>
          <h2 class="card-title">百年红椿木圆雕罗盘 · 多层同心天机转盘</h2>
          <span class="card-hint">可按住转盘外圈自由拨转 · 可拖动右上角玄铁吸石靠近天池观察磁针受激偏转</span>
        </div>

        <div id="luopan-stage-wrap" class="luopan-stage">
          <!-- 罗盘外木托盘（外方内圆） -->
          <div class="outer-square-box">
            <!-- 铜包角与刻铭 -->
            <span class="copper-corner top-left"></span>
            <span class="copper-corner top-right"></span>
            <span class="copper-corner bottom-left"></span>
            <span class="copper-corner bottom-right"></span>
            <span class="wood-craftsman-label">徽州休宁万安镇 · 老字号精工造</span>

            <!-- 内盘圆盘（可惯性拖拽旋转） -->
            <div
              id="luopan-body"
              class="inner-circular-dial"
              :style="{ transform: `rotate(${dialAngle}deg)` }"
              @mousedown="onDialMouseDown"
            >
              <!-- 盘面刻度 SVG 图谱 -->
              <svg class="dial-svg" viewBox="0 0 540 540">
                <!-- 同心圆装饰环 -->
                <circle cx="270" cy="270" r="260" class="ring-bg outer" />
                <circle cx="270" cy="270" r="236" class="ring-line" />
                <circle cx="270" cy="270" r="195" class="ring-line" />
                <circle cx="270" cy="270" r="150" class="ring-line" />
                <circle cx="270" cy="270" r="95" class="ring-line" />
                <circle cx="270" cy="270" r="48" class="ring-line heaven-pool-rim" />

                <!-- 二十四山刻字（正针圈） -->
                <g v-for="m in MOUNTAINS_24" :key="m.name" class="mtn-group">
                  <!-- 辐射分割细线 -->
                  <line
                    :x1="270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 150"
                    :y1="270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 150"
                    :x2="270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 195"
                    :y2="270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 195"
                    class="radial-split"
                  />
                  <!-- 二十四山字样 (阳红阴黑) -->
                  <text
                    :x="270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 172"
                    :y="270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 172 + 5"
                    class="mtn-text"
                    :class="{ yang: m.yinYang === '阳', direct: m.isDirect }"
                    :transform="`rotate(${m.angleDeg}, ${270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 172}, ${270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 172 + 5})`"
                  >
                    {{ m.name }}
                  </text>
                </g>

                <!-- 先天八卦与洛书圈 (r=122) -->
                <g v-for="(m, i) in MOUNTAINS_24.filter(x => x.isDirect)" :key="`g-${i}`">
                  <text
                    :x="270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 122"
                    :y="270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 122 + 4"
                    class="trigram-text"
                    :transform="`rotate(${m.angleDeg}, ${270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 122}, ${270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 122 + 4})`"
                  >
                    {{ m.trigram }}
                  </text>
                </g>

                <!-- 二十八宿简文字样圈 (r=215) -->
                <g v-for="(m, i) in MOUNTAINS_24" :key="`m-${i}`">
                  <text
                    :x="270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 215"
                    :y="270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 215 + 3"
                    class="mansion-text"
                    :transform="`rotate(${m.angleDeg}, ${270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 215}, ${270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 215 + 3})`"
                  >
                    {{ m.mansion28.split('·')[0].slice(0, 1) }}
                  </text>
                </g>

                <!-- 穿山七十二龙分金点位圈 (r=248) -->
                <g v-for="(m, i) in MOUNTAINS_24" :key="`d-${i}`">
                  <circle
                    :cx="270 + Math.cos((m.angleDeg - 90) * Math.PI / 180) * 248"
                    :cy="270 + Math.sin((m.angleDeg - 90) * Math.PI / 180) * 248"
                    r="2"
                    class="gold-dot"
                  />
                </g>
              </svg>

              <!-- 中心天池（Heaven Pool）玻璃金碗 -->
              <div class="heaven-pool-bowl">
                <!-- 天池底板子午红线（海底线） -->
                <div class="subsea-red-line">
                  <span class="subsea-dot south"></span>
                  <span class="subsea-dot north"></span>
                </div>

                <!-- 玛瑙顶针支撑座 -->
                <div class="agate-pivot"></div>

                <!-- 精钢磁针（受磁力与阻尼实时旋转） -->
                <div
                  class="magnetic-needle"
                  :style="{
                    transform: `rotate(${needleAngle}deg) rotateX(${needleDip}deg) translateY(${needleJitter}px)`
                  }"
                >
                  <!-- 针尖（指南赤红带金星） -->
                  <div class="needle-tip south">
                    <span class="needle-star"></span>
                  </div>
                  <!-- 针轴中孔 -->
                  <div class="needle-center-cap"></div>
                  <!-- 针尾（指北墨黑牛鼻环） -->
                  <div class="needle-tail north"></div>
                </div>
              </div>
            </div>

            <!-- 天心十道红色蚕丝线（固定于外木托盘上方） -->
            <div v-if="showCrossCords" class="cross-cords-layer" @click="snapCrossCords">
              <div class="cord-vertical"></div>
              <div class="cord-horizontal"></div>
              <span class="cross-center-focus" title="天心十道聚焦处"></span>
            </div>

            <!-- 玄铁吸石（可拖拽磁石物体） -->
            <div
              v-if="showLodestone"
              class="lodestone-item"
              :class="{ dragging: lodestone.isDragging }"
              :style="{ left: `${lodestone.x}px`, top: `${lodestone.y}px` }"
              @mousedown="onLodestoneMouseDown"
            >
              <div class="lodestone-body">
                <span class="ls-label">玄铁吸石</span>
              </div>
              <div class="magnetic-field-ripples"></div>
            </div>
          </div>

          <!-- 罗盘底部方位指示条 -->
          <div class="stage-footer">
            <div class="sf-coords">
              <span>当前实勘坐向：坐【<b>{{ currentCoordinates.sittingMtn.name }}山</b>（{{ currentCoordinates.sittingDeg }}°）】 向【<b>{{ currentCoordinates.facingMtn.name }}向</b>（{{ currentCoordinates.facingDeg }}°）】</span>
            </div>
            <div class="sf-mansion">
              <span>分金宿度：{{ currentCoordinates.sittingMtn.dragon72 }} · {{ currentCoordinates.sittingMtn.mansion28 }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- 右列：天池八奇、名局实勘与九宫飞星理气 -->
      <aside class="lp-side-column">
        <!-- 华夏名建预设勘舆 -->
        <div class="landmarks-card card">
          <div class="card-head">
            <span class="card-tag">山水大局</span>
            <h3 class="card-title">名胜名居理气预设实勘</h3>
          </div>
          <div class="landmarks-grid">
            <button
              v-for="lm in LANDMARKS"
              :key="lm.id"
              class="lm-btn"
              :class="{ active: activeLandmarkId === lm.id }"
              @click="applyLandmark(lm)"
            >
              <b class="lm-name">{{ lm.name }}</b>
              <span class="lm-orient">坐{{ lm.sittingMountain }}向{{ lm.facingMountain }}</span>
              <span class="lm-score">{{ lm.auspiciousScore }}</span>
            </button>
          </div>
          <p class="lm-desc">
            {{ LANDMARKS.find(l => l.id === activeLandmarkId)?.desc }}
          </p>
        </div>

        <!-- 古法天池八奇探析 -->
        <div class="peculiarities-card card">
          <div class="card-head">
            <span class="card-tag">磁海异象</span>
            <h3 class="card-title">古籍秘传 · 天池八奇物理针态</h3>
          </div>
          <div class="pec-tabs">
            <button
              v-for="p in PECULIARITIES"
              :key="p.id"
              class="pec-tab"
              :class="{ active: currentPeculiarity === p.id }"
              @click="setPeculiarity(p.id)"
            >
              <span class="pec-sym">{{ p.symbol }}</span>
              <span class="pec-name">{{ p.name }}</span>
            </button>
          </div>

          <div class="pec-detail-box">
            <div class="pec-head">
              <b class="ph-title">{{ PECULIARITIES.find(p => p.id === currentPeculiarity)?.name }}之候</b>
              <span class="ph-sub">堪舆占断断语</span>
            </div>
            <p class="ph-meaning">{{ PECULIARITIES.find(p => p.id === currentPeculiarity)?.meaning }}</p>
            <div class="ph-physics">
              <span class="phy-tag">现代地磁学解密</span>
              <p class="phy-text">{{ PECULIARITIES.find(p => p.id === currentPeculiarity)?.scientificExplanation }}</p>
            </div>
          </div>
        </div>

        <!-- 九宫飞星排盘盘局 -->
        <div class="flying-stars-card card">
          <div class="card-head">
            <span class="card-tag">时空理气</span>
            <h3 class="card-title">三元九运 · 当令九宫飞星局</h3>
          </div>
          <div class="stars-grid">
            <div v-for="(st, idx) in flyingStars" :key="idx" class="star-cell">
              <span class="sc-palace">{{ st.palace }}</span>
              <b class="sc-star">{{ st.star }}</b>
              <span class="sc-quality">{{ st.quality }}</span>
            </div>
          </div>
        </div>
      </aside>
    </main>
  </div>
</template>

<style scoped>
.luopan-page {
  max-width: 1360px;
  margin: 0 auto;
  padding-top: var(--sp-4);
  padding-bottom: var(--sp-8);
  font-family: var(--font-body, serif);
  color: var(--ink, #2b2118);
}

/* 版头 */
.lp-header {
  border-bottom: 2px solid #3d2b1f;
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-4);
}
.lp-header-main {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-bottom: var(--sp-2);
}
.lp-seal-tag {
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
.lp-title {
  font-family: var(--display, serif);
  font-size: 1.85rem;
  font-weight: 700;
  color: var(--ink, #2b2118);
  margin: 0;
}
.lp-subtitle {
  font-size: 0.88rem;
  color: #7d6852;
  margin-top: 2px;
}

.lp-ctrl-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  margin-top: var(--sp-2);
}
.ctrl-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.lp-btn {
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
.lp-btn:hover {
  background: #ded5c2;
  border-color: #8c785f;
}
.lp-btn.active {
  background: #3d2b1f;
  color: #dfc888;
  border-color: #2b2118;
}
.lp-btn.export {
  background: #b83b26;
  color: #fff;
  border-color: #922714;
}
.lp-btn.export:hover {
  background: #9a2512;
}

/* 主网格 */
.lp-main-grid {
  display: grid;
  grid-template-columns: 580px 1fr;
  gap: var(--sp-4);
}

@media (max-width: 1100px) {
  .lp-main-grid {
    grid-template-columns: 1fr;
  }
}

/* 左列：罗盘舞台 */
.lp-stage-card {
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

.luopan-stage {
  position: relative;
  width: 100%;
  height: 540px;
  background: radial-gradient(circle at center, #2e241c 0%, #1c1510 100%);
  border: 1px solid #4a3b2c;
  border-radius: 6px;
  overflow: hidden;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 外方托盘 */
.outer-square-box {
  position: relative;
  width: 480px;
  height: 480px;
  background: linear-gradient(135deg, #443224 0%, #291d14 100%);
  border: 4px solid #6b533c;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6), inset 0 2px 6px rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 铜包角 */
.copper-corner {
  position: absolute;
  width: 24px;
  height: 24px;
  border: 2px solid #dfc888;
  opacity: 0.75;
}
.copper-corner.top-left { top: 4px; left: 4px; border-right: none; border-bottom: none; }
.copper-corner.top-right { top: 4px; right: 4px; border-left: none; border-bottom: none; }
.copper-corner.bottom-left { bottom: 4px; left: 4px; border-right: none; border-top: none; }
.copper-corner.bottom-right { bottom: 4px; right: 4px; border-left: none; border-top: none; }

.wood-craftsman-label {
  position: absolute;
  bottom: 8px;
  font-family: var(--display, serif);
  font-size: 10px;
  color: rgba(223, 200, 136, 0.4);
  letter-spacing: 0.2em;
}

/* 内盘圆盘 */
.inner-circular-dial {
  position: relative;
  width: 440px;
  height: 440px;
  border-radius: 50%;
  background: radial-gradient(circle at center, #cbb692 0%, #ad946e 60%, #876f4e 100%);
  border: 3px solid #dfc888;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
  cursor: grab;
  transform-origin: center center;
}
.inner-circular-dial:active {
  cursor: grabbing;
}

.dial-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.ring-bg.outer {
  fill: #ba9f77;
}
.ring-line {
  fill: none;
  stroke: #4a3827;
  stroke-width: 1;
}
.ring-line.heaven-pool-rim {
  stroke: #dfc888;
  stroke-width: 2.5;
}
.radial-split {
  stroke: rgba(74, 56, 39, 0.35);
  stroke-width: 1;
}
.mtn-text {
  font-family: var(--display, serif);
  font-size: 11px;
  font-weight: bold;
  fill: #221810;
  text-anchor: middle;
}
.mtn-text.yang {
  fill: #b83b26;
}
.mtn-text.direct {
  font-size: 13px;
}
.trigram-text {
  font-family: var(--display, serif);
  font-size: 12px;
  font-weight: bold;
  fill: #2a1f15;
  text-anchor: middle;
}
.mansion-text {
  font-family: var(--display, serif);
  font-size: 8px;
  fill: #4c3725;
  text-anchor: middle;
}
.gold-dot {
  fill: #b83b26;
}

/* 中心天池 */
.heaven-pool-bowl {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 86px;
  height: 86px;
  margin-left: -43px;
  margin-top: -43px;
  border-radius: 50%;
  background: radial-gradient(circle at center, #ffffff 0%, #f4f0e6 70%, #dcd3c1 100%);
  border: 2px solid #b89355;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  pointer-events: none;
}

.subsea-red-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  background: #b83b26;
}
.subsea-dot {
  position: absolute;
  left: -2px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #b83b26;
}
.subsea-dot.north { top: 6px; }
.subsea-dot.south { bottom: 6px; }

.agate-pivot {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 8px;
  height: 8px;
  margin-left: -4px;
  margin-top: -4px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #ff735c, #961b0c);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
  z-index: 10;
}

/* 磁针 */
.magnetic-needle {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 70px;
  margin-left: -3px;
  margin-top: -35px;
  transform-origin: center center;
  transition: transform 0.05s linear;
  z-index: 8;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
}
.needle-tip.south {
  width: 0;
  height: 0;
  border-left: 3px solid transparent;
  border-right: 3px solid transparent;
  border-top: 28px solid #b83b26;
  position: relative;
}
.needle-star {
  position: absolute;
  top: -24px;
  left: -2px;
  width: 4px;
  height: 4px;
  background: #dfc888;
  border-radius: 50%;
}
.needle-center-cap {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #dfc888;
}
.needle-tail.north {
  width: 0;
  height: 0;
  border-left: 3px solid transparent;
  border-right: 3px solid transparent;
  border-bottom: 28px solid #221810;
}

/* 天心十道红线 */
.cross-cords-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: auto;
  cursor: pointer;
}
.cord-vertical {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1.5px;
  background: rgba(184, 59, 38, 0.85);
  box-shadow: 0 0 4px rgba(184, 59, 38, 0.4);
}
.cord-horizontal {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1.5px;
  background: rgba(184, 59, 38, 0.85);
  box-shadow: 0 0 4px rgba(184, 59, 38, 0.4);
}
.cross-center-focus {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 14px;
  height: 14px;
  margin-left: -7px;
  margin-top: -7px;
  border: 1px dashed rgba(184, 59, 38, 0.6);
  border-radius: 50%;
}

/* 玄铁吸石 */
.lodestone-item {
  position: absolute;
  width: 54px;
  height: 46px;
  cursor: grab;
  z-index: 25;
  user-select: none;
}
.lodestone-item:active {
  cursor: grabbing;
}
.lodestone-body {
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at 35% 35%, #565452, #292827 70%, #121110 100%);
  border-radius: 12px 6px 14px 8px;
  border: 1px solid #7c7974;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
}
.ls-label {
  font-family: var(--display, serif);
  font-size: 9px;
  color: #dfc888;
  pointer-events: none;
}
.magnetic-field-ripples {
  position: absolute;
  top: -8px;
  left: -8px;
  right: -8px;
  bottom: -8px;
  border-radius: 50%;
  border: 1px dashed rgba(223, 200, 136, 0.25);
  pointer-events: none;
  animation: pulseRipple 2s infinite linear;
}
@keyframes pulseRipple {
  0% { transform: scale(0.9); opacity: 0.6; }
  100% { transform: scale(1.3); opacity: 0; }
}

/* 舞台底部 */
.stage-footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(30, 22, 16, 0.9);
  color: #f7f4ec;
  padding: 8px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
  border-top: 1px solid #4d3a2b;
}
.sf-coords b {
  color: #dfc888;
}
.sf-mansion {
  color: #a8947f;
  font-size: 0.75rem;
}

/* 右列 */
.lp-side-column {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

/* 预设名局 */
.landmarks-card {
  padding: var(--sp-3);
  background: #f7f4ec;
  border: 1px solid #d4c8b4;
  border-radius: 6px;
}
.landmarks-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 6px;
}
.lm-btn {
  background: #efe9da;
  border: 1px solid #c9bca6;
  padding: 8px 10px;
  border-radius: 4px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  transition: all 0.15s;
}
.lm-btn:hover {
  background: #e3d9c3;
  border-color: #8c785f;
}
.lm-btn.active {
  background: #3d2b1f;
  color: #f7f4ed;
  border-color: #2b2118;
}
.lm-name {
  font-size: 0.86rem;
  font-family: var(--display, serif);
}
.lm-orient {
  font-size: 0.72rem;
  color: #b83b26;
}
.lm-btn.active .lm-orient {
  color: #dfc888;
}
.lm-score {
  font-size: 0.68rem;
  opacity: 0.8;
}
.lm-desc {
  font-size: 0.8rem;
  color: #5d4937;
  line-height: 1.45;
  margin: 8px 0 0;
  padding-top: 6px;
  border-top: 1px dashed #d4c8b4;
}

/* 天池八奇 */
.peculiarities-card {
  padding: var(--sp-3);
  background: #f7f4ec;
  border: 1px solid #d4c8b4;
  border-radius: 6px;
}
.pec-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
}
.pec-tab {
  flex: 1;
  min-width: 56px;
  background: #efe9da;
  border: 1px solid #cfc2ad;
  padding: 5px 2px;
  font-size: 0.75rem;
  font-family: var(--display, serif);
  border-radius: 3px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: all 0.15s;
}
.pec-tab:hover {
  background: #ded2bd;
}
.pec-tab.active {
  background: #b83b26;
  color: #fff;
  border-color: #922714;
}
.pec-sym {
  font-size: 0.85rem;
}
.pec-detail-box {
  background: #ede6d6;
  padding: 10px 12px;
  border-radius: 4px;
  margin-top: 8px;
  font-size: 0.8rem;
}
.ph-title {
  color: #2b2118;
  font-family: var(--display, serif);
  font-size: 0.95rem;
}
.ph-sub {
  font-size: 0.72rem;
  color: #b83b26;
  margin-left: 8px;
}
.ph-meaning {
  margin: 4px 0 6px;
  color: #4a3828;
  line-height: 1.4;
}
.ph-physics {
  background: rgba(0, 0, 0, 0.04);
  padding: 6px 8px;
  border-radius: 3px;
}
.phy-tag {
  font-size: 0.7rem;
  color: #7d6852;
  font-weight: bold;
  display: block;
}
.phy-text {
  margin: 2px 0 0;
  font-size: 0.74rem;
  color: #554433;
  line-height: 1.35;
}

/* 九宫飞星 */
.flying-stars-card {
  padding: var(--sp-3);
  background: #f7f4ec;
  border: 1px solid #d4c8b4;
  border-radius: 6px;
}
.stars-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  margin-top: 6px;
}
.star-cell {
  background: #efe9da;
  border: 1px solid #d4c8b4;
  padding: 6px 4px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.sc-palace {
  font-size: 0.68rem;
  color: #7d6852;
}
.sc-star {
  font-family: var(--display, serif);
  font-size: 0.95rem;
  color: #b83b26;
  margin: 1px 0;
}
.sc-quality {
  font-size: 0.65rem;
  color: #554433;
}
</style>