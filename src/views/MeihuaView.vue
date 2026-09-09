<script setup lang="ts">
/** 梅花易数 · v3「朱墨刻本」
   v2 这一页是全站动画最密的地方：结果卡整体 card-in 上浮，两个卦宫
   trig-pop 从 scale(0.6) 弹出（cubic-bezier(0.34,1.56,0.64,1) 明显回弹），
   卦符再 sym-spin 转 180°，断语和每条解说各自按 --i 排队淡入，右上角那枚
   「动」字还挂着 1.4s 一闪的红色光晕；卦宫是 14px 圆角 + 160deg 渐变面，
   悬停上抬 4px 并歪 1°。断语条按吉/小凶/凶换三种边色底色（青绿/琥珀/浅红）。
   v3：卦宫＝直角纸片，悬停只换朱边；「动」＝一枚朱印（朱底纸字），不闪；
   断语一律朱线起头，吉凶靠字面；所有 --i 排队入场连同 keyframes 一起删掉。 */
import { computed, ref } from 'vue'
import { Lunar } from 'lunar-javascript'
import { chartText, fromNumbers, timeChart, TRIG_SYMBOL, TRIG_DESC, TRIG_WUXING, type MeihuaChart } from '../lib/meihua'
import { addRecord } from '../lib/records'
import { sfx } from '../lib/sfx'
import SectionCard from '../components/SectionCard.vue'
import PlumBlossomOracle from '../components/PlumBlossomOracle.vue'
import MeihuaGlyphOracle from '../components/MeihuaGlyphOracle.vue'
import MeihuaTiYongBench from '../components/MeihuaTiYongBench.vue'
import MeihuaDivinationStudio from '../components/MeihuaDivinationStudio.vue'
import type { GlyphAnalysis } from '../lib/meihuaGlyph'

const mode = ref<'time' | 'number' | 'spontaneous' | 'plum' | 'glyph' | 'sound'>('plum')
const numA = ref('')
const numB = ref('')

// 观梅摇落起卦状态
const plumChart = ref<MeihuaChart | null>(null)
function onPlumOracle(c: MeihuaChart, details: { n1: number; n2: number; mv: number }): void {
  plumChart.value = c
  movingLineOverride.value = null
  revealed.value = true
  addRecord({
    kind: 'meihua',
    title: `观梅占 · ${c.upperName}${c.lowerName} 动${c.movingLine}（落瓣 ${details.n1}/${details.n2}）`,
    detail: c.verdict.level,
  })
}

// 邵雍字占起卦状态
const glyphChart = ref<MeihuaChart | null>(null)
const glyphMeta = ref<{ formula: string; method: string; glyphA: GlyphAnalysis; glyphB?: GlyphAnalysis } | null>(null)
function onGlyphOracle(c: MeihuaChart, meta: { glyphA: GlyphAnalysis; glyphB?: GlyphAnalysis; formula: string; method: string }): void {
  glyphChart.value = c
  glyphMeta.value = meta
  movingLineOverride.value = null
  revealed.value = true
  addRecord({
    kind: 'meihua',
    title: `邵雍字占 · 「${meta.glyphA.char}${meta.glyphB ? meta.glyphB.char : ''}」起 ${c.upperName}${c.lowerName} 动${c.movingLine}`,
    detail: `${meta.method} · ${c.verdict.level}`,
  })
}

// 声音叩击起卦状态
const soundChart = ref<MeihuaChart | null>(null)
function onSoundOracle(c: MeihuaChart): void {
  soundChart.value = c
  movingLineOverride.value = null
  revealed.value = true
  addRecord({
    kind: 'meihua',
    title: `声音物数占 · ${c.upperName}${c.lowerName} 动${c.movingLine}`,
    detail: c.verdict.level,
  })
}

// 触机起卦状态
const touchPoints = ref<Array<{ x: number; y: number; time: number }>>([])
const spontChart = ref<MeihuaChart | null>(null)
const movingLineOverride = ref<number | null>(null)

const nowParts = computed(() => {
  const l = Lunar.fromDate(new Date())
  return {
    yearZhiNum: '子丑寅卯辰巳午未申酉戌亥'.indexOf(l.getYearZhi()) + 1,
    month: Math.abs(l.getMonth()),
    day: l.getDay(),
    hourZhiNum: '子丑寅卯辰巳午未申酉戌亥'.indexOf(l.getTimeZhi()) + 1,
    label: `${l.getYearInGanZhi()}年 农历${Math.abs(l.getMonth())}月${l.getDay()}日 ${l.getTimeZhi()}时`,
  }
})

function onTouchOracle(e: MouseEvent): void {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = Math.round(e.clientX - rect.left)
  const y = Math.round(e.clientY - rect.top)
  sfx.sealStamp(0.04)
  if (touchPoints.value.length >= 2) {
    touchPoints.value = [{ x, y, time: performance.now() }]
    spontChart.value = null
    return
  }
  touchPoints.value.push({ x, y, time: performance.now() })
  if (touchPoints.value.length === 2) {
    const [p1, p2] = touchPoints.value
    const dt = Math.abs(p2!.time - p1!.time)
    const dist = Math.hypot(p2!.x - p1!.x, p2!.y - p1!.y)
    const up = ((Math.floor(p1!.x + p1!.y + dt) % 8) + 8) % 8 + 1
    const low = ((Math.floor(p2!.x + p2!.y + dist) % 8) + 8) % 8 + 1
    const mv = (((up + low - 1) % 6) + 6) % 6 + 1
    movingLineOverride.value = null
    spontChart.value = fromNumbers(up, low, mv)
    revealed.value = true
    sfx.gong()
  }
}

const baseChart = computed<MeihuaChart | null>(() => {
  if (mode.value === 'glyph') {
    return glyphChart.value
  }
  if (mode.value === 'plum') {
    return plumChart.value
  }
  if (mode.value === 'sound') {
    return soundChart.value
  }
  if (mode.value === 'spontaneous') {
    return spontChart.value
  }
  if (mode.value === 'time') {
    return timeChart(nowParts.value)
  }
  const a = Number(numA.value)
  const b = Number(numB.value)
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null
  return numberChartSafe(a, b)
})

const chart = computed<MeihuaChart | null>(() => {
  const c = baseChart.value
  if (!c) return null
  if (movingLineOverride.value === null || movingLineOverride.value === c.movingLine) {
    return c
  }
  // 重新计算动爻重设后的体用与变卦
  const order = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤']
  const upIdx = order.indexOf(c.upperName) + 1
  const lowIdx = order.indexOf(c.lowerName) + 1
  return fromNumbers(upIdx, lowIdx, movingLineOverride.value)
})

function setMovingLine(linePos: number): void {
  movingLineOverride.value = linePos
  sfx.woodClack(0.06)
}

function numberChartSafe(a: number, b: number): MeihuaChart {
  const ia = Math.floor(Math.abs(a))
  const ib = Math.floor(Math.abs(b))
  const mv = (((ia + ib - 1) % 6) + 6) % 6 + 1
  return fromNumbers((((ia - 1) % 8) + 8) % 8 + 1, (((ib - 1) % 8) + 8) % 8 + 1, mv)
}

/** 获取卦象各爻阴阳 (bits: 1为阳，0为阴) */
function getGuaBits(name: string): number[] {
  const table: Record<string, number[]> = {
    乾: [1, 1, 1], 兑: [1, 1, 0], 离: [1, 0, 1], 震: [1, 0, 0],
    巽: [0, 1, 1], 坎: [0, 1, 0], 艮: [0, 0, 1], 坤: [0, 0, 0],
  }
  return table[name] ?? [1, 1, 1]
}

const hexagramLines = computed(() => {
  const c = chart.value
  if (!c) return []
  const lowBits = getGuaBits(c.lowerName)
  const upBits = getGuaBits(c.upperName)
  const allBits = [...lowBits, ...upBits] // 1..6 自下而上
  return allBits.map((bit, idx) => {
    const pos = idx + 1
    const isUpper = pos > 3
    const isMoving = pos === c.movingLine
    const isTi = isUpper ? c.tiName === c.upperName : c.tiName === c.lowerName
    return {
      pos,
      bit,
      isMoving,
      role: isTi ? '体' : '用',
      name: ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'][idx]!,
    }
  })
})

const texts = computed(() => (chart.value ? chartText(chart.value) : []))

const revealed = ref(false)
let lastRecordedKey = ''
function reroll(): void {
  movingLineOverride.value = null
  sfx.ding()
  revealed.value = false
  window.setTimeout(() => {
    revealed.value = true
  }, 30)
  const c = chart.value
  if (!c) return
  const key = `${c.upperName}${c.lowerName}${c.movingLine}`
  if (key === lastRecordedKey) return
  lastRecordedKey = key
  addRecord({
    kind: 'meihua',
    title: `梅花 · ${c.upperName}${c.lowerName} 动${c.movingLine}`,
    detail: c.verdict.level,
  })
}

function scrollToWorkbench(id: string): void {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    sfx.flip(0.06)
  }
}
</script>

<template>
  <main class="page">
    <h1>梅花心易 · 先天象数</h1>
    <p class="sub">
      《梅花易数》为北宋康节邵雍先生所传心易绝学。心易者，无所执着，物物皆可成卦：凡动静之机、草木之色、飞禽鸣叫、时序轮转、笔墨析字，皆能法象天地而通鬼神之德。
      <br />研习提纲：可入<a href="#/memory">八卦象数</a>溯考乾坤震巽坎离艮兑之本象，或入<a href="#/shuzi">河洛数理</a>推求九宫太极之机变。
    </p>

    <SectionCard>
      <div class="tabs">
        <button :class="{ active: mode === 'plum' }" @click="mode = 'plum'; sfx.blip()">
          🌸 观梅数雀 · 摇落花瓣
        </button>
        <button :class="{ active: mode === 'glyph' }" @click="mode = 'glyph'; sfx.blip()">
          📜 邵雍测字 · 濡墨触机
        </button>
        <button :class="{ active: mode === 'sound' }" @click="mode = 'sound'; sfx.blip()">
          🔔 声音物数 · 击磬起卦
        </button>
        <button :class="{ active: mode === 'spontaneous' }" @click="mode = 'spontaneous'; sfx.blip()">🎯 触机感应 · 灵机双叩</button>
        <button :class="{ active: mode === 'time' }" @click="mode = 'time'; sfx.blip()">⏳ 年月日时 · 岁律起卦</button>
        <button :class="{ active: mode === 'number' }" @click="mode = 'number'; sfx.blip()">🔢 随心报数 · 先天数理</button>
      </div>

      <PlumBlossomOracle
        v-if="mode === 'plum'"
        :hour-zhi-num="nowParts.hourZhiNum"
        :hour-zhi-name="'子丑寅卯辰巳午未申酉戌亥'[nowParts.hourZhiNum - 1] ?? '申'"
        @oracle="onPlumOracle"
      />

      <MeihuaGlyphOracle
        v-else-if="mode === 'glyph'"
        @oracle="onGlyphOracle"
      />

      <MeihuaDivinationStudio
        v-else-if="mode === 'sound'"
        @chart-generated="onSoundOracle"
      />

      <div v-else-if="mode === 'time'" class="time-info">
        <span class="tag gold">{{ nowParts.label }}</span>
        <p class="note">年支数 + 月 + 日 除八为上卦；再加时辰数除八为下卦；总数除六定动爻。</p>
      </div>

      <div v-else-if="mode === 'number'" class="num-form">
        <div>
          <label>第一个数（任意正整数）</label>
          <input v-model="numA" inputmode="numeric" placeholder="比如 3" />
        </div>
        <div>
          <label>第二个数</label>
          <input v-model="numB" inputmode="numeric" placeholder="比如 7" />
        </div>
      </div>

      <div v-else-if="mode === 'spontaneous'" class="spont-box">
        <p class="note">「举头触目皆为卦」——在下方古砚方台内随心点击两次，以微秒时空坐标感应起卦：</p>
        <div class="touch-stage" @click="onTouchOracle">
          <div v-if="touchPoints.length === 0" class="touch-hint">
            <span>点按此处 · 触落第一机（成天数）</span>
          </div>
          <div v-else-if="touchPoints.length === 1" class="touch-hint">
            <span>已成天机 · 再点一处（成地数定动爻）</span>
          </div>
          <div
            v-for="(pt, idx) in touchPoints"
            :key="idx"
            class="touch-dot"
            :style="{ left: pt.x + 'px', top: pt.y + 'px' }"
          >
            <i></i>
            <small>{{ idx === 0 ? '一触·天' : '二触·地' }}</small>
          </div>
        </div>
      </div>

      <button v-if="mode !== 'spontaneous' && mode !== 'plum' && mode !== 'glyph' && mode !== 'sound'" class="go-btn" :disabled="!chart" @click="reroll">☰ 诚意起卦 · 参研天机</button>
    </SectionCard>

    <template v-if="revealed && chart">
      <!-- 梅花心易三大重器快捷导引栏 -->
      <nav class="meihua-quick-dock" aria-label="梅花机括快捷导引">
        <span class="dock-label font-mono">梅花机括直达：</span>
        <button class="dock-btn" @click="scrollToWorkbench('mh-hexagram')">
          <span class="dock-icon">✦</span> 动爻变卦交互
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('mh-verdict')">
          <span class="dock-icon">★</span> 断语与互变卦象
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('mh-tiyong')">
          <span class="dock-icon">⚖</span> 体用生克象数沙盘
        </button>
      </nav>

      <SectionCard>
        <!-- 若为测字起卦，展示测字机变专条 -->
        <div v-if="glyphMeta && mode === 'glyph'" class="glyph-result-banner">
          <div class="grb-header">
            <span class="grb-badge">邵康节字占秘鉴</span>
            <strong class="grb-method">{{ glyphMeta.method }}</strong>
          </div>
          <p class="grb-formula"><strong>象数拆解：</strong>{{ glyphMeta.formula }}</p>
          <p class="grb-omen"><strong>字象辞铭：</strong>{{ glyphMeta.glyphA.omen }}</p>
        </div>

        <div class="trig-row">
          <div class="trig upper">
            <span class="sym">{{ TRIG_SYMBOL[chart.upperName] }}</span>
            <b>{{ chart.upperName }}</b>
            <i>{{ TRIG_DESC[chart.upperName] }}</i>
            <em>{{ TRIG_WUXING[chart.upperName] }}</em>
            <u v-if="chart.movingLine > 3">动</u>
          </div>
          <div class="vs">上<br />下</div>
          <div class="trig lower">
            <span class="sym">{{ TRIG_SYMBOL[chart.lowerName] }}</span>
            <b>{{ chart.lowerName }}</b>
            <i>{{ TRIG_DESC[chart.lowerName] }}</i>
            <em>{{ TRIG_WUXING[chart.lowerName] }}</em>
            <u v-if="chart.movingLine <= 3">动</u>
          </div>
        </div>

        <!-- 体用生克对照条 -->
        <div class="tiyong-strip">
          <div class="ty-box ti">
            <span class="ty-label">体卦（我 · 静）</span>
            <b class="ty-val">{{ chart.tiName }}（{{ TRIG_WUXING[chart.tiName] }}）</b>
          </div>
          <div class="ty-relation">
            <span class="rel-badge" :data-l="chart.verdict.level">{{ chart.verdict.level }}</span>
            <span class="rel-text">体{{ TRIG_WUXING[chart.tiName] }} · 用{{ TRIG_WUXING[chart.yongName] }}</span>
          </div>
          <div class="ty-box yong">
            <span class="ty-label">用卦（事 · 动）</span>
            <b class="ty-val">{{ chart.yongName }}（{{ TRIG_WUXING[chart.yongName] }}）</b>
          </div>
        </div>

        <!-- 六爻卦画与动爻点变交互 -->
        <div id="mh-hexagram" class="hexagram-interactive">
          <div class="hex-cap">
            <span>本卦六爻卦画 · 点按任意爻线可直接重设发动漫爻</span>
            <span v-if="movingLineOverride" class="tag gold">已手动变爻：第{{ movingLineOverride }}爻</span>
          </div>
          <div class="hex-lines">
            <div
              v-for="l in [...hexagramLines].reverse()"
              :key="l.pos"
              class="hex-row"
              :class="{ moving: l.isMoving, ti: l.role === '体', yong: l.role === '用' }"
              role="button"
              tabindex="0"
              :title="`第${l.pos}爻（${l.role}）：点击设为动爻`"
              @click="setMovingLine(l.pos)"
              @keydown.enter="setMovingLine(l.pos)"
            >
              <span class="l-pos">{{ l.name }}</span>
              <span class="l-role" :class="l.role === '体' ? 'role-ti' : 'role-yong'">【{{ l.role }}】</span>
              <div class="yao-bar" :class="{ yang: l.bit === 1 }">
                <i></i>
                <i v-if="l.bit === 0"></i>
              </div>
              <span v-if="l.isMoving" class="moving-tag">○ 动变</span>
            </div>
          </div>
        </div>

        <div id="mh-verdict">
          <div class="verdict" :data-level="chart.verdict.level">
            {{ chart.verdict.level }} —— {{ chart.verdict.text }}
          </div>

          <ul class="explain">
            <li v-for="(t, i) in texts" :key="i">{{ t }}</li>
          </ul>

          <div class="related">
            <span class="tag">互卦 {{ chart.huUpper }}{{ chart.huLower }}</span>
            <span class="tag gold">变卦 {{ chart.changedUpper }}{{ chart.changedLower }}</span>
          </div>
        </div>
      </SectionCard>

      <!-- 邵雍梅花心易 · 体用生克与三维象数交变沙盘 -->
      <div id="mh-tiyong">
        <MeihuaTiYongBench :chart="chart" />
      </div>
    </template>
  </main>
</template>

<style scoped>
.meihua-quick-dock {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
  padding: 8px 12px;
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  margin-bottom: var(--sp-3);
}
.meihua-quick-dock .dock-label {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--dim, #78716c);
}
.meihua-quick-dock .dock-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  font-size: 0.82rem;
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  cursor: pointer;
  color: var(--fg, #1c1917);
  transition: all 0.15s ease;
}
.meihua-quick-dock .dock-btn:hover {
  border-color: var(--gold, #b45309);
  color: var(--gold, #b45309);
}
.meihua-quick-dock .dock-icon {
  color: var(--gold, #b45309);
}

.tabs { display: flex; gap: var(--sp-2); flex-wrap: wrap; margin-bottom: var(--sp-4); }
/* 起卦方式＝两枚方章，选中转朱（同小六壬的 .m-btn） */
.tabs button {
  background: transparent; border-color: var(--line); color: var(--fg);
  font-weight: 400; padding: 6px var(--sp-3);
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.tabs button:hover { border-color: var(--gold); color: var(--gold); background: transparent; }
.tabs button.active {
  border-color: var(--gold); color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}

.time-info { margin-bottom: var(--sp-2); }

.num-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 220px)); gap: var(--sp-3); margin-bottom: var(--sp-2); }

.go-btn { margin-top: var(--sp-4); width: 100%; padding: var(--sp-3); font-size: var(--fs-body); }

.trig-row { display: flex; align-items: stretch; justify-content: center; gap: var(--sp-6); margin-bottom: var(--sp-5); }
.vs { display: flex; align-items: center; color: var(--dim); font-size: var(--fs-note); text-align: center; line-height: var(--lh-loose); }
/* 卦宫＝一张直角纸片。原来 14px 圆角 + 160deg 渐变面，
   trig-pop 从 scale(0.6) 回弹入场，悬停上抬 4px 并歪 1° */
.trig {
  position: relative;
  min-width: 130px;
  text-align: center;
  padding: var(--sp-5) var(--sp-4);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.trig:hover { border-color: var(--gold); background: var(--panel-3); }
/* 卦符：原来还要 sym-spin 转 180° 进场 */
.trig .sym { display: block; font-size: var(--fs-h1); color: var(--gold); line-height: var(--lh-tight); }
.trig b { display: block; font-family: var(--display); font-size: var(--fs-h2); margin-top: 4px; }
.trig i { display: block; font-style: normal; font-size: var(--fs-note); color: var(--dim); margin-top: 3px; }
.trig em {
  display: inline-block; font-style: normal; font-size: var(--fs-note);
  margin-top: 6px; padding: 1px var(--sp-2); border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line); color: var(--dim); letter-spacing: var(--ls-cap);
}
/* 「动」＝一枚朱印：朱底纸字、直角。原来是红胶囊 + 1.4s 一闪的红光晕 */
.trig u {
  position: absolute; top: 6px; right: 6px;
  text-decoration: none;
  font-family: var(--display);
  font-size: var(--fs-note);
  letter-spacing: var(--ls-cap);
  color: var(--inset);
  background: var(--gold);
  padding: 1px 7px;
  border-radius: var(--r-sm);
}

/* 触机起卦台 */
.spont-box { margin-bottom: var(--sp-2); }
.touch-stage {
  position: relative;
  width: 100%;
  height: 180px;
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  margin-top: var(--sp-2);
  cursor: crosshair;
  overflow: hidden;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: border-color var(--dur-fast) var(--ease-out);
}
.touch-stage:hover { border-color: var(--gold); }
.touch-hint {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
  letter-spacing: 0.08em;
  pointer-events: none;
}
.touch-dot {
  position: absolute;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
}
.touch-dot i {
  display: block;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--gold);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--gold) 25%, transparent);
}
.touch-dot small {
  margin-top: 4px;
  font-family: var(--display);
  font-size: 11px;
  color: var(--gold);
  white-space: nowrap;
}

/* 体用生克条 */
.tiyong-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  margin-bottom: var(--sp-4);
}
.ty-box { display: flex; flex-direction: column; }
.ty-label { font-size: var(--fs-note); color: var(--dim); }
.ty-val { font-family: var(--display); font-size: var(--fs-body); color: var(--fg); margin-top: 2px; }
.ty-relation { text-align: center; }
.rel-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: var(--r-sm);
  background: var(--panel);
  border: var(--rule-hair) solid var(--gold);
  color: var(--gold);
  font-family: var(--display);
  font-size: var(--fs-sub);
  margin-bottom: 2px;
}
.rel-text { display: block; font-size: var(--fs-note); color: var(--dim); }

/* 六爻立体卦画交互 */
.hexagram-interactive {
  margin-bottom: var(--sp-4);
  padding: var(--sp-3) var(--sp-4);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
}
.hex-cap {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: var(--fs-note);
  color: var(--dim);
  margin-bottom: var(--sp-3);
}
.hex-lines {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.hex-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: 4px 8px;
  background: var(--inset);
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}
.hex-row:hover { background: color-mix(in srgb, var(--gold) 10%, var(--inset)); }
.hex-row.moving {
  border-left: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}
.l-pos { width: 3.2em; font-size: var(--fs-note); color: var(--dim); }
.l-role { font-size: var(--fs-note); width: 3.2em; }
.role-ti { color: var(--fg); }
.role-yong { color: var(--gold); font-weight: 500; }
.yao-bar {
  flex: 1;
  max-width: 160px;
  display: inline-flex;
  gap: 8px;
  align-items: center;
  height: 10px;
}
.yao-bar i {
  display: block;
  width: 100%;
  height: 8px;
  border-radius: var(--r-sm);
  background: var(--fg);
}
.yao-bar:not(.yang) i { width: calc(50% - 4px); }
.hex-row.moving .yao-bar i { background: var(--gold); }
.moving-tag {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--gold);
  margin-left: auto;
}

/* 断语条：一律朱线起头。原来吉/小凶/凶各换一套边色底色（青绿/琥珀/浅红），
   六套纸墨换皮时那三个色一动不动——吉凶两个字自己会说话，不必再上色。 */
.verdict {
  padding: var(--sp-3) var(--sp-4);
  border-radius: var(--r-sm);
  border-left: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
  font-family: var(--display);
  line-height: var(--lh-loose);
  font-size: var(--fs-body);
}

.explain { list-style: none; margin-top: var(--sp-4); }
/* 每条解说原来按 --i 排队 phrase-in 从左边滑进来 */
.explain li {
  position: relative;
  padding: var(--sp-2) 0 var(--sp-2) var(--sp-4);
  line-height: var(--lh-loose);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.explain li::before { content: '·'; position: absolute; left: 4px; color: var(--gold); font-weight: 700; }

.related { margin-top: var(--sp-3); display: flex; gap: var(--sp-2); flex-wrap: wrap; }

.glyph-result-banner {
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
  border: 1px solid color-mix(in srgb, var(--gold) 25%, transparent);
  border-left: var(--rule-head) solid var(--gold);
  padding: 12px 16px;
  margin-bottom: 20px;
}
.glyph-result-banner .grb-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}
.glyph-result-banner .grb-badge {
  font-size: 11px;
  color: var(--gold);
  border: 1px solid var(--gold);
  padding: 1px 5px;
  font-family: var(--display);
}
.glyph-result-banner .grb-method {
  font-size: 14px;
  color: var(--fg);
}
.glyph-result-banner p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--fg-sub);
  line-height: 1.6;
}
.glyph-result-banner .grb-omen {
  color: var(--fg);
  font-style: italic;
}

@media (prefers-reduced-motion: reduce) {
  .tabs button, .trig, .hex-row { transition: none; }
}

@media (max-width: 560px) {
  .trig-row { gap: var(--sp-2); }
  .trig { min-width: 108px; padding: var(--sp-4) var(--sp-2); }
  .tiyong-strip { flex-direction: column; text-align: center; gap: var(--sp-2); }
  .yao-bar { max-width: 120px; }
}
</style>
