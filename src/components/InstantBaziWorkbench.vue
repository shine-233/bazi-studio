<template>
  <div class="instant-bazi-workbench" aria-label="命理天工即时起盘测算台">
    <!-- 头部横额 -->
    <div class="ibw-header">
      <div class="ibw-title-wrap">
        <span class="ibw-seal">天机</span>
        <div>
          <h2 class="ibw-title">命理天工 · 即时起盘台</h2>
          <p class="ibw-sub">子平八字 × 紫微斗数 · 首屏秒级排盘 · 每一分皆可溯源</p>
        </div>
      </div>

      <!-- 快速切换与辅助 -->
      <div class="ibw-quick-actions">
        <button class="ibw-action-btn hot" @click="nowPreset">
          ⚡ 当前时辰一键起局
        </button>
        <button class="ibw-action-btn" @click="randomPreset">
          🎲 随机吉造
        </button>
      </div>
    </div>

    <!-- 输入操作区 -->
    <div class="ibw-input-bar">
      <div class="input-group">
        <label for="ibw-dt">公历出生日期</label>
        <input id="ibw-dt" v-model="dt" type="date" class="ibw-input" />
      </div>

      <div class="input-group">
        <label for="ibw-tm">出生时辰</label>
        <input id="ibw-tm" v-model="tm" type="time" class="ibw-input" />
      </div>

      <div class="input-group">
        <label>命造性别</label>
        <div class="gender-toggle" role="radiogroup">
          <button
            type="button"
            class="gt-btn"
            :class="{ active: gender === 1 }"
            @click="gender = 1; sfx.toggle()"
          >乾造 (男)</button>
          <button
            type="button"
            class="gt-btn"
            :class="{ active: gender === 0 }"
            @click="gender = 0; sfx.toggle()"
          >坤造 (女)</button>
        </div>
      </div>

      <div class="input-submit-wrap">
        <button class="calc-btn" @click="calculateChart">
          <span>排盘定乾坤</span>
          <i class="calc-arrow">→</i>
        </button>
      </div>
    </div>

    <!-- 盘面展开区 (首屏原地秒级展开，无需跳转页面) -->
    <transition name="expand">
      <div v-if="chart" class="ibw-result-panel">
        <!-- 顶部简纲总览卡片 -->
        <div class="result-summary-bar">
          <div class="rs-item">
            <span class="rs-k">农历干支</span>
            <span class="rs-v font-bold">{{ lunarInfo }}</span>
          </div>
          <div class="rs-item">
            <span class="rs-k">日主天元</span>
            <span class="rs-v font-bold text-[#8c2d19]">{{ dayMasterDesc }}</span>
          </div>
          <div class="rs-item">
            <span class="rs-k">格局定性</span>
            <span class="rs-v font-bold">{{ chart.gdet[0] || '建禄格' }}</span>
          </div>
          <div class="rs-item">
            <span class="rs-k">身强身弱</span>
            <span class="rs-v font-bold" :class="strengthClass">{{ strengthText }}</span>
          </div>
        </div>

        <!-- 1. 四柱干支大字排布 -->
        <div class="pillars-display-grid">
          <div
            v-for="(pillar, pi) in pillarDisplayList"
            :key="pi"
            class="pillar-card"
            :class="{ 'day-pillar': pi === 2 }"
          >
            <div class="pc-name">{{ pillar.label }}</div>
            <div class="pc-god">{{ pillar.stemGod }}</div>
            <div class="pc-stem" :style="{ color: pillar.stemColor }">{{ pillar.stem }}</div>
            <div class="pc-branch" :style="{ color: pillar.branchColor }">{{ pillar.branch }}</div>
            <div class="pc-hidden">
              <span v-for="h in pillar.hidden" :key="h">{{ h }}</span>
            </div>
            <div class="pc-nayin">{{ pillar.nayin }}</div>
          </div>
        </div>

        <!-- 2. 干支刑冲合会动态引力交互系统 -->
        <BaziRelationRibbons :pillars="chart.ps" />

        <!-- 3. 身强身弱能量量化标尺与喜用神 -->
        <div class="energy-fav-grid">
          <!-- 身强身弱能量条 -->
          <div class="energy-card">
            <div class="ec-head">
              <span class="ec-title">日主身旺身弱能量比</span>
              <span class="font-mono text-sm font-bold text-[#8c2d19]">{{ (chart.r * 100).toFixed(1) }}%</span>
            </div>
            <div class="meter-track">
              <div
                class="meter-fill"
                :style="{ width: `${Math.min(100, Math.max(10, chart.r * 100))}%` }"
              ></div>
              <div class="meter-mid-pin" title="平衡中和基准线 (50%)"></div>
            </div>
            <div class="meter-legend">
              <span>0% 极弱(从格)</span>
              <span>中和 50%</span>
              <span>100% 极旺</span>
            </div>
            <p class="ec-comment">{{ strengthComment }}</p>
          </div>

          <!-- 喜用神定性格局 -->
          <div class="fav-card">
            <div class="fc-head">
              <span class="fc-title">喜用五行与药神</span>
              <span class="fc-badge">子平正法</span>
            </div>
            <div class="fav-tags">
              <div class="fav-group">
                <span class="fg-lbl">喜用:</span>
                <span v-for="f in chart.fav" :key="f" class="ft-tag fav">{{ f }}</span>
              </div>
              <div class="fav-group">
                <span class="fg-lbl">忌神:</span>
                <span v-for="j in tabooElements" :key="j" class="ft-tag taboo">{{ j }}</span>
              </div>
            </div>
            <p class="fc-note">
              {{ chart.byao ? '此造病重得药，运行喜神之方必发祥显贵。' : '气机流通顺遂，循喜用方位与时节顺势而为。' }}
            </p>
          </div>
        </div>

        <!-- 4. 五行气机分布柱状图与动态天平推演沙盘 -->
        <div class="wuxing-balance-card">
          <div class="wbc-head">
            <span class="wbc-title">原局气数与天平推演</span>
            <div class="wbc-tabs">
              <button
                class="wbc-tab"
                :class="{ on: wuxingMode === 'bars' }"
                @click="wuxingMode = 'bars'; sfx.tick()"
              >原局气数柱</button>
              <button
                class="wbc-tab"
                :class="{ on: wuxingMode === 'scale' }"
                @click="wuxingMode = 'scale'; sfx.tick()"
              >⚖️ 五行动态天平</button>
            </div>
          </div>

          <div v-if="wuxingMode === 'bars'" class="wbc-bars">
            <div
              v-for="e in ['木', '火', '土', '金', '水'] as const"
              :key="e"
              class="wbc-col"
            >
              <span class="bar-count font-mono">{{ chart.cnt[e] }}</span>
              <div class="bar-track">
                <div
                  class="bar-fill"
                  :style="{
                    height: `${(chart.cnt[e] / 8) * 100}%`,
                    backgroundColor: getEleColor(e)
                  }"
                ></div>
              </div>
              <span class="bar-name">{{ e }}</span>
            </div>
          </div>

          <!-- 子平五行动态天平 -->
          <WuxingBalanceScale
            v-else
            :initial-counts="chart.cnt"
            :day-master-stem="chart.ps[2][0]"
            :day-master-ele="chart.dmg"
          />
        </div>

        <!-- 5. 直通全盘深度分析行动栏 -->
        <div class="deep-dive-bar">
          <button class="deep-btn primary" @click="goToBaziDetail">
            <span>进入「八字全盘精批」查看大运流年与七维评分 →</span>
          </button>
          <button class="deep-btn" @click="goToZiweiDetail">
            <span>同步起「紫微斗数十二宫」全盘 →</span>
          </button>
          <button class="deep-btn ghost" @click="goToAlmanac">
            <span>今日干支择吉 →</span>
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Solar } from 'lunar-javascript'
import { runChart } from '../lib/runtime'
import type { ChartResult } from '../lib/engine'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { ELE_S, ELE_B, NAYIN_OF } from '../lib/constants'
import type { Element } from '../lib/constants'
import BaziRelationRibbons from './BaziRelationRibbons.vue'
import WuxingBalanceScale from './WuxingBalanceScale.vue'

const router = useRouter()

const dt = ref('2002-10-26')
const tm = ref('10:15')
const gender = ref(1) // 1: 乾造, 0: 坤造
const chart = ref<ChartResult | null>(null)
const wuxingMode = ref<'bars' | 'scale'>('bars')

function getEleColor(e: Element): string {
  const map: Record<Element, string> = {
    木: '#3f6b48',
    火: '#b8362b',
    土: '#8a6528',
    金: '#5c6470',
    水: '#2a5a78'
  }
  return map[e] || '#8c2d19'
}

function calculateChart(): void {
  const dtp = dt.value.split('-').map(Number)
  const tmp = tm.value.split(':').map(Number)
  if (dtp.length < 3 || tmp.length < 2) return toast('请完整输入出生公历年月日时')
  if (tmp[0] === 23) return toast('晚子时（23点后）涉换日流派之争，暂按夜子时论')

  sfx.gong()
  chart.value = runChart(dtp[0]!, dtp[1]!, dtp[2]!, tmp[0]!, tmp[1]!, gender.value)
  toast(`起盘完成。日主为【${chart.value.dmg}】，已展开原局推演与喜用定性`, 3500)
}

function nowPreset(): void {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')

  dt.value = `${y}-${m}-${day}`
  tm.value = `${hh}:${mm}`
  sfx.sealStamp(0.08)
  calculateChart()
}

function randomPreset(): void {
  sfx.flip(0.06)
  const presets = [
    { dt: '1984-02-15', tm: '06:30', name: '甲子建禄' },
    { dt: '1990-05-20', tm: '12:00', name: '庚午阳刃' },
    { dt: '1995-11-08', tm: '18:45', name: '乙亥印绶' },
    { dt: '2000-08-18', tm: '08:20', name: '庚辰魁罡' },
    { dt: '2008-01-11', tm: '14:10', name: '丁丑伤官' }
  ]
  const p = presets[Math.floor(Math.random() * presets.length)]!
  dt.value = p.dt
  tm.value = p.tm
  calculateChart()
}

// 农历干支信息
const lunarInfo = computed(() => {
  if (!chart.value) return ''
  const dtp = dt.value.split('-').map(Number)
  const tmp = tm.value.split(':').map(Number)
  try {
    const s = Solar.fromYmdHms(dtp[0]!, dtp[1]!, dtp[2]!, tmp[0]!, tmp[1]!, 0)
    const l = s.getLunar()
    return `${l.getYearInGanZhi()}年 农历${l.getMonthInChinese()}月${l.getDayInChinese()} ${l.getTimeZhi()}时`
  } catch {
    return '历法推导中'
  }
})

// 日主描述
const dayMasterDesc = computed(() => {
  if (!chart.value) return ''
  const dm = chart.value.ps[2][0]
  const ele = chart.value.dmg
  const descriptions: Record<string, string> = {
    甲: '甲木 · 参天大木 仁寿之质',
    乙: '乙木 · 兰蕙柔木 绵延生机',
    丙: '丙火 · 太阳炎炎 光芒万丈',
    丁: '丁火 · 昭融灯烛 洞彻幽微',
    戊: '戊土 · 重厚高山 容纳百川',
    己: '己土 · 田园膏腴 资生万物',
    庚: '庚金 · 肃杀刚锐 刚毅果断',
    辛: '辛金 · 珠玉温润 清雅华贵',
    壬: '壬水 · 汪洋江海 奔流不息',
    癸: '癸水 · 雨露润物 沉静灵慧'
  }
  return descriptions[dm] || `${dm}${ele}`
})

// 身强身弱判定
const strengthText = computed(() => {
  if (!chart.value) return ''
  const r = chart.value.r
  if (chart.value.cong) return '从格 (气偏极秀)'
  if (r >= 0.6) return '身旺 (印比气厚)'
  if (r <= 0.35) return '身弱 (财杀耗身)'
  return '中和 (中正平和)'
})

const strengthClass = computed(() => {
  if (!chart.value) return ''
  if (chart.value.r >= 0.6) return 'text-[#8c2d19]'
  if (chart.value.r <= 0.35) return 'text-[#2a5a78]'
  return 'text-[#3f6b48]'
})

const strengthComment = computed(() => {
  if (!chart.value) return ''
  const r = chart.value.r
  if (chart.value.cong) return '原局五行偏旺极纯，不立本位，依顺气势为上吉。'
  if (r >= 0.6) return '日元得令得地，生助充盈，为人自信坚毅，行运喜食伤财官泄秀为用。'
  if (r <= 0.35) return '日元耗泄过重，心思灵巧机变，行运宜印星生身、比劫帮扶为美。'
  return '日元受气适度，五行流转通畅，一生吉庆平顺，适应力极强。'
})

// 忌神五行推导
const tabooElements = computed(() => {
  if (!chart.value) return []
  const all: Element[] = ['木', '火', '土', '金', '水']
  return all.filter(e => !chart.value!.fav.includes(e)).slice(0, 2)
})

// 四柱排布格式化
const pillarDisplayList = computed(() => {
  if (!chart.value) return []
  const ps = chart.value.ps
  const labels = ['年柱', '月柱', '日柱', '时柱']
  const hiddenMap: Record<string, string[]> = {
    子: ['癸水'], 丑: ['己土', '癸水', '辛金'], 寅: ['甲木', '丙火', '戊土'],
    卯: ['乙木'], 辰: ['戊土', '乙木', '癸水'], 巳: ['丙火', '庚金', '戊土'],
    午: ['丁火', '己土'], 未: ['己土', '丁火', '乙木'], 申: ['庚金', '壬水', '戊土'],
    酉: ['辛金'], 戌: ['戊土', '辛金', '丁火'], 亥: ['壬水', '甲木']
  }

  return ps.map((p, idx) => {
    const s = p[0]
    const b = p[1]
    const gz = s + b
    const ny = NAYIN_OF[gz] || '本命纳音'
    const sEle = ELE_S[s] as Element
    const bEle = ELE_B[b] as Element

    return {
      label: labels[idx],
      stem: s,
      branch: b,
      stemGod: idx === 2 ? '日元' : '天干',
      stemColor: getEleColor(sEle),
      branchColor: getEleColor(bEle),
      hidden: hiddenMap[b] || [bEle],
      nayin: ny
    }
  })
})

function goToBaziDetail(): void {
  sfx.blip()
  router.push({
    path: '/chart',
    query: { dt: dt.value, tm: tm.value, gender: String(gender.value) }
  })
}

function goToZiweiDetail(): void {
  sfx.blip()
  router.push({
    path: '/ziwei',
    query: { dt: dt.value, tm: tm.value, gender: String(gender.value) }
  })
}

function goToAlmanac(): void {
  sfx.blip()
  router.push('/almanac')
}

onMounted(() => {
  // 页面加载默认起算当前时间命盘
  calculateChart()
})
</script>

<style scoped>
.instant-bazi-workbench {
  width: 100%;
  max-width: 1060px;
  margin: var(--sp-4, 16px) auto;
  background: #f7f4eb;
  border: 3px solid rgba(43, 38, 31, 0.15);
  border-radius: 8px;
  padding: 18px;
  box-shadow: 0 10px 30px rgba(43, 38, 31, 0.08);
  color: #2b261f;
  font-family: var(--serif, serif);
}

.ibw-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 2px solid #8c2d19;
  padding-bottom: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
  gap: 10px;
}

.ibw-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ibw-seal {
  width: 38px;
  height: 38px;
  background: #8c2d19;
  color: #fff;
  border-radius: 4px;
  font-family: var(--display, serif);
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  box-shadow: inset 0 0 5px rgba(0,0,0,0.3);
}

.ibw-title {
  font-size: 20px;
  font-weight: bold;
  color: #1f1a14;
  margin: 0;
  letter-spacing: 0.06em;
}

.ibw-sub {
  font-size: 11.5px;
  color: #6e6557;
  margin: 2px 0 0;
}

.ibw-quick-actions {
  display: flex;
  gap: 8px;
}

.ibw-action-btn {
  background: #ebe5d3;
  border: 1px solid rgba(43, 38, 31, 0.2);
  color: #2b261f;
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: var(--serif, serif);
}
.ibw-action-btn:hover {
  border-color: #8c2d19;
  background: #fff;
}
.ibw-action-btn.hot {
  background: #8c2d19;
  color: #fff;
  border-color: #8c2d19;
  font-weight: bold;
}
.ibw-action-btn.hot:hover {
  background: #722312;
}

/* 输入栏 */
.ibw-input-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  background: #ebe5d3;
  padding: 14px;
  border-radius: 6px;
  align-items: flex-end;
  border: 1px solid rgba(43, 38, 31, 0.1);
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.input-group label {
  font-size: 11.5px;
  color: #6e6557;
  font-weight: bold;
}

.ibw-input {
  background: #fff;
  border: 1px solid rgba(43, 38, 31, 0.25);
  border-radius: 4px;
  padding: 6px 10px;
  font-size: 13px;
  font-family: var(--sans, sans-serif);
  color: #1f1a14;
}
.ibw-input:focus {
  outline: none;
  border-color: #8c2d19;
}

.gender-toggle {
  display: flex;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid rgba(43, 38, 31, 0.25);
}
.gt-btn {
  flex: 1;
  background: #fff;
  border: none;
  padding: 6px 10px;
  font-size: 12px;
  cursor: pointer;
  color: #6e6557;
  transition: all 0.15s;
}
.gt-btn.active {
  background: #8c2d19;
  color: #fff;
  font-weight: bold;
}

.input-submit-wrap {
  display: flex;
}
.calc-btn {
  width: 100%;
  background: #8c2d19;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 8px 14px;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;
  box-shadow: 0 2px 6px rgba(140, 45, 25, 0.3);
}
.calc-btn:hover {
  background: #722312;
  box-shadow: 0 4px 12px rgba(140, 45, 25, 0.4);
}

/* 盘面结果区 */
.ibw-result-panel {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.result-summary-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
  background: #fff;
  padding: 10px 14px;
  border-radius: 6px;
  border: 1px solid rgba(43, 38, 31, 0.1);
}
.rs-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.rs-k {
  font-size: 10.5px;
  color: #6e6557;
}
.rs-v {
  font-size: 13.5px;
}

/* 四柱卡片大字 */
.pillars-display-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.pillar-card {
  background: #fff;
  border: 1.5px solid rgba(43, 38, 31, 0.15);
  border-radius: 6px;
  padding: 10px 6px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  position: relative;
  transition: transform 0.2s;
}
.pillar-card:hover {
  transform: translateY(-2px);
  border-color: #8c2d19;
}
.pillar-card.day-pillar {
  border-color: #8c2d19;
  background: #fffdfa;
  box-shadow: 0 4px 12px rgba(140, 45, 25, 0.1);
}
.pc-name {
  font-size: 11px;
  color: #6e6557;
  font-weight: bold;
}
.pc-god {
  font-size: 10px;
  color: #8c2d19;
  height: 16px;
}
.pc-stem, .pc-branch {
  font-size: 26px;
  font-weight: bold;
  font-family: var(--display, serif);
  line-height: 1.1;
}
.pc-hidden {
  display: flex;
  gap: 3px;
  font-size: 9.5px;
  color: #6e6557;
  margin-top: 4px;
}
.pc-nayin {
  font-size: 10px;
  color: #8a6528;
  margin-top: 2px;
  border-top: 1px dashed rgba(43, 38, 31, 0.1);
  padding-top: 4px;
  width: 90%;
}

/* 能量与喜用神网格 */
.energy-fav-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 12px;
}
@media (max-width: 768px) {
  .energy-fav-grid {
    grid-template-columns: 1fr;
  }
}

.energy-card, .fav-card {
  background: #fff;
  border: 1px solid rgba(43, 38, 31, 0.12);
  border-radius: 6px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ec-head, .fc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ec-title, .fc-title {
  font-size: 12.5px;
  font-weight: bold;
  color: #1f1a14;
}
.fc-badge {
  font-size: 10px;
  padding: 1px 6px;
  background: rgba(140, 45, 25, 0.1);
  color: #8c2d19;
  border-radius: 3px;
}

.meter-track {
  height: 10px;
  background: #ebe5d3;
  border-radius: 5px;
  position: relative;
  overflow: hidden;
}
.meter-fill {
  height: 100%;
  background: linear-gradient(90deg, #2a5a78, #b8362b);
  border-radius: 5px;
  transition: width 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.meter-mid-pin {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  background: #1f1a14;
}
.meter-legend {
  display: flex;
  justify-content: space-between;
  font-size: 9.5px;
  color: #6e6557;
}
.ec-comment, .fc-note {
  font-size: 11.5px;
  color: #4a4237;
  line-height: 1.5;
  margin: 0;
}

.fav-tags {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.fav-group {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
}
.fg-lbl {
  color: #6e6557;
  min-width: 36px;
}
.ft-tag {
  padding: 2px 8px;
  border-radius: 3px;
  font-weight: bold;
  font-size: 11.5px;
}
.ft-tag.fav {
  background: rgba(184, 54, 43, 0.12);
  color: #b8362b;
  border: 1px solid rgba(184, 54, 43, 0.3);
}
.ft-tag.taboo {
  background: rgba(43, 38, 31, 0.08);
  color: #554e44;
}

/* 五行平衡卡 */
.wuxing-balance-card {
  background: #fff;
  border: 1px solid rgba(43, 38, 31, 0.12);
  border-radius: 6px;
  padding: 12px 14px;
}
.wbc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.wbc-title {
  font-size: 12.5px;
  font-weight: bold;
  color: #1f1a14;
}
.wbc-tabs {
  display: flex;
  gap: 6px;
}
.wbc-tab {
  font-size: 11px;
  padding: 3px 8px;
  background: #f7f4eb;
  border: 1px solid rgba(43, 38, 31, 0.18);
  border-radius: 3px;
  color: #554e44;
  cursor: pointer;
  transition: all 0.15s;
}
.wbc-tab:hover {
  background: #ede8dc;
}
.wbc-tab.on {
  background: #8c2d19;
  color: #fff;
  border-color: #8c2d19;
}
.wbc-bars {
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  height: 90px;
  padding-top: 10px;
}
.wbc-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 40px;
}
.bar-count {
  font-size: 11px;
  color: #6e6557;
}
.bar-track {
  width: 14px;
  height: 50px;
  background: #ebe5d3;
  border-radius: 3px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
}
.bar-fill {
  width: 100%;
  border-radius: 3px;
  transition: height 0.4s ease;
}
.bar-name {
  font-size: 12px;
  font-weight: bold;
  color: #1f1a14;
}

/* 直达全盘深度分析 */
.deep-dive-bar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.deep-btn {
  flex: 1;
  min-width: 180px;
  padding: 10px 14px;
  border-radius: 4px;
  font-size: 12.5px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s;
  font-family: var(--serif, serif);
  text-align: center;
}
.deep-btn.primary {
  background: #8c2d19;
  color: #fff;
  border: 1px solid #8c2d19;
}
.deep-btn.primary:hover {
  background: #722312;
}
.deep-btn:not(.primary) {
  background: #fff;
  border: 1px solid rgba(43, 38, 31, 0.2);
  color: #2b261f;
}
.deep-btn:hover:not(.primary) {
  border-color: #8c2d19;
  color: #8c2d19;
}
.deep-btn.ghost {
  flex: 0 0 auto;
  min-width: 110px;
}
</style>
