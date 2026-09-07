<script setup lang="ts">
/**
 * 朱墨印鉴切页转场 (TransitionVeil) · v3「朱墨刻本」专属
 * ===================================================
 * 路由切换时，仿古籍翻册与藏书家鉴藏钤印：
 * 纸面上瞬现一枚温润的宋刻朱砂方印（根据不同卷册显现对应篆字），
 * 伴随极微弱的朱砂印泥飞溅与金石印声，自然融入新页纸面。
 * 纯视觉背景呈现，零阻塞（pointer-events: none），尊重减少动效偏好。
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { sfx } from '../lib/sfx'

interface SealParticle {
  id: number
  x: number
  y: number
  size: number
  color: string
}

const route = useRoute()
const active = ref(false)
const particles = ref<SealParticle[]>([])
let closeTimer: number | null = null

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 根据路由分配古典印章款识
const sealInfo = computed(() => {
  const p = route.path
  if (p === '/') return { top: '天机', btm: '神藏', cap: '山门' }
  if (p.startsWith('/chart') || p.startsWith('/ziwei')) return { top: '天工', btm: '知命', cap: '排盘' }
  if (p === '/liuyao' || p === '/meihua' || p === '/yanyi') return { top: '通玄', btm: '演易', cap: '推易' }
  if (p === '/daily' || p === '/almanac' || p === '/xiaoliuren' || p === '/jiaobei') return { top: '知微', btm: '察兆', cap: '速占' }
  if (p === '/wuxing' || p === '/map' || p === '/sages' || p === '/memory') return { top: '步虚', btm: '游历', cap: '巡礼' }
  if (p === '/story' || p === '/classics' || p === '/geju' || p === '/rules' || p === '/cases') return { top: '文心', btm: '典藏', cap: '典籍' }
  return { top: '天机', btm: '宝印', cap: '客舍' }
})

function triggerSeal(): void {
  if (reducedMotion) return
  active.value = true

  // 释放 8~12 颗微小朱砂印泥微粒
  const count = 10
  const pts: SealParticle[] = []
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
    const dist = 32 + Math.random() * 36
    pts.push({
      id: i,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      size: 1.5 + Math.random() * 2,
      color: Math.random() > 0.25 ? 'var(--vermilion, #b83b26)' : 'var(--gold, #b3884d)',
    })
  }
  particles.value = pts

  // 金石钤印微声
  sfx.sealStamp(0.04)

  if (closeTimer !== null) window.clearTimeout(closeTimer)
  closeTimer = window.setTimeout(() => {
    active.value = false
    particles.value = []
  }, 380)
}

// 监听路由切换（跳过初次挂载）
let isFirstRoute = true
watch(
  () => route.path,
  () => {
    if (isFirstRoute) {
      isFirstRoute = false
      return
    }
    triggerSeal()
  },
)

onBeforeUnmount(() => {
  if (closeTimer !== null) window.clearTimeout(closeTimer)
})
</script>

<template>
  <transition name="seal-trans">
    <div v-if="active" class="transition-seal-veil" aria-hidden="true">
      <!-- 朱砂刻印主体 -->
      <div class="seal-mark">
        <div class="seal-border">
          <div class="seal-inner">
            <span class="seal-char">{{ sealInfo.top[0] }}</span>
            <span class="seal-char">{{ sealInfo.btm[0] }}</span>
            <span class="seal-char">{{ sealInfo.top[1] }}</span>
            <span class="seal-char">{{ sealInfo.btm[1] }}</span>
          </div>
        </div>
        <span class="seal-label">{{ sealInfo.cap }}</span>

        <!-- 朱砂微粒飞溅 -->
        <span
          v-for="p in particles"
          :key="p.id"
          class="seal-dust"
          :style="{
            '--dx': `${p.x}px`,
            '--dy': `${p.y}px`,
            '--size': `${p.size}px`,
            '--bg-color': p.color,
          }"
        ></span>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.transition-seal-veil {
  position: fixed;
  inset: 0;
  z-index: 950;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 印章外轮廓：仿古双线金石朱印 */
.seal-mark {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  transform-origin: center center;
  animation: seal-press 0.38s cubic-bezier(0.18, 0.89, 0.32, 1.15) forwards;
}

.seal-border {
  width: 66px;
  height: 66px;
  border: 2px solid var(--vermilion, #b83b26);
  padding: 2.5px;
  background: var(--bg);
  box-shadow: 0 4px 18px rgba(184, 59, 38, 0.12);
}

.seal-inner {
  width: 100%;
  height: 100%;
  border: 1px solid var(--vermilion, #b83b26);
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  justify-items: center;
  background: rgba(184, 59, 38, 0.04);
}

.seal-char {
  font-family: var(--font-serif, "Songti SC", "SimSun", serif);
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--vermilion, #b83b26);
  line-height: 1;
  user-select: none;
  letter-spacing: -0.05em;
}

.seal-label {
  font-family: var(--font-serif, "Songti SC", "SimSun", serif);
  font-size: 0.68rem;
  color: var(--vermilion, #b83b26);
  letter-spacing: 0.16em;
  opacity: 0.85;
}

/* 朱砂碎末散落 */
.seal-dust {
  position: absolute;
  top: 33px;
  left: 33px;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: var(--bg-color);
  pointer-events: none;
  animation: dust-scatter 0.38s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes seal-press {
  0% {
    opacity: 0;
    transform: scale(1.22) rotate(-3deg);
  }
  30% {
    opacity: 0.98;
    transform: scale(0.96) rotate(0deg);
  }
  65% {
    opacity: 0.92;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0.98);
  }
}

@keyframes dust-scatter {
  0% {
    opacity: 0.9;
    transform: translate(0, 0) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(var(--dx), var(--dy)) scale(0.3);
  }
}

/* 过渡淡化 */
.seal-trans-enter-active {
  transition: opacity 0.08s ease-out;
}
.seal-trans-leave-active {
  transition: opacity 0.2s ease-in;
}
.seal-trans-enter-from,
.seal-trans-leave-to {
  opacity: 0;
}
</style>
