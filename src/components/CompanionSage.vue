<script setup lang="ts">
/**
 * 当值道长 · 伴读掌案 (CompanionSage.vue)
 * =====================================
 * v3「朱墨刻本」版：
 *   - 告别悬浮胶囊与霓虹糖精，安坐于「宋刻木座台」之上
 *   - 随路由自动更替当值道长（排盘时丹霞掌盘、司星时星阑点灯、藏经时云笈捧册）
 *   - 调色板与六套纸墨主题严格同频（THEME_SPRITE_PALS 动态赋色）
 *   - 交互：轻叩搭话、姿态切换（立/坐）、一键收束为朱印角标（localStorage 记忆）
 *   - 全局事件总线：响应 'sage-say' 广播，在关键断语与纳吉时刻开口点题
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { buildTaoessHd, HD_W, HD_H, TAOESSES, TAO_TIPS } from '../data/sageSprite'
import type { TaoessDef } from '../data/sageSprite'
import { themeId, THEME_SPRITE_PALS } from '../data/themes'
import { sfx } from '../lib/sfx'

const route = useRoute()

/* 路由与当值道长映射 */
const ROUTE_SAGE_MAP: Record<string, string> = {
  '/': 'qingxuan',
  '/chart': 'danxia',
  '/ziwei': 'xinglan',
  '/wuxing': 'suwen',
  '/classics': 'yunji',
  '/geju': 'shuanghua',
  '/rules': 'shouzhuo',
  '/cases': 'shiyi',
  '/liuyao': 'lingshi',
  '/daily': 'meixue',
  '/oracle': 'meixue',
  '/xiaoliuren': 'lingshi',
  '/jiaobei': 'lingshi',
  '/meihua': 'danxia',
  '/qimen': 'danxia',
  '/shuzi': 'danxia',
  '/almanac': 'meixue',
  '/map': 'qingxuan',
  '/story': 'qingxuan',
  '/yanyi': 'qingxuan',
  '/memory': 'qingxuan',
  '/sages': 'qingxuan',
}

const activeSageId = ref('qingxuan')
const stance = ref<'stand' | 'sit'>('stand')
const frame = ref<'a' | 'b'>('a')
const collapsed = ref(false)

const currentDef = computed<TaoessDef>(() => TAOESSES[activeSageId.value] ?? TAOESSES.qingxuan!)
const currentPal = computed(() => THEME_SPRITE_PALS[themeId.value] ?? THEME_SPRITE_PALS.xuan!)

const spritePixels = computed(() =>
  buildTaoessHd(activeSageId.value, currentPal.value, stance.value, frame.value),
)

/* 对话气泡状态机 */
const bubbleOpen = ref(false)
const fullMessage = ref('')
const typedMessage = ref('')
const isTyping = ref(false)
let typingInterval: number | null = null
let autoCloseTimer: number | null = null
let frameTimer: number | null = null

function updateSageByRoute(path: string): void {
  const targetId = ROUTE_SAGE_MAP[path] || 'qingxuan'
  if (targetId !== activeSageId.value) {
    activeSageId.value = targetId
  }
}

watch(
  () => route.path,
  (newPath) => {
    updateSageByRoute(newPath)
  },
  { immediate: true },
)

function speak(text: string, durationMs = 6000): void {
  if (collapsed.value) return
  if (autoCloseTimer !== null) window.clearTimeout(autoCloseTimer)
  if (typingInterval !== null) window.clearInterval(typingInterval)

  fullMessage.value = text
  typedMessage.value = ''
  isTyping.value = true
  bubbleOpen.value = true

  let idx = 0
  typingInterval = window.setInterval(() => {
    if (idx < text.length) {
      typedMessage.value += text[idx]
      idx++
      if (idx % 3 === 0) sfx.tick()
    } else {
      isTyping.value = false
      if (typingInterval !== null) {
        window.clearInterval(typingInterval)
        typingInterval = null
      }
      autoCloseTimer = window.setTimeout(() => {
        bubbleOpen.value = false
      }, durationMs)
    }
  }, 38)
}

function onSageClick(): void {
  sfx.knock()
  const tips = TAO_TIPS[activeSageId.value] || []
  const candidates = [currentDef.value.hello, ...tips]
  const randomTip = candidates[Math.floor(Math.random() * candidates.length)]!
  speak(randomTip)
}

function toggleStance(): void {
  stance.value = stance.value === 'stand' ? 'sit' : 'stand'
  sfx.toggle()
}

function toggleCollapse(): void {
  collapsed.value = !collapsed.value
  bubbleOpen.value = false
  try {
    localStorage.setItem('bs-companion-collapsed', collapsed.value ? '1' : '0')
  } catch { /* noop */ }
  sfx.pop()
}

function closeBubble(): void {
  bubbleOpen.value = false
  if (autoCloseTimer !== null) window.clearTimeout(autoCloseTimer)
  if (typingInterval !== null) window.clearInterval(typingInterval)
  sfx.blip()
}

function onGlobalSageSay(e: Event): void {
  const detail = (e as CustomEvent<string>).detail
  if (typeof detail === 'string' && detail.trim()) {
    if (collapsed.value) collapsed.value = false
    speak(detail.trim())
  }
}

onMounted(() => {
  try {
    if (localStorage.getItem('bs-companion-collapsed') === '1') {
      collapsed.value = true
    }
  } catch { /* noop */ }

  // 680ms 双帧微呼吸，切后台自动暂停
  frameTimer = window.setInterval(() => {
    if (document.hidden) return
    frame.value = frame.value === 'a' ? 'b' : 'a'
  }, 680)

  window.addEventListener('sage-say', onGlobalSageSay)

  // 初入山门 1.6 秒后轻声招呼
  if (!collapsed.value) {
    window.setTimeout(() => {
      speak(currentDef.value.hello, 5000)
    }, 1600)
  }
})

onBeforeUnmount(() => {
  if (typingInterval !== null) window.clearInterval(typingInterval)
  if (autoCloseTimer !== null) window.clearTimeout(autoCloseTimer)
  if (frameTimer !== null) window.clearInterval(frameTimer)
  window.removeEventListener('sage-say', onGlobalSageSay)
})
</script>

<template>
  <aside class="companion-wrap" :class="{ 'is-collapsed': collapsed }">
    <!-- 折叠态：化为右下角精致小方印 -->
    <button
      v-if="collapsed"
      class="collapsed-seal"
      title="恭请当值道长"
      aria-label="恭请当值道长"
      @click="toggleCollapse"
    >
      <span class="seal-char">道</span>
      <span class="seal-sub">{{ currentDef.nameCn }}</span>
    </button>

    <!-- 展开态：木座台 + 像素道长 + 典籍签条对话泡 -->
    <div v-else class="companion-body">
      <!-- 典籍批注签条式对话泡 -->
      <transition name="bubble-pop">
        <div v-if="bubbleOpen" class="speech-slip" role="status" aria-live="polite">
          <div class="slip-header">
            <span class="slip-seal">{{ currentDef.nameCn[0] }}</span>
            <span class="slip-title">{{ currentDef.nameCn }} · {{ currentDef.title }}</span>
            <button class="slip-close" title="收起此言" @click="closeBubble">✕</button>
          </div>
          <p class="slip-content">
            {{ typedMessage }}
            <span v-if="isTyping" class="type-caret" aria-hidden="true">▌</span>
          </p>
          <div class="slip-arrow" aria-hidden="true"></div>
        </div>
      </transition>

      <!-- 人物与木座基台 -->
      <div class="stage-pedestal">
        <!-- 迷你操作栏：收起 / 切换立坐 -->
        <div class="pedestal-actions">
          <button
            class="ped-btn"
            :title="stance === 'stand' ? '转为禅坐姿' : '转为立身姿'"
            @click.stop="toggleStance"
          >
            {{ stance === 'stand' ? '坐' : '立' }}
          </button>
          <button
            class="ped-btn"
            title="收起道长入印"
            @click.stop="toggleCollapse"
          >
            隐
          </button>
        </div>

        <!-- 像素道长本体，点击互动搭话 -->
        <button
          class="sage-figure"
          :title="`叩问 ${currentDef.nameCn}（${currentDef.title}）`"
          :aria-label="`${currentDef.nameCn} ${currentDef.title}`"
          @click="onSageClick"
        >
          <svg class="sage-svg" :viewBox="`0 0 ${HD_W} ${HD_H}`" :width="HD_W" :height="HD_H">
            <rect
              v-for="(p, i) in spritePixels"
              :key="i"
              :x="p.x"
              :y="p.y"
              width="1"
              height="1"
              :fill="p.fill"
              :opacity="p.op ?? 1"
            />
          </svg>
        </button>

        <!-- 宋刻木座台基底 -->
        <div class="pedestal-base">
          <div class="base-wood">
            <span class="base-grain"></span>
            <span class="base-label">{{ currentDef.nameCn }}</span>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.companion-wrap {
  position: fixed;
  right: 22px;
  bottom: 18px;
  z-index: 120;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  pointer-events: none;
  user-select: none;
}

/* 折叠态：朱砂方印 */
.collapsed-seal {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: var(--panel);
  border: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
  color: var(--gold);
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
  transition: all var(--dur-fast) var(--ease-out);
}
.collapsed-seal:hover {
  background: var(--gold);
  color: var(--on-accent);
  transform: translateY(-2px);
}
.seal-char {
  font-family: var(--display);
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1;
}
.seal-sub {
  font-size: 0.62rem;
  line-height: 1;
  margin-top: 2px;
  opacity: 0.85;
}

/* 展开态主体 */
.companion-body {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

/* 典籍签条式对话泡 */
.speech-slip {
  position: relative;
  max-width: 260px;
  min-width: 180px;
  background: var(--paper, #f7f4ec);
  border: var(--rule-mid) solid var(--fg);
  border-radius: var(--r-sm);
  padding: 10px 12px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22);
  margin-right: 6px;
}

.slip-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 6px;
  border-bottom: var(--rule-hair) dashed var(--line);
  margin-bottom: 6px;
}

.slip-seal {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 0.72rem;
  font-weight: 700;
  border-radius: 2px;
}

.slip-title {
  flex: 1;
  font-family: var(--display);
  font-size: 0.82rem;
  color: var(--gold);
  font-weight: 700;
  letter-spacing: 0.04em;
}

.slip-close {
  background: none;
  border: none;
  color: var(--dim);
  font-size: 0.8rem;
  cursor: pointer;
  padding: 0 2px;
  line-height: 1;
}
.slip-close:hover {
  color: var(--fg);
}

.slip-content {
  margin: 0;
  font-family: var(--display);
  font-size: 0.88rem;
  line-height: var(--lh-loose);
  color: var(--fg);
  min-height: 1.8em;
  letter-spacing: 0.02em;
}

.type-caret {
  display: inline-block;
  color: var(--gold);
  animation: caret-flash 0.8s steps(1) infinite;
  margin-left: 2px;
}

@keyframes caret-flash {
  50% { opacity: 0; }
}

.slip-arrow {
  position: absolute;
  bottom: -7px;
  right: 28px;
  width: 10px;
  height: 10px;
  background: var(--paper, #f7f4ec);
  border-right: var(--rule-mid) solid var(--fg);
  border-bottom: var(--rule-mid) solid var(--fg);
  transform: rotate(45deg);
}

/* 木座台组 */
.stage-pedestal {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.pedestal-actions {
  position: absolute;
  top: 6px;
  left: -22px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  opacity: 0;
  transform: translateX(4px);
  transition: all var(--dur-fast) var(--ease-out);
}
.stage-pedestal:hover .pedestal-actions {
  opacity: 1;
  transform: translateX(0);
}

.ped-btn {
  width: 22px;
  height: 22px;
  border-radius: var(--r-sm);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  color: var(--dim);
  font-size: 0.72rem;
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: all var(--dur-fast) var(--ease-out);
}
.ped-btn:hover {
  border-color: var(--gold);
  color: var(--gold);
}

/* 人物按钮 */
.sage-figure {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  display: block;
  transform-origin: 50% 90%;
  transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
  margin-bottom: -5px;
  z-index: 2;
}
.sage-figure:hover {
  transform: scale(1.08);
}
.sage-figure:active {
  transform: scale(0.96);
}

.sage-svg {
  display: block;
  width: 72px;
  height: auto;
  image-rendering: pixelated;
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.16));
}

/* 木座台底座 */
.pedestal-base {
  width: 82px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.base-wood {
  position: relative;
  width: 100%;
  padding: 3px 0;
  background: var(--panel);
  border: var(--rule-mid) solid var(--fg);
  border-top: var(--rule-hair) solid var(--gold);
  border-radius: var(--r-sm);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
  display: flex;
  justify-content: center;
  align-items: center;
}

.base-label {
  font-family: var(--display);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--fg);
  padding-left: 0.14em;
}

/* 对话泡过渡动效 */
.bubble-pop-enter-active,
.bubble-pop-leave-active {
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.bubble-pop-enter-from {
  opacity: 0;
  transform: translateY(8px) scale(0.92);
}
.bubble-pop-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

@media (max-width: 640px) {
  .companion-wrap {
    right: 12px;
    bottom: 12px;
  }
  .sage-svg {
    width: 60px;
  }
  .base-wood {
    width: 70px;
  }
  .speech-slip {
    max-width: 210px;
    font-size: 0.82rem;
  }
}
</style>
