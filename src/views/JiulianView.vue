<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// ==============================
// 1. 环数配置与状态
// ==============================
type RingCount = 3 | 5 | 7 | 9
const ringCount = ref<RingCount>(5) // 默认5环(21步，适合直观把玩)，可切换至9环(341步)

// 环状态数组：true = 在钗上 (套入状态), false = 在钗下 (解落状态)
const ringStates = ref<boolean[]>([])

// 历史操作记录与最优解
const moveHistory = ref<number[]>([]) // 记录每次操作的环索引 (0-indexed)
const invalidShakeIndex = ref<number | null>(null) // 非法操作震颤动画索引

// 自动解环 / 组装播放器
const isAutoPlaying = ref<boolean>(false)
const autoPlaySpeed = ref<number>(600) // 步进间隔 (ms)
let autoPlayTimer: number | null = null
const autoTargetAction = ref<'off' | 'on'>('off')

// 最优总步数理论值：(2^(n+1) - 2) / 3 当 n 为偶数，(2^(n+1) - 1) / 3 当 n 为奇数
const optimalSteps = computed(() => {
  const n = ringCount.value
  return n % 2 === 0
    ? Math.floor((Math.pow(2, n + 1) - 2) / 3)
    : Math.floor((Math.pow(2, n + 1) - 1) / 3)
})

// 当前格雷码表示
const currentBinaryCode = computed(() => {
  return ringStates.value.map(s => (s ? '1' : '0')).join('')
})

// 是否全解开 (胜利通关)
const isSolvedAllOff = computed(() => {
  return ringStates.value.length > 0 && ringStates.value.every(s => !s)
})
// 是否全套上
const isAllOn = computed(() => {
  return ringStates.value.length > 0 && ringStates.value.every(s => s)
})

// ==============================
// 2. 拓扑合法性检验算法
// ==============================
/**
 * 检验第 index 个环（0-indexed）当前是否合法可翻转：
 * 规则 1: 第 0 环 (第1环) 随时自由翻转
 * 规则 2: 第 k 环 (k >= 1) 能够翻转的唯一充要条件是：
 *   - 第 k-1 环必须在钗上 (ringStates[k-1] === true)
 *   - 前面 0 到 k-2 环必须全部在钗下 (ringStates[0..k-2] === false)
 */
function isMoveValid(index: number): boolean {
  if (index === 0) return true
  // 必须满足前一个环在钗上
  if (!ringStates.value[index - 1]) return false
  // 必须满足前一个环之前的所有环全部在钗下
  for (let j = 0; j < index - 1; j++) {
    if (ringStates.value[j]) return false
  }
  return true
}

// 用户手动点击环
function tryToggleRing(index: number): boolean {
  if (isMoveValid(index)) {
    // 合法动作
    ringStates.value[index] = !ringStates.value[index]
    moveHistory.value.push(index)

    // 音效
    sfx.ringSlide(0.04)
    setTimeout(() => {
      const baseFreq = 800 + index * 120
      sfx.ringChime(baseFreq, 0.055)
      if (!ringStates.value[index]) {
        sfx.ringDropThud(0.04)
      }
    }, 60)

    // 通关判定
    if (isSolvedAllOff.value) {
      setTimeout(() => {
        sfx.puzzleSolveChime(0.09)
      }, 200)
    }
    return true
  } else {
    // 拓扑约束阻滞：震颤提示
    invalidShakeIndex.value = index
    sfx.woodClack(0.05)
    sfx.haptic(18)
    setTimeout(() => {
      if (invalidShakeIndex.value === index) {
        invalidShakeIndex.value = null
      }
    }, 450)
    return false
  }
}

// ==============================
// 3. 递归自动解环与装环算法
// ==============================
function generateSolutionSequence(n: number, target: 'off' | 'on'): number[] {
  // 生成解下前 k 环或套上前 k 环的步序列表
  const steps: number[] = []

  function off(k: number): void {
    if (k === 1) {
      steps.push(0)
      return
    }
    if (k === 2) {
      steps.push(1)
      steps.push(0)
      return
    }
    off(k - 2)
    steps.push(k - 1)
    on(k - 2)
    off(k - 1)
  }

  function on(k: number): void {
    if (k === 1) {
      steps.push(0)
      return
    }
    if (k === 2) {
      steps.push(0)
      steps.push(1)
      return
    }
    on(k - 1)
    off(k - 2)
    steps.push(k - 1)
    on(k - 2)
  }

  if (target === 'off') {
    off(n)
  } else {
    on(n)
  }
  return steps
}

// 自动推演控制器
let remainingPlan: number[] = []

function startAutoSolve(target: 'off' | 'on'): void {
  stopAutoPlay()
  autoTargetAction.value = target
  remainingPlan = generateSolutionSequence(ringCount.value, target)
  isAutoPlaying.value = true
  runNextAutoStep()
}

function runNextAutoStep(): void {
  if (!isAutoPlaying.value) return
  if (remainingPlan.length === 0) {
    stopAutoPlay()
    return
  }

  const nextRing = remainingPlan.shift()!
  tryToggleRing(nextRing)

  if (remainingPlan.length > 0) {
    autoPlayTimer = window.setTimeout(runNextAutoStep, autoPlaySpeed.value)
  } else {
    stopAutoPlay()
  }
}

function stopAutoPlay(): void {
  isAutoPlaying.value = false
  if (autoPlayTimer !== null) {
    clearTimeout(autoPlayTimer)
    autoPlayTimer = null
  }
  remainingPlan = []
}

// 重置棋盘
function resetToAllOn(): void {
  stopAutoPlay()
  ringStates.value = Array(ringCount.value).fill(true)
  moveHistory.value = []
  sfx.potBottomThud(0.7, 0.06)
}

function resetToAllOff(): void {
  stopAutoPlay()
  ringStates.value = Array(ringCount.value).fill(false)
  moveHistory.value = []
  sfx.potBottomThud(0.7, 0.06)
}

watch(ringCount, (newVal) => {
  stopAutoPlay()
  ringStates.value = Array(newVal).fill(true)
  moveHistory.value = []
}, { immediate: true })

// ==============================
// 4. 案头 60fps Canvas 仿真渲染
// ==============================
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null

// 物理平滑动画插值参数 (0 = 解下下垂, 1 = 套在钗上)
const ringPositions = ref<number[]>([])

function initPositions(): void {
  ringPositions.value = ringStates.value.map(s => (s ? 1 : 0))
}
watch(ringStates, () => {
  if (ringPositions.value.length !== ringStates.value.length) {
    initPositions()
  }
}, { immediate: true })

function renderLoop(): void {
  // 插值逼近目标位置
  for (let i = 0; i < ringStates.value.length; i++) {
    const target = ringStates.value[i] ? 1 : 0
    const current = ringPositions.value[i] ?? target
    ringPositions.value[i] = current + (target - current) * 0.18
  }

  drawJiulianCanvas()
  animId = requestAnimationFrame(renderLoop)
}

function drawJiulianCanvas(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  // 1. 文人宣纸背景与案台木纹光晕
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h)
  bgGrad.addColorStop(0, '#fbf8f2')
  bgGrad.addColorStop(0.7, '#f4eee1')
  bgGrad.addColorStop(1, '#e8decd')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  // 案台边界墨线
  ctx.strokeStyle = 'rgba(160, 140, 115, 0.3)'
  ctx.lineWidth = 1
  ctx.strokeRect(12, 12, w - 24, h - 24)

  // 2. 底板基座 (紫檀木横梁，刻有九孔)
  const baseY = h * 0.72
  const baseMargin = 60
  const baseWidth = w - baseMargin * 2
  const baseHeight = 28

  // 木梁主体
  ctx.fillStyle = '#382518'
  ctx.fillRect(baseMargin, baseY, baseWidth, baseHeight)
  ctx.strokeStyle = '#22150d'
  ctx.lineWidth = 2
  ctx.strokeRect(baseMargin, baseY, baseWidth, baseHeight)

  // 木梁高光与榫槽
  ctx.fillStyle = 'rgba(255, 230, 190, 0.08)'
  ctx.fillRect(baseMargin, baseY, baseWidth, 4)

  // 3. 黄铜长钗 (长剑形双股钗，横穿各环)
  const swordY = h * 0.42
  const swordLeft = baseMargin - 20
  const swordRight = baseMargin + baseWidth + 15
  const swordThickness = 7

  // 铜钗双股主身
  ctx.fillStyle = '#c59f42'
  ctx.fillRect(swordLeft, swordY - swordThickness / 2, swordRight - swordLeft, swordThickness)
  ctx.strokeStyle = '#826522'
  ctx.lineWidth = 1.5
  ctx.strokeRect(swordLeft, swordY - swordThickness / 2, swordRight - swordLeft, swordThickness)

  // 钗头把手 (如意云头或圆环扣)
  ctx.fillStyle = '#a6802e'
  ctx.beginPath()
  ctx.arc(swordLeft - 8, swordY, 14, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#f4eee1'
  ctx.beginPath()
  ctx.arc(swordLeft - 8, swordY, 5, 0, Math.PI * 2)
  ctx.fill()

  // 4. 绘制各铜环与其铜柄 (从左到右共 N 环)
  const n = ringCount.value
  const spacing = baseWidth / (n + 1)

  for (let i = 0; i < n; i++) {
    const rx = baseMargin + spacing * (i + 1)
    const pos = ringPositions.value[i] ?? (ringStates.value[i] ? 1 : 0)

    // 震颤偏移 (非法操作时震颤)
    let shakeOffset = 0
    if (invalidShakeIndex.value === i) {
      shakeOffset = Math.sin(Date.now() * 0.04) * 7
    }

    const currentX = rx + shakeOffset
    // 环心垂直坐标：pos = 1 (在钗上) 时靠近 swordY，pos = 0 (在钗下) 时靠近 baseY - 15
    const ringCenterY = swordY * pos + (baseY - 18) * (1 - pos)

    // 绘制铜柄 (从底板九孔向上插至铜环中心)
    ctx.strokeStyle = '#99762e'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(currentX, baseY + 6)
    ctx.lineTo(currentX, ringCenterY + 12)
    ctx.stroke()

    // 底板上的铜孔圆圈
    ctx.fillStyle = '#1c120a'
    ctx.beginPath()
    ctx.arc(currentX, baseY + 6, 4, 0, Math.PI * 2)
    ctx.fill()

    // 绘制倾斜黄铜圆环 (透视椭圆)
    ctx.save()
    ctx.translate(currentX, ringCenterY)

    // 是否合法可点提示高光
    const canMove = isMoveValid(i)
    if (canMove) {
      ctx.shadowColor = 'rgba(184, 59, 38, 0.4)'
      ctx.shadowBlur = 8
    }

    // 外铜环
    ctx.lineWidth = 5.5
    ctx.strokeStyle = ringStates.value[i] ? '#d4ad48' : '#7d6a45'
    ctx.beginPath()
    ctx.ellipse(0, 0, 16, 26, Math.PI / 14, 0, Math.PI * 2)
    ctx.stroke()

    // 环面反光
    ctx.lineWidth = 1.5
    ctx.strokeStyle = '#fff3c2'
    ctx.beginPath()
    ctx.ellipse(-3, -4, 13, 22, Math.PI / 14, -Math.PI * 0.4, Math.PI * 0.1)
    ctx.stroke()

    ctx.restore()

    // 标尺编号 (第几环)
    ctx.fillStyle = canMove ? '#b83b26' : '#8c7d6b'
    ctx.font = '11px STKaiti, serif'
    ctx.textAlign = 'center'
    ctx.fillText(`第${i + 1}环`, currentX, baseY + 46)

    // 状态标记
    ctx.font = '10px sans-serif'
    ctx.fillStyle = ringStates.value[i] ? '#2e6b3c' : '#a83220'
    ctx.fillText(ringStates.value[i] ? '入钗' : '脱解', currentX, baseY + 60)
  }

  // 5. 通关大印浮现
  if (isSolvedAllOff.value) {
    drawVictorySeal(ctx, w / 2, h * 0.28)
  }
}

// 胜利朱砂方印
function drawVictorySeal(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = '#b83b26'
  ctx.lineWidth = 3
  ctx.strokeRect(-60, -26, 120, 52)
  ctx.strokeRect(-56, -22, 112, 44)

  ctx.fillStyle = '#b83b26'
  ctx.font = '700 18px STKaiti, serif'
  ctx.textAlign = 'center'
  ctx.fillText('巧 夺 天 工', 0, 6)
  ctx.restore()
}

// 画布点击事件：通过坐标判断点击了第几环
function onCanvasClick(e: MouseEvent): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const rect = canvas.getBoundingClientRect()
  const mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width
  const mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height

  const n = ringCount.value
  const baseMargin = 60
  const baseWidth = canvas.width - baseMargin * 2
  const spacing = baseWidth / (n + 1)

  for (let i = 0; i < n; i++) {
    const rx = baseMargin + spacing * (i + 1)
    // 检查鼠标是否落在该环附近区域
    if (Math.abs(mouseX - rx) < spacing * 0.46 && mouseY > 80 && mouseY < canvas.height - 40) {
      tryToggleRing(i)
      break
    }
  }
}

onMounted(() => {
  sfx.ding()
  animId = requestAnimationFrame(renderLoop)
})

onBeforeUnmount(() => {
  stopAutoPlay()
  if (animId) cancelAnimationFrame(animId)
})
</script>

<template>
  <div class="jiulian-page">
    <!-- 顶栏标题与战国策/宋词典籍引言 -->
    <header class="jiulian-header">
      <div class="header-inner">
        <button class="back-btn" @click="router.push('/duobaoge')">
          ← 返回案头多宝阁
        </button>
        <div class="title-wrap">
          <span class="sub-badge">天工智巧 · 拓扑学与格雷码鼻祖</span>
          <h1 class="main-title">大宋案头九连环工坊</h1>
          <p class="cite-text">
            宋代杨万里《九连环序》：“横一钗，竖九环，环环相扣，贯以铜钗。解之一一，上之一一，巧者引机而落，拙者胶柱而难。”
          </p>
        </div>

        <!-- 难度难度环数切换 (3环至9环) -->
        <div class="ring-selector">
          <span class="sel-label">棋局规模：</span>
          <button
            v-for="c in ([3, 5, 7, 9] as RingCount[])"
            :key="c"
            class="ring-sel-btn"
            :class="{ active: ringCount === c }"
            @click="ringCount = c; sfx.toggle()"
          >
            {{ c }} 连环 ({{ c === 3 ? '5步' : c === 5 ? '21步' : c === 7 ? '85步' : '341步' }})
          </button>
        </div>
      </div>
    </header>

    <!-- 主工坊区域 -->
    <main class="jiulian-main">
      <div class="workbench-grid">
        <!-- 左侧：60fps 案头物理互动画布 -->
        <div class="canvas-card">
          <div class="card-bar">
            <span class="bar-title">案头铜钗连环实勘 (点击铜环试解 ｜ 遵循拓扑自锁法则)</span>
            <div class="status-tags">
              <span class="tag-badge" :class="{ highlight: isSolvedAllOff }">
                {{ isSolvedAllOff ? '✨ 九环尽解 · 巧夺天工' : `已走 ${moveHistory.length} 步` }}
              </span>
              <span class="tag-badge gold">
                理论最优：{{ optimalSteps }} 步
              </span>
            </div>
          </div>

          <canvas
            ref="canvasRef"
            width="680"
            height="340"
            class="jiulian-canvas"
            @click="onCanvasClick"
          ></canvas>
        </div>

        <!-- 右侧：拓扑规则、格雷码与自动解环推演面板 -->
        <div class="control-sidebar">
          <!-- 拓扑规则与当前步合法性视窗 -->
          <div class="card-section rule-box">
            <h3 class="sec-title">连环拓扑自锁律</h3>
            <div class="rule-items">
              <div class="rule-row">
                <span class="r-dot">壹</span>
                <p><strong>第一环 (首环)：</strong>随时可自由上下钗。</p>
              </div>
              <div class="rule-row">
                <span class="r-dot">贰</span>
                <p>
                  <strong>第 k 环 (k &gt; 1)：</strong>当且仅当<strong>第 k-1 环在钗上</strong>，且其前所有 <strong>1 ~ k-2 环皆在钗下</strong>时方可动。
                </p>
              </div>
            </div>
          </div>

          <!-- 实时状态与二进制格雷码对照 -->
          <div class="card-section gray-code-box">
            <h3 class="sec-title">二进制格雷码对应</h3>
            <div class="code-display">
              <div class="code-col">
                <span class="code-label">当前环入钗码：</span>
                <span class="code-val mono">{{ currentBinaryCode }}</span>
              </div>
              <div class="code-col">
                <span class="code-label">已执行步数：</span>
                <span class="code-val">{{ moveHistory.length }} / {{ optimalSteps }} 步</span>
              </div>
            </div>
          </div>

          <!-- 自动递归推演控制器 -->
          <div class="card-section solver-box">
            <h3 class="sec-title">递归推演与一键演练</h3>
            <div class="auto-actions">
              <button
                v-if="!isAutoPlaying"
                class="solver-btn primary"
                :disabled="isSolvedAllOff"
                @click="startAutoSolve('off')"
              >
                ▶ 自动递归解开 (全解下)
              </button>
              <button
                v-if="!isAutoPlaying"
                class="solver-btn"
                :disabled="isAllOn"
                @click="startAutoSolve('on')"
              >
                ↺ 自动逆向套上 (全套入)
              </button>
              <button
                v-if="isAutoPlaying"
                class="solver-btn stop"
                @click="stopAutoPlay"
              >
                ⏸ 暂停自动推演
              </button>
            </div>

            <!-- 速度调节滑块 -->
            <div class="speed-slider-wrap">
              <label class="slider-label">推演行进速率：</label>
              <input
                v-model.number="autoPlaySpeed"
                type="range"
                min="100"
                max="1000"
                step="50"
                class="speed-range"
              />
              <span class="speed-val">{{ (1000 / autoPlaySpeed).toFixed(1) }} 步/秒</span>
            </div>

            <!-- 快速重置按钮组 -->
            <div class="reset-group">
              <button class="small-btn" @click="resetToAllOn">
                重设全在钗上
              </button>
              <button class="small-btn" @click="resetToAllOff">
                重设全已解开
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部宋代名家考据卷轴 -->
      <footer class="history-scroll">
        <div class="scroll-inner">
          <div class="scroll-col">
            <h4>北宋周邦彦《解连环·怨怀无托》</h4>
            <p>
              “怨怀无托。嗟情人断绝，信音辽邈。纵妙手、能解连环，似风散雨收，雾轻云薄。”
              宋代理学家与文人以九连环喻机心机巧与天理自然之回环。
            </p>
          </div>
          <div class="scroll-col">
            <h4>现代拓扑与格雷码数论</h4>
            <p>
              九连环不仅是古典雅玩，更是计算机科学中“循环格雷码 (Reflected Binary Gray Code)”的世界最早机械实体。每两相邻状态间恰好仅有单一位发生改变，完全同构于高维超立方体哈密顿回路。
            </p>
          </div>
        </div>
      </footer>
    </main>
  </div>
</template>

<style scoped>
.jiulian-page {
  min-height: 100vh;
  background-color: var(--paper, #f7f3ec);
  color: var(--ink, #2a241e);
  font-family: var(--font-body, serif);
  display: flex;
  flex-direction: column;
}

/* 顶栏 */
.jiulian-header {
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
.ring-selector {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.sel-label {
  font-size: 0.88rem;
  color: var(--ink, #2a241e);
  font-family: var(--display, serif);
}
.ring-sel-btn {
  background: #ede6da;
  border: 1px solid #c8beaf;
  color: var(--ink, #2a241e);
  font-family: var(--display, serif);
  font-size: 0.88rem;
  padding: 6px 14px;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.2s;
}
.ring-sel-btn.active {
  background: var(--gold, #b83b26);
  color: #fff;
  border-color: #962817;
}

/* 主面板 */
.jiulian-main {
  max-width: 1200px;
  margin: 1.5rem auto;
  padding: 0 1.5rem;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
}
.workbench-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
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
.status-tags {
  display: flex;
  gap: 8px;
}
.tag-badge {
  padding: 2px 8px;
  border-radius: 2px;
  background: #ded7cb;
  color: #4a3e31;
  font-size: 0.75rem;
}
.tag-badge.highlight {
  background: #b83b26;
  color: #fff;
}
.tag-badge.gold {
  background: #c29b38;
  color: #fff;
}
.jiulian-canvas {
  width: 100%;
  height: auto;
  display: block;
  cursor: pointer;
}

/* 右侧控制器 */
.control-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.card-section {
  background: #fff;
  border: 1px solid var(--border-color, #ded7cb);
  padding: 14px 16px;
  border-radius: 3px;
}
.sec-title {
  font-size: 0.95rem;
  font-family: var(--display, serif);
  font-weight: 600;
  margin: 0 0 10px 0;
  color: var(--ink, #2a241e);
}
.rule-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rule-row {
  display: flex;
  gap: 8px;
  font-size: 0.85rem;
  line-height: 1.5;
}
.r-dot {
  color: #b83b26;
  font-family: var(--display, serif);
  font-weight: 700;
}
.rule-row p {
  margin: 0;
  color: #4a3e31;
}

.code-display {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  font-size: 0.85rem;
}
.code-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.code-label {
  font-size: 0.75rem;
  color: #7a6e5d;
}
.code-val {
  font-size: 1.1rem;
  font-weight: 600;
  color: #2a241e;
}
.code-val.mono {
  font-family: monospace;
  letter-spacing: 0.15em;
  color: #b83b26;
}

.auto-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.solver-btn {
  background: #ede6da;
  border: 1px solid #c8beaf;
  padding: 8px 12px;
  font-family: var(--display, serif);
  font-size: 0.88rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s;
}
.solver-btn.primary {
  background: #b83b26;
  color: #fff;
  border-color: #962817;
}
.solver-btn.stop {
  background: #3a271d;
  color: #fff;
}
.solver-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.speed-slider-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  font-size: 0.8rem;
}
.slider-label {
  color: #7a6e5d;
}
.speed-range {
  flex: 1;
  cursor: pointer;
}
.speed-val {
  min-width: 50px;
  text-align: right;
  font-weight: 600;
}

.reset-group {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  border-top: 1px dashed #ded7cb;
  padding-top: 10px;
}
.small-btn {
  flex: 1;
  background: none;
  border: 1px solid #c8beaf;
  padding: 5px;
  font-size: 0.78rem;
  font-family: var(--display, serif);
  cursor: pointer;
  border-radius: 2px;
}
.small-btn:hover {
  background: #ede6da;
}

/* 考据卷轴 */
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
  .workbench-grid, .scroll-inner {
    grid-template-columns: 1fr;
  }
}
</style>
