<script setup lang="ts">
/**
 * 十二时辰时宪罗盘活钟 · 钦定《协纪辨方书》与《玉匣记》时家神煞沙盘
 * 支持通过 props 传入日期或默认取当前即时时间；
 * 实时计算与推演：
 * 1. 十二时辰干支与纳音五行；
 * 2. 黄道十二神（青龙、明堂、金匮、天德、玉堂、司命）与黑道十二神（天刑、朱雀、白虎、天牢、玄武、勾陈）；
 * 3. 喜神、财神、福神、阴阳贵人九宫方位；
 * 4. 五不遇时（时干克日干偏官七杀，百事皆忌）严密辨识；
 * 5. 罗盘扇区触控微操、物理音效与五声音阶声学反馈。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'

interface LunarTimeLike {
  getGanIndex(): number
  getZhiIndex(): number
  getGan(): string
  getZhi(): string
  getGanZhi(): string
  getTianShen(): string
  getTianShenType(): string
  getTianShenLuck(): string
  getNaYin(): string
  getChongDesc(): string
  getPositionXiDesc(): string
  getPositionCaiDesc(): string
  getPositionFuDesc(): string
  getPositionYangGuiDesc(): string
  getPositionYinGuiDesc(): string
  getYi(): string[]
  getJi(): string[]
  getMinHm(): string
  getMaxHm(): string
}

export interface ShichenItem {
  index: number
  name: string
  hours: string
  ele: string
  gz: string
  tianShen: string
  tianShenType: '黄道' | '黑道' | string
  tianShenLuck: '吉' | '凶' | string
  naYin: string
  chong: string
  xi: string
  cai: string
  fu: string
  yangGui: string
  yinGui: string
  yi: string[]
  ji: string[]
  isWuBuYu: boolean
  tip: string
}

const props = withDefaults(
  defineProps<{
    date?: Date
    modelValue?: number | null
  }>(),
  {
    date: undefined,
    modelValue: null,
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', val: number): void
  (e: 'select', val: ShichenItem): void
}>()

// 五不遇时七杀表：日干对应之克身时干（阳克阳、阴克阴）
const WU_BU_YU_MAP: Record<string, string> = {
  甲: '庚',
  乙: '辛',
  丙: '壬',
  丁: '癸',
  戊: '甲',
  己: '乙',
  庚: '丙',
  辛: '丁',
  壬: '戊',
  癸: '己',
}

const SHICHEN_BASE = [
  { name: '子', hours: '23–01', ele: '水', tip: '夜半阳气初萌，胆经当令。宜潜敛安卧，忌喧哗耗神。' },
  { name: '丑', hours: '01–03', ele: '土', tip: '鸡鸣之刻，肝经主事。血归于肝，深卧养神，勿伤心神。' },
  { name: '寅', hours: '03–05', ele: '木', tip: '平旦将明，肺经当令。吐故纳新，迎朝阳清气，练气开府。' },
  { name: '卯', hours: '05–07', ele: '木', tip: '日出扶桑，大肠经旺。饮温甘露，顺调气机，行事从容。' },
  { name: '辰', hours: '07–09', ele: '土', tip: '食时阳充，胃经当令。进热食以充谷气，调和中焦脾土。' },
  { name: '巳', hours: '09–11', ele: '火', tip: '日禺气盛，脾经主事。思虑朗彻，利于商度机密与重器决断。' },
  { name: '午', hours: '11–13', ele: '火', tip: '日中极阳，心经当权。阴气潜生，宜少憩片刻以调平坎离。' },
  { name: '未', hours: '13–15', ele: '土', tip: '日昳偏西，小肠经司。化气受精，神气宜润，勿躁勿怒。' },
  { name: '申', hours: '15–17', ele: '金', tip: '晡时津液，膀胱经行。通利百脉，进甘饮，理政理事大吉。' },
  { name: '酉', hours: '17–19', ele: '金', tip: '日落西山，肾经主藏。收敛精元，宜进清淡，万物入门。' },
  { name: '戌', hours: '19–21', ele: '土', tip: '天地昏黄，心包经旺。静气宁志，喜笑开颜，远纷争之累。' },
  { name: '亥', hours: '21–23', ele: '水', tip: '人定安谧，三焦归位。通达阴阳，宜早息止念，复命归根。' },
]

const nowTs = ref(Date.now())
let timer: number | null = null

onMounted(() => {
  timer = window.setInterval(() => {
    nowTs.value = Date.now()
  }, 30000)
})

onBeforeUnmount(() => {
  if (timer !== null) window.clearInterval(timer)
})

const activeDate = computed(() => props.date ?? new Date(nowTs.value))

function nowIdx(): number {
  const h = new Date(nowTs.value).getHours()
  return Math.floor(((h + 1) % 24) / 2)
}

const manual = ref<number | null>(props.modelValue)

watch(
  () => props.modelValue,
  (val) => {
    if (val !== undefined && val !== null) {
      manual.value = val
    }
  }
)

const activeIdx = computed(() => {
  if (manual.value !== null && manual.value >= 0 && manual.value < 12) {
    return manual.value
  }
  // 若未指定日期且外部无 modelValue，则默认指向此刻时辰
  if (!props.date) {
    return nowIdx()
  }
  return 0
})

// 计算农历与时辰
const shichenList = computed<ShichenItem[]>(() => {
  const d = activeDate.value
  const solar = Solar.fromDate(d)
  const lunar = solar.getLunar()
  const dayGan = lunar.getDayInGanZhi()[0]
  const times = lunar.getTimes() as LunarTimeLike[]

  return SHICHEN_BASE.map((base, i) => {
    // getTimes() 长度通常为 13，寻找对应地支的时段（或直接取索引）
    const tm = times.find((t) => t.getZhiIndex() === i) || times[i]
    const gz = tm ? tm.getGanZhi() : ''
    const tianShen = tm ? tm.getTianShen() : ''
    const tianShenType = tm ? tm.getTianShenType() : '黄道'
    const tianShenLuck = tm ? tm.getTianShenLuck() : '吉'
    const naYin = tm ? tm.getNaYin() : ''
    const chong = tm ? tm.getChongDesc() : ''
    const xi = tm ? tm.getPositionXiDesc() : ''
    const cai = tm ? tm.getPositionCaiDesc() : ''
    const fu = tm ? tm.getPositionFuDesc() : ''
    const yangGui = tm ? tm.getPositionYangGuiDesc() : ''
    const yinGui = tm ? tm.getPositionYinGuiDesc() : ''
    const yi = tm ? tm.getYi() : []
    const ji = tm ? tm.getJi() : []

    const timeGan = gz.charAt(0)
    const isWuBuYu = WU_BU_YU_MAP[dayGan] === timeGan

    return {
      index: i,
      name: base.name,
      hours: base.hours,
      ele: base.ele,
      gz,
      tianShen,
      tianShenType,
      tianShenLuck,
      naYin,
      chong,
      xi,
      cai,
      fu,
      yangGui,
      yinGui,
      yi,
      ji,
      isWuBuYu,
      tip: base.tip,
    }
  })
})

const currentInfo = computed<ShichenItem>(() => {
  return shichenList.value[activeIdx.value] || shichenList.value[0]
})

function sectorAngle(i: number): number {
  return i * 30
}

const dragging = ref(false)

function setFromEvent(e: PointerEvent | MouseEvent): void {
  const el = (e.currentTarget as HTMLElement).closest('.dial-outer') as HTMLElement | null
  if (!el) return
  const r = el.getBoundingClientRect()
  const cx = r.left + r.width / 2
  const cy = r.top + r.height / 2
  const deg = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90
  const norm = ((deg % 360) + 360) % 360
  const chosen = Math.floor((norm + 15) / 30) % 12
  selectIndex(chosen)
}

function selectIndex(i: number): void {
  const prev = activeIdx.value
  manual.value = i
  emit('update:modelValue', i)
  const item = shichenList.value[i]
  if (item) {
    emit('select', item)
  }
  if (prev !== i) {
    sfx.stoneClack(0.06)
    if (item) {
      sfx.pentatonic(item.ele, 0.05)
    }
  }
}

function onDown(e: PointerEvent): void {
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  setFromEvent(e)
  sfx.tick()
}

function onMove(e: PointerEvent): void {
  if (!dragging.value) return
  setFromEvent(e)
}

function onUp(): void {
  if (!dragging.value) return
  dragging.value = false
  sfx.pop()
}

function backToNow(): void {
  manual.value = null
  const cur = nowIdx()
  emit('update:modelValue', cur)
  const item = shichenList.value[cur]
  if (item) {
    emit('select', item)
  }
  sfx.ding()
}

function onKey(e: KeyboardEvent): void {
  if (e.key === 'Home') {
    e.preventDefault()
    backToNow()
    return
  }
  const step =
    e.key === 'ArrowRight' || e.key === 'ArrowDown'
      ? 1
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
        ? -1
        : 0
  if (step === 0) return
  e.preventDefault()
  const next = (activeIdx.value + step + 12) % 12
  selectIndex(next)
}
</script>

<template>
  <div class="ganzhi-clock-instrument" aria-label="十二时辰干支时宪罗盘">
    <div class="clock-head">
      <span class="clock-badge">时宪活钟 · 顺天应人</span>
      <span class="clock-subhint">轻拨指针或点按时辰 · 验看黄黑道与时家神煞</span>
    </div>

    <!-- 罗盘拨盘盘体 -->
    <div class="dial-container">
      <div
        class="dial-outer"
        role="slider"
        tabindex="0"
        aria-label="十二时辰罗盘拨盘"
        :aria-valuenow="activeIdx"
        :aria-valuetext="`${currentInfo.name}时 ${currentInfo.hours}点 ${currentInfo.gz}`"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @keydown="onKey"
      >
        <svg viewBox="0 0 340 340" class="dial-svg">
          <defs>
            <radialGradient id="compass-hub-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="var(--gold)" stop-opacity="0.08" />
              <stop offset="100%" stop-color="transparent" stop-opacity="0" />
            </radialGradient>
          </defs>

          <!-- 环形刻度线 -->
          <circle class="ring-out" cx="170" cy="170" r="160" fill="none" stroke-width="1.2" />
          <circle class="ring-mid" cx="170" cy="170" r="132" fill="none" stroke-dasharray="2 4" stroke-width="0.8" />
          <circle class="ring-in" cx="170" cy="170" r="96" fill="none" stroke-width="0.8" />

          <!-- 十二时辰扇面 -->
          <g v-for="sc in shichenList" :key="sc.name" class="sector-group" @click.stop="selectIndex(sc.index)">
            <!-- 当选扇面薄朱印底 -->
            <path
              v-if="sc.index === activeIdx"
              :d="`M 170 170 L ${170 + 158 * Math.cos(((sectorAngle(sc.index) - 90 - 15) * Math.PI) / 180)} ${170 + 158 * Math.sin(((sectorAngle(sc.index) - 90 - 15) * Math.PI) / 180)} A 158 158 0 0 1 ${170 + 158 * Math.cos(((sectorAngle(sc.index) - 90 + 15) * Math.PI) / 180)} ${170 + 158 * Math.sin(((sectorAngle(sc.index) - 90 + 15) * Math.PI) / 180)} Z`"
              class="active-sector"
            />

            <!-- 时支字（如：子、丑、寅） -->
            <text
              :x="170 + 144 * Math.cos(((sectorAngle(sc.index) - 90) * Math.PI) / 180)"
              :y="170 + 144 * Math.sin(((sectorAngle(sc.index) - 90) * Math.PI) / 180)"
              text-anchor="middle"
              dominant-baseline="central"
              class="zhi-label"
              :class="{
                active: sc.index === activeIdx,
                isYellow: sc.tianShenType === '黄道'
              }"
            >
              {{ sc.name }}
            </text>

            <!-- 黄道十二神（如：青龙、明堂、天牢）外环小注 -->
            <text
              :x="170 + 114 * Math.cos(((sectorAngle(sc.index) - 90) * Math.PI) / 180)"
              :y="170 + 114 * Math.sin(((sectorAngle(sc.index) - 90) * Math.PI) / 180)"
              text-anchor="middle"
              dominant-baseline="central"
              class="tianshen-mini"
              :class="{
                active: sc.index === activeIdx,
                isYellow: sc.tianShenType === '黄道',
                isWu: sc.isWuBuYu
              }"
            >
              {{ sc.tianShen }}
            </text>

            <!-- 黄道吉神金色朱砂点，黑道暗墨小点 -->
            <circle
              :cx="170 + 100 * Math.cos(((sectorAngle(sc.index) - 90) * Math.PI) / 180)"
              :cy="170 + 100 * Math.sin(((sectorAngle(sc.index) - 90) * Math.PI) / 180)"
              :r="sc.tianShenType === '黄道' ? 2.5 : 1.5"
              class="luck-indicator-dot"
              :class="{ isYellow: sc.tianShenType === '黄道', isWu: sc.isWuBuYu }"
            />
          </g>

          <!-- 雕版罗盘旋转指针 -->
          <g class="needle-hand" :style="{ transform: `rotate(${sectorAngle(activeIdx)}deg)` }">
            <line class="needle-stem" x1="170" y1="170" x2="170" y2="44" stroke-width="2.5" />
            <polygon points="170,30 165,48 175,48" class="needle-arrow" />
            <circle class="needle-hub" cx="170" cy="170" r="14" />
          </g>
        </svg>

        <!-- 盘心阴阳鱼归位键 -->
        <button
          class="dial-center-btn"
          title="点击回归即时时辰"
          aria-label="回到当前时辰"
          @click.stop="backToNow"
        >
          ☯
        </button>
      </div>

      <!-- 快速拨时辰微型阶梯 -->
      <div class="shichen-quick-strip">
        <button
          v-for="sc in shichenList"
          :key="sc.name"
          class="sq-btn"
          :class="{
            active: sc.index === activeIdx,
            isYellow: sc.tianShenType === '黄道',
            isWu: sc.isWuBuYu
          }"
          @click="selectIndex(sc.index)"
        >
          <span class="sq-name">{{ sc.name }}</span>
          <span class="sq-luck">{{ sc.tianShenType === '黄道' ? '吉' : '凶' }}</span>
        </button>
      </div>
    </div>

    <!-- 盘下神煞详情透视卡 -->
    <transition name="fade-quick" mode="out-in">
      <div :key="activeIdx" class="shichen-detail-card">
        <!-- 主标与吉凶定性 -->
        <div class="sd-head">
          <div class="sd-title-wrap">
            <h4 class="sd-title">{{ currentInfo.name }}时 · {{ currentInfo.gz }}</h4>
            <span class="sd-range">{{ currentInfo.hours }} 点</span>
            <span class="sd-nayin">纳音 · {{ currentInfo.naYin }}</span>
            <span class="sd-ele">五行 · {{ currentInfo.ele }}</span>
          </div>

          <div class="sd-badge-group">
            <span
              class="sd-luck-tag"
              :class="currentInfo.tianShenType === '黄道' ? 'is-yellow' : 'is-black'"
            >
              {{ currentInfo.tianShen }} · {{ currentInfo.tianShenType }}（{{ currentInfo.tianShenLuck }}）
            </span>
            <span v-if="currentInfo.isWuBuYu" class="sd-wubuyu-tag">
              ⚠️ 五不遇时 · 倾危勿用
            </span>
          </div>
        </div>

        <!-- 九宫吉神方位与冲煞 -->
        <div class="sd-directions-grid">
          <div class="sdd-item">
            <span class="sdd-label">喜神方位</span>
            <strong class="sdd-val">{{ currentInfo.xi || '—' }}</strong>
          </div>
          <div class="sdd-item">
            <span class="sdd-label">财神方位</span>
            <strong class="sdd-val">{{ currentInfo.cai || '—' }}</strong>
          </div>
          <div class="sdd-item">
            <span class="sdd-label">福神方位</span>
            <strong class="sdd-val">{{ currentInfo.fu || '—' }}</strong>
          </div>
          <div class="sdd-item">
            <span class="sdd-label">阳贵 / 阴贵</span>
            <strong class="sdd-val">{{ currentInfo.yangGui || '—' }} / {{ currentInfo.yinGui || '—' }}</strong>
          </div>
          <div class="sdd-item col-span-2">
            <span class="sdd-label">时冲时煞</span>
            <strong class="sdd-val text-chong">{{ currentInfo.chong || '无大冲' }}</strong>
          </div>
        </div>

        <!-- 时辰宜忌与养生妙诀 -->
        <div class="sd-yiji-section">
          <div class="sd-yiji-row">
            <span class="sd-yj-tag yi">宜</span>
            <p class="sd-yj-content">
              {{ currentInfo.yi.length ? currentInfo.yi.slice(0, 8).join('、') : '诸事可行' }}
            </p>
          </div>
          <div class="sd-yiji-row">
            <span class="sd-yj-tag ji">忌</span>
            <p class="sd-yj-content">
              {{ currentInfo.ji.length ? currentInfo.ji.slice(0, 8).join('、') : '无大忌' }}
            </p>
          </div>
        </div>

        <p class="sd-tip">
          <span class="sd-tip-badge">经脉导引</span>
          {{ currentInfo.tip }}
        </p>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.ganzhi-clock-instrument {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-3);
  user-select: none;
  width: 100%;
  max-width: 680px;
  margin: 0 auto;
}

.clock-head {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.clock-badge {
  display: inline-block;
  font-size: var(--fs-nano, 10px);
  padding: 2px 10px;
  letter-spacing: 0.18em;
  background: var(--inset);
  border: 1px solid var(--line);
  color: var(--gold);
  border-radius: 2px;
}
.clock-subhint {
  font-size: var(--fs-caption, 12px);
  color: var(--dim);
}

.dial-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
}

.dial-outer {
  position: relative;
  width: 290px;
  height: 290px;
  cursor: grab;
  touch-action: pan-y;
  display: flex;
  align-items: center;
  justify-content: center;
}
.dial-outer:active {
  cursor: grabbing;
}
.dial-outer:focus-visible {
  outline: 1px solid var(--gold);
  outline-offset: 4px;
}

.dial-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.ring-out {
  stroke: var(--line);
}
.ring-mid {
  stroke: var(--line);
  opacity: 0.7;
}
.ring-in {
  stroke: var(--line);
  opacity: 0.9;
}

.sector-group {
  cursor: pointer;
}

.active-sector {
  fill: color-mix(in srgb, var(--gold) 15%, transparent);
  transition: d var(--dur-fast) var(--ease-out);
}

.zhi-label {
  font-family: var(--display);
  font-size: 22px;
  fill: var(--dim);
  transition: fill var(--dur-fast) var(--ease-out), font-size var(--dur-fast) var(--ease-out);
}
.zhi-label.active {
  fill: var(--gold);
  font-size: 28px;
  font-weight: bold;
}
.zhi-label.isYellow {
}

.tianshen-mini {
  font-size: 10px;
  font-family: var(--font-serif);
  fill: var(--sub);
  letter-spacing: 0.05em;
  transition: fill var(--dur-fast) var(--ease-out);
}
.tianshen-mini.active {
  fill: var(--ink);
  font-weight: 600;
}
.tianshen-mini.isYellow {
  fill: var(--gold);
}
.tianshen-mini.isWu {
  fill: #b91c1c;
  font-weight: 700;
}

.luck-indicator-dot {
  fill: var(--sub);
}
.luck-indicator-dot.isYellow {
  fill: var(--gold);
}
.luck-indicator-dot.isWu {
  fill: #b91c1c;
}

.needle-hand {
  transform-origin: 170px 170px;
  transition: transform var(--dur-med) var(--ease-out);
}
.needle-stem {
  stroke: var(--gold);
}
.needle-arrow {
  fill: var(--gold);
}
.needle-hub {
  fill: var(--gold);
}

.dial-center-btn {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 62px;
  height: 62px;
  border-radius: 50%;
  border: 1px solid var(--line);
  background: var(--panel-2);
  color: var(--gold);
  font-size: 26px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
  box-shadow: inset 0 0 8px rgba(0, 0, 0, 0.04);
}
.dial-center-btn:hover {
  border-color: var(--gold);
  background: var(--panel-3);
}

/* 快速时辰阶梯 */
.shichen-quick-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px;
  max-width: 480px;
  width: 100%;
}
.sq-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4px 8px;
  border: 1px solid var(--line);
  background: var(--panel-2);
  border-radius: 2px;
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.sq-btn:hover {
  border-color: var(--gold);
}
.sq-btn.active {
  background: var(--gold);
  border-color: var(--gold);
  color: #ffffff;
}
.sq-btn.active .sq-luck {
  color: #ffffff;
  opacity: 0.85;
}
.sq-name {
  font-size: 13px;
  font-family: var(--display);
}
.sq-luck {
  font-size: 9px;
  color: var(--dim);
}
.sq-btn.isYellow .sq-luck {
  color: var(--gold);
}
.sq-btn.isWu {
  border-color: #f87171;
}

/* 详情卡片 */
.shichen-detail-card {
  width: 100%;
  background: var(--panel-2);
  border: 1px solid var(--line);
  padding: var(--sp-3) var(--sp-4);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  text-align: left;
}

.sd-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: var(--sp-2);
  border-bottom: 1px dashed var(--line);
  padding-bottom: var(--sp-2);
}

.sd-title-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px;
}
.sd-title {
  font-family: var(--display);
  font-size: 18px;
  margin: 0;
  color: var(--ink);
}
.sd-range,
.sd-nayin,
.sd-ele {
  font-size: 12px;
  color: var(--dim);
}

.sd-badge-group {
  display: flex;
  gap: 6px;
  align-items: center;
}
.sd-luck-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 2px;
  font-weight: 500;
}
.sd-luck-tag.is-yellow {
  background: color-mix(in srgb, var(--gold) 15%, transparent);
  color: var(--gold);
  border: 1px solid var(--gold);
}
.sd-luck-tag.is-black {
  background: var(--inset);
  color: var(--sub);
  border: 1px solid var(--line);
}
.sd-wubuyu-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 2px;
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #f87171;
  font-weight: 600;
}

/* 九宫吉方网格 */
.sd-directions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 8px;
}
.sdd-item {
  background: var(--inset);
  border: 1px solid var(--line);
  padding: 6px 10px;
  border-radius: 2px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.sdd-item.col-span-2 {
  grid-column: span 2;
}
.sdd-label {
  font-size: 10px;
  color: var(--dim);
  letter-spacing: 0.05em;
}
.sdd-val {
  font-size: 13px;
  color: var(--ink);
}
.text-chong {
  color: #b45309;
}

/* 宜忌条目 */
.sd-yiji-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.sd-yiji-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.sd-yj-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 2px;
  font-weight: bold;
  flex-shrink: 0;
}
.sd-yj-tag.yi {
  background: color-mix(in srgb, var(--gold) 18%, transparent);
  color: var(--gold);
}
.sd-yj-tag.ji {
  background: var(--inset);
  color: var(--sub);
  border: 1px solid var(--line);
}
.sd-yj-content {
  margin: 0;
  font-size: 12px;
  color: var(--sub);
  line-height: 1.5;
}

.sd-tip {
  margin: 0;
  font-size: 12px;
  color: var(--dim);
  line-height: 1.6;
  border-top: 1px dashed var(--line);
  padding-top: 8px;
}
.sd-tip-badge {
  display: inline-block;
  font-size: 10px;
  padding: 1px 5px;
  border: 1px solid var(--line);
  margin-right: 6px;
  color: var(--gold);
  border-radius: 2px;
}

/* 切换动效 */
.fade-quick-enter-active {
  transition: opacity 0.2s ease-out;
}
.fade-quick-enter-from {
  opacity: 0;
}
.fade-quick-leave-active {
  display: none;
}

@media (max-width: 600px) {
  .dial-outer {
    width: 260px;
    height: 260px;
  }
  .sdd-item.col-span-2 {
    grid-column: span 1;
  }
}
</style>
