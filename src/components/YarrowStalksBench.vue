<script setup lang="ts">
/**
 * 大衍筮法 · 四十九策古法揲蓍神机台 (YarrowStalksBench.vue)
 * v3「朱墨刻本」高阶物性交互版
 *
 * 典籍原本（《周易·系辞上》）：
 * 「大衍之数五十，其用四十有九。
 *   分而为二以象两，挂一以象三，揲之以四以象四时，归奇于扐以象闰，五岁再闰，故再扐而后挂。」
 *
 * 物性交互机制：
 * 1. 四十九根紫竹蓍草策：SVG 拟真竹节光泽，支持聚束、分天、分地、挂一与揲四排布
 * 2. 逐变推演过程：
 *    - 一变：49策分二，挂一，揲四，余数归扐（余 5 或 9 策，留 44 或 40 策）
 *    - 二变：余策分二，挂一，揲四，余数归扐（余 4 或 8 策）
 *    - 三变：余策分二，挂一，揲四，余数归扐（余 4 或 8 策）
 *    - 终结：剩余策数除四，得老阴(6)、少阳(7)、少阴(8)、老阳(9)
 * 3. 两种交互模式：
 *    - 「手演揲蓍」：分步亲手点击分二、挂一、揲四、归扐，体悟古人体察天道之密
 *    - 「疾速成爻」：一键自动演算三变，伴随清越的紫竹策撞击声连发
 * 4. 声效联动：真实竹策相击（sfx.woodClack）、草策归扐（sfx.tick）与大磬定爻（sfx.gong）
 */
import { computed, ref } from 'vue'
import { sfx } from '../lib/sfx'

const props = defineProps<{
  completedCount: number // 当前已成爻数 0..6
  isDone: boolean
}>()

const emit = defineEmits<{
  cast: [backs: number, yaoNumber: number, numVal: number] // backs: 0,1,2,3
}>()

// 推演阶段：idle | dividing | hanging | counting | resting
type DerivationStep = 'idle' | 'divided' | 'hung' | 'counted'

interface ChangeRecord {
  changeNum: number // 1, 2, 3
  startTotal: number
  leftCount: number
  rightCount: number
  hung: number
  leftRem: number
  rightRem: number
  leTotal: number
  remTotal: number
}

const currentYaoIndex = computed(() => props.completedCount + 1) // 1..6
const step = ref<DerivationStep>('idle')
const currentChange = ref<1 | 2 | 3>(1)
const currentPool = ref(49)
const changesHistory = ref<ChangeRecord[]>([])
const busy = ref(false)

// 蓍草实时堆叠状态
const leftStalks = ref<number[]>([])
const rightStalks = ref<number[]>([])
const hungStalk = ref<number | null>(null)
const leStalks = ref<number[]>([]) // 扐盒余策

// 当前已得爻
const lastYaoResult = ref<{
  num: number // 6, 7, 8, 9
  name: string // 老阴, 少阳, 少阴, 老阳
  symbol: string // ☵ ⚋ ⚊
  backs: number
} | null>(null)

// 算法：单变计算
function calcOneChange(total: number): {
  left: number
  right: number
  hung: number
  rL: number
  rR: number
  leTotal: number
  remain: number
} {
  // 分而为二（左右各取一部分，至少各有 4 策以上）
  const minSide = 8
  const range = total - minSide * 2
  const left = minSide + Math.floor(Math.random() * (range + 1))
  const rightBeforeHang = total - left
  const hung = 1
  const right = rightBeforeHang - hung

  const rL = left % 4 === 0 ? 4 : left % 4
  const rR = right % 4 === 0 ? 4 : right % 4
  const leTotal = hung + rL + rR
  const remain = total - leTotal

  return { left, right, hung, rL, rR, leTotal, remain }
}

// 步骤 1：分而为二以象两
function doDivide(): void {
  if (busy.value || step.value !== 'idle') return
  sfx.woodClack(0.06)
  const c = calcOneChange(currentPool.value)

  leftStalks.value = Array.from({ length: c.left }, (_, i) => i)
  rightStalks.value = Array.from({ length: c.right + 1 }, (_, i) => i) // 含挂一
  hungStalk.value = null
  step.value = 'divided'
}

// 步骤 2：挂一以象三
function doHang(): void {
  if (busy.value || step.value !== 'divided') return
  sfx.woodClack(0.05)
  if (rightStalks.value.length > 0) {
    rightStalks.value.pop()
    hungStalk.value = 1
  }
  step.value = 'hung'
}

// 步骤 3：揲之以四以象四时，归奇于扐以象闰
function doCountAndLe(): void {
  if (busy.value || step.value !== 'hung') return
  busy.value = true
  sfx.woodClack(0.08)

  const left = leftStalks.value.length
  const right = rightStalks.value.length
  const rL = left % 4 === 0 ? 4 : left % 4
  const rR = right % 4 === 0 ? 4 : right % 4
  const hung = 1
  const leTotal = hung + rL + rR
  const remain = currentPool.value - leTotal

  const record: ChangeRecord = {
    changeNum: currentChange.value,
    startTotal: currentPool.value,
    leftCount: left,
    rightCount: right,
    hung,
    leftRem: rL,
    rightRem: rR,
    leTotal,
    remTotal: remain,
  }
  changesHistory.value.push(record)

  // 移入扐盒动画
  leStalks.value = Array.from({ length: leTotal }, (_, i) => i)
  currentPool.value = remain
  step.value = 'counted'

  setTimeout(() => {
    if (currentChange.value < 3) {
      currentChange.value++
      step.value = 'idle'
      leftStalks.value = []
      rightStalks.value = []
      hungStalk.value = null
      busy.value = false
      sfx.tick()
    } else {
      // 三变完成，终成一爻
      finishYao(remain)
    }
  }, 600)
}

// 终成一爻结算
function finishYao(finalStalks: number): void {
  const num = finalStalks / 4
  let backs = 0
  let name = ''
  let symbol = ''

  if (num === 6) {
    backs = 3 // 老阴 (变爻)
    name = '老阴 · 六'
    symbol = '⚋ ✕'
  } else if (num === 7) {
    backs = 0 // 少阳 (不变)
    name = '少阳 · 七'
    symbol = '⚊'
  } else if (num === 8) {
    backs = 2 // 少阴 (不变)
    name = '少阴 · 八'
    symbol = '⚋'
  } else {
    backs = 1 // 老阳 (变爻)
    name = '老阳 · 九'
    symbol = '⚊ ◯'
  }

  lastYaoResult.value = { num, name, symbol, backs }
  sfx.gong()

  emit('cast', backs, currentYaoIndex.value, num)

  // 准备下一爻
  setTimeout(() => {
    currentChange.value = 1
    currentPool.value = 49
    changesHistory.value = []
    leftStalks.value = []
    rightStalks.value = []
    hungStalk.value = null
    leStalks.value = []
    step.value = 'idle'
    busy.value = false
  }, 900)
}

// 快捷交互：一键速推当前爻（执行三变）
function fastDeriveYao(): void {
  if (busy.value || props.isDone) return
  busy.value = true

  let pool = 49
  const records: ChangeRecord[] = []

  for (let cNum = 1; cNum <= 3; cNum++) {
    const c = calcOneChange(pool)
    records.push({
      changeNum: cNum,
      startTotal: pool,
      leftCount: c.left,
      rightCount: c.right,
      hung: c.hung,
      leftRem: c.rL,
      rightRem: c.rR,
      leTotal: c.leTotal,
      remTotal: c.remain,
    })
    pool = c.remain
  }

  changesHistory.value = records
  currentPool.value = pool

  // 连续播放竹策撞击声
  sfx.woodClack(0.06)
  setTimeout(() => sfx.woodClack(0.07), 160)
  setTimeout(() => sfx.woodClack(0.08), 320)

  setTimeout(() => {
    finishYao(pool)
  }, 480)
}

const YAO_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']
</script>

<template>
  <div class="yarrow-bench">
    <!-- 顶栏：大衍圣典引言与当前爻位 -->
    <div class="bench-header">
      <div class="header-left">
        <span class="seal-mark">大衍</span>
        <div>
          <h3 class="bench-title">四十九策 · 大衍筮法揲蓍台</h3>
          <p class="bench-sub">大衍之数五十，其用四十有九。分二象两，挂一象三，揲四象时，归奇象闰。</p>
        </div>
      </div>

      <div class="status-indicator">
        <span class="status-lbl">当前推演</span>
        <b class="status-val">{{ YAO_NAMES[completedCount] ?? '卦成' }} · 第 {{ currentChange }} 变</b>
      </div>
    </div>

    <!-- 案头揲蓍物理舞台 -->
    <div class="felt-mat">
      <!-- 蓍草策架总览 -->
      <div class="mat-board">
        <!-- 策池总数 -->
        <div class="pool-gauge">
          <span class="pool-title">当变在手蓍草</span>
          <span class="pool-count">{{ currentPool }} <small>策</small></span>
        </div>

        <!-- 揲蓍推演三区 -->
        <div class="derivation-zones">
          <!-- 左手堆（象天） -->
          <div
            class="stalk-zone left-zone"
            :class="{ active: step === 'divided' || step === 'hung' }"
            @click="step === 'idle' ? doDivide() : undefined"
          >
            <span class="zone-tag">左手策 · 象天</span>
            <div class="stalk-visual left-stalks">
              <span
                v-for="n in Math.min(24, leftStalks.length)"
                :key="'l' + n"
                class="stalk-bar"
                :style="{ transform: `rotate(${(n - 12) * 1.5}deg)` }"
              ></span>
            </div>
            <span class="stalk-count">{{ leftStalks.length }} 策</span>
          </div>

          <!-- 悬挂指缝（象三才之用） -->
          <div class="stalk-zone mid-zone" :class="{ active: hungStalk !== null }">
            <span class="zone-tag">指间 · 挂一</span>
            <div class="hung-slot">
              <span v-if="hungStalk !== null" class="stalk-bar hung-bar"></span>
              <span v-else class="slot-placeholder">虚位以待</span>
            </div>
          </div>

          <!-- 右手堆（象地） -->
          <div
            class="stalk-zone right-zone"
            :class="{ active: step === 'divided' || step === 'hung' }"
          >
            <span class="zone-tag">右手策 · 象地</span>
            <div class="stalk-visual right-stalks">
              <span
                v-for="n in Math.min(24, rightStalks.length)"
                :key="'r' + n"
                class="stalk-bar"
                :style="{ transform: `rotate(${(n - 12) * -1.5}deg)` }"
              ></span>
            </div>
            <span class="stalk-count">{{ rightStalks.length }} 策</span>
          </div>

          <!-- 归扐盒（象五岁再闰） -->
          <div class="stalk-zone le-zone" :class="{ filled: leStalks.length > 0 }">
            <span class="zone-tag">扐盒 · 象闰</span>
            <div class="le-tray">
              <span v-for="n in leStalks.length" :key="'le' + n" class="stalk-pill"></span>
            </div>
            <span class="stalk-count">余 {{ leStalks.length }} 策</span>
          </div>
        </div>

        <!-- 步骤提示与手演按钮 -->
        <div class="step-guide">
          <div class="guide-text">
            <template v-if="step === 'idle'">
              <span class="step-num">①</span> 点击【分而为二】将 {{ currentPool }} 策蓍草信手分为天地二握。
            </template>
            <template v-else-if="step === 'divided'">
              <span class="step-num">②</span> 点击【挂一以象三】从右策取出一策挂于小指指间，以象天地人三才。
            </template>
            <template v-else-if="step === 'hung'">
              <span class="step-num">③</span> 点击【揲四归奇】以四为度点数左右策，所余奇数归于指间扐盒。
            </template>
            <template v-else>
              <span class="step-num">✓</span> 此变落定，气机运转中…
            </template>
          </div>

          <!-- 交互操作按钮群 -->
          <div class="btn-group">
            <button
              v-if="step === 'idle'"
              class="stalk-action-btn primary"
              :disabled="busy || isDone"
              @click="doDivide"
            >
              分而为二
            </button>
            <button
              v-else-if="step === 'divided'"
              class="stalk-action-btn primary"
              :disabled="busy || isDone"
              @click="doHang"
            >
              挂一象三
            </button>
            <button
              v-else-if="step === 'hung'"
              class="stalk-action-btn primary"
              :disabled="busy || isDone"
              @click="doCountAndLe"
            >
              揲四归奇
            </button>

            <!-- 疾速成爻 -->
            <button
              class="stalk-action-btn fast"
              :disabled="busy || isDone"
              @click="fastDeriveYao"
            >
              ⚡ 疾速推此爻
            </button>
          </div>
        </div>
      </div>

      <!-- 历史三变折纸记录板 -->
      <div v-if="changesHistory.length > 0" class="history-board">
        <div class="history-title">
          <span>《易·系辞》三变节录</span>
        </div>
        <div class="records-grid">
          <div
            v-for="rec in changesHistory"
            :key="rec.changeNum"
            class="change-chip"
          >
            <b>第{{ ['一', '二', '三'][rec.changeNum - 1] }}变</b>
            <span>总{{ rec.startTotal }}策 → 左{{ rec.leftCount }} 右{{ rec.rightCount }}</span>
            <span>挂1 + 揲余({{ rec.leftRem }}+{{ rec.rightRem }}) = 奇{{ rec.leTotal }}</span>
            <small>得余策：{{ rec.remTotal }}</small>
          </div>
        </div>

        <div v-if="lastYaoResult" class="last-yao-banner">
          <span class="yao-symbol">{{ lastYaoResult.symbol }}</span>
          <span class="yao-txt">
            三变告成：余 <b>{{ currentPool }}</b> 策（四四为组得 <b>{{ lastYaoResult.num }}</b>）
            → 结为【<b>{{ lastYaoResult.name }}</b>】
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.yarrow-bench {
  margin-top: var(--sp-3);
  margin-bottom: var(--sp-4);
  border: var(--rule-mid) solid var(--line);
  background: var(--panel);
  border-radius: var(--r-sm);
  padding: var(--sp-4);
}

.bench-header {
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

.seal-mark {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  background: var(--gold);
  color: var(--on-accent, #000);
  font-family: var(--display);
  font-size: 1rem;
  font-weight: 700;
  border-radius: 2px;
}

.bench-title {
  margin: 0;
  font-family: var(--display);
  font-size: 1.05rem;
  color: var(--fg);
}

.bench-sub {
  margin: 2px 0 0;
  font-size: 0.78rem;
  color: var(--dim);
}

.status-indicator {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: 4px var(--sp-3);
  border-radius: var(--r-sm);
}
.status-lbl {
  font-size: 0.7rem;
  color: var(--dim);
}
.status-val {
  font-family: var(--display);
  font-size: 0.9rem;
  color: var(--gold);
}

/* 案头毡席舞台 */
.felt-mat {
  margin-top: var(--sp-3);
  background: color-mix(in srgb, var(--panel-2) 75%, var(--inset));
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-4);
}

.mat-board {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.pool-gauge {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: var(--rule-hair) dashed var(--line);
  padding-bottom: var(--sp-2);
}
.pool-title {
  font-family: var(--display);
  font-size: 0.85rem;
  color: var(--dim);
}
.pool-count {
  font-family: var(--display);
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--gold);
}
.pool-count small {
  font-size: 0.8rem;
  color: var(--dim);
  font-weight: 400;
}

/* 四大推演区 */
.derivation-zones {
  display: grid;
  grid-template-columns: 1fr 80px 1fr 90px;
  gap: var(--sp-2);
  min-height: 140px;
}

@media (max-width: 600px) {
  .derivation-zones {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: auto auto;
  }
}

.stalk-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-2);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  position: relative;
  transition: all var(--dur-fast) ease;
}
.stalk-zone.active {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 5%, var(--panel));
}

.zone-tag {
  font-size: 0.7rem;
  color: var(--dim);
  font-family: var(--display);
}

.stalk-count {
  font-family: var(--mono);
  font-size: 0.75rem;
  color: var(--fg);
}

.stalk-visual {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 80px;
  width: 100%;
  overflow: hidden;
}

.stalk-bar {
  display: inline-block;
  width: 3px;
  height: 65px;
  background: color-mix(in srgb, var(--gold) 75%, #4a3525);
  border-radius: 1px;
  margin: 0 1px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  transition: transform 0.2s ease;
}

.hung-slot {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80px;
  width: 100%;
}
.hung-bar {
  height: 70px;
  width: 4px;
  background: var(--vermilion, #a63428);
}
.slot-placeholder {
  font-size: 0.7rem;
  color: var(--dim);
  opacity: 0.5;
}

.le-tray {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: 2px;
  height: 80px;
  width: 100%;
}
.stalk-pill {
  width: 5px;
  height: 22px;
  background: var(--fg);
  border-radius: 1px;
}

/* 步骤向导与按钮 */
.step-guide {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--sp-3);
  padding-top: var(--sp-2);
  border-top: var(--rule-hair) dashed var(--line);
}

.guide-text {
  font-size: 0.85rem;
  color: var(--fg);
  line-height: var(--lh-loose);
  flex: 1;
  min-width: 240px;
}
.step-num {
  font-family: var(--display);
  font-weight: 700;
  color: var(--gold);
  margin-right: 4px;
}

.btn-group {
  display: flex;
  gap: var(--sp-2);
}

.stalk-action-btn {
  padding: 6px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  font-family: var(--display);
  font-size: 0.85rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) ease;
}
.stalk-action-btn:hover:not(:disabled) {
  border-color: var(--gold);
  color: var(--gold);
}
.stalk-action-btn.primary {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  color: var(--gold);
  font-weight: 700;
}
.stalk-action-btn.fast {
  color: var(--dim);
}

/* 历史记录板 */
.history-board {
  margin-top: var(--sp-3);
  border-top: var(--rule-hair) solid var(--line);
  padding-top: var(--sp-3);
}

.history-title {
  font-family: var(--display);
  font-size: 0.8rem;
  color: var(--dim);
  margin-bottom: var(--sp-2);
}

.records-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: var(--sp-2);
}

.change-chip {
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  padding: var(--sp-2);
  border-radius: var(--r-sm);
  font-size: 0.72rem;
  color: var(--dim);
}
.change-chip b {
  font-family: var(--display);
  color: var(--gold);
}

.last-yao-banner {
  margin-top: var(--sp-3);
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  border: var(--rule-hair) solid var(--gold);
  padding: var(--sp-3);
  border-radius: var(--r-sm);
}
.yao-symbol {
  font-size: 1.4rem;
  color: var(--gold);
  font-family: var(--display);
}
.yao-txt {
  font-size: 0.88rem;
  color: var(--fg);
}
.yao-txt b {
  color: var(--gold);
}
</style>