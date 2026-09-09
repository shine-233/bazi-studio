<template>
  <div class="meihua-divination-studio" aria-label="《梅花易数》声音叩击与万物类象起卦台">
    <!-- 顶栏标题 -->
    <div class="ms-header">
      <div class="msh-title-group">
        <span class="msh-badge font-mono">梅花心易 · 声音物数</span>
        <h3 class="msh-title">声音叩击与万物类象灵感起卦台</h3>
      </div>
      <p class="msh-sub">
        《梅花易数·声音占》云：「凡闻声起卦，数其声数为卦。初闻之声数除以八为上卦，后闻之声数除以八为下卦，二数合加时辰数除以六取动爻。」
        心有疑惑，击磬取数，或感天地之自然音声，神机触处即成天道爻象。
      </p>
    </div>

    <!-- 声音叩击交互工作区 -->
    <div class="ms-stage">
      <div class="ms-bowl-deck">
        <div class="ms-bowl-visual" :class="{ striking: isStriking }" @click="strikeBowl">
          <div class="bowl-ripple" v-for="r in ripples" :key="r.id" :style="r.style"></div>
          <div class="bowl-rim">
            <div class="bowl-inner">
              <span class="bowl-text font-serif">击磬感应</span>
              <span class="bowl-count font-mono">{{ strikeHistory.length }} 次</span>
            </div>
          </div>
        </div>
        <p class="ms-bowl-hint">
          轻击青铜磬。前度叩击定【上卦】，稍歇后次度叩击定【下卦】，自动合参当前时辰定【动爻】。
        </p>

        <div class="ms-strike-phases">
          <div class="phase-box" :class="{ active: currentPhase === 1 }">
            <span class="pb-title font-mono">第一段叩击（上卦）</span>
            <b class="pb-count font-mono">{{ firstStrikes }} 声 ➔ {{ trigName(firstStrikes) }}</b>
          </div>
          <div class="phase-arrow font-mono">➔</div>
          <div class="phase-box" :class="{ active: currentPhase === 2 }">
            <span class="pb-title font-mono">第二段叩击（下卦）</span>
            <b class="pb-count font-mono">{{ secondStrikes }} 声 ➔ {{ trigName(secondStrikes) }}</b>
          </div>
        </div>

        <div class="ms-actions">
          <button
            v-if="currentPhase === 1 && firstStrikes > 0"
            class="ms-action-btn next-btn"
            @click="finishFirstPhase"
          >
            完成上卦，转入次段叩击 ➔
          </button>
          <button
            v-else-if="currentPhase === 2 && secondStrikes > 0"
            class="ms-action-btn cast-btn"
            @click="produceChart"
          >
            叩击定局 · 起成卦象 ✦
          </button>
          <button class="ms-action-btn ghost" @click="resetStrikes">
            清空重叩
          </button>
        </div>
      </div>

      <!-- 右侧：万物类象全景透视镜 -->
      <div class="ms-phenomena-panel">
        <div class="mpp-head">
          <span class="mpp-badge font-mono">《说卦传》· 万物类象典</span>
          <h4 class="mpp-title">八卦万物类象交互透镜</h4>
        </div>
        <p class="mpp-sub">点击任一卦符，查看邵康节断卦必备之人物、方位、器物、气象类象：</p>

        <div class="mpp-trig-grid">
          <button
            v-for="t in TRIGRAM_DATA"
            :key="t.name"
            class="mpp-tbtn"
            :class="{ active: selectedTrig.name === t.name }"
            @click="selectTrig(t)"
          >
            <span class="mpp-t-symbol font-mono">{{ t.symbol }}</span>
            <span class="mpp-t-name">{{ t.name }} · {{ t.nature }}</span>
            <span class="mpp-t-wuxing font-mono" :class="'el-' + t.element">{{ t.element }}</span>
          </button>
        </div>

        <div class="mpp-detail-card">
          <div class="mpd-head">
            <b class="mpd-title">《{{ selectedTrig.name }}为{{ selectedTrig.nature }}》万物类象考</b>
            <span class="mpd-num font-mono">先天数：{{ selectedTrig.num }}</span>
          </div>
          <div class="mpd-grid">
            <div class="mpd-item">
              <span class="mpd-label">人物物象：</span>
              <p class="mpd-val">{{ selectedTrig.people }}</p>
            </div>
            <div class="mpd-item">
              <span class="mpd-label">器物饮食：</span>
              <p class="mpd-val">{{ selectedTrig.items }}</p>
            </div>
            <div class="mpd-item">
              <span class="mpd-label">地理方位：</span>
              <p class="mpd-val">{{ selectedTrig.geography }}</p>
            </div>
            <div class="mpd-item">
              <span class="mpd-label">天道时序：</span>
              <p class="mpd-val">{{ selectedTrig.weather }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { sfx } from '../lib/sfx'
import { fromNumbers, type MeihuaChart } from '../lib/meihua'
import { Lunar } from 'lunar-javascript'

const emit = defineEmits<{
  (e: 'chartGenerated', chart: MeihuaChart): void
}>()

const isStriking = ref(false)
const strikeHistory = ref<number[]>([])
const currentPhase = ref<1 | 2>(1)
const firstStrikes = ref(0)
const secondStrikes = ref(0)

interface Ripple {
  id: number
  style: Record<string, string>
}
const ripples = ref<Ripple[]>([])
let rippleId = 0

function strikeBowl() {
  const now = Date.now()
  strikeHistory.value.push(now)
  isStriking.value = true
  setTimeout(() => {
    isStriking.value = false
  }, 120)

  // 播放青铜大钟谐波
  sfx.chime(520, 0.45, 0.08)

  // 水波动画
  const id = ++rippleId
  ripples.value.push({
    id,
    style: {
      left: '50%',
      top: '50%',
    },
  })
  setTimeout(() => {
    ripples.value = ripples.value.filter((r) => r.id !== id)
  }, 900)

  if (currentPhase.value === 1) {
    firstStrikes.value += 1
  } else {
    secondStrikes.value += 1
  }
}

function finishFirstPhase() {
  currentPhase.value = 2
  sfx.flip(0.06)
}

function resetStrikes() {
  currentPhase.value = 1
  firstStrikes.value = 0
  secondStrikes.value = 0
  strikeHistory.value = []
  sfx.tick()
}

const XIAN_TIAN_NAMES = ['', '乾', '兑', '离', '震', '巽', '坎', '艮', '坤']

function trigName(count: number): string {
  if (count <= 0) return '未定'
  const rem = count % 8 || 8
  return XIAN_TIAN_NAMES[rem] || '坤'
}

function produceChart() {
  const n1 = firstStrikes.value || 1
  const n2 = secondStrikes.value || 1
  const l = Lunar.fromDate(new Date())
  const zhiIdx = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].indexOf(l.getTimeZhi()) + 1
  const chart = fromNumbers(n1, n2, zhiIdx)

  sfx.gong()
  emit('chartGenerated', chart)
}

// 八卦万物类象数据库
const TRIGRAM_DATA = [
  {
    name: '乾',
    nature: '天',
    symbol: '☰',
    num: 1,
    element: '金',
    people: '君王、父长、官贵、尊严首领、老者。',
    items: '金玉、珠宝、圆镜、冠冕、钟表、坚硬圆形器物。',
    geography: '西北方、京都大邑、高亢之地、宫殿名胜。',
    weather: '晴天朗烈、天高气爽、严寒霜雪。',
  },
  {
    name: '兑',
    nature: '泽',
    symbol: '☱',
    num: 2,
    element: '金',
    people: '少女、巫医、乐妓、歌者、伶人、口舌之人。',
    items: '铜镜、铃铛、金银首饰、带口之器、残缺刀剑。',
    geography: '西方、水洼池沼、浅滩泽畔、欢宴游乐所。',
    weather: '阴雨蒙蒙、清风微润、秋露凝结。',
  },
  {
    name: '离',
    nature: '火',
    symbol: '☲',
    num: 3,
    element: '火',
    people: '中女、文士、军客、才藻华丽者、明目者。',
    items: '烛火、灯具、文书符咒、图籍、甲胄干戈。',
    geography: '南方、明堂火炉、红砖高塔、阳光普照之地。',
    weather: '骄阳炎烈、虹霞云霓、电闪雷鸣之日。',
  },
  {
    name: '震',
    nature: '雷',
    symbol: '☳',
    num: 4,
    element: '木',
    people: '长男、武将、鼓乐之人、躁动奔波者。',
    items: '大鼓、竹木乐器、车舆车轴、发声木器、长竿。',
    geography: '东方、森林大道、闹市繁嚣之区、雷霆震动处。',
    weather: '春雷发作、狂风疾雨、天地萌动。',
  },
  {
    name: '巽',
    nature: '风',
    symbol: '☴',
    num: 5,
    element: '木',
    people: '长女、文人、山林隐士、游商行客。',
    items: '长绳、木梭、纸张信札、竹席、长直木器。',
    geography: '东南方、花果园圃、寺观林泉、舟楫渡口。',
    weather: '和风细柳、微云随风、草木偃伏。',
  },
  {
    name: '坎',
    nature: '水',
    symbol: '☵',
    num: 6,
    element: '水',
    people: '中男、舟子、江湖水手、智谋之士、隐伏之人。',
    items: '水樽、酒爵、浸润液体、墨水砚台、绳索鱼网。',
    geography: '北方、江河湖海、泉窟沟壑、水井津渡。',
    weather: '大雨滂沱、飞雪漫天、阴冷冻骨。',
  },
  {
    name: '艮',
    nature: '山',
    symbol: '☶',
    num: 7,
    element: '土',
    people: '少男、僮仆、道士隐者、守门之卒。',
    items: '顽石、印章、桌椅木榻、瓦罐陶壶、阻滞之物。',
    geography: '东北方、高山峻岭、关隘石径、宗祠陵墓。',
    weather: '阴云遮山、雾霭苍茫、山岚浮荡。',
  },
  {
    name: '坤',
    nature: '地',
    symbol: '☷',
    num: 8,
    element: '土',
    people: '母亲、主妇、农夫、厚德老妇、众人。',
    items: '布匹棉帛、瓦釜方盒、五谷杂粮、黄纸大印。',
    geography: '西南方、广阔平原、田庄村舍、厚土大地。',
    weather: '阴沉浓云、大雾弥天、温厚和风。',
  },
]

const selectedTrig = ref(TRIGRAM_DATA[0]!)

function selectTrig(t: (typeof TRIGRAM_DATA)[0]) {
  selectedTrig.value = t
  sfx.blip()
}
</script>

<style scoped>
.meihua-divination-studio {
  margin: 2rem 0;
  padding: 1.75rem 1.5rem;
  background: var(--bg-paper, #faf7ee);
  border: 1px solid var(--border-stone, #dcd5c2);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  color: var(--text-ink, #1c1917);
  font-family: var(--font-serif, "Noto Serif SC", "Songti SC", "SimSun", serif);
  box-sizing: border-box;
}

:global(.dark) .meihua-divination-studio {
  background: #141210;
  border-color: #2c2723;
  color: #f5f5f4;
}

.ms-header {
  margin-bottom: 1.5rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--border-stone, #e7e2d4);
}
:global(.dark) .ms-header {
  border-bottom-color: #2c2723;
}
.msh-title-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.msh-badge {
  font-size: 0.7rem;
  letter-spacing: 0.15em;
  padding: 0.2rem 0.6rem;
  background: rgba(180, 83, 9, 0.1);
  color: #b45309;
  border: 1px solid rgba(180, 83, 9, 0.25);
}
:global(.dark) .msh-badge {
  color: #fbbf24;
}
.msh-title {
  font-size: 1.35rem;
  font-weight: 500;
  margin: 0;
  letter-spacing: 0.05em;
}
.msh-sub {
  font-size: 0.88rem;
  line-height: 1.65;
  color: #57534e;
  margin: 0;
}
:global(.dark) .msh-sub {
  color: #a8a29e;
}

.ms-stage {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}
@media (max-width: 860px) {
  .ms-stage {
    grid-template-columns: 1fr;
  }
}

/* 敲击区 */
.ms-bowl-deck {
  background: #ffffff;
  border: 1px solid #e7e2d4;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
:global(.dark) .ms-bowl-deck {
  background: #1a1715;
  border-color: #2c2723;
}

.ms-bowl-visual {
  width: 140px;
  height: 140px;
  border-radius: 50%;
  background: radial-gradient(circle, #e7e2d4 0%, #b45309 85%, #78350f 100%);
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(180, 83, 9, 0.25);
  position: relative;
  overflow: visible;
  transition: transform 0.1s ease;
  user-select: none;
}
.ms-bowl-visual:hover {
  transform: scale(1.02);
}
.ms-bowl-visual.striking {
  transform: scale(0.96);
}

.bowl-rim {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
}
.bowl-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #ffffff;
}
.bowl-text {
  font-size: 1rem;
  letter-spacing: 0.1em;
}
.bowl-count {
  font-size: 1.25rem;
  font-weight: 700;
}

.bowl-ripple {
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  border: 2px solid rgba(180, 83, 9, 0.6);
  pointer-events: none;
  animation: rip 0.9s ease-out forwards;
}
@keyframes rip {
  from {
    transform: scale(1);
    opacity: 0.8;
  }
  to {
    transform: scale(2.2);
    opacity: 0;
  }
}

.ms-bowl-hint {
  font-size: 0.82rem;
  color: #78716c;
  line-height: 1.6;
  margin: 1rem 0;
}
:global(.dark) .ms-bowl-hint {
  color: #a8a29e;
}

.ms-strike-phases {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  margin-bottom: 1.25rem;
}
.phase-box {
  flex: 1;
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid #e7e2d4;
  padding: 0.6rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
:global(.dark) .phase-box {
  background: rgba(255, 255, 255, 0.02);
  border-color: #2c2723;
}
.phase-box.active {
  border-color: #991b1b;
  background: rgba(153, 27, 27, 0.04);
}
.pb-title {
  font-size: 0.68rem;
  color: #78716c;
}
.pb-count {
  font-size: 0.95rem;
  color: #1c1917;
}
:global(.dark) .pb-count {
  color: #f5f5f4;
}

.ms-actions {
  display: flex;
  gap: 0.5rem;
  width: 100%;
}
.ms-action-btn {
  flex: 1;
  padding: 0.45rem 0.85rem;
  font-size: 0.82rem;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid #dcd5c2;
  transition: all 0.15s ease;
}
.ms-action-btn.next-btn {
  background: #1c1917;
  color: #fff;
  border-color: #1c1917;
}
:global(.dark) .ms-action-btn.next-btn {
  background: #f5f5f4;
  color: #1c1917;
}
.ms-action-btn.cast-btn {
  background: #991b1b;
  color: #fff;
  border-color: #991b1b;
  font-weight: 600;
}
.ms-action-btn.ghost {
  background: transparent;
  color: #78716c;
}

/* 万物类象 */
.ms-phenomena-panel {
  background: #ffffff;
  border: 1px solid #e7e2d4;
  padding: 1.25rem 1.35rem;
}
:global(.dark) .ms-phenomena-panel {
  background: #1a1715;
  border-color: #2c2723;
}
.mpp-head {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.mpp-badge {
  font-size: 0.7rem;
  color: #b45309;
}
:global(.dark) .mpp-badge {
  color: #fbbf24;
}
.mpp-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 500;
}
.mpp-sub {
  font-size: 0.82rem;
  color: #78716c;
  margin: 0.35rem 0 0.85rem;
}
:global(.dark) .mpp-sub {
  color: #a8a29e;
}

.mpp-trig-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.4rem;
  margin-bottom: 1.25rem;
}
.mpp-tbtn {
  padding: 0.4rem 0.3rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  background: #faf7ee;
  border: 1px solid #e7e2d4;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s ease;
}
:global(.dark) .mpp-tbtn {
  background: #1c1917;
  border-color: #2c2723;
  color: #d6d3d1;
}
.mpp-tbtn.active {
  border-color: #991b1b;
  background: #991b1b;
  color: #fff;
}
.mpp-t-symbol {
  font-size: 1.2rem;
  line-height: 1;
}
.mpp-t-name {
  font-size: 0.75rem;
}
.mpp-t-wuxing {
  font-size: 0.65rem;
  opacity: 0.8;
}

.mpp-detail-card {
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid #e7e2d4;
  padding: 1rem;
}
:global(.dark) .mpp-detail-card {
  background: rgba(255, 255, 255, 0.02);
  border-color: #2c2723;
}
.mpd-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #e7e2d4;
  margin-bottom: 0.75rem;
}
:global(.dark) .mpd-head {
  border-bottom-color: #2c2723;
}
.mpd-title {
  font-size: 0.95rem;
  font-weight: 600;
}
.mpd-num {
  font-size: 0.75rem;
  color: #b45309;
}
:global(.dark) .mpd-num {
  color: #fbbf24;
}

.mpd-grid {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.mpd-item {
  display: flex;
  font-size: 0.82rem;
  line-height: 1.55;
}
.mpd-label {
  width: 76px;
  flex-shrink: 0;
  color: #78716c;
  font-weight: 500;
}
:global(.dark) .mpd-label {
  color: #a8a29e;
}
.mpd-val {
  margin: 0;
  color: #292524;
}
:global(.dark) .mpd-val {
  color: #e7e5e4;
}
</style>
