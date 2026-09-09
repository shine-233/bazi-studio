<template>
  <div class="bazi-shishen-network" aria-label="子平八字十神格局生克全息网络仪">
    <!-- 顶栏标题与《子平真诠》经义 -->
    <div class="bsn-header">
      <div class="bh-title-group">
        <span class="bh-badge">子平真诠 · 命局枢要</span>
        <h3 class="bh-title">八字十神格局生克网络仪</h3>
      </div>
      <p class="bh-sub">
        《子平真诠》云：「八字之用，专求月令。以日干配月令地支，而生克定矣。正偏官、正偏财、正偏印、食伤比劫，各司其权。」
        轻触任意十神节点，全盘立现生入、生出、克入、克出引力光轨与子平大空格局成败。
      </p>
    </div>

    <!-- 主工作区：左侧十神生克环形沙盘 + 右侧大格局智能裁断与岁运干涉 -->
    <div class="bsn-main-layout">
      <!-- 左侧：十神全息生克罗盘 -->
      <div class="compass-col">
        <!-- 十神五大族系阵列 -->
        <div class="gods-grid">
          <!-- 1. 印枭（生我者 · 庇护文书） -->
          <div
            class="god-family-card"
            :class="{ active: selectedFamily === 'yin', 'has-stars': familyStats.yin.total > 0 }"
            @click="selectFamily('yin')"
          >
            <div class="gfc-head">
              <span class="gfc-role">【生我者 · 印绶】</span>
              <span class="gfc-count">{{ familyStats.yin.total }}重</span>
            </div>
            <div class="gfc-subgods">
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '正印', 'has-loc': godLocations['正印']?.length }"
                @click.stop="selectGod('正印', 'yin')"
              >
                正印 ({{ godLocations['正印']?.length || 0 }})
              </span>
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '偏印', 'has-loc': godLocations['偏印']?.length }"
                @click.stop="selectGod('偏印', 'yin')"
              >
                偏印/枭 ({{ godLocations['偏印']?.length || 0 }})
              </span>
            </div>
            <p class="gfc-desc">慈荫庇佑、文书名望、学术修持</p>
          </div>

          <!-- 2. 同我者（比劫 · 手足朋侪） -->
          <div
            class="god-family-card daymaster-card"
            :class="{ active: selectedFamily === 'bi', 'has-stars': familyStats.bi.total > 0 }"
            @click="selectFamily('bi')"
          >
            <div class="gfc-head">
              <span class="gfc-role">【同我者 · 比劫元神】</span>
              <span class="gfc-count">{{ familyStats.bi.total }}重</span>
            </div>
            <div class="gfc-subgods">
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '比肩', 'has-loc': godLocations['比肩']?.length }"
                @click.stop="selectGod('比肩', 'bi')"
              >
                比肩 ({{ godLocations['比肩']?.length || 0 }})
              </span>
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '劫财', 'has-loc': godLocations['劫财']?.length }"
                @click.stop="selectGod('劫财', 'bi')"
              >
                劫财/刃 ({{ godLocations['劫财']?.length || 0 }})
              </span>
            </div>
            <p class="gfc-desc">日元根本、朋侪相扶、争锋分夺</p>
          </div>

          <!-- 3. 我生者（食伤 · 才智泄秀） -->
          <div
            class="god-family-card"
            :class="{ active: selectedFamily === 'shi', 'has-stars': familyStats.shi.total > 0 }"
            @click="selectFamily('shi')"
          >
            <div class="gfc-head">
              <span class="gfc-role">【我生者 · 食伤】</span>
              <span class="gfc-count">{{ familyStats.shi.total }}重</span>
            </div>
            <div class="gfc-subgods">
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '食神', 'has-loc': godLocations['食神']?.length }"
                @click.stop="selectGod('食神', 'shi')"
              >
                食神 ({{ godLocations['食神']?.length || 0 }})
              </span>
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '伤官', 'has-loc': godLocations['伤官']?.length }"
                @click.stop="selectGod('伤官', 'shi')"
              >
                伤官 ({{ godLocations['伤官']?.length || 0 }})
              </span>
            </div>
            <p class="gfc-desc">才华横溢、开创灵性、生发财源</p>
          </div>

          <!-- 4. 我克者（财星 · 资财货殖） -->
          <div
            class="god-family-card"
            :class="{ active: selectedFamily === 'cai', 'has-stars': familyStats.cai.total > 0 }"
            @click="selectFamily('cai')"
          >
            <div class="gfc-head">
              <span class="gfc-role">【我克者 · 妻财】</span>
              <span class="gfc-count">{{ familyStats.cai.total }}重</span>
            </div>
            <div class="gfc-subgods">
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '正财', 'has-loc': godLocations['正财']?.length }"
                @click.stop="selectGod('正财', 'cai')"
              >
                正财 ({{ godLocations['正财']?.length || 0 }})
              </span>
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '偏财', 'has-loc': godLocations['偏财']?.length }"
                @click.stop="selectGod('偏财', 'cai')"
              >
                偏财 ({{ godLocations['偏财']?.length || 0 }})
              </span>
            </div>
            <p class="gfc-desc">实业资粮、经世济民、妻缘物业</p>
          </div>

          <!-- 5. 克我者（官杀 · 威权重柄） -->
          <div
            class="god-family-card"
            :class="{ active: selectedFamily === 'guan', 'has-stars': familyStats.guan.total > 0 }"
            @click="selectFamily('guan')"
          >
            <div class="gfc-head">
              <span class="gfc-role">【克我者 · 官杀】</span>
              <span class="gfc-count">{{ familyStats.guan.total }}重</span>
            </div>
            <div class="gfc-subgods">
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '正官', 'has-loc': godLocations['正官']?.length }"
                @click.stop="selectGod('正官', 'guan')"
              >
                正官 ({{ godLocations['正官']?.length || 0 }})
              </span>
              <span
                class="subgod-chip"
                :class="{ on: selectedGod === '七杀', 'has-loc': godLocations['七杀']?.length }"
                @click.stop="selectGod('七杀', 'guan')"
              >
                七杀/偏官 ({{ godLocations['七杀']?.length || 0 }})
              </span>
            </div>
            <p class="gfc-desc">威权名爵、律法约束、外压风霜</p>
          </div>
        </div>

        <!-- 选中十神落位透视条 -->
        <div class="god-locate-box">
          <div class="glb-head">
            <span class="glb-tag">【{{ activeGodName }}】原局四柱落位分布</span>
            <span class="glb-roots">{{ activeGodLocs.length ? `${activeGodLocs.length} 处见根/透干` : '原局不显（待岁运引拔）' }}</span>
          </div>
          <div v-if="activeGodLocs.length" class="glb-pills">
            <span v-for="(loc, idx) in activeGodLocs" :key="idx" class="loc-pill" :class="loc.type">
              {{ loc.pillar }} · <b>{{ loc.stem }}</b>（{{ loc.typeLabel }}）
            </span>
          </div>
          <p v-else class="glb-empty">
            此十神在命盘四柱中深藏不露，全赖岁运流年天干地支引化显现。
          </p>
        </div>

        <!-- 十神生克环流透视 -->
        <div class="circulation-box">
          <h5 class="cb-title">⚡ 【{{ activeGodName }}】引力生克化合四向流向：</h5>
          <div class="cb-grid">
            <div class="cb-item sheng-in">
              <span class="cbi-flag">生我者：</span>
              <b>{{ godCirculation.shengIn }}</b> ➜ 资生生旺
            </div>
            <div class="cb-item sheng-out">
              <span class="cbi-flag">我生者：</span>
              <b>{{ activeGodName }}</b> ➜ {{ godCirculation.shengOut }}（泄秀生化）
            </div>
            <div class="cb-item ke-in">
              <span class="cbi-flag">克我者：</span>
              <b>{{ godCirculation.keIn }}</b> ⚔️ 受制外压
            </div>
            <div class="cb-item ke-out">
              <span class="cbi-flag">我克者：</span>
              <b>{{ activeGodName }}</b> ⚔️ {{ godCirculation.keOut }}（克制掌握）
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：子平大格局检定仪与岁运干涉模拟 -->
      <div class="verdict-col">
        <!-- 格局检定卡 -->
        <div class="pattern-inspect-card" :class="dominantPattern.level">
          <div class="pic-head">
            <span class="pic-badge">{{ dominantPattern.badge }}</span>
            <h4 class="pic-title">{{ dominantPattern.name }}</h4>
          </div>

          <div class="pic-purity-row">
            <span class="pp-item">
              提纲月令：<b>{{ monthZhi }}月令（{{ monthBenStem }}气）</b>
            </span>
            <span class="pp-divider">✦</span>
            <span class="pp-item">
              透干用神：<b>{{ dominantPattern.leadingGod }}</b>
            </span>
            <span class="pp-divider">✦</span>
            <span class="pp-item">
              成色：<b>{{ dominantPattern.purity }}</b>
            </span>
          </div>

          <p class="pic-summary">
            {{ dominantPattern.summary }}
          </p>

          <div class="pic-classic-quote">
            <strong class="pcq-title">《子平真诠》原训：</strong>
            <p class="pcq-body">「{{ dominantPattern.classicQuote }}」</p>
          </div>
        </div>

        <!-- 岁运能量干涉推演沙盘 -->
        <div class="fortune-modulator-card">
          <div class="fmc-head">
            <span class="fmc-seal">推演</span>
            <h5 class="fmc-title">岁运十神气机干涉模拟沙盘</h5>
          </div>
          <p class="fmc-sub">
            拨动下方筹码，模拟当大运/流年涌入某类十神能量时，原局格局平衡与吉凶感应之流变：
          </p>

          <div class="modulator-buttons">
            <button
              v-for="mod in MOD_OPTIONS"
              :key="mod.key"
              class="mod-btn"
              :class="{ active: currentMod === mod.key }"
              @click="applyMod(mod.key)"
            >
              {{ mod.name }}
            </button>
          </div>

          <div class="mod-verdict-box">
            <div class="mvb-head">
              <span class="mvb-tag">岁运断语</span>
              <strong class="mvb-theme">{{ currentModVerdict.title }}</strong>
            </div>
            <p class="mvb-text">{{ currentModVerdict.text }}</p>
          </div>
        </div>

        <!-- 命理经义考据 -->
        <div class="lineage-note-box">
          <strong class="lnb-title">《滴天髓·何知章》秘旨：</strong>
          <p class="lnb-text">
            「何知其人富？财气通门户。何知其人贵？官星有理会。何知其人寿？性定元神厚。何知其人夭？气浊神枯了。」
            十神无常吉，亦无常凶；贵在印杀相生、官清身旺、财得食护，配合中和无偏枯者，百事皆臻上乘。
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import { shiShen } from '../lib/engine'

const props = defineProps<{
  pillars: [string, string, string, string] // 年、月、日、时
  dayMaster: string // 日干
  fav?: string[]
}>()

// 十神五大族系映射
const GOD_FAMILY_MAP: Record<string, string> = {
  正印: 'yin', 偏印: 'yin',
  比肩: 'bi', 劫财: 'bi',
  食神: 'shi', 伤官: 'shi',
  正财: 'cai', 偏财: 'cai',
  正官: 'guan', 七杀: 'guan',
}

const selectedFamily = ref<string>('bi')
const selectedGod = ref<string>('比肩')

function selectFamily(fam: string): void {
  selectedFamily.value = fam
  if (fam === 'yin') selectedGod.value = '正印'
  else if (fam === 'bi') selectedGod.value = '比肩'
  else if (fam === 'shi') selectedGod.value = '食神'
  else if (fam === 'cai') selectedGod.value = '正财'
  else if (fam === 'guan') selectedGod.value = '正官'
  sfx.stoneClack(0.06)
}

function selectGod(god: string, fam?: string): void {
  selectedFamily.value = fam || GOD_FAMILY_MAP[god] || 'bi'
  selectedGod.value = god
  sfx.chime(440, 0.2)
}

const activeGodName = computed(() => selectedGod.value)

// 地支藏干字典
interface HiddenStem {
  gan: string
  type: 'ben' | 'zhong' | 'yu'
  typeLabel: string
}

const BRANCH_HIDDEN: Record<string, HiddenStem[]> = {
  子: [{ gan: '癸', type: 'ben', typeLabel: '本气' }],
  丑: [{ gan: '己', type: 'ben', typeLabel: '本气' }, { gan: '辛', type: 'zhong', typeLabel: '中气' }, { gan: '癸', type: 'yu', typeLabel: '余气' }],
  寅: [{ gan: '甲', type: 'ben', typeLabel: '本气' }, { gan: '丙', type: 'zhong', typeLabel: '中气' }, { gan: '戊', type: 'yu', typeLabel: '余气' }],
  卯: [{ gan: '乙', type: 'ben', typeLabel: '本气' }],
  辰: [{ gan: '戊', type: 'ben', typeLabel: '本气' }, { gan: '乙', type: 'zhong', typeLabel: '中气' }, { gan: '癸', type: 'yu', typeLabel: '余气' }],
  巳: [{ gan: '丙', type: 'ben', typeLabel: '本气' }, { gan: '庚', type: 'zhong', typeLabel: '中气' }, { gan: '戊', type: 'yu', typeLabel: '余气' }],
  午: [{ gan: '丁', type: 'ben', typeLabel: '本气' }, { gan: '己', type: 'zhong', typeLabel: '中气' }],
  未: [{ gan: '己', type: 'ben', typeLabel: '本气' }, { gan: '丁', type: 'zhong', typeLabel: '中气' }, { gan: '乙', type: 'yu', typeLabel: '余气' }],
  申: [{ gan: '庚', type: 'ben', typeLabel: '本气' }, { gan: '壬', type: 'zhong', typeLabel: '中气' }, { gan: '戊', type: 'yu', typeLabel: '余气' }],
  酉: [{ gan: '辛', type: 'ben', typeLabel: '本气' }],
  戌: [{ gan: '戊', type: 'ben', typeLabel: '本气' }, { gan: '辛', type: 'zhong', typeLabel: '中气' }, { gan: '丁', type: 'yu', typeLabel: '余气' }],
  亥: [{ gan: '壬', type: 'ben', typeLabel: '本气' }, { gan: '甲', type: 'zhong', typeLabel: '中气' }],
}

interface GodLocationItem {
  pillar: string
  stem: string
  type: 'tou' | 'ben' | 'zhong' | 'yu'
  typeLabel: string
}

// 统计十神落位
const godLocations = computed<Record<string, GodLocationItem[]>>(() => {
  const map: Record<string, GodLocationItem[]> = {
    正印: [], 偏印: [], 比肩: [], 劫财: [], 食神: [], 伤官: [], 正财: [], 偏财: [], 正官: [], 七杀: [],
  }
  const dm = props.dayMaster || props.pillars[2]?.[0] || '甲'
  const pNames = ['年柱', '月柱', '日主', '时柱']

  props.pillars.forEach((p, pIdx) => {
    const pName = pNames[pIdx]!
    const stem = p[0]!
    const branch = p[1]!

    // 天干（除日干自身外算透出十神）
    if (pIdx !== 2) {
      const g = shiShen(dm, stem)
      if (map[g]) {
        map[g]!.push({ pillar: `${pName}天干`, stem, type: 'tou', typeLabel: '天干显露透出' })
      }
    }

    // 地支藏干
    const hiddens = BRANCH_HIDDEN[branch] || []
    hiddens.forEach((h) => {
      const g = shiShen(dm, h.gan)
      if (map[g]) {
        map[g]!.push({
          pillar: `${pName}地支(${branch})`,
          stem: h.gan,
          type: h.type,
          typeLabel: `地支藏干${h.typeLabel}`,
        })
      }
    })
  })

  return map
})

const activeGodLocs = computed(() => godLocations.value[activeGodName.value] || [])

// 统计五大家族重数
const familyStats = computed(() => {
  const locs = godLocations.value
  return {
    yin: { total: (locs['正印']?.length || 0) + (locs['偏印']?.length || 0) },
    bi: { total: (locs['比肩']?.length || 0) + (locs['劫财']?.length || 0) },
    shi: { total: (locs['食神']?.length || 0) + (locs['伤官']?.length || 0) },
    cai: { total: (locs['正财']?.length || 0) + (locs['偏财']?.length || 0) },
    guan: { total: (locs['正官']?.length || 0) + (locs['七杀']?.length || 0) },
  }
})

// 生克环流对应
const CIRCULATION_MAP: Record<string, { shengIn: string; shengOut: string; keIn: string; keOut: string }> = {
  正印: { shengIn: '正官/七杀', shengOut: '日主/比肩', keIn: '正财/偏财', keOut: '伤官/食神' },
  偏印: { shengIn: '七杀/正官', shengOut: '比肩/劫财', keIn: '偏财/正财', keOut: '食神/伤官' },
  比肩: { shengIn: '正印/偏印', shengOut: '食神/伤官', keIn: '七杀/正官', keOut: '偏财/正财' },
  劫财: { shengIn: '偏印/正印', shengOut: '伤官/食神', keIn: '正官/七杀', keOut: '正财/偏财' },
  食神: { shengIn: '比肩/劫财', shengOut: '偏财/正财', keIn: '偏印/正印', keOut: '七杀/正官' },
  伤官: { shengIn: '劫财/比肩', shengOut: '正财/偏财', keIn: '正印/偏印', keOut: '正官/七杀' },
  正财: { shengIn: '伤官/食神', shengOut: '正官/七杀', keIn: '劫财/比肩', keOut: '正印/偏印' },
  偏财: { shengIn: '食神/伤官', shengOut: '七杀/正官', keIn: '比肩/劫财', keOut: '偏印/正印' },
  正官: { shengIn: '正财/偏财', shengOut: '正印/偏印', keIn: '伤官/食神', keOut: '劫财/比肩' },
  七杀: { shengIn: '偏财/正财', shengOut: '偏印/正印', keIn: '食神/伤官', keOut: '比肩/劫财' },
}

const godCirculation = computed(() => CIRCULATION_MAP[activeGodName.value] || {
  shengIn: '生源', shengOut: '化曜', keIn: '制曜', keOut: '所制',
})

// 月令与大格局判别
const monthZhi = computed(() => props.pillars[1]?.[1] || '子')
const monthBenStem = computed(() => BRANCH_HIDDEN[monthZhi.value]?.[0]?.gan || '癸')
const monthMainGod = computed(() => {
  const dm = props.dayMaster || props.pillars[2]?.[0] || '甲'
  return shiShen(dm, monthBenStem.value)
})

interface DominantPattern {
  name: string
  badge: string
  leadingGod: string
  purity: string
  level: 'pure' | 'good' | 'complex'
  summary: string
  classicQuote: string
}

const dominantPattern = computed<DominantPattern>(() => {
  const mg = monthMainGod.value
  const locs = godLocations.value
  const hasZhengGuan = Boolean(locs['正官']?.length)
  const hasQiSha = Boolean(locs['七杀']?.length)
  const hasYin = Boolean((locs['正印']?.length || 0) + (locs['偏印']?.length || 0))
  const hasShang = Boolean(locs['伤官']?.length)
  const hasShi = Boolean(locs['食神']?.length)
  const hasCai = Boolean((locs['正财']?.length || 0) + (locs['偏财']?.length || 0))

  // 1. 杀印相生格 / 官印双清格
  if (hasQiSha && hasYin) {
    return {
      name: '杀印相生格',
      badge: '大贵之造 · 化煞为权',
      leadingGod: '七杀透印',
      purity: '清纯上乘',
      level: 'pure',
      summary: '七杀威烈如虎，得印星慈和之气化解为权柄，杀不攻身反为我用，主器宇轩昂、出将入相、声震遐迩。',
      classicQuote: '杀无刃不显，逢印看清高。化杀为权，文章冠世，贵登卿相。',
    }
  }
  if (hasZhengGuan && hasYin) {
    return {
      name: '官印双清格',
      badge: '清正名流 · 德高望重',
      leadingGod: '正官正印',
      purity: '醇和中正',
      level: 'pure',
      summary: '正官得正印庇护，官星不伤，印绶有情，主品德高尚，仕途稳健，宜公职、文苑、政务中枢。',
      classicQuote: '官印双清，荣登高第。中正纯和，平生少见倾危之虞。',
    }
  }

  // 2. 食神制杀格
  if (hasQiSha && hasShi) {
    return {
      name: '食神制杀格',
      badge: '威武独步 · 英雄气概',
      leadingGod: '食神制偏官',
      purity: '威猛有威',
      level: 'pure',
      summary: '食神聪慧有度，专制七杀强梁之气，一物降一物，英雄独步天下，长于决断抗争与开疆拓土。',
      classicQuote: '一见制伏，反为大贵。食神制杀，英雄独步，名播四方。',
    }
  }

  // 3. 伤官配印格
  if (hasShang && hasYin) {
    return {
      name: '伤官配印格',
      badge: '才华绝伦 · 文秀名扬',
      leadingGod: '伤官用印',
      purity: '贵秀之格',
      level: 'pure',
      summary: '伤官虽傲岸桀骜，得印星慈祥约束，去其浮华存其精髓，主文笔绝世，才思机变无双，少年腾达。',
      classicQuote: '伤官配印，贵不可言。文思泉涌，得长者恩顾提携，必成大器。',
    }
  }

  // 4. 食伤生财格
  if ((hasShi || hasShang) && hasCai) {
    return {
      name: '食伤生财格',
      badge: '富商大贾 · 财源不竭',
      leadingGod: '财源流注',
      purity: '生生不息',
      level: 'good',
      summary: '才智为源，化育货殖。心思巧捷，善于察觉天下商机，财自天来，福禄悠长。',
      classicQuote: '食神生财，富贵自天排。金水流通，富甲一方。',
    }
  }

  // 5. 财旺生官格
  if (hasCai && hasZhengGuan) {
    return {
      name: '财旺生官格',
      badge: '富贵两全 · 门阀显荣',
      leadingGod: '财官相生',
      purity: '端庄稳健',
      level: 'good',
      summary: '资财雄厚化为社会声名威权，内外相成，家业隆昌。',
      classicQuote: '财旺自生官，门庭光显扬。公卿卿辅位，世泽永流长。',
    }
  }

  // 默认月令本局
  return {
    name: `${mg}本气格`,
    badge: '月令当值 · 气象自守',
    leadingGod: mg,
    purity: '得气适度',
    level: 'complex',
    summary: `以月令提纲【${monthZhi}】所藏【${monthBenStem}】（${mg}）立格，局气清平自守，宜详参日主身强身弱与喜用取舍。`,
    classicQuote: '月令提纲，诸神受制。审其克制生扶，方定一生吉凶休咎。',
  }
})

// 岁运干涉模拟
const MOD_OPTIONS = [
  { key: 'guan', name: '逢 官杀运' },
  { key: 'cai', name: '逢 财星运' },
  { key: 'yin', name: '逢 印绶运' },
  { key: 'shi', name: '逢 食伤运' },
  { key: 'bi', name: '逢 比劫运' },
]

const currentMod = ref<string>('cai')

function applyMod(key: string): void {
  currentMod.value = key
  sfx.stoneClack(0.08)
}

const currentModVerdict = computed(() => {
  switch (currentMod.value) {
    case 'guan':
      return {
        title: '官杀临运 · 功名受勘',
        text: '岁运引动克我威仪。有印化杀者加官进爵、名声煊赫；身弱无印者慎防是非官非、工作外压沉重，宜守道慎独。',
      }
    case 'cai':
      return {
        title: '财星临运 · 货殖盈虚',
        text: '岁运引动我克之物。身旺逢财发大财、广置田宅；身弱财重者防因贪致失、劳心伤神，当重义轻财以保和气。',
      }
    case 'yin':
      return {
        title: '印绶临运 · 庇荫得所',
        text: '岁运引动生我慈德。利见长官、考功夺魁、立卷著述；身弱逢印如沐甘霖，精神清爽，凡事逢凶化吉。',
      }
    case 'shi':
      return {
        title: '食伤临运 · 秀气发越',
        text: '岁运引动才思泄秀。开创求新、远行开拓大吉；见官星者需防口舌争胜，行事宜留余地，莫使才情过亢。',
      }
    case 'bi':
      return {
        title: '比劫临运 · 同道提携',
        text: '岁运引动同体气象。合伙开业、朋辈相得益彰；见财星者慎防财物拆分与争执，宜聚力开疆，勿图私隙。',
      }
    default:
      return { title: '平顺', text: '气运平和，循道自安。' }
  }
})
</script>

<style scoped>
.bazi-shishen-network {
  margin: 1.6rem 0;
  padding: 1.4rem;
  background: var(--panel, #faf7ee);
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 3px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  font-family: var(--font-serif, "Songti SC", "Noto Serif SC", serif);
  color: var(--text, #1c1c1c);
}

.bsn-header {
  border-bottom: 1px solid var(--line, #e2d9c8);
  padding-bottom: 0.8rem;
  margin-bottom: 1.2rem;
}

.bh-title-group {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.4rem;
}

.bh-badge {
  font-size: 0.72rem;
  padding: 0.15rem 0.5rem;
  background: var(--vermilion, #8b2615);
  color: #fff;
  border-radius: 2px;
  letter-spacing: 0.05em;
}

.bh-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--text, #1c1c1c);
}

.bh-sub {
  margin: 0;
  font-size: 0.85rem;
  color: var(--sub, #5c5549);
  line-height: 1.5;
}

/* 左右主布局 */
.bsn-main-layout {
  display: grid;
  grid-template-columns: 1.18fr 1fr;
  gap: 1.2rem;
}

@media (max-width: 900px) {
  .bsn-main-layout {
    grid-template-columns: 1fr;
  }
}

/* 左侧：十神族系卡与落位透视 */
.compass-col {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.gods-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 0.5rem;
}

.god-family-card {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 0.6rem;
  cursor: pointer;
  transition: all 0.18s ease;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.god-family-card:hover {
  border-color: var(--gold, #b45309);
  transform: translateY(-1px);
}

.god-family-card.active {
  border-color: var(--vermilion, #8b2615);
  background: #fffdfb;
  box-shadow: 0 1px 4px rgba(139, 38, 21, 0.12);
}

.god-family-card.daymaster-card {
  border-top: 3px solid var(--gold, #b45309);
}

.gfc-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.75rem;
  margin-bottom: 0.4rem;
}

.gfc-role {
  font-weight: 600;
  color: var(--text, #1c1c1c);
}

.gfc-count {
  font-size: 0.7rem;
  padding: 0.05rem 0.25rem;
  background: var(--panel-2, #f5efe3);
  border-radius: 2px;
  color: var(--sub, #6b6356);
}

.gfc-subgods {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 0.4rem;
}

.subgod-chip {
  font-size: 0.72rem;
  padding: 0.15rem 0.35rem;
  background: var(--panel-2, #fbf7ee);
  border: 1px solid var(--line, #e5dccf);
  border-radius: 2px;
  text-align: center;
  transition: all 0.15s ease;
}

.subgod-chip.has-loc {
  border-color: var(--gold, #b45309);
  color: var(--gold, #92400e);
  font-weight: bold;
}

.subgod-chip.on {
  background: var(--vermilion, #8b2615);
  color: #fff;
  border-color: var(--vermilion, #8b2615);
}

.gfc-desc {
  margin: 0;
  font-size: 0.68rem;
  color: var(--sub, #786f62);
  line-height: 1.35;
}

/* 落位透视条 */
.god-locate-box {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 0.7rem 0.9rem;
}

.glb-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.4rem;
}

.glb-tag {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--vermilion, #8b2615);
}

.glb-roots {
  font-size: 0.72rem;
  color: var(--sub, #6b6356);
}

.glb-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.loc-pill {
  font-size: 0.75rem;
  padding: 0.15rem 0.45rem;
  border-radius: 2px;
  background: #fdfbf7;
  border: 1px solid var(--line, #e2d9c8);
}
.loc-pill.tou { background: #fef3c7; border-color: #fde68a; color: #92400e; }
.loc-pill.ben { background: #d1fae5; border-color: #a7f3d0; color: #065f46; }
.loc-pill.zhong { background: #e0e7ff; border-color: #c7d2fe; color: #3730a3; }
.loc-pill.yu { background: #f3f4f6; border-color: #e5e7eb; color: #4b5563; }

.glb-empty {
  margin: 0;
  font-size: 0.75rem;
  color: var(--sub, #786f62);
  font-style: italic;
}

/* 生克环流 */
.circulation-box {
  background: var(--panel-2, #faf6ee);
  border: 1px dashed var(--line, #d4c5b3);
  padding: 0.7rem 0.9rem;
  border-radius: 2px;
}

.cb-title {
  margin: 0 0 0.5rem 0;
  font-size: 0.82rem;
  color: var(--gold, #92400e);
}

.cb-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.45rem;
  font-size: 0.75rem;
}

.cb-item {
  background: #ffffff;
  border: 1px solid var(--line, #e5dccf);
  padding: 0.35rem 0.5rem;
  border-radius: 2px;
}

.cbi-flag {
  color: var(--sub, #6b6356);
}

/* 右侧大格局检定卡 */
.verdict-col {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.pattern-inspect-card {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 1rem;
}

.pattern-inspect-card.pure {
  border-left: 4px solid var(--gold, #b45309);
  background: #fffdf9;
}
.pattern-inspect-card.good {
  border-left: 4px solid #047857;
  background: #f7faf8;
}
.pattern-inspect-card.complex {
  border-left: 4px solid var(--sub, #6b7280);
}

.pic-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.pic-badge {
  font-size: 0.72rem;
  padding: 0.1rem 0.4rem;
  border-radius: 2px;
  background: var(--panel-2, #f5efe4);
  border: 1px solid var(--line, #e2d9c8);
  color: var(--gold, #92400e);
  font-weight: bold;
}

.pic-title {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
}

.pic-purity-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.78rem;
  color: var(--sub, #6b6356);
  margin-bottom: 0.6rem;
  padding-bottom: 0.4rem;
  border-bottom: 1px dotted var(--line, #e2d9c8);
}

.pp-divider {
  font-size: 0.65rem;
  color: var(--line, #e2d9c8);
}

.pic-summary {
  margin: 0 0 0.6rem 0;
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--text, #2c2825);
}

.pic-classic-quote {
  font-size: 0.78rem;
  background: var(--panel-2, #faf6ee);
  padding: 0.5rem 0.7rem;
  border-radius: 2px;
}

.pcq-title {
  color: var(--gold, #92400e);
}

.pcq-body {
  margin: 0.2rem 0 0 0;
  font-style: italic;
  color: var(--sub, #5c5549);
}

/* 岁运干涉沙盘 */
.fortune-modulator-card {
  background: #ffffff;
  border: 1px solid var(--line, #e2d9c8);
  border-radius: 2px;
  padding: 0.9rem;
}

.fmc-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.3rem;
}

.fmc-seal {
  font-size: 0.72rem;
  padding: 0.05rem 0.35rem;
  background: var(--vermilion, #8b2615);
  color: #fff;
  border-radius: 2px;
}

.fmc-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
}

.fmc-sub {
  margin: 0 0 0.6rem 0;
  font-size: 0.75rem;
  color: var(--sub, #6b6356);
}

.modulator-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.6rem;
}

.mod-btn {
  padding: 0.25rem 0.55rem;
  font-size: 0.78rem;
  background: var(--panel-2, #f5efe3);
  border: 1px solid var(--line, #e5dccf);
  border-radius: 2px;
  cursor: pointer;
  color: var(--text, #2c2825);
  transition: all 0.15s ease;
}

.mod-btn:hover {
  border-color: var(--gold, #b45309);
  background: #ffffff;
}

.mod-btn.active {
  border-color: var(--vermilion, #8b2615);
  background: var(--vermilion, #8b2615);
  color: #ffffff;
  font-weight: bold;
}

.mod-verdict-box {
  background: var(--panel-2, #fbf7ee);
  border: 1px dashed var(--line, #e2d9c8);
  padding: 0.6rem 0.8rem;
  border-radius: 2px;
}

.mvb-head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.25rem;
}

.mvb-tag {
  font-size: 0.68rem;
  padding: 0.05rem 0.25rem;
  background: #fee2e2;
  color: #991b1b;
  border-radius: 2px;
}

.mvb-theme {
  font-size: 0.82rem;
  color: var(--text, #1c1c1c);
}

.mvb-text {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.55;
  color: var(--text, #3a342e);
}

/* 滴天髓训诫 */
.lineage-note-box {
  background: var(--panel-2, #faf6ee);
  border: 1px dashed var(--line, #d4c5b3);
  padding: 0.8rem;
  border-radius: 2px;
}

.lnb-title {
  font-size: 0.8rem;
  color: var(--gold, #92400e);
}

.lnb-text {
  margin: 0.3rem 0 0 0;
  font-size: 0.78rem;
  line-height: 1.55;
  color: var(--text, #3a342e);
}
</style>
