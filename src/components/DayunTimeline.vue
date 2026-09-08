<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Lunar } from 'lunar-javascript'
import type { DayunItem } from '../lib/engine'
import { sfx } from '../lib/sfx'
import { GANHE, ZHIHE, CHONG } from '../lib/constants'

const props = withDefaults(
  defineProps<{
    items: DayunItem[]
    activeIndex?: number | null
    birthYear?: number
    pillars?: [string, string, string, string]
  }>(),
  {
    activeIndex: null,
    birthYear: 2002,
    pillars: () => ['壬午', '庚戌', '甲子', '己巳'],
  },
)

const emit = defineEmits<{ pick: [i: number | null] }>()
const shown = ref(false)
const active = ref<number | null>(null)
let showTimer = 0

onMounted(() => {
  showTimer = window.setTimeout(() => (shown.value = true), 200)
})
onBeforeUnmount(() => window.clearTimeout(showTimer))

/** 与三维山河图双向联动：点山峰定位到那十年；三维侧取消（null）也同步清掉高亮 */
watch(() => props.activeIndex, (i) => {
  active.value = typeof i === 'number' && i >= 0 ? i : null
})

/** 顺/平/逆 三档：靛=顺、土黄=平、朱=逆 */
function colorOf(fin: number): string {
  return fin >= 0.6 ? 'var(--teal)' : fin >= 0.3 ? 'var(--amber)' : 'var(--red)'
}

function pick(i: number): void {
  active.value = active.value === i ? null : i
  emit('pick', active.value)
  sfx.blip()
}

/* ================= 0~100 岁大运流年飞梭 ================= */
const currentAge = computed(() => {
  const by = props.birthYear || 2002
  const nowYear = new Date().getFullYear()
  const a = nowYear - by + 1
  return Math.min(100, Math.max(1, a))
})

const sliderAge = ref<number>(25)

onMounted(() => {
  sliderAge.value = currentAge.value
})

const sliderYear = computed(() => {
  const by = props.birthYear || 2002
  return by + sliderAge.value - 1
})

const liunianGz = computed(() => {
  try {
    const l = Lunar.fromYmd(sliderYear.value, 6, 1)
    return l.getYearInGanZhi()
  } catch {
    return '甲子'
  }
})

// 解析大运起止年份
interface DayunSpan {
  item: DayunItem
  index: number
  startAge: number
  endAge: number
}

const dayunSpans = computed<DayunSpan[]>(() => {
  return props.items.map((it, idx) => {
    const m = it.window.match(/(\d+)\s*[-~至]\s*(\d+)/)
    if (m) {
      return {
        item: it,
        index: idx,
        startAge: parseInt(m[1]!, 10),
        endAge: parseInt(m[2]!, 10),
      }
    }
    return {
      item: it,
      index: idx,
      startAge: idx * 10 + 3,
      endAge: idx * 10 + 12,
    }
  })
})

// 当前滑块岁数对应的大运
const matchedDayunSpan = computed<DayunSpan | null>(() => {
  const age = sliderAge.value
  const found = dayunSpans.value.find((s) => age >= s.startAge && age <= s.endAge)
  if (found) return found
  if (dayunSpans.value.length && age < (dayunSpans.value[0]?.startAge ?? 0)) {
    return null // 童限/早运未起
  }
  return dayunSpans.value[dayunSpans.value.length - 1] || null
})

// 滑块滑动时的音效节流
let lastTickTime = 0
function onSliderInput(): void {
  const now = Date.now()
  if (now - lastTickTime > 60) {
    sfx.tick()
    lastTickTime = now
  }
}

function setAge(a: number): void {
  sliderAge.value = a
  sfx.flip(0.04)
}

// 分析当年流年干支对原局与大运的冲克交感
interface ShuttleAffinity {
  title: string
  tags: Array<{ text: string; type: 'gold' | 'red' | 'teal' }>
  desc: string
  score: number
}

const shuttleAnalysis = computed<ShuttleAffinity>(() => {
  const age = sliderAge.value
  const year = sliderYear.value
  const ln = liunianGz.value
  const lnStem = ln[0] || '甲'
  const lnBranch = ln[1] || '子'

  const ps = props.pillars || ['壬午', '庚戌', '甲子', '己巳']
  const yearP = ps[0] || '壬午'
  const monthP = ps[1] || '庚戌'
  const dayP = ps[2] || '甲子'

  const dayStem = dayP[0] || '甲'
  const dayBranch = dayP[1] || '子'
  const monthBranch = monthP[1] || '戌'

  const span = matchedDayunSpan.value
  const dyGz = span ? span.item.gz : '—'
  const dyFin = span ? span.item.fin : 0.5

  const tags: Array<{ text: string; type: 'gold' | 'red' | 'teal' }> = []
  let scoreDelta = 0
  const notes: string[] = []

  // 1. 岁运并临
  if (span && ln === dyGz) {
    tags.push({ text: '岁运并临', type: 'gold' })
    scoreDelta += 5
    notes.push(`《三命通会》云：“岁运并临，灾祥并至，独阳不生，独阴不长。”逢此年气机激荡，多有重大人生转折或家运变迁，若行喜用则发祥显达。`)
  }

  // 2. 岁运相冲
  if (span) {
    const dyBranch = dyGz[1] || ''
    const isBranchChong = CHONG.some((p) => (p[0] === lnBranch && p[1] === dyBranch) || (p[0] === dyBranch && p[1] === lnBranch))
    if (isBranchChong) {
      tags.push({ text: '岁运相冲', type: 'red' })
      scoreDelta -= 12
      notes.push(`流年【${ln}】与行运【${dyGz}】地支对冲，主环境动荡，劳碌奔波，宜以守为攻。`)
    }
  }

  // 3. 太岁合身 (流年天干与日主合)
  if (GANHE[lnStem] === dayStem) {
    tags.push({ text: '太岁合身', type: 'teal' })
    scoreDelta += 12
    notes.push(`流年天干【${lnStem}】与日主【${dayStem}】天干有情相合，得长辈引荐与贵人匡扶，人际与事业合聚顺遂。`)
  }

  // 4. 冲犯配偶宫 (流年冲日支)
  const isDayChong = CHONG.some((p) => (p[0] === lnBranch && p[1] === dayBranch) || (p[0] === dayBranch && p[1] === lnBranch))
  if (isDayChong) {
    tags.push({ text: '冲动配偶宫', type: 'red' })
    scoreDelta -= 10
    notes.push(`流年【${lnBranch}】冲日支配偶宫【${dayBranch}】，“地战急如火”，此年感情起伏、居所变动或外出奔忙频繁。`)
  }

  // 5. 冲犯月令提纲 (流年冲月令)
  const isMonthChong = CHONG.some((p) => (p[0] === lnBranch && p[1] === monthBranch) || (p[0] === monthBranch && p[1] === lnBranch))
  if (isMonthChong) {
    tags.push({ text: '冲提纲月令', type: 'red' })
    scoreDelta -= 8
    notes.push(`流年冲克生月提纲，提纲乃命格枢机，此年宜守稳心性，不宜大动干戈或盲目投资。`)
  }

  // 6. 地支相合 (流年与日支六合)
  const isDayHe = ZHIHE.some((p) => (p[0] === lnBranch && p[1] === dayBranch) || (p[0] === dayBranch && p[1] === lnBranch))
  if (isDayHe) {
    tags.push({ text: '日支逢合', type: 'teal' })
    scoreDelta += 8
    notes.push(`流年【${lnBranch}】与日支【${dayBranch}】暗合有情，内气祥和，得意外之助。`)
  }

  // 7. 本命年 / 伏吟
  if (lnBranch === yearP[1]) {
    tags.push({ text: '值太岁本命', type: 'gold' })
    notes.push(`流年值生肖本命年，太岁当值，多主心思敏锐多思，凡事审慎则无虞。`)
  }

  // 基础分计算
  const baseScore = Math.round(dyFin * 70 + 20)
  const finalScore = Math.min(98, Math.max(15, baseScore + scoreDelta))

  if (tags.length === 0) {
    tags.push({ text: '平顺推行', type: 'teal' })
    notes.push(`此年岁运平和，无剧烈刑冲破害，循序渐进，宜按部就班积累资粮。`)
  }

  return {
    title: `${year} 年（虚岁 ${age} 岁）· 【${ln}】流年`,
    tags,
    desc: notes.join(' '),
    score: finalScore,
  }
})
</script>

<template>
  <div class="tl-wrap">
    <!-- 1. 原十步大运时间轴 -->
    <div class="tl-line"></div>
    <div class="tl-scroll">
      <div
        v-for="(dy, i) in props.items" :key="i"
        class="tl-node" :class="{ on: shown, sel: active === i }"
        :style="{ transitionDelay: `${i * 90}ms` }"
        role="button" tabindex="0"
        @click="pick(i)"
        @keydown.enter.prevent="pick(i)"
        @keydown.space.prevent="pick(i)"
      >
        <div class="gz" :style="{ color: colorOf(dy.fin) }">{{ dy.gz }}</div>
        <div class="win">{{ dy.window }}</div>
        <div class="dot" :style="{ borderColor: colorOf(dy.fin) }">
          <i :style="{ background: colorOf(dy.fin), height: `${Math.round(dy.fin * 100)}%` }"></i>
        </div>
        <div class="fin">{{ dy.fin.toFixed(2) }}</div>
      </div>
    </div>

    <transition name="pop">
      <div v-if="active !== null && props.items[active]" class="detail">
        {{ props.items[active]!.gz }} 大运 · {{ props.items[active]!.window }} ·
        亲和度 {{ props.items[active]!.fin.toFixed(2) }}，
        {{ props.items[active]!.fin >= 0.6 ? '顺风行舟，宜进取开拓' : props.items[active]!.fin >= 0.3 ? '平缓守成，稳中求进' : '逆水寒滩，宜守不宜攻' }}
      </div>
    </transition>

    <!-- 2. 大运流年时光轴飞梭 (0~100岁连续滑动飞梭) -->
    <div class="shuttle-box" aria-label="大运流年时光轴飞梭">
      <div class="shuttle-header">
        <div class="sh-left">
          <span class="sh-badge">岁运飞梭</span>
          <h3 class="sh-title">大运流年时光轴 · 0~100岁实时冲克推演</h3>
        </div>
        <div class="sh-current">
          <span class="font-mono text-sm font-bold text-[#8c2d19]">
            {{ sliderAge }} 岁（{{ sliderYear }}年）
          </span>
          <span class="sh-meta">
            流年【{{ liunianGz }}】× 大运【{{ matchedDayunSpan?.item.gz || '童限' }}】
          </span>
        </div>
      </div>

      <!-- 快速年龄跳转纽扣 -->
      <div class="shuttle-anchors">
        <button class="anchor-btn" :class="{ on: sliderAge === 18 }" @click="setAge(18)">18岁 弱冠</button>
        <button class="anchor-btn" :class="{ on: sliderAge === 30 }" @click="setAge(30)">30岁 而立</button>
        <button class="anchor-btn" :class="{ on: sliderAge === 40 }" @click="setAge(40)">40岁 不惑</button>
        <button class="anchor-btn" :class="{ on: sliderAge === 50 }" @click="setAge(50)">50岁 知命</button>
        <button class="anchor-btn" :class="{ on: sliderAge === 60 }" @click="setAge(60)">60岁 花甲</button>
        <button class="anchor-btn" :class="{ on: sliderAge === 70 }" @click="setAge(70)">70岁 古稀</button>
        <button class="anchor-btn hot" @click="setAge(currentAge)">今·{{ currentAge }}岁</button>
      </div>

      <!-- 滑动导轨 -->
      <div class="shuttle-slider-wrap">
        <input
          v-model.number="sliderAge"
          type="range"
          min="1"
          max="100"
          step="1"
          class="shuttle-slider"
          @input="onSliderInput"
        />
        <div class="slider-marks">
          <span>1岁</span>
          <span>20岁</span>
          <span>40岁</span>
          <span>60岁</span>
          <span>80岁</span>
          <span>100岁</span>
        </div>
      </div>

      <!-- 岁运实时冲克断语与起伏气象卡 -->
      <div class="shuttle-card">
        <div class="sc-head">
          <div class="sc-tags">
            <span
              v-for="t in shuttleAnalysis.tags"
              :key="t.text"
              class="sc-tag"
              :class="t.type"
            >{{ t.text }}</span>
          </div>
          <div class="sc-score">
            <span class="sc-score-lbl">岁运气象：</span>
            <b class="font-mono font-bold text-base" :style="{ color: colorOf(shuttleAnalysis.score / 100) }">
              {{ shuttleAnalysis.score }} 分
            </b>
          </div>
        </div>
        <p class="sc-desc">{{ shuttleAnalysis.desc }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tl-wrap { position: relative; }
.tl-scroll { display: flex; gap: 4px; overflow-x: auto; padding: 6px 2px 10px; scrollbar-width: thin; }
.tl-node {
  min-width: 74px;
  text-align: center;
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity var(--dur-med) var(--ease-out),
    transform var(--dur-med) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out);
  cursor: pointer;
  border-radius: var(--r-sm);
  padding: 8px 4px;
}
.tl-node:hover { background: var(--panel-2); }
.tl-node:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: -2px; }
.tl-node.sel {
  background: color-mix(in srgb, var(--gold) 8%, transparent);
  outline: var(--rule-hair) solid var(--gold);
}
.tl-node.on { opacity: 1; transform: none; }
.tl-line { position: absolute; left: 0; right: 0; top: 58px; height: var(--rule-hair); background: var(--line); }
.gz { font-family: var(--display); font-size: var(--fs-body); font-weight: 700; }
.win, .fin {
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--fs-note);
  color: var(--dim);
}
.win { margin: 3px 0 7px; }
.dot {
  width: 14px; height: 40px;
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  margin: 0 auto 6px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
  background: var(--bar-bg);
}
.dot > i { display: block; width: 100%; transition: height 1s var(--ease-out); }

.detail {
  margin-top: 10px;
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r-sm);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-head) solid var(--teal);
  font-size: var(--fs-sub);
  line-height: var(--lh-body);
  color: var(--fg);
}

/* ================= 飞梭推演控制台 ================= */
.shuttle-box {
  margin-top: 16px;
  padding: 14px;
  background: var(--panel-2, #fbf9f4);
  border: 1px solid var(--line, rgba(43, 38, 31, 0.15));
  border-radius: var(--r-sm, 6px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
}

.shuttle-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.sh-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sh-badge {
  font-size: 11px;
  padding: 2px 6px;
  background: #8c2d19;
  color: #f7f4eb;
  border-radius: 2px;
  font-family: var(--serif, serif);
  letter-spacing: 0.05em;
}

.sh-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--fg, #2b261f);
}

.sh-current {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.sh-meta {
  font-size: 11px;
  color: var(--dim, #6e6557);
}

.shuttle-anchors {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.anchor-btn {
  padding: 3px 8px;
  font-size: 11px;
  background: var(--bg, #f4efe4);
  border: 1px solid var(--line, rgba(43, 38, 31, 0.18));
  border-radius: 3px;
  color: var(--fg, #2b261f);
  cursor: pointer;
  transition: all 0.15s;
}

.anchor-btn:hover {
  background: var(--panel, #e8e2d4);
}

.anchor-btn.on {
  background: #8c2d19;
  color: #fff;
  border-color: #8c2d19;
}

.anchor-btn.hot {
  border-color: #b8860b;
  color: #8c6508;
}

.shuttle-slider-wrap {
  margin: 10px 0 14px;
}

.shuttle-slider {
  width: 100%;
  height: 6px;
  border-radius: 3px;
  background: var(--line, #ddd);
  outline: none;
  cursor: pointer;
  accent-color: #8c2d19;
}

.slider-marks {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  font-family: var(--mono, monospace);
  color: var(--dim, #777);
  margin-top: 4px;
}

.shuttle-card {
  background: var(--bg, #fff);
  border: 1px dashed var(--line, rgba(43, 38, 31, 0.2));
  border-radius: 4px;
  padding: 10px 12px;
}

.sc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  flex-wrap: wrap;
  gap: 6px;
}

.sc-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.sc-tag {
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 3px;
}

.sc-tag.gold {
  background: rgba(184, 134, 11, 0.15);
  color: #8c6508;
  border: 1px solid #b8860b;
}

.sc-tag.red {
  background: rgba(184, 54, 43, 0.15);
  color: #8c2b22;
  border: 1px solid #b8362b;
}

.sc-tag.teal {
  background: rgba(46, 125, 90, 0.15);
  color: #1e5a40;
  border: 1px solid #2e7d5a;
}

.sc-score {
  font-size: 12px;
  color: var(--dim, #555);
}

.sc-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--fg, #333);
}

.pop-enter-active { transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out); }
.pop-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(6px); }
</style>
