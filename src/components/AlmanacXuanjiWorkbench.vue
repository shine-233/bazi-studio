<script setup lang="ts">
/**
 * AlmanacXuanjiWorkbench.vue
 * 《协纪辨方书》择吉璇玑与神煞飞星台
 *
 * 恪遵清乾隆钦定《四库全书·协纪辨方书》与《时宪书》正统法度：
 * 1. 六大民生择吉事由（嫁娶订盟、移徙入宅、开市纳财、祈福开光、动土修造、出行赴任）。
 * 2. 巡天六十日干支神煞推演引擎（建除十二神、黄黑道十二天神、干支冲煞、岁破三煞综合考量）。
 * 3. 避忌主事属相（逢冲避忌法则：“吉神虽集，冲命则凶”）。
 * 4. 建除十二值神玄关互动盘与《协纪辨方书》卷首原典考辨。
 * 5. 八方九宫岁煞与吉神罗盘（喜神、财神、福神、太岁、岁破、三煞定向）。
 * 6. 纯正 StyleKit Editorial 宣纸双轨与朱砂印章视觉。
 */
import { computed, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import VermilionSeal from './VermilionSeal.vue'

interface Props {
  currentDate?: Date
}

const props = withDefaults(defineProps<Props>(), {
  currentDate: () => new Date(),
})

const emit = defineEmits<{
  (e: 'select-date', date: Date): void
}>()

/* ---------- 1. 六大民生择吉事由 ---------- */
interface AuspiciousPurpose {
  id: string
  name: string
  seal: string
  summary: string
  yis: string[]
  jis: string[]
  idealZhiXing: string[]
  avoidZhiXing: string[]
}

const PURPOSES: AuspiciousPurpose[] = [
  {
    id: 'marriage',
    name: '嫁娶订盟',
    seal: '永结鸾俦',
    summary: '执礼合卺，白头永谐。重在青龙、天德、定成二日，最忌破日、闭日及孤鸾寡宿。',
    yis: ['嫁娶', '纳采', '订盟', '纳婿', '问名'],
    jis: ['破土', '安葬', '破日', '诸事不宜'],
    idealZhiXing: ['定', '成', '开'],
    avoidZhiXing: ['破', '闭', '收'],
  },
  {
    id: 'move',
    name: '移徙入宅',
    seal: '乔木莺迁',
    summary: '卜云其吉，乔木莺迁。须避岁破、三煞、归忌，喜开日、成日，生旺纳气。',
    yis: ['移徙', '入宅', '安床', '安香', '出火'],
    jis: ['破日', '破土', '动土', '诸事不宜'],
    idealZhiXing: ['开', '成', '定'],
    avoidZhiXing: ['破', '闭', '危'],
  },
  {
    id: 'market',
    name: '开市纳财',
    seal: '商贾亨通',
    summary: '财源辐辏，商贾亨通。重在天财、禄位、满日、开日，忌劫煞、大耗与收日。',
    yis: ['开市', '交易', '立券', '纳财', '挂匾'],
    jis: ['破土', '安葬', '破日', '诸事不宜'],
    idealZhiXing: ['满', '成', '开'],
    avoidZhiXing: ['破', '闭', '收'],
  },
  {
    id: 'pray',
    name: '祈福开光',
    seal: '灵明昭格',
    summary: '达于灵明，降福孔皆。喜黄道明堂、玉堂、除日（去秽）、成日，诚敬格天。',
    yis: ['祈福', '祭祀', '开光', '斋醮', '酬神', '塑绘'],
    jis: ['嫁娶', '开市', '诸事不宜'],
    idealZhiXing: ['除', '成', '开'],
    avoidZhiXing: ['破', '建'],
  },
  {
    id: 'build',
    name: '动土修造',
    seal: '百堵齐兴',
    summary: '筑室百堵，大吉大利。慎避太岁、岁破、三煞方，喜平水、定日，忌建日伤龙。',
    yis: ['动土', '修造', '竖柱', '上梁', '破土'],
    jis: ['诸事不宜', '入宅', '嫁娶'],
    idealZhiXing: ['平', '定', '成'],
    avoidZhiXing: ['建', '破', '危'],
  },
  {
    id: 'travel',
    name: '出行赴任',
    seal: '道坦且平',
    summary: '乘时乘运，道坦且平。利驿马、开日、司命吉神，避天牢、白虎与截路空亡。',
    yis: ['出行', '赴任', '登程', '上任'],
    jis: ['破日', '诸事不宜'],
    idealZhiXing: ['开', '成', '平'],
    avoidZhiXing: ['破', '闭'],
  },
]

const selectedPurposeId = ref('marriage')
const currentPurpose = computed(() => PURPOSES.find(p => p.id === selectedPurposeId.value) || PURPOSES[0]!)

/* ---------- 2. 主事属相逢冲避忌 ---------- */
const ZODIAC_LIST = [
  { name: '不限', branch: '', chong: '' },
  { name: '鼠 (子)', branch: '子', chong: '马' },
  { name: '牛 (丑)', branch: '丑', chong: '羊' },
  { name: '虎 (寅)', branch: '寅', chong: '猴' },
  { name: '兔 (卯)', branch: '卯', chong: '鸡' },
  { name: '龙 (辰)', branch: '辰', chong: '狗' },
  { name: '蛇 (巳)', branch: '巳', chong: '猪' },
  { name: '马 (午)', branch: '午', chong: '鼠' },
  { name: '羊 (未)', branch: '未', chong: '牛' },
  { name: '猴 (申)', branch: '申', chong: '虎' },
  { name: '鸡 (酉)', branch: '酉', chong: '兔' },
  { name: '狗 (戌)', branch: '戌', chong: '龙' },
  { name: '猪 (亥)', branch: '亥', chong: '蛇' },
]
const selectedZodiac = ref(ZODIAC_LIST[0]!)

/* ---------- 3. 六十日巡天推演引擎 ---------- */
interface ScannedDay {
  date: Date
  solarDesc: string
  weekDesc: string
  lunarDesc: string
  dayGz: string
  dayZhi: string
  zhiXing: string
  tianShen: string
  tianShenType: string
  tianShenLuck: string
  sha: string
  chongDesc: string
  chongBranch: string
  matchedYis: string[]
  matchedJis: string[]
  score: number
  stars: number
  isConflict: boolean
  isSpecialGood: boolean
}

const scannedDays = computed<ScannedDay[]>(() => {
  const list: ScannedDay[] = []
  const base = new Date(props.currentDate.getTime())
  const p = currentPurpose.value
  const userChong = selectedZodiac.value.chong

  for (let i = 0; i < 60; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)
    const solar = Solar.fromDate(d)
    const lunar = solar.getLunar()
    const yis = lunar.getDayYi() as string[]
    const jis = lunar.getDayJi() as string[]
    const zhiXing = lunar.getZhiXing()
    const tianShen = lunar.getDayTianShen()
    const tianShenType = lunar.getDayTianShenType()
    const tianShenLuck = lunar.getDayTianShenLuck()
    const sha = lunar.getSha()
    const chongDesc = lunar.getDayChongDesc()
    const dayGz = lunar.getDayInGanZhi()
    const dayZhi = dayGz.charAt(1)

    // 匹配主事宜忌
    const matchedYis = yis.filter(y => p.yis.some(target => y.includes(target)))
    const matchedJis = jis.filter(j => p.jis.some(target => j.includes(target)))

    // 评分算法
    let score = 50
    // 黄黑道
    if (tianShenType === '黄道') score += 20
    else score -= 15

    if (tianShenLuck === '吉') score += 10
    else score -= 10

    // 建除十二神
    if (p.idealZhiXing.includes(zhiXing)) score += 25
    if (p.avoidZhiXing.includes(zhiXing)) score -= 30

    // 宜忌词匹配
    score += matchedYis.length * 15
    score -= matchedJis.length * 25

    // 诸事不宜严惩
    if (jis.includes('诸事不宜')) score -= 40
    if (yis.includes('诸事可行')) score += 15

    // 属相冲克
    const isConflict = Boolean(userChong && chongDesc.includes(userChong))
    if (isConflict) score -= 35

    score = Math.max(10, Math.min(100, score))
    const stars = score >= 85 ? 5 : score >= 70 ? 4 : score >= 55 ? 3 : score >= 40 ? 2 : 1
    const isSpecialGood = score >= 75 && !isConflict

    list.push({
      date: d,
      solarDesc: `${solar.getMonth()}月${solar.getDay()}日`,
      weekDesc: ['日', '一', '二', '三', '四', '五', '六'][solar.getWeek()] ?? '日',
      lunarDesc: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
      dayGz,
      dayZhi,
      zhiXing,
      tianShen,
      tianShenType,
      tianShenLuck,
      sha,
      chongDesc,
      chongBranch: chongDesc.slice(1, 2),
      matchedYis,
      matchedJis,
      score,
      stars,
      isConflict,
      isSpecialGood,
    })
  }

  return list
})

const filterMode = ref<'all' | 'best' | 'huangdao'>('best')
const displayedDays = computed(() => {
  if (filterMode.value === 'best') return scannedDays.value.filter(d => d.stars >= 4 && !d.isConflict)
  if (filterMode.value === 'huangdao') return scannedDays.value.filter(d => d.tianShenType === '黄道')
  return scannedDays.value
})

const selectedScannedDay = ref<ScannedDay | null>(null)

function onPickScannedDay(day: ScannedDay): void {
  selectedScannedDay.value = day
  sfx.woodClack(0.06)
}

function applyToAlmanac(day: ScannedDay): void {
  sfx.sealStamp(0.1)
  toast(`已将【${day.solarDesc}·${day.dayGz}日】载入黄历全盘`)
  emit('select-date', day.date)
}

/* ---------- 4. 建除十二值神玄关互动盘 ---------- */
interface ZhiXingKnowledge {
  name: string
  character: string
  slogan: string
  goodFor: string
  badFor: string
  xiejibianfangQuote: string
}

const ZHIXING_DATA: ZhiXingKnowledge[] = [
  {
    name: '建日',
    character: '健旺萌生',
    slogan: '气始萌芽，天地交泰之始',
    goodFor: '出行、行医、求嗣、赴任',
    badFor: '动土、修造、开仓、破土',
    xiejibianfangQuote: '《协纪辨方书》卷首：建者，岁之元也，乘旺气也。气初萌而未坚，故不可动土以泄地气。',
  },
  {
    name: '除日',
    character: '去旧布新',
    slogan: '扫除凶秽，改往修来之期',
    goodFor: '治病、扫舍、沐浴、求医、解除',
    badFor: '嫁娶、移徙、签约、求财',
    xiejibianfangQuote: '除者，去旧生新之义也。天地之气至此而一清，宜除恶疗疾，不宜图新创大业。',
  },
  {
    name: '满日',
    character: '盈满充实',
    slogan: '天道平满，丰盈充足之景',
    goodFor: '开市、进人口、纳财、造仓、结亲',
    badFor: '栽种、下葬、动土',
    xiejibianfangQuote: '满者，丰衍充足之象也。月令至此而盈溢，故造仓进财大吉，然满招损，不可过亢。',
  },
  {
    name: '平日',
    character: '平成均直',
    slogan: '平直均分，无偏无颇之道',
    goodFor: '修饰垣墙、平治道涂、移徙、安床',
    badFor: '求医、治病、经商诉讼',
    xiejibianfangQuote: '平者，得道平正之谓也。凡事均调适中，平治修理皆吉，少凶神挠扰。',
  },
  {
    name: '定日',
    character: '安定坚固',
    slogan: '君子定志，万物安宁之辰',
    goodFor: '冠带、嫁娶、进人、安床、签约',
    badFor: '词讼、出师、出行、上任',
    xiejibianfangQuote: '定者，确定安靖之象。死生契阔，约定誓盟，最宜结好婚姻，长久坚实。',
  },
  {
    name: '执日',
    character: '执持守正',
    slogan: '持操守御，恪勤其道之候',
    goodFor: '造屋、捕猎、建宅、纳畜',
    badFor: '开市、出货、出行、搬迁',
    xiejibianfangQuote: '执者，守其成规也。守其基业而不妄动，固可也，行远谋迁则阻滞。',
  },
  {
    name: '破日',
    character: '破散崩解',
    slogan: '斗柄指冲，大耗岁破之凶',
    goodFor: '破屋、拆卸、坏垣、破网',
    badFor: '一切吉事严禁：嫁娶、搬迁、开市、签约',
    xiejibianfangQuote: '破者，冲散消亡之象。与月建对冲，大耗星随之，诸吉皆避，唯破旧可施。',
  },
  {
    name: '危日',
    character: '登高兢惕',
    slogan: '居安思危，小心翼翼之阶',
    goodFor: '安床、求嗣、祭祀、合脊',
    badFor: '登高、乘舟、渡水、涉险',
    xiejibianfangQuote: '危者，高峻危殆也。君子履危则吉，乘安则利，凡涉险妄图者必折。',
  },
  {
    name: '成日',
    character: '大功告成',
    slogan: '天道生成，所谋必就之日',
    goodFor: '嫁娶、开市、入宅、签约、修造、出行',
    badFor: '词讼、官司、破土',
    xiejibianfangQuote: '成者，万物告成也。大吉大利，诸善毕集，协纪辨方推为上上吉宿。',
  },
  {
    name: '收日',
    character: '收敛归藏',
    slogan: '敛藏聚聚，果实入库之候',
    goodFor: '收账、进仓、纳畜、祭祀、索债',
    badFor: '出行、安葬、开市、行医',
    xiejibianfangQuote: '收者，归纳蓄藏也。取聚财物最称宜，不可散发资财与登途。',
  },
  {
    name: '开日',
    character: '开明辟泰',
    slogan: '乾坤廓清，门户通畅之象',
    goodFor: '开市、开光、移徙、入宅、赴任、见贵',
    badFor: '安葬、动土破土、针灸',
    xiejibianfangQuote: '开者，宣通光大之谓也。生气勃发，百事亨通，唯不宜行幽暗伏藏之事。',
  },
  {
    name: '闭日',
    character: '关阖坚固',
    slogan: '万物伏藏，慎守闭锁之辰',
    goodFor: '修墓、筑堤、安葬、填穴',
    badFor: '开市、行医、出行、祈福、见官',
    xiejibianfangQuote: '闭者，阴阳关锁之候。生气沉潜，天地闭塞，不可启建生新。',
  },
]

const activeZhiXingIndex = ref(8) // 默认「成日」
const currentZhiXing = computed(() => ZHIXING_DATA[activeZhiXingIndex.value]!)

function pickZhiXing(i: number): void {
  activeZhiXingIndex.value = i
  sfx.blip()
}

/* ---------- 5. 八方九宫岁煞与吉神罗盘 ---------- */
interface PalaceDir {
  code: string
  name: string
  trigram: string
  direction: string
  starType: 'auspicious' | 'inauspicious' | 'neutral'
  deityText: string
  shaText: string
  guide: string
}

const NINE_PALACES: PalaceDir[] = [
  {
    code: 'xun',
    name: '东南',
    trigram: '巽 ☴',
    direction: '辰巳方',
    starType: 'neutral',
    deityText: '岁支巡临',
    shaText: '太岁方（乙巳蛇年）',
    guide: '太岁头上不可动土。避穿凿地基、修方凿井，宜静不宜扰。',
  },
  {
    code: 'li',
    name: '正南',
    trigram: '离 ☲',
    direction: '午方',
    starType: 'auspicious',
    deityText: '天德明堂',
    shaText: '无大煞',
    guide: '烈火生辉，文明通达之向。开窗迎光，宜出行见贵、祈福立约。',
  },
  {
    code: 'kun',
    name: '西南',
    trigram: '坤 ☷',
    direction: '未申方',
    starType: 'auspicious',
    deityText: '喜神 / 财神',
    shaText: '无大煞',
    guide: '大地含弘，吉神聚首。今日喜神与财神正向，商贾订盟、纳财求偶大吉。',
  },
  {
    code: 'zhen',
    name: '正东',
    trigram: '震 ☳',
    direction: '卯方',
    starType: 'inauspicious',
    deityText: '三煞方（灾煞）',
    shaText: '岁刑三煞之位',
    guide: '《协纪辨方书》：三煞之位，犯者主刑狱惊恐。严禁破土、砌台或竖梁。',
  },
  {
    code: 'center',
    name: '中宫',
    trigram: '天心 ☯',
    direction: '勾陈天柱',
    starType: 'neutral',
    deityText: '土府中央',
    shaText: '五黄廉贞',
    guide: '静穆为主，清净厅堂，不宜聚众喧哗或悬挂重物以惊动宅神。',
  },
  {
    code: 'dui',
    name: '正西',
    trigram: '兑 ☱',
    direction: '酉方',
    starType: 'neutral',
    deityText: '日冲日煞',
    shaText: '白虎刑耗',
    guide: '秋水收肃，言语交易宜审慎。避与西向之人起争执，注意金石器械。',
  },
  {
    code: 'gen',
    name: '东北',
    trigram: '艮 ☶',
    direction: '丑寅方',
    starType: 'neutral',
    deityText: '三煞方（劫煞）',
    shaText: '岁煞巡游',
    guide: '东北鬼门，宜固守不宜移徙。修墙开道须避此方。',
  },
  {
    code: 'kan',
    name: '正北',
    trigram: '坎 ☵',
    direction: '子方',
    starType: 'neutral',
    deityText: '玄武玄阴',
    shaText: '阴气凝聚',
    guide: '北方水旺，藏风纳气。宜修道安坐，不宜涉水行舟或大兴土木。',
  },
  {
    code: 'qian',
    name: '西北',
    trigram: '乾 ☰',
    direction: '戌亥方',
    starType: 'inauspicious',
    deityText: '福神所在',
    shaText: '岁破方（冲蛇）',
    guide: '虽值福神方位，然岁破在亥。造作须谨防吉中伏虚，修身安靖为宜。',
  },
]

const activePalaceCode = ref('kun')
const activePalace = computed(() => NINE_PALACES.find(p => p.code === activePalaceCode.value) || NINE_PALACES[0]!)

function pickPalace(p: PalaceDir): void {
  activePalaceCode.value = p.code
  sfx.blip()
}
</script>

<template>
  <div class="almanac-xuanji-workbench">
    <!-- 标头刻本卷首 -->
    <header class="editorial-header">
      <div class="title-meta">
        <span class="meta-tag">IMPERIAL EDITION · CANON OF ASTROLOGY</span>
        <h2 class="title-text">《协纪辨方书》择吉璇玑仪</h2>
      </div>
      <VermilionSeal text="择吉辨方" size="md" />
    </header>

    <p class="canon-intro">
      钦定《协纪辨方书》卷一《原道》有云：“夫推步之学，圣人所以齐七政而敬授民时也；辨方正位，所以建万国而安万民也。”
      本台调理建除十二客神、黄黑道十二天神、六十花甲纳音与岁煞九宫，为六大民生要务巡索上吉时宪。
    </p>

    <!-- 1. 事由与属相避煞选格 -->
    <section class="config-section">
      <div class="sub-lead">
        <span class="step-num">01</span>
        <b>民生大事事由与主事属相</b>
      </div>

      <div class="purpose-selector">
        <button
          v-for="p in PURPOSES"
          :key="p.id"
          class="purpose-btn"
          :class="{ active: selectedPurposeId === p.id }"
          @click="() => { selectedPurposeId = p.id; sfx.chime(0.06); }"
        >
          <span class="p-name">{{ p.name }}</span>
          <span class="p-seal">「{{ p.seal }}」</span>
        </button>
      </div>

      <div class="config-row">
        <div class="purpose-desc-box">
          <span class="desc-label">理法准则：</span>
          <span class="desc-text">{{ currentPurpose.summary }}</span>
        </div>

        <div class="zodiac-box">
          <label class="zodiac-label">主事属相避冲：</label>
          <select
            v-model="selectedZodiac"
            class="zodiac-select"
            @change="sfx.blip()"
          >
            <option v-for="z in ZODIAC_LIST" :key="z.name" :value="z">
              {{ z.name }}{{ z.chong ? `（忌冲${z.chong}日）` : '' }}
            </option>
          </select>
        </div>
      </div>
    </section>

    <!-- 2. 未来六十日巡天吉日榜 -->
    <section class="days-scanner-section">
      <div class="scanner-head">
        <div class="sub-lead">
          <span class="step-num">02</span>
          <b>六十花甲吉日巡检榜 · 未来六十日</b>
        </div>
        <div class="filter-toggles">
          <button
            class="filter-btn"
            :class="{ active: filterMode === 'best' }"
            @click="() => { filterMode = 'best'; sfx.blip(); }"
          >
            仅看上吉（★4~5）
          </button>
          <button
            class="filter-btn"
            :class="{ active: filterMode === 'huangdao' }"
            @click="() => { filterMode = 'huangdao'; sfx.blip(); }"
          >
            仅青龙黄道
          </button>
          <button
            class="filter-btn"
            :class="{ active: filterMode === 'all' }"
            @click="() => { filterMode = 'all'; sfx.blip(); }"
          >
            全览六十日
          </button>
        </div>
      </div>

      <div class="days-scroll-grid">
        <div
          v-for="d in displayedDays"
          :key="d.dayGz + d.solarDesc"
          class="day-card"
          :class="{
            selected: selectedScannedDay?.solarDesc === d.solarDesc,
            conflict: d.isConflict,
            'top-tier': d.stars === 5,
          }"
          @click="onPickScannedDay(d)"
        >
          <div class="dc-top">
            <span class="dc-solar">{{ d.solarDesc }} 周{{ d.weekDesc }}</span>
            <span class="dc-stars">{{ '★'.repeat(d.stars) }}</span>
          </div>
          <div class="dc-lunar">{{ d.lunarDesc }}</div>
          <div class="dc-gz">
            <span class="gz-txt">{{ d.dayGz }}日</span>
            <span class="badge zhixing">{{ d.zhiXing }}日</span>
            <span class="badge" :class="d.tianShenType === '黄道' ? 'badge-good' : 'badge-bad'">
              {{ d.tianShen }}
            </span>
          </div>

          <div v-if="d.isConflict" class="conflict-banner">
            ⚠ 冲{{ selectedZodiac.chong }}，主事慎用
          </div>

          <div v-else-if="d.matchedYis.length > 0" class="matched-yis">
            合宜：{{ d.matchedYis.slice(0, 3).join('·') }}
          </div>
        </div>
      </div>

      <!-- 选定吉日的深度断辞与联动 -->
      <div v-if="selectedScannedDay" class="selected-day-inspector">
        <div class="sdi-header">
          <div class="sdi-title">
            <b>【{{ selectedScannedDay.solarDesc }}（{{ selectedScannedDay.dayGz }}日）】</b>
            <span>建除【{{ selectedScannedDay.zhiXing }}日】· 天神【{{ selectedScannedDay.tianShen }}（{{ selectedScannedDay.tianShenType }}·{{ selectedScannedDay.tianShenLuck }}）】</span>
          </div>
          <button class="apply-action-btn" @click="applyToAlmanac(selectedScannedDay)">
            ❖ 载入黄历全盘考订
          </button>
        </div>

        <div class="sdi-grid">
          <div class="sdi-item">
            <label>冲煞避忌：</label>
            <span>{{ selectedScannedDay.chongDesc }} · 煞{{ selectedScannedDay.sha }}方</span>
          </div>
          <div class="sdi-item">
            <label>综合星级：</label>
            <span class="gold-text">{{ '★'.repeat(selectedScannedDay.stars) }}（气运考数 {{ selectedScannedDay.score }}分）</span>
          </div>
          <div class="sdi-item full">
            <label>事由考断：</label>
            <span v-if="selectedScannedDay.isConflict" class="warn-text">
              今日日支与主事属相【{{ selectedZodiac.name }}】六冲（冲{{ selectedZodiac.chong }}）。《协纪辨方书》戒律：日建虽逢天德月德，冲岁冲命者断不可行大事。
            </span>
            <span v-else-if="selectedScannedDay.stars >= 4">
              此日值【{{ selectedScannedDay.zhiXing }}宿】，且系【{{ selectedScannedDay.tianShenType }}】，神煞纯清，暗合【{{ currentPurpose.name }}】生发吉理，为近期难得之上上选。
            </span>
            <span v-else>
              此日中平。虽值常轨，若行【{{ currentPurpose.name }}】宜选当日青龙、明堂吉时开门用事以佐之。
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. 建除十二神与十二天神玄关盘 -->
    <section class="zhixing-section">
      <div class="sub-lead">
        <span class="step-num">03</span>
        <b>建除十二客神玄关研读盘</b>
      </div>

      <div class="zhixing-chips">
        <button
          v-for="(zx, i) in ZHIXING_DATA"
          :key="zx.name"
          class="zx-chip"
          :class="{ active: activeZhiXingIndex === i }"
          @click="pickZhiXing(i)"
        >
          <span class="zx-name">{{ zx.name }}</span>
          <span class="zx-char">{{ zx.character.slice(0, 2) }}</span>
        </button>
      </div>

      <div class="zx-detail-panel">
        <div class="zxd-head">
          <h4 class="zxd-title">{{ currentZhiXing.name }} · {{ currentZhiXing.character }}</h4>
          <span class="zxd-slogan">{{ currentZhiXing.slogan }}</span>
        </div>
        <div class="zxd-quote">
          {{ currentZhiXing.xiejibianfangQuote }}
        </div>
        <div class="zxd-cols">
          <div class="col good">
            <span class="lbl">【用事所宜】</span>
            <span class="val">{{ currentZhiXing.goodFor }}</span>
          </div>
          <div class="col bad">
            <span class="lbl">【用事所忌】</span>
            <span class="val">{{ currentZhiXing.badFor }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. 八方九宫岁煞与吉神罗盘 -->
    <section class="compass-section">
      <div class="sub-lead">
        <span class="step-num">04</span>
        <b>八方九宫岁神吉煞罗盘 · 避凶趋吉</b>
      </div>

      <div class="compass-layout">
        <!-- 九宫格盘面 -->
        <div class="palace-grid">
          <!-- 3x3 洛书九宫 -->
          <button
            v-for="p in NINE_PALACES"
            :key="p.code"
            class="palace-cell"
            :class="[p.starType, { active: activePalaceCode === p.code }]"
            @click="pickPalace(p)"
          >
            <div class="p-trigram">{{ p.trigram }}</div>
            <div class="p-dir">{{ p.name }}</div>
            <div class="p-deity">{{ p.deityText }}</div>
          </button>
        </div>

        <!-- 选定方位详解 -->
        <div class="palace-inspector">
          <div class="pi-head">
            <span class="pi-dir">{{ activePalace.name }}（{{ activePalace.trigram }}）</span>
            <span class="pi-scope">{{ activePalace.direction }}</span>
          </div>
          <div class="pi-row">
            <label>巡临神煞：</label>
            <span class="gold-text">{{ activePalace.deityText }} / {{ activePalace.shaText }}</span>
          </div>
          <div class="pi-guide">
            <label>《协纪辨方书》辨方指南：</label>
            <p>{{ activePalace.guide }}</p>
          </div>
          <div class="pi-stamp">
            <VermilionSeal text="天宪安方" size="sm" shape="rect" />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.almanac-xuanji-workbench {
  margin: var(--sp-5) 0;
  padding: var(--sp-5);
  background: var(--inset);
  border: 1px solid var(--border-stone, var(--line));
  position: relative;
}

.editorial-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: var(--sp-3);
  border-bottom: 2px solid var(--line);
  margin-bottom: var(--sp-3);
}

.title-meta .meta-tag {
  display: block;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--dim);
  margin-bottom: 4px;
}

.title-text {
  font-family: var(--serif);
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--fg);
  margin: 0;
  letter-spacing: 0.05em;
}

.canon-intro {
  font-family: var(--serif);
  font-size: 0.88rem;
  line-height: 1.65;
  color: var(--dim);
  background: color-mix(in srgb, var(--panel) 40%, transparent);
  padding: var(--sp-2) var(--sp-3);
  border-left: 3px solid var(--gold);
  margin-bottom: var(--sp-4);
}

.sub-lead {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
}

.step-num {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--gold);
  border: 1px solid var(--gold);
  padding: 0 4px;
}

.sub-lead b {
  font-family: var(--serif);
  font-size: 1rem;
  color: var(--fg);
}

/* 1. 事由与属相 */
.config-section {
  margin-bottom: var(--sp-4);
  padding-bottom: var(--sp-3);
  border-bottom: 1px dashed var(--line);
}

.purpose-selector {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
}

.purpose-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--sp-2) var(--sp-1);
  background: var(--panel);
  border: 1px solid var(--line);
  cursor: pointer;
  transition: all 0.2s ease;
}

.purpose-btn:hover {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
}

.purpose-btn.active {
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  border-color: var(--gold);
  box-shadow: inset 0 0 0 1px var(--gold);
}

.purpose-btn .p-name {
  font-family: var(--serif);
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--fg);
}

.purpose-btn .p-seal {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--dim);
  letter-spacing: 0.05em;
}

.config-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3);
  align-items: center;
  background: color-mix(in srgb, var(--panel) 60%, transparent);
  padding: var(--sp-2) var(--sp-3);
  border: 1px solid var(--line);
}

.purpose-desc-box {
  flex: 1;
  min-width: 260px;
  font-size: 0.85rem;
  font-family: var(--serif);
}

.desc-label {
  color: var(--gold);
  font-weight: 700;
}

.desc-text {
  color: var(--fg);
}

.zodiac-box {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.zodiac-label {
  font-size: 0.85rem;
  font-family: var(--serif);
  color: var(--dim);
}

.zodiac-select {
  padding: 4px 8px;
  background: var(--panel);
  border: 1px solid var(--line);
  color: var(--fg);
  font-family: var(--serif);
  font-size: 0.85rem;
  outline: none;
}

.zodiac-select:focus {
  border-color: var(--gold);
}

/* 2. 六十日吉日榜 */
.days-scanner-section {
  margin-bottom: var(--sp-4);
  padding-bottom: var(--sp-3);
  border-bottom: 1px dashed var(--line);
}

.scanner-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
}

.filter-toggles {
  display: flex;
  gap: var(--sp-1);
}

.filter-btn {
  font-size: 0.75rem;
  padding: 3px 8px;
  background: var(--panel);
  border: 1px solid var(--line);
  color: var(--dim);
  cursor: pointer;
  transition: all 0.15s ease;
}

.filter-btn:hover {
  border-color: var(--gold);
  color: var(--fg);
}

.filter-btn.active {
  background: var(--gold);
  color: #12100e;
  border-color: var(--gold);
  font-weight: 700;
}

.days-scroll-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: var(--sp-2);
  max-height: 280px;
  overflow-y: auto;
  padding: 4px;
  background: color-mix(in srgb, var(--panel) 25%, transparent);
  border: 1px solid var(--line);
}

.day-card {
  padding: var(--sp-2);
  background: var(--panel);
  border: 1px solid var(--line);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  transition: all 0.18s ease;
}

.day-card:hover {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 4%, var(--panel));
}

.day-card.selected {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 14%, var(--panel));
  box-shadow: inset 0 0 0 1px var(--gold);
}

.day-card.conflict {
  opacity: 0.65;
  border-color: var(--red);
  background: color-mix(in srgb, var(--red) 5%, var(--panel));
}

.day-card.top-tier {
  border-color: color-mix(in srgb, var(--gold) 60%, var(--line));
}

.dc-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.dc-solar {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--fg);
  font-weight: 700;
}

.dc-stars {
  font-size: 9px;
  color: var(--gold);
}

.dc-lunar {
  font-family: var(--serif);
  font-size: 10px;
  color: var(--dim);
}

.dc-gz {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
}

.gz-txt {
  font-family: var(--serif);
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--fg);
}

.badge {
  font-size: 9px;
  padding: 1px 3px;
  border: 1px solid var(--line);
}

.badge.zhixing {
  color: var(--gold);
  border-color: var(--gold);
}

.badge.badge-good {
  color: var(--teal);
  border-color: var(--teal);
}

.badge.badge-bad {
  color: var(--dim);
}

.conflict-banner {
  font-size: 9px;
  color: var(--red);
  font-family: var(--serif);
  margin-top: 2px;
}

.matched-yis {
  font-size: 9px;
  color: var(--teal);
  font-family: var(--serif);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
}

/* 选定吉日检视面板 */
.selected-day-inspector {
  margin-top: var(--sp-3);
  padding: var(--sp-3);
  background: var(--panel);
  border: 1px solid var(--gold);
}

.sdi-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
  padding-bottom: var(--sp-2);
  border-bottom: 1px solid var(--line);
}

.sdi-title b {
  font-family: var(--serif);
  font-size: 1.1rem;
  color: var(--gold);
}

.sdi-title span {
  font-size: 0.85rem;
  color: var(--dim);
}

.apply-action-btn {
  padding: 4px 12px;
  background: var(--gold);
  color: #12100e;
  font-family: var(--serif);
  font-weight: 700;
  font-size: 0.85rem;
  border: none;
  cursor: pointer;
  transition: opacity 0.2s;
}

.apply-action-btn:hover {
  opacity: 0.88;
}

.sdi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--sp-2);
}

.sdi-item {
  font-size: 0.85rem;
  font-family: var(--serif);
}

.sdi-item.full {
  grid-column: 1 / -1;
  line-height: 1.6;
}

.sdi-item label {
  color: var(--dim);
}

.gold-text {
  color: var(--gold);
  font-weight: 700;
}

.warn-text {
  color: var(--red);
}

/* 3. 建除十二神 */
.zhixing-section {
  margin-bottom: var(--sp-4);
  padding-bottom: var(--sp-3);
  border-bottom: 1px dashed var(--line);
}

.zhixing-chips {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
  margin-bottom: var(--sp-3);
}

@media (max-width: 600px) {
  .zhixing-chips {
    grid-template-columns: repeat(4, 1fr);
  }
}

.zx-chip {
  padding: 6px 2px;
  background: var(--panel);
  border: 1px solid var(--line);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  transition: all 0.15s ease;
}

.zx-chip:hover {
  border-color: var(--gold);
}

.zx-chip.active {
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  border-color: var(--gold);
}

.zx-name {
  font-family: var(--serif);
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--fg);
}

.zx-char {
  font-family: var(--serif);
  font-size: 10px;
  color: var(--dim);
}

.zx-detail-panel {
  background: var(--panel);
  padding: var(--sp-3);
  border: 1px solid var(--line);
}

.zxd-head {
  display: flex;
  align-items: baseline;
  gap: var(--sp-3);
  margin-bottom: var(--sp-2);
}

.zxd-title {
  margin: 0;
  font-family: var(--serif);
  font-size: 1.1rem;
  color: var(--gold);
}

.zxd-slogan {
  font-family: var(--serif);
  font-size: 0.85rem;
  color: var(--dim);
}

.zxd-quote {
  font-family: var(--serif);
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--dim);
  background: color-mix(in srgb, var(--inset) 70%, transparent);
  padding: var(--sp-2);
  border-left: 2px solid var(--gold);
  margin-bottom: var(--sp-2);
}

.zxd-cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-3);
  font-size: 0.85rem;
  font-family: var(--serif);
}

.zxd-cols .lbl {
  font-weight: 700;
}

.zxd-cols .good .lbl {
  color: var(--teal);
}

.zxd-cols .bad .lbl {
  color: var(--red);
}

/* 4. 八方九宫罗盘 */
.compass-section {
  margin-bottom: var(--sp-2);
}

.compass-layout {
  display: grid;
  grid-template-columns: minmax(260px, 320px) 1fr;
  gap: var(--sp-4);
  align-items: center;
}

@media (max-width: 640px) {
  .compass-layout {
    grid-template-columns: 1fr;
  }
}

.palace-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}

.palace-cell {
  aspect-ratio: 1;
  background: var(--panel);
  border: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  padding: 4px;
  transition: all 0.2s;
}

.palace-cell:hover {
  border-color: var(--gold);
}

.palace-cell.active {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 15%, var(--panel));
  box-shadow: inset 0 0 0 1px var(--gold);
}

.palace-cell.auspicious {
  border-top: 2px solid var(--teal);
}

.palace-cell.inauspicious {
  border-top: 2px solid var(--red);
}

.p-trigram {
  font-family: var(--serif);
  font-size: 0.75rem;
  color: var(--dim);
}

.p-dir {
  font-family: var(--serif);
  font-weight: 700;
  font-size: 1rem;
  color: var(--fg);
  margin: 2px 0;
}

.p-deity {
  font-size: 9px;
  color: var(--gold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.palace-inspector {
  background: var(--panel);
  padding: var(--sp-3);
  border: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  position: relative;
}

.pi-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-bottom: 1px solid var(--line);
  padding-bottom: 4px;
}

.pi-dir {
  font-family: var(--serif);
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--gold);
}

.pi-scope {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--dim);
}

.pi-row {
  font-size: 0.85rem;
  font-family: var(--serif);
}

.pi-row label {
  color: var(--dim);
}

.pi-guide {
  font-size: 0.85rem;
  font-family: var(--serif);
  line-height: 1.6;
}

.pi-guide label {
  display: block;
  color: var(--dim);
  margin-bottom: 2px;
}

.pi-guide p {
  margin: 0;
  color: var(--fg);
}

.pi-stamp {
  align-self: flex-end;
  margin-top: 4px;
}
</style>
