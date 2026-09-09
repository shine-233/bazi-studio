<template>
  <div class="bazi-shensha-compass" aria-label="八字大统宗神煞引力星盘仪">
    <!-- 顶栏介绍与吉凶统计 -->
    <div class="bsc-header">
      <div class="bh-title-group">
        <span class="bh-badge">大统宗正脉 · 星煞照命</span>
        <h3 class="bh-title">八字神煞引力星盘仪</h3>
      </div>
      <p class="bh-sub">
        《三命通会·论神煞》云：「神煞者，天地阴阳奇偶之气，吉凶向背之微机也。」
        轻触罗盘十二地支或下方星曜印签，立见天乙、文昌、驿马、将星、羊刃于四柱八字间之穿梭照临与刑冲空破。
      </p>
    </div>

    <!-- 盘面与控制区：左侧十二地支同心引力罗盘 + 右侧神煞吉凶签谱 -->
    <div class="bsc-main-layout">
      <!-- 左侧：十二辰同心神煞罗盘 -->
      <div class="compass-col">
        <div class="compass-outer">
          <svg viewBox="0 0 360 360" class="compass-svg">
            <defs>
              <radialGradient id="compass-bg-fade" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="var(--panel-2)" stop-opacity="0.8" />
                <stop offset="100%" stop-color="var(--panel-3)" stop-opacity="0.3" />
              </radialGradient>
            </defs>

            <!-- 盘底与双轨墨圈 -->
            <circle cx="180" cy="180" r="168" fill="url(#compass-bg-fade)" stroke="var(--line)" stroke-width="1.2" />
            <circle cx="180" cy="180" r="140" fill="none" stroke="var(--line)" stroke-dasharray="2 4" stroke-width="0.8" />
            <circle cx="180" cy="180" r="102" fill="none" stroke="var(--line)" stroke-width="0.8" />
            <circle cx="180" cy="180" r="54" fill="none" stroke="var(--line)" stroke-dasharray="4 4" stroke-width="0.8" />

            <!-- 原局四柱支落位底色弧光 -->
            <g v-for="(zhi, pIdx) in pillarsZhiList" :key="pIdx">
              <path
                v-if="zhiIndex(zhi) >= 0"
                :d="branchSectorPath(zhiIndex(zhi))"
                class="pillar-present-sector"
              />
            </g>

            <!-- 选定神煞与四柱引力连线光轨 -->
            <g v-if="selectedShensha" class="shensha-ray-group">
              <line
                v-for="targetZhi in selectedShensha.landedZhi"
                :key="targetZhi"
                :x1="180"
                :y1="180"
                :x2="branchCenterPos(zhiIndex(targetZhi)).x"
                :y2="branchCenterPos(zhiIndex(targetZhi)).y"
                class="shensha-ray-line"
                :class="selectedShensha.type"
              />
              <!-- 照临支外环扩散光晕 -->
              <circle
                v-for="targetZhi in selectedShensha.landedZhi"
                :key="'ring-' + targetZhi"
                :cx="branchCenterPos(zhiIndex(targetZhi)).x"
                :cy="branchCenterPos(zhiIndex(targetZhi)).y"
                r="18"
                class="shensha-pulse-ring"
                :class="selectedShensha.type"
              />
            </g>

            <!-- 十二地支刻度与文字 -->
            <g
              v-for="(bz, i) in ZHI_LIST"
              :key="bz"
              class="branch-mark-group"
              :class="{
                isPillar: isPillarZhi(bz),
                isSelected: selectedZhi === bz,
                isLanded: selectedShensha?.landedZhi.includes(bz)
              }"
              @click="onSelectBranch(bz)"
            >
              <!-- 刻度射线 -->
              <line
                :x1="180 + 168 * Math.cos(((i * 30 - 90) * Math.PI) / 180)"
                :y1="180 + 168 * Math.sin(((i * 30 - 90) * Math.PI) / 180)"
                :x2="180 + 158 * Math.cos(((i * 30 - 90) * Math.PI) / 180)"
                :y2="180 + 158 * Math.sin(((i * 30 - 90) * Math.PI) / 180)"
                stroke="var(--line)"
                stroke-width="1"
              />

              <!-- 地支字 -->
              <text
                :x="branchCenterPos(i).x"
                :y="branchCenterPos(i).y"
                text-anchor="middle"
                dominant-baseline="central"
                class="bz-label"
              >
                {{ bz }}
              </text>

              <!-- 柱位小注（年、月、日、时） -->
              <text
                v-if="getPillarPillNames(bz)"
                :x="branchPillarNotePos(i).x"
                :y="branchPillarNotePos(i).y"
                text-anchor="middle"
                dominant-baseline="central"
                class="pillar-badge-text"
              >
                {{ getPillarPillNames(bz) }}
              </text>

              <!-- 神煞数量微标 -->
              <circle
                v-if="getShenshaCountAt(bz) > 0"
                :cx="branchCountBadgePos(i).x"
                :cy="branchCountBadgePos(i).y"
                r="4.5"
                class="count-badge-dot"
                :class="{ hasJi: hasJiShen(bz), hasXiong: hasXiongSha(bz) }"
              />
            </g>

            <!-- 盘心八卦太极纽 -->
            <circle cx="180" cy="180" r="32" class="center-hub-circle" />
            <text x="180" y="177" text-anchor="middle" dominant-baseline="central" class="hub-text-main">
              {{ selectedShensha ? selectedShensha.name.slice(0, 2) : '星盘' }}
            </text>
            <text x="180" y="194" text-anchor="middle" dominant-baseline="central" class="hub-text-sub">
              {{ selectedShensha ? (selectedShensha.type === 'ji' ? '吉神' : '凶煞') : '万煞朝元' }}
            </text>
          </svg>
        </div>

        <div class="compass-ctrl-bar">
          <span class="cc-hint">点击地支或星签 · 察神煞落宫照临</span>
          <button v-if="selectedShensha || selectedZhi" class="ghost small" @click="resetSelection">
            复位全览
          </button>
        </div>
      </div>

      <!-- 右侧：原局命带神煞精析与经典引述 -->
      <div class="shensha-info-col">
        <!-- 统计徽标 -->
        <div class="stats-row">
          <span class="stat-pill ji">
            <i class="dot ji"></i> 吉神祥瑞 {{ jiShenList.length }} 位
          </span>
          <span class="stat-pill xiong">
            <i class="dot xiong"></i> 凶煞砥砺 {{ xiongShaList.length }} 位
          </span>
          <span class="stat-pill neutral">
            <i class="dot neu"></i> 照临四柱共 {{ activeShenshaList.length }} 席
          </span>
        </div>

        <!-- 现局神煞印签平铺列表 -->
        <div class="seals-scroll-grid">
          <button
            v-for="ss in activeShenshaList"
            :key="ss.id"
            type="button"
            class="ss-seal-item"
            :class="{
              active: selectedShensha?.id === ss.id,
              isJi: ss.type === 'ji',
              isXiong: ss.type === 'xiong',
              isClashed: ss.isClashed,
              isKong: ss.isKong
            }"
            @click="onSelectShensha(ss)"
          >
            <div class="ssi-top">
              <span class="ssi-name">{{ ss.name }}</span>
              <span class="ssi-type-tag" :class="ss.type">{{ ss.type === 'ji' ? '吉' : '煞' }}</span>
            </div>
            <div class="ssi-bottom">
              <span class="ssi-source">由【{{ ss.sourcePillar }}】起</span>
              <span class="ssi-target">临【{{ ss.landedPillars.join('、') }}】</span>
            </div>
            <!-- 冲空警策标签 -->
            <div v-if="ss.isClashed || ss.isKong" class="ssi-warn-bar">
              <span v-if="ss.isClashed" class="warn-chong">逢冲</span>
              <span v-if="ss.isKong" class="warn-kong">旬空</span>
            </div>
          </button>
        </div>

        <!-- 选定神煞的权威考证与经籍批语 -->
        <div v-if="selectedShensha" class="ss-detail-card">
          <div class="ssd-head">
            <div class="ssdh-title">
              <h4 class="ssd-name">{{ selectedShensha.name }}</h4>
              <span class="ssd-type-badge" :class="selectedShensha.type">
                {{ selectedShensha.type === 'ji' ? '吉神贵曜' : '冲刑凶煞' }}
              </span>
              <span class="ssd-source-badge">
                依{{ selectedShensha.sourceRule }}（{{ selectedShensha.sourceChar }}）查得
              </span>
            </div>
            <div class="ssd-loc-row">
              <span class="ssd-loc">
                飞临地支：<b>{{ selectedShensha.landedZhi.join('、') }}</b>
                （现于{{ selectedShensha.landedPillars.join('、') }}）
              </span>
            </div>
          </div>

          <!-- 冲合格象特别裁断 -->
          <div v-if="selectedShensha.conditionNotes.length" class="ssd-cond-box">
            <div v-for="(note, nIdx) in selectedShensha.conditionNotes" :key="nIdx" class="cond-item">
              <span class="cond-icon">⚡</span>
              <span class="cond-text">{{ note }}</span>
            </div>
          </div>

          <!-- 白话断语与用神指引 -->
          <div class="ssd-summary">
            <strong>【易理征验】：</strong>
            <p>{{ selectedShensha.description }}</p>
          </div>

          <!-- 古典秘籍原注 -->
          <div class="ssd-citation">
            <strong class="cit-title">《三命通会》原注：</strong>
            <p class="cit-body">「{{ selectedShensha.classicQuote }}」</p>
          </div>
        </div>

        <!-- 默认未选定时的研习发微 -->
        <div v-else class="ss-empty-hint">
          <span class="eh-icon">📜</span>
          <p class="eh-text">
            点击上方任意神煞签条，或拨动左侧罗盘地支，立考其经义出处、照临宫分、逢冲克化与吉凶征验。
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import { CHONG } from '../lib/constants'

export interface ShenshaData {
  id: string
  name: string
  type: 'ji' | 'xiong'
  sourceRule: string // 如 '日干'、'年支'
  sourceChar: string // 如 '甲'、'午'
  sourcePillar: string // 如 '日元'、'年柱'
  landedZhi: string[] // 如 ['丑', '未']
  landedPillars: string[] // 如 ['月柱 (丑)', '时柱 (未)']
  isClashed: boolean
  isKong: boolean
  conditionNotes: string[]
  description: string
  classicQuote: string
}

const props = defineProps<{
  pillars: [string, string, string, string] // 年柱、月柱、日柱、时柱
  kongZhi?: string // 如 '戌亥'
}>()

const ZHI_LIST = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

const selectedShensha = ref<ShenshaData | null>(null)
const selectedZhi = ref<string | null>(null)

// 提取四柱干与支
const yearGan = computed(() => props.pillars[0]?.[0] || '')
const yearZhi = computed(() => props.pillars[0]?.[1] || '')
const monthGan = computed(() => props.pillars[1]?.[0] || '')
const monthZhi = computed(() => props.pillars[1]?.[1] || '')
const dayGan = computed(() => props.pillars[2]?.[0] || '')
const dayZhi = computed(() => props.pillars[2]?.[1] || '')
const hourGan = computed(() => props.pillars[3]?.[0] || '')
const hourZhi = computed(() => props.pillars[3]?.[1] || '')

const pillarsZhiList = computed(() => [yearZhi.value, monthZhi.value, dayZhi.value, hourZhi.value])

function zhiIndex(z: string): number {
  return ZHI_LIST.indexOf(z)
}

function isPillarZhi(z: string): boolean {
  return pillarsZhiList.value.includes(z)
}

function getPillarPillNames(z: string): string {
  const names: string[] = []
  if (yearZhi.value === z) names.push('年')
  if (monthZhi.value === z) names.push('月')
  if (dayZhi.value === z) names.push('日')
  if (hourZhi.value === z) names.push('时')
  return names.join('/')
}

// 检查某支是否在四柱中逢六冲
function checkBranchClash(z: string): boolean {
  return pillarsZhiList.value.some((other) => {
    return CHONG.some((p) => (p[0] === z && p[1] === other) || (p[1] === z && p[0] === other))
  })
}

// 检查某支是否旬空
function checkBranchKong(z: string): boolean {
  if (!props.kongZhi) return false
  return props.kongZhi.includes(z)
}

// 算法：推导全盘原局所带神煞列表
const activeShenshaList = computed<ShenshaData[]>(() => {
  const list: ShenshaData[] = []
  const yG = yearGan.value
  const yZ = yearZhi.value
  const dG = dayGan.value
  const dZ = dayZhi.value
  const mZ = monthZhi.value

  const pZhis = [
    { pName: '年柱', zhi: yZ },
    { pName: '月柱', zhi: mZ },
    { pName: '日柱', zhi: dZ },
    { pName: '时柱', zhi: hourZhi.value },
  ]

  function matchZhi(targets: string[]): Array<{ pName: string; zhi: string }> {
    return pZhis.filter((item) => targets.includes(item.zhi))
  }

  // 1. 天乙贵人：甲戊并牛羊(丑未), 乙己鼠猴乡(子申), 丙丁猪鸡位(亥酉), 壬癸兔蛇藏(卯巳), 六辛逢马虎(午寅)
  const TIAN_YI: Record<string, string[]> = {
    甲: ['丑', '未'], 戊: ['丑', '未'],
    乙: ['子', '申'], 己: ['子', '申'],
    丙: ['亥', '酉'], 丁: ['亥', '酉'],
    壬: ['卯', '巳'], 癸: ['卯', '巳'],
    庚: ['丑', '未'], 辛: ['午', '寅'],
  }
  const tyDay = TIAN_YI[dG] || []
  const mTyDay = matchZhi(tyDay)
  if (mTyDay.length) {
    list.push({
      id: 'tianyi_day',
      name: '天乙贵人',
      type: 'ji',
      sourceRule: '日主天干',
      sourceChar: dG,
      sourcePillar: '日元',
      landedZhi: Array.from(new Set(mTyDay.map((x) => x.zhi))),
      landedPillars: mTyDay.map((x) => `${x.pName} (${x.zhi})`),
      isClashed: mTyDay.some((x) => checkBranchClash(x.zhi)),
      isKong: mTyDay.some((x) => checkBranchKong(x.zhi)),
      conditionNotes: [],
      description: '百神之首，万煞潜藏。遇难成祥，得道多助，多主聪颖仁慈、遇事得贵人提携拔擢。',
      classicQuote: '天乙文星得之聪明，遇贵人提携，百恶不侵，一切凶神退舍。',
    })
  }

  // 岁干天乙贵人（岁德贵人）
  if (yG && yG !== dG) {
    const tyYear = TIAN_YI[yG] || []
    const mTyYear = matchZhi(tyYear)
    if (mTyYear.length) {
      list.push({
        id: 'tianyi_year',
        name: '岁德天乙',
        type: 'ji',
        sourceRule: '岁干起例',
        sourceChar: yG,
        sourcePillar: '年柱',
        landedZhi: Array.from(new Set(mTyYear.map((x) => x.zhi))),
        landedPillars: mTyYear.map((x) => `${x.pName} (${x.zhi})`),
        isClashed: mTyYear.some((x) => checkBranchClash(x.zhi)),
        isKong: mTyYear.some((x) => checkBranchKong(x.zhi)),
        conditionNotes: [],
        description: '岁干所引天乙贵人，主得长辈、祖荫、师长及官长器重荫庇。',
        classicQuote: '岁带天乙，尊崇显赫，门第光华，履险如夷。',
      })
    }
  }

  // 2. 文昌贵人：甲乙巳午报君知，丙戊申宫丁己鸡，庚猪辛鼠壬逢虎，癸人见卯入云梯
  const WEN_CHANG: Record<string, string> = {
    甲: '巳', 乙: '午', 丙: '申', 戊: '申', 丁: '酉', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯',
  }
  const wcZhi = WEN_CHANG[dG]
  if (wcZhi) {
    const mWc = matchZhi([wcZhi])
    if (mWc.length) {
      list.push({
        id: 'wenchang_day',
        name: '文昌贵人',
        type: 'ji',
        sourceRule: '日主食神生旺',
        sourceChar: dG,
        sourcePillar: '日元',
        landedZhi: [wcZhi],
        landedPillars: mWc.map((x) => `${x.pName} (${x.zhi})`),
        isClashed: checkBranchClash(wcZhi),
        isKong: checkBranchKong(wcZhi),
        conditionNotes: [],
        description: '文章司命，利考学功名与笔札著述。性喜静穆，才华发越，气质儒雅风流。',
        classicQuote: '文昌入命，利试闱文章，主多才多艺，举笔成章，福禄两全。',
      })
    }
  }

  // 3. 驿马：申子辰马在寅，寅午戌马在申，巳酉丑马在亥，亥卯未马在巳
  const YI_MA: Record<string, string> = {
    申: '寅', 子: '寅', 辰: '寅',
    寅: '申', 午: '申', 戌: '申',
    巳: '亥', 酉: '亥', 丑: '亥',
    亥: '巳', 卯: '巳', 未: '巳',
  }
  const ymTargets = Array.from(new Set([YI_MA[yZ], YI_MA[dZ]].filter(Boolean) as string[]))
  const mYm = matchZhi(ymTargets)
  if (mYm.length) {
    const ymZhis = Array.from(new Set(mYm.map((x) => x.zhi)))
    const isC = ymZhis.some(checkBranchClash)
    const isK = ymZhis.some(checkBranchKong)
    const notes: string[] = []
    if (isC) notes.push('驿马逢冲：如野马脱缰，主四海驰驱，舟车奔波极频。')
    if (isK) notes.push('驿马逢空：主心志虽远而身行受拘，多劳少成。')
    list.push({
      id: 'yima',
      name: '驿马',
      type: 'ji',
      sourceRule: '年日地支三合局',
      sourceChar: `${yZ}/${dZ}`,
      sourcePillar: '年日两柱',
      landedZhi: ymZhis,
      landedPillars: mYm.map((x) => `${x.pName} (${x.zhi})`),
      isClashed: isC,
      isKong: isK,
      conditionNotes: notes,
      description: '迁动迁居、商旅舟车之司。见禄为马跃龙门，主远方发达、出国出关、开疆拓土之兆。',
      classicQuote: '马奔四海，动中得禄。吉星乘之威振八荒，凶神合之奔驰劳碌。',
    })
  }

  // 4. 桃花（咸池）：申子辰在酉，寅午戌在卯，巳酉丑在午，亥卯未在子
  const TAO_HUA: Record<string, string> = {
    申: '酉', 子: '酉', 辰: '酉',
    寅: '卯', 午: '卯', 戌: '卯',
    巳: '午', 酉: '午', 丑: '午',
    亥: '子', 卯: '子', 未: '子',
  }
  const thTargets = Array.from(new Set([TAO_HUA[yZ], TAO_HUA[dZ]].filter(Boolean) as string[]))
  const mTh = matchZhi(thTargets)
  if (mTh.length) {
    const thZhis = Array.from(new Set(mTh.map((x) => x.zhi)))
    list.push({
      id: 'taohua',
      name: '咸池桃花',
      type: 'ji',
      sourceRule: '年日沐浴咸池',
      sourceChar: `${yZ}/${dZ}`,
      sourcePillar: '年日两柱',
      landedZhi: thZhis,
      landedPillars: mTh.map((x) => `${x.pName} (${x.zhi})`),
      isClashed: thZhis.some(checkBranchClash),
      isKong: thZhis.some(checkBranchKong),
      conditionNotes: ['沐浴之水，主异性情缘、声容风采与艺术审美。'],
      description: '人缘风仪之曜。容姿丰朗，交际通融，多得异性照拂；若临正官正印则为雅贵名流。',
      classicQuote: '咸池风露，性巧聪明，多情好色，风流倜傥。',
    })
  }

  // 5. 华盖：申子辰见辰，寅午戌见戌，巳酉丑见丑，亥卯未见未
  const HUA_GAI: Record<string, string> = {
    申: '辰', 子: '辰', 辰: '辰',
    寅: '戌', 午: '戌', 戌: '戌',
    巳: '丑', 酉: '丑', 丑: '丑',
    亥: '未', 卯: '未', 未: '未',
  }
  const hgTargets = Array.from(new Set([HUA_GAI[yZ], HUA_GAI[dZ]].filter(Boolean) as string[]))
  const mHg = matchZhi(hgTargets)
  if (mHg.length) {
    const hgZhis = Array.from(new Set(mHg.map((x) => x.zhi)))
    const isK = hgZhis.some(checkBranchKong)
    const notes: string[] = []
    if (isK) notes.push('华盖逢空亡：天生具玄门慧根，深好释道医卜与哲学隐修。')
    list.push({
      id: 'huagai',
      name: '华盖',
      type: 'ji',
      sourceRule: '三合局墓库宝盖',
      sourceChar: `${yZ}/${dZ}`,
      sourcePillar: '年日两柱',
      landedZhi: hgZhis,
      landedPillars: mHg.map((x) => `${x.pName} (${x.zhi})`),
      isClashed: hgZhis.some(checkBranchClash),
      isKong: isK,
      conditionNotes: notes,
      description: '玉皇宝盖，文星孤清。主心灵超脱、孤芳自赏、博学精微，喜玄学哲思、禅修艺术。',
      classicQuote: '华盖者，天子宝伞也。主文章孤拔，见解超凡，空亡者多隐逸僧道。',
    })
  }

  // 6. 将星：申子辰见子，寅午戌见午，巳酉丑见酉，亥卯未见卯
  const JIANG_XING: Record<string, string> = {
    申: '子', 子: '子', 辰: '子',
    寅: '午', 午: '午', 戌: '午',
    巳: '酉', 酉: '酉', 丑: '酉',
    亥: '卯', 卯: '卯', 未: '卯',
  }
  const jxTargets = Array.from(new Set([JIANG_XING[yZ], JIANG_XING[dZ]].filter(Boolean) as string[]))
  const mJx = matchZhi(jxTargets)
  if (mJx.length) {
    const jxZhis = Array.from(new Set(mJx.map((x) => x.zhi)))
    list.push({
      id: 'jiangxing',
      name: '将星',
      type: 'ji',
      sourceRule: '三合中位帝旺',
      sourceChar: `${yZ}/${dZ}`,
      sourcePillar: '年日两柱',
      landedZhi: jxZhis,
      landedPillars: mJx.map((x) => `${x.pName} (${x.zhi})`),
      isClashed: jxZhis.some(checkBranchClash),
      isKong: jxZhis.some(checkBranchKong),
      conditionNotes: [],
      description: '领袖威严之星。如将帅升帐，具决断力、权谋与统御魄力，利于执掌权柄主持大局。',
      classicQuote: '将星文武两相宜，禄重权高足可知。',
    })
  }

  // 7. 禄神：甲在寅，乙在卯，丙戊在巳，丁己在午，庚在申，辛在酉，壬在亥，癸在子
  const LU_SHEN: Record<string, string> = {
    甲: '寅', 乙: '卯', 丙: '巳', 戊: '巳', 丁: '午', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
  }
  const luZhi = LU_SHEN[dG]
  if (luZhi) {
    const mLu = matchZhi([luZhi])
    if (mLu.length) {
      list.push({
        id: 'lushen',
        name: '专禄神',
        type: 'ji',
        sourceRule: '日干临官禄地',
        sourceChar: dG,
        sourcePillar: '日元',
        landedZhi: [luZhi],
        landedPillars: mLu.map((x) => `${x.pName} (${x.zhi})`),
        isClashed: checkBranchClash(luZhi),
        isKong: checkBranchKong(luZhi),
        conditionNotes: checkBranchClash(luZhi) ? ['破禄：逢冲为破禄，财源易生大消耗。'] : [],
        description: '天爵禄食之原。身享福荫，食禄丰隆，安稳固实，平生少饥馑之虑。',
        classicQuote: '禄者爵禄也，当得势之时，食千钟之俸，为养命之源。',
      })
    }
  }

  // 8. 羊刃：甲在卯，丙戊在午，庚在酉，壬在子
  const YANG_REN: Record<string, string> = {
    甲: '卯', 丙: '午', 戊: '午', 庚: '酉', 壬: '子',
  }
  const yrZhi = YANG_REN[dG]
  if (yrZhi) {
    const mYr = matchZhi([yrZhi])
    if (mYr.length) {
      list.push({
        id: 'yangren',
        name: '羊刃',
        type: 'xiong',
        sourceRule: '日干帝旺太盛',
        sourceChar: dG,
        sourcePillar: '日元',
        landedZhi: [yrZhi],
        landedPillars: mYr.map((x) => `${x.pName} (${x.zhi})`),
        isClashed: checkBranchClash(yrZhi),
        isKong: checkBranchKong(yrZhi),
        conditionNotes: ['旺极成刃：性刚烈果决，利武贵外科、技术开创；防刚愎伤人。'],
        description: '刚烈果决之极。身强逢之为杀戮之柄，身弱逢之为救命长枪；重在有七杀合制。',
        classicQuote: '羊刃者，禄前一位也。极刚极猛，杀伐之柄，身弱喜其帮身，身强忌其猖獗。',
      })
    }
  }

  // 9. 天德 / 月德贵人
  const TIAN_DE: Record<string, string> = {
    寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲',
    申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚',
  }
  const YUE_DE: Record<string, string> = {
    寅: '丙', 午: '丙', 戌: '丙',
    申: '壬', 子: '壬', 辰: '壬',
    亥: '甲', 卯: '甲', 未: '甲',
    巳: '庚', 酉: '庚', 丑: '庚',
  }
  const tdChar = TIAN_DE[mZ]
  const ydChar = YUE_DE[mZ]
  const allChars = [yearGan.value, yearZhi.value, monthGan.value, dayGan.value, dayZhi.value, hourGan.value, hourZhi.value]
  if (tdChar && allChars.includes(tdChar)) {
    list.push({
      id: 'tiande',
      name: '天德贵人',
      type: 'ji',
      sourceRule: '月令三合化气',
      sourceChar: mZ,
      sourcePillar: '月令提纲',
      landedZhi: [tdChar],
      landedPillars: ['四柱透出'],
      isClashed: false,
      isKong: false,
      conditionNotes: [],
      description: '天之所覆，福佑广被。平生灾愆不犯，逢凶化吉，祖德深厚，有解百难之神力。',
      classicQuote: '天德月德，逢之化险为夷，一切官非刑狱不能加害。',
    })
  }
  if (ydChar && allChars.includes(ydChar)) {
    list.push({
      id: 'yuede',
      name: '月德贵人',
      type: 'ji',
      sourceRule: '月令三合阳干',
      sourceChar: mZ,
      sourcePillar: '月令提纲',
      landedZhi: [ydChar],
      landedPillars: ['四柱透出'],
      isClashed: false,
      isKong: false,
      conditionNotes: [],
      description: '日月照临，福慧双全。性纯和慈惠，多受人敬重爱戴，万灾潜消。',
      classicQuote: '月德照命，所求皆顺，处事宽仁，天佑福泽。',
    })
  }

  // 10. 孤辰寡宿：亥子丑寅孤戌寡，寅卯辰巳孤丑寡，巳午未申孤辰寡，申酉戌亥孤未寡
  const GU_CHEN: Record<string, string> = {
    亥: '寅', 子: '寅', 丑: '寅',
    寅: '巳', 卯: '巳', 辰: '巳',
    巳: '申', 午: '申', 未: '申',
    申: '亥', 酉: '亥', 戌: '亥',
  }
  const GUA_SU: Record<string, string> = {
    亥: '戌', 子: '戌', 丑: '戌',
    寅: '丑', 卯: '丑', 辰: '丑',
    巳: '辰', 午: '辰', 未: '辰',
    申: '未', 酉: '未', 戌: '未',
  }
  const gcZhi = GU_CHEN[yZ]
  const gsZhi = GUA_SU[yZ]
  if (gcZhi) {
    const mGc = matchZhi([gcZhi])
    if (mGc.length) {
      list.push({
        id: 'guchen',
        name: '孤辰',
        type: 'xiong',
        sourceRule: '年支前位孤介',
        sourceChar: yZ,
        sourcePillar: '年支',
        landedZhi: [gcZhi],
        landedPillars: mGc.map((x) => `${x.pName} (${x.zhi})`),
        isClashed: checkBranchClash(gcZhi),
        isKong: checkBranchKong(gcZhi),
        conditionNotes: ['独步自立：好独立特行，不媚于俗，宜技术精研与学术清修。'],
        description: '主性情独立、不喜逢迎随众。男忌孤辰，喜自得其乐，难免微有清冷之叹。',
        classicQuote: '孤辰切忌男命逢，男逢孤辰多傲骨，不入俗流。',
      })
    }
  }
  if (gsZhi) {
    const mGs = matchZhi([gsZhi])
    if (mGs.length) {
      list.push({
        id: 'guasu',
        name: '寡宿',
        type: 'xiong',
        sourceRule: '年支后位幽居',
        sourceChar: yZ,
        sourcePillar: '年支',
        landedZhi: [gsZhi],
        landedPillars: mGs.map((x) => `${x.pName} (${x.zhi})`),
        isClashed: checkBranchClash(gsZhi),
        isKong: checkBranchKong(gsZhi),
        conditionNotes: ['清修深藏：内心世界深沉丰富，不易轻易向人剖露心扉。'],
        description: '主性喜幽静清闲。自立坚忍，不随波逐流，于学术宗教有特异宿慧。',
        classicQuote: '寡宿孤星，深沉少言，独守芳华。',
      })
    }
  }

  // 11. 劫煞与亡神
  const JIE_SHA: Record<string, string> = {
    申: '巳', 子: '巳', 辰: '巳',
    寅: '亥', 午: '亥', 戌: '亥',
    巳: '寅', 酉: '寅', 丑: '寅',
    亥: '申', 卯: '申', 未: '申',
  }
  const jsZhi = JIE_SHA[yZ]
  if (jsZhi) {
    const mJs = matchZhi([jsZhi])
    if (mJs.length) {
      list.push({
        id: 'jiesha',
        name: '劫煞',
        type: 'xiong',
        sourceRule: '三合五行绝地',
        sourceChar: yZ,
        sourcePillar: '年支',
        landedZhi: [jsZhi],
        landedPillars: mJs.map((x) => `${x.pName} (${x.zhi})`),
        isClashed: checkBranchClash(jsZhi),
        isKong: checkBranchKong(jsZhi),
        conditionNotes: ['绝处逢生：临吉神则机智勇烈，临凶煞防波折争端。'],
        description: '天地肃杀破击之气。利于决断、刑法、开创破局；忌财星带劫。',
        classicQuote: '劫煞为灾不可当，徒然奔走名利场。若得吉星相护照，反成威武震边疆。',
      })
    }
  }

  // 默认选中第一个
  if (!selectedShensha.value && list.length) {
    selectedShensha.value = list[0]!
  }

  return list
})

const jiShenList = computed(() => activeShenshaList.value.filter((s) => s.type === 'ji'))
const xiongShaList = computed(() => activeShenshaList.value.filter((s) => s.type === 'xiong'))

function branchCenterPos(idx: number): { x: number; y: number } {
  const angle = ((idx * 30 - 90) * Math.PI) / 180
  return {
    x: 180 + 124 * Math.cos(angle),
    y: 180 + 124 * Math.sin(angle),
  }
}

function branchPillarNotePos(idx: number): { x: number; y: number } {
  const angle = ((idx * 30 - 90) * Math.PI) / 180
  return {
    x: 180 + 154 * Math.cos(angle),
    y: 180 + 154 * Math.sin(angle),
  }
}

function branchCountBadgePos(idx: number): { x: number; y: number } {
  const angle = ((idx * 30 - 90) * Math.PI) / 180
  return {
    x: 180 + 96 * Math.cos(angle),
    y: 180 + 96 * Math.sin(angle),
  }
}

function branchSectorPath(idx: number): string {
  const startA = (((idx * 30 - 90 - 15) + 3) * Math.PI) / 180
  const endA = (((idx * 30 - 90 + 15) - 3) * Math.PI) / 180
  const rIn = 104
  const rOut = 166

  const x1 = 180 + rOut * Math.cos(startA)
  const y1 = 180 + rOut * Math.sin(startA)
  const x2 = 180 + rOut * Math.cos(endA)
  const y2 = 180 + rOut * Math.sin(endA)
  const x3 = 180 + rIn * Math.cos(endA)
  const y3 = 180 + rIn * Math.sin(endA)
  const x4 = 180 + rIn * Math.cos(startA)
  const y4 = 180 + rIn * Math.sin(startA)

  return `M ${x1} ${y1} A ${rOut} ${rOut} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`
}

function getShenshaCountAt(zhi: string): number {
  return activeShenshaList.value.filter((s) => s.landedZhi.includes(zhi)).length
}

function hasJiShen(zhi: string): boolean {
  return activeShenshaList.value.some((s) => s.type === 'ji' && s.landedZhi.includes(zhi))
}

function hasXiongSha(zhi: string): boolean {
  return activeShenshaList.value.some((s) => s.type === 'xiong' && s.landedZhi.includes(zhi))
}

function onSelectBranch(zhi: string): void {
  selectedZhi.value = zhi
  const found = activeShenshaList.value.find((s) => s.landedZhi.includes(zhi))
  if (found) {
    selectedShensha.value = found
  }
  sfx.stoneClack(0.06)
}

function onSelectShensha(ss: ShenshaData): void {
  selectedShensha.value = ss
  if (ss.landedZhi.length) {
    selectedZhi.value = ss.landedZhi[0]!
  }
  sfx.woodClack(0.06)
}

function resetSelection(): void {
  selectedShensha.value = null
  selectedZhi.value = null
  sfx.ding()
}
</script>

<style scoped>
.bazi-shensha-compass {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  margin-top: var(--sp-4);
  background: var(--panel-2);
  border: 1px solid var(--line);
  padding: var(--sp-4);
}

.bsc-header {
  border-bottom: 1px dashed var(--line);
  padding-bottom: var(--sp-2);
}

.bh-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bh-badge {
  font-size: 10px;
  padding: 2px 8px;
  background: var(--inset);
  color: var(--gold);
  border: 1px solid var(--line);
  letter-spacing: 0.16em;
  border-radius: 2px;
}

.bh-title {
  margin: 0;
  font-family: var(--display);
  font-size: 19px;
  color: var(--ink);
}

.bh-sub {
  margin: 6px 0 0 0;
  font-size: 12px;
  color: var(--sub);
  line-height: 1.6;
}

/* 布局：左右排布 */
.bsc-main-layout {
  display: grid;
  grid-template-columns: 360px 1fr;
  gap: var(--sp-4);
  align-items: flex-start;
}

/* 左侧：罗盘 */
.compass-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
}

.compass-outer {
  position: relative;
  width: 330px;
  height: 330px;
}

.compass-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
  user-select: none;
}

.pillar-present-sector {
  fill: color-mix(in srgb, var(--gold) 12%, transparent);
}

.branch-mark-group {
  cursor: pointer;
}

.branch-mark-group:hover .bz-label {
  fill: var(--gold);
  font-weight: bold;
}

.bz-label {
  font-family: var(--display);
  font-size: 17px;
  fill: var(--dim);
  transition: all var(--dur-fast) var(--ease-out);
}

.branch-mark-group.isPillar .bz-label {
  fill: var(--ink);
  font-weight: 600;
}

.branch-mark-group.isSelected .bz-label,
.branch-mark-group.isLanded .bz-label {
  fill: var(--gold);
  font-size: 21px;
  font-weight: 700;
}

.pillar-badge-text {
  font-size: 9px;
  font-family: var(--font-serif);
  fill: var(--gold);
  font-weight: 600;
}

.count-badge-dot {
  fill: var(--dim);
}
.count-badge-dot.hasJi {
  fill: var(--gold);
}
.count-badge-dot.hasXiong {
  fill: #991b1b;
}

.center-hub-circle {
  fill: var(--panel-2);
  stroke: var(--line);
  stroke-width: 1;
}

.hub-text-main {
  font-family: var(--display);
  font-size: 13px;
  fill: var(--gold);
  font-weight: bold;
}

.hub-text-sub {
  font-size: 9px;
  fill: var(--dim);
  letter-spacing: 0.1em;
}

/* 罗盘引力光轨 */
.shensha-ray-line {
  stroke-width: 2;
  stroke-linecap: round;
  stroke-dasharray: 4, 4;
}
.shensha-ray-line.ji {
  stroke: var(--gold);
}
.shensha-ray-line.xiong {
  stroke: #991b1b;
}

.shensha-pulse-ring {
  fill: none;
  stroke-width: 1.5;
  animation: pulse-grow 2s infinite ease-out;
}
.shensha-pulse-ring.ji {
  stroke: var(--gold);
}
.shensha-pulse-ring.xiong {
  stroke: #991b1b;
}

@keyframes pulse-grow {
  0% { transform: scale(0.9); opacity: 0.9; }
  100% { transform: scale(1.4); opacity: 0; }
}

.compass-ctrl-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  font-size: 11px;
  color: var(--dim);
}

/* 右侧：神煞签牒与详析 */
.shensha-info-col {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.stats-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 2px 8px;
  border: 1px solid var(--line);
  background: var(--inset);
  color: var(--sub);
  border-radius: 2px;
}

.stat-pill .dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}
.stat-pill .dot.ji { background: var(--gold); }
.stat-pill .dot.xiong { background: #991b1b; }
.stat-pill .dot.neu { background: var(--dim); }

/* 神煞印签网格 */
.seals-scroll-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 6px;
  max-height: 195px;
  overflow-y: auto;
  padding: 2px;
}

.ss-seal-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px 8px;
  border: 1px solid var(--line);
  background: var(--panel-2);
  border-radius: 2px;
  cursor: pointer;
  text-align: left;
  transition: all var(--dur-fast) var(--ease-out);
}

.ss-seal-item:hover {
  border-color: var(--gold);
}

.ss-seal-item.active {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, transparent);
}

.ssi-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.ssi-name {
  font-family: var(--display);
  font-size: 13px;
  color: var(--ink);
}

.ssi-type-tag {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 2px;
}
.ssi-type-tag.ji {
  background: color-mix(in srgb, var(--gold) 15%, transparent);
  color: var(--gold);
}
.ssi-type-tag.xiong {
  background: #fef2f2;
  color: #991b1b;
}

.ssi-bottom {
  display: flex;
  flex-direction: column;
  gap: 1px;
  font-size: 10px;
  color: var(--dim);
}

.ssi-warn-bar {
  display: flex;
  gap: 4px;
  margin-top: 2px;
}
.warn-chong {
  font-size: 9px;
  color: #b45309;
}
.warn-kong {
  font-size: 9px;
  color: #6b7280;
}

/* 详析卡片 */
.ss-detail-card {
  background: var(--inset);
  border: 1px solid var(--line);
  padding: var(--sp-3);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  border-left: 3px solid var(--gold);
}

.ssd-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-bottom: 1px dashed var(--line);
  padding-bottom: 6px;
}

.ssdh-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
}

.ssd-name {
  margin: 0;
  font-family: var(--display);
  font-size: 16px;
  color: var(--ink);
}

.ssd-type-badge {
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 2px;
}
.ssd-type-badge.ji {
  background: color-mix(in srgb, var(--gold) 18%, transparent);
  color: var(--gold);
}
.ssd-type-badge.xiong {
  background: #fee2e2;
  color: #991b1b;
}

.ssd-source-badge {
  font-size: 11px;
  color: var(--dim);
}

.ssd-loc-row {
  font-size: 12px;
  color: var(--sub);
}

.ssd-cond-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
  background: var(--panel-2);
  padding: 6px 8px;
  border: 1px solid #fde68a;
  border-radius: 2px;
}

.cond-item {
  display: flex;
  align-items: baseline;
  gap: 4px;
  font-size: 11px;
  color: #92400e;
}

.ssd-summary {
  font-size: 12px;
  color: var(--sub);
  line-height: 1.6;
}

.ssd-citation {
  background: var(--panel-2);
  border: 1px solid var(--line);
  padding: 6px 10px;
  border-radius: 2px;
}

.cit-title {
  font-size: 11px;
  color: var(--ink);
}

.cit-body {
  margin: 3px 0 0 0;
  font-size: 11px;
  color: var(--dim);
  font-style: italic;
  line-height: 1.5;
}

.ss-empty-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: var(--sp-4);
  background: var(--inset);
  border: 1px dashed var(--line);
  color: var(--dim);
  font-size: 12px;
}

@media (max-width: 860px) {
  .bsc-main-layout {
    grid-template-columns: 1fr;
  }
  .compass-col {
    width: 100%;
  }
}
</style>
