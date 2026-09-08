<script setup lang="ts">
/**
 * 案头端溪古砚 · 徽州松烟研墨与水滴调理台 (InkstoneGrinder.vue)
 * v3「朱墨刻本」高阶物性交互版
 *
 * 典故文化还原：
 * 中国文人案头四宝以砚为首，墨非磨不浓，砚非水不发。
 * 歙石端溪，研墨如油；轻磨慢捻，松烟腾雾。
 *
 * 物性交互机制：
 * 1. 端溪石雕古砚：SVG 砚池储水、砚堂研墨，石质沉穆厚重；
 * 2. 铜铸砚滴（水滴）：点击滴出水珠落入砚池，激起涟漪水光与清脆磬滴（sfx.pop / ding）；
 * 3. 松烟徽墨圆周研磨微物理：
 *    - 鼠标/指尖按住墨锭在砚堂做圆周推磨，实时极坐标积分旋转角位移与角速度；
 *    - 研磨速度激发生宣与硬石的沙沙摩擦物性声（sfx.brush / tick）；
 *    - 随研磨圈数，水质逐渐由「微澜澄澈」润开为「淡墨」→「浓墨」→「焦墨如漆」；
 * 4. 案头宣纸试笔与钤印：
 *    - 在试纸上饱墨试划，呈现生宣吸水晕染的饱满飞白与湿边效果；
 *    - 一键加盖朱砂私印，感受文房案头的静谧与雅趣。
 */
import { computed, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

// 砚台水分与墨汁浓度 (0..100)
const waterDrops = ref(2)
const grindRevs = ref(0)
const maxRevs = 36 // 36圈达到至浓焦墨

const inkDensity = computed(() => {
  if (waterDrops.value === 0) return 0
  const raw = (grindRevs.value / maxRevs) * (4 / Math.max(1, waterDrops.value))
  return Math.min(100, Math.round(raw * 100))
})

const densityLabel = computed(() => {
  const d = inkDensity.value
  if (d < 5) return '澄澈清水'
  if (d < 30) return '清润淡墨 · 宜山水渲染'
  if (d < 65) return '纯正浓墨 · 宜正楷朱墨'
  if (d < 95) return '深醇焦墨 · 宜碑帖擘窠'
  return '宿墨如漆 · 金石古意'
})

// 研磨极坐标物理
const isGrinding = ref(false)
const stickAngle = ref(0)
const stickX = ref(150)
const stickY = ref(150)
let lastAngle = 0
let totalRad = 0

// 水滴涟漪动效
const ripples = ref<Array<{ id: number; cx: number; cy: number; r: number }>>([])
let rippleId = 0

// 宣纸试墨划痕
interface TestStroke {
  id: number
  d: string
  opacity: number
  width: number
}
const strokes = ref<TestStroke[]>([])
const hasSeal = ref(false)

// 砚台中心坐标
const CX = 150
const CY = 150

function addWaterDrop(): void {
  waterDrops.value = Math.min(8, waterDrops.value + 1)
  sfx.pop()

  const id = ++rippleId
  ripples.value.push({ id, cx: 150, cy: 90, r: 4 })
  setTimeout(() => {
    ripples.value = ripples.value.filter((r) => r.id !== id)
  }, 800)
}

function onPointerDown(e: PointerEvent): void {
  isGrinding.value = true
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  lastAngle = Math.atan2(y - CY, x - CX)
  stickX.value = x
  stickY.value = y
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!isGrinding.value) return
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top

  // 限制在砚堂范围内 (半径 65px 内)
  const dx = x - CX
  const dy = y - CY
  const dist = Math.hypot(dx, dy)
  const maxR = 60
  const clampedX = dist > maxR ? CX + (dx / dist) * maxR : x
  const clampedY = dist > maxR ? CY + (dy / dist) * maxR : y

  stickX.value = clampedX
  stickY.value = clampedY

  // 极坐标积分
  const currentAngle = Math.atan2(clampedY - CY, clampedX - CX)
  let diff = currentAngle - lastAngle
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2

  totalRad += Math.abs(diff)
  lastAngle = currentAngle
  stickAngle.value = (currentAngle * 180) / Math.PI

  // 每一整圈研磨
  const newRevs = Math.floor(totalRad / (Math.PI * 2))
  if (newRevs > grindRevs.value) {
    grindRevs.value = newRevs
    sfx.brush(0.045)
    // 墨香持久化
    try {
      localStorage.setItem('bs-ink-density', String(inkDensity.value))
    } catch {}
  }
}

function onPointerUp(e: PointerEvent): void {
  if (!isGrinding.value) return
  isGrinding.value = false
  try {
    ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
  } catch {}
  sfx.tick()
}

// 宣纸试笔划道
function testBrush(): void {
  if (inkDensity.value === 0) {
    sfx.brush(0.02)
    return
  }
  sfx.brush(0.06)
  const strokeY = 40 + (strokes.value.length % 5) * 45
  const d = `M 30 ${strokeY} Q 110 ${strokeY - 12}, 180 ${strokeY + 6} T 280 ${strokeY - 2}`

  const op = 0.2 + (inkDensity.value / 100) * 0.78
  const w = 4 + (inkDensity.value / 100) * 8

  strokes.value.push({
    id: Date.now(),
    d,
    opacity: op,
    width: w,
  })

  if (strokes.value.length > 5) {
    strokes.value.shift()
  }
}

// 试纸钤印
function stampSeal(): void {
  hasSeal.value = true
  sfx.sealStamp(0.08)
}

// 清洗水墨与纸面
function clearDesk(): void {
  waterDrops.value = 1
  grindRevs.value = 0
  totalRad = 0
  strokes.value = []
  hasSeal.value = false
  sfx.brush(0.05)
}

onMounted(() => {
  try {
    const saved = localStorage.getItem('bs-ink-density')
    if (saved) {
      const d = Number(saved)
      if (Number.isFinite(d)) {
        grindRevs.value = Math.min(maxRevs, Math.round((d / 100) * maxRevs))
      }
    }
  } catch {}
})
</script>

<template>
  <div class="inkstone-grinder">
    <!-- 案头文房引言 -->
    <div class="grinder-header">
      <div class="header-left">
        <span class="classic-seal">文房</span>
        <div>
          <h3 class="grinder-title">案头端溪古砚 · 徽州松烟研墨推演台</h3>
          <p class="grinder-sub">
            砚者研也，墨者磨也。注以山泉，循周转磨，墨香自发，落纸如漆。
          </p>
        </div>
      </div>

      <div class="density-badge">
        <span class="badge-lbl">当前墨色品第</span>
        <b class="badge-val">{{ densityLabel }}（{{ inkDensity }}%）</b>
      </div>
    </div>

    <!-- 案头文房陈设格局 (左右分置砚台与试墨宣纸) -->
    <div class="desk-surface">
      <!-- 左：端溪古砚与铜砚滴 -->
      <div class="inkstone-container">
        <div class="apparatus-label">
          <span>端溪云龙古砚</span>
          <button class="dropper-btn" @click="addWaterDrop" title="按此注水入砚">
            <span class="btn-icon">🫖</span> 铜水滴注泉（当前 {{ waterDrops }} 滴）
          </button>
        </div>

        <div
          class="inkstone-stage"
          role="region"
          aria-label="端溪砚台研墨区，按住墨锭旋转研墨"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
        >
          <svg viewBox="0 0 300 300" class="inkstone-svg">
            <defs>
              <!-- 古砚青灰石质滤镜 -->
              <radialGradient id="stone-grad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#2a2e33" />
                <stop offset="85%" stop-color="#1c1f24" />
                <stop offset="100%" stop-color="#14171a" />
              </radialGradient>

              <!-- 砚堂墨水浓度色阶 -->
              <radialGradient id="ink-pool" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  :stop-color="
                    inkDensity > 0
                      ? `rgba(18, 16, 14, ${0.15 + (inkDensity / 100) * 0.85})`
                      : 'rgba(100, 140, 160, 0.2)'
                  "
                />
                <stop
                  offset="100%"
                  :stop-color="
                    inkDensity > 0
                      ? `rgba(10, 8, 7, ${0.3 + (inkDensity / 100) * 0.7})`
                      : 'rgba(50, 70, 80, 0.3)'
                  "
                />
              </radialGradient>
            </defs>

            <!-- 砚台实木底托 -->
            <rect x="15" y="15" width="270" height="270" rx="14" fill="#382516" stroke="#25170d" stroke-width="3" />
            <!-- 金边包角 -->
            <path d="M 15 35 L 35 15 M 285 35 L 265 15 M 15 265 L 35 285 M 285 265 L 265 285" stroke="var(--gold)" stroke-width="2" />

            <!-- 端石砚身 -->
            <rect x="25" y="25" width="250" height="250" rx="10" fill="url(#stone-grad)" stroke="#111417" stroke-width="2" />

            <!-- 砚池 (储水凹池) -->
            <ellipse cx="150" cy="70" rx="80" ry="25" fill="#121518" stroke="#0a0c0e" stroke-width="2" />
            <ellipse cx="150" cy="70" rx="76" ry="21" fill="rgba(80, 110, 130, 0.25)" />

            <!-- 水珠涟漪 -->
            <circle
              v-for="rip in ripples"
              :key="rip.id"
              :cx="rip.cx"
              :cy="rip.cy"
              :r="rip.r"
              fill="none"
              stroke="rgba(200, 230, 255, 0.6)"
              stroke-width="1.5"
            >
              <animate attributeName="r" from="4" to="48" dur="0.8s" fill="freeze" />
              <animate attributeName="opacity" from="0.9" to="0" dur="0.8s" fill="freeze" />
            </circle>

            <!-- 砚堂 (磨墨平滑主区) -->
            <circle cx="150" cy="170" r="70" fill="#1e2227" stroke="#121518" stroke-width="2" />
            <!-- 墨汁润开层 -->
            <circle cx="150" cy="170" r="66" fill="url(#ink-pool)" />

            <!-- 砚堂回纹暗饰 -->
            <circle cx="150" cy="170" r="60" fill="none" stroke="rgba(255, 255, 255, 0.04)" stroke-dasharray="3 3" />

            <!-- 松烟墨锭 (受鼠标拖拽圆周旋转) -->
            <g :transform="`translate(${stickX}, ${stickY}) rotate(${stickAngle})`" class="ink-stick">
              <!-- 墨锭阴影 -->
              <rect x="-14" y="-38" width="28" height="76" rx="4" fill="rgba(0, 0, 0, 0.4)" filter="blur(3px)" />
              <!-- 墨锭长条主体 -->
              <rect x="-12" y="-40" width="24" height="80" rx="3" fill="#18181a" stroke="#2c2d30" stroke-width="1.2" />
              <!-- 描金篆字铭文 -->
              <text x="0" y="-12" fill="var(--gold)" font-size="7" font-family="var(--display)" text-anchor="middle" letter-spacing="1">徽州</text>
              <text x="0" y="0" fill="var(--gold)" font-size="7" font-family="var(--display)" text-anchor="middle" letter-spacing="1">特级</text>
              <text x="0" y="12" fill="var(--gold)" font-size="7" font-family="var(--display)" text-anchor="middle" letter-spacing="1">松烟</text>
              <!-- 墨锭顶端云头 -->
              <path d="M -10 -35 Q 0 -42, 10 -35" stroke="var(--gold)" stroke-width="1" fill="none" />
            </g>
          </svg>

          <div class="grind-hint" :class="{ hide: isGrinding || grindRevs > 0 }">
            <span>↺ 拖住墨锭沿圈推磨</span>
          </div>
        </div>
      </div>

      <!-- 右：试墨生宣与红木镇纸 -->
      <div class="paper-container">
        <div class="apparatus-label">
          <span>澄心堂宣纸试墨条</span>
          <div class="paper-actions">
            <button class="wood-tool-btn" :disabled="inkDensity === 0" @click="testBrush">
              ✍ 饱墨试笔
            </button>
            <button class="wood-tool-btn" @click="stampSeal">
              印 试铃朱记
            </button>
            <button class="wood-tool-btn outline" @click="clearDesk">
              洗 清水拭案
            </button>
          </div>
        </div>

        <div class="xuan-paper-card">
          <!-- 红木螭龙镇纸 -->
          <div class="rosewood-weight" title="红木镇纸">
            <span class="weight-grain"></span>
            <span class="weight-mark">天机阁制 · 慎独存诚</span>
          </div>

          <!-- 宣纸试划画布 -->
          <svg viewBox="0 0 320 230" class="paper-svg">
            <defs>
              <filter id="bleed-filter">
                <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" result="noise" />
                <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5" />
              </filter>
            </defs>

            <!-- 水印笺线 -->
            <line x1="20" y1="40" x2="300" y2="40" stroke="var(--line)" stroke-width="0.5" stroke-dasharray="4 4" opacity="0.5" />
            <line x1="20" y1="85" x2="300" y2="85" stroke="var(--line)" stroke-width="0.5" stroke-dasharray="4 4" opacity="0.5" />
            <line x1="20" y1="130" x2="300" y2="130" stroke="var(--line)" stroke-width="0.5" stroke-dasharray="4 4" opacity="0.5" />
            <line x1="20" y1="175" x2="300" y2="175" stroke="var(--line)" stroke-width="0.5" stroke-dasharray="4 4" opacity="0.5" />

            <!-- 试划墨痕 -->
            <path
              v-for="st in strokes"
              :key="st.id"
              :d="st.d"
              fill="none"
              stroke="var(--fg)"
              :stroke-width="st.width"
              :stroke-opacity="st.opacity"
              stroke-linecap="round"
              filter="url(#bleed-filter)"
            />

            <!-- 朱砂试钤印记 -->
            <g v-if="hasSeal" transform="translate(255, 155)">
              <rect x="0" y="0" width="45" height="45" fill="none" stroke="var(--vermilion, #a63428)" stroke-width="1.5" />
              <rect x="2" y="2" width="41" height="41" fill="none" stroke="var(--vermilion, #a63428)" stroke-width="0.6" />
              <text x="22" y="20" fill="var(--vermilion, #a63428)" font-size="11" font-family="var(--display)" text-anchor="middle" font-weight="700">文心</text>
              <text x="22" y="36" fill="var(--vermilion, #a63428)" font-size="11" font-family="var(--display)" text-anchor="middle" font-weight="700">墨妙</text>
            </g>

            <text v-if="strokes.length === 0 && !hasSeal" x="160" y="120" text-anchor="middle" fill="var(--dim)" font-size="11" font-family="var(--display)" opacity="0.5">
              墨砚已备 · 随喜试笔
            </text>
          </svg>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.inkstone-grinder {
  margin-top: var(--sp-4);
  margin-bottom: var(--sp-4);
  border: var(--rule-mid) solid var(--line);
  background: var(--panel);
  border-radius: var(--r-sm);
  padding: var(--sp-4);
}

.grinder-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: var(--rule-hair) dashed var(--line);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.classic-seal {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  background: var(--vermilion, #a63428);
  color: var(--on-accent, #fff);
  font-family: var(--display);
  font-size: 1rem;
  font-weight: 700;
  border-radius: 2px;
}

.grinder-title {
  margin: 0;
  font-family: var(--display);
  font-size: 1.05rem;
  color: var(--fg);
}

.grinder-sub {
  margin: 2px 0 0;
  font-size: 0.78rem;
  color: var(--dim);
}

.density-badge {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: 4px var(--sp-3);
  border-radius: var(--r-sm);
}
.badge-lbl {
  font-size: 0.7rem;
  color: var(--dim);
}
.badge-val {
  font-family: var(--display);
  font-size: 0.88rem;
  color: var(--gold);
}

/* 案台陈设 */
.desk-surface {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-4);
  margin-top: var(--sp-3);
}

@media (max-width: 768px) {
  .desk-surface {
    grid-template-columns: 1fr;
  }
}

.apparatus-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--sp-2);
  font-family: var(--display);
  font-size: 0.85rem;
  color: var(--dim);
}

.dropper-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px var(--sp-2);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  font-size: 0.75rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) ease;
}
.dropper-btn:hover {
  border-color: var(--gold);
  color: var(--gold);
}

/* 砚台舞台 */
.inkstone-stage {
  position: relative;
  background: color-mix(in srgb, var(--panel-2) 80%, var(--inset));
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-2);
  display: flex;
  justify-content: center;
  align-items: center;
  user-select: none;
  touch-action: none;
  cursor: grab;
}
.inkstone-stage:active {
  cursor: grabbing;
}

.inkstone-svg {
  width: 100%;
  max-width: 260px;
  height: auto;
  display: block;
}

.grind-hint {
  position: absolute;
  bottom: 12px;
  background: color-mix(in srgb, var(--panel) 85%, transparent);
  border: var(--rule-hair) solid var(--line);
  padding: 3px var(--sp-2);
  border-radius: 999px;
  font-size: 0.72rem;
  color: var(--dim);
  pointer-events: none;
  transition: opacity var(--dur-med) ease;
}
.grind-hint.hide {
  opacity: 0;
}

/* 宣纸试墨区 */
.paper-actions {
  display: flex;
  gap: 6px;
}

.wood-tool-btn {
  padding: 3px var(--sp-2);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  font-size: 0.75rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) ease;
}
.wood-tool-btn:hover:not(:disabled) {
  border-color: var(--gold);
  color: var(--gold);
}
.wood-tool-btn.outline {
  color: var(--dim);
}

.xuan-paper-card {
  position: relative;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  overflow: hidden;
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--line) 30%, transparent);
}

.rosewood-weight {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  background: #3e2417;
  border-bottom: 2px solid #23120b;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25);
  cursor: default;
}
.weight-mark {
  color: var(--gold);
  font-size: 0.68rem;
  font-family: var(--display);
  letter-spacing: 2px;
  opacity: 0.85;
}

.paper-svg {
  width: 100%;
  height: 220px;
  display: block;
}
</style>