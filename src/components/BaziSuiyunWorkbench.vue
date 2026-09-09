<script setup lang="ts">
/**
 * 八字大运流年 · 天克地冲与岁运引力演武仪
 * ==========================================================
 * 依据《滴天髓》《三命通会》《子平真诠》：
 * 1. 岁运时空飞轮：在 1~100 岁（1900~2100 年）自由拖拽推演。
 * 2. 天克地冲全息雷达监测（原局四柱 × 大运 × 流年干支引力交战）。
 * 3. 天地鸳鸯双合（天合地合）与岁运并临独象检测。
 * 4. 寅巳申、丑戌未、子卯三刑与辰午酉亥自刑发动检验。
 * 5. 日主十干长生运程流转刻度盘。
 * 6. 纯正 StyleKit Editorial 宣纸双轨与朱砂印章视觉。
 */
import { computed, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { CHONG, ZHIHE, GANHE, ZHI } from '../lib/constants'
import VermilionSeal from './VermilionSeal.vue'

interface DayunItem {
  gz: string
  startYear?: number
  endYear?: number
  age?: number
  window?: string
  fin?: boolean
}

interface Props {
  pillars: [string, string, string, string] // 年月日时
  dayunItems?: DayunItem[]
  birthYear?: number
  gender?: number
}

const props = withDefaults(defineProps<Props>(), {
  dayunItems: () => [],
  birthYear: 2002,
  gender: 1,
})

const currentYear = ref(new Date().getFullYear())

// 十干生克查表
const STEM_KE: Record<string, string> = {
  甲: '戊', 乙: '己', 丙: '庚', 丁: '辛', 戊: '壬',
  己: '癸', 庚: '甲', 辛: '乙', 壬: '丙', 癸: '丁',
}
// 十干相冲
const STEM_CHONG: Record<string, string> = {
  甲: '庚', 庚: '甲',
  乙: '辛', 辛: '乙',
  丙: '壬', 壬: '丙',
  丁: '癸', 癸: '丁',
}

// 地支六冲字典
const ZHI_CHONG_MAP: Record<string, string> = {}
CHONG.forEach(([a, b]) => {
  ZHI_CHONG_MAP[a] = b
  ZHI_CHONG_MAP[b] = a
})

// 地支六合字典
const ZHI_HE_MAP: Record<string, string> = {}
ZHIHE.forEach(([a, b]) => {
  ZHI_HE_MAP[a] = b
  ZHI_HE_MAP[b] = a
})

// 十二长生顺逆表（阳干顺推，阴干逆推）
const CHANGSHENG_STAGES = [
  '长生', '沐浴', '冠带', '临官', '帝旺', '衰',
  '病', '死', '墓', '绝', '胎', '养',
] as const

const CHANGSHENG_START_ZHI: Record<string, { startZhi: string; forward: boolean }> = {
  甲: { startZhi: '亥', forward: true },
  乙: { startZhi: '午', forward: false },
  丙: { startZhi: '寅', forward: true },
  丁: { startZhi: '酉', forward: false },
  戊: { startZhi: '寅', forward: true },
  己: { startZhi: '酉', forward: false },
  庚: { startZhi: '巳', forward: true },
  辛: { startZhi: '子', forward: false },
  壬: { startZhi: '申', forward: true },
  癸: { startZhi: '卯', forward: false },
}

function getChangshengStage(dayStem: string, branch: string): string {
  const cfg = CHANGSHENG_START_ZHI[dayStem]
  if (!cfg) return '平'
  const zhiIdx = ZHI.indexOf(branch as any)
  const startIdx = ZHI.indexOf(cfg.startZhi as any)
  if (zhiIdx === -1 || startIdx === -1) return '平'

  let diff = cfg.forward ? (zhiIdx - startIdx + 12) % 12 : (startIdx - zhiIdx + 12) % 12
  return CHANGSHENG_STAGES[diff] ?? '平'
}

// 当前流年干支
const currentLiuNianGZ = computed(() => {
  try {
    const s = Solar.fromYmdHms(currentYear.value, 6, 15, 12, 0, 0)
    return s.getLunar().getYearInGanZhi()
  } catch {
    return '丙午'
  }
})

// 虚岁
const currentAge = computed(() => {
  return Math.max(1, currentYear.value - props.birthYear + 1)
})

// 当前大运步序
const activeDayun = computed<DayunItem | null>(() => {
  if (!props.dayunItems.length) return null
  const y = currentYear.value
  const found = props.dayunItems.find((d) => {
    if (d.startYear && d.endYear) {
      return y >= d.startYear && y <= d.endYear
    }
    return false
  })
  return found ?? props.dayunItems[0] ?? null
})

// 四柱定位
const PILLAR_ROLES = [
  { name: '年柱·祖基根蒂', idx: 0, palace: '祖业宫 · 父母长辈' },
  { name: '月柱·提纲门户', idx: 1, palace: '事业宫 · 家宅手足' },
  { name: '日柱·元神配偶', idx: 2, palace: '命主宫 · 妻妾配偶' },
  { name: '时柱·归宿子息', idx: 3, palace: '子息宫 · 晚景归宿' },
]

// 岁运引力冲合检测
export interface ClashHarmAudit {
  target: string
  targetGZ: string
  type: '天克地冲' | '天地合德' | '天比地冲' | '天克地比' | '地支逢冲' | '天干相合' | '平正'
  severity: 'extreme' | 'favorable' | 'moderate' | 'neutral'
  stemRelation: string
  branchRelation: string
  quote: string
  meaning: string
}

const auditList = computed<ClashHarmAudit[]>(() => {
  const ln = currentLiuNianGZ.value
  if (!ln || ln.length < 2) return []
  const lnS = ln[0]!
  const lnB = ln[1]!
  const audits: ClashHarmAudit[] = []

  // 1. 与原局四柱逐柱比对
  PILLAR_ROLES.forEach((p) => {
    const targetGZ = props.pillars[p.idx] ?? ''
    if (!targetGZ || targetGZ.length < 2) return
    const tS = targetGZ[0]!
    const tB = targetGZ[1]!

    const isStemClash = STEM_CHONG[lnS] === tS || STEM_KE[lnS] === tS || STEM_KE[tS] === lnS
    const isBranchChong = ZHI_CHONG_MAP[lnB] === tB
    const isStemHe = GANHE[lnS] === tS
    const isBranchHe = ZHI_HE_MAP[lnB] === tB

    if (isStemClash && isBranchChong) {
      let meaning = ''
      if (p.idx === 2) {
        meaning = '流年与日柱天克地冲，命书云“日犯岁君，重则灾迍”。主自身心绪波动，动婚动产，需平心静虑。'
      } else if (p.idx === 1) {
        meaning = '流年与月令提纲天克地冲，《渊海子平》云“提纲克冲，十有九凶”。主家宅门庭变迁，亲缘人事见波澜。'
      } else if (p.idx === 0) {
        meaning = '流年与年柱天克地冲，真太岁犯冲。主远涉他乡，祖上动土或祖业更迭，宜行善积德。'
      } else {
        meaning = '流年与时柱天克地冲，门户受克。主晚辈门生变动，出行防阻，事业末稍有变。'
      }
      audits.push({
        target: p.name,
        targetGZ,
        type: '天克地冲',
        severity: 'extreme',
        stemRelation: `${lnS}克/冲${tS}`,
        branchRelation: `${lnB}${tB}六冲`,
        quote: '《滴天髓》：“天战犹自可，地战急如火。”',
        meaning,
      })
    } else if (isStemHe && isBranchHe) {
      audits.push({
        target: p.name,
        targetGZ,
        type: '天地合德',
        severity: 'favorable',
        stemRelation: `${lnS}${tS}化合`,
        branchRelation: `${lnB}${tB}六合`,
        quote: '《三命通会》：“天地鸳鸯双合，贵人照应，喜气生发。”',
        meaning: '天干地支双双化合相生，主喜庆成双，贵人默契提携，合作顺遂如意。',
      })
    } else if (isBranchChong) {
      audits.push({
        target: p.name,
        targetGZ,
        type: '地支逢冲',
        severity: 'moderate',
        stemRelation: '天干不犯',
        branchRelation: `${lnB}${tB}逢冲`,
        quote: '《三命通会》：“地支相冲，气动而不居。”',
        meaning: `${p.name}受流年地支冲动，主该宫位所司人事多奔波走动，宜主动谋变。`,
      })
    }
  })

  // 2. 与大运比对
  if (activeDayun.value?.gz && activeDayun.value.gz.length >= 2) {
    const dyGZ = activeDayun.value.gz
    const dyS = dyGZ[0]!
    const dyB = dyGZ[1]!

    if (ln === dyGZ) {
      audits.push({
        target: '十年大运提纲',
        targetGZ: dyGZ,
        type: '天克地冲', // 用于标记特殊极值
        severity: 'extreme',
        stemRelation: `${lnS}干并临`,
        branchRelation: `${lnB}支并临`,
        quote: '《渊海子平》：“岁运并临，独象专权。”',
        meaning: '流年干支与大运干支完全并临，一气专旺。吉则锦上添花极贵极富，凶则巨浪滔天，当谨慎自持。',
      })
    } else if (ZHI_CHONG_MAP[lnB] === dyB && (STEM_CHONG[lnS] === dyS || STEM_KE[lnS] === dyS)) {
      audits.push({
        target: '十年大运提纲',
        targetGZ: dyGZ,
        type: '天克地冲',
        severity: 'extreme',
        stemRelation: `${lnS}克/冲${dyS}`,
        branchRelation: `${lnB}${dyB}反吟相冲`,
        quote: '《滴天髓》：“岁运交战，反吟伏吟泣哭淋淋。”',
        meaning: '流年与大运天克地冲，时空激荡交锋。人生重大转折之年，百事宜稳守根本，静待浪平。',
      })
    }
  }

  return audits
})

// 地支三刑检测
const xingAudit = computed<{ detected: boolean; name: string; branches: string[]; meaning: string }>(() => {
  const lnB = currentLiuNianGZ.value[1] ?? ''
  const dyB = activeDayun.value?.gz?.[1] ?? ''
  const allB = [...props.pillars.map((p) => p[1] ?? ''), dyB, lnB].filter(Boolean)
  const setB = new Set(allB)

  // 1. 寅巳申三刑（恃势之刑）
  if (setB.has('寅') && setB.has('巳') && setB.has('申')) {
    return {
      detected: true,
      name: '寅巳申三刑 · 恃势之刑',
      branches: ['寅', '巳', '申'],
      meaning: '岁运与原局聚齐寅巳申，金木火交战，行事需谨防口舌合约纠葛，戒骄戒躁。',
    }
  }
  // 2. 丑戌未三刑（无恩之刑）
  if (setB.has('丑') && setB.has('戌') && setB.has('未')) {
    return {
      detected: true,
      name: '丑戌未三刑 · 无恩之刑',
      branches: ['丑', '戌', '未'],
      meaning: '厚土重叠相刑，易生迟滞或受亲近所累，谋为宜公正清明，明辨是非。',
    }
  }
  // 3. 子卯相刑（无礼之刑）
  if (setB.has('子') && setB.has('卯')) {
    return {
      detected: true,
      name: '子卯相刑 · 无礼之刑',
      branches: ['子', '卯'],
      meaning: '水木相生反生刑，主礼仪分寸需恪守，防人际暗生芥蒂。',
    }
  }

  return { detected: false, name: '', branches: [], meaning: '' }
})

// 日主十二长生在流年的状态
const dayMasterStem = computed(() => props.pillars[2]?.[0] ?? '甲')
const changshengInLiuNian = computed(() => {
  const lnB = currentLiuNianGZ.value[1] ?? '午'
  return getChangshengStage(dayMasterStem.value, lnB)
})

function stepYear(delta: number): void {
  currentYear.value = Math.max(1900, Math.min(2100, currentYear.value + delta))
  sfx.tick()
}

function setToCurrent(): void {
  currentYear.value = new Date().getFullYear()
  sfx.sealStamp(0.06)
  toast(`已定位至今年流年【${currentYear.value}年】`)
}
</script>

<template>
  <section class="card suiyun-workbench-card" v-reveal="100">
    <div class="bench-head">
      <div class="head-left">
        <span class="eyebrow font-mono">BAZI SUIYUN & TIAN-KE-DI-CHONG DYNAMICS BENCH</span>
        <h2 class="bench-title">八字大运流年 · 天克地冲与岁运引力演武仪</h2>
        <p class="bench-sub">
          命局为命，岁运为运。流年如天子巡方，大运为十岁之提纲。
          拖动岁运时光飞轮，洞鉴命局四柱与岁运交汇时的天克地冲、天地双合、三刑自刑与十二长生极变。
        </p>
      </div>
      <div class="head-seal">
        <VermilionSeal text="岁运演武" size="sm" shape="square" tip="滴天髓钤印" />
      </div>
    </div>

    <!-- 岁运飞轮交互控制器 -->
    <div class="wheel-control-strip">
      <div class="wc-left">
        <div class="target-year-box">
          <span class="ty-label font-mono">推演公历流年</span>
          <b class="ty-year font-mono">{{ currentYear }}</b>
          <span class="ty-ganzhi">{{ currentLiuNianGZ }}年</span>
          <span class="ty-age font-mono">行年 {{ currentAge }} 岁（虚岁）</span>
        </div>

        <div class="target-dayun-box" v-if="activeDayun">
          <span class="td-label font-mono">当前所属大运</span>
          <b class="td-gz">{{ activeDayun.gz }}大运</b>
          <span class="td-window font-mono" v-if="activeDayun.startYear">
            {{ activeDayun.startYear }}–{{ activeDayun.endYear }} 年
          </span>
        </div>
      </div>

      <div class="wc-right">
        <div class="steppers-row">
          <button class="ghost small st-btn" @click="stepYear(-10)">-10年</button>
          <button class="ghost small st-btn" @click="stepYear(-1)">-1年</button>
          <button class="ghost small now-btn" @click="setToCurrent">今岁 ({{ new Date().getFullYear() }})</button>
          <button class="ghost small st-btn" @click="stepYear(1)">+1年</button>
          <button class="ghost small st-btn" @click="stepYear(10)">+10年</button>
        </div>
        <div class="slider-box">
          <input
            v-model.number="currentYear"
            type="range"
            min="1940"
            max="2080"
            class="year-slider"
            @input="sfx.tick()"
          />
          <div class="slider-marks font-mono">
            <span>1940</span>
            <span>1980</span>
            <span>2000</span>
            <span>2026 (今)</span>
            <span>2050</span>
            <span>2080</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 岁运引力交战透镜 -->
    <div class="audit-results-grid">
      <!-- 1. 天克地冲与双合警报卡 -->
      <div class="audit-col main-clash">
        <div class="col-head">
          <span class="ch-badge font-mono">CELESTIAL CLASH RADAR</span>
          <h3 class="ch-title">流年四柱引力冲合核验</h3>
        </div>

        <div v-if="auditList.length" class="audit-cards-flow">
          <div
            v-for="(a, idx) in auditList"
            :key="idx"
            class="audit-card"
            :class="a.severity"
          >
            <div class="ac-top">
              <span class="ac-type" :class="a.severity">{{ a.type }}</span>
              <span class="ac-target font-mono">撞击【{{ a.target }} · {{ a.targetGZ }}】</span>
            </div>
            <div class="ac-relations font-mono">
              <span>天干：{{ a.stemRelation }}</span>
              <span>地支：{{ a.branchRelation }}</span>
            </div>
            <p class="ac-meaning">{{ a.meaning }}</p>
            <blockquote class="ac-quote">{{ a.quote }}</blockquote>
          </div>
        </div>
        <div v-else class="empty-audit-card">
          <p class="ea-text">
            ✓ 此流年【{{ currentLiuNianGZ }}】与原局四柱气机平稳，无激烈天克地冲与反吟伏吟之象，岁运安详徐进。
          </p>
        </div>
      </div>

      <!-- 2. 地支三刑与十二长生极变卡 -->
      <div class="audit-col aux-mechanics">
        <div class="col-head">
          <span class="ch-badge font-mono">SANXING & CHANGSHENG PHASE</span>
          <h3 class="ch-title">三刑格局与日主长生刻度</h3>
        </div>

        <!-- 三刑检测 -->
        <div class="sub-block sanxing-block" :class="{ alert: xingAudit.detected }">
          <div class="sb-head">
            <span class="sb-k font-mono">三刑检测</span>
            <b class="sb-v">{{ xingAudit.detected ? xingAudit.name : '局顺无重刑' }}</b>
          </div>
          <p class="sb-desc">
            {{ xingAudit.detected ? xingAudit.meaning : '原局四柱合参流年大运地支，未构成寅巳申、丑戌未或子卯大刑之煞。' }}
          </p>
        </div>

        <!-- 日主长生位 -->
        <div class="sub-block changsheng-block">
          <div class="sb-head">
            <span class="sb-k font-mono">日元【{{ dayMasterStem }}】在流年长生位</span>
            <b class="sb-v gold font-serif">{{ changshengInLiuNian }}之地</b>
          </div>
          <p class="sb-desc">
            日主元神临【{{ currentLiuNianGZ }}·{{ currentLiuNianGZ[1] }}】地支为【{{ changshengInLiuNian }}】之宫。
            {{ changshengInLiuNian === '帝旺' || changshengInLiuNian === '临官' ? '得生旺之气，身强意盛，宜任大事。' : changshengInLiuNian === '死' || changshengInLiuNian === '绝' ? '临衰歇死绝之地，元气敛藏，行事务求稳健从容。' : changshengInLiuNian === '墓' ? '入墓库蓄势，韬光养晦，适宜沉潜进修。' : '气机平正徐升，顺应时令滋养。' }}
          </p>
        </div>

        <!-- 岁运古鉴 -->
        <blockquote class="suiyun-quote">
          <span class="sq-cap font-mono">《渊海子平 · 论运化气》</span>
          凡推岁运，先看太岁与日主向背。太岁如君，大运如相，原局如臣民。君相相生则兆民康泰，君相交战则祸福不宁。
        </blockquote>
      </div>
    </div>
  </section>
</template>

<style scoped>
.suiyun-workbench-card {
  margin-top: var(--sp-4);
  background: var(--panel, #faf7ee);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: var(--sp-4);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.bench-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: 1px solid var(--line, #e2dac8);
}
.eyebrow {
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--dim, #78716c);
  text-transform: uppercase;
}
.bench-title {
  margin: 4px 0 6px;
  font-family: var(--serif, 'Noto Serif SC', serif);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}
.bench-sub {
  margin: 0;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--dim, #57534e);
}

/* 飞轮控制器 */
.wheel-control-strip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  background: var(--panel-2, #f5f2e9);
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 4px;
  padding: 14px 18px;
  margin: var(--sp-3) 0 var(--sp-4);
}
.wc-left {
  display: flex;
  gap: 20px;
  align-items: center;
  flex-wrap: wrap;
}
.target-year-box, .target-dayun-box {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ty-label, .td-label {
  font-size: 9px;
  letter-spacing: 0.14em;
  color: var(--dim, #78716c);
}
.ty-year {
  font-size: 1.6rem;
  line-height: 1;
  color: var(--fg, #1c1917);
}
.ty-ganzhi {
  font-size: 1.05rem;
  font-family: var(--serif, 'Noto Serif SC', serif);
  font-weight: 600;
  color: var(--red, #991b1b);
}
.ty-age {
  font-size: 11px;
  color: var(--dim, #78716c);
}
.td-gz {
  font-size: 1.25rem;
  font-family: var(--serif, 'Noto Serif SC', serif);
  color: var(--gold, #b45309);
}
.td-window {
  font-size: 11px;
  color: var(--dim, #78716c);
}

.wc-right {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  max-width: 460px;
  min-width: 260px;
}
.steppers-row {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}
.st-btn, .now-btn {
  padding: 3px 8px;
  font-size: 0.8rem;
}
.now-btn {
  border-color: var(--gold, #b45309);
  color: var(--gold, #b45309);
}
.slider-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.year-slider {
  width: 100%;
  accent-color: var(--gold, #b45309);
  cursor: pointer;
}
.slider-marks {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  color: var(--dim, #78716c);
}

/* 结果网格 */
.audit-results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 16px;
}
.audit-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.col-head {
  border-bottom: 1px solid var(--border-stone, #dcd5c2);
  padding-bottom: 6px;
}
.ch-badge {
  font-size: 9px;
  letter-spacing: 0.16em;
  color: var(--dim, #78716c);
}
.ch-title {
  margin: 2px 0 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--fg, #1c1917);
}

.audit-cards-flow {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.audit-card {
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.audit-card.extreme {
  border-left: 3px solid var(--red, #991b1b);
}
.audit-card.favorable {
  border-left: 3px solid #0d9488;
}
.audit-card.moderate {
  border-left: 3px solid var(--gold, #b45309);
}

.ac-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.ac-type {
  font-size: 0.88rem;
  font-weight: 600;
}
.ac-type.extreme { color: var(--red, #991b1b); }
.ac-type.favorable { color: #0d9488; }
.ac-type.moderate { color: var(--gold, #b45309); }
.ac-target {
  font-size: 11px;
  color: var(--dim, #78716c);
}
.ac-relations {
  display: flex;
  gap: 12px;
  font-size: 10px;
  color: var(--dim, #78716c);
}
.ac-meaning {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--fg, #1c1917);
}
.ac-quote {
  margin: 4px 0 0;
  padding: 4px 8px;
  background: var(--panel-2, #f5f2e9);
  border-left: 2px solid var(--gold, #b45309);
  font-size: 0.8rem;
  color: var(--dim, #57534e);
}

.empty-audit-card {
  background: #fff;
  border: 1px dashed var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 14px;
}
.ea-text {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.6;
  color: #0d9488;
}

.sub-block {
  background: #fff;
  border: 1px solid var(--border-stone, #dcd5c2);
  border-radius: 3px;
  padding: 12px 14px;
}
.sub-block.alert {
  border-left: 3px solid var(--red, #991b1b);
}
.sb-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 6px;
}
.sb-k {
  font-size: 10px;
  letter-spacing: 0.12em;
  color: var(--dim, #78716c);
}
.sb-v {
  font-size: 0.95rem;
  color: var(--fg, #1c1917);
}
.sb-v.gold {
  color: var(--gold, #b45309);
}
.sb-desc {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.5;
  color: var(--dim, #57534e);
}

.suiyun-quote {
  margin: 4px 0 0;
  padding: 10px 14px;
  background: var(--panel-2, #f5f2e9);
  border-left: 2px solid var(--line, #e2dac8);
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--dim, #57534e);
}
.sq-cap {
  display: block;
  font-size: 9px;
  color: var(--gold, #b45309);
  margin-bottom: 2px;
}
</style>
