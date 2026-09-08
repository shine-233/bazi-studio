<script setup lang="ts">
/**
 * 奇门同心旋转飞盘 · 四盘璇玑 (Interactive Concentric Qimen Dial)
 * ==============================================================
 * 还原奇门遁甲历史上最权威的实战法器——多层同心旋转青铜飞转罗盘：
 * - 地盘（内环）：八卦九宫（坎一至离九）与地盘三奇六仪
 * - 人盘（门盘）：休、生、伤、杜、景、死、惊、开八门
 * - 天盘（星盘）：天蓬、天任、天冲、天辅、天禽/天芮、天心、天柱、天英九星
 * - 神盘（外环）：值符、螣蛇、太阴、六合、白虎、玄武、九地、九天八神
 *
 * 物理交互：
 * - 支持直接在圆盘上拖拽旋转（atan2 极坐标物理跟手），带角动量滑行与阻尼减速
 * - 滑过 45° 宫位刻度触发清脆铜齿微响（sfx.tick）
 * - 一键「璇玑归位」：四盘伴随阻尼弹簧动画自动旋转对齐当令奇门局，大磬定盘（sfx.gong）
 * - 点击任意方位扇区选中宫位，联动用神与克应细解
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { sfx } from '../lib/sfx'

interface PanProp {
  yangDun: boolean
  ju: number
  yuan: string
  jieqi: string
  fuTou: string
  diPan: string[]
  kong: string
  ma: string
  timeGZ: string
  dayGZ: string
  zhiFuXing: string
  zhiShiMen: string
  tian: Record<number, { xing: string; men: string; shen: string; gan?: string; qinGan?: string }>
  geju: string[]
}

const props = withDefaults(
  defineProps<{
    pan: PanProp
    selectedPalace?: number | null
  }>(),
  {
    selectedPalace: null,
  },
)

const emit = defineEmits<{
  select: [palace: number]
}>()

// 洛书八方环序：坎1(正北), 艮8(东北), 震3(正东), 巽4(东南), 离9(正南), 坤2(西南), 兑7(正西), 乾6(西北)
// 极坐标角度（以正北坎一为 90度/上，顺时针方向：坎1 -> 艮8 -> 震3 -> 巽4 -> 离9 -> 坤2 -> 兑7 -> 乾6）
const RING_PALACES = [1, 8, 3, 4, 9, 2, 7, 6]
const PALACE_GUAS: Record<number, { name: string; sym: string; zhi: string }> = {
  1: { name: '坎', sym: '☵', zhi: '子' },
  8: { name: '艮', sym: '☶', zhi: '丑寅' },
  3: { name: '震', sym: '☳', zhi: '卯' },
  4: { name: '巽', sym: '☴', zhi: '辰巳' },
  9: { name: '离', sym: '☲', zhi: '午' },
  2: { name: '坤', sym: '☷', zhi: '未申' },
  7: { name: '兑', sym: '☱', zhi: '酉' },
  6: { name: '乾', sym: '☰', zhi: '戌亥' },
}

// 旋转角度 (度)
const dialAngle = ref(0)
const isDragging = ref(false)
let lastPointerAngle = 0
let angularVelocity = 0
let lastTickSector = -1
let raf = 0

// 扇形几何参数
const CX = 260
const CY = 260

function polarToCartesian(r: number, angleDeg: number): [number, number] {
  // 90度为正北(上)，顺时针递增
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)]
}

function describeArcSector(rIn: number, rOut: number, startDeg: number, endDeg: number): string {
  const [x1, y1] = polarToCartesian(rIn, startDeg)
  const [x2, y2] = polarToCartesian(rOut, startDeg)
  const [x3, y3] = polarToCartesian(rOut, endDeg)
  const [x4, y4] = polarToCartesian(rIn, endDeg)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} A ${rOut} ${rOut} 0 ${largeArc} 1 ${x3.toFixed(1)} ${y3.toFixed(1)} L ${x4.toFixed(1)} ${y4.toFixed(1)} A ${rIn} ${rIn} 0 ${largeArc} 0 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`
}

function getPointerAngle(e: PointerEvent, target: HTMLElement): number {
  const rect = target.getBoundingClientRect()
  const px = e.clientX - (rect.left + rect.width / 2)
  const py = e.clientY - (rect.top + rect.height / 2)
  // atan2 返回 -PI ~ PI，以 X 轴正向为 0，顺时针为正
  let deg = (Math.atan2(py, px) * 180) / Math.PI + 90
  if (deg < 0) deg += 360
  return deg
}

function onPointerDown(e: PointerEvent): void {
  isDragging.value = true
  angularVelocity = 0
  cancelAnimationFrame(raf)
  const target = (e.currentTarget as HTMLElement)
  lastPointerAngle = getPointerAngle(e, target)
  target.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!isDragging.value) return
  const target = (e.currentTarget as HTMLElement)
  const curAngle = getPointerAngle(e, target)
  let delta = curAngle - lastPointerAngle
  if (delta > 180) delta -= 360
  if (delta < -180) delta += 360

  dialAngle.value = (dialAngle.value + delta) % 360
  angularVelocity = delta * 0.45
  lastPointerAngle = curAngle

  // 滑过 45 度刻度时微齿轮声
  const curSector = Math.floor((((dialAngle.value % 360) + 360) % 360) / 45)
  if (curSector !== lastTickSector) {
    lastTickSector = curSector
    sfx.tick()
  }
}

function onPointerUp(): void {
  if (!isDragging.value) return
  isDragging.value = false

  // 惯性滑行衰减
  function glide(): void {
    if (Math.abs(angularVelocity) > 0.08) {
      dialAngle.value = (dialAngle.value + angularVelocity) % 360
      angularVelocity *= 0.94
      raf = requestAnimationFrame(glide)
    }
  }
  glide()
}

/** 一键璇玑归位：自动旋转至正北对齐当前局数 */
function alignDefault(): void {
  sfx.gong()
  cancelAnimationFrame(raf)
  const start = dialAngle.value
  const target = 0 // 归正
  const diff = ((target - (start % 360) + 540) % 360) - 180
  const t0 = performance.now()

  function step(t: number): void {
    const k = Math.min(1, (t - t0) / 750)
    const e = 1 - Math.pow(1 - k, 3)
    dialAngle.value = start + diff * e
    if (k < 1) {
      raf = requestAnimationFrame(step)
    } else {
      dialAngle.value = target
      sfx.sealStamp(0.08)
    }
  }
  raf = requestAnimationFrame(step)
}

function selectPalace(pal: number): void {
  sfx.blip()
  emit('select', pal)
}

const activeInfo = computed(() => {
  const pal = props.selectedPalace ?? 1
  return {
    pal,
    gua: PALACE_GUAS[pal]?.name ?? '',
    sym: PALACE_GUAS[pal]?.sym ?? '',
    diStem: props.pan.diPan[pal] || '戊',
    tianInfo: props.pan.tian[pal] ?? { xing: '天蓬', men: '休门', shen: '值符' },
  }
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="qimen-dial-card" role="region" aria-label="奇门同心旋转飞盘">
    <div class="dial-header">
      <div class="header-left">
        <span class="wood-seal">飞盘</span>
        <b class="title-text">四盘璇玑 · 奇门遁甲同心罗盘</b>
      </div>
      <div class="header-right">
        <span class="dun-tag">{{ pan.yangDun ? '阳遁' : '阴遁' }}{{ pan.ju }}局 · {{ pan.yuan }}</span>
        <button class="ghost align-btn" @click="alignDefault">璇玑归位</button>
      </div>
    </div>

    <div class="dial-stage">
      <!-- 罗盘 SVG 本体 -->
      <div
        class="dial-svg-wrap"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
      >
        <svg class="dial-svg" viewBox="0 0 520 520" role="img" aria-label="奇门四盘同心罗盘">
          <!-- 背景圆底 -->
          <circle cx="260" cy="260" r="256" class="disk-base" />
          <circle cx="260" cy="260" r="255" class="disk-rim" />

          <!-- 固定地盘层 (不旋转) -->
          <g class="layer-earth">
            <!-- 8 个宫位扇区 (R: 54 ~ 124) -->
            <g
              v-for="(pal, i) in RING_PALACES"
              :key="'earth-' + pal"
              class="earth-sector"
              :class="{ selected: selectedPalace === pal }"
              @click="selectPalace(pal)"
            >
              <path
                :d="describeArcSector(54, 126, i * 45 - 22.5, i * 45 + 22.5)"
                class="sector-fill earth-fill"
              />
              <!-- 宫位卦名与数字 -->
              <g :transform="`translate(${polarToCartesian(88, i * 45)[0]}, ${polarToCartesian(88, i * 45)[1]})`">
                <text class="earth-pal-num" text-anchor="middle" dy="-2">{{ pal }}</text>
                <text class="earth-pal-gua" text-anchor="middle" dy="14">{{ PALACE_GUAS[pal]?.name }}</text>
              </g>
              <!-- 地盘三奇六仪 -->
              <g :transform="`translate(${polarToCartesian(112, i * 45)[0]}, ${polarToCartesian(112, i * 45)[1]})`">
                <text class="earth-stem" text-anchor="middle" dy="4">{{ pan.diPan[pal] || '—' }}</text>
              </g>
            </g>
          </g>

          <!-- 可旋转天人神三盘群组 -->
          <g
            class="layer-rotating"
            :transform="`rotate(${dialAngle}, 260, 260)`"
          >
            <!-- 1. 人盘八门 (R: 126 ~ 178) -->
            <g
              v-for="(pal, i) in RING_PALACES"
              :key="'men-' + pal"
              class="men-sector"
              :class="{ selected: selectedPalace === pal }"
              @click="selectPalace(pal)"
            >
              <path
                :d="describeArcSector(126, 178, i * 45 - 22.5, i * 45 + 22.5)"
                class="sector-fill men-fill"
              />
              <g :transform="`translate(${polarToCartesian(152, i * 45)[0]}, ${polarToCartesian(152, i * 45)[1]})`">
                <text class="rot-text men-text" text-anchor="middle" dy="5">
                  {{ pan.tian[pal]?.men ?? '—' }}
                </text>
              </g>
            </g>

            <!-- 2. 天盘九星 (R: 178 ~ 222) -->
            <g
              v-for="(pal, i) in RING_PALACES"
              :key="'star-' + pal"
              class="star-sector"
              :class="{ selected: selectedPalace === pal }"
              @click="selectPalace(pal)"
            >
              <path
                :d="describeArcSector(178, 222, i * 45 - 22.5, i * 45 + 22.5)"
                class="sector-fill star-fill"
              />
              <g :transform="`translate(${polarToCartesian(200, i * 45)[0]}, ${polarToCartesian(200, i * 45)[1]})`">
                <text class="rot-text star-text" text-anchor="middle" dy="5">
                  {{ pan.tian[pal]?.gan ? pan.tian[pal]?.gan + '·' : '' }}{{ pan.tian[pal]?.xing ?? '—' }}
                </text>
              </g>
            </g>

            <!-- 3. 神盘八神 (R: 222 ~ 254) -->
            <g
              v-for="(pal, i) in RING_PALACES"
              :key="'shen-' + pal"
              class="shen-sector"
              :class="{ selected: selectedPalace === pal }"
              @click="selectPalace(pal)"
            >
              <path
                :d="describeArcSector(222, 254, i * 45 - 22.5, i * 45 + 22.5)"
                class="sector-fill shen-fill"
              />
              <g :transform="`translate(${polarToCartesian(238, i * 45)[0]}, ${polarToCartesian(238, i * 45)[1]})`">
                <text
                  class="rot-text shen-text"
                  :class="{ zf: pan.tian[pal]?.shen === '值符' }"
                  text-anchor="middle"
                  dy="4"
                >
                  {{ pan.tian[pal]?.shen ?? '—' }}
                </text>
              </g>
            </g>
          </g>

          <!-- 环间界线 -->
          <circle cx="260" cy="260" r="54" class="ring-separator" />
          <circle cx="260" cy="260" r="126" class="ring-separator" />
          <circle cx="260" cy="260" r="178" class="ring-separator" />
          <circle cx="260" cy="260" r="222" class="ring-separator" />
          <circle cx="260" cy="260" r="254" class="ring-separator" />

          <!-- 中五太极盘心 (R: 0 ~ 54) -->
          <circle cx="260" cy="260" r="53" class="center-disk" />
          <text cx="260" cy="254" class="center-title" text-anchor="middle">中五</text>
          <text cx="260" cy="270" class="center-sub" text-anchor="middle">寄坤二</text>

          <!-- 正北照准红线 -->
          <line x1="260" y1="2" x2="260" y2="24" class="north-marker" />
        </svg>

        <div class="dial-hint" aria-hidden="true">
          <span>拖拽飞盘旋动 · 点按扇区点读</span>
        </div>
      </div>

      <!-- 右侧/下侧：当前选中方位详解面板 -->
      <div class="dial-detail-card">
        <div class="detail-header">
          <span class="detail-pal-seal">{{ activeInfo.pal }}</span>
          <b class="detail-name">{{ activeInfo.gua }}宫（{{ PALACE_GUAS[activeInfo.pal]?.zhi }}位）</b>
        </div>
        <div class="detail-grid">
          <div class="detail-cell">
            <span class="label">地盘奇仪</span>
            <b class="val stem-val">{{ activeInfo.diStem }}</b>
          </div>
          <div class="detail-cell">
            <span class="label">天盘九星</span>
            <b class="val star-val">{{ activeInfo.tianInfo.xing }}</b>
          </div>
          <div class="detail-cell">
            <span class="label">人盘八门</span>
            <b class="val men-val">{{ activeInfo.tianInfo.men }}</b>
          </div>
          <div class="detail-cell">
            <span class="label">神盘八神</span>
            <b class="val shen-val">{{ activeInfo.tianInfo.shen }}</b>
          </div>
        </div>
        <div class="detail-tip">
          <span class="gold-t">克应气机：</span>
          {{ activeInfo.tianInfo.xing }}临{{ activeInfo.tianInfo.men }}，加护于{{ activeInfo.gua }}宫{{ activeInfo.diStem }}仪。
          {{ activeInfo.tianInfo.shen === '值符' ? '天乙贵人镇守，百恶消散。' : '' }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.qimen-dial-card {
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  box-shadow: inset 0 0 0 1px var(--panel-2);
  margin-bottom: var(--sp-4);
  padding: var(--sp-3);
}

.dial-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
  margin-bottom: var(--sp-3);
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.wood-seal {
  font-family: var(--display);
  font-size: var(--fs-note);
  background: var(--gold);
  color: var(--on-accent);
  padding: 1px 6px;
  border-radius: var(--r-sm);
  font-weight: 700;
}

.title-text {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.dun-tag {
  font-size: var(--fs-note);
  color: var(--dim);
  background: var(--panel-2);
  padding: 2px 8px;
  border: var(--rule-hair) solid var(--line);
}

.align-btn {
  font-size: var(--fs-note);
  padding: 2px 8px;
  color: var(--gold);
  border-color: var(--gold);
}

/* 主舞台 */
.dial-stage {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: var(--sp-4);
  align-items: center;
}

.dial-svg-wrap {
  position: relative;
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
  cursor: grab;
  user-select: none;
  touch-action: none;
}
.dial-svg-wrap:active {
  cursor: grabbing;
}

.dial-svg {
  width: 100%;
  height: auto;
  display: block;
}

.disk-base {
  fill: var(--panel-2);
}
.disk-rim {
  fill: none;
  stroke: var(--fg);
  stroke-width: 2;
}

.ring-separator {
  fill: none;
  stroke: var(--line);
  stroke-width: 1;
}

.sector-fill {
  fill: transparent;
  stroke: var(--line);
  stroke-width: 0.6;
  cursor: pointer;
  transition: fill var(--dur-fast) var(--ease-out);
}
.sector-fill:hover {
  fill: color-mix(in srgb, var(--gold) 12%, transparent);
}

.earth-sector.selected .earth-fill,
.men-sector.selected .men-fill,
.star-sector.selected .star-fill,
.shen-sector.selected .shen-fill {
  fill: color-mix(in srgb, var(--gold) 22%, transparent);
}

.earth-pal-num {
  font-family: var(--display);
  font-size: 14px;
  fill: var(--fg);
  font-weight: 700;
}
.earth-pal-gua {
  font-size: 11px;
  fill: var(--dim);
}
.earth-stem {
  font-family: var(--display);
  font-size: 13px;
  fill: var(--gold);
  font-weight: 700;
}

.rot-text {
  font-family: var(--display);
  font-size: 12px;
  fill: var(--fg);
}
.men-text {
  font-size: 12.5px;
  font-weight: 500;
}
.star-text {
  font-size: 11.5px;
  fill: var(--dim);
}
.shen-text {
  font-size: 11px;
}
.shen-text.zf {
  fill: var(--gold);
  font-weight: 700;
}

.center-disk {
  fill: var(--panel);
  stroke: var(--line);
  stroke-width: 1.5;
}
.center-title {
  font-family: var(--display);
  font-size: 15px;
  font-weight: 700;
  fill: var(--fg);
}
.center-sub {
  font-size: 10px;
  fill: var(--dim);
}

.north-marker {
  stroke: var(--gold);
  stroke-width: 3;
}

.dial-hint {
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--fs-note);
  color: var(--dim);
  white-space: nowrap;
  pointer-events: none;
}

/* 详情卡片 */
.dial-detail-card {
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: var(--sp-4);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.detail-header {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
  padding-bottom: var(--sp-2);
}

.detail-pal-seal {
  font-family: var(--display);
  font-size: var(--fs-note);
  background: var(--gold);
  color: var(--on-accent);
  padding: 1px 6px;
  border-radius: var(--r-sm);
  font-weight: 700;
}

.detail-name {
  font-family: var(--display);
  font-size: 1.15rem;
  color: var(--fg);
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-2);
}

.detail-cell {
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  padding: 6px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.detail-cell .label {
  font-size: 10px;
  color: var(--dim);
}
.detail-cell .val {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.stem-val { color: var(--gold); }
.men-val { color: var(--fg); font-weight: 700; }

.detail-tip {
  font-size: var(--fs-note);
  color: var(--fg);
  line-height: var(--lh-loose);
  border-top: var(--rule-hair) dashed var(--line);
  padding-top: var(--sp-2);
}

@media (max-width: 768px) {
  .dial-stage {
    grid-template-columns: 1fr;
  }
}
</style>
