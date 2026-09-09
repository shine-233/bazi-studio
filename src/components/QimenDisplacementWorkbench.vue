<template>
  <div class="qimen-displacement-workbench" aria-label="奇门飞转推盘与六十四吉凶大格推演仪">
    <!-- 顶栏标题 -->
    <div class="qw-header">
      <div class="qwh-title-group">
        <span class="qwh-badge font-mono">帝王兵法 · 局象飞转</span>
        <h3 class="qwh-title">奇门飞转推盘与吉凶大格推演仪</h3>
      </div>
      <p class="qwh-sub">
        《烟波钓叟歌》云：「若能了达阴阳理，天地都来一掌中。三奇得使诚堪使，六甲临宫审所向。」
        奇门九宫者，天盘星神周流八极，地盘门仪壁垒固守。
        转动时空推盘，飞布三奇六仪，即见吉凶名格如星斗森列，主客进退了然于胸。
      </p>
    </div>

    <!-- 时家奇门局象时空飞轮 -->
    <div class="qw-control-deck">
      <div class="qw-deck-row">
        <div class="qw-deck-item">
          <span class="qw-di-label font-mono">遁局属性：</span>
          <div class="qw-btn-group">
            <button
              class="qw-btn"
              :class="{ active: localYangDun }"
              @click="toggleDun(true)"
            >
              阳遁顺布
            </button>
            <button
              class="qw-btn"
              :class="{ active: !localYangDun }"
              @click="toggleDun(false)"
            >
              阴遁逆布
            </button>
          </div>
        </div>

        <div class="qw-deck-item ju-select">
          <span class="qw-di-label font-mono">局数推移：</span>
          <div class="qw-ju-buttons">
            <button
              v-for="j in 9"
              :key="j"
              class="qw-ju-btn"
              :class="{ active: localJu === j }"
              @click="setJu(j)"
            >
              {{ j }}局
            </button>
          </div>
        </div>
      </div>

      <!-- 时辰飞轮滑动条 -->
      <div class="qw-time-slider-box">
        <div class="qw-ts-head">
          <span class="font-mono text-xs text-stone-500 dark:text-stone-400">时辰流转飞轮（六十甲子）：</span>
          <b class="qw-ts-val font-mono">第 {{ timeIndex + 1 }} 刻 · 【{{ currentTimeGZ }}时】</b>
          <span class="qw-ts-role">值符落【{{ simulatedZhiFuPalace }}宫】· 值使落【{{ simulatedZhiShiPalace }}宫】</span>
        </div>
        <input
          type="range"
          min="0"
          max="59"
          v-model.number="timeIndex"
          class="qw-range"
          @input="onTimeScroll"
        />
      </div>
    </div>

    <!-- 奇门大格全息雷达扫描器 -->
    <div class="qw-radar-panel">
      <div class="qwr-head">
        <div class="qwr-title-box">
          <span class="qwr-badge font-mono">名格雷达 · 触发 {{ activeFormations.length }} 格</span>
          <h4 class="qwr-title">奇门吉凶大格雷达扫描</h4>
        </div>
        <div class="qwr-filter">
          <button
            class="qwr-fbtn"
            :class="{ active: formationFilter === 'all' }"
            @click="formationFilter = 'all'; sfx.tick()"
          >
            全部 ({{ activeFormations.length }})
          </button>
          <button
            class="qwr-fbtn ji"
            :class="{ active: formationFilter === 'ji' }"
            @click="formationFilter = 'ji'; sfx.tick()"
          >
            吉格 ({{ jiFormations.length }})
          </button>
          <button
            class="qwr-fbtn xiong"
            :class="{ active: formationFilter === 'xiong' }"
            @click="formationFilter = 'xiong'; sfx.tick()"
          >
            凶格 ({{ xiongFormations.length }})
          </button>
        </div>
      </div>

      <div class="qwr-badges-grid">
        <div
          v-for="fmt in filteredFormations"
          :key="fmt.id"
          class="qwr-card"
          :class="[fmt.type, { selected: selectedFormation?.id === fmt.id }]"
          @click="selectFormation(fmt)"
        >
          <div class="qwr-card-head">
            <span class="qwr-name">{{ fmt.name }}</span>
            <span class="qwr-pal font-mono">{{ fmt.palace }}宫 · {{ fmt.gua }}</span>
          </div>
          <p class="qwr-canon">{{ fmt.canon }}</p>
          <div class="qwr-footer font-mono">
            <span class="qwr-tactics">{{ fmt.tactics }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 主客兵机演武沙盘 -->
    <div class="qw-warfare-arena">
      <div class="qwa-head">
        <div class="qwa-title-box">
          <span class="qwa-badge font-mono">行军作战 · 主客利害</span>
          <h4 class="qwa-title">选定宫位：【{{ currentPalaceName }}】兵机演武</h4>
        </div>
        <div class="qwa-palace-selector">
          <button
            v-for="p in 9"
            :key="p"
            class="qwa-pal-btn"
            :class="{ active: focusPalace === p }"
            @click="setFocusPalace(p)"
          >
            {{ p }}宫
          </button>
        </div>
      </div>

      <div class="qwa-body">
        <div class="qwa-matrix-card">
          <div class="qwa-side host">
            <span class="qwa-role font-mono">天盘 · 主方气数</span>
            <div class="qwa-element-box">
              <b class="qwa-star">{{ simulatedTian[focusPalace]?.xing || '天禽' }}</b>
              <span class="qwa-gan font-mono">仪：{{ simulatedTian[focusPalace]?.gan || '戊' }}</span>
              <span class="qwa-men">门：{{ simulatedTian[focusPalace]?.men || '开门' }}</span>
            </div>
            <p class="qwa-desc">天盘动而为客，主动出击、远征、行商、用兵者法天。</p>
          </div>

          <div class="qwa-vs font-mono">
            <span class="qwa-vs-tag">{{ battleVerdict.status }}</span>
            <span class="qwa-vs-relation">{{ battleVerdict.relation }}</span>
          </div>

          <div class="qwa-side guest">
            <span class="qwa-role font-mono">地盘 · 客方营垒</span>
            <div class="qwa-element-box">
              <b class="qwa-star">{{ PALACE_NAMES[focusPalace]?.name || '中五' }}</b>
              <span class="qwa-gan font-mono">地盘仪：{{ simulatedDiPan[focusPalace] || '戊' }}</span>
              <span class="qwa-men">八卦：{{ PALACE_NAMES[focusPalace]?.gua || '中宫' }}</span>
            </div>
            <p class="qwa-desc">地盘静而为主，安营扎寨、以逸待劳、坚守不战者法地。</p>
          </div>
        </div>

        <div class="qwa-verdict-box" :class="battleVerdict.tone">
          <h5 class="qwa-vb-title font-mono">{{ battleVerdict.title }}</h5>
          <p class="qwa-vb-text">{{ battleVerdict.desc }}</p>
          <blockquote class="qwa-vb-quote">
            《大戴礼·兵机》：「先动为客，后动为主。吉门生旺宜先发，死伤逢制且固守。主客得其位者胜，失其度者倾。」
          </blockquote>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { sfx } from '../lib/sfx'

const props = defineProps<{
  pan: {
    yangDun: boolean
    ju: number
    yuan: string
    timeGZ: string
    dayGZ: string
    diPan: string[]
    tian: Record<number, { xing: string; men: string; shen: string; gan: string }>
  }
}>()

const localYangDun = ref(props.pan.yangDun)
const localJu = ref(props.pan.ju)
const timeIndex = ref(0)
const focusPalace = ref(props.pan.tian[1] ? 1 : 8)
const formationFilter = ref<'all' | 'ji' | 'xiong'>('all')

const PALACE_NAMES: Record<number, { name: string; gua: string; wuxing: string }> = {
  1: { name: '坎一宫', gua: '坎水', wuxing: '水' },
  2: { name: '坤二宫', gua: '坤土', wuxing: '土' },
  3: { name: '震三宫', gua: '震木', wuxing: '木' },
  4: { name: '巽四宫', gua: '巽木', wuxing: '木' },
  5: { name: '中五宫', gua: '中央', wuxing: '土' },
  6: { name: '乾六宫', gua: '乾金', wuxing: '金' },
  7: { name: '兑七宫', gua: '兑金', wuxing: '金' },
  8: { name: '艮八宫', gua: '艮土', wuxing: '土' },
  9: { name: '离九宫', gua: '离火', wuxing: '火' },
}

const JIAZI_TIMES = [
  '甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉',
  '甲戌', '乙亥', '丙子', '丁丑', '戊寅', '己卯', '庚辰', '辛巳', '壬午', '癸未',
  '甲申', '乙酉', '丙戌', '丁亥', '戊子', '己丑', '庚寅', '辛卯', '壬辰', '癸巳',
  '甲午', '乙未', '丙申', '丁酉', '戊戌', '己亥', '庚子', '辛丑', '壬寅', '癸卯',
  '甲辰', '乙巳', '丙午', '丁未', '戊申', '己酉', '庚戌', '辛亥', '壬子', '癸丑',
  '甲寅', '乙卯', '丙辰', '丁巳', '戊午', '己未', '庚申', '辛酉', '壬戌', '癸亥',
]

const currentTimeGZ = computed(() => {
  return JIAZI_TIMES[timeIndex.value] || '甲子'
})

const currentPalaceName = computed(() => {
  const p = PALACE_NAMES[focusPalace.value]
  return p ? `${p.name} · ${p.gua}` : `第${focusPalace.value}宫`
})

// 地盘三奇六仪排布
const simulatedDiPan = computed(() => {
  // 阳遁顺布：戊己庚辛壬癸丁丙乙；阴遁逆布：戊乙丙丁癸辛庚己
  const res: string[] = []
  const order = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙']
  const startJu = localJu.value

  for (let i = 1; i <= 9; i++) {
    const diff = (i - startJu + 9) % 9
    const idx = localYangDun.value ? diff : (9 - diff) % 9
    res[i] = order[idx]!
  }
  return res
})

// 天盘星门模拟
const simulatedZhiFuPalace = computed(() => {
  const t = timeIndex.value
  return ((t + localJu.value) % 9) || 9
})

const simulatedZhiShiPalace = computed(() => {
  const t = timeIndex.value
  return ((t * 2 + localJu.value) % 9) || 1
})

const simulatedTian = computed(() => {
  const res: Record<number, { xing: string; men: string; shen: string; gan: string }> = {}
  const XINGS = ['天蓬', '天任', '天冲', '天辅', '天禽', '天心', '天柱', '天芮', '天英']
  const MENS = ['休门', '生门', '伤门', '杜门', '死门', '开门', '惊门', '死门', '景门']
  const SHENS = ['值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天', '值符']

  for (let p = 1; p <= 9; p++) {
    const offset = (p + timeIndex.value) % 9
    res[p] = {
      xing: XINGS[offset]!,
      men: MENS[(offset + 2) % 9]!,
      shen: SHENS[(offset + 4) % 9]!,
      gan: simulatedDiPan.value[(p + 3) % 9 || 9] || '乙',
    }
  }
  return res
})

function toggleDun(yd: boolean) {
  localYangDun.value = yd
  sfx.flip(0.06)
}

function setJu(j: number) {
  localJu.value = j
  sfx.blip()
}

function onTimeScroll() {
  sfx.tick()
}

function setFocusPalace(p: number) {
  focusPalace.value = p
  sfx.flip(0.04)
}

// 奇门大格计算
interface Formation {
  id: string
  name: string
  type: 'ji' | 'xiong'
  palace: number
  gua: string
  canon: string
  tactics: string
}

const activeFormations = computed<Formation[]>(() => {
  const list: Formation[] = []
  const di = simulatedDiPan.value
  const ti = simulatedTian.value

  for (let p = 1; p <= 9; p++) {
    const tGan = ti[p]?.gan
    const dGan = di[p]
    const gua = PALACE_NAMES[p]?.gua || ''

    if (tGan === '戊' && dGan === '丙') {
      list.push({
        id: `qfls-${p}`,
        name: '青龙返首（大吉）',
        type: 'ji',
        palace: p,
        gua,
        canon: '《烟波钓叟歌》：「戊加丙兮青龙反首，凡谋皆遂，举兵大捷，利见大人。」',
        tactics: '先声夺人，大展宏图。宜主动进取出师，谒贵营谋无不如意。',
      })
    }
    if (tGan === '丙' && dGan === '戊') {
      list.push({
        id: `fndx-${p}`,
        name: '飞鸟跌穴（大吉）',
        type: 'ji',
        palace: p,
        gua,
        canon: '《奇门秘笈》：「丙加戊兮飞鸟跌穴，百事吉利，坐收其功，不劳自获。」',
        tactics: '坐享其成，以静制动。宜安营待机，自有机缘福禄来归。',
      })
    }
    if (tGan === '乙' && dGan === '辛') {
      list.push({
        id: `qltz-${p}`,
        name: '青龙逃走（凶格）',
        type: 'xiong',
        palace: p,
        gua,
        canon: '《遁甲经》：「乙加辛兮青龙逃走，奴仆逃亡，六畜残伤，财散人离。」',
        tactics: '防范暗叛，固守门户。不可妄启兵端，谨防后院起火。',
      })
    }
    if (tGan === '辛' && dGan === '乙') {
      list.push({
        id: `bhck-${p}`,
        name: '白虎猖狂（凶格）',
        type: 'xiong',
        palace: p,
        gua,
        canon: '《兵机要诀》：「辛加乙兮白虎猖狂，家败人亡，远行遭殃，尊长有灾。」',
        tactics: '大凶险阻，慎防刀兵刑伤。宜偃旗息鼓，深沟高垒以避之。',
      })
    }
    if (tGan === '丁' && dGan === '癸') {
      list.push({
        id: `zqtj-${p}`,
        name: '朱雀投江（凶格）',
        type: 'xiong',
        palace: p,
        gua,
        canon: '《奇门遁甲》：「丁加癸兮朱雀投江，文书口舌，词讼淹留，音信断绝。」',
        tactics: '防文书陷阱与官司口舌，一切契约文书切须密勘。',
      })
    }
    if (tGan === '癸' && dGan === '丁') {
      list.push({
        id: `tbyj-${p}`,
        name: '螣蛇夭矫（凶格）',
        type: 'xiong',
        palace: p,
        gua,
        canon: '《烟波钓叟歌》：「癸加丁兮螣蛇夭矫，文书官司，火焚毒伤，惊恐不宁。」',
        tactics: '虚惊怪异，不可轻信流言，守真安分可解。',
      })
    }
    if (['开门', '休门', '生门'].includes(ti[p]?.men ?? '') && ['乙', '丙', '丁'].includes(tGan ?? '')) {
      list.push({
        id: `sqds-${p}`,
        name: '三奇得使（吉格）',
        type: 'ji',
        palace: p,
        gua,
        canon: '《遁甲符应经》：「三奇得使利行师，三吉门合三奇，战无不克，出入皆亨。」',
        tactics: '大将得令，势如破竹。宜调兵遣将、开疆拓土。',
      })
    }
  }

  // 若无自动触发大格，兜底展示基础奇门势态
  if (list.length === 0) {
    list.push({
      id: 'normal-1',
      name: '三奇布署 · 寻常阵势',
      type: 'ji',
      palace: focusPalace.value,
      gua: PALACE_NAMES[focusPalace.value]?.gua || '中宫',
      canon: '《烟波钓叟歌》：「三奇六仪循轨而行，星门和顺无冲克者，按兵不动，顺时而动。」',
      tactics: '平稳阵势，无大冲破，守常依理循序渐进。',
    })
  }

  return list
})

const jiFormations = computed(() => activeFormations.value.filter((f) => f.type === 'ji'))
const xiongFormations = computed(() => activeFormations.value.filter((f) => f.type === 'xiong'))

const filteredFormations = computed(() => {
  if (formationFilter.value === 'ji') return jiFormations.value
  if (formationFilter.value === 'xiong') return xiongFormations.value
  return activeFormations.value
})

const selectedFormation = ref<Formation | null>(null)

function selectFormation(fmt: Formation) {
  selectedFormation.value = fmt
  focusPalace.value = fmt.palace
  sfx.flip(0.04)
}

// 主客胜负判决
const battleVerdict = computed(() => {
  const p = focusPalace.value
  const tMen = simulatedTian.value[p]?.men || '休门'
  const isJiMen = ['开门', '休门', '生门'].includes(tMen)

  if (isJiMen) {
    return {
      status: '利客利进',
      relation: '天盘吉门发用 · 主动破阵',
      title: '主客兵机：此宫天盘吉门开张，大宜主动出击（利客）',
      desc: '天盘逢生旺吉门，气势在外。行军、经商、应考宜先声夺人，抢占先机，坐守反失其胜。',
      tone: 'tone-ji',
    }
  }
  return {
    status: '利主利守',
    relation: '地盘深沟高垒 · 坚壁清野',
    title: '主客兵机：此宫天盘受制，大宜坚壁清野以逸待劳（利主）',
    desc: '门迫或逢死伤之门，客军轻进必自招覆亡。此时宜守正自持，后发制人，待敌疲敝方可图之。',
    tone: 'tone-xiong',
  }
})

watch(
  () => props.pan,
  (newPan) => {
    localYangDun.value = newPan.yangDun
    localJu.value = newPan.ju
  },
  { deep: true },
)
</script>

<style scoped>
.qimen-displacement-workbench {
  margin: 2rem 0;
  padding: 1.75rem 1.5rem;
  background: var(--bg-paper, #faf7ee);
  border: 1px solid var(--border-stone, #dcd5c2);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  color: var(--text-ink, #1c1917);
  font-family: var(--font-serif, "Noto Serif SC", "Songti SC", "SimSun", serif);
  box-sizing: border-box;
}

:global(.dark) .qimen-displacement-workbench {
  background: #141210;
  border-color: #2c2723;
  color: #f5f5f4;
}

/* 顶栏 */
.qw-header {
  margin-bottom: 1.5rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid var(--border-stone, #e7e2d4);
}
:global(.dark) .qw-header {
  border-bottom-color: #2c2723;
}
.qwh-title-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}
.qwh-badge {
  font-size: 0.7rem;
  letter-spacing: 0.15em;
  padding: 0.2rem 0.6rem;
  background: rgba(153, 27, 27, 0.08);
  color: #991b1b;
  border: 1px solid rgba(153, 27, 27, 0.25);
}
:global(.dark) .qwh-badge {
  background: rgba(220, 38, 38, 0.15);
  color: #f87171;
}
.qwh-title {
  font-size: 1.35rem;
  font-weight: 500;
  margin: 0;
  letter-spacing: 0.05em;
}
.qwh-sub {
  font-size: 0.88rem;
  line-height: 1.65;
  color: #57534e;
  margin: 0;
}
:global(.dark) .qwh-sub {
  color: #a8a29e;
}

/* 控制台 */
.qw-control-deck {
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--border-stone, #e7e2d4);
  padding: 1rem 1.25rem;
  margin-bottom: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
:global(.dark) .qw-control-deck {
  background: rgba(255, 255, 255, 0.02);
  border-color: #2c2723;
}
.qw-deck-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem;
}
.qw-deck-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.qw-di-label {
  font-size: 0.8rem;
  color: #78716c;
}
:global(.dark) .qw-di-label {
  color: #a8a29e;
}
.qw-btn-group, .qw-ju-buttons {
  display: flex;
  gap: 0.35rem;
}
.qw-btn, .qw-ju-btn {
  padding: 0.25rem 0.65rem;
  font-size: 0.8rem;
  background: #ffffff;
  border: 1px solid #dcd5c2;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s ease;
}
:global(.dark) .qw-btn, :global(.dark) .qw-ju-btn {
  background: #1c1917;
  border-color: #38322c;
  color: #d6d3d1;
}
.qw-btn.active, .qw-ju-btn.active {
  background: #991b1b;
  color: #ffffff;
  border-color: #991b1b;
}

.qw-time-slider-box {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.qw-ts-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.qw-ts-val {
  font-size: 1rem;
  color: #991b1b;
}
:global(.dark) .qw-ts-val {
  color: #f87171;
}
.qw-ts-role {
  font-size: 0.75rem;
  color: #78716c;
}
:global(.dark) .qw-ts-role {
  color: #a8a29e;
}
.qw-range {
  width: 100%;
  accent-color: #991b1b;
}

/* 名格雷达 */
.qw-radar-panel {
  margin-bottom: 1.5rem;
}
.qwr-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 0.85rem;
}
.qwr-title-box {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}
.qwr-badge {
  font-size: 0.7rem;
  color: #b45309;
}
:global(.dark) .qwr-badge {
  color: #fbbf24;
}
.qwr-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 500;
}
.qwr-filter {
  display: flex;
  gap: 0.35rem;
}
.qwr-fbtn {
  padding: 0.2rem 0.6rem;
  font-size: 0.78rem;
  border: 1px solid #dcd5c2;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
}
:global(.dark) .qwr-fbtn {
  border-color: #38322c;
  color: #d6d3d1;
}
.qwr-fbtn.active {
  background: #1c1917;
  color: #ffffff;
  border-color: #1c1917;
}
:global(.dark) .qwr-fbtn.active {
  background: #f5f5f4;
  color: #1c1917;
}

.qwr-badges-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 0.85rem;
}
.qwr-card {
  background: #ffffff;
  border: 1px solid #e7e2d4;
  padding: 0.85rem 1rem;
  cursor: pointer;
  transition: all 0.15s ease;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
:global(.dark) .qwr-card {
  background: #1a1715;
  border-color: #2c2723;
}
.qwr-card:hover {
  border-color: #b45309;
}
.qwr-card.selected {
  border-color: #991b1b;
  box-shadow: 0 0 0 1px #991b1b;
  background: rgba(153, 27, 27, 0.02);
}
.qwr-card.ji {
  border-left: 3px solid #16a34a;
}
.qwr-card.xiong {
  border-left: 3px solid #dc2626;
}

.qwr-card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.qwr-name {
  font-size: 0.95rem;
  font-weight: 600;
}
.qwr-card.ji .qwr-name { color: #15803d; }
:global(.dark) .qwr-card.ji .qwr-name { color: #4ade80; }
.qwr-card.xiong .qwr-name { color: #dc2626; }
:global(.dark) .qwr-card.xiong .qwr-name { color: #f87171; }

.qwr-pal {
  font-size: 0.75rem;
  color: #78716c;
}
.qwr-canon {
  font-size: 0.82rem;
  line-height: 1.55;
  color: #44403c;
  margin: 0;
  font-style: italic;
}
:global(.dark) .qwr-canon {
  color: #d6d3d1;
}
.qwr-tactics {
  font-size: 0.78rem;
  color: #78716c;
}
:global(.dark) .qwr-tactics {
  color: #a8a29e;
}

/* 兵机演武沙盘 */
.qw-warfare-arena {
  background: #ffffff;
  border: 1px solid #dcd5c2;
  padding: 1.25rem 1.35rem;
}
:global(.dark) .qw-warfare-arena {
  background: #1a1715;
  border-color: #2c2723;
}
.qwa-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid #e7e2d4;
}
:global(.dark) .qwa-head {
  border-bottom-color: #2c2723;
}
.qwa-title-box {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}
.qwa-badge {
  font-size: 0.7rem;
  color: #78716c;
}
.qwa-title {
  font-size: 1.05rem;
  font-weight: 500;
  margin: 0;
}
.qwa-palace-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.qwa-pal-btn {
  padding: 0.2rem 0.5rem;
  font-size: 0.75rem;
  font-family: inherit;
  background: #faf7ee;
  border: 1px solid #dcd5c2;
  cursor: pointer;
}
:global(.dark) .qwa-pal-btn {
  background: #1c1917;
  border-color: #38322c;
  color: #d6d3d1;
}
.qwa-pal-btn.active {
  background: #991b1b;
  color: #fff;
  border-color: #991b1b;
}

.qwa-matrix-card {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 1.25rem;
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid #e7e2d4;
  padding: 1.25rem;
  margin-bottom: 1.25rem;
}
:global(.dark) .qwa-matrix-card {
  background: rgba(255, 255, 255, 0.02);
  border-color: #2c2723;
}
@media (max-width: 640px) {
  .qwa-matrix-card {
    grid-template-columns: 1fr;
    text-align: center;
  }
}

.qwa-side {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.qwa-role {
  font-size: 0.75rem;
  color: #78716c;
}
:global(.dark) .qwa-role {
  color: #a8a29e;
}
.qwa-element-box {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  font-size: 0.95rem;
}
.qwa-star {
  font-size: 1.15rem;
  font-weight: 600;
  color: #991b1b;
}
:global(.dark) .qwa-star {
  color: #f87171;
}
.qwa-desc {
  font-size: 0.8rem;
  line-height: 1.5;
  color: #78716c;
  margin: 0;
}

.qwa-vs {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}
.qwa-vs-tag {
  font-size: 0.85rem;
  font-weight: 700;
  padding: 0.25rem 0.6rem;
  border-radius: 2px;
  background: #1c1917;
  color: #fff;
}
:global(.dark) .qwa-vs-tag {
  background: #f5f5f4;
  color: #1c1917;
}
.qwa-vs-relation {
  font-size: 0.7rem;
  color: #78716c;
}

.qwa-verdict-box {
  padding: 1rem 1.25rem;
  border: 1px solid transparent;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.qwa-verdict-box.tone-ji {
  background: rgba(22, 163, 74, 0.06);
  border-color: rgba(22, 163, 74, 0.25);
  color: #14532d;
}
:global(.dark) .qwa-verdict-box.tone-ji {
  background: rgba(22, 163, 74, 0.12);
  color: #86efac;
}
.qwa-verdict-box.tone-xiong {
  background: rgba(220, 38, 38, 0.06);
  border-color: rgba(220, 38, 38, 0.25);
  color: #7f1d1d;
}
:global(.dark) .qwa-verdict-box.tone-xiong {
  background: rgba(220, 38, 38, 0.12);
  color: #fca5a5;
}

.qwa-vb-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
}
.qwa-vb-text {
  font-size: 0.85rem;
  line-height: 1.6;
  margin: 0;
}
.qwa-vb-quote {
  font-size: 0.82rem;
  font-style: italic;
  line-height: 1.6;
  margin: 0.35rem 0 0;
  padding-left: 0.75rem;
  border-left: 2px solid currentColor;
  opacity: 0.85;
}
</style>
