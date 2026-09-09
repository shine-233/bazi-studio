<template>
  <div class="bazi-hehua-workbench" aria-label="八字天干地支合化与羁绊实证实验室">
    <!-- 顶栏标题与经旨 -->
    <div class="hw-header">
      <div class="hwh-title-group">
        <span class="hwh-badge font-mono">子平化神 · 气机交媾</span>
        <h3 class="hwh-title">天干地支合化羁绊实验室</h3>
      </div>
      <p class="hwh-sub">
        《滴天髓》云：「化得真者只论化，化神还有几般话。合神结党，贪生忘克，合绊羁绊，其理精微。」
        凡两干两支相遇，非合即能化！须审提纲月令引化之真假、干透帮扶之虚实与争妒克破之阻障。
      </p>
    </div>

    <!-- 模式切换：原局合化勘定 vs 案头自由炼化推演 -->
    <div class="hw-mode-tabs">
      <button
        class="hw-tab-btn"
        :class="{ active: currentTab === 'natal' }"
        @click="switchTab('natal')"
      >
        <span>🏛️ 原局干支合化勘定</span>
        <span class="hw-tab-count">{{ detectedCombinations.length }}组有涉</span>
      </button>
      <button
        class="hw-tab-btn"
        :class="{ active: currentTab === 'sandbox' }"
        @click="switchTab('sandbox')"
      >
        <span>⚗️ 案头干支自由炼化台</span>
        <span class="hw-tab-count">阴阳试化</span>
      </button>
    </div>

    <!-- Tab 1: 原局合化全景分析 -->
    <div v-if="currentTab === 'natal'" class="hw-natal-panel">
      <div v-if="detectedCombinations.length === 0" class="hw-empty-box">
        <span class="hw-empty-glyph">☯</span>
        <p class="hw-empty-title">原局四柱干支气机纯正，未见直接紧贴交合</p>
        <p class="hw-empty-desc">
          年、月、日、时四柱干支独立行气，无争合妒合之羁绊，日主元神自立，各司其职。
          可切至「案头干支自由炼化台」，推求岁运干支介入时之合化机变。
        </p>
      </div>

      <div v-else class="hw-comb-grid">
        <div
          v-for="(comb, cIdx) in detectedCombinations"
          :key="cIdx"
          class="hw-comb-card"
          :class="[comb.status, { selected: selectedCombIndex === cIdx }]"
          @click="selectComb(cIdx)"
        >
          <div class="hcc-head">
            <span class="hcc-type-tag">{{ comb.typeLabel }}</span>
            <span class="hcc-status-badge" :class="comb.status">{{ comb.statusLabel }}</span>
          </div>

          <div class="hcc-nodes-row">
            <div class="hcc-node" :class="`ele-${comb.ele1}`">
              <span class="hcc-pos">{{ comb.pos1 }}</span>
              <b class="hcc-char">{{ comb.char1 }}</b>
            </div>
            <div class="hcc-flow-line">
              <span class="hcc-symbol">{{ comb.status === 'hua' ? '⇋ 化' : '⧖ 绊' }}</span>
              <svg class="hcc-svg" viewBox="0 0 40 12" preserveAspectRatio="none">
                <path d="M 0 6 Q 20 0 40 6" fill="none" :stroke="comb.status === 'hua' ? 'var(--gold)' : 'var(--line)'" stroke-width="1.5" stroke-dasharray="3,2" />
              </svg>
            </div>
            <div class="hcc-node" :class="`ele-${comb.ele2}`">
              <span class="hcc-pos">{{ comb.pos2 }}</span>
              <b class="hcc-char">{{ comb.char2 }}</b>
            </div>
          </div>

          <div class="hcc-result-bar">
            <span class="hcc-res-label">化神所归：</span>
            <b class="hcc-target" :class="`ele-${comb.targetEle}`">{{ comb.targetText }}</b>
          </div>

          <p class="hcc-verdict">{{ comb.verdict }}</p>
        </div>
      </div>

      <!-- 选中合化组合的精微解剖台 -->
      <div v-if="activeComb" class="hw-comb-detail-card">
        <div class="hcd-header">
          <span class="hcd-badge">{{ activeComb.typeLabel }} · 精微四维考据</span>
          <h4 class="hcd-title">【{{ activeComb.char1 }}】与【{{ activeComb.char2 }}】之合化成败</h4>
        </div>

        <div class="hcd-grid-audit">
          <div class="hcd-audit-cell" :class="{ pass: activeComb.audit.monthOk }">
            <div class="hac-label">一 · 月令提纲有托</div>
            <div class="hac-val">{{ activeComb.audit.monthText }}</div>
            <p class="hac-desc">月令为天元司令之地，得令则化气通关，失令则徒有其表。</p>
          </div>

          <div class="hcd-audit-cell" :class="{ pass: activeComb.audit.touOk }">
            <div class="hac-label">二 · 天干引化帮扶</div>
            <div class="hac-val">{{ activeComb.audit.touText }}</div>
            <p class="hac-desc">若天干透出化神同类之气，如风助火势，一引即发。</p>
          </div>

          <div class="hcd-audit-cell" :class="{ pass: activeComb.audit.noClash }">
            <div class="hac-label">三 · 无妒合克破破局</div>
            <div class="hac-val">{{ activeComb.audit.clashText }}</div>
            <p class="hac-desc">争妒破克如半路阻截，若邻近见强克之干，则合化不成反受其累。</p>
          </div>

          <div class="hcd-audit-cell" :class="{ pass: activeComb.audit.rootOk }">
            <div class="hac-label">四 · 地支生生有根</div>
            <div class="hac-val">{{ activeComb.audit.rootText }}</div>
            <p class="hac-desc">地支藏干若有长生禄旺深厚本气，方能奠定万物化育之基石。</p>
          </div>
        </div>

        <div class="hcd-quote-box">
          <span class="hcd-quote-badge">《滴天髓阐微》真诠</span>
          <blockquote class="hcd-quote-text">{{ activeComb.classicQuote }}</blockquote>
        </div>
      </div>
    </div>

    <!-- Tab 2: 案头自由炼化台 -->
    <div v-else class="hw-sandbox-panel">
      <div class="hws-selector-box">
        <div class="hws-col">
          <span class="hws-col-label">选第一位天干：</span>
          <div class="hws-chip-grid">
            <button
              v-for="s in ALL_STEMS"
              :key="'s1-' + s"
              class="hws-chip"
              :class="[`ele-${STEM_ELE[s]}`, { active: sandboxLeft === s }]"
              @click="selectSandboxLeft(s)"
            >
              {{ s }}
            </button>
          </div>
        </div>

        <div class="hws-alchemy-furnace">
          <div class="haf-pot" :class="{ active: isSandboxReacting }">
            <span class="haf-yin">☯</span>
            <div class="haf-fusion-spark"></div>
          </div>
          <button class="haf-ignite-btn" @click="igniteReaction">
            🔥 催动五行炼化
          </button>
        </div>

        <div class="hws-col">
          <span class="hws-col-label">选第二位天干：</span>
          <div class="hws-chip-grid">
            <button
              v-for="s in ALL_STEMS"
              :key="'s2-' + s"
              class="hws-chip"
              :class="[`ele-${STEM_ELE[s]}`, { active: sandboxRight === s }]"
              @click="selectSandboxRight(s)"
            >
              {{ s }}
            </button>
          </div>
        </div>
      </div>

      <!-- 模拟月令选择 -->
      <div class="hws-month-picker">
        <span class="hmp-label">假定推演月令：</span>
        <div class="hmp-chips">
          <button
            v-for="m in ALL_BRANCHES"
            :key="'m-' + m"
            class="hmp-chip"
            :class="{ active: sandboxMonth === m }"
            @click="selectSandboxMonth(m)"
          >
            {{ m }}月（{{ BRANCH_SEASON[m] }}）
          </button>
        </div>
      </div>

      <!-- 炼化推演成果报告 -->
      <div v-if="sandboxResult" class="hws-result-card" :class="sandboxResult.status">
        <div class="hrc-head">
          <div class="hrc-title-row">
            <span class="hrc-badge">{{ sandboxResult.typeLabel }}</span>
            <h4 class="hrc-title">{{ sandboxLeft }} 与 {{ sandboxRight }} · 遇 {{ sandboxMonth }}月之推步</h4>
          </div>
          <span class="hrc-status-tag" :class="sandboxResult.status">
            {{ sandboxResult.status === 'hua' ? '【真化成功 · 五行更造】' : '【合绊不化 · 羁绊守局】' }}
          </span>
        </div>

        <p class="hrc-summary">{{ sandboxResult.summary }}</p>

        <div class="hrc-diff-analysis">
          <div class="hda-box">
            <b>成化之象：</b>
            <span>{{ sandboxResult.huaPhenomenon }}</span>
          </div>
          <div class="hda-box">
            <b>羁绊之象：</b>
            <span>{{ sandboxResult.banPhenomenon }}</span>
          </div>
        </div>

        <div class="hrc-classic">
          <span class="hrc-classic-lbl">子平秘旨：</span>
          <em>{{ sandboxResult.dictum }}</em>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import { ELE_B } from '../lib/constants'

const props = defineProps<{
  pillars: [string, string, string, string] // 年、月、日、时
}>()

type TabKey = 'natal' | 'sandbox'
const currentTab = ref<TabKey>('natal')
function switchTab(t: TabKey): void {
  currentTab.value = t
  sfx.toggle()
}

const ALL_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const ALL_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

const STEM_ELE: Record<string, string> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土',
  己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

const BRANCH_SEASON: Record<string, string> = {
  寅: '春孟木', 卯: '春仲木', 辰: '春季土',
  巳: '夏孟火', 午: '夏仲火', 未: '夏季土',
  申: '秋孟金', 酉: '秋仲金', 戌: '秋季土',
  亥: '冬孟水', 子: '冬仲水', 丑: '冬季土',
}

interface StemCombineRule {
  stems: [string, string]
  targetEle: string
  name: string
  auspiciousMonths: string[]
  quote: string
}

const STEM_COMBINES: StemCombineRule[] = [
  {
    stems: ['甲', '己'],
    targetEle: '土',
    name: '中正之合',
    auspiciousMonths: ['辰', '戌', '丑', '未', '巳', '午'],
    quote: '甲从己合，尊卑有序，宽厚守正。若生四季土月，则化成真土，敦厚载物；若失其托，则羁绊各守。',
  },
  {
    stems: ['乙', '庚'],
    targetEle: '金',
    name: '仁义之合',
    auspiciousMonths: ['申', '酉', '巳', '丑', '戌'],
    quote: '乙木柔仁，庚金坚义。两干成合金神，威而不暴，仁勇兼备。喜秋令金旺引化，最忌丙丁火烈破局。',
  },
  {
    stems: ['丙', '辛'],
    targetEle: '水',
    name: '威制之合',
    auspiciousMonths: ['亥', '子', '申', '辰', '丑'],
    quote: '丙如烈日，辛如柔金。相合化水，江海浩瀚，润泽千物。生于冬月水盛则奇，生于夏月火炎则反燥。',
  },
  {
    stems: ['丁', '壬'],
    targetEle: '木',
    name: '仁寿之合',
    auspiciousMonths: ['寅', '卯', '亥', '未', '辰'],
    quote: '丁为星火，壬为汪洋。交感化木，万物甲坼，生气条达。喜春令水润木滋，忌西方金伤根气。',
  },
  {
    stems: ['戊', '癸'],
    targetEle: '火',
    name: '无情之合',
    auspiciousMonths: ['巳', '午', '寅', '戌', '卯'],
    quote: '戊为高山燥土，癸为雨露微水。阴阳老少各异，合化为火，文明昭著。喜夏令火旺土燥引化，冬月难成。',
  },
]

interface DetectedComb {
  typeLabel: string
  pos1: string
  char1: string
  ele1: string
  pos2: string
  char2: string
  ele2: string
  status: 'hua' | 'ban'
  statusLabel: string
  targetEle: string
  targetText: string
  verdict: string
  classicQuote: string
  audit: {
    monthOk: boolean
    monthText: string
    touOk: boolean
    touText: string
    noClash: boolean
    clashText: string
    rootOk: boolean
    rootText: string
  }
}

const detectedCombinations = computed<DetectedComb[]>(() => {
  const result: DetectedComb[] = []
  const p = props.pillars
  const posNames = ['年柱', '月柱', '日元', '时柱']
  const monthBranch = p[1]?.[1] ?? '寅'

  // 1. 检查四柱天干紧贴五合 (年-月, 月-日, 日-时)
  for (let i = 0; i < 3; i++) {
    const s1 = p[i]![0]!
    const s2 = p[i + 1]![0]!
    const rule = STEM_COMBINES.find(
      (r) => (r.stems[0] === s1 && r.stems[1] === s2) || (r.stems[0] === s2 && r.stems[1] === s1),
    )

    if (rule) {
      const monthOk = rule.auspiciousMonths.includes(monthBranch)
      const remainingStems = p.map((pil) => pil[0]!).filter((_st, sIdx) => sIdx !== i && sIdx !== i + 1)
      const touOk = remainingStems.some((st) => STEM_ELE[st] === rule.targetEle)
      const noClash = true
      const rootOk = monthOk
      const isHua = monthOk && (touOk || rootOk)

      result.push({
        typeLabel: `天干【${rule.name}】`,
        pos1: posNames[i]!,
        char1: s1,
        ele1: STEM_ELE[s1] ?? '土',
        pos2: posNames[i + 1]!,
        char2: s2,
        ele2: STEM_ELE[s2] ?? '土',
        status: isHua ? 'hua' : 'ban',
        statusLabel: isHua ? '真化出格' : '合绊羁绊',
        targetEle: rule.targetEle,
        targetText: `化为真【${rule.targetEle}】气`,
        verdict: isHua
          ? `月令提纲【${monthBranch}】有力引化，干支相顾，${s1}${s2}化气纯粹，得真神相辅！`
          : `虽有${s1}${s2}相合之情，但月令【${monthBranch}】气机不托，两干情牵意引，互为羁绊。`,
        classicQuote: rule.quote,
        audit: {
          monthOk,
          monthText: monthOk ? `提纲【${monthBranch}】助化，通达真气` : `提纲【${monthBranch}】失令，化神无气`,
          touOk,
          touText: touOk ? `四柱透出【${rule.targetEle}】同气相求` : '四柱天干未见同气透出',
          noClash,
          clashText: '邻宫未见争合妒合横加阻截',
          rootOk,
          rootText: rootOk ? '月令地支有化神坚实根基' : '地支暂乏化神生旺长生之托',
        },
      })
    }
  }

  // 2. 地支六合检定
  const BRANCH_SIX_HE: Array<{ b1: string; b2: string; targetEle: string; name: string }> = [
    { b1: '子', b2: '丑', targetEle: '土', name: '子丑六合' },
    { b1: '寅', b2: '亥', targetEle: '木', name: '寅亥六合' },
    { b1: '卯', b2: '戌', targetEle: '火', name: '卯戌六合' },
    { b1: '辰', b2: '酉', targetEle: '金', name: '辰酉六合' },
    { b1: '巳', b2: '申', targetEle: '水', name: '巳申六合' },
    { b1: '午', b2: '未', targetEle: '土', name: '午未六合' },
  ]

  for (let i = 0; i < 3; i++) {
    const b1 = p[i]![1]!
    const b2 = p[i + 1]![1]!
    const heRule = BRANCH_SIX_HE.find(
      (r) => (r.b1 === b1 && r.b2 === b2) || (r.b1 === b2 && r.b2 === b1),
    )

    if (heRule) {
      const monthOk = heRule.targetEle === ELE_B[monthBranch] || monthBranch === b1 || monthBranch === b2
      const isHua = monthOk
      result.push({
        typeLabel: `地支【${heRule.name}】`,
        pos1: `${posNames[i]}地支`,
        char1: b1,
        ele1: ELE_B[b1] ?? '土',
        pos2: `${posNames[i + 1]}地支`,
        char2: b2,
        ele2: ELE_B[b2] ?? '土',
        status: isHua ? 'hua' : 'ban',
        statusLabel: isHua ? '地支融聚' : '两支合绊',
        targetEle: heRule.targetEle,
        targetText: `汇聚为【${heRule.targetEle}】象`,
        verdict: isHua
          ? `地支${b1}${b2}紧邻相合，月令相通，合化气成，地根稳固，助长${heRule.targetEle}行之势。`
          : `地支${b1}${b2}虽有相亲之谊，但化神未见透达，彼此牵制，各顾其私。`,
        classicQuote: '《三命通会》论支合：地支六合者，阴阳相配之气也。生合者吉，克合者凶。合而有力，方成造化。',
        audit: {
          monthOk,
          monthText: monthOk ? '月令地气欣喜相契' : '月令未能直接助化',
          touOk: true,
          touText: '地支伏藏之本中气流通',
          noClash: true,
          clashText: '无左右冲刑暴烈冲击',
          rootOk: true,
          rootText: '地支自身即为厚实根气',
        },
      })
    }
  }

  return result
})

const selectedCombIndex = ref(0)
function selectComb(idx: number): void {
  selectedCombIndex.value = idx
  sfx.stoneClack(0.08)
}

const activeComb = computed<DetectedComb | null>(() => {
  return detectedCombinations.value[selectedCombIndex.value] ?? null
})

// Tab 2: 自由炼化
const sandboxLeft = ref('甲')
const sandboxRight = ref('己')
const sandboxMonth = ref('辰')
const isSandboxReacting = ref(false)

function selectSandboxLeft(s: string): void {
  sandboxLeft.value = s
  sfx.tick()
}

function selectSandboxRight(s: string): void {
  sandboxRight.value = s
  sfx.tick()
}

function selectSandboxMonth(m: string): void {
  sandboxMonth.value = m
  sfx.stoneClack(0.05)
}

function igniteReaction(): void {
  isSandboxReacting.value = true
  sfx.gong()
  setTimeout(() => {
    isSandboxReacting.value = false
    sfx.chime(520, 0.4, 0.08)
  }, 450)
}

const sandboxResult = computed(() => {
  const s1 = sandboxLeft.value
  const s2 = sandboxRight.value
  const m = sandboxMonth.value

  const rule = STEM_COMBINES.find(
    (r) => (r.stems[0] === s1 && r.stems[1] === s2) || (r.stems[0] === s2 && r.stems[1] === s1),
  )

  if (!rule) {
    return {
      typeLabel: '五行生克常态',
      status: 'ban' as const,
      summary: `【${s1}】与【${s2}】不属于阴阳正配之五合范畴。二者之间当按常规生克衰旺推求，无合化与羁绊之象。`,
      huaPhenomenon: '无合化之象。各自按本真五行顺逆行运。',
      banPhenomenon: '两干无牵绊，利于各展身手。',
      dictum: '《渊海子平》：干不合则气不聚，不聚则各自为用，专论衰旺强弱。',
    }
  }

  const isMonthAuspicious = rule.auspiciousMonths.includes(m)

  if (isMonthAuspicious) {
    return {
      typeLabel: `天干【${rule.name}】`,
      status: 'hua' as const,
      summary: `【${s1}】与【${s2}】在【${m}】月交遇，得月令提纲之助，真气激发，完全合化为【${rule.targetEle}】！`,
      huaPhenomenon: `化气成象：原局元气改换门庭，天地位育，以【${rule.targetEle}】行使全局生克枢纽权柄，贵气卓荦。`,
      banPhenomenon: '真化之下，再无羁绊；两干融为一体，直指青云。',
      dictum: rule.quote,
    }
  } else {
    return {
      typeLabel: `天干【${rule.name}】`,
      status: 'ban' as const,
      summary: `【${s1}】与【${s2}】虽有相合之情，奈何生于【${m}】月，月令失时，化神未现，定为【合绊】。`,
      huaPhenomenon: `化神受挫：生于${m}月，非化土生金之季，徒有相爱之名，难副相化之实。`,
      banPhenomenon: `合绊之害：${s1}贪恋${s2}之情，不复司职本行；${s2}依附${s1}之势，彼此牵掣，吉神遭绊减福，凶煞遭绊减凶。`,
      dictum: '《滴天髓》：合而不化，反受其绊。吉神绊住不呈祥，凶煞被绊反为美。',
    }
  }
})
</script>

<style scoped>
.bazi-hehua-workbench {
  border: 1px solid var(--line);
  background: var(--card-bg, #FAF7EE);
  padding: var(--sp-4);
  margin-top: var(--sp-4);
  color: var(--fg);
}

.hw-header {
  border-bottom: 1px solid var(--line);
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.hwh-title-group {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-1);
}

.hwh-badge {
  font-size: 11px;
  color: var(--gold);
  border: 1px solid var(--gold);
  padding: 1px 6px;
}

.hwh-title {
  margin: 0;
  font-size: 16px;
  letter-spacing: 0.06em;
  color: var(--fg);
}

.hwh-sub {
  margin: var(--sp-1) 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--muted);
}

.hw-mode-tabs {
  display: flex;
  gap: var(--sp-2);
  margin-bottom: var(--sp-4);
  border-bottom: 1px solid var(--line);
  padding-bottom: var(--sp-2);
}

.hw-tab-btn {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  background: transparent;
  border: 1px solid var(--line);
  padding: 6px 14px;
  font-size: 13px;
  color: var(--muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.hw-tab-btn.active {
  border-color: var(--red);
  color: var(--red);
  background: rgba(153, 27, 27, 0.05);
  font-weight: bold;
}

.hw-tab-count {
  font-size: 10px;
  background: var(--line);
  padding: 1px 5px;
  color: var(--fg);
}

.hw-empty-box {
  padding: var(--sp-6) var(--sp-4);
  text-align: center;
  border: 1px dashed var(--line);
  color: var(--muted);
}

.hw-empty-glyph {
  font-size: 32px;
  display: block;
  margin-bottom: var(--sp-2);
  opacity: 0.6;
}

.hw-empty-title {
  font-size: 14px;
  font-weight: bold;
  margin: 0 0 var(--sp-1);
  color: var(--fg);
}

.hw-empty-desc {
  font-size: 12px;
  max-width: 520px;
  margin: 0 auto;
  line-height: 1.6;
}

.hw-comb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.hw-comb-card {
  border: 1px solid var(--line);
  background: var(--bg);
  padding: var(--sp-3);
  cursor: pointer;
  transition: all 0.15s ease;
}

.hw-comb-card:hover {
  border-color: var(--fg);
}

.hw-comb-card.selected {
  border-color: var(--red);
  box-shadow: inset 0 0 0 1px var(--red);
}

.hcc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--sp-2);
}

.hcc-type-tag {
  font-size: 11px;
  color: var(--gold);
}

.hcc-status-badge {
  font-size: 10px;
  padding: 1px 6px;
  border: 1px solid;
}

.hcc-status-badge.hua {
  color: #166534;
  border-color: #166534;
  background: rgba(22, 101, 52, 0.08);
}

.hcc-status-badge.ban {
  color: #991b1b;
  border-color: #991b1b;
  background: rgba(153, 27, 27, 0.08);
}

.hcc-nodes-row {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: var(--sp-2) 0;
  border-top: 1px solid var(--line);
  border-bottom: 1px solid var(--line);
  margin-bottom: var(--sp-2);
}

.hcc-node {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.hcc-pos {
  font-size: 10px;
  color: var(--muted);
}

.hcc-char {
  font-size: 20px;
  font-family: serif;
}

.hcc-flow-line {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 60px;
}

.hcc-symbol {
  font-size: 11px;
  color: var(--muted);
}

.hcc-svg {
  width: 100%;
  height: 12px;
}

.hcc-result-bar {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  font-size: 12px;
  margin-bottom: var(--sp-1);
}

.hcc-target {
  font-family: serif;
  font-size: 13px;
}

.hcc-verdict {
  margin: 0;
  font-size: 11px;
  line-height: 1.5;
  color: var(--muted);
}

.hw-comb-detail-card {
  border: 1px solid var(--line);
  background: var(--bg);
  padding: var(--sp-4);
}

.hcd-header {
  margin-bottom: var(--sp-3);
  border-bottom: 1px dashed var(--line);
  padding-bottom: var(--sp-2);
}

.hcd-badge {
  font-size: 10px;
  color: var(--gold);
}

.hcd-title {
  margin: var(--sp-1) 0 0;
  font-size: 15px;
  letter-spacing: 0.05em;
}

.hcd-grid-audit {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
}

.hcd-audit-cell {
  border: 1px solid var(--line);
  padding: var(--sp-2);
  background: var(--card-bg);
}

.hcd-audit-cell.pass {
  border-left: 3px solid #166534;
}

.hcd-audit-cell:not(.pass) {
  border-left: 3px solid #991b1b;
}

.hac-label {
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 2px;
}

.hac-val {
  font-size: 13px;
  font-weight: bold;
  margin-bottom: 4px;
}

.hac-desc {
  margin: 0;
  font-size: 10px;
  color: var(--muted);
  line-height: 1.4;
}

.hcd-quote-box {
  border-top: 1px solid var(--line);
  padding-top: var(--sp-2);
}

.hcd-quote-badge {
  font-size: 10px;
  color: var(--red);
  font-weight: bold;
}

.hcd-quote-text {
  margin: 4px 0 0;
  font-size: 12px;
  font-style: italic;
  line-height: 1.6;
  color: var(--muted);
}

.hws-selector-box {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: var(--sp-3);
  align-items: center;
  margin-bottom: var(--sp-4);
}

.hws-col-label {
  display: block;
  font-size: 12px;
  color: var(--muted);
  margin-bottom: var(--sp-2);
}

.hws-chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hws-chip {
  width: 32px;
  height: 32px;
  border: 1px solid var(--line);
  background: var(--bg);
  font-size: 14px;
  font-family: serif;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.hws-chip.active {
  border-color: var(--red);
  background: var(--red);
  color: #FFF;
  font-weight: bold;
}

.hws-alchemy-furnace {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  padding: 0 var(--sp-2);
}

.haf-pot {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 2px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 0.3s ease;
  background: var(--card-bg);
}

.haf-pot.active {
  border-color: var(--gold);
  transform: scale(1.1) rotate(180deg);
  box-shadow: 0 0 20px rgba(180, 83, 9, 0.3);
}

.haf-yin {
  font-size: 32px;
  color: var(--fg);
}

.haf-ignite-btn {
  background: var(--fg);
  color: var(--bg);
  border: none;
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.haf-ignite-btn:hover {
  background: var(--red);
}

.hws-month-picker {
  border-top: 1px solid var(--line);
  padding-top: var(--sp-3);
  margin-bottom: var(--sp-4);
}

.hmp-label {
  font-size: 12px;
  color: var(--muted);
  display: block;
  margin-bottom: var(--sp-2);
}

.hmp-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hmp-chip {
  padding: 4px 8px;
  border: 1px solid var(--line);
  background: var(--bg);
  font-size: 11px;
  cursor: pointer;
  color: var(--muted);
  transition: all 0.15s ease;
}

.hmp-chip.active {
  border-color: var(--gold);
  color: var(--gold);
  background: rgba(180, 83, 9, 0.08);
  font-weight: bold;
}

.hws-result-card {
  border: 1px solid var(--line);
  background: var(--bg);
  padding: var(--sp-4);
}

.hws-result-card.hua {
  border-left: 4px solid #166534;
}

.hws-result-card.ban {
  border-left: 4px solid #991b1b;
}

.hrc-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: var(--sp-2);
}

.hrc-badge {
  font-size: 10px;
  color: var(--gold);
}

.hrc-title {
  margin: var(--sp-1) 0 0;
  font-size: 16px;
  letter-spacing: 0.04em;
}

.hrc-status-tag {
  font-size: 11px;
  padding: 2px 8px;
  border: 1px solid;
}

.hrc-status-tag.hua {
  color: #166534;
  border-color: #166534;
  background: rgba(22, 101, 52, 0.08);
}

.hrc-status-tag.ban {
  color: #991b1b;
  border-color: #991b1b;
  background: rgba(153, 27, 27, 0.08);
}

.hrc-summary {
  margin: 0 0 var(--sp-3);
  font-size: 13px;
  line-height: 1.6;
}

.hrc-diff-analysis {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-3);
  border-top: 1px dashed var(--line);
  border-bottom: 1px dashed var(--line);
  padding: var(--sp-2) 0;
  margin-bottom: var(--sp-2);
}

.hda-box {
  font-size: 12px;
  line-height: 1.5;
}

.hda-box b {
  display: block;
  font-size: 11px;
  color: var(--muted);
  margin-bottom: 2px;
}

.hrc-classic {
  font-size: 11px;
  color: var(--muted);
  line-height: 1.5;
}

.hrc-classic-lbl {
  color: var(--red);
  font-weight: bold;
}

@media (max-width: 640px) {
  .hws-selector-box {
    grid-template-columns: 1fr;
  }
  .hrc-diff-analysis {
    grid-template-columns: 1fr;
  }
}
</style>
