<template>
  <div class="min-h-screen bg-[#f7f4eb] text-[#2b261f] p-4 md:p-8 select-none transition-colors duration-300">
    <!-- 顶栏标题与历史背景 -->
    <header class="max-w-6xl mx-auto mb-6 flex flex-col md:flex-row items-center justify-between border-b-2 border-[#2b261f]/20 pb-4">
      <div>
        <div class="flex items-center gap-3">
          <span class="text-xs px-2 py-0.5 border border-[#8c2d19] text-[#8c2d19] rounded font-serif">天工数理 · 几何微积先声</span>
          <span class="text-xs text-[#6e6557]">魏晋刘徽《九章算术注》· 祖冲之大明历密率</span>
        </div>
        <h1 class="text-2xl md:text-3xl font-serif font-bold text-[#1f1a14] mt-1 flex items-center gap-3">
          <span>刘徽割圆术与祖冲之密率工坊</span>
          <span class="text-sm font-normal text-[#8c2d19] border-l-2 border-[#8c2d19]/40 pl-3">割之弥细 · 所失弥少</span>
        </h1>
      </div>

      <div class="mt-4 md:mt-0 flex items-center gap-3">
        <div class="flex items-center gap-2 bg-[#ebe5d3] px-3 py-1.5 rounded border border-[#2b261f]/15 font-serif text-xs">
          <span class="text-[#6e6557]">当前逼近:</span>
          <span class="font-bold text-sm text-[#8c2d19] font-mono">正 {{ sides }} 边形</span>
        </div>

        <router-link
          to="/duobaoge"
          class="px-3 py-1.5 border border-[#2b261f]/30 hover:border-[#8c2d19] text-xs font-serif rounded transition-all hover:bg-[#8c2d19]/10"
        >
          返回多宝阁
        </router-link>
      </div>
    </header>

    <main class="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <!-- 左侧：割圆罗盘与几何推演核心 -->
      <section class="lg:col-span-7 flex flex-col items-center">
        <!-- 标签页模式切换 -->
        <div class="w-full flex items-center justify-between border-b border-[#2b261f]/15 pb-2 mb-4 font-serif text-sm">
          <div class="flex items-center gap-2">
            <button
              @click="activeTab = 'compass'"
              class="px-3 py-1 rounded transition-colors"
              :class="activeTab === 'compass' ? 'bg-[#8c2d19] text-[#f7f4eb] font-bold' : 'hover:bg-[#ebe5d3] text-[#6e6557]'"
            >
              ① 正多边形割圆倍增
            </button>
            <button
              @click="activeTab = 'unfold'"
              class="px-3 py-1 rounded transition-colors"
              :class="activeTab === 'unfold' ? 'bg-[#8c2d19] text-[#f7f4eb] font-bold' : 'hover:bg-[#ebe5d3] text-[#6e6557]'"
            >
              ② 割圆化方展开
            </button>
            <button
              @click="activeTab = 'balance'"
              class="px-3 py-1 rounded transition-colors"
              :class="activeTab === 'balance' ? 'bg-[#8c2d19] text-[#f7f4eb] font-bold' : 'hover:bg-[#ebe5d3] text-[#6e6557]'"
            >
              ③ 祖冲之密率天平
            </button>
          </div>
        </div>

        <!-- 模式 1: 正多边形逐次割圆倍增画布 -->
        <div v-show="activeTab === 'compass'" class="w-full flex flex-col items-center">
          <div class="relative bg-[#fcfaf4] p-4 rounded-xl border-2 border-[#2b261f]/20 shadow-xl w-full max-w-lg flex flex-col items-center">
            <!-- 割圆几何 Canvas -->
            <canvas
              ref="compassCanvasRef"
              width="460"
              height="460"
              class="rounded-lg w-full max-w-[420px] aspect-square bg-[#fcfaf4] cursor-crosshair shadow-inner"
              @pointermove="onCompassPointerMove"
            ></canvas>

            <!-- 底部交互控制 -->
            <div class="w-full mt-4 flex flex-col gap-3 font-serif">
              <div class="flex items-center justify-between">
                <span class="text-xs text-[#6e6557]">割圆阶数:</span>
                <div class="flex items-center gap-1.5">
                  <button
                    v-for="s in [6, 12, 24, 48, 96, 192, 384, 768, 1536, 3072]"
                    :key="s"
                    @click="setSides(s)"
                    class="px-1.5 py-0.5 text-[11px] rounded border transition-all font-mono"
                    :class="sides === s ? 'bg-[#8c2d19] text-[#f7f4eb] border-[#8c2d19] font-bold' : 'border-[#2b261f]/20 hover:border-[#8c2d19] text-[#4a4237]'"
                  >
                    {{ s }}
                  </button>
                </div>
              </div>

              <div class="flex items-center justify-between pt-2 border-t border-[#2b261f]/10">
                <button
                  @click="stepSubdivide"
                  :disabled="sides >= 3072"
                  class="px-4 py-1.5 bg-[#8c2d19] text-[#f7f4eb] rounded text-xs font-bold hover:bg-[#722312] disabled:opacity-40 transition-all flex items-center gap-1.5 shadow"
                >
                  <span>🗡️ 割圆倍分</span>
                  <span class="font-mono">({{ sides }} → {{ Math.min(3072, sides * 2) }})</span>
                </button>
                <button
                  @click="resetSubdivide"
                  class="px-3 py-1.5 border border-[#2b261f]/30 rounded text-xs hover:border-[#8c2d19] transition-all"
                >
                  重回正六边形
                </button>
              </div>
            </div>
          </div>

          <!-- 勾股弦长实时几何数据卡片 -->
          <div class="w-full max-w-lg mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
            <div class="bg-[#ebe5d3] p-2 rounded border border-[#2b261f]/15">
              <div class="text-[10px] text-[#6e6557] font-serif">边数 (N)</div>
              <div class="font-bold text-sm text-[#1f1a14]">{{ sides }}</div>
            </div>
            <div class="bg-[#ebe5d3] p-2 rounded border border-[#2b261f]/15">
              <div class="text-[10px] text-[#6e6557] font-serif">弦长 (L)</div>
              <div class="font-bold text-sm text-[#1f1a14]">{{ chordLength.toFixed(6) }}</div>
            </div>
            <div class="bg-[#ebe5d3] p-2 rounded border border-[#2b261f]/15">
              <div class="text-[10px] text-[#6e6557] font-serif">矢高 (h)</div>
              <div class="font-bold text-sm text-[#1f1a14]">{{ sagitta.toFixed(6) }}</div>
            </div>
            <div class="bg-[#ebe5d3] p-2 rounded border border-[#2b261f]/15">
              <div class="text-[10px] text-[#6e6557] font-serif">算得圆周率 (π)</div>
              <div class="font-bold text-sm text-[#8c2d19]">{{ calculatedPi.toFixed(7) }}</div>
            </div>
          </div>
        </div>

        <!-- 模式 2: 割圆化方展开动画画布 -->
        <div v-show="activeTab === 'unfold'" class="w-full flex flex-col items-center">
          <div class="relative bg-[#fcfaf4] p-4 rounded-xl border-2 border-[#2b261f]/20 shadow-xl w-full max-w-lg flex flex-col items-center">
            <canvas
              ref="unfoldCanvasRef"
              width="460"
              height="360"
              class="rounded-lg w-full max-w-[420px] aspect-[460/360] bg-[#fcfaf4] shadow-inner"
            ></canvas>

            <div class="w-full mt-4 space-y-3 font-serif">
              <div class="flex items-center justify-between text-xs">
                <span class="text-[#6e6557]">展开进度 (化圆为方):</span>
                <span class="font-mono font-bold text-[#8c2d19]">{{ Math.round(unfoldProgress * 100) }}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                v-model.number="unfoldProgress"
                class="w-full accent-[#8c2d19] cursor-pointer"
              />
              <div class="flex items-center justify-between text-xs text-[#6e6557]">
                <span>完整圆盘 (周长 2πr)</span>
                <span>交错矩形 (底边 πr，高 r)</span>
              </div>
            </div>
          </div>
          <p class="mt-3 text-xs text-[#6e6557] text-center font-serif max-w-lg">
            刘徽注：“半周半径相乘得积步”。将圆切分为微细扇形，互相咬合即成矩形，直观印证圆面积 \(S = \pi r^2\)。
          </p>
        </div>

        <!-- 模式 3: 祖冲之密率精密天平模拟 -->
        <div v-show="activeTab === 'balance'" class="w-full flex flex-col items-center">
          <div class="relative bg-[#fcfaf4] p-4 rounded-xl border-2 border-[#2b261f]/20 shadow-xl w-full max-w-lg flex flex-col items-center">
            <canvas
              ref="balanceCanvasRef"
              width="460"
              height="360"
              class="rounded-lg w-full max-w-[420px] aspect-[460/360] bg-[#fcfaf4] shadow-inner"
            ></canvas>

            <!-- 砝码选择工具栏 -->
            <div class="w-full mt-4 flex flex-col gap-2.5 font-serif">
              <div class="text-xs text-[#6e6557]">选择右盘配重砝码:</div>
              <div class="grid grid-cols-3 gap-2 text-xs">
                <button
                  @click="setWeight('milyu')"
                  class="p-2 rounded border flex flex-col items-center transition-all"
                  :class="selectedWeight === 'milyu' ? 'bg-[#8c2d19] text-[#f7f4eb] border-[#8c2d19] font-bold shadow' : 'bg-[#ebe5d3] border-[#2b261f]/20 hover:border-[#8c2d19]'"
                >
                  <span>祖冲之密率</span>
                  <span class="font-mono text-[11px] mt-0.5">355 / 113</span>
                  <span class="text-[9px] opacity-75">差 0.00000027</span>
                </button>

                <button
                  @click="setWeight('yuelv')"
                  class="p-2 rounded border flex flex-col items-center transition-all"
                  :class="selectedWeight === 'yuelv' ? 'bg-[#8c2d19] text-[#f7f4eb] border-[#8c2d19] font-bold shadow' : 'bg-[#ebe5d3] border-[#2b261f]/20 hover:border-[#8c2d19]'"
                >
                  <span>阿基米德约率</span>
                  <span class="font-mono text-[11px] mt-0.5">22 / 7</span>
                  <span class="text-[9px] opacity-75">差 0.00126</span>
                </button>

                <button
                  @click="setWeight('gulyu')"
                  class="p-2 rounded border flex flex-col items-center transition-all"
                  :class="selectedWeight === 'gulyu' ? 'bg-[#8c2d19] text-[#f7f4eb] border-[#8c2d19] font-bold shadow' : 'bg-[#ebe5d3] border-[#2b261f]/20 hover:border-[#8c2d19]'"
                >
                  <span>周三径一古率</span>
                  <span class="font-mono text-[11px] mt-0.5">3.0000</span>
                  <span class="text-[9px] opacity-75">差 0.14159</span>
                </button>
              </div>
            </div>
          </div>
          <p class="mt-3 text-xs text-[#6e6557] text-center font-serif max-w-lg">
            大宋官定历法天平：左盘为理论真圆 \(\pi\)。祖冲之「密率 355/113」几近完全水平，误差仅八亿分之一！
          </p>
        </div>
      </section>

      <!-- 右侧：古算学史、刘徽名言与数理推导板 -->
      <section class="lg:col-span-5 space-y-4 font-serif">
        <!-- 刘徽名言金句 -->
        <div class="bg-[#ebe5d3] p-4 rounded-lg border border-[#2b261f]/15 shadow-sm">
          <h3 class="text-sm font-bold text-[#1f1a14] border-b border-[#2b261f]/15 pb-2 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-[#8c2d19]"></span>
            《九章算术注·方田章》
          </h3>
          <blockquote class="mt-3 text-xs text-[#8c2d19] font-bold leading-relaxed border-l-2 border-[#8c2d19] pl-3 py-1 bg-[#f7f4eb]/60 rounded-r">
            “割之弥细，所失弥少，割之又割，以至于不可割，则与圆周合体而无所失矣。”
          </blockquote>
          <p class="mt-2 text-xs text-[#4a4237] leading-relaxed">
            刘徽以极限思想创立割圆术，开创了世界数学史上最早的微积分思想萌芽。从正六边形起算，每割一次边数加倍，内接正多边形面积便进一步紧逼圆面积。
          </p>
        </div>

        <!-- 勾股割圆推导公式板 -->
        <div class="bg-[#ebe5d3] p-4 rounded-lg border border-[#2b261f]/15 shadow-sm">
          <h3 class="text-sm font-bold text-[#1f1a14] border-b border-[#2b261f]/15 pb-2 flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-[#3c2a1a]"></span>
            割圆勾股倍分法则
          </h3>
          <div class="mt-3 text-xs text-[#4a4237] leading-relaxed space-y-2 font-mono">
            <div class="p-2 bg-[#f7f4eb] rounded border border-[#2b261f]/10 space-y-1">
              <div class="text-[#8c2d19] font-bold font-serif text-[11px]">1. 弦心距（自心向弦作垂线）:</div>
              <div>x = √(R² - (L/2)²)</div>
              <div class="text-[#8c2d19] font-bold font-serif text-[11px] pt-1">2. 矢高（圆弧顶至弦距）:</div>
              <div>h = R - x</div>
              <div class="text-[#8c2d19] font-bold font-serif text-[11px] pt-1">3. 倍割新弦长（勾股定理）:</div>
              <div>L₂ₙ = √((L/2)² + h²) = √(2R² - 2R√(R² - (L/2)²))</div>
            </div>
            <p class="font-serif text-[11px] text-[#6e6557]">
              刘徽更以差幂不等式 \(S_{2N} < S_{	ext{圆}} < S_{2N} + (S_{2N} - S_N)\) 设立上下夹逼区间，仅割至 192 边形即得出徽率 3.1416。
            </p>
          </div>
        </div>

        <!-- 祖冲之圆周率传奇 -->
        <div class="bg-[#ebe5d3] p-4 rounded-lg border border-[#2b261f]/15 shadow-sm">
          <h3 class="text-sm font-bold text-[#1f1a14] border-b border-[#2b261f]/15 pb-2 flex items-center justify-between">
            <span>祖冲之大明历密率</span>
            <span class="text-xs text-[#8c2d19] font-mono font-bold">355 / 113</span>
          </h3>
          <div class="mt-3 text-xs text-[#4a4237] leading-relaxed space-y-2">
            <p>
              南朝数学家祖冲之与其子祖暅在刘徽割圆术基础上，推算至正 12,288 边形乃至 24,576 边形，得出：
            </p>
            <div class="p-2 bg-[#f7f4eb] rounded border border-[#2b261f]/10 font-mono text-[11px]">
              <div>盈数: 3.1415927</div>
              <div>朒数: 3.1415926</div>
              <div class="text-[#8c2d19] font-bold mt-1">3.1415926 &lt; π &lt; 3.1415927</div>
            </div>
            <p class="text-[11px] text-[#6e6557]">
              祖冲之提出的「密率 355/113」，领先欧洲近千年，直到 16 世纪荷兰数学家奥托才重新求得。
            </p>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

const activeTab = ref<'compass' | 'unfold' | 'balance'>('compass')
const sides = ref(6)

// Canvas 引用
const compassCanvasRef = ref<HTMLCanvasElement | null>(null)
const unfoldCanvasRef = ref<HTMLCanvasElement | null>(null)
const balanceCanvasRef = ref<HTMLCanvasElement | null>(null)

// 模式 2 展开进度 (0~1)
const unfoldProgress = ref(0.0)

// 模式 3 天平状态
const selectedWeight = ref<'milyu' | 'yuelv' | 'gulyu'>('milyu')
let beamAngle = 0
let beamAngularVelocity = 0

// 勾股割圆弦长计算
const chordLength = computed(() => {
  // 正 N 边形在单位圆内之弦长: L = 2 * sin(π / N)
  return 2 * Math.sin(Math.PI / sides.value)
})

const sagitta = computed(() => {
  // 矢高: h = 1 - cos(π / N)
  return 1 - Math.cos(Math.PI / sides.value)
})

const calculatedPi = computed(() => {
  // 内接正 N 边形周长之半: N * L / 2
  return (sides.value * chordLength.value) / 2
})

function setSides(n: number): void {
  sides.value = n
  sfx.chordSliceSound(Math.log2(n / 3))
  drawCompass()
}

function stepSubdivide(): void {
  if (sides.value < 3072) {
    sides.value *= 2
    sfx.chordSliceSound(Math.log2(sides.value / 3))
    drawCompass()
  }
}

function resetSubdivide(): void {
  sides.value = 6
  sfx.woodClack()
  drawCompass()
}

function setWeight(w: 'milyu' | 'yuelv' | 'gulyu'): void {
  selectedWeight.value = w
  sfx.balanceBeamTilt()
}

function onCompassPointerMove(e: PointerEvent): void {
  // 微小高光随鼠标偏转
  drawCompass(e.offsetX, e.offsetY)
}

// 绘制割圆罗盘
function drawCompass(_hoverX?: number, _hoverY?: number): void {
  const canvas = compassCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  const cx = w / 2
  const cy = h / 2
  const radius = w * 0.4

  ctx.clearRect(0, 0, w, h)

  // 1. 绘制宣纸底色与圆盘边框
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fillStyle = '#f7f4eb'
  ctx.fill()
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#2b261f'
  ctx.stroke()

  // 辅助坐标轴
  ctx.beginPath()
  ctx.moveTo(cx - radius - 15, cy)
  ctx.lineTo(cx + radius + 15, cy)
  ctx.moveTo(cx, cy - radius - 15)
  ctx.lineTo(cx, cy + radius + 15)
  ctx.strokeStyle = 'rgba(43, 38, 31, 0.15)'
  ctx.lineWidth = 1
  ctx.stroke()

  // 2. 绘制内接正 N 边形
  const n = sides.value
  ctx.beginPath()
  for (let i = 0; i <= n; i++) {
    const angle = (i * 2 * Math.PI) / n - Math.PI / 2
    const px = cx + radius * Math.cos(angle)
    const py = cy + radius * Math.sin(angle)
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = 'rgba(140, 45, 25, 0.08)'
  ctx.fill()
  ctx.strokeStyle = '#8c2d19'
  ctx.lineWidth = n > 192 ? 1 : 1.5
  ctx.stroke()

  // 3. 高亮第一段弦与勾股弦心距、矢高 (几何解构)
  const a0 = -Math.PI / 2
  const a1 = a0 + (2 * Math.PI) / n
  const p0x = cx + radius * Math.cos(a0)
  const p0y = cy + radius * Math.sin(a0)
  const p1x = cx + radius * Math.cos(a1)
  const p1y = cy + radius * Math.sin(a1)

  // 弦中点 M
  const mx = (p0x + p1x) / 2
  const my = (p0y + p1y) / 2

  // 对应圆弧中点 T (割圆新顶点)
  const midAngle = (a0 + a1) / 2
  const tx = cx + radius * Math.cos(midAngle)
  const ty = cy + radius * Math.sin(midAngle)

  // 勾股：圆心到弦中点 (弦心距 x, 墨色)
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(mx, my)
  ctx.strokeStyle = '#2b261f'
  ctx.lineWidth = 2
  ctx.setLineDash([4, 3])
  ctx.stroke()
  ctx.setLineDash([])

  // 矢高 (M 到 T, 朱砂色)
  ctx.beginPath()
  ctx.moveTo(mx, my)
  ctx.lineTo(tx, ty)
  ctx.strokeStyle = '#c53d20'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // 半弦 (M 到 P0, 青墨色)
  ctx.beginPath()
  ctx.moveTo(mx, my)
  ctx.lineTo(p0x, p0y)
  ctx.strokeStyle = '#2d5a43'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // 倍割新弦 (P0 到 T, 金铜色)
  ctx.beginPath()
  ctx.moveTo(p0x, p0y)
  ctx.lineTo(tx, ty)
  ctx.strokeStyle = '#d48806'
  ctx.lineWidth = 2
  ctx.stroke()

  // 绘制顶点星辰
  for (let i = 0; i < Math.min(n, 96); i++) {
    const angle = (i * 2 * Math.PI) / n - Math.PI / 2
    const px = cx + radius * Math.cos(angle)
    const py = cy + radius * Math.sin(angle)
    ctx.beginPath()
    ctx.arc(px, py, n > 48 ? 2 : 3.5, 0, Math.PI * 2)
    ctx.fillStyle = '#8c2d19'
    ctx.fill()
  }

  // 标注文字
  ctx.font = '11px "Songti SC", "SimSun", serif'
  ctx.fillStyle = '#8c2d19'
  ctx.fillText('弦 (L)', (p0x + p1x) / 2 + 10, (p0y + p1y) / 2 - 4)
  ctx.fillStyle = '#c53d20'
  ctx.fillText('矢 (h)', (mx + tx) / 2 + 8, (my + ty) / 2)
  ctx.fillStyle = '#2b261f'
  ctx.fillText('心 (O)', cx - 18, cy + 14)

  ctx.restore()
}

// 绘制「割圆化方」展开动画
function drawUnfold(): void {
  const canvas = unfoldCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  const progress = unfoldProgress.value
  const numSectors = 24 // 扇形切分份数
  const radius = 90
  const sectorAngle = (2 * Math.PI) / numSectors

  ctx.save()
  ctx.translate(w / 2, h / 2)

  // 随着 progress 从 0 变到 1，每个扇形由圆形极坐标展开为水平交错矩形排布
  // 展开后矩形总宽 = π * r ≈ 282px, 高 = r = 90px
  const targetTotalWidth = Math.PI * radius
  const stepX = targetTotalWidth / numSectors

  for (let i = 0; i < numSectors; i++) {
    const isUpper = i % 2 === 0
    // 在圆形态下的基准角度
    const circleAngle = i * sectorAngle - Math.PI / 2

    // 圆形态下的中心偏移 (0,0)
    const circleX = 0
    const circleY = 0

    // 展开后的目标中心
    const targetX = -targetTotalWidth / 2 + (i + 0.5) * stepX
    const targetY = isUpper ? -radius / 4 : radius / 4

    // 线性插值位置
    const curX = circleX + (targetX - circleX) * progress
    const curY = circleY + (targetY - circleY) * progress

    // 旋转角插值：圆形态下朝向各异，展开后上下对顶垂直
    const targetRot = isUpper ? Math.PI : 0
    const curRot = circleAngle + (targetRot - circleAngle) * progress

    ctx.save()
    ctx.translate(curX, curY)
    ctx.rotate(curRot)

    // 绘制单个扇形牙齿
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, radius, -sectorAngle / 2, sectorAngle / 2)
    ctx.closePath()

    ctx.fillStyle = isUpper ? 'rgba(140, 45, 25, 0.75)' : 'rgba(43, 38, 31, 0.75)'
    ctx.fill()
    ctx.strokeStyle = '#f7f4eb'
    ctx.lineWidth = 1
    ctx.stroke()

    ctx.restore()
  }

  // 标尺与标注
  if (progress > 0.4) {
    ctx.font = '11px "Songti SC", "SimSun", serif'
    ctx.fillStyle = '#8c2d19'
    ctx.fillText(`矩形底边 ≈ 半周长 πr (${(Math.PI * radius).toFixed(1)}px)`, -targetTotalWidth / 2, radius / 2 + 35)
    ctx.fillText(`矩形高 ≈ 半径 r (${radius}px)`, targetTotalWidth / 2 + 10, 0)
  }

  ctx.restore()
}

// 绘制祖冲之天平
function drawBalance(): void {
  const canvas = balanceCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  const cx = w / 2
  const cy = h * 0.45
  const beamLength = 300

  // 物理微仿真：计算当前砝码产生的微小力矩
  // 左盘：理论 π (3.1415926535)
  const leftWeight = Math.PI
  // 右盘：所选砝码
  let rightWeight = 355 / 113 // milyu
  if (selectedWeight.value === 'yuelv') rightWeight = 22 / 7
  if (selectedWeight.value === 'gulyu') rightWeight = 3.0

  // 力矩与角加速度
  const delta = (rightWeight - leftWeight)
  // 放大视角以便肉眼观察微小偏转
  const targetAngle = Math.max(-0.25, Math.min(0.25, delta * 2.5))

  // 阻尼弹簧逼近
  const springK = 0.08
  const damping = 0.88
  const force = (targetAngle - beamAngle) * springK
  beamAngularVelocity += force
  beamAngularVelocity *= damping
  beamAngle += beamAngularVelocity

  ctx.clearRect(0, 0, w, h)
  ctx.save()

  // 1. 支座底座
  ctx.fillStyle = '#3c2a1a'
  ctx.beginPath()
  ctx.moveTo(cx - 40, h - 30)
  ctx.lineTo(cx + 40, h - 30)
  ctx.lineTo(cx + 20, cy + 20)
  ctx.lineTo(cx - 20, cy + 20)
  ctx.closePath()
  ctx.fill()

  // 支柱与玛瑙刀口
  ctx.strokeStyle = '#5a3d24'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(cx, h - 30)
  ctx.lineTo(cx, cy)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(cx, cy, 6, 0, Math.PI * 2)
  ctx.fillStyle = '#c5a059'
  ctx.fill()

  // 2. 天平横梁 (随 beamAngle 旋转)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(beamAngle)

  // 铜横梁
  ctx.strokeStyle = '#c5a059'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-beamLength / 2, 0)
  ctx.lineTo(beamLength / 2, 0)
  ctx.stroke()

  // 中心指针向上
  ctx.strokeStyle = '#8c2d19'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, -60)
  ctx.stroke()

  ctx.restore()

  // 计算世界坐标下的左盘与右盘悬挂点
  const worldLx = cx - (beamLength / 2) * Math.cos(beamAngle)
  const worldLy = cy - (beamLength / 2) * Math.sin(beamAngle)
  const worldRx = cx + (beamLength / 2) * Math.cos(beamAngle)
  const worldRy = cy + (beamLength / 2) * Math.sin(beamAngle)

  // 绘制左盘吊索与盘子 (理论圆 π)
  const cordLen = 70
  ctx.strokeStyle = '#8c7d6b'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(worldLx, worldLy)
  ctx.lineTo(worldLx - 25, worldLy + cordLen)
  ctx.moveTo(worldLx, worldLy)
  ctx.lineTo(worldLx + 25, worldLy + cordLen)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(worldLx, worldLy + cordLen, 35, 8, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#d4b068'
  ctx.fill()
  ctx.strokeStyle = '#7d6026'
  ctx.stroke()

  // 左盘物体：天道真圆
  ctx.beginPath()
  ctx.arc(worldLx, worldLy + cordLen - 16, 16, 0, Math.PI * 2)
  ctx.fillStyle = '#8c2d19'
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = '10px font-serif'
  ctx.textAlign = 'center'
  ctx.fillText('真圆 π', worldLx, worldLy + cordLen - 12)

  // 绘制右盘吊索与盘子 (所选砝码)
  ctx.strokeStyle = '#8c7d6b'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(worldRx, worldRy)
  ctx.lineTo(worldRx - 25, worldRy + cordLen)
  ctx.moveTo(worldRx, worldRy)
  ctx.lineTo(worldRx + 25, worldRy + cordLen)
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(worldRx, worldRy + cordLen, 35, 8, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#d4b068'
  ctx.fill()
  ctx.strokeStyle = '#7d6026'
  ctx.stroke()

  // 右盘物体：铜印砝码
  ctx.fillStyle = '#3c2a1a'
  ctx.fillRect(worldRx - 16, worldRy + cordLen - 28, 32, 28)
  ctx.fillStyle = '#ffd700'
  ctx.font = '9px font-mono'
  ctx.fillText(
    selectedWeight.value === 'milyu' ? '355/113' : (selectedWeight.value === 'yuelv' ? '22/7' : '3.0'),
    worldRx,
    worldRy + cordLen - 12
  )

  // 顶端微度分表盘
  ctx.beginPath()
  ctx.arc(cx, cy - 60, 25, Math.PI, 0)
  ctx.strokeStyle = '#2b261f'
  ctx.lineWidth = 1
  ctx.stroke()

  ctx.restore()
}

let animFrameId: number | null = null

function loop(): void {
  if (activeTab.value === 'unfold') {
    drawUnfold()
  } else if (activeTab.value === 'balance') {
    drawBalance()
  }
  animFrameId = requestAnimationFrame(loop)
}

watch(activeTab, (tab) => {
  if (tab === 'compass') {
    setTimeout(() => drawCompass(), 20)
  } else if (tab === 'unfold') {
    setTimeout(() => drawUnfold(), 20)
  } else if (tab === 'balance') {
    setTimeout(() => drawBalance(), 20)
  }
})

watch(unfoldProgress, () => {
  if (activeTab.value === 'unfold') drawUnfold()
})

onMounted(() => {
  drawCompass()
  animFrameId = requestAnimationFrame(loop)
})

onUnmounted(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId)
})
</script>

<style scoped>
</style>
