<script setup lang="ts">
/**
 * 大宋千里江山 · 算法生水墨山水画卷工坊 (ShanShuiView.vue)
 * ==========================================================
 * 灵感源自 GitHub 顶尖创意开源项目（如 LingDong 的 {Shan, Shui}* 算法山水、
 * WebGL 水墨物理与《林泉高致》三远法）：
 *   - 远山分层程序化生成（高远、深远、平远法）；
 *   - 三大古典画派设色：
 *     - 「大宋青绿」：王希孟《千里江山图》石青石绿矿物重彩与赭石淡染；
 *     - 「水墨松烟」：范宽《溪山行旅》、李成《晴峦萧寺》深沉墨韵与飞白皴擦；
 *     - 「米氏云山」：米芾米友仁雨山烟树水汽淋漓与横波点苔；
 *   - 自由互动造境手感：
 *     - ⛰️【造峰】：指针在宣纸上划过，随势拔地而起险峻重峦；
 *     - 🌲【植松】：点击山巅云脚，实时生长出虬枝苍松（递归分形生长）；
 *     - ☁️【生岚】：挥洒弥散湿墨水汽，呈现烟云出没掩映之境；
 *     - 🛶【点舟】：在空江澄波上点化一叶扁舟或孤江蓑笠翁；
 *   - 文人题跋与印鉴：
 *     - 题写山水断章，加盖案头治印朱砂印章（sfx.sealStamp + sfx.haptic）；
 *     - 一键高清装裱导出为长卷图片珍藏。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { vReveal } from '../lib/reveal'

type PaletteStyle = 'qinglv' | 'songyan' | 'mishi'
type ToolMode = 'mountain' | 'pine' | 'mist' | 'boat'

interface PineNode {
  x: number
  y: number
  scale: number
}

interface BoatNode {
  x: number
  y: number
  scale: number
}

interface MistPuff {
  x: number
  y: number
  radius: number
  alpha: number
}

const currentStyle = ref<PaletteStyle>('qinglv')
const currentTool = ref<ToolMode>('mountain')
const canvasRef = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null

// 题跋与印记
const poemIdx = ref(0)
const POEMS = [
  { line1: '山气日夕佳', line2: '飞鸟相与还', author: '陶渊明' },
  { line1: '孤舟蓑笠翁', line2: '独钓寒江雪', author: '柳宗元' },
  { line1: '行到水穷处', line2: '坐看云起时', author: '王维' },
  { line1: '春山多胜事', line2: '赏玩夜忘归', author: '于良史' },
  { line1: '江流天地外', line2: '山色有无中', author: '王维' },
]
const customSeal = ref('文心天工')
const stamped = ref(true)

// 生成的山水元素记录
let seed = Math.random() * 1000
const pines = ref<PineNode[]>([])
const boats = ref<BoatNode[]>([])
const mists = ref<MistPuff[]>([])

// 绘制状态
let isDrawing = false
let lastDrawX = 0
let lastDrawY = 0

/** 调色板映射 */
function getPalette(style: PaletteStyle) {
  if (style === 'qinglv') {
    return {
      sky: ['#f4efe2', '#eee5d1'],
      far: 'rgba(78, 110, 105, 0.45)', // 远山石青淡影
      mid: 'rgba(56, 128, 102, 0.75)', // 中山孔雀石绿
      near: '#254e42',                // 近峰重碧
      ochre: 'rgba(182, 122, 74, 0.65)', // 山脚赭石烘染
      ink: '#1c1b18',
      water: 'rgba(168, 195, 185, 0.3)',
      mist: 'rgba(244, 239, 226, 0.6)',
    }
  } else if (style === 'mishi') {
    return {
      sky: ['#ece7db', '#dfd8c8'],
      far: 'rgba(92, 88, 82, 0.35)',
      mid: 'rgba(68, 64, 58, 0.65)',
      near: '#322f2b',
      ochre: 'rgba(120, 112, 98, 0.3)',
      ink: '#181614',
      water: 'rgba(195, 190, 180, 0.4)',
      mist: 'rgba(236, 231, 219, 0.75)',
    }
  } else {
    // 水墨松烟
    return {
      sky: ['#f7f4ed', '#ebe5d8'],
      far: 'rgba(80, 75, 70, 0.4)',
      mid: 'rgba(50, 46, 42, 0.75)',
      near: '#221f1c',
      ochre: 'rgba(140, 125, 110, 0.25)',
      ink: '#151311',
      water: 'rgba(210, 205, 195, 0.35)',
      mist: 'rgba(247, 244, 237, 0.7)',
    }
  }
}

/** 全幅山水渲染流水线 */
function renderAll(): void {
  if (!ctx || !canvasRef.value) return
  const w = canvasRef.value.width
  const h = canvasRef.value.height
  const pal = getPalette(currentStyle.value)

  // 1. 宣纸底色与水晕天色
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h)
  skyGrad.addColorStop(0, pal.sky[0]!)
  skyGrad.addColorStop(1, pal.sky[1]!)
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, 0, w, h)

  // 2. 江水水际平波
  ctx.fillStyle = pal.water
  ctx.fillRect(0, h * 0.58, w, h * 0.42)

  // 3. 第一层：平远天际远山（三叠远岫）
  drawMountainRange(w, h * 0.32, 70, seed + 10, pal.far, 0.003, false)
  drawMountainRange(w, h * 0.38, 85, seed + 20, pal.far, 0.005, false)

  // 4. 远山烟岚隔断
  drawHorizontalMist(w, h * 0.42, 45, pal.mist)

  // 5. 第二层：深远崇山峻岭（主峰群）
  drawMountainRange(w, h * 0.54, 150, seed + 50, pal.mid, 0.007, true)

  // 6. 湿墨生岚水汽层
  drawHorizontalMist(w, h * 0.62, 60, pal.mist)

  // 7. 用户自主涂抹的流岚烟雾
  mists.value.forEach((m) => {
    ctx!.save()
    const g = ctx!.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.radius)
    g.addColorStop(0, pal.mist)
    g.addColorStop(1, 'rgba(247, 244, 237, 0)')
    ctx!.fillStyle = g
    ctx!.beginPath()
    ctx!.arc(m.x, m.y, m.radius, 0, Math.PI * 2)
    ctx!.fill()
    ctx!.restore()
  })

  // 8. 第三层：近水冈陵与临水石矶
  drawMountainRange(w, h * 0.78, 120, seed + 120, pal.near, 0.009, true)

  // 9. 渲染扁舟渔叟
  boats.value.forEach((b) => {
    drawBoat(b.x, b.y, b.scale, pal.ink)
  })

  // 10. 渲染苍松虬枝
  pines.value.forEach((p) => {
    drawPineTree(p.x, p.y, p.scale, pal.ink, pal.near)
  })

  // 11. 文人题跋与朱砂印信
  drawInscription(w, pal.ink)
}

/** 绘制一层山脉曲线 */
function drawMountainRange(
  w: number,
  baseY: number,
  amplitude: number,
  s: number,
  fillColor: string,
  freq: number,
  hasTexture: boolean,
): void {
  if (!ctx) return
  ctx.save()
  ctx.fillStyle = fillColor
  ctx.beginPath()
  ctx.moveTo(0, baseY + 120)

  const step = 4
  const points: Array<{ x: number; y: number }> = []

  for (let x = 0; x <= w + step; x += step) {
    const n = Math.sin(x * freq + s) * 0.55 +
              Math.sin(x * freq * 2.2 + s * 1.5) * 0.3 +
              Math.sin(x * freq * 4.8 + s * 3.1) * 0.15
    const y = baseY - n * amplitude
    points.push({ x, y })
    ctx.lineTo(x, y)
  }

  ctx.lineTo(w, baseY + 300)
  ctx.lineTo(0, baseY + 300)
  ctx.closePath()
  ctx.fill()

  // 皴法纹理（斧劈/披麻/雨点点苔）
  if (hasTexture) {
    ctx.strokeStyle = 'rgba(20, 18, 15, 0.22)'
    ctx.lineWidth = 1.2
    for (let i = 0; i < points.length - 3; i += 3) {
      const pt = points[i]!
      // 向山谷倾斜的皴笔
      ctx.beginPath()
      ctx.moveTo(pt.x, pt.y)
      const len = 15 + Math.abs(Math.sin(pt.x * 0.02 + s)) * 25
      ctx.lineTo(pt.x - 8, pt.y + len)
      ctx.stroke()

      // 点苔
      if ((i + Math.floor(s)) % 5 === 0) {
        ctx.fillStyle = 'rgba(20, 18, 15, 0.4)'
        ctx.beginPath()
        ctx.ellipse(pt.x, pt.y - 2, 2.5, 1.4, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  ctx.restore()
}

/** 绘制横向平远烟岚 */
function drawHorizontalMist(w: number, y: number, height: number, mistColor: string): void {
  if (!ctx) return
  ctx.save()
  const g = ctx.createLinearGradient(0, y - height / 2, 0, y + height / 2)
  g.addColorStop(0, 'rgba(244, 239, 226, 0)')
  g.addColorStop(0.5, mistColor)
  g.addColorStop(1, 'rgba(244, 239, 226, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, y - height / 2, w, height)
  ctx.restore()
}

/** 递归分形苍松 */
function drawPineTree(x: number, y: number, scale: number, trunkColor: string, foliageColor: string): void {
  if (!ctx) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // 树干（虬枝蜿蜒）
  ctx.strokeStyle = trunkColor
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(-4, -20, -2, -42)
  ctx.quadraticCurveTo(2, -60, 0, -75)
  ctx.stroke()

  // 侧主枝
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-2, -42)
  ctx.quadraticCurveTo(-18, -48, -26, -44)
  ctx.moveTo(0, -55)
  ctx.quadraticCurveTo(16, -62, 24, -58)
  ctx.stroke()

  // 松针团簇（扇形团簇）
  ctx.fillStyle = foliageColor
  const clusters = [
    { cx: 0, cy: -78, r: 16 },
    { cx: -26, cy: -46, r: 14 },
    { cx: 24, cy: -60, r: 15 },
    { cx: -10, cy: -65, r: 13 },
  ]

  clusters.forEach((c) => {
    ctx!.beginPath()
    ctx!.arc(c.cx, c.cy, c.r, Math.PI, Math.PI * 2)
    ctx!.fill()
    // 松针针芒微笔
    ctx!.strokeStyle = trunkColor
    ctx!.lineWidth = 0.8
    for (let ang = Math.PI; ang <= Math.PI * 2; ang += 0.25) {
      ctx!.beginPath()
      ctx!.moveTo(c.cx, c.cy)
      ctx!.lineTo(c.cx + Math.cos(ang) * (c.r + 3), c.cy + Math.sin(ang) * (c.r + 3))
      ctx!.stroke()
    }
  })

  ctx.restore()
}

/** 绘制扁舟与蓑笠翁 */
function drawBoat(x: number, y: number, scale: number, inkColor: string): void {
  if (!ctx) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)

  // 舟身
  ctx.strokeStyle = inkColor
  ctx.lineWidth = 1.6
  ctx.fillStyle = inkColor
  ctx.beginPath()
  ctx.moveTo(-18, 0)
  ctx.quadraticCurveTo(0, 6, 18, 0)
  ctx.quadraticCurveTo(0, 2, -18, 0)
  ctx.fill()
  ctx.stroke()

  // 船篷与钓翁
  ctx.beginPath()
  ctx.arc(-2, -3, 5, Math.PI, Math.PI * 2)
  ctx.stroke()

  // 独钓竿
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(4, -4)
  ctx.lineTo(16, -14)
  ctx.lineTo(22, 6)
  ctx.stroke()

  // 水纹轻波
  ctx.strokeStyle = 'rgba(50, 50, 50, 0.2)'
  ctx.beginPath()
  ctx.moveTo(-24, 5); ctx.lineTo(-12, 5)
  ctx.moveTo(8, 5); ctx.lineTo(26, 5)
  ctx.stroke()

  ctx.restore()
}

/** 绘制题跋墨迹与朱砂钤印 */
function drawInscription(w: number, inkColor: string): void {
  if (!ctx) return
  const p = POEMS[poemIdx.value]!
  ctx.save()

  // 竖排书法题字（右上方留白处）
  const inscribeX = w - 90
  const inscribeY = 48

  ctx.font = '700 16px "Noto Serif SC", serif'
  ctx.fillStyle = inkColor
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'

  // 第一行诗句
  const chars1 = p.line1.split('')
  chars1.forEach((ch, i) => {
    ctx!.fillText(ch, inscribeX, inscribeY + i * 24)
  })

  // 第二行诗句
  const chars2 = p.line2.split('')
  chars2.forEach((ch, i) => {
    ctx!.fillText(ch, inscribeX - 26, inscribeY + 12 + i * 24)
  })

  // 诗家落款
  ctx.font = '12px "Noto Serif SC", serif'
  ctx.fillStyle = 'rgba(60, 55, 50, 0.7)'
  const authorChars = `${p.author} 句`.split('')
  authorChars.forEach((ch, i) => {
    ctx!.fillText(ch, inscribeX - 52, inscribeY + 40 + i * 18)
  })

  // 朱砂印鉴（压角引首章）
  if (stamped.value) {
    const sealX = inscribeX - 52
    const sealY = inscribeY + 40 + authorChars.length * 18 + 14
    ctx.fillStyle = '#b83125'
    ctx.strokeStyle = '#b83125'
    ctx.lineWidth = 1.8
    ctx.strokeRect(sealX - 11, sealY, 22, 22)
    ctx.fillRect(sealX - 11, sealY, 22, 22)

    // 白文印字
    ctx.fillStyle = '#f7f4ed'
    ctx.font = '700 9px "Noto Serif SC", serif'
    ctx.textBaseline = 'middle'
    ctx.fillText(customSeal.value.slice(0, 2), sealX, sealY + 6)
    ctx.fillText(customSeal.value.slice(2, 4) || '印', sealX, sealY + 16)
  }

  ctx.restore()
}

/** 交互式笔刷绘制触发 */
function onCanvasDown(e: MouseEvent): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const scaleX = canvas.width / rect.width
  const scaleY = canvas.height / rect.height
  const x = (e.clientX - rect.left) * scaleX
  const y = (e.clientY - rect.top) * scaleY

  isDrawing = true
  lastDrawX = x
  lastDrawY = y

  if (currentTool.value === 'pine') {
    pines.value.push({ x, y, scale: 0.8 + Math.random() * 0.4 })
    sfx.woodClack(0.08)
    toast('已植一株古松')
    renderAll()
  } else if (currentTool.value === 'boat') {
    boats.value.push({ x, y, scale: 0.85 + Math.random() * 0.3 })
    sfx.pop()
    toast('江心泊得一叶舟')
    renderAll()
  } else if (currentTool.value === 'mountain') {
    // 点击或起笔改变地貌种子
    seed += 0.25
    sfx.brush(0.08)
    renderAll()
  } else if (currentTool.value === 'mist') {
    mists.value.push({ x, y, radius: 36 + Math.random() * 20, alpha: 0.6 })
    sfx.brush(0.05)
    renderAll()
  }
}

function onCanvasMove(e: MouseEvent): void {
  if (!isDrawing || !canvasRef.value) return
  const rect = canvasRef.value.getBoundingClientRect()
  const scaleX = canvasRef.value.width / rect.width
  const scaleY = canvasRef.value.height / rect.height
  const x = (e.clientX - rect.left) * scaleX
  const y = (e.clientY - rect.top) * scaleY

  const dx = x - lastDrawX
  const dy = y - lastDrawY
  const dist = Math.sqrt(dx * dx + dy * dy)

  if (currentTool.value === 'mountain' && dist > 18) {
    seed += (dx + dy) * 0.002
    lastDrawX = x
    lastDrawY = y
    renderAll()
  } else if (currentTool.value === 'mist' && dist > 24) {
    mists.value.push({ x, y, radius: 32 + Math.random() * 18, alpha: 0.6 })
    lastDrawX = x
    lastDrawY = y
    renderAll()
  }
}

function onCanvasUp(): void {
  isDrawing = false
}

function setStyle(st: PaletteStyle): void {
  currentStyle.value = st
  sfx.blip()
  renderAll()
  toast(`已置换山水设色：【${st === 'qinglv' ? '大宋青绿' : st === 'mishi' ? '米氏云山' : '水墨松烟'}】`)
}

function reseedAll(): void {
  seed = Math.random() * 1000
  pines.value = [
    { x: 220, y: 460, scale: 1.1 },
    { x: 310, y: 490, scale: 0.9 },
    { x: 780, y: 440, scale: 1.0 },
    { x: 860, y: 470, scale: 0.8 },
  ]
  boats.value = [
    { x: 520, y: 480, scale: 1.0 },
  ]
  mists.value = []
  sfx.flip()
  renderAll()
  toast('已重新摹写天地远岫')
}

function nextPoem(): void {
  poemIdx.value = (poemIdx.value + 1) % POEMS.length
  sfx.tick()
  renderAll()
}

function toggleStamp(): void {
  stamped.value = !stamped.value
  if (stamped.value) {
    sfx.sealStamp(0.12)
    sfx.haptic(14)
    toast('已加盖文心钤印')
  } else {
    sfx.blip()
  }
  renderAll()
}

function exportScroll(): void {
  if (!canvasRef.value) return
  sfx.sealStamp(0.1)
  const link = document.createElement('a')
  link.download = `千里江山图·${POEMS[poemIdx.value]!.line1}.png`
  link.href = canvasRef.value.toDataURL('image/png')
  link.click()
  toast('画卷已高清装裱珍藏导出')
}

function resizeCanvas(): void {
  if (!canvasRef.value) return
  const w = canvasRef.value.parentElement?.clientWidth || 1000
  canvasRef.value.width = Math.min(1280, Math.max(760, w))
  canvasRef.value.height = 560
  renderAll()
}

onMounted(() => {
  if (canvasRef.value) {
    ctx = canvasRef.value.getContext('2d')
    reseedAll()
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeCanvas)
})
</script>

<template>
  <main class="page shanshui-page">
    <!-- 顶栏引语 -->
    <div class="card header-card" v-reveal>
      <div class="header-inner">
        <div>
          <h2>千里江山 · 算法生水墨山水画卷工坊</h2>
          <p class="sub">
            郭熙《林泉高致》云：「山水有可行者，有可望者，有可游者，有可居者。」
            拖曳起峦、点石植松、挥洒烟岚、泛舟空江，手摹万里江山图卷。
          </p>
        </div>

        <!-- 调色派系与导出 -->
        <div class="top-controls">
          <div class="style-selector">
            <button
              class="style-btn" :class="{ on: currentStyle === 'qinglv' }"
              @click="setStyle('qinglv')"
            >
              大宋青绿
            </button>
            <button
              class="style-btn" :class="{ on: currentStyle === 'songyan' }"
              @click="setStyle('songyan')"
            >
              水墨松烟
            </button>
            <button
              class="style-btn" :class="{ on: currentStyle === 'mishi' }"
              @click="setStyle('mishi')"
            >
              米氏云山
            </button>
          </div>

          <button class="export-btn" @click="exportScroll">
            装裱珍藏 ↓
          </button>
        </div>
      </div>
    </div>

    <!-- 山水工坊主画布案几 -->
    <div class="card canvas-card" v-reveal="60">
      <!-- 案头造境工具条 -->
      <div class="tool-deck">
        <div class="deck-left">
          <span class="deck-seal">画</span>
          <div class="tools-group">
            <button
              class="tool-btn" :class="{ on: currentTool === 'mountain' }"
              title="在宣纸上拖拽连绵起伏山脉"
              @click="currentTool = 'mountain'; sfx.tick()"
            >
              ⛰️ 运笔起峦
            </button>
            <button
              class="tool-btn" :class="{ on: currentTool === 'pine' }"
              title="点击山石长出虬枝苍松"
              @click="currentTool = 'pine'; sfx.tick()"
            >
              🌲 点石植松
            </button>
            <button
              class="tool-btn" :class="{ on: currentTool === 'mist' }"
              title="拖拽涂抹弥漫水汽山岚"
              @click="currentTool = 'mist'; sfx.tick()"
            >
              ☁️ 挥毫生岚
            </button>
            <button
              class="tool-btn" :class="{ on: currentTool === 'boat' }"
              title="在江心点下一叶渔舟"
              @click="currentTool = 'boat'; sfx.tick()"
            >
              🛶 江畔泊舟
            </button>
          </div>
        </div>

        <div class="deck-right">
          <button class="ghost action-btn" title="更换题跋古诗" @click="nextPoem">
            📜 题跋：{{ POEMS[poemIdx]!.author }}
          </button>
          <button class="ghost action-btn" :class="{ on: stamped }" title="加盖朱砂印信" @click="toggleStamp">
            🔴 钤印：{{ customSeal }}
          </button>
          <button class="ghost action-btn" title="重开天地造化" @click="reseedAll">
            🔄 摹古重绘
          </button>
        </div>
      </div>

      <!-- 宣纸水墨画卷视口 -->
      <div class="scroll-frame">
        <canvas
          ref="canvasRef"
          class="shanshui-canvas"
          @mousedown="onCanvasDown"
          @mousemove="onCanvasMove"
          @mouseup="onCanvasUp"
          @mouseleave="onCanvasUp"
        />

        <div class="canvas-hint">
          <span>当前画具：<b>{{ currentTool === 'mountain' ? '按住拖曳起峦造谷' : currentTool === 'pine' ? '点击山脊随处植松' : currentTool === 'mist' ? '涂抹弥漫山岚烟雨' : '点击空江点泊渔舟' }}</b></span>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.shanshui-page {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.header-card {
  padding: var(--sp-4) var(--sp-5);
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--sp-4);
}

.top-controls {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  flex-wrap: wrap;
}

.style-selector {
  display: flex;
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  padding: 3px;
  border-radius: var(--r-sm);
  gap: 4px;
}

.style-btn {
  padding: 4px 12px;
  background: none;
  border: none;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
  border-radius: 2px;
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}

.style-btn.on {
  background: var(--panel);
  color: var(--gold);
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
}

.export-btn {
  padding: 6px 18px;
  background: var(--gold);
  color: var(--on-accent);
  border: none;
  border-radius: 2px;
  font-family: var(--display);
  font-size: var(--fs-sub);
  font-weight: 700;
  cursor: pointer;
  transition: opacity var(--dur-fast) var(--ease-out);
}

.export-btn:hover {
  opacity: 0.9;
}

/* 画布工坊主卡片 */
.canvas-card {
  padding: 0;
  overflow: hidden;
  border: var(--rule-mid) solid var(--fg);
  border-bottom: var(--rule-hair) solid var(--gold);
}

.tool-deck {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-2) var(--sp-4);
  background: var(--panel);
  border-bottom: var(--rule-hair) solid var(--line);
  flex-wrap: wrap;
  gap: var(--sp-3);
}

.deck-left {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.deck-seal {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 0.9rem;
  font-weight: 700;
  border-radius: 2px;
}

.tools-group {
  display: flex;
  gap: 6px;
}

.tool-btn {
  padding: 4px 10px;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
  border-radius: 2px;
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}

.tool-btn.on {
  background: var(--gold);
  color: var(--on-accent);
  border-color: var(--gold);
  font-weight: 700;
}

.deck-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.action-btn {
  font-family: var(--display);
  font-size: 11.5px;
  padding: 3px 8px;
}

.action-btn.on {
  color: var(--gold);
  border-color: var(--gold);
}

/* 画卷视口 */
.scroll-frame {
  position: relative;
  width: 100%;
  background: #eee8da;
  overflow: hidden;
  display: flex;
  justify-content: center;
}

.shanshui-canvas {
  display: block;
  width: 100%;
  height: auto;
  max-width: 1280px;
  cursor: crosshair;
}

.canvas-hint {
  position: absolute;
  bottom: 12px;
  left: 16px;
  padding: 4px 10px;
  background: rgba(247, 244, 237, 0.88);
  backdrop-filter: blur(4px);
  border: var(--rule-hair) solid var(--line);
  border-radius: 2px;
  font-family: var(--display);
  font-size: 11px;
  color: var(--dim);
  pointer-events: none;
}
.canvas-hint b {
  color: var(--gold);
}
</style>
