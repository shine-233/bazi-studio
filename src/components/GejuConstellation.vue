<script setup lang="ts">
/**
 * 星罗棋布 · 命理格局引力星图与五行气象推演台 (GejuConstellation.vue)
 * ===================================================================
 * v3「朱墨刻本」高阶物性交互系统：
 *   - 宋刻《苏州石刻天文图》天象界画底板：周天三百六十五度分度环、内天规、
 *     二十八宿赤经辐射线与四象分野（青龙、朱雀、白虎、玄武、勾陈）；
 *   - 49 宿格局多质点弹簧微物理引擎（Spring-Mass & Coulomb Repulsion Simulation）：
 *     - 49 颗格局星位在空间中呼吸悬浮，随五行向心吸力与斥力平衡分布；
 *     - 手势/鼠标可任意抓取星位拖拽拉扯，相连的同气星宿如皮筋般弹性震颤震荡；
 *     - 光标临近推移（Cursor Proximity Push）：在 80px 范围内产生微弱气流推力；
 *     - 拨动星野（Stellar Torque）：为全图注入角动量旋转冲量，星宿惯性回旋后平稳回位；
 *   - 五行声学共鸣（sfx.pentatonic）：
 *     - 木 -> 角音 (jiao)
 *     - 火 -> 徵音 (zhi)
 *     - 土 -> 宫音 (gong)
 *     - 金 -> 商音 (shang)
 *     - 水 -> 羽音 (yu)
 *     辅以硬件轻微触感震动（sfx.haptic）；
 *   - 案头星宿解真卷（Inspection Scroll）：展开宋版宣纸案台，呈现古籍出处与原文金句。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

interface Lineage {
  name: string
  cat: string
  sources: string[]
  era_span: string
  ancient_lineage: boolean
  snips_n: number
}

interface Snip { book: string; text: string }
interface Definition { sources: Record<string, number>; snips: Snip[] }

const props = defineProps<{
  lineage: Lineage[]
  catalog: Record<string, { total: number }>
  defs: Record<string, Definition>
  selectedName: string | null
}>()

const emit = defineEmits<{
  (e: 'select', name: string): void
}>()

const router = useRouter()

type Ele = '木' | '火' | '土' | '金' | '水'

interface StarNode {
  id: string
  name: string
  cat: string
  ele: Ele
  sourcesCount: number
  snipsCount: number
  ancient: boolean
  // 物理状态
  x: number
  y: number
  vx: number
  vy: number
  fx: number
  fy: number
  radius: number
  targetX: number
  targetY: number
}

interface ConstellationEdge {
  source: string
  target: string
  rel: '生' | '克' | '同宗'
  strength: number
}

const VIEW_W = 880
const VIEW_H = 620
const CENTER_X = VIEW_W / 2
const CENTER_Y = VIEW_H / 2

// 五行得名专旺格与四灵格
const NAMED_ELE: Record<string, Ele> = {
  曲直: '木', 炎上: '火', 稼穑: '土', 从革: '金', 润下: '水',
  青龙伏形: '木', 朱雀乘风: '火', 勾陈得位: '土', 白虎持势: '金', 玄武当权: '水',
  六乙鼠贵: '木', 六阴朝阳: '火', 飞天禄马: '金', 魁罡: '金', 金章: '金',
  龙归大海: '水', 天阙地轴: '水', 官贵堂: '土', 拱贵: '土', 暗禄: '土',
}

function deriveEle(name: string, index: number): Ele {
  if (NAMED_ELE[name]) return NAMED_ELE[name]!
  for (const e of ['木', '火', '土', '金', '水'] as const) {
    if (name.includes(e)) return e
  }
  // 按照索引哈希分布至五行
  const list: Ele[] = ['木', '火', '土', '金', '水']
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 5
  }
  return list[(hash + index) % 5]!
}

// 典型格局四柱例证，用于一键排盘推演
const SAMPLE_PILLARS: Record<string, string> = {
  曲直: '甲寅 丁卯 甲辰 乙亥',
  炎上: '丙寅 甲午 丙戌 乙未',
  稼穑: '戊辰 己未 戊戌 己丑',
  从革: '辛酉 丁酉 庚申 辛巳',
  润下: '壬申 辛亥 壬子 庚子',
  青龙伏形: '甲子 丙寅 甲子 丁卯',
  朱雀乘风: '丙申 甲午 丙午 戊子',
  勾陈得位: '戊子 癸亥 戊子 丁巳',
  白虎持势: '庚申 乙酉 庚申 辛巳',
  玄武当权: '壬辰 辛亥 壬子 癸卯',
  六乙鼠贵: '乙亥 己丑 乙巳 丙子',
  六阴朝阳: '辛亥 辛丑 辛酉 戊子',
  飞天禄马: '庚子 壬子 庚子 壬子',
  魁罡: '戊戌 庚申 戊戌 壬戌',
  龙归大海: '壬辰 壬寅 壬子 壬子',
  拱贵: '甲寅 丁丑 甲子 丙寅',
  暗禄: '庚申 丙戌 庚申 丁亥',
  金章: '辛巳 癸巳 庚申 辛巳',
}

// 交互与物理模拟配置
const nodes = ref<StarNode[]>([])
const edges = ref<ConstellationEdge[]>([])
const layoutMode = ref<'wuxing' | 'lineage' | 'orbit'>('wuxing')
const activeEleFilter = ref<Ele | 'all'>('all')

const hoveredNode = ref<StarNode | null>(null)
const selectedNode = ref<StarNode | null>(null)
const isDragging = ref(false)
const draggedNodeId = ref<string | null>(null)

// 鼠标光标坐标
let mouseX = -9999
let mouseY = -9999
let isPointerInside = false

// 动画与物理帧
let animFrameId = 0
let lastTime = 0

// 浑天星盘旋转角与角速度
const spinAngle = ref(0)
let spinAngularVelocity = 0

/** 初始化 49 宿格局质点 */
function initNodes(): void {
  const list = props.lineage
  const newNodes: StarNode[] = []

  list.forEach((item, i) => {
    const ele = deriveEle(item.name, i)
    const sources = props.defs[item.name]?.sources ?? {}
    const totalSources = Object.values(sources).reduce((a, b) => a + b, 0)
    const snips = props.defs[item.name]?.snips?.length ?? item.snips_n

    // 初始位置：按五行四象或随机极坐标微偏
    const angle = (i / list.length) * Math.PI * 2
    const dist = 120 + ((i * 37) % 150)
    const x = CENTER_X + Math.cos(angle) * dist
    const y = CENTER_Y + Math.sin(angle) * dist

    newNodes.push({
      id: item.name,
      name: item.name,
      cat: item.cat,
      ele,
      sourcesCount: totalSources,
      snipsCount: snips,
      ancient: item.ancient_lineage,
      x,
      y,
      vx: 0,
      vy: 0,
      fx: 0,
      fy: 0,
      radius: Math.max(14, Math.min(22, 14 + Math.sqrt(totalSources))),
      targetX: CENTER_X,
      targetY: CENTER_Y,
    })
  })

  nodes.value = newNodes
  updateTargetAnchors()
  buildConstellationEdges()
}

/** 计算各模式下的引力中心锚点 */
function updateTargetAnchors(): void {
  const n = nodes.value.length
  if (n === 0) return

  if (layoutMode.value === 'wuxing') {
    // 五行四象分野：
    // 木在东 (右) (640, 310)
    // 火在南 (上) (440, 150)
    // 金在西 (左) (240, 310)
    // 水在北 (下) (440, 470)
    // 土在中 (440, 310)
    const sectorCenters: Record<Ele, { x: number; y: number; r: number }> = {
      木: { x: CENTER_X + 190, y: CENTER_Y, r: 85 },
      火: { x: CENTER_X, y: CENTER_Y - 160, r: 85 },
      金: { x: CENTER_X - 190, y: CENTER_Y, r: 85 },
      水: { x: CENTER_X, y: CENTER_Y + 160, r: 85 },
      土: { x: CENTER_X, y: CENTER_Y, r: 65 },
    }

    // 每个五行组内部均匀绕圈排布
    const eleGroups: Record<Ele, StarNode[]> = { 木: [], 火: [], 土: [], 金: [], 水: [] }
    nodes.value.forEach((node) => {
      eleGroups[node.ele].push(node)
    })

    Object.entries(eleGroups).forEach(([e, group]) => {
      const c = sectorCenters[e as Ele]
      group.forEach((node, idx) => {
        const theta = (idx / group.length) * Math.PI * 2
        const rad = c.r * (0.35 + 0.65 * ((idx % 3) / 2))
        node.targetX = c.x + Math.cos(theta) * rad
        node.targetY = c.y + Math.sin(theta) * rad
      })
    })
  } else if (layoutMode.value === 'lineage') {
    // 按宗族流派聚落
    const cats = [...new Set(nodes.value.map((x) => x.cat))]
    const catAngleStep = (Math.PI * 2) / Math.max(1, cats.length)

    cats.forEach((catName, ci) => {
      const baseAngle = ci * catAngleStep - Math.PI / 2
      const cx = CENTER_X + Math.cos(baseAngle) * 180
      const cy = CENTER_Y + Math.sin(baseAngle) * 170
      const group = nodes.value.filter((x) => x.cat === catName)

      group.forEach((node, gi) => {
        const subAngle = (gi / group.length) * Math.PI * 2
        const subRad = 55 + (gi % 4) * 14
        node.targetX = cx + Math.cos(subAngle) * subRad
        node.targetY = cy + Math.sin(subAngle) * subRad
      })
    })
  } else {
    // 同心璇玑环道
    nodes.value.forEach((node, i) => {
      // 依书证书目分三层轨道
      let orbitR = 220
      if (node.sourcesCount > 15) orbitR = 100
      else if (node.sourcesCount > 6) orbitR = 160

      const angle = (i / nodes.value.length) * Math.PI * 2
      node.targetX = CENTER_X + Math.cos(angle) * orbitR
      node.targetY = CENTER_Y + Math.sin(angle) * orbitR
    })
  }
}

/** 编织星宿脉络（五行生克与同气连线） */
function buildConstellationEdges(): void {
  const newEdges: ConstellationEdge[] = []
  const list = nodes.value

  const SHENG: Record<Ele, Ele> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
  const KE: Record<Ele, Ele> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

  // 1. 同行核心星宿互连
  const eleBuckets: Record<Ele, StarNode[]> = { 木: [], 火: [], 土: [], 金: [], 水: [] }
  list.forEach((n) => eleBuckets[n.ele].push(n))

  Object.values(eleBuckets).forEach((group) => {
    for (let i = 0; i < group.length; i++) {
      const a = group[i]!
      // 连接相邻的 1~2 个同宗节点
      const b = group[(i + 1) % group.length]
      if (b && a.id !== b.id) {
        newEdges.push({ source: a.id, target: b.id, rel: '同宗', strength: 0.035 })
      }
    }
  })

  // 2. 名格之间的相生相克连线
  const coreNamed = ['曲直', '炎上', '稼穑', '从革', '润下']
  for (let i = 0; i < coreNamed.length; i++) {
    const nameA = coreNamed[i]!
    const nodeA = list.find((x) => x.name === nameA)
    if (!nodeA) continue

    for (let j = i + 1; j < coreNamed.length; j++) {
      const nameB = coreNamed[j]!
      const nodeB = list.find((x) => x.name === nameB)
      if (!nodeB) continue

      if (SHENG[nodeA.ele] === nodeB.ele || SHENG[nodeB.ele] === nodeA.ele) {
        newEdges.push({ source: nodeA.id, target: nodeB.id, rel: '生', strength: 0.05 })
      } else if (KE[nodeA.ele] === nodeB.ele || KE[nodeB.ele] === nodeA.ele) {
        newEdges.push({ source: nodeA.id, target: nodeB.id, rel: '克', strength: 0.025 })
      }
    }
  }

  edges.value = newEdges
}

/** 物理仿真步进：弹簧受力 + 库伦斥力 + 阻尼 + 光标排斥 */
function physicsTick(dt: number): void {
  const list = nodes.value
  const n = list.length
  if (n === 0) return

  // 浑天旋转阻尼衰减
  if (Math.abs(spinAngularVelocity) > 0.0001) {
    spinAngle.value += spinAngularVelocity * dt * 60
    spinAngularVelocity *= 0.94
  } else {
    spinAngularVelocity = 0
  }

  const kCentering = 0.045
  const kRepulsion = 1200
  const kSpring = 0.025
  const damping = 0.88

  // 1. 重置受力
  for (let i = 0; i < n; i++) {
    const node = list[i]!
    node.fx = 0
    node.fy = 0

    // 向各自目标位置软弹簧吸附
    node.fx += (node.targetX - node.x) * kCentering
    node.fy += (node.targetY - node.y) * kCentering
  }

  // 2. 质点间库伦排斥力
  for (let i = 0; i < n; i++) {
    const a = list[i]!
    for (let j = i + 1; j < n; j++) {
      const b = list[j]!
      const dx = b.x - a.x
      const dy = b.y - a.y
      const distSq = dx * dx + dy * dy + 100
      const dist = Math.sqrt(distSq)
      const minD = a.radius + b.radius + 18

      if (dist < minD * 2.2) {
        const force = kRepulsion / distSq
        const fx = (dx / dist) * force
        const fy = (dy / dist) * force
        a.fx -= fx
        a.fy -= fy
        b.fx += fx
        b.fy += fy
      }
    }
  }

  // 3. 弹簧边连线拉力
  const nodeMap = new Map<string, StarNode>()
  list.forEach((x) => nodeMap.set(x.id, x))

  edges.value.forEach((edge) => {
    const a = nodeMap.get(edge.source)
    const b = nodeMap.get(edge.target)
    if (!a || !b) return

    const dx = b.x - a.x
    const dy = b.y - a.y
    const dist = Math.sqrt(dx * dx + dy * dy) || 1
    const targetDist = 70
    const delta = dist - targetDist
    const f = delta * kSpring * edge.strength * 10

    const fx = (dx / dist) * f
    const fy = (dy / dist) * f
    a.fx += fx
    a.fy += fy
    b.fx -= fx
    b.fy -= fy
  })

  // 4. 光标临近气流微排斥
  if (isPointerInside && !isDragging.value) {
    const pushRadius = 88
    for (let i = 0; i < n; i++) {
      const node = list[i]!
      const dx = node.x - mouseX
      const dy = node.y - mouseY
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist > 0 && dist < pushRadius) {
        const pForce = (1 - dist / pushRadius) * 4.2
        node.fx += (dx / dist) * pForce
        node.fy += (dy / dist) * pForce
      }
    }
  }

  // 5. 积分更新位置并施加天规圆形边界限制
  const maxR = 270
  for (let i = 0; i < n; i++) {
    const node = list[i]!
    if (isDragging.value && draggedNodeId.value === node.id) {
      // 被拖拽的节点强行锁定在指针处
      node.vx = 0
      node.vy = 0
      continue
    }

    node.vx = (node.vx + node.fx * dt) * damping
    node.vy = (node.vy + node.fy * dt) * damping

    node.x += node.vx
    node.y += node.vy

    // 约束在天圆内
    const cdx = node.x - CENTER_X
    const cdy = node.y - CENTER_Y
    const cdist = Math.sqrt(cdx * cdx + cdy * cdy)
    if (cdist > maxR) {
      const factor = maxR / cdist
      node.x = CENTER_X + cdx * factor
      node.y = CENTER_Y + cdy * factor
      node.vx *= -0.4
      node.vy *= -0.4
    }
  }
}

/** 动画循环 */
function step(time: number): void {
  if (lastTime === 0) lastTime = time
  const dt = Math.min(0.04, (time - lastTime) / 1000)
  lastTime = time

  physicsTick(dt)
  animFrameId = requestAnimationFrame(step)
}

/** 拨动浑天星盘：注入角动量旋转冲击 */
function spinAstrolabe(): void {
  sfx.chime(380, 1.8, 0.08)
  sfx.haptic([12, 18, 12])
  spinAngularVelocity = (Math.random() > 0.5 ? 1 : -1) * (0.045 + Math.random() * 0.025)
  toast('已拨动浑天星野：角动量回旋周流，星宿随位循度')
}

/** 切换拓扑布局模式 */
function setLayoutMode(m: 'wuxing' | 'lineage' | 'orbit'): void {
  sfx.toggle()
  sfx.haptic(10)
  layoutMode.value = m
  updateTargetAnchors()
}

/** 五音共鸣播放 */
function playEleSound(ele: Ele): void {
  const noteMap: Record<Ele, 'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'> = {
    木: 'jiao', // 角音
    火: 'zhi',  // 徵音
    土: 'gong', // 宫音
    金: 'shang',// 商音
    水: 'yu',   // 羽音
  }
  sfx.pentatonic(noteMap[ele], 0.08)
}

/** 选中星宿节点 */
function selectStar(node: StarNode): void {
  selectedNode.value = node
  playEleSound(node.ele)
  sfx.haptic(14)
  emit('select', node.name)
}

/** 鼠标指针事件：抓取拖拽 */
function onPointerDown(e: PointerEvent, node: StarNode): void {
  isDragging.value = true
  draggedNodeId.value = node.id
  selectStar(node)
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onSvgPointerMove(e: PointerEvent): void {
  const svg = (e.currentTarget as SVGElement).getBoundingClientRect()
  const scaleX = VIEW_W / svg.width
  const scaleY = VIEW_H / svg.height
  mouseX = (e.clientX - svg.left) * scaleX
  mouseY = (e.clientY - svg.top) * scaleY
  isPointerInside = true

  if (isDragging.value && draggedNodeId.value) {
    const dragged = nodes.value.find((x) => x.id === draggedNodeId.value)
    if (dragged) {
      dragged.x = mouseX
      dragged.y = mouseY
    }
  }
}

function onSvgPointerUp(e: PointerEvent): void {
  if (isDragging.value) {
    sfx.woodClack(0.06)
    sfx.haptic(8)
  }
  isDragging.value = false
  draggedNodeId.value = null
  try {
    ;(e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch { /* noop */ }
}

function onSvgPointerLeave(): void {
  isPointerInside = false
  mouseX = -9999
  mouseY = -9999
  if (isDragging.value) {
    isDragging.value = false
    draggedNodeId.value = null
  }
}

/** 一键载入排盘推演 */
function toChart(pillars: string, name: string): void {
  sfx.gong()
  toast(`即将载入【${name}】经典命例（${pillars}）至八字排盘推演…`)
  router.push(`/chart?q=${encodeURIComponent(pillars)}`)
}

// 监听外部 selectedName 变化同步高亮
watch(
  () => props.selectedName,
  (newName) => {
    if (newName) {
      const match = nodes.value.find((x) => x.name === newName)
      if (match) selectedNode.value = match
    }
  },
)

onMounted(() => {
  initNodes()
  animFrameId = requestAnimationFrame(step)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animFrameId)
})

// 过滤后的高亮节点计算
const isNodeHighlighted = (node: StarNode): boolean => {
  if (activeEleFilter.value !== 'all' && node.ele !== activeEleFilter.value) {
    return false
  }
  return true
}

const isNodeRelated = (node: StarNode): boolean => {
  if (!selectedNode.value) return false
  if (node.id === selectedNode.value.id) return true
  // 查找是否有相连的边
  return edges.value.some(
    (e) =>
      (e.source === selectedNode.value!.id && e.target === node.id) ||
      (e.target === selectedNode.value!.id && e.source === node.id),
  )
}

// 选中节点的详情计算
const activeDef = computed(() => {
  if (!selectedNode.value) return null
  return props.defs[selectedNode.value.name] ?? null
})

const activeSamplePillars = computed(() => {
  if (!selectedNode.value) return null
  return SAMPLE_PILLARS[selectedNode.value.name] ?? null
})
</script>

<template>
  <div class="geju-sky-wrap">
    <!-- 推演台顶栏操作工具条 -->
    <div class="sky-toolbar">
      <div class="left-controls">
        <span class="seal-mark">星罗</span>
        <span class="tool-caption">命理格局引力星图推演台</span>
      </div>

      <!-- 拓扑模式切换 -->
      <div class="mode-toggles">
        <button
          class="t-btn" :class="{ on: layoutMode === 'wuxing' }"
          title="按五行四象分野布局"
          @click="setLayoutMode('wuxing')"
        >
          四象分野
        </button>
        <button
          class="t-btn" :class="{ on: layoutMode === 'lineage' }"
          title="按宗族流派聚落布局"
          @click="setLayoutMode('lineage')"
        >
          宗派聚落
        </button>
        <button
          class="t-btn" :class="{ on: layoutMode === 'orbit' }"
          title="按同心璇玑环道布局"
          @click="setLayoutMode('orbit')"
        >
          璇玑同心
        </button>
      </div>

      <!-- 五行显曜滤镜 -->
      <div class="ele-filters">
        <button
          class="ele-tag" :class="{ on: activeEleFilter === 'all' }"
          @click="activeEleFilter = 'all'; sfx.blip()"
        >
          全部
        </button>
        <button
          v-for="e in ['木', '火', '土', '金', '水'] as const" :key="e"
          class="ele-tag" :class="[`ele-${e}`, { on: activeEleFilter === e }]"
          @click="activeEleFilter = e; playEleSound(e)"
        >
          {{ e }}
        </button>
      </div>

      <!-- 拨动星宿旋转冲量 -->
      <button class="ghost action-spin" title="对星盘注入角动量扭矩" @click="spinAstrolabe">
        ☯ 拨动星野
      </button>
    </div>

    <!-- 交互天球视口 -->
    <div class="astrolabe-viewport">
      <svg
        class="sky-svg"
        :viewBox="`0 0 ${VIEW_W} ${VIEW_H}`"
        preserveAspectRatio="xMidYMid meet"
        @pointermove="onSvgPointerMove"
        @pointerup="onSvgPointerUp"
        @pointerleave="onSvgPointerLeave"
      >
        <defs>
          <!-- 朱墨木刻纸质背景滤镜 -->
          <radialGradient id="skyCenterGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="var(--gold)" stop-opacity="0.04" />
            <stop offset="70%" stop-color="var(--panel-2)" stop-opacity="0.02" />
            <stop offset="100%" stop-color="transparent" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- 星盘底晕 -->
        <circle :cx="CENTER_X" :cy="CENTER_Y" r="280" fill="url(#skyCenterGlow)" />

        <!-- 浑天宋刻天文经纬规线（随 spinAngle 惯性缓慢自转） -->
        <g :transform="`rotate(${spinAngle} ${CENTER_X} ${CENTER_Y})`" class="astrolabe-grid">
          <!-- 外天规与周天分度 -->
          <circle :cx="CENTER_X" :cy="CENTER_Y" r="275" class="outer-gauge" />
          <circle :cx="CENTER_X" :cy="CENTER_Y" r="268" class="degree-ring" />

          <!-- 二十四向经纬射线 -->
          <line
            v-for="i in 24" :key="'ray-' + i"
            :x1="CENTER_X + Math.cos((i * Math.PI) / 12) * 80"
            :y1="CENTER_Y + Math.sin((i * Math.PI) / 12) * 80"
            :x2="CENTER_X + Math.cos((i * Math.PI) / 12) * 268"
            :y2="CENTER_Y + Math.sin((i * Math.PI) / 12) * 268"
            class="celestial-ray"
          />

          <!-- 内天规与赤道圈 -->
          <circle :cx="CENTER_X" :cy="CENTER_Y" r="190" class="mid-gauge" />
          <circle :cx="CENTER_X" :cy="CENTER_Y" r="100" class="inner-gauge" />

          <!-- 四象分野铭刻印记 -->
          <text :x="CENTER_X + 225" :y="CENTER_Y + 5" class="cardinal-seal east">东 · 青龙木</text>
          <text :x="CENTER_X" :y="CENTER_Y - 225" class="cardinal-seal south">南 · 朱雀火</text>
          <text :x="CENTER_X - 225" :y="CENTER_Y + 5" class="cardinal-seal west">西 · 白虎金</text>
          <text :x="CENTER_X" :y="CENTER_Y + 235" class="cardinal-seal north">北 · 玄武水</text>
          <text :x="CENTER_X" :y="CENTER_Y + 4" class="cardinal-seal center">中宫 · 勾陈土</text>
        </g>

        <!-- 星宿脉络连线（Edges） -->
        <g class="edges-layer">
          <g v-for="(e, ei) in edges" :key="'edge-' + ei">
            <!-- 获取两端节点位置 -->
            <path
              v-if="nodes.find(n => n.id === e.source) && nodes.find(n => n.id === e.target)"
              :d="`
                M ${nodes.find(n => n.id === e.source)!.x} ${nodes.find(n => n.id === e.source)!.y}
                Q ${(nodes.find(n => n.id === e.source)!.x + nodes.find(n => n.id === e.target)!.x) / 2 + (ei % 2 === 0 ? 12 : -12)}
                  ${(nodes.find(n => n.id === e.source)!.y + nodes.find(n => n.id === e.target)!.y) / 2 + (ei % 2 === 0 ? -12 : 12)}
                  ${nodes.find(n => n.id === e.target)!.x} ${nodes.find(n => n.id === e.target)!.y}
              `"
              class="constellation-edge"
              :class="[
                e.rel === '生' ? 'edge-sheng' : e.rel === '克' ? 'edge-ke' : 'edge-tong',
                {
                  faded: (activeEleFilter !== 'all' && (
                    nodes.find(n => n.id === e.source)!.ele !== activeEleFilter &&
                    nodes.find(n => n.id === e.target)!.ele !== activeEleFilter
                  ))
                }
              ]"
            />
          </g>
        </g>

        <!-- 49 宿格局星位节点（Stars） -->
        <g class="nodes-layer">
          <g
            v-for="node in nodes" :key="node.id"
            class="star-node"
            :class="[
              `ele-${node.ele}`,
              {
                selected: selectedNode?.id === node.id,
                hovered: hoveredNode?.id === node.id,
                faded: !isNodeHighlighted(node),
                related: isNodeRelated(node),
                dragging: isDragging && draggedNodeId === node.id
              }
            ]"
            :transform="`translate(${node.x}, ${node.y})`"
            @pointerdown="onPointerDown($event, node)"
            @mouseenter="hoveredNode = node; sfx.tick()"
            @mouseleave="hoveredNode = null"
            @click="selectStar(node)"
          >
            <!-- 选中时的朱砂光圈波纹 -->
            <circle
              v-if="selectedNode?.id === node.id"
              cx="0" cy="0" :r="node.radius + 10"
              class="star-ripple"
            />

            <!-- 节点外圈方圆基座 -->
            <circle
              cx="0" cy="0" :r="node.radius"
              class="star-body"
            />

            <!-- 古典互证星芒小标识 -->
            <circle
              v-if="node.ancient"
              cx="0" :cy="-node.radius - 3" r="2.2"
              class="ancient-starlet"
            />

            <!-- 星位汉字名牌 -->
            <text cx="0" cy="0" dy="0.34em" class="star-name">
              {{ node.name.length > 2 ? node.name.slice(0, 2) : node.name }}
            </text>

            <!-- 悬停名全称小签 -->
            <g v-if="hoveredNode?.id === node.id || selectedNode?.id === node.id" class="full-name-tag">
              <rect
                :x="-node.name.length * 7 - 6"
                :y="-node.radius - 24"
                :width="node.name.length * 14 + 12"
                height="18"
                rx="2"
                class="tag-bg"
              />
              <text
                x="0"
                :y="-node.radius - 12"
                class="tag-text"
              >
                {{ node.name }}
              </text>
            </g>
          </g>
        </g>
      </svg>

      <!-- 案头星宿解真卷（侧边浮动或底部展开） -->
      <transition name="scroll-drawer">
        <aside v-if="selectedNode" class="inspection-scroll">
          <div class="scroll-ribbon">
            <span class="ribbon-seal">{{ selectedNode.ele }}</span>
            <div class="ribbon-title">
              <h4>{{ selectedNode.name }}</h4>
              <small>{{ selectedNode.cat }} · {{ selectedNode.ele }}气专行</small>
            </div>
            <button class="ghost close-btn" @click="selectedNode = null; sfx.toggle()">✕</button>
          </div>

          <div class="scroll-body">
            <!-- 古典互证标识与源流年代 -->
            <div class="meta-row">
              <span v-if="selectedNode.ancient" class="ancient-pill">★ 古典互证</span>
              <span class="sources-pill">{{ selectedNode.sourcesCount }} 处古籍书证</span>
            </div>

            <!-- 书证柱状分布 -->
            <div v-if="activeDef" class="books-dist">
              <span class="section-tag">典籍分布</span>
              <div class="dist-rows">
                <div
                  v-for="(count, bname) in activeDef.sources" :key="bname"
                  class="book-bar-item"
                >
                  <span class="book-name">{{ bname }}</span>
                  <div class="bar-slot">
                    <span class="bar-fill" :style="{ width: `${Math.min(100, count * 14)}%` }"></span>
                  </div>
                  <span class="book-count">{{ count }}</span>
                </div>
              </div>
            </div>

            <!-- 原文精粹摘录 -->
            <div v-if="activeDef && activeDef.snips.length" class="verse-box">
              <span class="section-tag">古籍原文精粹</span>
              <blockquote class="snip-quote">
                {{ activeDef.snips[0]!.text.replace(/⏎/g, '\n') }}
              </blockquote>
              <span class="quote-source">—— 《{{ activeDef.snips[0]!.book }}》</span>
            </div>

            <!-- 一键排盘推演 -->
            <div class="chart-action-box">
              <div v-if="activeSamplePillars" class="sample-pillars-preview">
                <span class="note">代表命造：</span>
                <b class="sample-p">{{ activeSamplePillars }}</b>
              </div>
              <button
                class="primary enter-chart-btn"
                @click="toChart(activeSamplePillars || '甲寅 丁卯 甲辰 乙亥', selectedNode.name)"
              >
                🧮 载入命盘推演此格局
              </button>
            </div>
          </div>
        </aside>
      </transition>
    </div>
  </div>
</template>

<style scoped>
.geju-sky-wrap {
  display: flex;
  flex-direction: column;
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  border-radius: var(--r-md);
  overflow: hidden;
  margin-bottom: var(--sp-4);
  position: relative;
}

/* 工具栏 */
.sky-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4);
  background: var(--panel-2);
  border-bottom: var(--rule-hair) solid var(--line);
  flex-wrap: wrap;
}

.left-controls {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.seal-mark {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: var(--fs-sub);
  font-weight: 700;
  border-radius: 2px;
}

.tool-caption {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
  font-weight: 700;
  letter-spacing: 0.05em;
}

.mode-toggles {
  display: flex;
  gap: 3px;
  background: var(--inset);
  padding: 2px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
}

.t-btn {
  padding: 3px 10px;
  background: none;
  border: none;
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--dim);
  border-radius: 2px;
  cursor: pointer;
  min-height: 0;
  transition: all var(--dur-fast) var(--ease-out);
}
.t-btn.on {
  background: var(--panel);
  color: var(--gold);
  font-weight: 700;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.ele-filters {
  display: flex;
  gap: 4px;
}

.ele-tag {
  padding: 2px 7px;
  font-size: var(--fs-note);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel);
  color: var(--dim);
  cursor: pointer;
  min-height: 0;
  transition: all var(--dur-fast) var(--ease-out);
}
.ele-tag:hover {
  border-color: var(--gold);
  color: var(--fg);
}
.ele-tag.on {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  font-weight: 700;
}

.action-spin {
  padding: 4px 12px;
  font-size: var(--fs-note);
  min-height: 0;
  color: var(--gold);
  border-color: color-mix(in srgb, var(--gold) 40%, var(--line));
}
.action-spin:hover {
  border-color: var(--gold);
}

/* 视口 */
.astrolabe-viewport {
  position: relative;
  width: 100%;
  min-height: 480px;
  background: var(--paper, #f7f4ec);
  overflow: hidden;
  user-select: none;
  touch-action: none;
}

.sky-svg {
  display: block;
  width: 100%;
  height: auto;
  min-height: 480px;
  cursor: grab;
}
.sky-svg:active {
  cursor: grabbing;
}

/* 经纬界画线条 */
.astrolabe-grid {
  pointer-events: none;
}

.outer-gauge {
  fill: none;
  stroke: var(--line);
  stroke-width: 2.2;
}

.degree-ring {
  fill: none;
  stroke: var(--line);
  stroke-width: 1;
  stroke-dasharray: 2 4;
}

.celestial-ray {
  stroke: var(--line);
  stroke-width: 0.6;
  opacity: 0.45;
}

.mid-gauge {
  fill: none;
  stroke: var(--line);
  stroke-width: 1.2;
  stroke-dasharray: 6 5;
  opacity: 0.7;
}

.inner-gauge {
  fill: none;
  stroke: var(--gold);
  stroke-width: 1.4;
  opacity: 0.4;
}

.cardinal-seal {
  font-family: var(--display);
  font-size: 11px;
  fill: var(--dim);
  text-anchor: middle;
  dominant-baseline: middle;
  letter-spacing: 0.08em;
  opacity: 0.85;
}
.cardinal-seal.center {
  font-size: 12px;
  fill: var(--gold);
  opacity: 0.95;
}

/* 边（Edges） */
.constellation-edge {
  fill: none;
  stroke-linecap: round;
  transition: opacity var(--dur-med) var(--ease-out);
}
.edge-sheng {
  stroke: var(--gold);
  stroke-width: 1.6;
  opacity: 0.7;
}
.edge-ke {
  stroke: var(--dim);
  stroke-width: 1.2;
  stroke-dasharray: 4 3;
  opacity: 0.55;
}
.edge-tong {
  stroke: var(--line);
  stroke-width: 1;
  stroke-dasharray: 2 2;
  opacity: 0.5;
}
.constellation-edge.faded {
  opacity: 0.08;
}

/* 星宿节点 */
.star-node {
  cursor: pointer;
  transition: transform var(--dur-fast) var(--ease-out);
}

.star-body {
  fill: var(--panel);
  stroke: var(--line);
  stroke-width: 1.6;
  transition: all var(--dur-fast) var(--ease-out);
}

.star-name {
  font-family: var(--display);
  font-size: 10.5px;
  fill: var(--fg);
  text-anchor: middle;
  pointer-events: none;
  font-weight: 500;
}

.ancient-starlet {
  fill: var(--teal);
}

/* 节点状态变化 */
.star-node:hover .star-body {
  stroke: var(--gold);
  fill: color-mix(in srgb, var(--gold) 12%, var(--panel));
}
.star-node:hover .star-name {
  fill: var(--gold);
  font-weight: 700;
}

.star-node.selected .star-body {
  stroke: var(--gold);
  stroke-width: 2.4;
  fill: color-mix(in srgb, var(--gold) 20%, var(--panel));
}
.star-node.selected .star-name {
  fill: var(--gold);
  font-weight: 700;
}

.star-ripple {
  fill: none;
  stroke: var(--gold);
  stroke-width: 1.4;
  opacity: 0.8;
  animation: star-pulse 1.8s infinite ease-out;
}

@keyframes star-pulse {
  0% { transform: scale(0.9); opacity: 0.85; }
  100% { transform: scale(1.35); opacity: 0; }
}

.star-node.related .star-body {
  stroke: var(--gold);
  fill: color-mix(in srgb, var(--gold) 8%, var(--panel));
}

.star-node.faded {
  opacity: 0.22;
}

.star-node.dragging {
  opacity: 0.95;
}

.full-name-tag .tag-bg {
  fill: var(--panel);
  stroke: var(--gold);
  stroke-width: 1;
}
.full-name-tag .tag-text {
  font-family: var(--display);
  font-size: 11px;
  fill: var(--gold);
  text-anchor: middle;
  font-weight: 700;
}

/* 案头星宿解真卷抽屉 */
.inspection-scroll {
  position: absolute;
  top: 14px;
  right: 14px;
  bottom: 14px;
  width: 310px;
  background: var(--paper, #f7f4ec);
  border: var(--rule-mid) solid var(--fg);
  border-top: var(--rule-head) solid var(--gold);
  border-radius: var(--r-sm);
  box-shadow: -4px 8px 24px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  z-index: 40;
  overflow: hidden;
}

.scroll-ribbon {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-4);
  border-bottom: var(--rule-hair) dashed var(--line);
  background: var(--panel);
}

.ribbon-seal {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 14px;
  font-weight: 700;
  border-radius: 2px;
}

.ribbon-title h4 {
  margin: 0;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.ribbon-title small {
  font-size: 11px;
  color: var(--dim);
}

.close-btn {
  margin-left: auto;
  padding: 2px 8px;
  min-height: 0;
  font-size: 11px;
}

.scroll-body {
  padding: var(--sp-3) var(--sp-4);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.meta-row {
  display: flex;
  gap: var(--sp-2);
  align-items: center;
}

.ancient-pill {
  font-size: 11px;
  color: var(--teal);
  border: var(--rule-hair) solid var(--teal);
  border-radius: var(--r-sm);
  padding: 1px 6px;
}

.sources-pill {
  font-size: 11px;
  color: var(--dim);
}

.section-tag {
  display: block;
  font-family: var(--display);
  font-size: 11px;
  color: var(--gold);
  margin-bottom: 4px;
  font-weight: 700;
}

.dist-rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.book-bar-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
}
.book-name {
  width: 76px;
  text-align: right;
  color: var(--fg);
}
.bar-slot {
  flex: 1;
  height: 6px;
  background: var(--inset);
  border-radius: 2px;
  overflow: hidden;
}
.bar-fill {
  display: block;
  height: 100%;
  background: var(--gold);
}
.book-count {
  width: 22px;
  font-family: var(--mono);
  color: var(--dim);
}

.verse-box {
  background: var(--inset);
  border-left: var(--rule-head) solid var(--gold);
  padding: var(--sp-2) var(--sp-3);
  border-radius: 2px;
}
.snip-quote {
  margin: 0;
  font-family: var(--display);
  font-size: 12px;
  line-height: var(--lh-loose);
  color: var(--fg);
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.quote-source {
  display: block;
  text-align: right;
  font-size: 10px;
  color: var(--dim);
  margin-top: 4px;
}

.chart-action-box {
  margin-top: var(--sp-2);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sample-pillars-preview {
  font-size: 12px;
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.sample-p {
  font-family: var(--mono);
  color: var(--gold);
}

.enter-chart-btn {
  width: 100%;
  padding: 6px 0;
  font-size: 12px;
  font-family: var(--display);
}

/* 抽屉平滑过渡 */
.scroll-drawer-enter-active,
.scroll-drawer-leave-active {
  transition: transform var(--dur-med) var(--ease-out), opacity var(--dur-med) var(--ease-out);
}
.scroll-drawer-enter-from,
.scroll-drawer-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

@media (max-width: 768px) {
  .inspection-scroll {
    width: auto;
    left: 10px;
    right: 10px;
    top: auto;
    bottom: 10px;
    max-height: 48%;
  }
}
</style>
