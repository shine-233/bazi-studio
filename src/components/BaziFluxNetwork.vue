<template>
  <div class="bazi-flux-network" aria-label="八字干支通根透干与五行气机环流沙盘">
    <!-- 顶栏介绍与模式切换 -->
    <div class="flux-header">
      <div class="fh-title-group">
        <span class="fh-badge">正统命理 · 根气与气象</span>
        <h3 class="fh-title">原局通根透干与五行气机环流沙盘</h3>
      </div>
      <p class="fh-intro">
        《滴天髓》云：「干多不如根重，得一比肩不如得一支中墓库，得二比肩不如得一余气，得三比肩不如得一长生禄旺。」
        天干为苗、地支为根；气机贵在周流不滞，病在偏枯交战。
      </p>

      <div class="view-switch-row">
        <button
          type="button"
          class="vs-tab"
          :class="{ active: viewMode === 'root' }"
          @click="viewMode = 'root'; sfx.blip()"
        >
          🌿 地支通根透干弦线仪
        </button>
        <button
          type="button"
          class="vs-tab"
          :class="{ active: viewMode === 'cycle' }"
          @click="viewMode = 'cycle'; sfx.blip()"
        >
          ☯ 五行生生不息环流与病药
        </button>
      </div>
    </div>

    <!-- 视图 1：地支通根透干弦线仪 -->
    <div v-show="viewMode === 'root'" class="root-inspect-view">
      <!-- 提示导语 -->
      <div class="root-hint-bar">
        <span class="rh-tip">💡 点击天干或藏干，检定根气深浅与《滴天髓》透藏定性：</span>
        <div class="root-legend">
          <span class="leg-item"><i class="leg-dot ben"></i>禄旺本气根（极强）</span>
          <span class="leg-item"><i class="leg-dot zhong"></i>长生中气根（深固）</span>
          <span class="leg-item"><i class="leg-dot yu"></i>墓库余气根（微有托）</span>
        </div>
      </div>

      <!-- 四柱天干与地支藏干天地双排对位沙盘 -->
      <div class="pillars-canvas-wrap">
        <!-- 上排：四柱天干 -->
        <div class="stem-row">
          <div
            v-for="(pName, pIdx) in ['年柱天干', '月令透干', '日主身元', '时柱天干']"
            :key="pIdx"
            class="stem-card"
            :class="{
              selected: selectedStemIdx === pIdx,
              daymaster: pIdx === 2,
              floating: stemRoots[pIdx] && stemRoots[pIdx]!.strength === '虚浮无根',
              highlighted: isStemHighlighted(pIdx)
            }"
            @click="selectStem(pIdx)"
          >
            <div class="sc-pillar">{{ pName }}</div>
            <div class="sc-char" :class="`ele-${stemRoots[pIdx]?.element}`">
              {{ pillars[pIdx]?.[0] || '—' }}
            </div>
            <div class="sc-shishen">{{ pIdx === 2 ? '日元' : getTenGod(pillars[pIdx]?.[0] || '') }}</div>
            <div class="sc-root-badge" :class="stemRoots[pIdx]?.strengthLevel">
              {{ stemRoots[pIdx]?.strength || '计算中' }}
            </div>
          </div>
        </div>

        <!-- 中间：SVG 动态通根弦线层 -->
        <div class="ribbon-svg-layer">
          <svg class="chord-svg" viewBox="0 0 800 120" preserveAspectRatio="none">
            <defs>
              <linearGradient id="benGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#8b2615" stop-opacity="0.9" />
                <stop offset="100%" stop-color="#c62828" stop-opacity="0.7" />
              </linearGradient>
              <linearGradient id="zhongGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#2e7d32" stop-opacity="0.8" />
                <stop offset="100%" stop-color="#4caf50" stop-opacity="0.6" />
              </linearGradient>
              <linearGradient id="yuGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#b78103" stop-opacity="0.7" />
                <stop offset="100%" stop-color="#f57f17" stop-opacity="0.5" />
              </linearGradient>
            </defs>

            <!-- 绘制所有活跃通根连接贝塞尔曲线 -->
            <path
              v-for="chord in visibleChords"
              :key="chord.id"
              :d="chord.path"
              class="root-chord-line"
              :class="[chord.type, { active: chord.stemIdx === selectedStemIdx }]"
              :stroke="chord.color"
              :stroke-width="chord.width"
            />
          </svg>
        </div>

        <!-- 下排：四柱地支及藏干展开 -->
        <div class="branch-row">
          <div
            v-for="(pName, pIdx) in ['年支', '提纲月令', '日支配偶宫', '时支归宿']"
            :key="pIdx"
            class="branch-col"
            :class="{ tigan: pIdx === 1 }"
          >
            <div class="bc-header">
              <span class="bc-name">{{ pName }}</span>
              <strong class="bc-char" :class="`ele-${getBranchEle(pIdx)}`">
                {{ pillars[pIdx]?.[1] || '—' }}
              </strong>
            </div>

            <!-- 地支藏干清单 -->
            <div class="hidden-stems-tray">
              <div
                v-for="(hs, hsIdx) in getHiddenStems(pIdx)"
                :key="hsIdx"
                class="hidden-stem-item"
                :class="[
                  hs.type,
                  {
                    linked: isHiddenStemLinked(pIdx, hs.gan),
                    active: selectedStemIdx !== null && isStemLinkedTo(selectedStemIdx, pIdx, hs.gan)
                  }
                ]"
                @click="onHiddenStemClicked(pIdx, hs)"
              >
                <span class="hs-type">{{ hs.label }}</span>
                <b class="hs-gan" :class="`ele-${hs.element}`">{{ hs.gan }}</b>
                <span class="hs-god">{{ hs.gan === dayMasterGan ? '同元' : getTenGod(hs.gan) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 选中天干的深沉根气解析与典籍考据卡 -->
      <div v-if="selectedStemInfo" class="root-verdict-card">
        <div class="rv-header">
          <div class="rv-title-box">
            <span class="rv-badge">根气考据</span>
            <h4 class="rv-stem-title">
              {{ selectedStemInfo.positionName }}「{{ selectedStemInfo.stem }}」
              <small>（五行属{{ selectedStemInfo.element }} · 十神为{{ selectedStemInfo.god }}）</small>
            </h4>
          </div>
          <div class="rv-score-box">
            <span class="rv-score-label">通根综合得分：</span>
            <strong class="rv-score-num">{{ selectedStemInfo.score }}</strong>
            <span class="rv-eval-tag" :class="selectedStemInfo.strengthLevel">{{ selectedStemInfo.strength }}</span>
          </div>
        </div>

        <p class="rv-comment">{{ selectedStemInfo.comment }}</p>

        <div class="rv-roots-detail">
          <strong>通根脉络：</strong>
          <span v-if="selectedStemInfo.rootsFound.length === 0" class="no-roots-text">
            ⚠️ 四柱地支四位均无该行藏干依托，属于典型「虚浮无根」之造。经云：「天全一气，不可使地德莫之载」，虚浮之字容易雷声大雨点小，遇冲易拔，需岁运通根方显其力。
          </span>
          <div v-else class="roots-tags">
            <span
              v-for="(r, ri) in selectedStemInfo.rootsFound"
              :key="ri"
              class="root-tag-item"
              :class="r.type"
            >
              通于 {{ r.pillarName }}（{{ r.branch }}中{{ r.label }}「{{ r.gan }}」）· 权重 {{ r.weight }}分
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 视图 2：五行生生不息环流与病药沙盘 -->
    <div v-show="viewMode === 'cycle'" class="cycle-sandbox-view">
      <div class="cycle-sandbox-grid">
        <!-- 左侧：五行宫商角徵羽互动星环 -->
        <div class="pentagram-orbit-card">
          <div class="poc-header">
            <span class="poc-title">五声音阶 · 五行相生星环</span>
            <span class="poc-hint">点击五行节点奏古琴雅音</span>
          </div>

          <div class="orbit-visual-wrap">
            <svg class="orbit-svg" viewBox="0 0 300 300">
              <!-- 外圈顺生流光圆环 -->
              <circle cx="150" cy="150" r="110" fill="none" stroke="rgba(139,38,21,0.18)" stroke-width="1.5" stroke-dasharray="4,4" />

              <!-- 五角星相克线条 -->
              <polygon
                points="150,40 248,111 210,227 90,227 52,111"
                fill="rgba(139,38,21,0.02)"
                stroke="rgba(139,38,21,0.12)"
                stroke-width="1"
              />

              <!-- 五行节点连线 (木->火->土->金->水->木) -->
              <g
                v-for="node in pentagramNodes"
                :key="node.element"
                class="node-interactive-group"
                @click="onElementNodeClicked(node.element)"
              >
                <!-- 节点底晕 -->
                <circle
                  :cx="node.cx"
                  :cy="node.cy"
                  r="26"
                  :fill="selectedElement === node.element ? '#8b2615' : '#fcfbf9'"
                  :stroke="selectedElement === node.element ? '#8b2615' : 'rgba(139,38,21,0.3)'"
                  stroke-width="1.5"
                  class="node-circle"
                />

                <!-- 汉字与音阶 -->
                <text
                  :x="node.cx"
                  :y="node.cy - 3"
                  text-anchor="middle"
                  :fill="selectedElement === node.element ? '#ffffff' : '#2c2825'"
                  font-family="serif"
                  font-size="16"
                  font-weight="bold"
                >
                  {{ node.element }}
                </text>
                <text
                  :x="node.cx"
                  :y="node.cy + 13"
                  text-anchor="middle"
                  :fill="selectedElement === node.element ? 'rgba(255,255,255,0.8)' : '#6e6557'"
                  font-size="10"
                >
                  {{ node.tone }}音
                </text>
              </g>
            </svg>
          </div>

          <!-- 原局五行占比量化柱 -->
          <div class="element-bars-tray">
            <div
              v-for="item in elementStats"
              :key="item.element"
              class="eb-item"
              :class="{ active: selectedElement === item.element }"
              @click="onElementNodeClicked(item.element)"
            >
              <div class="eb-label">
                <span class="eb-ele" :class="`ele-${item.element}`">{{ item.element }}</span>
                <span class="eb-pct">{{ item.percentage }}%</span>
              </div>
              <div class="eb-track">
                <div
                  class="eb-fill"
                  :class="`fill-${item.element}`"
                  :style="{ width: item.percentage + '%' }"
                ></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：五行流通链与病药通关诊断 -->
        <div class="flux-diagnosis-card">
          <div class="fd-card-header">
            <span class="fd-badge">气机流通与病药说</span>
            <strong class="fd-title">原局生克顺逆推勘</strong>
          </div>

          <!-- 顺生流通评级 -->
          <div class="flow-verdict-box">
            <div class="fvb-headline">
              <span class="fvb-status">{{ flowAnalysis.status }}</span>
              <span class="fvb-sub">{{ flowAnalysis.sub }}</span>
            </div>
            <p class="fvb-desc">{{ flowAnalysis.desc }}</p>
          </div>

          <!-- 阻隔交战与通关解神推荐 -->
          <div class="blockage-box" :class="{ conflict: flowAnalysis.hasConflict }">
            <div class="bb-title">
              <strong>{{ flowAnalysis.hasConflict ? '⚠️ 原局交战阻隔检定' : '🕊️ 气象平和无烈克' }}</strong>
            </div>
            <p class="bb-desc">{{ flowAnalysis.conflictText }}</p>

            <div v-if="flowAnalysis.tongguan" class="tongguan-pill">
              <span class="tg-badge">通关用药：</span>
              <strong class="tg-medicine">{{ flowAnalysis.tongguan }}</strong>
              <span class="tg-principle">{{ flowAnalysis.tongguanPrinciple }}</span>
            </div>
          </div>

          <!-- 典籍断语引征 -->
          <div class="classic-citation">
            <strong>《滴天髓·通关章》原训：</strong>
            <p>「关内有织女，关外有牛郎。此关若通也，相邀入洞房。气机阻滞如金木战、水火射，得一通关之神，则克化为生，化刚为柔，此命理之大关钥也。」</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import {
  ELE_S,
  type Element,
} from '../lib/constants'
import { shiShen } from '../lib/engine'

const props = defineProps<{
  pillars: [string, string, string, string] // ['年柱', '月柱', '日柱', '时柱']
}>()

const viewMode = ref<'root' | 'cycle'>('root')
const selectedStemIdx = ref<number>(2) // 默认选定日主（索引2）
const selectedElement = ref<Element>('木')

// 基础常量与天干地支五行映射
const dayMasterGan = computed(() => props.pillars[2]?.[0] || '甲')

interface HiddenStemItem {
  gan: string
  type: 'ben' | 'zhong' | 'yu'
  label: string
  element: Element
  ratio: number
}

const BRANCH_HIDDEN_MAP: Record<string, HiddenStemItem[]> = {
  子: [{ gan: '癸', type: 'ben', label: '本气', element: '水', ratio: 1.0 }],
  丑: [
    { gan: '己', type: 'ben', label: '本气', element: '土', ratio: 0.6 },
    { gan: '癸', type: 'zhong', label: '中气', element: '水', ratio: 0.3 },
    { gan: '辛', type: 'yu', label: '余气·金库', element: '金', ratio: 0.1 },
  ],
  寅: [
    { gan: '甲', type: 'ben', label: '本气·禄', element: '木', ratio: 0.6 },
    { gan: '丙', type: 'zhong', label: '中气·长生', element: '火', ratio: 0.3 },
    { gan: '戊', type: 'yu', label: '余气', element: '土', ratio: 0.1 },
  ],
  卯: [{ gan: '乙', type: 'ben', label: '本气·禄', element: '木', ratio: 1.0 }],
  辰: [
    { gan: '戊', type: 'ben', label: '本气', element: '土', ratio: 0.6 },
    { gan: '乙', type: 'zhong', label: '中气·木余', element: '木', ratio: 0.3 },
    { gan: '癸', type: 'yu', label: '余气·水库', element: '水', ratio: 0.1 },
  ],
  巳: [
    { gan: '丙', type: 'ben', label: '本气·禄', element: '火', ratio: 0.6 },
    { gan: '庚', type: 'zhong', label: '中气·长生', element: '金', ratio: 0.3 },
    { gan: '戊', type: 'yu', label: '余气', element: '土', ratio: 0.1 },
  ],
  午: [
    { gan: '丁', type: 'ben', label: '本气·禄', element: '火', ratio: 0.7 },
    { gan: '己', type: 'zhong', label: '中气', element: '土', ratio: 0.3 },
  ],
  未: [
    { gan: '己', type: 'ben', label: '本气', element: '土', ratio: 0.6 },
    { gan: '丁', type: 'zhong', label: '中气·火余', element: '火', ratio: 0.3 },
    { gan: '乙', type: 'yu', label: '余气·木库', element: '木', ratio: 0.1 },
  ],
  申: [
    { gan: '庚', type: 'ben', label: '本气·禄', element: '金', ratio: 0.6 },
    { gan: '壬', type: 'zhong', label: '中气·长生', element: '水', ratio: 0.3 },
    { gan: '戊', type: 'yu', label: '余气', element: '土', ratio: 0.1 },
  ],
  酉: [{ gan: '辛', type: 'ben', label: '本气·禄', element: '金', ratio: 1.0 }],
  戌: [
    { gan: '戊', type: 'ben', label: '本气', element: '土', ratio: 0.6 },
    { gan: '辛', type: 'zhong', label: '中气·金余', element: '金', ratio: 0.3 },
    { gan: '丁', type: 'yu', label: '余气·火库', element: '火', ratio: 0.1 },
  ],
  亥: [
    { gan: '壬', type: 'ben', label: '本气·禄', element: '水', ratio: 0.7 },
    { gan: '甲', type: 'zhong', label: '中气·长生', element: '木', ratio: 0.3 },
  ],
}

function getBranchEle(pIdx: number): Element {
  const b = props.pillars[pIdx]?.[1] || '子'
  const list = BRANCH_HIDDEN_MAP[b]
  return list?.[0]?.element || '水'
}

function getHiddenStems(pIdx: number): HiddenStemItem[] {
  const b = props.pillars[pIdx]?.[1] || '子'
  return BRANCH_HIDDEN_MAP[b] || []
}

function getTenGod(otherGan: string): string {
  if (!otherGan) return ''
  return shiShen(dayMasterGan.value, otherGan)
}

// 评定四柱每个天干的通根状态
interface StemRootDetail {
  positionName: string
  stem: string
  element: Element
  god: string
  score: number
  strength: string
  strengthLevel: 'strong' | 'medium' | 'weak' | 'floating'
  comment: string
  rootsFound: Array<{
    pillarIdx: number
    pillarName: string
    branch: string
    gan: string
    type: 'ben' | 'zhong' | 'yu'
    label: string
    weight: number
  }>
}

const stemRoots = computed<StemRootDetail[]>(() => {
  const pNames = ['年干', '月干', '日主', '时干']
  const pBranchNames = ['年支', '月令提纲', '日支配偶宫', '时支归宿']

  return props.pillars.map((p, idx) => {
    const stem = p[0] || '甲'
    const ele = ELE_S[stem] || '木'
    const god = idx === 2 ? '日主元神' : getTenGod(stem)

    let totalScore = 0
    const roots: StemRootDetail['rootsFound'] = []

    props.pillars.forEach((pBranch, bIdx) => {
      const bChar = pBranch[1] || '子'
      const hList = BRANCH_HIDDEN_MAP[bChar] || []

      hList.forEach((hs) => {
        if (hs.element === ele) {
          // 同五行通根
          let w = 0
          if (hs.type === 'ben') {
            w = hs.gan === stem ? 36 : 28 // 本气强根（同干或同五行）
          } else if (hs.type === 'zhong') {
            w = 20 // 长生中气根
          } else {
            w = 10 // 余气墓库根
          }

          // 月令提纲加权 1.5 倍，日支坐下加权 1.2 倍
          if (bIdx === 1) w = Math.round(w * 1.5)
          else if (bIdx === 2) w = Math.round(w * 1.2)

          totalScore += w
          roots.push({
            pillarIdx: bIdx,
            pillarName: pBranchNames[bIdx]!,
            branch: bChar,
            gan: hs.gan,
            type: hs.type,
            label: hs.label,
            weight: w,
          })
        }
      })
    })

    const finalScore = Math.min(100, totalScore)
    let strength = '虚浮无根'
    let strengthLevel: StemRootDetail['strengthLevel'] = 'floating'
    let comment = ''

    if (finalScore >= 60) {
      strength = '根深固实'
      strengthLevel = 'strong'
      comment = `此干得通根力道极雄（${finalScore}分），下有磐石相托，受克不拔，任财任官，经云：「干领根固，声威自重」。`
    } else if (finalScore >= 30) {
      strength = '得气有托'
      strengthLevel = 'medium'
      comment = `此干在中下位得气有托（${finalScore}分），根系稳固，逢岁运顺生即可自显峥嵘。`
    } else if (finalScore > 0) {
      strength = '微根浮萍'
      strengthLevel = 'weak'
      comment = `此干仅得地支余气微根（${finalScore}分），若逢岁运刑冲容易拔根倾折，需大运生扶立命。`
    } else {
      strength = '虚浮无根'
      strengthLevel = 'floating'
      comment = `此干在四柱地支中全无同类生扶之根（0分），气虚浮越，逢克易失，需借大运流年引通地气。`
    }

    return {
      positionName: pNames[idx]!,
      stem,
      element: ele,
      god,
      score: finalScore,
      strength,
      strengthLevel,
      comment,
      rootsFound: roots,
    }
  })
})

const selectedStemInfo = computed(() => {
  if (selectedStemIdx.value === null) return null
  return stemRoots.value[selectedStemIdx.value] || null
})

// 计算 SVG 贝塞尔曲线连接线
interface VisibleChord {
  id: string
  stemIdx: number
  branchIdx: number
  type: 'ben' | 'zhong' | 'yu'
  color: string
  width: number
  path: string
}

const visibleChords = computed<VisibleChord[]>(() => {
  const chords: VisibleChord[] = []
  const stemXs = [100, 300, 500, 700] // 4 柱天干中心 X 坐标 (基准 800)
  const branchXs = [100, 300, 500, 700] // 4 柱地支中心 X 坐标

  stemRoots.value.forEach((sr, sIdx) => {
    const x1 = stemXs[sIdx]!
    const y1 = 0

    sr.rootsFound.forEach((rf, rIdx) => {
      const x2 = branchXs[rf.pillarIdx]!
      const y2 = 120

      // 控制点弯曲
      const cx1 = x1
      const cy1 = 60
      const cx2 = x2
      const cy2 = 60

      const path = `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`

      let color = '#b78103'
      let width = 1.5
      if (rf.type === 'ben') {
        color = '#8b2615'
        width = 3.5
      } else if (rf.type === 'zhong') {
        color = '#2e7d32'
        width = 2.2
      }

      chords.push({
        id: `chord-${sIdx}-${rf.pillarIdx}-${rIdx}`,
        stemIdx: sIdx,
        branchIdx: rf.pillarIdx,
        type: rf.type,
        color,
        width,
        path,
      })
    })
  })

  return chords
})

function selectStem(idx: number): void {
  selectedStemIdx.value = idx
  const ele = stemRoots.value[idx]?.element || '木'
  selectedElement.value = ele
  sfx.pentatonic(ele)
}

function isStemHighlighted(sIdx: number): boolean {
  if (selectedElement.value) {
    return stemRoots.value[sIdx]?.element === selectedElement.value
  }
  return false
}

function isHiddenStemLinked(pIdx: number, gan: string): boolean {
  if (!selectedStemInfo.value) return false
  return selectedStemInfo.value.rootsFound.some(
    (rf) => rf.pillarIdx === pIdx && rf.gan === gan
  )
}

function isStemLinkedTo(stemIdx: number, branchIdx: number, gan: string): boolean {
  const sr = stemRoots.value[stemIdx]
  if (!sr) return false
  return sr.rootsFound.some((rf) => rf.pillarIdx === branchIdx && rf.gan === gan)
}

function onHiddenStemClicked(_pIdx: number, hs: HiddenStemItem): void {
  sfx.woodClack(0.06)
  sfx.pentatonic(hs.element, 0.05)
  selectedElement.value = hs.element
  // 查找对应天干
  const matchStem = props.pillars.findIndex((p) => ELE_S[p[0]] === hs.element)
  if (matchStem >= 0) {
    selectedStemIdx.value = matchStem
  }
}

// 五声音阶节点几何坐标
const pentagramNodes: Array<{ element: Element; tone: string; cx: number; cy: number }> = [
  { element: '火', tone: '徵', cx: 150, cy: 40 },
  { element: '土', tone: '宫', cx: 248, cy: 111 },
  { element: '金', tone: '商', cx: 210, cy: 227 },
  { element: '水', tone: '羽', cx: 90, cy: 227 },
  { element: '木', tone: '角', cx: 52, cy: 111 },
]

function onElementNodeClicked(ele: Element): void {
  selectedElement.value = ele
  sfx.pentatonic(ele, 0.08)
  const matchStem = props.pillars.findIndex((p) => ELE_S[p[0]] === ele)
  if (matchStem >= 0) {
    selectedStemIdx.value = matchStem
  }
}

// 五行占比统计
const elementStats = computed(() => {
  const counts: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  let total = 0

  props.pillars.forEach((p) => {
    // 天干计 1.0
    const s = p[0]
    if (s && ELE_S[s]) {
      counts[ELE_S[s]]++
      total++
    }
    // 地支藏干按比例计
    const b = p[1]
    if (b && BRANCH_HIDDEN_MAP[b]) {
      BRANCH_HIDDEN_MAP[b].forEach((hs) => {
        counts[hs.element] += hs.ratio
        total += hs.ratio
      })
    }
  })

  return (['木', '火', '土', '金', '水'] as Element[]).map((e) => ({
    element: e,
    count: Math.round(counts[e] * 10) / 10,
    percentage: total > 0 ? Math.round((counts[e] / total) * 100) : 20,
  }))
})

// 五行流通与交战阻隔智能断语
const flowAnalysis = computed(() => {
  const st = elementStats.value
  const wood = st.find((x) => x.element === '木')?.percentage || 0
  const fire = st.find((x) => x.element === '火')?.percentage || 0
  const earth = st.find((x) => x.element === '土')?.percentage || 0
  const metal = st.find((x) => x.element === '金')?.percentage || 0
  const water = st.find((x) => x.element === '水')?.percentage || 0

  // 1. 检查重大生克交战
  if (metal >= 25 && wood >= 25 && water <= 12) {
    return {
      status: '金木交战 · 气机相战',
      sub: '金旺木折，谋略受挫，筋骨耗损',
      desc: '原局金木两气各不相让，缺乏水气润泽通关，形同干戈交战。遇岁运见水则化煞生权，见火则金熔神定。',
      hasConflict: true,
      conflictText: '金木强强相见，中间缺水为桥，行事易有波折反复，筋骨易受外伤，宜戒骄戒躁。',
      tongguan: '取「水」行通关',
      tongguanPrinciple: '金生水、水生木，以润滑流通化刚暴为慈和。',
    }
  }

  if (water >= 25 && fire >= 25 && wood <= 12) {
    return {
      status: '水火未济 · 奔波激荡',
      sub: '水盛火衰，神志浮动，劳心费力',
      desc: '原局水火两党互不相让，中间无木引通，水克火烈，奔波多动，睡眠与心绪易见浮躁。',
      hasConflict: true,
      conflictText: '水火未济之象，水性走险，火性炎上，二气交驰。',
      tongguan: '取「木」行通关',
      tongguanPrinciple: '水生木、木生火，承上启下，化未济为既济。',
    }
  }

  if (wood >= 25 && earth >= 25 && fire <= 12) {
    return {
      status: '木多土陷 · 基业受压',
      sub: '官杀厚重，身任沉荷，进退持重',
      desc: '木重克土，根基承载受制，急需火来生化，化木之刚烈为土之丰饶。',
      hasConflict: true,
      conflictText: '木重土崩，脾胃根基承压，宜以文明礼义舒缓紧绷心弦。',
      tongguan: '取「火」行通关',
      tongguanPrinciple: '木生火、火生土，化杀生印，功业有成。',
    }
  }

  if (fire >= 25 && metal >= 25 && earth <= 12) {
    return {
      status: '火炎金铄 · 淬砺艰难',
      sub: '火烈金销，求索急躁，变革多烈',
      desc: '火势熔金，金气受制，急需厚土承载蓄火生金。',
      hasConflict: true,
      conflictText: '烈火炼金虽成器，然若无土涵养则容易过刚则折。',
      tongguan: '取「土」行通关',
      tongguanPrinciple: '火生土、土生金，润土养金，化暴躁为沉稳。',
    }
  }

  if (earth >= 25 && water >= 25 && metal <= 12) {
    return {
      status: '土厚水滞 · 阻塞难行',
      sub: '厚土阻水，灵机受困，宜通源头',
      desc: '土重克水，智源受阻，急需金来开凿发源，泄土生水。',
      hasConflict: true,
      conflictText: '土厚水壅，思绪多顾虑，行事防拖延掣肘。',
      tongguan: '取「金」行通关',
      tongguanPrinciple: '土生金、金生水，劈开顽土，源远流长。',
    }
  }

  // 2. 顺畅周流
  return {
    status: '气机顺畅 · 秀气流行',
    sub: '五行生生，和风细雨，相辅相成',
    desc: '原局五行流通较为和缓，无极端剧烈交战之象。天干地支顺生相接，品格温厚从容，行运平和有托。',
    hasConflict: false,
    conflictText: '五行各司其职，生克有制，秉持常道即可安享福寿。',
    tongguan: '顺守本命元神',
    tongguanPrinciple: '守静笃，顺时变，随运乘风。',
  }
})
</script>

<style scoped>
.bazi-flux-network {
  margin: 20px 0;
  background: var(--bg-card, #fcfbf9);
  border: 1px solid rgba(139, 38, 21, 0.22);
  padding: 20px;
  box-shadow: 0 4px 16px rgba(44, 40, 37, 0.04);
}

.flux-header {
  border-bottom: 1px solid rgba(139, 38, 21, 0.14);
  padding-bottom: 14px;
  margin-bottom: 16px;
}

.fh-title-group {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 6px;
}

.fh-badge {
  font-size: 11px;
  color: var(--vermilion, #8b2615);
  border: 1px solid var(--vermilion, #8b2615);
  padding: 1px 6px;
  font-family: var(--font-serif, serif);
}

.fh-title {
  margin: 0;
  font-size: 18px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
  font-weight: normal;
}

.fh-intro {
  margin: 0 0 14px;
  font-size: 13px;
  color: var(--text-secondary, #6e6557);
  line-height: 1.6;
}

.view-switch-row {
  display: flex;
  gap: 8px;
}

.vs-tab {
  background: transparent;
  border: 1px solid rgba(139, 38, 21, 0.2);
  padding: 6px 14px;
  font-size: 13px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
  cursor: pointer;
  transition: all 0.2s ease;
}

.vs-tab:hover,
.vs-tab.active {
  background: rgba(139, 38, 21, 0.08);
  border-color: var(--vermilion, #8b2615);
  color: var(--vermilion, #8b2615);
}

/* 通根检定仪视图 */
.root-hint-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  background: rgba(139, 38, 21, 0.03);
  padding: 8px 12px;
  border-left: 2px solid var(--vermilion, #8b2615);
  margin-bottom: 16px;
  font-size: 12px;
}

.rh-tip {
  color: var(--text-primary, #2c2825);
}

.root-legend {
  display: flex;
  gap: 12px;
  color: var(--text-secondary, #6e6557);
}

.leg-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.leg-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}
.leg-dot.ben { background: #8b2615; }
.leg-dot.zhong { background: #2e7d32; }
.leg-dot.yu { background: #b78103; }

/* 画布双排 */
.pillars-canvas-wrap {
  display: flex;
  flex-direction: column;
  position: relative;
  background: #fdfaf3;
  border: 1px solid rgba(139, 38, 21, 0.16);
  padding: 16px 12px;
  margin-bottom: 16px;
}

.stem-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  z-index: 2;
}

.stem-card {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.18);
  padding: 10px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.stem-card:hover,
.stem-card.selected {
  border-color: var(--vermilion, #8b2615);
  box-shadow: 0 2px 10px rgba(139, 38, 21, 0.15);
  transform: translateY(-2px);
}

.stem-card.daymaster {
  background: rgba(139, 38, 21, 0.04);
}

.stem-card.highlighted {
  box-shadow: 0 0 0 2px #b78103;
}

.sc-pillar {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
}

.sc-char {
  font-size: 28px;
  font-family: var(--font-serif, serif);
  font-weight: bold;
  line-height: 1.2;
}

.sc-shishen {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
  margin-top: 2px;
}

.sc-root-badge {
  display: inline-block;
  font-size: 10px;
  padding: 1px 6px;
  margin-top: 4px;
  border-radius: 2px;
  font-family: var(--font-serif, serif);
}
.sc-root-badge.strong { background: rgba(139, 38, 21, 0.12); color: #8b2615; }
.sc-root-badge.medium { background: rgba(46, 125, 50, 0.12); color: #2e7d32; }
.sc-root-badge.weak { background: rgba(183, 129, 3, 0.12); color: #b78103; }
.sc-root-badge.floating { background: rgba(110, 101, 87, 0.12); color: #6e6557; }

/* SVG 中间连线层 */
.ribbon-svg-layer {
  position: relative;
  width: 100%;
  height: 80px;
  pointer-events: none;
  z-index: 1;
}

.chord-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

.root-chord-line {
  fill: none;
  transition: stroke-width 0.2s ease, opacity 0.2s ease;
  opacity: 0.25;
}

.root-chord-line.active {
  opacity: 0.95;
  stroke-dasharray: 6, 4;
  animation: chordFlow 1.5s linear infinite;
}

@keyframes chordFlow {
  from { stroke-dashoffset: 20; }
  to { stroke-dashoffset: 0; }
}

/* 下排地支与藏干 */
.branch-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  z-index: 2;
}

.branch-col {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.18);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.branch-col.tigan {
  background: rgba(139, 38, 21, 0.03);
  border-color: rgba(139, 38, 21, 0.3);
}

.bc-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed rgba(139, 38, 21, 0.14);
  padding-bottom: 4px;
}

.bc-name {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
}

.bc-char {
  font-size: 20px;
  font-family: var(--font-serif, serif);
}

.hidden-stems-tray {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.hidden-stem-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 3px 6px;
  font-size: 11px;
  border: 1px solid transparent;
  background: rgba(139, 38, 21, 0.02);
  cursor: pointer;
  transition: all 0.2s ease;
}

.hidden-stem-item:hover {
  background: rgba(139, 38, 21, 0.08);
}

.hidden-stem-item.linked {
  border-color: rgba(139, 38, 21, 0.3);
}

.hidden-stem-item.active {
  background: rgba(139, 38, 21, 0.12);
  border-color: var(--vermilion, #8b2615);
  font-weight: bold;
}

.hs-type {
  font-size: 10px;
  color: var(--text-secondary, #6e6557);
}

.hs-gan {
  font-size: 14px;
  font-family: var(--font-serif, serif);
}

.hs-god {
  font-size: 10px;
  color: var(--text-secondary, #6e6557);
}

/* 根气考据卡 */
.root-verdict-card {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.2);
  border-left: 3px solid var(--vermilion, #8b2615);
  padding: 14px 16px;
  line-height: 1.6;
}

.rv-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  border-bottom: 1px dashed rgba(139, 38, 21, 0.14);
  padding-bottom: 8px;
  margin-bottom: 8px;
}

.rv-title-box {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rv-badge {
  font-size: 11px;
  color: #ffffff;
  background: var(--vermilion, #8b2615);
  padding: 1px 5px;
}

.rv-stem-title {
  margin: 0;
  font-size: 15px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
}

.rv-stem-title small {
  font-size: 12px;
  color: var(--text-secondary, #6e6557);
  font-weight: normal;
}

.rv-score-box {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.rv-score-num {
  font-size: 16px;
  color: var(--vermilion, #8b2615);
  font-family: var(--font-serif, serif);
}

.rv-eval-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 2px;
}
.rv-eval-tag.strong { background: rgba(139, 38, 21, 0.12); color: #8b2615; }
.rv-eval-tag.medium { background: rgba(46, 125, 50, 0.12); color: #2e7d32; }
.rv-eval-tag.weak { background: rgba(183, 129, 3, 0.12); color: #b78103; }
.rv-eval-tag.floating { background: rgba(110, 101, 87, 0.12); color: #6e6557; }

.rv-comment {
  font-size: 13px;
  margin: 0 0 10px;
  color: var(--text-primary, #2c2825);
}

.rv-roots-detail {
  font-size: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.roots-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.root-tag-item {
  display: inline-block;
  padding: 2px 8px;
  font-size: 11px;
  border: 1px solid rgba(139, 38, 21, 0.2);
  background: rgba(139, 38, 21, 0.04);
}
.root-tag-item.ben { border-color: #8b2615; color: #8b2615; font-weight: bold; }
.root-tag-item.zhong { border-color: #2e7d32; color: #2e7d32; }
.root-tag-item.yu { border-color: #b78103; color: #b78103; }

.no-roots-text {
  color: #c62828;
}

/* 视图 2：五行环流与病药沙盘 */
.cycle-sandbox-grid {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 20px;
}

@media (max-width: 768px) {
  .cycle-sandbox-grid {
    grid-template-columns: 1fr;
  }
}

.pentagram-orbit-card {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.18);
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.poc-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed rgba(139, 38, 21, 0.14);
  padding-bottom: 6px;
  font-size: 12px;
}

.poc-title {
  font-weight: bold;
  color: var(--vermilion, #8b2615);
}

.poc-hint {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
}

.orbit-visual-wrap {
  width: 240px;
  height: 240px;
  position: relative;
}

.orbit-svg {
  width: 100%;
  height: 100%;
}

.node-interactive-group {
  cursor: pointer;
  transition: transform 0.2s ease;
}

.node-interactive-group:hover {
  transform: scale(1.06);
}

.node-circle {
  transition: all 0.2s ease;
}

.element-bars-tray {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.eb-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  cursor: pointer;
  padding: 2px 4px;
}

.eb-item:hover,
.eb-item.active {
  background: rgba(139, 38, 21, 0.05);
}

.eb-label {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
}

.eb-ele { font-weight: bold; }
.eb-pct { color: var(--text-secondary, #6e6557); font-family: var(--font-serif, serif); }

.eb-track {
  width: 100%;
  height: 6px;
  background: rgba(139, 38, 21, 0.08);
  overflow: hidden;
}

.eb-fill {
  height: 100%;
  transition: width 0.3s ease;
}
.fill-木 { background: #2e7d32; }
.fill-火 { background: #c62828; }
.fill-土 { background: #8d6e63; }
.fill-金 { background: #b78103; }
.fill-水 { background: #1565c0; }

/* 右侧：流通与病药诊断 */
.flux-diagnosis-card {
  background: #ffffff;
  border: 1px solid rgba(139, 38, 21, 0.18);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.fd-card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px dashed rgba(139, 38, 21, 0.14);
  padding-bottom: 8px;
}

.fd-badge {
  font-size: 11px;
  color: var(--vermilion, #8b2615);
  border: 1px solid var(--vermilion, #8b2615);
  padding: 1px 5px;
}

.fd-title {
  font-size: 15px;
  font-family: var(--font-serif, serif);
  color: var(--text-primary, #2c2825);
}

.flow-verdict-box {
  background: rgba(139, 38, 21, 0.03);
  border-left: 3px solid var(--vermilion, #8b2615);
  padding: 10px 12px;
}

.fvb-headline {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.fvb-status {
  font-size: 14px;
  font-weight: bold;
  color: var(--vermilion, #8b2615);
}

.fvb-sub {
  font-size: 12px;
  color: var(--text-secondary, #6e6557);
}

.fvb-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-primary, #2c2825);
}

.blockage-box {
  background: #fdfbf7;
  border: 1px solid rgba(139, 38, 21, 0.15);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.blockage-box.conflict {
  background: #fff9f8;
  border-color: rgba(198, 40, 40, 0.3);
}

.bb-title {
  font-size: 13px;
  color: var(--text-primary, #2c2825);
}

.bb-desc {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary, #6e6557);
  line-height: 1.5;
}

.tongguan-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(139, 38, 21, 0.06);
  border: 1px solid var(--vermilion, #8b2615);
  padding: 4px 10px;
  font-size: 12px;
}

.tg-badge {
  color: var(--vermilion, #8b2615);
  font-weight: bold;
}

.tg-medicine {
  color: var(--vermilion, #8b2615);
  font-family: var(--font-serif, serif);
  font-size: 13px;
}

.tg-principle {
  font-size: 11px;
  color: var(--text-secondary, #6e6557);
}

.classic-citation {
  margin-top: auto;
  font-size: 12px;
  color: var(--text-secondary, #6e6557);
  border-top: 1px dashed rgba(139, 38, 21, 0.12);
  padding-top: 8px;
  line-height: 1.6;
}

.classic-citation strong {
  color: var(--vermilion, #8b2615);
  display: block;
  margin-bottom: 2px;
}

.classic-citation p {
  margin: 0;
  font-style: italic;
}

/* 五行通用色彩 */
.ele-木 { color: #2e7d32; }
.ele-火 { color: #c62828; }
.ele-土 { color: #8d6e63; }
.ele-金 { color: #b78103; }
.ele-水 { color: #1565c0; }
</style>
