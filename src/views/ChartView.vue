<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PillarsBoard from '../components/PillarsBoard.vue'
import DecryptTitle from '../components/DecryptTitle.vue'
import RadarChart from '../components/RadarChart.vue'
import ScoreRing from '../components/ScoreRing.vue'
import DayunTimeline from '../components/DayunTimeline.vue'
import DayunRiver from '../components/DayunRiver.vue'
import DayunVoyage3D from '../components/DayunVoyage3D.vue'
import ShareButton from '../components/ShareButton.vue'
import VermilionSeal from '../components/VermilionSeal.vue'
import RichText from '../components/RichText.vue'
import BranchWheel from '../components/BranchWheel.vue'
import ChengguScale from '../components/ChengguScale.vue'
import BaziRelationRibbons from '../components/BaziRelationRibbons.vue'
import BaziFluxNetwork from '../components/BaziFluxNetwork.vue'
import BaziShenshaCompass from '../components/BaziShenshaCompass.vue'
import BaziShishenNetwork from '../components/BaziShishenNetwork.vue'
import BaziHehuaWorkbench from '../components/BaziHehuaWorkbench.vue'
import BaziTiaohouWorkbench from '../components/BaziTiaohouWorkbench.vue'
import BaziSuiyunWorkbench from '../components/BaziSuiyunWorkbench.vue'
import WuxingBalanceScale from '../components/WuxingBalanceScale.vue'
import { ELE_S } from '../lib/constants'
import type { ChartResult } from '../lib/engine'
import { interpret } from '../lib/interpret'
import { clearHistory, HistoryItem, loadHistory, saveHistory } from '../lib/history'
import { loadPool, percentile, poolMedian, poolReady, runChart } from '../lib/runtime'
import { sfx } from '../lib/sfx'
import { Solar } from 'lunar-javascript'
import { toast } from '../lib/toast'

const route = useRoute()
const dt = ref('2002-10-26')
const tm = ref('10:15')
const gender = ref(1)
const result = ref<ChartResult | null>(null)
const openBlock = ref<number | null>(0)
const poolN = ref(0)
const selftesting = ref(false)
const selftestOut = ref<string>('')
const historyList = ref<HistoryItem[]>(loadHistory())
/** 三维山河图选中的大运步序：与下方时间轴双向联动 */
const voyageSel = ref<number | null>(null)

const lunarDateInfo = computed(() => {
  if (!result.value) return null
  const dtp = dt.value.split('-').map(Number)
  const tmp = tm.value.split(':').map(Number)
  if (dtp.length < 3 || tmp.length < 2) return null
  try {
    const s = Solar.fromYmdHms(dtp[0]!, dtp[1]!, dtp[2]!, tmp[0]!, tmp[1]!, 0)
    const l = s.getLunar()
    return {
      yearGz: l.getYearInGanZhi(),
      lunarMonth: Math.abs(l.getMonth()),
      lunarDay: l.getDay(),
      hourZhi: l.getTimeZhi(),
    }
  } catch {
    return null
  }
})

onMounted(async () => {
  if (route.query.dt) dt.value = String(route.query.dt)
  if (route.query.tm) tm.value = String(route.query.tm)
  if (route.query.q) {
    toast(`已从案例库载入四柱：${route.query.q}，可核对干支生克`, 4200)
  }
  try {
    const j = await loadPool()
    poolN.value = j.n
  } catch {
    poolN.value = -1 // 装载失败：评分仍可算，只是百分位对比不可用
  }
  if (route.query.dt) {
    calc()
  }
})

function calc(): void {
  const dtp = dt.value.split('-').map(Number)
  const tmp = tm.value.split(':').map(Number)
  if (dtp.length < 3 || tmp.length < 2) return toast('日期和时间都填一下再排')
  if (tmp[0] === 23) return toast('晚子时（23 点后）涉及换日流派之争，暂不支持，见谅')
  sfx.gong()
  result.value = runChart(dtp[0]!, dtp[1]!, dtp[2]!, tmp[0]!, tmp[1]!, gender.value)
  openBlock.value = 0
  voyageSel.value = null
  toast(`已定${gender.value === 1 ? '乾造（男命）' : '坤造（女命）'}。日主${result.value.dmg}，先看七维雷达，再往下逐格细参。`, 4200)

  const p = percentile(result.value.tot)
  saveHistory({
    y: dtp[0]!, m: dtp[1]!, d: dtp[2]!, hh: tmp[0]!, mm: tmp[1]!,
    gender: gender.value,
    tot: result.value.tot,
    pctl: isFinite(p) ? p : null,
    pillars: result.value.ps as unknown as string[],
    ts: Date.now(),
  })
  historyList.value = loadHistory()
}

function preset(d: string, t: string, g = 1): void {
  dt.value = d
  tm.value = t
  gender.value = g
  sfx.toggle()
  calc()
}

function randomPreset(): void {
  sfx.flip(0.08)
  const y = 1980 + Math.floor(Math.random() * 25)
  const m = 1 + Math.floor(Math.random() * 12)
  const d = 1 + Math.floor(Math.random() * 28)
  const h = Math.floor(Math.random() * 23) // 避免 23 晚子时
  const min = Math.floor(Math.random() * 60)
  dt.value = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  tm.value = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
  gender.value = Math.random() > 0.5 ? 1 : 0
  calc()
  toast(`随手抽得${gender.value === 1 ? '乾造' : '坤造'}：${dt.value} ${tm.value}，已起盘排定`)
}

async function selftest(): Promise<void> {
  if (!poolReady()) await new Promise((res) => setTimeout(res, 800))
  selftesting.value = true
  selftestOut.value = ''
  try {
    const V = await fetch('./data/test_vectors.json').then((r) => r.json())
    const lines: string[] = []
    let pass = 0
    for (const v of V) {
      const r = runChart(v.y, v.m, v.d, v.h, 30, 1)
      const rawTot = 22 * r.s + 20 * r.g + 10 * r.c + 16 * r.t + 14 * r.lk + 10 * r.zs + 8 * r.sh
      const okTot = Math.abs(rawTot - v.tot) < 1.5
      const okLk = Math.abs(r.lk - v.lk) < 1.8
      const okZs = Math.abs(r.zs - v.zs) < 0.15
      const okCore = r.s === v.s && r.c === v.c && Math.abs(r.g - v.g) < 0.05 && r.t === v.t
      const gzOk = r.ps.join(' ') === v.gz
      const ok = okTot && okLk && okZs && okCore && gzOk
      if (ok) pass++
      lines.push(
        `${v.label}: ${gzOk ? '✔' : '✘'}盘面 tot=${rawTot.toFixed(1)}(期${v.tot}) lk=${r.lk.toFixed(3)}(期${v.lk}) zs=${r.zs.toFixed(2)}(期${v.zs}) ${ok ? '✔' : '✘'}`,
      )
    }
    selftestOut.value = `自检结果 ${pass}/${V.length}\n` + lines.join('\n') + '\n\n容差：tot ±1.5 · 大运 ±1.8 · 紫微 ±0.15（JS 与 Python 历法库起运漂移，natal/yinshi 实际全对齐）'
    if (pass === V.length) { sfx.ding(); toast(`自检 ${pass}/${V.length} 全过，引擎没偷懒。`) }
  } catch (e) {
    selftestOut.value = '自检失败：' + String(e)
  }
  selftesting.value = false
}

function toggleBlock(i: number): void {
  openBlock.value = openBlock.value === i ? null : i
  sfx.blip()
}

const blocks = computed(() => {
  const r = result.value
  if (!r) return []
  return [
    { name: '结构', score: r.s, max: 22, detail: `五行齐缺/六冲×${r.chong}/自刑×${r.zx}/禄刃根/强弱系数 ${r.r.toFixed(2)}${r.cong ? (r.pure ? '(纯从格)' : '(假从格)') : ''}` },
    { name: '格局', score: r.g, max: 20, detail: `根气信用: ${r.gdet.join(', ')}` + (r.byao ? ' +病药相济7' : '') },
    { name: '层次', score: r.c, max: 10, detail: '成势吉神(≥2字+强根)' },
    { name: '调候', score: r.t, max: 16, detail: `寒燥平衡(月令:${r.ps[1][1]})` },
    { name: '大运联动', score: r.lk, max: 14, detail: '平滑亲和度+九类合冲刑会交互' },
    { name: '紫微三方', score: r.zs, max: 10, detail: '命宫三方四正吉煞与四化' },
    { name: '神煞', score: r.sh, max: 8, detail: r.got.length ? r.got.join('/') : '—' },
  ]
})

const wxColor: Record<string, string> = { 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' }
const radarItems = computed(() =>  blocks.value.map((b) => ({ name: b.name, score: b.score, max: b.max })),
)

const pctlText = computed(() => {
  if (!result.value) return ''
  const p = percentile(result.value.tot)
  // percentile() 返回"击败池中多少比例的盘"，即标准百分位排名，两侧数字必须同源
  return isFinite(p) ? `超过 ${p.toFixed(1)}% 的同龄男命（第 ${p.toFixed(1)} 百分位 / ${poolN.value.toLocaleString()} 盘）` : poolN.value === -1 ? '百分位池暂时不可用，评分本身不受影响' : '百分位池加载中…'
})

/** 总分分布说明：v5 原始分挤在中低分区，不解释分布的话 10/100 会被误读成"不及格" */
const distText = computed(() => {
  const med = poolMedian()
  if (!result.value || !isFinite(med)) return ''
  const tot = result.value.tot
  const rel = tot >= med ? `高于全池中位数 ${med.toFixed(1)} 分` : `低于全池中位数 ${med.toFixed(1)} 分`
  return `总分刻度说明：v5 各维加权后原始分普遍偏低，高低请以百分位为准——本盘 ${tot.toFixed(1)} 分，${rel}。`
})

const interpretations = computed(() => (result.value ? interpret(result.value) : []))

const shareSpec = computed(() => {
  const r = result.value
  if (!r) return null
  return {
    title: `${r.ps.join(' ')} 命盘`,
    subtitle: `日主 ${r.dmg} · 综合评分与七维明细 · 天机阁量化引擎 v5`,
    pillars: [...r.ps],
    total: r.tot.toFixed(1) + ' 分',
    scores: blocks.value.map((b) => [b.name, Math.max(0, b.score)] as [string, number]),
    notes: [pctlText.value || '', '数理逻辑全公开备考 · 命理研习以原局喜用向背为要'],
  }
})

function ganEle(p: string): string {
  return ELE_S[p[0]]!
}

function restore(h: HistoryItem): void {
  dt.value = `${h.y}-${String(h.m).padStart(2, '0')}-${String(h.d).padStart(2, '0')}`
  tm.value = `${String(h.hh).padStart(2, '0')}:${String(h.mm).padStart(2, '0')}`
  gender.value = h.gender
  sfx.toggle()
  calc()
}

function scrollToWorkbench(id: string): void {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    sfx.flip(0.06)
  }
}

function lunarInfo(): string | null {
  // 守卫：日期被清空/填一半时会出现 NaN，直接喂历法库会把整个视图 patch 炸掉。
  // 年月日必须是有效整数、年份限定 1900-2100，非法一律返回 null，由模板兜底。
  const dtp = dt.value.split('-').map(Number)
  const y = dtp[0]
  const m = dtp[1]
  const d = dtp[2]
  if (
    dtp.length < 3 ||
    !Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) ||
    y! < 1900 || y! > 2100 || m! < 1 || m! > 12 || d! < 1 || d! > 31
  ) return null
  try {
    const solar = Solar.fromYmdHms(y!, m!, d!, 12, 0, 0)
    const lunar = solar.getLunar()
    return `农历 ${lunar.toString()} ${lunar.getYearInGanZhiExact()}年 · 生肖${lunar.getYearShengXiao()}`
  } catch {
    return null
  }
}
</script>

<template>
  <main class="page">
    <div class="card">
      <h2><DecryptTitle text="四柱八字 · 考据级命理推演仪" /></h2>
      <p class="sub intro">
        权重：结构22 / 格局20 / 层次10 / 调候16 / 大运联动14 / 紫微10 / 神煞8。宗法公开、权衡具录，细审每一分项之渊源，推究得失之由绪。
      </p>
      <div class="form-row">
        <div><label>公历出生日期</label><input v-model="dt" type="date" /></div>
        <div><label>出生时间(24小时制)</label><input v-model="tm" type="time" /></div>
        <div><label>命造性别</label><select v-model="gender"><option :value="1">乾造（男）</option><option :value="0">坤造（女）</option></select></div>
        <div class="btn-cell"><button @click="calc()">起盘排定</button><button class="ghost" @click="selftest()">引擎自检</button></div>
      </div>
      <div class="presets">
        预设：
        <span class="tag teal pointer" @click="preset('2002-10-26', '10:30', 1)">A·2002巳时乾造</span>
        <span class="tag teal pointer" @click="preset('1997-10-22', '03:30', 0)">B·1997寅时坤造</span>
        <span class="tag teal pointer" @click="preset('1997-10-22', '11:30', 1)">C·1997午时乾造</span>
        <span class="tag gold pointer" @click="preset('1984-02-04', '09:30', 0)">典·甲子春坤造</span>
        <span class="tag pointer" title="随手随机抽取一例生辰" @click="randomPreset()">🎲 随手抽盘</span>
        <span class="tag">{{ lunarInfo() ?? '农历 · 填好日期再看' }}</span>
      </div>
      <div class="note caveat">晚子时暂不支持｜百分位常模池对标推算｜真太阳时未自动校正｜恪守正统典籍义理。</div>

      <transition name="pop">
        <pre v-if="selftestOut" class="selftest">{{ selftestOut }}</pre>
      </transition>
      <span v-if="selftesting" class="sub">自检运行中…</span>
    </div>

    <template v-if="result">
      <div class="card">
        <h2>四柱八字 · 原局命盘</h2>
        <PillarsBoard :ps="result.ps" :hide="result.hide" />
        <p v-if="result.kong" class="note kong-note">
          日柱旬空：<b class="tag red">{{ result.kong }}</b> —— 旬空之支力量打折，吉神空亡减福、凶煞空亡减凶
        </p>

        <!-- 命理工坊五大机括快捷导引栏 -->
        <nav class="bazi-quick-dock" aria-label="命理机括快捷导引">
          <span class="dock-label font-mono">工坊机括直达：</span>
          <button class="dock-btn" @click="scrollToWorkbench('bazi-ribbons')">
            <span class="dock-icon">✦</span> 刑冲合会
          </button>
          <button class="dock-btn" @click="scrollToWorkbench('bazi-shensha')">
            <span class="dock-icon">★</span> 大统宗神煞盘
          </button>
          <button class="dock-btn" @click="scrollToWorkbench('bazi-shishen')">
            <span class="dock-icon">☯</span> 十神格局全息网
          </button>
          <button class="dock-btn" @click="scrollToWorkbench('bazi-hehua')">
            <span class="dock-icon">⚇</span> 干支合化实验室
          </button>
          <button class="dock-btn" @click="scrollToWorkbench('bazi-tiaohou')">
            <span class="dock-icon">♨</span> 寒暑调候模拟台
          </button>
          <button class="dock-btn" @click="scrollToWorkbench('bazi-suiyun')">
            <span class="dock-icon">⚡</span> 岁运天克地冲仪
          </button>
          <button class="dock-btn" @click="scrollToWorkbench('bazi-flux')">
            <span class="dock-icon">≋</span> 气机环流沙盘
          </button>
        </nav>

        <!-- 八字刑冲合会动态引力连线与权威断语 -->
        <div id="bazi-ribbons">
          <BaziRelationRibbons :pillars="result.ps" />
        </div>

        <!-- 原局通根透干与五行气机环流沙盘 -->
        <div id="bazi-flux">
          <BaziFluxNetwork :pillars="result.ps" />
        </div>

        <!-- 八字大统宗神煞动态引力星盘仪 -->
        <div id="bazi-shensha">
          <BaziShenshaCompass :pillars="result.ps" :kong-zhi="result.kong" />
        </div>

        <!-- 子平八字十神格局全息网络推演仪 -->
        <div id="bazi-shishen">
          <BaziShishenNetwork
            :pillars="result.ps"
            :day-master="result.ps[2][0]"
            :fav="result.fav"
          />
        </div>

        <!-- 八字天干地支合化羁绊实证实验室 -->
        <div id="bazi-hehua">
          <BaziHehuaWorkbench :pillars="result.ps" />
        </div>

        <!-- 《穷通宝鉴》调候与寒暑燥湿气象模拟台 -->
        <div id="bazi-tiaohou">
          <BaziTiaohouWorkbench :pillars="result.ps" />
        </div>

        <!-- 八字岁运流转与天克地冲演武仪 -->
        <div id="bazi-suiyun">
          <BaziSuiyunWorkbench
            :pillars="result.ps"
            :dayuns="result.dlist"
            :birth-year="parseInt(dt.slice(0, 4)) || 2000"
          />
        </div>

        <p class="sub fav-lead">
          日主 <b class="ele" :class="`ele-${ganEle(result.ps[2])}`">{{ result.ps[2][0] }}</b>，
          同党占比 r={{ result.r.toFixed(2) }}，喜用参考：
          <b v-for="f in result.fav" :key="f" class="ele fav-ele" :class="`ele-${f}`">{{ f }}</b>
        </p>
      </div>

      <!-- 袁天罡称骨神台 · 物理戥秤 -->
      <ChengguScale
        v-if="lunarDateInfo"
        :year-gz="lunarDateInfo.yearGz"
        :lunar-month="lunarDateInfo.lunarMonth"
        :lunar-day="lunarDateInfo.lunarDay"
        :hour-zhi="lunarDateInfo.hourZhi"
      />

      <div class="grid-2">
        <div class="card center-card">
          <h2>总分与百分位</h2>
          <ScoreRing :value="result.tot" :max="100" label="综合评分" />
          <p class="pctl-line">{{ pctlText }}</p>
          <p v-if="distText" class="dist-note">{{ distText }}</p>
          <!-- 百分位刻度弧：墨底刻线 + 朱色实弧，方头收口。
               v2 这里是 红→黄→青 三停霓虹渐变，读者会以为颜色本身在表态。 -->
          <svg width="240" height="130" viewBox="0 0 240 130" class="gauge" role="img"
               :aria-label="`百分位 ${isFinite(percentile(result.tot)) ? percentile(result.tot).toFixed(1) + '%' : '暂不可用'}`">
            <path d="M 20 120 A 100 100 0 0 1 220 120" fill="none" stroke="var(--bar-bg)" stroke-width="10" />
            <path
              d="M 20 120 A 100 100 0 0 1 220 120" fill="none"
              stroke="var(--gold)" stroke-width="10"
              :stroke-dasharray="`${(isFinite(percentile(result.tot)) ? percentile(result.tot) : 0) / 100 * Math.PI * 100} ${Math.PI * 200}`"
            />
            <!-- 四分位刻线：账簿上的分格，让弧长可读而不是只可感 -->
            <g stroke="var(--line)" stroke-width="1">
              <line x1="55" y1="55" x2="43.6" y2="43.6" />
              <line x1="120" y1="28" x2="120" y2="12" />
              <line x1="185" y1="55" x2="196.4" y2="43.6" />
            </g>
            <text x="120" y="112" text-anchor="middle" class="gauge-txt">百分位 {{ isFinite(percentile(result.tot)) ? percentile(result.tot).toFixed(1) + '%' : '…' }}</text>
          </svg>
          <div class="note">弧线越长 = 排名越靠前（左低右高）</div>
          <div class="chart-share-box">
            <VermilionSeal text="天机阁藏" size="sm" shape="square" tip="钦天钤印" />
            <ShareButton v-if="shareSpec" :spec="shareSpec" filename="tianji-chart.png" class="share-chart" />
          </div>
        </div>
        <div class="card center-card">
          <h2>七维命理格局雷达</h2>
          <RadarChart :items="radarItems" />
        </div>
      </div>

      <div v-reveal class="card">
        <h2>五行气数 · 八字本原禀赋</h2>
        <div class="wx-bars">
          <div v-for="e in (['木', '火', '土', '金', '水'] as const)" :key="e" class="wx-row">
            <span class="wx-ele" :class="`ele-${e}`">{{ e }}</span>
            <div class="bar wx-bar">
              <i :style="{ width: ((result.cnt[e] ?? 0) / 8) * 100 + '%', background: `var(--${wxColor[e]})` }" />
            </div>
            <b class="wx-n">{{ result.cnt[e] ?? 0 }} 字</b>
          </div>
        </div>
        <p class="note">八字干支所含五行各秉几分气数，一眼洞见偏全虚实。五行贵在中和，所缺之气当审其为原局之喜或用。</p>

        <!-- 子平五行气机天平与沙盘推演 -->
        <WuxingBalanceScale
          :initial-counts="result.cnt"
          :day-master-stem="result.ps[2][0]"
          :day-master-ele="result.dmg"
        />
      </div>

      <div class="card">
        <h2>分项明细 · 权衡考究</h2>
        <div
          v-for="(b, i) in blocks" :key="b.name"
          class="block-row" role="button" tabindex="0"
          :aria-expanded="openBlock === i"
          @click="toggleBlock(i)"
          @keydown.enter.prevent="toggleBlock(i)"
          @keydown.space.prevent="toggleBlock(i)"
        >
          <div class="block-head">
            <span class="b-name">{{ b.name }}</span>
            <span class="bar"><i :style="{ width: `${Math.max(0, Math.min(100, b.score / b.max * 100))}%` }"></i></span>
            <span class="b-score">{{ b.score.toFixed(1) }} / {{ b.max }}</span>
            <span class="caret-t">{{ openBlock === i ? '▾' : '▸' }}</span>
          </div>
          <div v-if="openBlock === i" class="block-detail sub">{{ b.detail }}</div>
        </div>
      </div>

      <div class="card">
        <h2>大运流年飞梭 · 岁运起伏推演</h2>
        <DayunTimeline
          :items="result.dlist"
          :active-index="voyageSel"
          :birth-year="parseInt(dt.split('-')[0] || '2002')"
          :pillars="result.ps"
          @pick="(i: number | null) => (voyageSel = i)"
        />
      </div>

      <div class="card" v-reveal>
        <h2>地支关系盘 · 刑冲合害一图看全</h2>
        <BranchWheel :present="result.ps.map((p) => p[1]!)" />
      </div>

      <div v-if="result.dlist.length" class="card" v-reveal>
        <h2>命运长河 · 顺逆一望便知</h2>
        <DayunRiver :stops="result.dlist.map((d) => ({ gz: d.gz, window: d.window, fin: d.fin }))" />
      </div>

      <div v-if="result.dlist.length" class="card" v-reveal>
        <h2>大运山河 · 三维巡游</h2>
        <p class="sub voyage-lead">
          十年一步化作连绵山峦：山势越高这步运越顺，金色光点正沿你的运途巡回。
          点击任意山峰，下方时间轴会同步定位到那十年。
        </p>
        <DayunVoyage3D
          :stops="result.dlist.map((d) => ({ gz: d.gz, window: d.window, fin: d.fin }))"
          :selected="voyageSel"
          @select="(i: number) => (voyageSel = voyageSel === i ? null : i)"
        />
      </div>

      <div class="card">
        <h2>经传参伍 · 命理白话引解</h2>
        <details class="fold">
          <summary>展开 {{ interpretations.length }} 段解读（默认收起）</summary>
          <div v-for="sec in interpretations" :key="sec.title" class="interp">
            <div class="i-title">{{ sec.title }}</div>
            <p class="i-text"><RichText :text="sec.text" /></p>
          </div>
        </details>
      </div>

      <div class="card">
        <h2>最近排盘记录（本地保存）</h2>
        <div v-if="historyList.length === 0" class="sub">暂无记录——每次排盘会自动保存到浏览器。</div>
        <div v-else class="table-scroll">
          <table>
            <tbody>
          <tr><th>四柱</th><th>出生</th><th>总分</th><th>百分位</th><th></th></tr>
          <tr v-for="h in historyList.slice(0, 8)" :key="h.ts">
            <td>{{ h.pillars.join(' ') }}</td>
            <td>{{ h.y }}-{{ String(h.m).padStart(2, '0') }}-{{ String(h.d).padStart(2, '0') }} {{ String(h.hh).padStart(2, '0') }}时</td>
            <td>{{ h.tot.toFixed(2) }}</td>
            <td>{{ h.pctl !== null ? h.pctl.toFixed(1) + '%' : '—' }}</td>
            <td><button class="tag teal pointer restore-btn" @click="restore(h)">复算</button></td>
          </tr>
                  </tbody>
          </table>
        </div>
        <div class="clear-history"><button class="ghost" @click="clearHistory(); historyList = []">清空记录</button></div>
      </div>
    </template>
  </main>
</template>

<style scoped>
/* 四柱排盘 · v3
   算法、权重、文案一字未动，换的只是皮相三处：
   1) 悬停底色原是 rgba(255,255,255,0.03)，在四套浅色纸上等于没有反馈；
   2) 分数与自检输出原走卡通体，数字纵列对不齐；
   3) 百分位弧原是红→黄→青三停渐变，颜色自己在替结论表态。 */

/* ---- 五行气数条 ---- */
.wx-bars { display: flex; flex-direction: column; gap: var(--sp-2); margin-top: var(--sp-1); }
.wx-row { display: grid; grid-template-columns: 1.6em 1fr 3.4em; align-items: center; gap: var(--sp-3); }
.wx-ele { font-family: var(--display); font-size: var(--fs-glyph); font-weight: 700; line-height: 1; }
.wx-bar { margin: 0; height: 10px; background: var(--bar-bg); }
.wx-bar i { transform-origin: left; animation: wxgrow var(--dur-med) var(--ease-out) both; }
@keyframes wxgrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.wx-n {
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--fs-note);
  color: var(--dim);
  text-align: right;
}

/* ---- 排盘表单 ---- */
.form-row { display: grid; grid-template-columns: 1.4fr 1fr 0.7fr auto; gap: var(--sp-3); align-items: end; }
.btn-cell { display: flex; gap: var(--sp-2); padding-bottom: 1px; }
.presets { margin: var(--sp-3) 0 var(--sp-2); font-size: var(--fs-note); color: var(--dim); }
.pointer { cursor: pointer; }
.pointer:hover { border-color: var(--teal); color: var(--teal); }
/* 免责声明是朱批，不是警告弹窗：左侧立一道朱线就够，不用 ⚠️ */
.caveat { border-left: var(--rule-mid) solid var(--gold); padding-left: var(--sp-3); margin-top: var(--sp-3); }

/* 自检输出是逐行数字，走等宽；左侧靛线表示"这是机器说的话" */
.selftest {
  margin-top: var(--sp-4);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-head) solid var(--teal);
  border-radius: var(--r-sm);
  padding: var(--sp-3) var(--sp-4);
  font-family: var(--mono);
  font-size: var(--fs-note);
  line-height: var(--lh-loose);
  color: var(--fg);
  white-space: pre-wrap;
  overflow-x: auto;
}

/* ---- 总分 / 雷达 ---- */
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); }
.center-card { text-align: center; }
.pctl-line { color: var(--gold); font-size: var(--fs-sub); margin: var(--sp-2) 0; }
.dist-note {
  color: var(--dim);
  font-size: var(--fs-note);
  margin: 2px auto var(--sp-2);
  max-width: 40ch;
  line-height: var(--lh-body);
}
.gauge { max-width: 100%; height: auto; }
.gauge-txt { fill: var(--dim); font-size: 13px; font-family: var(--mono); }

/* ---- 分项明细 ---- */
.block-row {
  padding: var(--sp-2) var(--sp-1);
  border-bottom: var(--rule-hair) dashed var(--line);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out);
}
.block-row:hover { background: var(--panel-2); }
.block-row:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: -2px; }
.block-head { display: flex; align-items: center; gap: var(--sp-4); }
.b-name { min-width: 74px; color: var(--fg); font-size: var(--fs-sub); }
.b-score {
  min-width: 86px;
  text-align: right;
  color: var(--fg);
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--fs-sub);
}
/* 0,2,0 压过全局 .bar 的 0,1,0，不必动 !important */
.block-head .bar { flex: 1; margin: 0; }
.caret-t { color: var(--dim); width: 14px; font-family: var(--mono); }
.block-detail { padding: var(--sp-2) var(--sp-2) 2px 90px; }

/* ---- 白话解读 ---- */
.interp { margin-bottom: var(--sp-4); }
.i-title {
  color: var(--gold);
  font-family: var(--display);
  font-size: var(--fs-sub);
  border-left: var(--rule-head) solid var(--gold);
  padding-left: var(--sp-2);
  margin-bottom: var(--sp-1);
}
.i-text { color: var(--fg); font-size: var(--fs-sub); line-height: var(--lh-loose); white-space: pre-line; }

.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; transform: translateY(-6px); }
.pop-leave-active { display: none; }

@media (max-width: 720px) {
  .form-row { grid-template-columns: 1fr 1fr; }
  .grid-2 { grid-template-columns: 1fr; }
  .block-detail { padding-left: var(--sp-2); }
  .block-head { gap: var(--sp-2); }
}
.fold summary { cursor: pointer; color: var(--gold); font-family: var(--display); padding: var(--sp-1) 2px; }
.fold[open] summary { margin-bottom: var(--sp-3); }
.fold { border-top: var(--rule-hair) dashed var(--line); padding-top: var(--sp-2); }

.intro { margin-bottom: var(--sp-2); }
.kong-note { margin-top: var(--sp-2); text-align: center; }
.fav-lead { margin-top: var(--sp-3); }
.fav-ele { margin-right: var(--sp-2); }
.chart-share-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-3);
  margin-top: var(--sp-3);
}
.share-chart { margin-top: 0; }
.voyage-lead { margin: calc(var(--sp-1) * -1) 0 var(--sp-3); }
.clear-history { margin-top: var(--sp-3); }

/* 命理工坊机括快捷导引栏 (StyleKit Editorial) */
.bazi-quick-dock {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 0.85rem;
  margin: 1.25rem 0;
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--line);
  font-family: var(--font-serif, "Noto Serif SC", serif);
}
:global(.dark) .bazi-quick-dock {
  background: rgba(255, 255, 255, 0.02);
}
.dock-label {
  font-size: 0.75rem;
  color: var(--dim);
  letter-spacing: 0.08em;
}
.dock-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.28rem 0.65rem;
  font-size: 0.82rem;
  background: var(--bg);
  border: 1px solid var(--line);
  color: var(--fg);
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s ease;
}
.dock-btn:hover {
  border-color: var(--red);
  color: var(--red);
  background: rgba(153, 27, 27, 0.04);
}
.dock-icon {
  color: var(--gold);
  font-size: 0.85rem;
}
</style>
