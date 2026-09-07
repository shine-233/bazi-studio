<script setup lang="ts">
import DecryptTitle from '../components/DecryptTitle.vue'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import VoxelWuxing from '../components/VoxelWuxing.vue'
import RichText from '../components/RichText.vue'
import { ELE_S, ELE_B, ELEMENT_DESC, SHENG_ORDER } from '../lib/constants'
import type { Element } from '../lib/constants'
import { elementAdvice } from '../lib/interpret'
import type { ChartResult } from '../lib/engine'
import { loadHistory, HistoryItem } from '../lib/history'
import { runChart } from '../lib/runtime'
import { sfx } from '../lib/sfx'

const router = useRouter()
const selected = ref<Element>('木')
const chart = ref<ChartResult | null>(null)
const lastHistory = ref<HistoryItem | null>(loadHistory()[0] ?? null)

const voxel = ref<InstanceType<typeof VoxelWuxing> | null>(null)

/** 五行配中国古代五音（宫商角徵羽） */
const ELE_NOTE_MAP: Record<Element, 'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'> = {
  木: 'jiao', // 角 · 329Hz · 木
  火: 'zhi', // 徵 · 392Hz · 火
  土: 'gong', // 宫 · 261Hz · 土
  金: 'shang', // 商 · 293Hz · 金
  水: 'yu', // 羽 · 440Hz · 水
}

const KE_ORDER: Element[] = ['木', '土', '水', '火', '金']

function onSelect(e: Element): void {
  selected.value = e
}

function pick(e: Element): void {
  selected.value = e
  // 鸣奏该行之本命音律（角木/徵火/宫土/商金/羽水）
  sfx.pentatonic(ELE_NOTE_MAP[e], 0.08)
  voxel.value?.selectExternal(e)
  voxel.value?.triggerBurst(e)
}

/* 律吕奏鸣：相生相克自动回旋演奏 */
const isPlayingCycle = ref(false)
const cycleType = ref<'sheng' | 'ke' | null>(null)
let cycleTimer: number | null = null

function playCycle(type: 'sheng' | 'ke'): void {
  if (isPlayingCycle.value) {
    if (cycleTimer !== null) window.clearTimeout(cycleTimer)
    isPlayingCycle.value = false
    cycleType.value = null
    sfx.toggle()
    return
  }
  isPlayingCycle.value = true
  cycleType.value = type
  const list = type === 'sheng' ? SHENG_ORDER : KE_ORDER
  let idx = 0

  function step(): void {
    if (idx < list.length) {
      const e = list[idx]!
      pick(e)
      idx++
      cycleTimer = window.setTimeout(step, 480)
    } else {
      isPlayingCycle.value = false
      cycleType.value = null
      cycleTimer = null
      sfx.chime(type === 'sheng' ? 520 : 260, 2.0, 0.06)
    }
  }
  step()
}

function recount(): void {
  const h = lastHistory.value
  if (!h) return
  sfx.gong()
  chart.value = runChart(h.y, h.m, h.d, h.hh, h.mm, h.gender)
  window.dispatchEvent(
    new CustomEvent('sage-say', {
      detail: `四柱已定！日主为【${chart.value.dmg}】，五行之气已投映入天穹。`,
    }),
  )
}

function clearChart(): void {
  chart.value = null
  sfx.toggle()
}

/** 命局五行旺衰与调和方策研判 */
const balanceVerdict = computed(() => {
  if (!chart.value) return null
  const cnt = chart.value.cnt
  const sorted = [...SHENG_ORDER].sort((a, b) => (cnt[b] ?? 0) - (cnt[a] ?? 0))
  const strongest = sorted[0]!
  const weakest = sorted[sorted.length - 1]!
  return {
    strongest,
    weakest,
    strongestCount: cnt[strongest] ?? 0,
    weakestCount: cnt[weakest] ?? 0,
    fav: chart.value.fav,
  }
})

onBeforeUnmount(() => {
  if (cycleTimer !== null) window.clearTimeout(cycleTimer)
})
</script>

<template>
  <main class="page wuxing-page">
    <div class="card intro">
      <h2><DecryptTitle text="五行天穹 · 体素建模与律吕共鸣" /></h2>
      <p class="sub">
        木火土金水五个体素模型环绕太极台徐徐公转，朱色弧线为相生循环，虚线为相克对角。
        轻抚任意元素听闻宫商角徵羽本命音律；点击「律吕奏鸣」可自动回旋推演生克脉络。
      </p>
    </div>

    <!-- 3D 天穹体素主舞台 -->
    <div class="sky-stage">
      <VoxelWuxing ref="voxel" :counts="chart ? chart.cnt : null" @select="onSelect" />
    </div>

    <!-- 律吕共鸣推演栏 -->
    <div class="card chimes-card">
      <div class="chimes-inner">
        <div class="chimes-info">
          <span class="chimes-seal">律</span>
          <div>
            <b>五音五行律吕共鸣</b>
            <small>角配木（329Hz）· 徵配火（392Hz）· 宫配土（261Hz）· 商配金（293Hz）· 羽配水（440Hz）</small>
          </div>
        </div>
        <div class="chimes-actions">
          <button
            class="play-btn"
            :class="{ active: isPlayingCycle && cycleType === 'sheng' }"
            @click="playCycle('sheng')"
          >
            {{ isPlayingCycle && cycleType === 'sheng' ? '■ 停奏' : '▶ 鸣奏相生循环' }}
          </button>
          <button
            class="play-btn ghost"
            :class="{ active: isPlayingCycle && cycleType === 'ke' }"
            @click="playCycle('ke')"
          >
            {{ isPlayingCycle && cycleType === 'ke' ? '■ 停奏' : '▶ 鸣奏相克警策' }}
          </button>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <!-- 元素档案面板 -->
      <div class="card">
        <div class="panel-header">
          <h2>元素档案</h2>
          <span class="tone-tag">音律：{{ ELE_NOTE_MAP[selected] }}音</span>
        </div>
        <div class="ele-tabs">
          <button
            v-for="e in SHENG_ORDER"
            :key="e"
            class="ghost tab-btn"
            :class="{ on: selected === e }"
            @click="pick(e)"
          >
            <span :class="`ele-${e}`">{{ e }}</span>
            <small class="tab-note">{{ ELE_NOTE_MAP[e] }}</small>
          </button>
        </div>

        <div class="profile" :data-e="selected">
          <div class="p-head" :class="`ele-${selected}`">
            <span class="p-char">{{ selected }}</span>
            <span class="p-kw">{{ ELEMENT_DESC[selected].keyword }}</span>
            <span class="p-tone-badge">古律 · {{ ELE_NOTE_MAP[selected] }}音</span>
          </div>
          <div class="table-scroll">
            <table class="p-table">
              <tbody>
                <tr><th>方位季节</th><td>{{ ELEMENT_DESC[selected].season }}</td></tr>
                <tr><th>对应身体</th><td>{{ ELEMENT_DESC[selected].body }}</td></tr>
                <tr><th>我生</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 1) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 1) % 5] }}</b>（食伤·输出表达）</td></tr>
                <tr><th>我克</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 2) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 2) % 5] }}</b>（财星·掌控对象）</td></tr>
                <tr><th>克我</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 3) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 3) % 5] }}</b>（官杀·压力约束）</td></tr>
                <tr><th>生我</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 4) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 4) % 5] }}</b>（印星·资源庇护）</td></tr>
              </tbody>
            </table>
          </div>
          <p v-if="chart" class="sub advice">
            <RichText :text="elementAdvice(selected, chart.cnt) + '（本盘日主：' + chart.dmg + '）'" />
          </p>
        </div>
      </div>

      <!-- 命盘联动与补泻研判 -->
      <div class="card">
        <h2>联动你的命盘</h2>
        <p v-if="!chart" class="sub">
          排盘后，天穹中五个元素的体量会按你八字里各五行的字数自动缩放——
          缺失的五行会明显“矮一截”。
        </p>
        <template v-if="chart">
          <div class="cnt-row">
            <div v-for="e in SHENG_ORDER" :key="e" class="cnt-item">
              <div class="cnt-num ele" :class="`ele-${e}`">{{ chart.cnt[e] }}</div>
              <div class="note">{{ e }}</div>
              <div class="cnt-bar"><i :data-e="e" :style="{ width: `${Math.min(100, (chart.cnt[e] / 8) * 100)}%` }"></i></div>
            </div>
          </div>
          <p class="sub">四柱 {{ chart.ps.join(' ') }} · 日主 {{ chart.dmg }} · 喜用 {{ chart.fav.join('、') || '中和' }}</p>

          <!-- 智能补泻研判卡 -->
          <div v-if="balanceVerdict" class="verdict-box">
            <div class="verdict-head">
              <span class="v-seal">断</span>
              <b>五行损益研判</b>
            </div>
            <p class="verdict-text">
              最旺为<b>{{ balanceVerdict.strongest }}</b>（{{ balanceVerdict.strongestCount }}字），
              最弱为<b>{{ balanceVerdict.weakest }}</b>（{{ balanceVerdict.weakestCount }}字）。
              宜补<b>{{ balanceVerdict.fav.join('、') || '顺行其气' }}</b>以衡其势。
            </p>
          </div>
        </template>

        <div class="act-row">
          <button v-if="!chart && lastHistory" @click="recount()">☯ 用最近一次排盘联动</button>
          <button v-if="chart" class="ghost" @click="clearChart()">还原默认体量</button>
          <button v-if="!chart && !lastHistory" @click="router.push('/chart')">去排盘 →</button>
        </div>

        <h2 class="gz-h">干支速查五行</h2>
        <div class="gz-map">
          <span v-for="(e, g) in ELE_S" :key="'g' + g" class="tag" :class="`ele-${e}`">{{ g }}·{{ e }}</span>
        </div>
        <div class="gz-map gz-map-2">
          <span v-for="(e, b) in ELE_B" :key="'b' + b" class="tag" :class="`ele-${e}`">{{ b }}·{{ e }}</span>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.wuxing-page {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.sky-stage {
  position: relative;
}

/* 律吕共鸣推演卡 */
.chimes-card {
  padding: var(--sp-3) var(--sp-4);
  background: var(--panel);
  border: var(--rule-mid) solid var(--fg);
  border-top: var(--rule-hair) solid var(--gold);
}

.chimes-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  flex-wrap: wrap;
}

.chimes-info {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.chimes-seal {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 1.05rem;
  font-weight: 700;
  border-radius: var(--r-sm);
}

.chimes-info b {
  display: block;
  font-family: var(--display);
  font-size: 0.95rem;
  color: var(--fg);
}

.chimes-info small {
  display: block;
  font-size: 0.78rem;
  color: var(--dim);
}

.chimes-actions {
  display: flex;
  gap: var(--sp-2);
  flex-wrap: wrap;
}

.play-btn {
  padding: 5px 14px;
  font-family: var(--display);
  font-size: var(--fs-sub);
  min-height: 0;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.play-btn.active {
  border-color: var(--gold);
  background: var(--gold);
  color: var(--on-accent);
}

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-4);
}

.intro {
  padding-bottom: var(--sp-2);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-2);
}

.tone-tag {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  border: var(--rule-hair) solid var(--gold);
  padding: 2px 8px;
  border-radius: 2px;
}

.ele-tabs {
  display: flex;
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
}

.tab-btn {
  flex: 1;
  font-size: var(--fs-body);
  padding: var(--sp-2) var(--sp-1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.tab-btn.on {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}

.tab-note {
  font-size: 0.68rem;
  color: var(--dim);
}

/* 元素档案 */
.profile {
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-3) var(--sp-4);
  transition: border-color var(--dur-fast) var(--ease-out);
}
.profile[data-e='木'] { border-color: color-mix(in srgb, var(--wood) 45%, var(--line)); }
.profile[data-e='火'] { border-color: color-mix(in srgb, var(--fire) 45%, var(--line)); }
.profile[data-e='土'] { border-color: color-mix(in srgb, var(--earth) 45%, var(--line)); }
.profile[data-e='金'] { border-color: color-mix(in srgb, var(--metal) 45%, var(--line)); }
.profile[data-e='水'] { border-color: color-mix(in srgb, var(--water) 45%, var(--line)); }

.p-head {
  display: flex;
  align-items: baseline;
  gap: var(--sp-3);
  margin-bottom: var(--sp-3);
}

.p-char {
  font-family: var(--display);
  font-size: var(--fs-h1);
  line-height: var(--lh-tight);
}

.p-kw {
  color: var(--dim);
  font-size: var(--fs-sub);
}

.p-tone-badge {
  font-family: var(--display);
  font-size: 0.75rem;
  color: var(--gold);
  margin-left: auto;
}

.p-table td,
.p-table th {
  padding: 6px var(--sp-2);
}

.cnt-row {
  display: flex;
  gap: var(--sp-3);
  justify-content: space-between;
  margin: var(--sp-3) 0;
}
.cnt-item {
  text-align: center;
  flex: 1;
}
.cnt-num {
  font-family: var(--display);
  font-size: var(--fs-glyph);
  line-height: var(--lh-tight);
}

.cnt-bar {
  height: 8px;
  background: var(--bar);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  overflow: hidden;
  margin-top: 5px;
}
.cnt-bar > i {
  display: block;
  height: 100%;
  transition: width var(--dur-med) var(--ease-out);
}
.cnt-bar > i[data-e='木'] { background: var(--wood); }
.cnt-bar > i[data-e='火'] { background: var(--fire); }
.cnt-bar > i[data-e='土'] { background: var(--earth); }
.cnt-bar > i[data-e='金'] { background: var(--metal); }
.cnt-bar > i[data-e='水'] { background: var(--water); }

/* 研判小结框 */
.verdict-box {
  margin-top: var(--sp-3);
  padding: var(--sp-3);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
}

.verdict-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.v-seal {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  background: var(--gold);
  color: var(--on-accent);
  font-size: 0.72rem;
  font-weight: 700;
  border-radius: 2px;
}

.verdict-head b {
  font-family: var(--display);
  font-size: 0.88rem;
  color: var(--fg);
}

.verdict-text {
  margin: 0;
  font-family: var(--display);
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--dim);
}
.verdict-text b {
  color: var(--fg);
}

.act-row {
  margin-top: var(--sp-3);
  display: flex;
  gap: var(--sp-2);
  flex-wrap: wrap;
}

.gz-h {
  margin-top: var(--sp-5);
}
.gz-map {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}
.gz-map-2 {
  margin-top: var(--sp-1);
}
.advice {
  margin-top: var(--sp-3);
  line-height: var(--lh-loose);
}

@media (max-width: 720px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
}
</style>
