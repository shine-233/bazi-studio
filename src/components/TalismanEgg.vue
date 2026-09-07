<script setup lang="ts">
/**
 * 玄机彩蛋 · 丹青飞鹤与祈福真符 (v3「朱墨刻本」版)
 * ========================================
 * 触发方式：
 *   1. 键盘敲击 "tianji"
 *   2. 三叩山门方印（App.vue 顶部「天」字朱印连续点击 3 次）
 * 视觉体验：
 *   - 纯正金石水墨质感，零高亮霓虹糖精
 *   - 水墨白鹤衔朱砂，载司星道长缓掠长空
 *   - 黄宣朱砂符条飘坠，随风翻飞
 * 物性交互：
 *   - 符条可被鼠标/触屏直接抓取与点击
 *   - 点击瞬间触发「朱砂钤印」物理声效与印拓绽开
 *   - 记录善缘纳福数量，呈现专属批语
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { buildTaoessHd, HD_W, HD_H } from '../data/sageSprite'
import { sfx } from '../lib/sfx'
import { themeId, THEME_SPRITE_PALS } from '../data/themes'

interface TalismanItem {
  id: number
  text: string
  sub: string
  seal: string
  x: number
  delay: number
  dur: number
  rot: number
  sway: number
  caught: boolean
}

const BLESSINGS = [
  { text: '紫气东来', sub: '万象维新', seal: '大吉' },
  { text: '逢凶化吉', sub: '诸事咸宁', seal: '安泰' },
  { text: '长生益算', sub: '松柏长春', seal: '延年' },
  { text: '文昌开窍', sub: '学殖渊深', seal: '登科' },
  { text: '乾坤和合', sub: '阴阳调剂', seal: '保和' },
  { text: '五方招宝', sub: '岁岁丰登', seal: '丰衍' },
  { text: '身心清宁', sub: '神明自鉴', seal: '无咎' },
  { text: '元亨利贞', sub: '天道运行', seal: '至和' },
  { text: '太上太清', sub: '澄波见性', seal: '洞照' },
  { text: '祥光护佑', sub: '福泽绵长', seal: '天机' },
]

const active = ref(false)
const talismans = ref<TalismanItem[]>([])
const caughtCount = ref(0)
const lastCaughtText = ref('')
const showCatchToast = ref(false)
let toastTimer: number | null = null
let finishTimer: number | null = null
let keyBuffer = ''

const currentPal = computed(() => THEME_SPRITE_PALS[themeId.value] ?? THEME_SPRITE_PALS.xuan!)
const sagePixels = computed(() => buildTaoessHd('xinglan', currentPal.value, 'sit'))

function launch(): void {
  if (active.value) return
  active.value = true
  caughtCount.value = 0
  lastCaughtText.value = ''
  showCatchToast.value = false

  sfx.gong()
  setTimeout(() => sfx.pentatonic('gong'), 320)
  setTimeout(() => sfx.pentatonic('zhi'), 640)

  // 生成 18 道真符，均匀错落分布于屏幕各经纬
  talismans.value = Array.from({ length: 18 }, (_, i) => {
    const b = BLESSINGS[i % BLESSINGS.length]!
    return {
      id: i,
      text: b.text,
      sub: b.sub,
      seal: b.seal,
      x: 4 + (i * 5.2 + Math.random() * 3) % 92,
      delay: 0.15 + (i * 0.18) + Math.random() * 0.3,
      dur: 3.8 + Math.random() * 2.2,
      rot: (Math.random() - 0.5) * 28,
      sway: (Math.random() - 0.5) * 45,
      caught: false,
    }
  })

  if (finishTimer !== null) window.clearTimeout(finishTimer)
  finishTimer = window.setTimeout(() => {
    dismiss()
  }, 8500)
}

function catchTalisman(item: TalismanItem, e: MouseEvent | TouchEvent): void {
  if (item.caught) return
  item.caught = true
  caughtCount.value++
  lastCaughtText.value = item.text

  // 物理撞击音：朱印压纸 + 五音振鸣
  sfx.sealStamp(0.12)
  const notes: Array<'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'> = ['gong', 'shang', 'jiao', 'zhi', 'yu']
  sfx.pentatonic(notes[caughtCount.value % notes.length]!)

  // 触发全局水墨微澜（若点击坐标有效）
  const pt = 'touches' in e ? e.touches[0] : e
  if (pt) {
    window.dispatchEvent(
      new CustomEvent('ink-ripple', {
        detail: { x: pt.clientX, y: pt.clientY, cinnabar: true, radius: 46 },
      }),
    )
  }

  showCatchToast.value = true
  if (toastTimer !== null) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    showCatchToast.value = false
  }, 2200)
}

function dismiss(): void {
  active.value = false
  if (finishTimer !== null) window.clearTimeout(finishTimer)
  if (toastTimer !== null) window.clearTimeout(toastTimer)
  sfx.chime(520, 1.2, 0.03)
}

function onKey(e: KeyboardEvent): void {
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
  keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-6)
  if (keyBuffer.endsWith('tianji')) {
    keyBuffer = ''
    launch()
  }
}

function onExternalTrigger(): void {
  launch()
}

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('trigger-talisman-egg', onExternalTrigger)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('trigger-talisman-egg', onExternalTrigger)
  if (finishTimer !== null) window.clearTimeout(finishTimer)
  if (toastTimer !== null) window.clearTimeout(toastTimer)
})

defineExpose({ launch, dismiss })
</script>

<template>
  <teleport to="body">
    <transition name="egg-fade">
      <div v-if="active" class="egg-viewport" role="dialog" aria-label="丹青飞鹤与祈福真符">
        <!-- 背景幽微纸色暗幕，衬托朱砂与白羽 -->
        <div class="scrim" @click="dismiss"></div>

        <!-- 顶部善缘记数与收卷操作 -->
        <header class="egg-bar">
          <div class="bar-seal">
            <span class="seal-mark">敕</span>
            <div class="bar-info">
              <b>通感天机 · 丹青赐福</b>
              <small>轻触空中飘坠符条，亲纳朱砂印记</small>
            </div>
          </div>
          <div class="bar-actions">
            <span v-if="caughtCount > 0" class="caught-badge">
              已纳善缘 <b>{{ caughtCount }}</b> 道
            </span>
            <button class="close-btn" title="收起真符" @click="dismiss">收卷 ✕</button>
          </div>
        </header>

        <!-- 动态抓取回执横幅 -->
        <transition name="toast-slide">
          <div v-if="showCatchToast" class="bless-toast" aria-live="polite">
            <span class="toast-seal">印</span>
            <span>恭纳【<b>{{ lastCaughtText }}</b>】朱批真符，诸恶莫近，福禄随行</span>
          </div>
        </transition>

        <!-- 水墨飞鹤与司星仙长 -->
        <div class="crane-group">
          <!-- 传统水墨白鹤剪影 -->
          <svg class="crane-bird" viewBox="0 0 160 90" aria-hidden="true">
            <!-- 鹤身与修长脖颈 -->
            <path
              d="M 62 48 C 65 38, 78 28, 92 20 C 102 14, 114 10, 126 12 C 122 18, 112 24, 102 32 C 92 40, 84 52, 80 58 Z"
              fill="var(--panel-2)"
              stroke="var(--fg)"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
            <!-- 丹顶朱红 -->
            <circle cx="127" cy="11.5" r="2.8" fill="var(--gold)" />
            <!-- 长喙 -->
            <path d="M 127 12 L 152 14" stroke="var(--fg)" stroke-width="1.8" stroke-linecap="round" />
            <!-- 拍展的白羽双翼 -->
            <g class="crane-wings">
              <path
                d="M 58 45 C 50 25, 36 8, 16 2 C 28 16, 38 32, 46 48 C 50 56, 52 64, 52 72 C 40 60, 26 48, 10 38 C 22 52, 34 68, 48 76 Z"
                fill="var(--panel)"
                stroke="var(--fg)"
                stroke-width="1.5"
                stroke-linejoin="round"
              />
              <!-- 翼尖墨梢 -->
              <path d="M 16 2 C 24 10, 30 20, 36 30" stroke="var(--gold)" stroke-width="2.2" />
            </g>
            <!-- 尾羽与长足 -->
            <path d="M 52 56 L 8 72 M 52 58 L 12 79" stroke="var(--fg)" stroke-width="1.4" stroke-linecap="round" opacity="0.85" />
          </svg>

          <!-- 乘鹤道长 -->
          <div class="rider-sage">
            <svg class="sage-sprite" :viewBox="`0 0 ${HD_W} ${HD_H}`" :width="HD_W" :height="HD_H">
              <rect
                v-for="(p, i) in sagePixels"
                :key="i"
                :x="p.x"
                :y="p.y"
                width="1"
                height="1"
                :fill="p.fill"
                :opacity="p.op ?? 1"
              />
            </svg>
          </div>
        </div>

        <!-- 飘落的朱砂真符簇 -->
        <div class="talisman-sky" aria-hidden="true">
          <div
            v-for="item in talismans"
            :key="item.id"
            class="talisman-card"
            :class="{ caught: item.caught }"
            :style="{
              left: `${item.x}vw`,
              animationDelay: `${item.delay}s`,
              animationDuration: `${item.dur}s`,
              '--rot': `${item.rot}deg`,
              '--sway': `${item.sway}px`,
            }"
            @click="catchTalisman(item, $event)"
          >
            <div class="talisman-body">
              <div class="t-head">
                <span class="t-top-mark">敕令</span>
              </div>
              <div class="t-rune">
                <span class="rune-glyph">☯</span>
                <span class="rune-text">{{ item.text }}</span>
                <span class="rune-sub">{{ item.sub }}</span>
              </div>
              <div class="t-foot">
                <div class="t-stamp" :class="{ stamped: item.caught }">
                  {{ item.seal }}
                </div>
              </div>
            </div>
            <!-- 抓获盖印动画波纹 -->
            <span v-if="item.caught" class="catch-ring"></span>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped>
.egg-viewport {
  position: fixed;
  inset: 0;
  z-index: 3000;
  overflow: hidden;
  user-select: none;
}

.scrim {
  position: absolute;
  inset: 0;
  background: color-mix(in srgb, var(--bg) 75%, rgba(0, 0, 0, 0.45));
  backdrop-filter: blur(2px);
  cursor: pointer;
}

/* 顶部操作条 */
.egg-bar {
  position: absolute;
  top: 18px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 3050;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  width: min(92vw, 680px);
  padding: var(--sp-2) var(--sp-4);
  background: var(--panel);
  border: var(--rule-mid) solid var(--fg);
  border-bottom: var(--rule-hair) solid var(--gold);
  border-radius: var(--r-sm);
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.22);
}

.bar-seal {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.seal-mark {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-weight: 700;
  font-size: 1.1rem;
  border-radius: var(--r-sm);
}

.bar-info b {
  display: block;
  font-family: var(--display);
  font-size: 0.96rem;
  color: var(--fg);
  letter-spacing: 0.08em;
}

.bar-info small {
  display: block;
  font-size: 0.78rem;
  color: var(--dim);
}

.bar-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.caught-badge {
  font-family: var(--display);
  font-size: 0.85rem;
  color: var(--gold);
  padding: 3px 8px;
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  border: var(--rule-hair) solid var(--gold);
  border-radius: var(--r-sm);
}
.caught-badge b {
  font-size: 1rem;
}

.close-btn {
  padding: 4px 12px;
  background: var(--inset);
  color: var(--fg);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  font-family: var(--display);
  font-size: 0.85rem;
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.close-btn:hover {
  border-color: var(--gold);
  color: var(--gold);
}

/* 批语浮动横幅 */
.bless-toast {
  position: absolute;
  top: 78px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 3060;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-4);
  background: var(--panel);
  border: var(--rule-hair) solid var(--gold);
  border-radius: var(--r-sm);
  font-family: var(--display);
  font-size: 0.94rem;
  color: var(--fg);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
}
.toast-seal {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  background: var(--gold);
  color: var(--on-accent);
  font-size: 0.75rem;
  font-weight: 700;
  border-radius: 2px;
}
.bless-toast b {
  color: var(--gold);
  font-weight: 700;
}

/* 飞鹤编组：自左上方斜掠入天穹 */
.crane-group {
  position: absolute;
  top: 14vh;
  left: -220px;
  z-index: 3020;
  pointer-events: none;
  animation: crane-traverse 7.8s cubic-bezier(0.25, 0.1, 0.25, 1) forwards;
}

.crane-bird {
  width: 220px;
  height: auto;
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.25));
}

.crane-wings {
  transform-origin: 48px 48px;
  animation: wing-flap 0.75s ease-in-out infinite alternate;
}

@keyframes wing-flap {
  0% { transform: rotate(0deg) scaleY(1); }
  100% { transform: rotate(-14deg) scaleY(0.78); }
}

.rider-sage {
  position: absolute;
  top: -18px;
  left: 68px;
  transform: scale(0.95);
}

.sage-sprite {
  image-rendering: pixelated;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
}

@keyframes crane-traverse {
  0% {
    transform: translate(0, 0) scale(0.85);
    opacity: 0;
  }
  12% {
    opacity: 1;
  }
  50% {
    transform: translate(52vw, 4vh) scale(1);
  }
  85% {
    opacity: 1;
  }
  100% {
    transform: translate(114vw, -2vh) scale(0.9);
    opacity: 0;
  }
}

/* 飘坠符条图层 */
.talisman-sky {
  position: absolute;
  inset: 0;
  z-index: 3030;
  pointer-events: none;
}

.talisman-card {
  position: absolute;
  top: -130px;
  pointer-events: auto;
  cursor: pointer;
  animation-name: talisman-fall;
  animation-timing-function: cubic-bezier(0.35, 0.1, 0.25, 1);
  animation-fill-mode: forwards;
  transition: transform 0.15s ease-out;
}

.talisman-card:hover {
  transform: scale(1.1) rotate(0deg) !important;
  z-index: 3040;
}

.talisman-body {
  width: 78px;
  padding: 10px 6px;
  background: var(--paper, #f7f4ec);
  border: var(--rule-mid) solid var(--gold);
  outline: var(--rule-hair) solid var(--fg);
  border-radius: var(--r-sm);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
  transition: all 0.2s ease;
}

.t-head {
  border-bottom: var(--rule-hair) dashed var(--gold);
  width: 100%;
  text-align: center;
  padding-bottom: 3px;
}

.t-top-mark {
  font-family: var(--display);
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--gold);
  letter-spacing: 0.24em;
}

.t-rune {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: var(--gold);
  text-align: center;
}

.rune-glyph {
  font-size: 1.1rem;
  line-height: 1;
}

.rune-text {
  font-family: var(--display);
  font-weight: 700;
  font-size: 0.92rem;
  writing-mode: vertical-rl;
  letter-spacing: 0.2em;
  line-height: 1.25;
  padding: 4px 0;
}

.rune-sub {
  font-size: 0.65rem;
  color: var(--dim);
  letter-spacing: 0.1em;
}

.t-foot {
  width: 100%;
  display: flex;
  justify-content: center;
  padding-top: 4px;
  border-top: var(--rule-hair) dashed var(--line);
}

.t-stamp {
  width: 26px;
  height: 26px;
  border: var(--rule-hair) solid var(--gold);
  color: var(--gold);
  font-family: var(--display);
  font-weight: 700;
  font-size: 0.75rem;
  display: grid;
  place-items: center;
  border-radius: 2px;
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.talisman-card.caught .talisman-body {
  background: color-mix(in srgb, var(--gold) 15%, var(--paper, #f7f4ec));
  border-color: var(--fg);
}

.talisman-card.caught .t-stamp {
  background: var(--gold);
  color: var(--on-accent);
  transform: scale(1.18) rotate(-4deg);
}

.catch-ring {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 60px;
  height: 60px;
  margin: -30px 0 0 -30px;
  border: 2px solid var(--gold);
  border-radius: 50%;
  pointer-events: none;
  animation: ring-shock 0.6s ease-out forwards;
}

@keyframes ring-shock {
  0% { transform: scale(0.4); opacity: 0.9; }
  100% { transform: scale(2.2); opacity: 0; }
}

@keyframes talisman-fall {
  0% {
    transform: translateY(0) translateX(0) rotate(var(--rot));
    opacity: 0;
  }
  8% {
    opacity: 1;
  }
  50% {
    transform: translateY(52vh) translateX(var(--sway)) rotate(calc(var(--rot) * -0.6));
  }
  90% {
    opacity: 1;
  }
  100% {
    transform: translateY(112vh) translateX(calc(var(--sway) * 1.5)) rotate(calc(var(--rot) * 1.8));
    opacity: 0.15;
  }
}

/* 过渡动效 */
.egg-fade-enter-active,
.egg-fade-leave-active {
  transition: opacity 0.4s var(--ease-out);
}
.egg-fade-enter-from,
.egg-fade-leave-to {
  opacity: 0;
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.toast-slide-enter-from {
  opacity: 0;
  transform: translate(-50%, -15px);
}
.toast-slide-leave-to {
  opacity: 0;
  transform: translate(-50%, -10px);
}
</style>
