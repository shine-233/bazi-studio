<script setup lang="ts">
/**
 * 小六壬 · 武侯马前神课（三宫时空连断与指节流转）
 * ==========================================================
 * 《诸葛马前课》秘传：手拈三数，指历六神。
 * 1. 初宫（先机·事起）➔ 中宫（自身·事变）➔ 末宫（归宿·事成）三宫时空连断。
 * 2. 掌诀三指六节交互与六宫轮转盘。
 * 3. 诸葛马前六星歌诀、时空方位、物数类象与应期刻度。
 * 4. 纯正 StyleKit 朱墨刻本双轨分格与金石印章。
 */
import { computed, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import VermilionSeal from './VermilionSeal.vue'

type Gong = '大安' | '留连' | '速喜' | '赤口' | '小吉' | '空亡'

interface GongDetail {
  name: Gong
  judge: '吉' | '凶' | '小吉'
  element: string
  wuxing: '木' | '火' | '土' | '金' | '水'
  direction: string
  timing: string
  numbers: string
  verse: string
  tip: string
  aspectAction: string
}

const GONGS: GongDetail[] = [
  {
    name: '大安',
    judge: '吉',
    element: '震木 · 青龙',
    wuxing: '木',
    direction: '正东 · 震方',
    timing: '春季孟仲、甲乙寅卯日辰，辰巳时交泰',
    numbers: '一、四、七',
    verse: '大安事事昌，求谋在南方。失物寻即见，行人便书信。身疾从安泰，行人有动向。',
    tip: '心安事顺，守静持重。所谋已有坚实根基，顺应常理徐行，切勿妄动躁进。',
    aspectAction: '求财求谋大吉，文书契约顺遂，出行平妥，病体初愈，久滞得通。',
  },
  {
    name: '留连',
    judge: '凶',
    element: '巽木 · 玄武',
    wuxing: '木',
    direction: '东南 · 巽方',
    timing: '交春之后、四季辰巳日，时机反复淹留',
    numbers: '二、五、八',
    verse: '留连事难成，求谋日未明。官事只宜缓，去者未回程。失物当空失，提防小人侵。',
    tip: '事机淹留，反复多滞。慎防暗地迁延、口舌掣肘，事多稽迟，当敛神静待转机。',
    aspectAction: '官讼宜缓不宜急，行人未动，财利迟缓，谋事需三思而徐图。',
  },
  {
    name: '速喜',
    judge: '吉',
    element: '离火 · 朱雀',
    wuxing: '火',
    direction: '正南 · 离方',
    timing: '夏令炎炎、丙丁巳午日，午未时最神速',
    numbers: '三、六、九',
    verse: '速喜喜来临，求财向南行。失物申未见，行人立便寻。官事有贵人，身疾得安康。',
    tip: '喜信将至，捷报有期。所谋之事旬日内见端倪，吉星临照，宜奋发决断，莫失先机。',
    aspectAction: '谋事即成，求财得利，行人立至，寻物自现，虚惊自退。',
  },
  {
    name: '赤口',
    judge: '凶',
    element: '兑金 · 白虎',
    wuxing: '金',
    direction: '正西 · 兑方',
    timing: '秋令杀伐、庚辛申酉日，申酉时有警',
    numbers: '四、七、十',
    verse: '赤口主口舌，官事且紧防。失物急寻觅，行人有惊慌。六畜多怪异，更防被犬伤。',
    tip: '口舌交攻，刑讼之象。目下宜谨言慎行，避防文书破损与口角争竞，退步自保。',
    aspectAction: '防口舌是非，忌交涉签约，警惕是非刑伤，出行慎防阻遏。',
  },
  {
    name: '小吉',
    judge: '小吉',
    element: '坎水 · 六合',
    wuxing: '水',
    direction: '正北 · 坎方',
    timing: '冬令凝重、壬癸亥子日，子丑时见人和',
    numbers: '一、五、七',
    verse: '小吉最吉昌，路上好商量。阴人来报喜，失物在坤方。行人即便至，交关甚是良。',
    tip: '人和感通，阴骘相扶。微有所获，虽非开阖宏猷，然端稳遂意，谋为顺达。',
    aspectAction: '交易得和，求谋小通，多得阴人贵人提携，出行交游吉利。',
  },
  {
    name: '空亡',
    judge: '凶',
    element: '中宫土 · 腾蛇',
    wuxing: '土',
    direction: '中央 · 戊己方',
    timing: '季月辰戌丑未日，时机虚掷无定',
    numbers: '三、六、九',
    verse: '空亡事不祥，阴人多乖张。求财无利益，行人有灾殃。失物寻不见，官事有刑伤。',
    tip: '气运沉潜，音信虚妄。时机未备，强取反生刑伤，当养晦守虚，静候乾坤复泰。',
    aspectAction: '诸事暂缓，不可轻信人言，避防暗算失财，宜静守修持。',
  },
]

const mode = ref<'one' | 'three' | 'auto' | 'manual'>('three')
const viewMode = ref<'hand' | 'wheel'>('hand')
const manualCount = ref(0)
const manualCurrent = ref(0)
const oneNum = ref('')
const threeNums = ref<{ a: string; b: string; c: string }>({ a: '', b: '', c: '' })
const question = ref('')
const result = ref<number | null>(null)
const walking = ref(false)
const walkIdx = ref(0)

// 三宫连断结构
interface ThreePalacesRecord {
  chu: { idx: number; gong: GongDetail; stage: '初宫·先机事起' }
  zhong: { idx: number; gong: GongDetail; stage: '中宫·自身事变' }
  mo: { idx: number; gong: GongDetail; stage: '末宫·归宿事成' }
  shengkeRelation: string
  verdictText: string
}

const threePalaces = ref<ThreePalacesRecord | null>(null)

/** 手动指节掐算：点击关节步进 */
function pinchJoint(idx: number): void {
  if (walking.value) return
  if (mode.value !== 'manual') {
    peekGong(GONGS[idx]!)
    return
  }
  manualCount.value++
  manualCurrent.value = idx
  walkIdx.value = idx
  result.value = idx
  sfx.woodClack(0.05)
}

function startManual(): void {
  mode.value = 'manual'
  manualCount.value = 1
  manualCurrent.value = 0
  walkIdx.value = 0
  result.value = 0
  threePalaces.value = null
  sfx.toggle()
  toast('已开启掌上掐指模式：依次点按指节，亲手掐算出落宫')
}

function peekGong(g: GongDetail): void {
  if (walking.value) return
  sfx.blip()
  toast(`${g.name}（${g.judge}）：${g.tip}`, 4600)
}

/** 点数路径与三宫落点 */
function computeThreePath(a: number, b: number, c: number): { path: number[]; chuIdx: number; zhongIdx: number; moIdx: number } {
  const path: number[] = []
  let cur = 0 // 自大安起
  for (let i = 0; i < a - 1; i++) { cur = (cur + 1) % 6; path.push(cur) }
  const chuIdx = cur
  path.push(chuIdx)

  for (let i = 0; i < b - 1; i++) { cur = (cur + 1) % 6; path.push(cur) }
  const zhongIdx = cur
  path.push(zhongIdx)

  for (let i = 0; i < c - 1; i++) { cur = (cur + 1) % 6; path.push(cur) }
  const moIdx = cur
  path.push(moIdx)

  return { path, chuIdx, zhongIdx, moIdx }
}

function parseNum(s: string): number {
  const n = Math.floor(Math.abs(Number(s)))
  if (!Number.isFinite(n) || n <= 0) return 1
  return ((n - 1) % 108) + 1
}

function deduceThreeGongsVerdict(g1: GongDetail, g2: GongDetail, g3: GongDetail): { shengke: string; text: string } {
  const e1 = g1.wuxing
  const e2 = g2.wuxing
  const e3 = g3.wuxing

  const shengke = `起因【${g1.name}·${e1}】➔ 经过【${g2.name}·${e2}】➔ 结局【${g3.name}·${e3}】`
  let text = ''

  if (g3.judge === '吉') {
    if (g1.judge === '吉' && g2.judge === '吉') {
      text = '三神纯吉，自始至终如鱼得水。所谋有成，贵人暗合，顺水推舟立奏凯歌。'
    } else if (g1.judge === '凶' || g2.judge === '凶') {
      text = '先逆后顺，起初虽有阻隔稽迟，中途经调停拨转，终得速喜大安之庇，柳暗花明。'
    } else {
      text = '事势平实稳进，末传得吉神照拂，乘旺决断，吉无不利。'
    }
  } else if (g3.judge === '小吉') {
    text = '事有小成，和合吉畅。虽非宏伟开拓之象，然人情通达，阴骘相扶，终归安详顺达。'
  } else {
    if (g1.judge === '吉') {
      text = '先吉后凶，起初势头虽盛，然末传逢空亡赤口，防虎头蛇尾、节外生枝，宜收敛防变。'
    } else {
      text = '气运反复受阻，目下时机未至，宜持重韬光养晦，切忌孤注一掷与妄动躁进。'
    }
  }

  return { shengke, text }
}

async function cast(): Promise<void> {
  if (walking.value) return
  let nums: [number, number, number]
  const lunar = Solar.fromDate(new Date()).getLunar()
  if (mode.value === 'auto') {
    nums = [Math.abs(lunar.getMonth()), lunar.getDay(), (((new Date().getHours() + 1) % 24) >> 1) + 1]
  } else if (mode.value === 'one') {
    const n = parseNum(oneNum.value)
    nums = [n, n, n]
  } else {
    nums = [parseNum(threeNums.value.a), parseNum(threeNums.value.b), parseNum(threeNums.value.c)]
  }

  const { path, chuIdx, zhongIdx, moIdx } = computeThreePath(...nums)
  walking.value = true
  result.value = null
  threePalaces.value = null

  const animStart = Math.max(0, path.length - 36)
  for (let i = animStart; i < path.length; i++) {
    walkIdx.value = path[i]!
    sfx.tick()
    await new Promise((r) => setTimeout(r, Math.max(50, 180 - (i - animStart) * 4)))
  }

  result.value = moIdx
  walkIdx.value = moIdx
  walking.value = false
  sfx.gong()

  const gChu = GONGS[chuIdx]!
  const gZhong = GONGS[zhongIdx]!
  const gMo = GONGS[moIdx]!
  const { shengke, text } = deduceThreeGongsVerdict(gChu, gZhong, gMo)

  threePalaces.value = {
    chu: { idx: chuIdx, gong: gChu, stage: '初宫·先机事起' },
    zhong: { idx: zhongIdx, gong: gZhong, stage: '中宫·自身事变' },
    mo: { idx: moIdx, gong: gMo, stage: '末宫·归宿事成' },
    shengkeRelation: shengke,
    verdictText: text,
  }
}

const gongInfo = computed(() => (result.value === null ? null : GONGS[result.value]!))

const todayText = computed(() => {
  const l = Solar.fromDate(new Date()).getLunar()
  return `今日时令：${l.getYearInGanZhi()}年 ${l.getMonthInChinese()}月${l.getDayInChinese()} ${l.getTimeZhi()}时`
})
</script>

<template>
  <div class="xlr-wrap">
    <div class="card head-card" v-reveal="0">
      <div class="card-bar">
        <div>
          <span class="eyebrow font-mono">ZHUGE SIX-PALACE INSTANT FORECAST</span>
          <h2>小六壬 · 武侯马前神课</h2>
        </div>
        <VermilionSeal text="马前速课" size="sm" shape="square" tip="武侯钤印" />
      </div>
      <p class="sub">
        《诸葛马前课》云：「手拈三数，指历六神。大安身泰，留连迟疑，速喜亨通，赤口官非，小吉人和，空亡音稀。」
        凡遇仓促临机、进退维谷之际，信手报数，依掌诀指节轮推，立见吉凶应验之期。
      </p>

      <div class="mode-row">
        <button class="ghost m-btn" :class="{ on: mode === 'three' }" @click="mode = 'three'; sfx.blip()">
          <span class="btn-glyph font-mono">III</span> 报三个数 · 三宫连断
        </button>
        <button class="ghost m-btn" :class="{ on: mode === 'auto' }" @click="mode = 'auto'; sfx.blip()">
          <span class="btn-glyph font-mono">⌛</span> 月日时辰起课
        </button>
        <button class="ghost m-btn" :class="{ on: mode === 'one' }" @click="mode = 'one'; sfx.blip()">
          <span class="btn-glyph font-mono">I</span> 报一个数 · 随心触机
        </button>
        <button class="ghost m-btn" :class="{ on: mode === 'manual' }" @click="startManual()">
          <span class="btn-glyph font-mono">✋</span> 掌上自主掐指
        </button>
      </div>

      <div v-if="mode === 'three'" class="in-row three">
        <div class="input-field">
          <label class="font-mono">第一数（天机·起因）</label>
          <input v-model="threeNums.a" type="number" min="1" placeholder="如 7" />
        </div>
        <div class="input-field">
          <label class="font-mono">第二数（自身·过程）</label>
          <input v-model="threeNums.b" type="number" min="1" placeholder="如 12" />
        </div>
        <div class="input-field">
          <label class="font-mono">第三数（地数·结局）</label>
          <input v-model="threeNums.c" type="number" min="1" placeholder="如 5" />
        </div>
      </div>

      <div v-else-if="mode === 'one'" class="in-row">
        <input v-model="oneNum" type="number" min="1" placeholder="信手拈得一数，如 108" />
      </div>

      <div v-else-if="mode === 'manual'" class="manual-guide">
        <span class="m-tip">自主掐指：以大安起第一步，依「食指根 ➔ 食指尖 ➔ 中指尖 ➔ 无名指尖 ➔ 无名指根 ➔ 中指根」顺推点按。</span>
      </div>

      <div v-if="mode !== 'auto' && mode !== 'manual'" class="in-row q-row">
        <input v-model="question" type="text" placeholder="所问何事（如：岁运谋迁、求财合伙、音信应期；可不填）" />
      </div>

      <div class="go-row">
        <button v-if="mode !== 'manual'" class="cast-btn" :disabled="walking" @click="cast()">
          ☯ {{ walking ? '指间神机飞走中…' : '诚意起课 · 掐指演神' }}
        </button>
        <div v-else class="manual-actions">
          <button class="cast-btn" @click="pinchJoint((manualCurrent + 1) % 6)">➔ 掐下一步（第 {{ manualCount + 1 }} 步）</button>
          <button class="ghost small" @click="manualCount = 1; manualCurrent = 0; walkIdx = 0; result = 0; sfx.toggle()">重归大安</button>
        </div>
        <span class="note font-mono">{{ todayText }}</span>
      </div>
    </div>

    <!-- 掌诀图与六宫盘 -->
    <div class="card palm-card" v-reveal="60">
      <div class="card-bar">
        <h3>{{ viewMode === 'hand' ? '诸葛马前 · 三指六节掌诀仪' : '小六壬 · 六神璇玑轮转盘' }}</h3>
        <div class="view-toggles">
          <button class="ghost small v-toggle" :class="{ on: viewMode === 'hand' }" @click="viewMode = 'hand'; sfx.blip()">✋ 掌诀经纬</button>
          <button class="ghost small v-toggle" :class="{ on: viewMode === 'wheel' }" @click="viewMode = 'wheel'; sfx.blip()">☯ 六宫方印</button>
        </div>
      </div>

      <!-- 掌诀图视图 -->
      <div v-if="viewMode === 'hand'" class="hand-wrap">
        <div class="hand-diagram">
          <!-- 食指：上节留连(1)，下节大安(0) -->
          <div class="finger f-index">
            <div class="f-cap">食指</div>
            <button
              class="joint" :class="{ hot: walkIdx === 1, done: result === 1, sel: manualCurrent === 1 && mode === 'manual' }"
              @click="pinchJoint(1)"
            >
              <b class="j-name">留连</b>
              <span class="j-judge bad">凶</span>
              <span class="j-ele">巽木</span>
            </button>
            <div class="joint-crease"></div>
            <button
              class="joint" :class="{ hot: walkIdx === 0, done: result === 0, sel: manualCurrent === 0 && mode === 'manual' }"
              @click="pinchJoint(0)"
            >
              <b class="j-name">大安</b>
              <span class="j-judge good">吉</span>
              <span class="j-ele">震木</span>
            </button>
          </div>

          <!-- 中指：上节速喜(2)，下节空亡(5) -->
          <div class="finger f-middle">
            <div class="f-cap">中指</div>
            <button
              class="joint" :class="{ hot: walkIdx === 2, done: result === 2, sel: manualCurrent === 2 && mode === 'manual' }"
              @click="pinchJoint(2)"
            >
              <b class="j-name">速喜</b>
              <span class="j-judge good">吉</span>
              <span class="j-ele">离火</span>
            </button>
            <div class="joint-crease"></div>
            <button
              class="joint" :class="{ hot: walkIdx === 5, done: result === 5, sel: manualCurrent === 5 && mode === 'manual' }"
              @click="pinchJoint(5)"
            >
              <b class="j-name">空亡</b>
              <span class="j-judge bad">凶</span>
              <span class="j-ele">中土</span>
            </button>
          </div>

          <!-- 无名指：上节赤口(3)，下节小吉(4) -->
          <div class="finger f-ring">
            <div class="f-cap">无名指</div>
            <button
              class="joint" :class="{ hot: walkIdx === 3, done: result === 3, sel: manualCurrent === 3 && mode === 'manual' }"
              @click="pinchJoint(3)"
            >
              <b class="j-name">赤口</b>
              <span class="j-judge bad">凶</span>
              <span class="j-ele">兑金</span>
            </button>
            <div class="joint-crease"></div>
            <button
              class="joint" :class="{ hot: walkIdx === 4, done: result === 4, sel: manualCurrent === 4 && mode === 'manual' }"
              @click="pinchJoint(4)"
            >
              <b class="j-name">小吉</b>
              <span class="j-judge mid">小吉</span>
              <span class="j-ele">坎水</span>
            </button>
          </div>

          <div class="palm-belly">
            <span class="palm-title font-mono">MARCH BEFORE HORSE</span>
            <span class="palm-sub">顺时针六节循环 · 自大安起</span>
          </div>
        </div>
      </div>

      <!-- 六宫轮转盘视图 -->
      <div v-else class="palm">
        <button
          v-for="(g, i) in GONGS" :key="g.name"
          class="gong" :class="{ hot: walking && walkIdx === i, done: !walking && result === i }"
          :style="{ '--i': i }"
          @click="peekGong(g)"
        >
          <b>{{ g.name }}</b>
          <span class="judge" :class="{ good: g.judge === '吉', mid: g.judge === '小吉' }">{{ g.judge }}</span>
          <span class="ele-tag font-mono">{{ g.wuxing }}</span>
        </button>
        <div class="palm-core font-mono">诸葛<span>马前</span>神课</div>
      </div>

      <!-- 三宫连断时空流转卡 -->
      <div v-if="threePalaces && !walking" class="three-palaces-flow" v-reveal="100">
        <div class="flow-head">
          <span class="fh-eyebrow font-mono">THREE PALACES TEMPORAL CAUSALITY</span>
          <h4 class="fh-title">三宫时空连断 · 事机盈缩演化</h4>
          <span class="fh-shengke font-mono">{{ threePalaces.shengkeRelation }}</span>
        </div>

        <div class="palaces-cards-row">
          <!-- 初宫 -->
          <div class="tp-card" :class="threePalaces.chu.gong.judge">
            <div class="tp-stage-badge font-mono">{{ threePalaces.chu.stage }}</div>
            <div class="tp-gong-title">
              <span class="tp-name">{{ threePalaces.chu.gong.name }}</span>
              <span class="tp-judge">{{ threePalaces.chu.gong.judge }}</span>
            </div>
            <span class="tp-ele font-mono">{{ threePalaces.chu.gong.element }}</span>
            <p class="tp-tip">{{ threePalaces.chu.gong.tip }}</p>
          </div>

          <div class="tp-arrow font-mono">➔</div>

          <!-- 中宫 -->
          <div class="tp-card" :class="threePalaces.zhong.gong.judge">
            <div class="tp-stage-badge font-mono">{{ threePalaces.zhong.stage }}</div>
            <div class="tp-gong-title">
              <span class="tp-name">{{ threePalaces.zhong.gong.name }}</span>
              <span class="tp-judge">{{ threePalaces.zhong.gong.judge }}</span>
            </div>
            <span class="tp-ele font-mono">{{ threePalaces.zhong.gong.element }}</span>
            <p class="tp-tip">{{ threePalaces.zhong.gong.tip }}</p>
          </div>

          <div class="tp-arrow font-mono">➔</div>

          <!-- 末宫 -->
          <div class="tp-card final" :class="threePalaces.mo.gong.judge">
            <div class="tp-stage-badge font-mono">{{ threePalaces.mo.stage }}</div>
            <div class="tp-gong-title">
              <span class="tp-name">{{ threePalaces.mo.gong.name }}</span>
              <span class="tp-judge">{{ threePalaces.mo.gong.judge }}</span>
            </div>
            <span class="tp-ele font-mono">{{ threePalaces.mo.gong.element }}</span>
            <p class="tp-tip">{{ threePalaces.mo.gong.tip }}</p>
          </div>
        </div>

        <div class="flow-verdict-box">
          <p class="fv-text"><b>三宫通断：</b>{{ threePalaces.verdictText }}</p>
        </div>
      </div>

      <!-- 落定之宫详断 -->
      <transition name="popv">
        <div v-if="gongInfo && !walking" class="verdict" v-reveal="120">
          <div class="verdict-banner">
            <span class="tag gold">{{ gongInfo.name }}落宫</span>
            <span class="tag">{{ gongInfo.judge === '小吉' ? '半吉' : gongInfo.judge }}</span>
            <span class="tag font-mono">{{ gongInfo.element }}</span>
            <span class="tag font-mono">方位：{{ gongInfo.direction }}</span>
            <span class="tag font-mono">物数：{{ gongInfo.numbers }}</span>
            <span v-if="question.trim()" class="tag red">问：{{ question.trim().slice(0, 16) }}</span>
          </div>

          <div class="verdict-grid">
            <div class="vg-cell">
              <span class="vg-k font-mono">机变行止</span>
              <p class="vg-v">{{ gongInfo.tip }}</p>
            </div>
            <div class="vg-cell">
              <span class="vg-k font-mono">百事克应</span>
              <p class="vg-v">{{ gongInfo.aspectAction }}</p>
            </div>
            <div class="vg-cell">
              <span class="vg-k font-mono">应期时宪</span>
              <p class="vg-v">{{ gongInfo.timing }}</p>
            </div>
          </div>

          <blockquote class="v-verse">
            <span class="verse-cap font-mono">《马前六星断歌》</span>
            {{ gongInfo.verse }}
          </blockquote>
          <p class="note">小六壬主速占当下眼前机变。若关涉终身命格、十年大限与重大家宅，当以八字紫微同参。</p>
        </div>
      </transition>

      <p v-if="walking" class="note center-note font-mono">指端飞走，正历【{{ GONGS[walkIdx]?.name }}】之宫…</p>
    </div>
  </div>
</template>

<style scoped>
.xlr-wrap { display: grid; gap: var(--sp-4); }
.head-card .card-bar { display: flex; justify-content: space-between; align-items: flex-start; }
.eyebrow { font-size: 10px; letter-spacing: 0.18em; color: var(--dim); }
.head-card .sub { line-height: var(--lh-loose); margin-top: 6px; }
.mode-row { display: flex; gap: var(--sp-2); flex-wrap: wrap; margin: var(--sp-3) 0; }
.m-btn { padding: 6px 14px; font-size: 0.88rem; display: flex; align-items: center; gap: 6px; }
.m-btn.on {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}
.btn-glyph { font-size: 11px; opacity: 0.8; }

.in-row { display: flex; gap: var(--sp-2); margin-bottom: var(--sp-3); }
.in-row.three { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; }
.input-field { display: flex; flex-direction: column; gap: 4px; }
.input-field label { font-size: 10px; color: var(--dim); }
.in-row input { width: 100%; }
.in-row.q-row { max-width: 520px; }
.go-row { display: flex; align-items: center; gap: var(--sp-3); flex-wrap: wrap; margin-top: 6px; }
.cast-btn { font-size: 0.95rem; padding: 8px 18px; }

.palm-card { text-align: center; }
.palm-card .card-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.view-toggles { display: flex; gap: 6px; }
.v-toggle.on { border-color: var(--gold); color: var(--gold); background: color-mix(in srgb, var(--gold) 8%, transparent); }

/* 掌诀图 */
.hand-wrap { display: flex; justify-content: center; padding: 12px 0; }
.hand-diagram {
  display: flex; gap: 12px; align-items: flex-end; justify-content: center;
  position: relative;
  padding: 18px 24px 70px;
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 6px;
}
.finger { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.f-cap { font-size: 11px; color: var(--dim); font-family: var(--serif); margin-bottom: 2px; }
.joint {
  width: 76px; height: 68px;
  border-radius: 4px;
  border: 1px solid var(--border-stone, #dcd5c2);
  background: #fff;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.joint:hover { border-color: var(--gold); }
.joint.hot { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 12%, #fff); transform: scale(1.04); }
.joint.done { border-color: var(--red); border-top: 3px solid var(--red); background: color-mix(in srgb, var(--red) 6%, #fff); }
.joint.sel { outline: 2px dashed var(--gold); }
.j-name { font-size: 0.95rem; font-family: var(--serif); color: var(--fg); }
.j-judge { font-size: 9px; padding: 1px 4px; border-radius: 2px; }
.j-judge.good { background: #fef3c7; color: #b45309; }
.j-judge.bad { background: #fee2e2; color: #dc2626; }
.j-judge.mid { background: #e0f2fe; color: #0284c7; }
.j-ele { font-size: 9px; color: var(--dim); }
.joint-crease { width: 36px; height: 1px; background: var(--line, #e2dac8); margin: 1px 0; }

.palm-belly {
  position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
  display: flex; flex-direction: column; align-items: center; gap: 2px;
}
.palm-title { font-size: 10px; letter-spacing: 0.14em; color: var(--dim); }
.palm-sub { font-size: 0.8rem; color: var(--dim); }

/* 六宫轮转盘 */
.palm { position: relative; width: 320px; height: 320px; margin: var(--sp-2) auto var(--sp-3); }
.gong {
  position: absolute;
  width: 84px; height: 84px;
  left: calc(50% + 118px * cos(var(--i) * 60deg - 90deg) - 42px);
  top: calc(50% + 118px * sin(var(--i) * 60deg - 90deg) - 42px);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel);
  color: var(--fg);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  cursor: pointer;
  transition: all 0.15s ease;
}
.gong:hover { border-color: var(--gold); background: var(--panel-3); }
.gong b { font-family: var(--serif); font-size: var(--fs-body); font-weight: 500; }
.judge { font-size: var(--fs-note); color: var(--dim); }
.judge.good { color: var(--gold); }
.ele-tag { font-size: 9px; color: var(--dim); }
.gong.hot { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 12%, var(--inset)); transform: scale(1.05); }
.gong.done { border-color: var(--gold); border-top: var(--rule-head) solid var(--gold); outline: var(--rule-hair) solid var(--gold); }
.palm-core {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
  width: 96px; height: 96px; border-radius: 50%;
  border: 1px dashed var(--line);
  display: flex; align-items: center; justify-content: center;
  font-size: 0.85rem; color: var(--dim); letter-spacing: 0.12em;
}

/* 三宫连断流转卡 */
.three-palaces-flow {
  margin: var(--sp-4) 0;
  padding: 14px;
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  text-align: left;
}
.flow-head { margin-bottom: 12px; }
.fh-eyebrow { font-size: 9px; letter-spacing: 0.16em; color: var(--dim); }
.fh-title { margin: 2px 0 4px; font-size: 1.05rem; font-family: var(--serif); color: var(--fg); }
.fh-shengke { font-size: 10px; color: var(--gold); letter-spacing: 0.08em; }

.palaces-cards-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  align-items: center;
  gap: 8px;
}
@media (max-width: 680px) {
  .palaces-cards-row { grid-template-columns: 1fr; }
  .tp-arrow { text-align: center; transform: rotate(90deg); }
}
.tp-card {
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 10px 12px;
  display: flex; flex-direction: column; gap: 4px;
}
.tp-card.final { border-color: var(--gold); border-top: 3px solid var(--gold); }
.tp-stage-badge { font-size: 9px; color: var(--dim); letter-spacing: 0.1em; }
.tp-gong-title { display: flex; justify-content: space-between; align-items: baseline; }
.tp-name { font-size: 1.05rem; font-family: var(--serif); font-weight: 600; color: var(--fg); }
.tp-judge { font-size: 10px; color: var(--gold); }
.tp-ele { font-size: 10px; color: var(--dim); }
.tp-tip { margin: 4px 0 0; font-size: 0.8rem; line-height: 1.4; color: var(--dim); }
.tp-arrow { font-size: 1.1rem; color: var(--dim); text-align: center; }

.flow-verdict-box {
  margin-top: 12px;
  padding: 10px 12px;
  background: #fff;
  border-left: 2px solid var(--gold);
  border-radius: 2px;
}
.fv-text { margin: 0; font-size: 0.88rem; line-height: 1.6; color: var(--fg); }

/* 落定之宫详断 */
.verdict {
  margin-top: var(--sp-4);
  padding: 16px;
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  text-align: left;
}
.verdict-banner { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 14px; }
.verdict-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}
.vg-cell {
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 10px 12px;
}
.vg-k { font-size: 9px; letter-spacing: 0.12em; color: var(--dim); }
.vg-v { margin: 4px 0 0; font-size: 0.85rem; line-height: 1.5; color: var(--fg); }

.v-verse {
  margin: var(--sp-3) 0 0;
  padding: 10px 14px;
  background: var(--panel-2, #f5f2e9);
  border-left: 2px solid var(--gold);
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--dim);
}
.verse-cap { display: block; font-size: 9px; color: var(--gold); margin-bottom: 2px; }
.center-note { text-align: center; margin-top: 10px; }
</style>
