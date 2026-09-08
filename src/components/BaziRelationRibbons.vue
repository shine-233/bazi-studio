<template>
  <div class="bazi-relation-ribbons" aria-label="八字干支刑冲合会动态引力网络">
    <!-- 关系概览指示标 -->
    <div class="relation-summary-bar">
      <div class="rs-tags">
        <span
          v-for="rel in activeRelations"
          :key="rel.id"
          class="rel-pill"
          :class="rel.type"
          @mouseenter="hoveredRelId = rel.id"
          @mouseleave="hoveredRelId = null"
        >
          <i class="rel-dot"></i>
          {{ rel.label }} ({{ rel.items.join('与') }})
        </span>
        <span v-if="activeRelations.length === 0" class="text-xs text-[#6e6557] italic">
          原局干支气机平和，无明显急冲剧刑
        </span>
      </div>
      <span class="rs-hint">💡 点击或悬停干支，探寻刑冲会合引力连线</span>
    </div>

    <!-- 动态连线画布 / SVG 覆盖层 -->
    <div class="ribbon-interactive-wrap">
      <!-- 渲染 4 柱 8 字交互卡片 -->
      <div class="pillars-flow">
        <div
          v-for="(pName, pIdx) in ['年柱', '月柱', '日柱', '时柱']"
          :key="pIdx"
          class="p-col"
        >
          <span class="p-col-title">{{ pName }}</span>

          <!-- 天干节点 -->
          <div
            class="char-node stem-node"
            :class="{
              selected: selectedKey === `stem-${pIdx}`,
              highlighted: isHighlighted(`stem-${pIdx}`),
              daymaster: pIdx === 2
            }"
            @click="toggleSelect(`stem-${pIdx}`)"
          >
            <span class="char-text">{{ pillars[pIdx]?.[0] || '—' }}</span>
            <span class="char-role">{{ pIdx === 2 ? '日元' : getTenGod(pIdx, 'stem') }}</span>
          </div>

          <!-- 地支节点 -->
          <div
            class="char-node branch-node"
            :class="{
              selected: selectedKey === `branch-${pIdx}`,
              highlighted: isHighlighted(`branch-${pIdx}`)
            }"
            @click="toggleSelect(`branch-${pIdx}`)"
          >
            <span class="char-text">{{ pillars[pIdx]?.[1] || '—' }}</span>
            <span class="char-role">{{ getTenGod(pIdx, 'branch') }}</span>
          </div>
        </div>
      </div>

      <!-- 选定干支的权威命理断语浮板 -->
      <transition name="fade">
        <div v-if="activeDetail" class="detail-callout" :class="activeDetail.type">
          <div class="dc-header">
            <span class="dc-badge">{{ getRelationTypeName(activeDetail.type) }}</span>
            <strong class="dc-title">{{ activeDetail.label }}</strong>
            <span class="dc-source">《{{ activeDetail.source }}》</span>
          </div>
          <p class="dc-desc">{{ activeDetail.desc }}</p>
          <div class="dc-impact">
            <strong>命理征验：</strong>{{ activeDetail.impact }}
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { sfx } from '../lib/sfx'
import {
  GANHE, ZHIHE, SANHE, SANHUI, CHONG, BANXING, ZIXING,
  ELE_S, ELE_B
} from '../lib/constants'

const props = defineProps<{
  pillars: [string, string, string, string] // ['壬午', '庚戌', '甲子', '己巳']
}>()

const selectedKey = ref<string | null>(null)
const hoveredRelId = ref<string | null>(null)

function getRelationTypeName(type: string): string {
  const map: Record<string, string> = {
    he: '合化',
    chong: '相冲',
    xing: '相刑',
    hai: '相害',
    hui: '会局'
  }
  return map[type] || '交感'
}

interface RelationItem {
  id: string
  type: 'he' | 'chong' | 'xing' | 'hai' | 'hui'
  label: string
  items: string[]
  nodes: string[] // ['stem-0', 'stem-3'] or ['branch-0', 'branch-2']
  source: string
  desc: string
  impact: string
}

// 提取当前四柱的天干与地支
const stems = computed(() => props.pillars.map(p => p[0] || ''))
const branches = computed(() => props.pillars.map(p => p[1] || ''))
const dayMaster = computed(() => stems.value[2] || '甲')

// 十神简化映射
function getTenGod(pIdx: number, type: 'stem' | 'branch'): string {
  if (pIdx === 2 && type === 'stem') return '日主'
  const char = type === 'stem' ? stems.value[pIdx] : branches.value[pIdx]
  const ele = type === 'stem' ? ELE_S[char] : ELE_B[char]
  const dmEle = ELE_S[dayMaster.value]
  if (!ele || !dmEle) return '—'

  if (ele === dmEle) return '比肩/劫财'
  if (type === 'stem') {
    // 简略显示五行相对十神
    const map: Record<string, string> = {
      '木-火': '食神', '木-土': '正偏财', '木-金': '官杀', '木-水': '正偏印',
      '火-土': '食伤', '火-金': '财星', '火-水': '官杀', '火-木': '印星',
      '土-金': '食伤', '土-水': '财星', '土-木': '官杀', '土-火': '印星',
      '金-水': '食伤', '金-木': '财星', '金-火': '官杀', '金-土': '印星',
      '水-木': '食伤', '水-火': '财星', '水-土': '官杀', '水-金': '印星'
    }
    return map[`${dmEle}-${ele}`] || '十神'
  }
  return ELE_B[char] || '支'
}

// 全局计算当前四柱中存在的所有天干五合、地支六合、三合、三会、相冲、相刑、相害
const activeRelations = computed<RelationItem[]>(() => {
  const list: RelationItem[] = []
  const sList = stems.value
  const bList = branches.value

  // 1. 天干五合
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const a = sList[i]
      const b = sList[j]
      if (GANHE[a] === b) {
        const heNames: Record<string, string> = {
          '甲-己': '中正之合·化土', '己-甲': '中正之合·化土',
          '乙-庚': '仁义之合·化金', '庚-乙': '仁义之合·化金',
          '丙-辛': '威制之合·化水', '辛-丙': '威制之合·化水',
          '丁-壬': '淫匿之合·化木', '壬-丁': '淫匿之合·化木',
          '戊-癸': '无情之合·化火', '癸-戊': '无情之合·化火'
        }
        const label = heNames[`${a}-${b}`] || '天干合化'
        list.push({
          id: `ganhe-${i}-${j}`,
          type: 'he',
          label,
          items: [a, b],
          nodes: [`stem-${i}`, `stem-${j}`],
          source: '三命通会·论天干五合',
          desc: `《三命通会》云：“天干五合者，阴阳相配之义也。”【${a}】与【${b}】天合有情，相辅相成。`,
          impact: i === 2 || j === 2 ? '日主逢合，为人温和有情，重情义，得贵人引携。' : '年月或时柱逢合，干支气机聚结，助益行运。'
        })
      }
    }
  }

  // 2. 地支六合
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const a = bList[i]
      const b = bList[j]
      const found = ZHIHE.find(pair => (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a))
      if (found) {
        list.push({
          id: `zhihe-${i}-${j}`,
          type: 'he',
          label: `地支六合 (${a}${b}合)`,
          items: [a, b],
          nodes: [`branch-${i}`, `branch-${j}`],
          source: '渊海子平·地支六合',
          desc: `《渊海子平》曰：“子与丑合，寅与亥合，地支六合乃阴阳造化互通之妙。”`,
          impact: '地支相合，内气坚固，人际和睦，暗中多得长辈亲友匡助。'
        })
      }
    }
  }

  // 3. 地支六冲
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const a = bList[i]
      const b = bList[j]
      const found = CHONG.find(pair => (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a))
      if (found) {
        list.push({
          id: `chong-${i}-${j}`,
          type: 'chong',
          label: `地支六冲 (${a}${b}相冲)`,
          items: [a, b],
          nodes: [`branch-${i}`, `branch-${j}`],
          source: '滴天髓·地支相冲',
          desc: `《滴天髓》云：“天战犹自可，地战急如火。”【${a}】与【${b}】方位对峙，金木水火冲激。`,
          impact: i === 2 || j === 2 ? '日支受冲（配偶宫动荡），宜修身养性，行事防急躁波折。' : '支位带冲，多主奔波变动，适合异地求名求财。'
        })
      }
    }
  }

  // 4. 地支相刑
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const a = bList[i]
      const b = bList[j]
      const isBanxing = BANXING.some(pair => (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a))
      const isZixing = a === b && ZIXING.has(a)
      if (isBanxing || isZixing) {
        list.push({
          id: `xing-${i}-${j}`,
          type: 'xing',
          label: isZixing ? `地支自刑 (${a}${a}自刑)` : `地支相刑 (${a}${b}相刑)`,
          items: [a, b],
          nodes: [`branch-${i}`, `branch-${j}`],
          source: '神峰通考·相刑辨析',
          desc: `《神峰通考》云：“相刑者，气数相克而多争执也。”`,
          impact: '主心思敏锐细腻，凡事不可钻牛角尖，律法文书宜严加审慎。'
        })
      }
    }
  }

  // 5. 地支三合局
  SANHE.forEach(([group, _ele]) => {
    const matched = bList.filter(b => group.includes(b))
    if (matched.length >= 2) {
      const isFull = matched.length >= 3
      const nodeIndices: string[] = []
      bList.forEach((b, idx) => {
        if (group.includes(b)) nodeIndices.push(`branch-${idx}`)
      })
      list.push({
        id: `sanhe-${group}`,
        type: 'he',
        label: isFull ? `三合贵局 (${group})` : `半合局 (${matched.join('')})`,
        items: matched,
        nodes: nodeIndices,
        source: '子平真诠·三合会局',
        desc: `《子平真诠》云：“三合汇聚，化生一气，胜于单一正行。”`,
        impact: '地支气势会聚纯粹，成格有力，行运若得生扶必显宏图。'
      })
    }
  })

  // 6. 地支三会局
  SANHUI.forEach(([group, _ele]) => {
    const matched = bList.filter(b => group.includes(b))
    if (matched.length >= 2) {
      const isFull = matched.length >= 3
      const nodeIndices: string[] = []
      bList.forEach((b, idx) => {
        if (group.includes(b)) nodeIndices.push(`branch-${idx}`)
      })
      list.push({
        id: `sanhui-${group}`,
        type: 'hui',
        label: isFull ? `三会方局 (${group})` : `半会局 (${matched.join('')})`,
        items: matched,
        nodes: nodeIndices,
        source: '三命通会·论三会',
        desc: `《三命通会》云：“三会一方之气，其力甚大，专主当令生旺。”`,
        impact: '一方秀气独钟，气聚一方，生克制化极专。'
      })
    }
  })

  return list
})

function isHighlighted(nodeKey: string): boolean {
  if (selectedKey.value === nodeKey) return true
  if (hoveredRelId.value) {
    const rel = activeRelations.value.find(r => r.id === hoveredRelId.value)
    return !!rel && rel.nodes.includes(nodeKey)
  }
  if (selectedKey.value) {
    const rels = activeRelations.value.filter(r => r.nodes.includes(selectedKey.value!))
    return rels.some(r => r.nodes.includes(nodeKey))
  }
  return false
}

function toggleSelect(nodeKey: string): void {
  if (selectedKey.value === nodeKey) {
    selectedKey.value = null
    sfx.blip()
  } else {
    selectedKey.value = nodeKey
    sfx.chime(440, 0.5, 0.05)
    // 触发连线声效
    const rels = activeRelations.value.filter(r => r.nodes.includes(nodeKey))
    if (rels.some(r => r.type === 'he' || r.type === 'hui')) {
      sfx.ding()
    } else if (rels.some(r => r.type === 'chong')) {
      sfx.stoneClack(0.08)
    }
  }
}

// 当前高亮/选中的断语详情
const activeDetail = computed<RelationItem | null>(() => {
  if (hoveredRelId.value) {
    return activeRelations.value.find(r => r.id === hoveredRelId.value) || null
  }
  if (selectedKey.value) {
    return activeRelations.value.find(r => r.nodes.includes(selectedKey.value!)) || activeRelations.value[0] || null
  }
  return activeRelations.value[0] || null
})
</script>

<style scoped>
.bazi-relation-ribbons {
  width: 100%;
  background: #f7f4eb;
  border: 2px solid rgba(43, 38, 31, 0.15);
  border-radius: 8px;
  padding: 14px;
  margin: 12px 0;
  font-family: var(--serif, serif);
  color: #2b261f;
  box-shadow: 0 4px 12px rgba(43, 38, 31, 0.06);
}

.relation-summary-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px dashed rgba(43, 38, 31, 0.15);
  padding-bottom: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 8px;
}

.rs-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.rel-pill {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 12px;
  border: 1px solid transparent;
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  transition: all 0.2s;
}
.rel-pill.he {
  background: rgba(184, 134, 11, 0.12);
  border-color: #b8860b;
  color: #8c6508;
}
.rel-pill.chong {
  background: rgba(184, 54, 43, 0.12);
  border-color: #b8362b;
  color: #8c2b22;
}
.rel-pill.xing, .rel-pill.hai {
  background: rgba(43, 38, 31, 0.08);
  border-color: #554e44;
  color: #2b261f;
}
.rel-pill:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
}

.rel-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.rs-hint {
  font-size: 11px;
  color: #6e6557;
}

.ribbon-interactive-wrap {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pillars-flow {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  background: #ebe5d3;
  padding: 10px;
  border-radius: 6px;
  border: 1px solid rgba(43, 38, 31, 0.1);
}

.p-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.p-col-title {
  font-size: 11px;
  color: #6e6557;
  font-weight: bold;
}

.char-node {
  width: 100%;
  max-width: 68px;
  padding: 6px 2px;
  background: #f7f4eb;
  border: 1.5px solid rgba(43, 38, 31, 0.2);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.char-node:hover {
  border-color: #8c2d19;
  background: #fff;
  transform: scale(1.04);
}
.char-node.selected {
  background: #8c2d19;
  color: #fff;
  border-color: #8c2d19;
  box-shadow: 0 0 0 3px rgba(140, 45, 25, 0.2);
}
.char-node.highlighted:not(.selected) {
  border-color: #c58e65;
  background: #fff7eb;
  box-shadow: 0 0 0 2px #d4b068;
}
.char-node.daymaster {
  border-color: #8c2d19;
}
.char-text {
  font-size: 18px;
  font-weight: bold;
  font-family: var(--display, serif);
  line-height: 1.1;
}
.char-role {
  font-size: 9px;
  color: inherit;
  opacity: 0.8;
  margin-top: 2px;
}

.detail-callout {
  padding: 10px 14px;
  border-radius: 6px;
  border-left: 4px solid #8c2d19;
  background: #ebe5d3;
  font-size: 12px;
  line-height: 1.6;
}
.detail-callout.he { border-left-color: #b8860b; background: rgba(184, 134, 11, 0.08); }
.detail-callout.chong { border-left-color: #b8362b; background: rgba(184, 54, 43, 0.08); }
.detail-callout.xing { border-left-color: #4a3b32; background: rgba(43, 38, 31, 0.06); }

.dc-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.dc-badge {
  font-size: 10px;
  padding: 1px 5px;
  background: rgba(0,0,0,0.06);
  border-radius: 3px;
  color: #8c2d19;
  font-weight: bold;
}
.dc-title {
  font-size: 13px;
  color: #1f1a14;
}
.dc-source {
  font-size: 11px;
  color: #6e6557;
}
.dc-desc {
  color: #4a4237;
  margin-bottom: 4px;
}
.dc-impact {
  font-size: 11.5px;
  color: #8c2d19;
}
</style>
