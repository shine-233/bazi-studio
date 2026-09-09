<template>
  <div class="qimen-stratagem-bench" aria-label="奇门遁甲兵法用神沙盘推演仪">
    <!-- 顶栏标题与经义说明 -->
    <div class="qsb-header">
      <div class="qh-title-group">
        <span class="qh-badge">帝王之学 · 兵机枢纽</span>
        <h3 class="qh-title">奇门兵法用神沙盘</h3>
      </div>
      <p class="qh-sub">
        《烟波钓叟歌》云：「急则从神缓从门，到处仕官皆称意。主客动静各司因，旺相休囚战自胜。」
        选定推演阵势，洛书九宫沙盘立显主客落宫、生克化制、门迫击刑与兵家决胜机要。
      </p>
    </div>

    <!-- 六大推演阵势选择条 -->
    <div class="stratagem-tabs">
      <button
        v-for="(mode, key) in SCENARIOS"
        :key="key"
        class="mode-btn"
        :class="{ active: currentScenarioKey === key }"
        @click="selectScenario(key)"
      >
        <span class="mb-icon">{{ mode.icon }}</span>
        <span class="mb-name">{{ mode.name }}</span>
      </button>
    </div>

    <!-- 沙盘主工作区：左侧洛书九宫动态沙盘 + 右侧军略生克决断 -->
    <div class="qsb-body">
      <!-- 左侧：洛书九宫沙盘 (带 SVG 动态引力生克航线) -->
      <div class="sandbox-col">
        <div class="sandbox-header">
          <div class="sh-tag">
            <span class="dot host"></span> 主阵（我）：<b>{{ hostPalaceInfo?.name || '—' }}</b>
          </div>
          <div class="sh-tag">
            <span class="dot guest"></span> 客阵（彼）：<b>{{ guestPalaceInfo?.name || '—' }}</b>
          </div>
          <div v-if="auxPalaceInfo" class="sh-tag">
            <span class="dot aux"></span> 枢纽（机）：<b>{{ auxPalaceInfo.name }}</b>
          </div>
        </div>

        <div class="sandbox-grid-container" ref="gridContainerRef">
          <!-- SVG 引力航线覆盖层 -->
          <svg class="flight-lines-overlay" viewBox="0 0 360 360">
            <defs>
              <marker
                id="arrow-host-guest"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" :fill="relationColor" />
              </marker>
              <linearGradient id="vector-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" :stop-color="relationColor" stop-opacity="0.9" />
                <stop offset="100%" :stop-color="relationColor" stop-opacity="0.4" />
              </linearGradient>
            </defs>

            <!-- 主客连线 -->
            <path
              v-if="vectorPathD"
              :d="vectorPathD"
              fill="none"
              stroke="url(#vector-grad)"
              stroke-width="2.5"
              stroke-dasharray="6 4"
              class="flowing-vector"
              marker-end="url(#arrow-host-guest)"
            />

            <!-- 枢纽连线 (如果有) -->
            <path
              v-if="auxVectorPathD"
              :d="auxVectorPathD"
              fill="none"
              stroke="var(--gold)"
              stroke-width="1.5"
              stroke-dasharray="3 3"
              opacity="0.6"
            />
          </svg>

          <!-- 洛书九宫格 (4 9 2 / 3 5 7 / 8 1 6) -->
          <div class="luoshu-matrix">
            <div
              v-for="palId in PALACE_SEQUENCE"
              :key="palId"
              class="matrix-cell"
              :class="{
                'is-host': hostPalace === palId,
                'is-guest': guestPalace === palId,
                'is-aux': auxPalace === palId,
                'is-target-sel': selectedPalace === palId,
                'is-po': palaceAudits[palId]?.hasPo,
                'is-xing': palaceAudits[palId]?.hasXing,
                'is-kong': palaceAudits[palId]?.isKong,
                'is-mu': palaceAudits[palId]?.isMu,
              }"
              @click="handleCellClick(palId)"
            >
              <!-- 宫位阵位徽记 -->
              <div class="cell-badges">
                <span v-if="hostPalace === palId" class="role-badge host">主</span>
                <span v-if="guestPalace === palId" class="role-badge guest">客</span>
                <span v-if="auxPalace === palId" class="role-badge aux">枢</span>
                <span v-if="palaceAudits[palId]?.hasPo" class="warn-badge po" title="门迫：吉门不吉，凶门更凶">迫</span>
                <span v-if="palaceAudits[palId]?.hasXing" class="warn-badge xing" title="六仪击刑：损伤破败">刑</span>
                <span v-if="palaceAudits[palId]?.isKong" class="warn-badge kong" title="旬空：虚花一场">空</span>
                <span v-if="palaceAudits[palId]?.isMu" class="warn-badge mu" title="入墓：隐晦受阻">墓</span>
              </div>

              <!-- 宫头：九神 + 九星 -->
              <div class="mc-head">
                <span class="mc-shen" :class="{ zf: getPalShen(palId) === '值符' }">{{ getPalShen(palId) }}</span>
                <span class="mc-xing">{{ getPalXing(palId) }}</span>
              </div>

              <!-- 宫心：天盘干 + 八门 + 地盘仪 -->
              <div class="mc-core">
                <span class="mc-tgan">{{ getPalTianGan(palId) }}</span>
                <span class="mc-men" :class="{ 'men-ji': isMenJi(getPalMen(palId)) }">{{ getPalMen(palId) }}</span>
                <span class="mc-dgan">{{ getPalDiGan(palId) }}</span>
              </div>

              <!-- 宫底：宫名与五行 -->
              <div class="mc-foot">
                <span class="mc-pal-name">{{ PALACE_METAS[palId]?.shortName }}</span>
                <span class="mc-ele" :class="`ele-${PALACE_METAS[palId]?.wuxing}`">{{ PALACE_METAS[palId]?.wuxing }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部沙盘说明与调兵提示 -->
        <p class="sandbox-hint">
          点击沙盘任意宫位：单击切换为【主方聚焦】，双击切换为【客方对峙】；
          带红印“迫/刑/墓/空”之宫位受天机阻窒，行军运筹宜避其锋芒。
        </p>
      </div>

      <!-- 右侧：军机决断与兵法战评 -->
      <div class="verdict-col">
        <!-- 主客对峙总决断 -->
        <div class="verdict-box" :class="relationVerdict.status">
          <div class="vb-head">
            <span class="vb-seal">{{ relationVerdict.tag }}</span>
            <h4 class="vb-title">{{ currentScenario.name }} · 战局总断</h4>
          </div>

          <div class="vb-relation-bar">
            <span class="vrb-side host-side">
              【主】{{ hostPalaceInfo?.name }}（{{ hostPalaceInfo?.wuxing }}）
            </span>
            <span class="vrb-arrow" :style="{ color: relationColor }">{{ relationVerdict.arrowSymbol }}</span>
            <span class="vrb-side guest-side">
              【客】{{ guestPalaceInfo?.name }}（{{ guestPalaceInfo?.wuxing }}）
            </span>
          </div>

          <p class="vb-summary">
            {{ relationVerdict.summary }}
          </p>
        </div>

        <!-- 主客双方宫位机警透视 -->
        <div class="side-detail-grid">
          <!-- 主方态势 -->
          <div class="side-detail-card host">
            <div class="sd-head">
              <span class="sd-flag host">主方态势</span>
              <span class="sd-pal-name">{{ hostPalaceInfo?.name }}</span>
            </div>
            <ul class="sd-list">
              <li>用神担当：<b>{{ currentScenario.hostRole }}</b></li>
              <li>星门加临：<b>{{ getPalXing(hostPalace) }}</b> · <b>{{ getPalMen(hostPalace) }}</b></li>
              <li>神煞护卫：<b>{{ getPalShen(hostPalace) }}</b></li>
              <li>天盘三奇六仪：<b>{{ getPalTianGan(hostPalace) }}</b> 加 地盘 <b>{{ getPalDiGan(hostPalace) }}</b></li>
              <li v-if="hostAudits.warnings.length" class="sd-warn">
                警策：<span v-for="(w, idx) in hostAudits.warnings" :key="idx" class="warn-pill">{{ w }}</span>
              </li>
              <li v-else class="sd-safe">✓ 宫位肃爽，无刑迫墓空之虞</li>
            </ul>
          </div>

          <!-- 客方态势 -->
          <div class="side-detail-card guest">
            <div class="sd-head">
              <span class="sd-flag guest">客方/对家</span>
              <span class="sd-pal-name">{{ guestPalaceInfo?.name }}</span>
            </div>
            <ul class="sd-list">
              <li>对峙标的：<b>{{ currentScenario.guestRole }}</b></li>
              <li>星门加临：<b>{{ getPalXing(guestPalace) }}</b> · <b>{{ getPalMen(guestPalace) }}</b></li>
              <li>八神统摄：<b>{{ getPalShen(guestPalace) }}</b></li>
              <li>气机交加：<b>{{ getPalTianGan(guestPalace) }}</b> 加 地盘 <b>{{ getPalDiGan(guestPalace) }}</b></li>
              <li v-if="guestAudits.warnings.length" class="sd-warn">
                警策：<span v-for="(w, idx) in guestAudits.warnings" :key="idx" class="warn-pill">{{ w }}</span>
              </li>
              <li v-else class="sd-safe">✓ 彼宫坚实，气机自全</li>
            </ul>
          </div>
        </div>

        <!-- 古典兵策锦囊 -->
        <div class="stratagem-quote-box">
          <div class="sqb-head">
            <span class="sqb-icon">📜</span>
            <span class="sqb-title">《烟波钓叟歌》兵略密旨</span>
          </div>
          <p class="sqb-content">「{{ currentScenario.classicQuote }}」</p>
          <p class="sqb-tactics">
            <strong>【用兵机宜】：</strong>
            {{ relationVerdict.tacticsAdvice }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { sfx } from '../lib/sfx'

export interface PanData {
  yangDun: boolean
  ju: number
  yuan: '上元' | '中元' | '下元'
  jieqi: string
  fuTou: string
  diPan: string[]
  kong: string
  ma: string
  timeGZ: string
  dayGZ: string
  zhiFuXing: string
  zhiShiMen: string
  tian: Record<number, { xing: string; men: string; shen: string; gan: string; qinGan?: string }>
  geju: string[]
}

const props = defineProps<{
  pan: PanData
}>()

// 洛书九宫标准排布顺序 (3x3 行列)
const PALACE_SEQUENCE = [4, 9, 2, 3, 5, 7, 8, 1, 6]

// 洛书九宫坐标映射 (以 360x360 SVG 为基准)
const PALACE_COORDS: Record<number, { x: number; y: number }> = {
  4: { x: 60, y: 60 },
  9: { x: 180, y: 60 },
  2: { x: 300, y: 60 },
  3: { x: 60, y: 180 },
  5: { x: 180, y: 180 },
  7: { x: 300, y: 180 },
  8: { x: 60, y: 300 },
  1: { x: 180, y: 300 },
  6: { x: 300, y: 300 },
}

interface PalaceMeta {
  name: string
  shortName: string
  gua: string
  wuxing: '木' | '火' | '土' | '金' | '水'
}

const PALACE_METAS: Record<number, PalaceMeta> = {
  1: { name: '坎一宫', shortName: '坎一', gua: '坎水', wuxing: '水' },
  2: { name: '坤二宫', shortName: '坤二', gua: '坤地', wuxing: '土' },
  3: { name: '震三宫', shortName: '震三', gua: '震雷', wuxing: '木' },
  4: { name: '巽四宫', shortName: '巽四', gua: '巽风', wuxing: '木' },
  5: { name: '中五宫', shortName: '中五', gua: '中土', wuxing: '土' },
  6: { name: '乾六宫', shortName: '乾六', gua: '乾天', wuxing: '金' },
  7: { name: '兑七宫', shortName: '兑七', gua: '兑泽', wuxing: '金' },
  8: { name: '艮八宫', shortName: '艮八', gua: '艮山', wuxing: '土' },
  9: { name: '离九宫', shortName: '离九', gua: '离火', wuxing: '火' },
}

// 六大问事沙盘场景定义
interface ScenarioDef {
  name: string
  icon: string
  hostRole: string
  guestRole: string
  auxRole?: string
  getHostPalace: (p: PanData) => number
  getGuestPalace: (p: PanData) => number
  getAuxPalace?: (p: PanData) => number
  classicQuote: string
}

function findPalaceByTianGan(p: PanData, stem: string): number {
  for (let i = 1; i <= 9; i++) {
    if (i === 5) continue
    if (p.tian[i]?.gan === stem || p.tian[i]?.qinGan === stem) return i
  }
  return 1
}

function findPalaceByDiGan(p: PanData, stem: string): number {
  const idx = p.diPan.indexOf(stem)
  return idx > 0 ? (idx === 5 ? 2 : idx) : 1
}

function findPalaceByMen(p: PanData, menName: string): number {
  for (let i = 1; i <= 9; i++) {
    if (i === 5) continue
    if (p.tian[i]?.men?.startsWith(menName)) return i
  }
  return 1
}

function findPalaceByXing(p: PanData, xingName: string): number {
  for (let i = 1; i <= 9; i++) {
    if (i === 5) continue
    if (p.tian[i]?.xing?.startsWith(xingName)) return i
  }
  return 1
}

function findPalaceByShen(p: PanData, shenName: string): number {
  for (let i = 1; i <= 9; i++) {
    if (i === 5) continue
    if (p.tian[i]?.shen === shenName) return i
  }
  return 1
}

const SCENARIOS: Record<string, ScenarioDef> = {
  war: {
    name: '兵戈决胜 · 商战博弈',
    icon: '⚔️',
    hostRole: '我方兵阵（日干提纲）',
    guestRole: '客军对峙（时干锋芒）',
    auxRole: '全军统帅（值符主帅）',
    getHostPalace: (p) => findPalaceByTianGan(p, p.dayGZ[0] || '甲'),
    getGuestPalace: (p) => findPalaceByTianGan(p, p.timeGZ[0] || '庚'),
    getAuxPalace: (p) => findPalaceByShen(p, '值符'),
    classicQuote: '兵法重主客。旺克休囚为主胜，休囚克旺为客强。急则从神缓从门，天机在我。',
  },
  wealth: {
    name: '求财货殖 · 商契盈虚',
    icon: '💰',
    hostRole: '商贾东家（日干本元）',
    guestRole: '利薮财源（生门气眼）',
    auxRole: '本钱资本（甲子戊）',
    getHostPalace: (p) => findPalaceByTianGan(p, p.dayGZ[0] || '甲'),
    getGuestPalace: (p) => findPalaceByMen(p, '生'),
    getAuxPalace: (p) => findPalaceByDiGan(p, '戊'),
    classicQuote: '生门得奇落旺宫，千金立聚；生门迫制或入墓，金帛暗消。生门生日干，财来就我。',
  },
  career: {
    name: '仕进铨选 · 谒贵登科',
    icon: '📜',
    hostRole: '求谒士子（日干命度）',
    guestRole: '官星任所（开门官署）',
    auxRole: '提拔长官（值符尊宿）',
    getHostPalace: (p) => findPalaceByTianGan(p, p.dayGZ[0] || '甲'),
    getGuestPalace: (p) => findPalaceByMen(p, '开'),
    getAuxPalace: (p) => findPalaceByShen(p, '值符'),
    classicQuote: '开门天门亨通，克我则降，生我则拔。得三奇吉格加临，必有金榜题名、擢升之庆。',
  },
  marriage: {
    name: '百年好合 · 秦晋交欢',
    icon: '💍',
    hostRole: '男方仪范（庚金乾纲）',
    guestRole: '女家端庄（乙奇坤德）',
    auxRole: '月老媒聘（六合尊神）',
    getHostPalace: (p) => findPalaceByTianGan(p, '庚'),
    getGuestPalace: (p) => findPalaceByTianGan(p, '乙'),
    getAuxPalace: (p) => findPalaceByShen(p, '六合'),
    classicQuote: '乙庚和好琴瑟合，六合落吉宫婚媾谐；乙克庚男多退缩，庚克乙女受折磨。',
  },
  health: {
    name: '岐黄问疾 · 药石除疴',
    icon: '🌿',
    hostRole: '病患本命（日干病源）',
    guestRole: '神医妙药（天心/乙奇）',
    auxRole: '沉疴死节（天芮病星）',
    getHostPalace: (p) => findPalaceByTianGan(p, p.dayGZ[0] || '甲'),
    getGuestPalace: (p) => findPalaceByXing(p, '天心'),
    getAuxPalace: (p) => findPalaceByXing(p, '天芮'),
    classicQuote: '天心星临奇为良医，天芮为病根。天心克天芮病立愈，天芮克天心神医莫挽。',
  },
  travel: {
    name: '行旅出关 · 遁甲避险',
    icon: '🧭',
    hostRole: '行路旅人（日干身宫）',
    guestRole: '前行吉方（直使方所）',
    auxRole: '险恶盗寇（白虎凶神）',
    getHostPalace: (p) => findPalaceByTianGan(p, p.dayGZ[0] || '甲'),
    getGuestPalace: (p) => findPalaceByMen(p, props.pan.zhiShiMen.slice(0, 1)),
    getAuxPalace: (p) => findPalaceByShen(p, '白虎'),
    classicQuote: '出行赴险，须出三奇，乘吉门以避凶煞。驿马动而有乘，莫向白虎投罗网。',
  },
}

const currentScenarioKey = ref<string>('war')
const currentScenario = computed(() => SCENARIOS[currentScenarioKey.value] || SCENARIOS.war!)

// 选定或手动微调的宫位
const manualHostPalace = ref<number | null>(null)
const manualGuestPalace = ref<number | null>(null)
const selectedPalace = ref<number | null>(null)

function selectScenario(key: string): void {
  currentScenarioKey.value = key
  manualHostPalace.value = null
  manualGuestPalace.value = null
  selectedPalace.value = null
  sfx.chime(440, 0.25)
}

const hostPalace = computed<number>(() => {
  if (manualHostPalace.value) return manualHostPalace.value
  return currentScenario.value.getHostPalace(props.pan)
})

const guestPalace = computed<number>(() => {
  if (manualGuestPalace.value) return manualGuestPalace.value
  return currentScenario.value.getGuestPalace(props.pan)
})

const auxPalace = computed<number | null>(() => {
  if (currentScenario.value.getAuxPalace) {
    return currentScenario.value.getAuxPalace(props.pan)
  }
  return null
})

const hostPalaceInfo = computed(() => PALACE_METAS[hostPalace.value])
const guestPalaceInfo = computed(() => PALACE_METAS[guestPalace.value])
const auxPalaceInfo = computed(() => auxPalace.value ? PALACE_METAS[auxPalace.value] : null)

// 宫位辅助提取函数
function getPalShen(pal: number): string {
  if (pal === 5) return '中五'
  return props.pan.tian[pal]?.shen || '—'
}
function getPalXing(pal: number): string {
  if (pal === 5) return '天禽'
  return props.pan.tian[pal]?.xing || '—'
}
function getPalMen(pal: number): string {
  if (pal === 5) return '寄坤'
  return props.pan.tian[pal]?.men || '—'
}
function getPalTianGan(pal: number): string {
  if (pal === 5) return props.pan.diPan[5] || '戊'
  return props.pan.tian[pal]?.gan || '—'
}
function getPalDiGan(pal: number): string {
  return props.pan.diPan[pal] || '—'
}
function isMenJi(men: string): boolean {
  return ['开门', '休门', '生门'].includes(men)
}

// 门迫、击刑、入墓、旬空检定
const MEN_PO: Record<string, number[]> = {
  伤门: [2, 8], 杜门: [2, 8], 景门: [6, 7], 生门: [1], 休门: [9], 开门: [3, 4], 惊门: [3, 4], 死门: [1],
}
const JI_XING: Record<string, number> = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 }
const RU_MU: Record<string, number[]> = {
  乙: [6], 丙: [6], 戊: [6],
  丁: [8], 己: [8], 庚: [8],
  辛: [4], 壬: [2], 癸: [4],
}

interface PalaceAudit {
  hasPo: boolean
  hasXing: boolean
  isMu: boolean
  isKong: boolean
  warnings: string[]
}

const palaceAudits = computed<Record<number, PalaceAudit>>(() => {
  const map: Record<number, PalaceAudit> = {}
  const kongBranches = props.pan.kong || ''

  // 地支与洛书宫对照
  const ZHI_PALACES: Record<string, number> = {
    子: 1, 丑: 8, 寅: 8, 卯: 3, 辰: 4, 巳: 4, 午: 9, 未: 2, 申: 2, 酉: 7, 戌: 6, 亥: 6,
  }
  const kongPalaces: number[] = []
  for (const char of kongBranches) {
    if (ZHI_PALACES[char]) kongPalaces.push(ZHI_PALACES[char]!)
  }

  for (let pal = 1; pal <= 9; pal++) {
    const warnings: string[] = []
    const men = props.pan.tian[pal]?.men || ''
    const diGan = props.pan.diPan[pal] || ''
    const tianGan = props.pan.tian[pal]?.gan || ''

    const hasPo = Boolean(MEN_PO[men]?.includes(pal))
    if (hasPo) warnings.push(`门迫（${men}受宫克制）`)

    const hasXing = Boolean(diGan && JI_XING[diGan] === pal)
    if (hasXing) warnings.push(`六仪击刑（${diGan}仪犯刑）`)

    const isMu = Boolean(tianGan && RU_MU[tianGan]?.includes(pal))
    if (isMu) warnings.push(`天干入墓（${tianGan}入库闭塞）`)

    const isKong = kongPalaces.includes(pal)
    if (isKong) warnings.push(`旬空落陷（空亡气散）`)

    map[pal] = { hasPo, hasXing, isMu, isKong, warnings }
  }
  return map
})

const hostAudits = computed(() => palaceAudits.value[hostPalace.value] || { warnings: [] })
const guestAudits = computed(() => palaceAudits.value[guestPalace.value] || { warnings: [] })

// 五行生克推导
const WUXING_GEN = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
const WUXING_REST = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

interface RelationVerdict {
  status: 'host-win' | 'guest-win' | 'draw' | 'host-drain' | 'guest-boost'
  tag: string
  arrowSymbol: string
  summary: string
  tacticsAdvice: string
}

const relationVerdict = computed<RelationVerdict>(() => {
  const hEle = hostPalaceInfo.value?.wuxing
  const gEle = guestPalaceInfo.value?.wuxing

  if (!hEle || !gEle) {
    return {
      status: 'draw',
      tag: '中和',
      arrowSymbol: '↔',
      summary: '双方气机平稳，动静各司其职。',
      tacticsAdvice: '按兵不动，静观其变。',
    }
  }

  if (hEle === gEle) {
    return {
      status: 'draw',
      tag: '比和',
      arrowSymbol: '══',
      summary: `主客同属【${hEle}】，势均力敌，两相拉锯。不可轻敌冒进，宜修德治军，静待风云变色。`,
      tacticsAdvice: '势均力敌之际，先发者耗力，后发者制人；宜深筑垒堑，蓄锐蓄粮。',
    }
  }

  if (WUXING_REST[hEle] === gEle) {
    return {
      status: 'host-win',
      tag: '主克客 · 大胜',
      arrowSymbol: '──►',
      summary: `主阵【${hEle}】克制彼客【${gEle}】。兵威在我，出师摧枯拉朽，商战夺得头筹，百谋皆遂！`,
      tacticsAdvice: '顺风扬帆，当速战速决！用兵者乘胜进击，商贾者立下契约，勿贻敌喘息之机。',
    }
  }

  if (WUXING_REST[gEle] === hEle) {
    return {
      status: 'guest-win',
      tag: '客克主 · 避锋',
      arrowSymbol: '◄──',
      summary: `彼客【${gEle}】反克我主【${hEle}】。客强主弱，犯其锋芒必致挫伤；官司防黜，行险慎防倾危。`,
      tacticsAdvice: '急则深沟高垒，缓则遁甲远遁！不可正面对冲，宜依值符、三奇之方以迂回化解。',
    }
  }

  if (WUXING_GEN[hEle] === gEle) {
    return {
      status: 'host-drain',
      tag: '主生客 · 耗损',
      arrowSymbol: '───○',
      summary: `我主【${hEle}】生彼客【${gEle}】。多生耗泄，劳碌资敌，为他人作嫁衣裳，虚掷资本精力。`,
      tacticsAdvice: '收敛开支与兵马，暂缓大规模追加投资或远征，谨防内耗虚脱。',
    }
  }

  if (WUXING_GEN[gEle] === hEle) {
    return {
      status: 'guest-boost',
      tag: '客生主 · 顺遂',
      arrowSymbol: '○───',
      summary: `彼客【${gEle}】生我主【${hEle}】。得天独厚，外援自至，对方诚心来附，坐收不战而胜之利！`,
      tacticsAdvice: '虚怀若谷以纳其归附；顺水推舟，乘其输送之力以成万全之功。',
    }
  }

  return {
    status: 'draw',
    tag: '玄妙',
    arrowSymbol: '↔',
    summary: '主客交互微妙，各有千秋。',
    tacticsAdvice: '审时度势，择吉而动。',
  }
})

const relationColor = computed(() => {
  switch (relationVerdict.value.status) {
    case 'host-win': return 'var(--gold, #b45309)'
    case 'guest-boost': return 'var(--jade, #047857)'
    case 'guest-win': return 'var(--vermilion, #b91c1c)'
    case 'host-drain': return 'var(--indigo, #4338ca)'
    default: return 'var(--sub, #6b7280)'
  }
})

// 矢量箭头 SVG 路径计算
const vectorPathD = computed(() => {
  const p1 = PALACE_COORDS[hostPalace.value]
  const p2 = PALACE_COORDS[guestPalace.value]
  if (!p1 || !p2 || hostPalace.value === guestPalace.value) return ''

  // 稍微向外弯曲的贝塞尔曲线
  const dx = p2.x - p1.x
  const dy = p2.y - p1.y
  const cx = (p1.x + p2.x) / 2 - dy * 0.18
  const cy = (p1.y + p2.y) / 2 + dx * 0.18

  return `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`
})

const auxVectorPathD = computed(() => {
  if (!auxPalace.value) return ''
  const p1 = PALACE_COORDS[hostPalace.value]
  const p2 = PALACE_COORDS[auxPalace.value]
  if (!p1 || !p2 || hostPalace.value === auxPalace.value) return ''
  return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`
})

// 点击单元格：交互指定主方或客方
let clickTimer: number | null = null
function handleCellClick(palId: number): void {
  if (clickTimer) {
    // 双击：指定为客方
    clearTimeout(clickTimer)
    clickTimer = null
    manualGuestPalace.value = palId
    sfx.stoneClack(0.08)
  } else {
    // 单击：等待判断是否为双击，或指定为主方
    clickTimer = window.setTimeout(() => {
      clickTimer = null
      manualHostPalace.value = palId
      selectedPalace.value = palId
      sfx.stoneClack(0.06)
    }, 240)
  }
}

onMounted(() => {
  sfx.chime(520, 0.15)
})
</script>

<style scoped>
.qimen-stratagem-bench {
  margin: 1.6rem 0;
  padding: 1.4rem;
  background: var(--panel, #faf7ee);
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 4px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  font-family: var(--font-serif, "Songti SC", "Noto Serif SC", serif);
  color: var(--text, #1c1c1c);
}

.qsb-header {
  border-bottom: 1px solid var(--line, #e2d9c8);
  padding-bottom: 0.8rem;
  margin-bottom: 1rem;
}

.qh-title-group {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.4rem;
}

.qh-badge {
  font-size: 0.72rem;
  padding: 0.15rem 0.5rem;
  background: var(--vermilion, #8b2615);
  color: #fff;
  border-radius: 2px;
  letter-spacing: 0.05em;
}

.qh-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--text, #1c1c1c);
}

.qh-sub {
  margin: 0;
  font-size: 0.85rem;
  color: var(--sub, #5c5549);
  line-height: 1.5;
}

/* 场景标签条 */
.stratagem-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1.2rem;
}

.mode-btn {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.75rem;
  font-size: 0.82rem;
  background: var(--panel-2, #f3ece0);
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  cursor: pointer;
  color: var(--text, #2c2825);
  transition: all 0.18s ease;
}

.mode-btn:hover {
  background: var(--panel-3, #eae1d2);
  border-color: var(--gold, #b45309);
}

.mode-btn.active {
  background: var(--panel, #ffffff);
  border-color: var(--vermilion, #8b2615);
  color: var(--vermilion, #8b2615);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(139, 38, 21, 0.15);
}

/* 主工作区左右布局 */
.qsb-body {
  display: grid;
  grid-template-columns: 370px 1fr;
  gap: 1.4rem;
}

@media (max-width: 900px) {
  .qsb-body {
    grid-template-columns: 1fr;
  }
}

/* 左侧沙盘 */
.sandbox-col {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.sandbox-header {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  font-size: 0.8rem;
}

.sh-tag {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  background: var(--panel-2, #f5efe4);
  padding: 0.2rem 0.5rem;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}
.dot.host { background: var(--vermilion, #8b2615); }
.dot.guest { background: #1e3a8a; }
.dot.aux { background: #047857; }

.sandbox-grid-container {
  position: relative;
  width: 100%;
  max-width: 360px;
  aspect-ratio: 1;
  background: var(--panel-2, #f5efe3);
  border: 1.5px solid var(--line, #d8cbbe);
  padding: 6px;
  box-sizing: border-box;
  margin: 0 auto;
}

.flight-lines-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
}

.flowing-vector {
  animation: dashFlow 1.8s linear infinite;
}

@keyframes dashFlow {
  from { stroke-dashoffset: 20; }
  to { stroke-dashoffset: 0; }
}

.luoshu-matrix {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 5px;
  width: 100%;
  height: 100%;
}

.matrix-cell {
  position: relative;
  background: var(--panel, #fdfbf7);
  border: 1px solid var(--line, #e5dccf);
  padding: 4px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
}

.matrix-cell:hover {
  background: #ffffff;
  border-color: var(--gold, #b45309);
  transform: translateY(-1px);
}

.matrix-cell.is-host {
  border: 2px solid var(--vermilion, #8b2615);
  background: #fff8f7;
}

.matrix-cell.is-guest {
  border: 2px solid #1e3a8a;
  background: #f4f7fd;
}

.matrix-cell.is-aux {
  border: 1.5px dashed #047857;
}

.cell-badges {
  position: absolute;
  top: 2px;
  left: 2px;
  display: flex;
  gap: 2px;
  z-index: 2;
}

.role-badge {
  font-size: 0.65rem;
  padding: 0.05rem 0.2rem;
  color: #fff;
  border-radius: 2px;
  font-weight: bold;
}
.role-badge.host { background: var(--vermilion, #8b2615); }
.role-badge.guest { background: #1e3a8a; }
.role-badge.aux { background: #047857; }

.warn-badge {
  font-size: 0.62rem;
  padding: 0.05rem 0.2rem;
  color: #fff;
  border-radius: 2px;
}
.warn-badge.po { background: #b91c1c; }
.warn-badge.xing { background: #c2410c; }
.warn-badge.kong { background: #475569; }
.warn-badge.mu { background: #78350f; }

.mc-head {
  display: flex;
  justify-content: flex-end;
  gap: 0.3rem;
  font-size: 0.72rem;
  color: var(--sub, #6b6356);
}

.mc-shen.zf {
  color: var(--vermilion, #8b2615);
  font-weight: bold;
}

.mc-core {
  display: flex;
  align-items: center;
  justify-content: space-around;
  margin: 2px 0;
}

.mc-tgan {
  font-size: 0.85rem;
  font-weight: bold;
  color: var(--gold, #92400e);
}

.mc-men {
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text, #1c1c1c);
}
.mc-men.men-ji {
  color: #047857;
}

.mc-dgan {
  font-size: 0.8rem;
  color: #64748b;
}

.mc-foot {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.7rem;
  color: var(--sub, #786f62);
  border-top: 1px dotted var(--line, #e2d9c8);
  padding-top: 2px;
}

.mc-ele {
  font-size: 0.65rem;
  padding: 0 0.2rem;
  border-radius: 2px;
  background: var(--panel-2, #eee7da);
}

.sandbox-hint {
  margin: 0;
  font-size: 0.75rem;
  color: var(--sub, #786f62);
  line-height: 1.4;
}

/* 右侧军机决断 */
.verdict-col {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.verdict-box {
  border: 1px solid var(--line, #e2d9c8);
  background: var(--panel, #ffffff);
  padding: 1rem;
  border-radius: 3px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.verdict-box.host-win {
  border-left: 4px solid var(--gold, #b45309);
  background: #fffdf9;
}
.verdict-box.guest-win {
  border-left: 4px solid var(--vermilion, #b91c1c);
  background: #fdf8f8;
}
.verdict-box.guest-boost {
  border-left: 4px solid var(--jade, #047857);
  background: #f7faf8;
}
.verdict-box.host-drain {
  border-left: 4px solid var(--indigo, #4338ca);
  background: #f8f9fd;
}
.verdict-box.draw {
  border-left: 4px solid var(--sub, #6b7280);
}

.vb-head {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.6rem;
}

.vb-seal {
  font-size: 0.75rem;
  padding: 0.15rem 0.45rem;
  background: var(--panel-2, #f5efe4);
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  font-weight: bold;
  color: var(--text, #1c1c1c);
}

.vb-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
}

.vb-relation-bar {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  font-size: 0.9rem;
  padding: 0.4rem 0.6rem;
  background: var(--panel-2, #f8f4ec);
  border-radius: 2px;
  margin-bottom: 0.6rem;
}

.vrb-side {
  font-weight: 600;
}
.vrb-arrow {
  font-weight: bold;
  font-size: 1.1rem;
}

.vb-summary {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--text, #2c2825);
}

/* 主客态势卡片 */
.side-detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.8rem;
}

@media (max-width: 600px) {
  .side-detail-grid {
    grid-template-columns: 1fr;
  }
}

.side-detail-card {
  border: 1px solid var(--line, #e2d9c8);
  background: var(--panel, #ffffff);
  padding: 0.8rem;
  border-radius: 2px;
}

.side-detail-card.host {
  border-top: 3px solid var(--vermilion, #8b2615);
}
.side-detail-card.guest {
  border-top: 3px solid #1e3a8a;
}

.sd-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.sd-flag {
  font-size: 0.72rem;
  padding: 0.1rem 0.35rem;
  border-radius: 2px;
  color: #fff;
}
.sd-flag.host { background: var(--vermilion, #8b2615); }
.sd-flag.guest { background: #1e3a8a; }

.sd-pal-name {
  font-size: 0.85rem;
  font-weight: bold;
}

.sd-list {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.78rem;
  line-height: 1.6;
  color: var(--text, #3a342e);
}

.sd-warn {
  color: #b91c1c;
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-top: 0.3rem;
}

.warn-pill {
  font-size: 0.7rem;
  padding: 0.05rem 0.3rem;
  background: #fee2e2;
  border: 1px solid #fca5a5;
  border-radius: 2px;
}

.sd-safe {
  color: #047857;
  font-size: 0.75rem;
  margin-top: 0.3rem;
}

/* 兵策锦囊 */
.stratagem-quote-box {
  border: 1px dashed var(--line, #d4c5b3);
  background: var(--panel-2, #fbf7ee);
  padding: 0.9rem;
  border-radius: 2px;
}

.sqb-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--gold, #92400e);
  margin-bottom: 0.4rem;
}

.sqb-content {
  margin: 0 0 0.5rem 0;
  font-size: 0.82rem;
  color: var(--sub, #5c5549);
  font-style: italic;
  line-height: 1.5;
}

.sqb-tactics {
  margin: 0;
  font-size: 0.82rem;
  color: var(--text, #2c2825);
  line-height: 1.55;
}
</style>
