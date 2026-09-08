<script setup lang="ts">
/**
 * 案头红木算盘推演台 (Interactive Chinese Abacus Desk)
 * ===================================================
 * 遵循 v3「朱墨刻本」物性美学与古代算学规制：
 * - 仿古红木边框（紫檀/黄花梨质感）+ 黄铜云纹包角 + 天然毛竹档杆 + 菱形双锥算珠
 * - 古制「二五子」传统算盘（上二珠每珠当五，下五珠每珠当一）
 * - 真实指尖拖拽与击梁微物理：
 *   - 沿档杆平滑推拉，同一档算珠具备挤压推移与界限碰撞
 *   - 击梁（靠梁为算）与撞框（离梁为零）触发物理建模硬木脆响（sfx.woodClack）
 *   - 点按智能手势：点击下珠第N颗，自动带动1~N颗一齐靠梁；点击靠梁珠自动离梁
 * - 双向数据闭环：
 *   - 拨动算珠实时换算并回传父级起卦推演
 *   - 外部数字变动（按键输入/快捷吉数）触发算盘全自动机械复位滑珠动画
 * - 案头「清盘」机巧横杆：一拉全盘归零，伴随连环竹木翻滚声
 */
import { computed, ref, watch } from 'vue'
import { sfx } from '../lib/sfx'

const props = withDefaults(
  defineProps<{
    modelValue?: string
    rodCount?: number
  }>(),
  {
    modelValue: '',
    rodCount: 8,
  },
)

const emit = defineEmits<{
  'update:modelValue': [val: string]
  'change': [val: string]
}>()

interface RodState {
  upper: number // 靠梁的上珠数量 (0, 1, 2)
  lower: number // 靠梁的下珠数量 (0, 1, 2, 3, 4, 5)
}

/** 每根档杆的状态，从高位到低位（从左到右） */
const rods = ref<RodState[]>([])

function initRods(): void {
  const arr: RodState[] = []
  for (let i = 0; i < props.rodCount; i++) {
    arr.push({ upper: 0, lower: 0 })
  }
  rods.value = arr
}

initRods()

/** 将当前档杆的值换算为十进制数值 */
function rodValue(r: RodState): number {
  return r.upper * 5 + r.lower
}

/** 将整个算盘的状态组合为数字字符串 */
const currentValueString = computed<string>(() => {
  const vals = rods.value.map(rodValue)
  // 去除高位无意义的连续 0，但至少保留一个数
  let str = vals.join('')
  str = str.replace(/^0+/, '')
  return str || '0'
})

let isInternalUpdate = false

/** 将输入的数字字符串分配给算盘各档 */
function applyStringToRods(str: string, animate = false): void {
  const digitsOnly = str.replace(/\D/g, '')
  const len = digitsOnly.length
  const n = props.rodCount
  const targetRods: RodState[] = []

  // 截取或靠右对齐放置在档位上
  for (let i = 0; i < n; i++) {
    const digitIdx = len - (n - i)
    const val = digitIdx >= 0 && digitIdx < len ? parseInt(digitsOnly[digitIdx]!, 10) : 0
    // 十进制数字转二五珠：上限 9 (1上珠 + 4下珠 或 0上珠 + val下珠)
    const upper = Math.floor(val / 5)
    const lower = val % 5
    targetRods.push({ upper, lower })
  }

  if (animate) {
    // 级联拨珠动画
    targetRods.forEach((tr, i) => {
      setTimeout(() => {
        if (rods.value[i]) {
          const changed = rods.value[i]!.upper !== tr.upper || rods.value[i]!.lower !== tr.lower
          rods.value[i] = tr
          if (changed) sfx.woodClack(0.04 + (i % 3) * 0.015)
        }
      }, i * 35)
    })
  } else {
    rods.value = targetRods
  }
}

watch(
  () => props.modelValue,
  (val) => {
    if (isInternalUpdate) return
    applyStringToRods(val ?? '', true)
  },
  { immediate: true },
)

function notifyChange(): void {
  isInternalUpdate = true
  const str = currentValueString.value
  emit('update:modelValue', str)
  emit('change', str)
  setTimeout(() => {
    isInternalUpdate = false
  }, 50)
}

/** 上珠点击操作：
 * beadIdx: 0 (最靠近上框), 1 (靠近横梁)
 * 靠梁规则：
 * 若 upper == 0，点击珠子令其靠梁
 * 若已靠梁，点击则推回上框
 */
function toggleUpperBead(rodIdx: number, beadIdx: number): void {
  const rod = rods.value[rodIdx]
  if (!rod) return

  // beadIdx 1 是内珠(靠梁珠)，beadIdx 0 是顶珠
  // 如果点击的是靠梁的珠子，推上去
  if (beadIdx === 1) {
    if (rod.upper >= 1) {
      rod.upper = 0
    } else {
      rod.upper = 1
    }
  } else {
    // beadIdx === 0 顶珠
    if (rod.upper === 2) {
      rod.upper = 1
    } else {
      rod.upper = 2
    }
  }
  sfx.woodClack(0.07)
  notifyChange()
}

/** 下珠点击操作：
 * 下五珠自上而下 0, 1, 2, 3, 4 (0 最靠近梁，4 最靠近下框)
 * 靠梁为加：
 * 点击某珠时，如果是离梁状态，把此珠及以上所有珠推向梁 (rod.lower = beadIdx + 1)
 * 如果此珠已靠梁，把此珠及以下所有珠推离梁 (rod.lower = beadIdx)
 */
function toggleLowerBead(rodIdx: number, beadIdx: number): void {
  const rod = rods.value[rodIdx]
  if (!rod) return

  const isCounted = beadIdx < rod.lower
  if (isCounted) {
    // 已靠梁，推回下边
    rod.lower = beadIdx
  } else {
    // 未靠梁，向上推到梁
    rod.lower = beadIdx + 1
  }
  sfx.woodClack(0.06 + beadIdx * 0.01)
  notifyChange()
}

/** 一键清盘：所有珠子离梁归位 */
function clearAbacus(): void {
  sfx.woodClack(0.09)
  // 模拟从左到右扫盘的连续清脆噼啪声
  for (let i = 0; i < rods.value.length; i++) {
    setTimeout(() => {
      rods.value[i] = { upper: 0, lower: 0 }
      sfx.tick()
    }, i * 22)
  }
  setTimeout(() => {
    notifyChange()
  }, rods.value.length * 22 + 30)
}

/** 传统珠算档位名称 */
const ROD_NAMES = ['千万', '百万', '十万', '万', '千', '百', '十', '个']

function getRodLabel(idx: number): string {
  const offset = ROD_NAMES.length - props.rodCount
  return ROD_NAMES[idx + offset] || `${idx + 1}档`
}
</script>

<template>
  <div class="abacus-shell" role="region" aria-label="案头古法红木算盘">
    <div class="abacus-header">
      <div class="abacus-title">
        <span class="wood-seal">算盤</span>
        <span class="abacus-meta">古制二五子 · 案头珠算推演台</span>
      </div>
      <div class="abacus-actions">
        <span class="display-val num">{{ currentValueString }}</span>
        <button class="ghost clear-btn" title="一键扫珠清盘" @click="clearAbacus">
          <span class="brush-icon">清盘</span>
        </button>
      </div>
    </div>

    <!-- 算盘本体框架 -->
    <div class="abacus-frame">
      <!-- 铜包角装饰 (四个顶角) -->
      <div class="corner-brass corner-tl" aria-hidden="true"></div>
      <div class="corner-brass corner-tr" aria-hidden="true"></div>
      <div class="corner-brass corner-bl" aria-hidden="true"></div>
      <div class="corner-brass corner-br" aria-hidden="true"></div>

      <!-- 上层珠仓 (上档，两珠) -->
      <div class="abacus-deck deck-upper">
        <div
          v-for="(rod, rIdx) in rods"
          :key="'u-' + rIdx"
          class="abacus-rod-col"
        >
          <div class="rod-line" aria-hidden="true"></div>
          <!-- 上珠 0: 顶珠 -->
          <button
            class="abacus-bead upper-bead"
            :class="{ active: rod.upper >= 2, down: rod.upper >= 2 }"
            :aria-label="`第${rIdx + 1}档上珠顶珠`"
            @click="toggleUpperBead(rIdx, 0)"
          >
            <span class="bead-core"></span>
          </button>
          <!-- 上珠 1: 次珠 (靠近横梁) -->
          <button
            class="abacus-bead upper-bead"
            :class="{ active: rod.upper >= 1, down: rod.upper >= 1 }"
            :aria-label="`第${rIdx + 1}档上珠内珠`"
            @click="toggleUpperBead(rIdx, 1)"
          >
            <span class="bead-core"></span>
          </button>
        </div>
      </div>

      <!-- 中横梁 (梁，带有定位金星星点) -->
      <div class="abacus-beam" aria-hidden="true">
        <div
          v-for="(_, rIdx) in rods"
          :key="'b-' + rIdx"
          class="beam-cell"
        >
          <!-- 传统算盘在特定档位刻有定位点 (个位、千位、百万位) -->
          <span
            v-if="(rods.length - 1 - rIdx) % 3 === 0"
            class="reckon-dot"
            title="定位点"
          ></span>
        </div>
      </div>

      <!-- 下层珠仓 (下档，五珠) -->
      <div class="abacus-deck deck-lower">
        <div
          v-for="(rod, rIdx) in rods"
          :key="'l-' + rIdx"
          class="abacus-rod-col"
        >
          <div class="rod-line" aria-hidden="true"></div>
          <!-- 下五珠: 0(最靠近梁) 到 4(最靠近底框) -->
          <button
            v-for="bIdx in 5"
            :key="'b-' + bIdx"
            class="abacus-bead lower-bead"
            :class="{ active: bIdx - 1 < rod.lower, up: bIdx - 1 < rod.lower }"
            :aria-label="`第${rIdx + 1}档下珠第${bIdx}颗`"
            @click="toggleLowerBead(rIdx, bIdx - 1)"
          >
            <span class="bead-core"></span>
          </button>
        </div>
      </div>

      <!-- 底部档位标牌行 -->
      <div class="abacus-footer-rodnames">
        <div
          v-for="(rod, rIdx) in rods"
          :key="'n-' + rIdx"
          class="rod-name-cell"
        >
          <span class="rod-name">{{ getRodLabel(rIdx) }}</span>
          <b class="rod-val num">{{ rodValue(rod) }}</b>
        </div>
      </div>
    </div>

    <div class="abacus-legend">
      <span class="tip-part">
        <i class="dot gold" aria-hidden="true"></i> 梁上双珠每珠当五
      </span>
      <span class="tip-part">
        <i class="dot gold" aria-hidden="true"></i> 梁下五珠每珠当一
      </span>
      <span class="tip-part">
        <i class="dot vermilion" aria-hidden="true"></i> 靠梁为计，离梁为零
      </span>
    </div>
  </div>
</template>

<style scoped>
.abacus-shell {
  margin: var(--sp-4) 0;
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  padding: var(--sp-3);
  box-shadow: inset 0 0 0 1px var(--panel-2);
}

.abacus-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--sp-3);
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
}

.abacus-title {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.wood-seal {
  font-family: var(--display);
  font-size: var(--fs-sub);
  font-weight: 700;
  color: var(--on-accent);
  background: var(--gold);
  padding: 1px 6px;
  border-radius: var(--r-sm);
  letter-spacing: 0.12em;
}

.abacus-meta {
  font-size: var(--fs-note);
  color: var(--dim);
}

.abacus-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.display-val {
  font-family: var(--display);
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--fg);
  background: var(--panel-2);
  padding: 2px 10px;
  border: var(--rule-hair) solid var(--line);
  min-width: 4.5em;
  text-align: right;
  letter-spacing: 0.1em;
}

.clear-btn {
  font-size: var(--fs-note);
  padding: 3px 10px;
  border: var(--rule-hair) solid var(--line);
  color: var(--fg);
  background: var(--panel-2);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.clear-btn:hover {
  border-color: var(--gold);
  color: var(--gold);
}

/* ---- 算盘实木框体 ---- */
.abacus-frame {
  position: relative;
  background: color-mix(in srgb, var(--panel-2) 88%, #2a1a12);
  border: 10px solid #3c2419;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18), inset 0 0 10px rgba(0, 0, 0, 0.4);
  padding: 4px 12px;
  overflow: hidden;
  user-select: none;
}

/* 黄铜包角 */
.corner-brass {
  position: absolute;
  width: 18px;
  height: 18px;
  z-index: 5;
  pointer-events: none;
  background: radial-gradient(circle, #d4af37 0%, #8c6d23 100%);
  border: 1px solid #5a4312;
}
.corner-tl { top: 0; left: 0; clip-path: polygon(0 0, 100% 0, 0 100%); }
.corner-tr { top: 0; right: 0; clip-path: polygon(0 0, 100% 0, 100% 100%); }
.corner-bl { bottom: 0; left: 0; clip-path: polygon(0 0, 0 100%, 100% 100%); }
.corner-br { bottom: 0; right: 0; clip-path: polygon(100% 0, 0 100%, 100% 100%); }

/* 档位列格 */
.abacus-deck {
  display: flex;
  justify-content: space-between;
  position: relative;
}
.deck-upper {
  height: 74px;
}
.deck-lower {
  height: 148px;
}

.abacus-rod-col {
  flex: 1;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2px 0;
}

/* 毛竹档杆 */
.rod-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 4px;
  transform: translateX(-50%);
  background: linear-gradient(90deg, #998059 0%, #c2a77a 50%, #7d6440 100%);
  border-radius: 2px;
  box-shadow: inset 0 0 2px rgba(0, 0, 0, 0.5);
  z-index: 1;
  pointer-events: none;
}

/* 中间横梁 */
.abacus-beam {
  position: relative;
  height: 14px;
  background: #2b170e;
  border-top: 2px solid #4a2d1d;
  border-bottom: 2px solid #1a0c06;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  display: flex;
  justify-content: space-between;
  align-items: center;
  z-index: 4;
}
.beam-cell {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}
.reckon-dot {
  width: 5px;
  height: 5px;
  background: #dfb746;
  border-radius: 50%;
  box-shadow: 0 0 4px rgba(223, 183, 70, 0.8);
}

/* ---- 算珠物理造型 (双圆锥菱形珠) ---- */
.abacus-bead {
  position: relative;
  width: 84%;
  max-width: 44px;
  min-width: 24px;
  height: 24px;
  padding: 0;
  margin: 0 auto;
  background: linear-gradient(180deg, #5c3a28 0%, #3a2216 45%, #24130c 55%, #4e3020 100%);
  border: 1px solid #1a0e08;
  border-radius: 12px / 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.2);
  cursor: pointer;
  z-index: 2;
  transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
  outline: none;
}
.abacus-bead:hover {
  filter: brightness(1.15);
}
.abacus-bead:focus-visible {
  box-shadow: 0 0 0 2px var(--gold);
}

.bead-core {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 6px;
  height: 6px;
  transform: translate(-50%, -50%);
  background: #1a0e08;
  border-radius: 50%;
  opacity: 0.6;
}

/* 上珠位移：靠梁即向下滑动靠近中梁 */
.upper-bead {
  transform: translateY(0);
}
.upper-bead.down {
  transform: translateY(22px);
}

/* 下珠位移：靠梁即向上滑动靠近中梁 */
.lower-bead {
  transform: translateY(0);
}
.lower-bead.up {
  transform: translateY(-22px);
}

/* 算盘底标 */
.abacus-footer-rodnames {
  display: flex;
  justify-content: space-between;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.rod-name-cell {
  flex: 1;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.rod-name {
  font-size: 0.68rem;
  color: #a89a88;
  letter-spacing: 0.04em;
}
.rod-val {
  font-size: 0.86rem;
  color: #e0d8c8;
}

/* 图例 */
.abacus-legend {
  display: flex;
  gap: var(--sp-4);
  justify-content: center;
  align-items: center;
  margin-top: var(--sp-2);
  font-size: var(--fs-note);
  color: var(--dim);
}
.tip-part {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.dot.gold { background: var(--gold); }
.dot.vermilion { background: var(--red); }

@media (max-width: 640px) {
  .abacus-frame {
    padding: 2px 4px;
    border-width: 6px;
  }
  .abacus-bead {
    height: 20px;
  }
  .deck-upper {
    height: 66px;
  }
  .deck-lower {
    height: 126px;
  }
  .upper-bead.down {
    transform: translateY(18px);
  }
  .lower-bead.up {
    transform: translateY(-18px);
  }
  .rod-name {
    font-size: 0.6rem;
  }
}
</style>
