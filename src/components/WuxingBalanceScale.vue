<template>
  <div class="wuxing-balance-scale" aria-label="子平五行气机动态天平台">
    <!-- 标头横额 -->
    <div class="scale-header">
      <div class="sh-left">
        <span class="scale-badge">子平正法</span>
        <h3 class="scale-title">五行气机天平 · 病药补泻沙盘</h3>
      </div>
      <div class="sh-right">
        <span class="scale-sub">日主天元【{{ dayMasterStem }}】（{{ dayMasterEle }}）</span>
        <button class="scale-reset-btn" @click="resetTokens" title="重置筹码回到原局">
          重置原局
        </button>
      </div>
    </div>

    <p class="scale-intro">
      《滴天髓》云：“命贵中和，偏枯终于有损；理求平正，病药两停为奇。”
      左盘纳【生扶党·印比】，右盘纳【克泄党·食伤财官】。点击下方五行筹码投入天平，实测行运岁气对原局格局的生克逆顺：
    </p>

    <!-- 天平 2D/3D 微物理结构展示区 -->
    <div class="scale-stage">
      <!-- 支架与天梁 -->
      <svg class="scale-svg" viewBox="0 0 460 210" role="img" aria-label="动态天平秤架构">
        <!-- 立柱与底座 -->
        <rect x="226" y="28" width="8" height="152" rx="2" fill="var(--fg, #3e3428)" />
        <path d="M 200 180 L 260 180 L 250 170 L 210 170 Z" fill="var(--fg, #3e3428)" />
        <circle cx="230" cy="28" r="7" fill="#b8860b" stroke="var(--fg, #3e3428)" stroke-width="2" />

        <!-- 顶端刻度盘与指针 (跟随 tiltAngle 摆动) -->
        <path d="M 205 18 A 25 25 0 0 1 255 18" fill="none" stroke="rgba(62,52,40,0.3)" stroke-width="2" />
        <line x1="230" y1="10" x2="230" y2="18" stroke="#b8362b" stroke-width="1.5" />
        <line
          x1="230" y1="28"
          :x2="230 + Math.sin(-currentTilt * Math.PI / 180) * 22"
          :y2="28 - Math.cos(-currentTilt * Math.PI / 180) * 22"
          stroke="#b8362b"
          stroke-width="2"
          stroke-linecap="round"
        />

        <!-- 横梁 (围绕 (230, 28) 旋转) -->
        <g :transform="`rotate(${currentTilt}, 230, 28)`" style="transition: transform 0.08s linear;">
          <!-- 铜横梁 -->
          <line x1="60" y1="28" x2="400" y2="28" stroke="#8a6528" stroke-width="5" stroke-linecap="round" />
          <line x1="60" y1="28" x2="400" y2="28" stroke="#d4af37" stroke-width="2" stroke-linecap="round" />
          <circle cx="65" cy="28" r="4" fill="#b8860b" />
          <circle cx="395" cy="28" r="4" fill="#b8860b" />
          <circle cx="230" cy="28" r="3" fill="#8c2d19" />

          <!-- 左挂绳与托盘 (比劫印绶) -->
          <line x1="65" y1="28" x2="35" y2="120" stroke="rgba(62,52,40,0.5)" stroke-width="1.2" />
          <line x1="65" y1="28" x2="95" y2="120" stroke="rgba(62,52,40,0.5)" stroke-width="1.2" />
          <ellipse cx="65" cy="120" rx="36" ry="8" fill="rgba(184,134,11,0.2)" stroke="#8a6528" stroke-width="2" />

          <!-- 右挂绳与托盘 (食伤财官) -->
          <line x1="395" y1="28" x2="365" y2="120" stroke="rgba(62,52,40,0.5)" stroke-width="1.2" />
          <line x1="395" y1="28" x2="425" y2="120" stroke="rgba(62,52,40,0.5)" stroke-width="1.2" />
          <ellipse cx="395" cy="120" rx="36" ry="8" fill="rgba(184,134,11,0.2)" stroke="#8a6528" stroke-width="2" />
        </g>
      </svg>

      <!-- 盘中砝码堆叠与数值浮板 -->
      <div class="pans-overlay">
        <!-- 左盘：生扶党 -->
        <div class="pan-card left-pan">
          <div class="pc-tag">生扶党 (印绶·比劫)</div>
          <div class="pc-weight font-mono font-bold">{{ leftWeight.toFixed(1) }} 钧</div>
          <div class="pc-tokens">
            <span v-for="(cnt, ele) in leftPartyEles" :key="ele" class="ele-pill" :class="`ele-${ele}`">
              {{ ele }}×{{ cnt }}
            </span>
          </div>
        </div>

        <!-- 中间：中和度仪表 -->
        <div class="center-gauge">
          <span class="cg-label">天平态势</span>
          <span class="cg-status font-bold" :class="statusClass">{{ balanceStatusText }}</span>
          <span class="cg-tilt font-mono">倾角 {{ Math.abs(currentTilt).toFixed(1) }}°</span>
        </div>

        <!-- 右盘：克泄党 -->
        <div class="pan-card right-pan">
          <div class="pc-tag">克泄党 (食伤·财官)</div>
          <div class="pc-weight font-mono font-bold">{{ rightWeight.toFixed(1) }} 钧</div>
          <div class="pc-tokens">
            <span v-for="(cnt, ele) in rightPartyEles" :key="ele" class="ele-pill" :class="`ele-${ele}`">
              {{ ele }}×{{ cnt }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 五行筹码操作台：点击投掷试探 -->
    <div class="token-bench">
      <div class="tb-title">
        <span>投掷五行筹码（模拟流年运势介入）:</span>
        <span class="tb-tip">点击筹码投掷入盘，长按或右键减去</span>
      </div>
      <div class="tokens-list">
        <button
          v-for="e in (['木', '火', '土', '金', '水'] as const)"
          :key="e"
          class="token-btn"
          :class="`btn-${e}`"
          @click="addToken(e)"
          @contextmenu.prevent="removeToken(e)"
        >
          <span class="token-char">{{ e }}</span>
          <span class="token-party">
            {{ isSelfParty(e) ? '生我同我' : '克我泄我' }}
          </span>
          <span v-if="addedTokens[e] > 0" class="token-count font-mono">+{{ addedTokens[e] }}</span>
        </button>
      </div>
    </div>

    <!-- 实时命学病药断语输出卡 -->
    <div class="verdict-card">
      <div class="vc-head">
        <div class="vc-badge">推衍断语</div>
        <div class="vc-source">《子平真诠评注》·《滴天髓征验》</div>
      </div>
      <p class="vc-body">{{ dynamicVerdict }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { sfx } from '../lib/sfx'
import type { Element } from '../lib/constants'
import { SHENG, KEME, WOKE, YIN } from '../lib/constants'

const props = withDefaults(
  defineProps<{
    initialCounts?: Record<Element, number>
    dayMasterStem?: string
    dayMasterEle?: Element
  }>(),
  {
    initialCounts: () => ({ 木: 2, 火: 2, 土: 1, 金: 1, 水: 2 }),
    dayMasterStem: '甲',
    dayMasterEle: '木',
  },
)

const addedTokens = ref<Record<Element, number>>({
  木: 0,
  火: 0,
  土: 0,
  金: 0,
  水: 0,
})

// 生扶党（同我者为比劫，生我者为印星）
function isSelfParty(e: Element): boolean {
  const dm = props.dayMasterEle
  return e === dm || YIN[dm] === e
}

// 实际各行气数 = 原局 + 投掷
const effectiveCounts = computed<Record<Element, number>>(() => {
  const res: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  const keys: Element[] = ['木', '火', '土', '金', '水']
  keys.forEach((k) => {
    res[k] = (props.initialCounts[k] || 0) + addedTokens.value[k]
  })
  return res
})

// 左盘重量：生扶党总和（印比）
const leftWeight = computed(() => {
  const dm = props.dayMasterEle
  const yinEle = YIN[dm]
  return effectiveCounts.value[dm] + effectiveCounts.value[yinEle] * 1.1
})

// 右盘重量：克泄党总和（食伤、财星、官杀）
const rightWeight = computed(() => {
  const dm = props.dayMasterEle
  const shengEle = SHENG[dm] // 食伤
  const keEle = WOKE[dm] // 财星
  const kemeEle = KEME[dm] // 官杀
  return (
    effectiveCounts.value[shengEle] * 0.95 +
    effectiveCounts.value[keEle] * 1.0 +
    effectiveCounts.value[kemeEle] * 1.15
  )
})

const leftPartyEles = computed(() => {
  const dm = props.dayMasterEle
  const yinEle = YIN[dm]
  return {
    [dm]: effectiveCounts.value[dm],
    [yinEle]: effectiveCounts.value[yinEle],
  }
})

const rightPartyEles = computed(() => {
  const dm = props.dayMasterEle
  return {
    [SHENG[dm]]: effectiveCounts.value[SHENG[dm]],
    [WOKE[dm]]: effectiveCounts.value[WOKE[dm]],
    [KEME[dm]]: effectiveCounts.value[KEME[dm]],
  }
})

// 目标倾角 (-18° 到 +18°，负数左沉身旺，正数右沉身弱)
const targetTilt = computed(() => {
  const diff = rightWeight.value - leftWeight.value
  // diff > 0 异党重，右盘沉，顺时针倾斜；diff < 0 同党重，左盘沉
  const maxDiff = 8
  const ratio = Math.min(1, Math.max(-1, diff / maxDiff))
  return ratio * 15
})

// 阻尼弹簧摆动微物理
const currentTilt = ref(0)
let tiltVelocity = 0
let animFrame = 0

function updateSpringPhysics(): void {
  const target = targetTilt.value
  const tension = 0.08
  const damping = 0.82

  const force = (target - currentTilt.value) * tension
  tiltVelocity += force
  tiltVelocity *= damping
  currentTilt.value += tiltVelocity

  animFrame = requestAnimationFrame(updateSpringPhysics)
}

onMounted(() => {
  currentTilt.value = targetTilt.value
  animFrame = requestAnimationFrame(updateSpringPhysics)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animFrame)
})

function addToken(e: Element): void {
  addedTokens.value[e]++
  sfx.stoneClack(0.09)
  // 施加一次微外力振颤
  tiltVelocity += isSelfParty(e) ? -3.5 : 3.5
}

function removeToken(e: Element): void {
  if (addedTokens.value[e] > 0) {
    addedTokens.value[e]--
    sfx.blip()
    tiltVelocity += isSelfParty(e) ? 2.5 : -2.5
  }
}

function resetTokens(): void {
  addedTokens.value = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  sfx.toggle()
  tiltVelocity = 4.0
}

const balanceStatusText = computed(() => {
  const t = targetTilt.value
  if (Math.abs(t) < 2.5) return '纯和中平 · 气机相停'
  if (t < -7) return '日主极旺 · 偏枯需泄'
  if (t < -2.5) return '身强气盛 · 喜克喜耗'
  if (t > 7) return '身弱极度 · 需印比扶'
  return '身弱气虚 · 宜生宜护'
})

const statusClass = computed(() => {
  const t = targetTilt.value
  if (Math.abs(t) < 2.5) return 'text-teal'
  if (Math.abs(t) > 7) return 'text-red'
  return 'text-amber'
})

// 动态子平病药断语
const dynamicVerdict = computed(() => {
  const dm = props.dayMasterEle
  const left = leftWeight.value
  const right = rightWeight.value
  const hasAdded = Object.values(addedTokens.value).some((v) => v > 0)

  let prefix = hasAdded ? '【筹码推衍变局】：' : '【原局气象定性】：'

  if (Math.abs(left - right) < 1.0) {
    return `${prefix}两气均平，病药相停。《子平真诠》云：“中和纯粹，福禄绵长。”日元【${props.dayMasterStem}】得令得气不偏不倚，行财官食伤之运皆能胜任发越。`
  }

  if (left > right) {
    const dominant = effectiveCounts.value[dm] > effectiveCounts.value[YIN[dm]] ? '比劫' : '印绶'
    const medicine = SHENG[dm]
    return `${prefix}同党力强，日主偏旺，气机结聚于【${dominant}】。古籍断曰：“身旺无依，宜以食伤泄秀。”当行【${medicine}】之岁方，吐露英华，方能显发功名声誉。`
  } else {
    const pressure = WOKE[dm]
    const medicine = YIN[dm]
    return `${prefix}克泄太重，日主见弱，财官【${pressure}】之党相迫。经云：“衰者宜扶，弱者宜生。”最喜【${medicine}】之气润局护根，方能任财任官，转弱为安。`
  }
})
</script>

<style scoped>
.wuxing-balance-scale {
  background: var(--panel-2, #fbf9f4);
  border: 1px solid var(--line, rgba(43, 38, 31, 0.18));
  border-radius: var(--r-sm, 6px);
  padding: 16px;
  margin: 14px 0;
  font-family: var(--serif, serif);
  color: var(--fg, #2b261f);
  box-shadow: 0 4px 14px rgba(43, 38, 31, 0.05);
}

.scale-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px dashed var(--line, rgba(43, 38, 31, 0.15));
  padding-bottom: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
  gap: 8px;
}

.sh-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.scale-badge {
  font-size: 11px;
  padding: 2px 6px;
  background: #8c2d19;
  color: #fff;
  border-radius: 2px;
  letter-spacing: 0.06em;
}

.scale-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.sh-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.scale-sub {
  font-size: 12px;
  color: var(--dim, #6e6557);
}

.scale-reset-btn {
  font-size: 11px;
  padding: 2px 8px;
  background: transparent;
  border: 1px solid var(--line, rgba(43, 38, 31, 0.2));
  border-radius: 3px;
  color: var(--dim, #6e6557);
  cursor: pointer;
  transition: all 0.15s;
}
.scale-reset-btn:hover {
  background: rgba(140, 45, 25, 0.08);
  color: #8c2d19;
  border-color: #8c2d19;
}

.scale-intro {
  font-size: 12px;
  line-height: 1.6;
  color: var(--dim, #555);
  margin: 0 0 12px;
}

.scale-stage {
  position: relative;
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  overflow: hidden;
}

.scale-svg {
  width: 100%;
  height: auto;
  display: block;
}

.pans-overlay {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-top: -30px;
  position: relative;
  z-index: 2;
  padding: 0 10px;
}

.pan-card {
  width: 130px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(4px);
  border: 1px solid var(--line, rgba(43, 38, 31, 0.15));
  border-radius: 4px;
  padding: 8px;
  text-align: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.pc-tag {
  font-size: 11px;
  color: var(--dim, #666);
  margin-bottom: 2px;
}

.pc-weight {
  font-size: 14px;
  color: #8c2d19;
  margin-bottom: 4px;
}

.pc-tokens {
  display: flex;
  justify-content: center;
  gap: 4px;
  flex-wrap: wrap;
}

.ele-pill {
  font-size: 10px;
  padding: 1px 4px;
  border-radius: 2px;
  background: rgba(43, 38, 31, 0.06);
  border: 1px solid rgba(43, 38, 31, 0.12);
}

.center-gauge {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 10px;
}

.cg-label {
  font-size: 11px;
  color: var(--dim, #777);
}

.cg-status {
  font-size: 13px;
  margin: 2px 0;
}
.cg-status.text-teal { color: #2e7d5a; }
.cg-status.text-amber { color: #b8860b; }
.cg-status.text-red { color: #b8362b; }

.cg-tilt {
  font-size: 10px;
  color: var(--dim, #888);
}

.token-bench {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px dashed var(--line, rgba(43, 38, 31, 0.15));
}

.tb-title {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
  flex-wrap: wrap;
  gap: 6px;
}

.tb-tip {
  font-size: 11px;
  font-weight: normal;
  color: var(--dim, #777);
}

.tokens-list {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
}

.token-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 4px;
  border-radius: 4px;
  background: var(--bg, #f4efe4);
  border: 1px solid var(--line, rgba(43, 38, 31, 0.18));
  cursor: pointer;
  transition: all 0.15s;
  position: relative;
}

.token-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.08);
}

.token-char {
  font-size: 16px;
  font-weight: bold;
}

.token-party {
  font-size: 10px;
  color: var(--dim, #666);
  margin-top: 2px;
}

.token-count {
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 10px;
  font-weight: bold;
  color: #8c2d19;
}

.btn-木 .token-char { color: #3f6b48; }
.btn-火 .token-char { color: #b8362b; }
.btn-土 .token-char { color: #8a6528; }
.btn-金 .token-char { color: #5c6470; }
.btn-水 .token-char { color: #2a5a78; }

.verdict-card {
  margin-top: 14px;
  background: var(--inset, #fff);
  border: 1px dashed var(--line, rgba(43, 38, 31, 0.2));
  border-left: 3px solid #8c2d19;
  border-radius: 3px;
  padding: 10px 12px;
}

.vc-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.vc-badge {
  font-size: 11px;
  font-weight: 600;
  color: #8c2d19;
}

.vc-source {
  font-size: 11px;
  color: var(--dim, #888);
}

.vc-body {
  margin: 0;
  font-size: 12px;
  line-height: 1.65;
  color: var(--fg, #2b261f);
}

@media (max-width: 480px) {
  .pans-overlay {
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .pan-card {
    width: 100%;
  }
}
</style>
