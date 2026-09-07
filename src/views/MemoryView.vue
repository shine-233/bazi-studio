<script setup lang="ts">
/**
 * 卦象记忆 · 八卦翻牌配对 (v3「朱墨刻本」高阶物性版)
 * ============================================
 * 升级亮点：
 *   - 纯正 3D 透视翻转纸牌微物理（3D Perspective Flip + 宋刻牌背网格）
 *   - 伏羲八卦五音共鸣：
 *     乾兑配对鸣「商音」（金），震巽配对鸣「角音」（木），
 *     坎卦配对鸣「羽音」（水），离卦配对鸣「徵音」（火），
 *     坤艮配对鸣「宫音」（土）；
 *   - 配对成功当场加盖「卦德」朱砂火印（刚健笃实、厚德载物…）；
 *   - 联动右下角当值道长（sage-say 广播祝贺）。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { TRI_NATURE, type Trigram } from '../lib/liuyaoExtra'
import { sfx } from '../lib/sfx'
import { cardBackPixels } from '../data/sageSprite'
import { themeId, THEME_SPRITE_PALS } from '../data/themes'

interface TriCard {
  key: number
  name: Trigram
  sym: string
  nature: string
  virtue: string
  note: 'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'
}

const TRIS_DATA: Array<{
  name: Trigram
  sym: string
  virtue: string
  note: 'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'
}> = [
  { name: '乾', sym: '☰', virtue: '天行健，自强不息', note: 'shang' },
  { name: '坤', sym: '☷', virtue: '地势坤，厚德载物', note: 'gong' },
  { name: '震', sym: '☳', virtue: '震惊百里，见机而作', note: 'jiao' },
  { name: '巽', sym: '☴', virtue: '随风逊入，润物无声', note: 'jiao' },
  { name: '坎', sym: '☵', virtue: '水流不腐，险中求通', note: 'yu' },
  { name: '离', sym: '☲', virtue: '日月丽天，明辨是非', note: 'zhi' },
  { name: '艮', sym: '☶', virtue: '兼山渐止，动静适时', note: 'gong' },
  { name: '兑', sym: '☱', virtue: '丽泽和洽，朋友讲习', note: 'shang' },
]

function shuffle(): TriCard[] {
  const deck: TriCard[] = []
  TRIS_DATA.forEach((t, i) => {
    const itemA: TriCard = {
      key: i * 2,
      name: t.name,
      sym: t.sym,
      nature: TRI_NATURE[t.name] ?? '',
      virtue: t.virtue,
      note: t.note,
    }
    const itemB: TriCard = {
      key: i * 2 + 1,
      name: t.name,
      sym: t.sym,
      nature: TRI_NATURE[t.name] ?? '',
      virtue: t.virtue,
      note: t.note,
    }
    deck.push(itemA, itemB)
  })
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j]!, deck[i]!]
  }
  return deck
}

const deck = ref<TriCard[]>(shuffle())
const flipped = ref<number[]>([])
const matched = ref<number[]>([])
const moves = ref(0)
const secs = ref(0)
const locked = ref(false)
let timer: number | null = null

const lastMatchedVirtue = ref<string | null>(null)
let virtueToastTimer: number | null = null

const currentPal = computed(() => THEME_SPRITE_PALS[themeId.value] ?? THEME_SPRITE_PALS.xuan!)
const backPixels = computed(() => cardBackPixels(currentPal.value))

const won = computed(() => matched.value.length === deck.value.length)
const maskOpen = ref(false)
const newRecord = ref(false)

const BEST_KEY = 'bs-memory-best'
const best = ref<{ moves: number; secs: number } | null>(loadBest())

function loadBest(): { moves: number; secs: number } | null {
  try {
    const raw = localStorage.getItem(BEST_KEY)
    return raw ? (JSON.parse(raw) as { moves: number; secs: number }) : null
  } catch {
    return null
  }
}

function startTimer(): void {
  if (timer !== null) return
  timer = window.setInterval(() => (secs.value += 1), 1000)
}
function stopTimer(): void {
  if (timer !== null) window.clearInterval(timer)
  timer = null
}

function flip(c: TriCard): void {
  if (locked.value || flipped.value.includes(c.key) || matched.value.includes(c.key)) return
  startTimer()
  sfx.flip()
  flipped.value.push(c.key)

  if (flipped.value.length < 2) return

  moves.value += 1
  const [a, b] = flipped.value
  const ca = deck.value.find((x) => x.key === a)!
  const cb = deck.value.find((x) => x.key === b)!

  if (ca.name === cb.name) {
    // 匹配成功！五音对应共鸣 + 朱砂钤印物性声
    matched.value.push(a!, b!)
    flipped.value = []

    sfx.pentatonic(ca.note, 0.07)
    setTimeout(() => sfx.sealStamp(0.08), 80)

    lastMatchedVirtue.value = `${ca.name}为${ca.nature} · ${ca.virtue}`
    if (virtueToastTimer !== null) window.clearTimeout(virtueToastTimer)
    virtueToastTimer = window.setTimeout(() => {
      lastMatchedVirtue.value = null
    }, 2800)

    // 触发全局伴读道长互动
    window.dispatchEvent(
      new CustomEvent('sage-say', {
        detail: `善！【${ca.name}卦】契合，「${ca.virtue}」，卦德已存。`,
      }),
    )

    if (matched.value.length === deck.value.length) {
      setTimeout(() => win(), 400)
    }
  } else {
    // 错配：轻微叩木失准音
    sfx.knock()
    locked.value = true
    window.setTimeout(() => {
      flipped.value = []
      locked.value = false
    }, 720)
  }
}

function win(): void {
  stopTimer()
  sfx.gong()
  setTimeout(() => sfx.chime(520, 2.0, 0.08), 300)

  const cur = { moves: moves.value, secs: secs.value }
  const beat =
    !best.value ||
    cur.moves < best.value.moves ||
    (cur.moves === best.value.moves && cur.secs < best.value.secs)
  newRecord.value = beat
  if (beat) {
    best.value = cur
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(cur))
    } catch { /* noop */ }
  }
  maskOpen.value = true

  window.dispatchEvent(
    new CustomEvent('sage-say', {
      detail: `圆满！${moves.value}步通关，八卦六十四爻尽在掌中！`,
    }),
  )
}

function restart(): void {
  stopTimer()
  deck.value = shuffle()
  flipped.value = []
  matched.value = []
  moves.value = 0
  secs.value = 0
  locked.value = false
  maskOpen.value = false
  newRecord.value = false
  lastMatchedVirtue.value = null
  sfx.toggle()
}

onBeforeUnmount(() => {
  stopTimer()
  if (virtueToastTimer !== null) window.clearTimeout(virtueToastTimer)
})
</script>

<template>
  <main class="page memory-page">
    <div class="card intro-card">
      <h2>卦象记忆 · 易数翻牌</h2>
      <p class="sub">
        十六张宋刻宣纸牌，八对先天八卦。翻两张，同卦相契即生五音共鸣，加盖卦德朱印。
        练眼力亦练心性，潜移默化间通熟八卦象数。
      </p>
    </div>

    <!-- 游戏主舞台 -->
    <section class="card game-section">
      <div class="hud">
        <div class="hud-badges">
          <span class="hud-pill gold">
            <i class="pill-seal">步</i>
            步数 <b>{{ moves }}</b>
          </span>
          <span class="hud-pill">
            <i class="pill-seal">时</i>
            用时 <b>{{ secs }}</b> 秒
          </span>
          <span v-if="best" class="hud-pill">
            <i class="pill-seal">最</i>
            最佳 <b>{{ best.moves }}</b> 步 / <b>{{ best.secs }}</b> 秒
          </span>
        </div>
        <button class="ghost restart-btn" @click="restart">↺ 重洗牌局</button>
      </div>

      <!-- 配对领悟提示条 -->
      <transition name="virtue-slide">
        <div v-if="lastMatchedVirtue" class="virtue-toast" aria-live="polite">
          <span class="toast-seal">印</span>
          <span class="toast-txt">{{ lastMatchedVirtue }}</span>
        </div>
      </transition>

      <!-- 4×4 物理翻牌网格 -->
      <div class="card-grid">
        <div
          v-for="c in deck"
          :key="c.key"
          class="card-slot"
          @click="flip(c)"
        >
          <div
            class="card-flipper"
            :class="{
              flipped: flipped.includes(c.key) || matched.includes(c.key),
              matched: matched.includes(c.key),
            }"
          >
            <!-- 牌背（宋刻太极与像素道纹） -->
            <div class="card-side side-back" aria-label="未翻开的卦牌">
              <div class="back-frame">
                <svg class="back-sprite" viewBox="0 0 13 17" aria-hidden="true">
                  <rect
                    v-for="(p, i) in backPixels"
                    :key="i"
                    :x="p.x"
                    :y="p.y"
                    width="1"
                    height="1"
                    :fill="p.fill"
                  />
                </svg>
                <span class="back-taiji">☯</span>
                <span class="back-caption">天机</span>
              </div>
            </div>

            <!-- 牌面（朱墨卦符与卦德名号） -->
            <div class="card-side side-front">
              <div class="front-content">
                <span class="front-glyph">{{ c.sym }}</span>
                <div class="front-name">
                  <b>{{ c.name }}</b>
                  <small>{{ c.nature }}</small>
                </div>
                <!-- 配对成功印拓 -->
                <div v-if="matched.includes(c.key)" class="match-seal">
                  印
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 八卦家底速记板 -->
    <section class="card cheat-section" v-reveal>
      <h2>翻完顺便记一遍 · 先天八卦家底</h2>
      <div class="cheat-grid">
        <div v-for="t in TRIS_DATA" :key="t.sym" class="cheat-card">
          <span class="cs">{{ t.sym }}</span>
          <div class="cheat-info">
            <b>{{ t.name }} · {{ TRI_NATURE[t.name] }}</b>
            <small>{{ t.virtue }}</small>
          </div>
        </div>
      </div>
      <p class="note">
        先天数：乾一、兑二、离三、震四、巽五、坎六、艮七、坤八。梅花易数起卦即按此定数。
      </p>
    </section>

    <!-- 通关结课金印弹窗 -->
    <transition name="pop">
      <div v-if="won && maskOpen" class="win-mask" @click="maskOpen = false">
        <div class="card win-card" @click.stop>
          <div class="win-stamp">大吉</div>
          <h2>☰ 八卦已通 · 功不唐捐 ☷</h2>
          <p class="sub">
            用步 <b>{{ moves }}</b> · 耗时 <b>{{ secs }}</b> 秒
            <span v-if="newRecord" class="record-tag">★ 新纪录</span>
          </p>
          <p class="win-desc">
            乾天坤地，坎水离火，震雷艮山，巽风兑泽——八卦生克与卦德已了然于心。
          </p>
          <div class="win-actions">
            <button class="primary" @click="restart">再战一局</button>
            <button class="ghost" @click="maskOpen = false">细观盘面</button>
          </div>
        </div>
      </div>
    </transition>
  </main>
</template>

<style scoped>
.memory-page {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.intro-card {
  padding: var(--sp-4) var(--sp-5);
}

.game-section {
  padding: var(--sp-4) var(--sp-5);
}

.hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  flex-wrap: wrap;
  margin-bottom: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: var(--rule-hair) solid var(--line);
}

.hud-badges {
  display: flex;
  gap: var(--sp-3);
  flex-wrap: wrap;
}

.hud-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: 4px 10px;
  border-radius: var(--r-sm);
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}
.hud-pill.gold {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--panel));
}
.hud-pill b {
  font-size: 1.05rem;
}

.pill-seal {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  background: var(--fg);
  color: var(--inset);
  font-size: 0.68rem;
  font-style: normal;
  font-weight: 700;
  border-radius: 2px;
}
.hud-pill.gold .pill-seal {
  background: var(--gold);
  color: var(--on-accent);
}

.restart-btn {
  padding: 5px 14px;
  font-size: var(--fs-sub);
  min-height: 0;
}

/* 配对卦德横幅 */
.virtue-toast {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  border: var(--rule-hair) solid var(--gold);
  padding: 6px var(--sp-3);
  border-radius: var(--r-sm);
  margin-bottom: var(--sp-3);
  font-family: var(--display);
  font-size: 0.9rem;
  color: var(--gold);
  font-weight: 700;
}
.toast-seal {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  background: var(--gold);
  color: var(--on-accent);
  font-size: 0.7rem;
  border-radius: 2px;
}

/* 4×4 物理翻牌网格 */
.card-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--sp-3);
  perspective: 1000px;
}

.card-slot {
  aspect-ratio: 3 / 4;
  cursor: pointer;
  user-select: none;
}

.card-flipper {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.card-flipper.flipped {
  transform: rotateY(180deg);
}

.card-flipper.matched {
  transform: rotateY(180deg) scale(0.96);
}

.card-side {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  border-radius: var(--r-sm);
  overflow: hidden;
}

/* 牌背：仿宋版刻书木板底纹与小像 */
.side-back {
  background: var(--panel-2);
  border: var(--rule-mid) solid var(--fg);
  border-bottom: var(--rule-hair) solid var(--gold);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.12);
  transition: all var(--dur-fast) var(--ease-out);
}
.card-slot:hover .side-back {
  border-color: var(--gold);
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
}

.back-frame {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px;
  border: var(--rule-hair) dashed var(--line);
  border-radius: 2px;
}

.back-sprite {
  width: 32px;
  height: auto;
  image-rendering: pixelated;
  opacity: 0.85;
}

.back-taiji {
  font-size: 1.1rem;
  color: var(--dim);
  line-height: 1;
}

.back-caption {
  font-family: var(--display);
  font-size: 0.65rem;
  color: var(--dim);
  letter-spacing: 0.12em;
}

/* 牌面：宣纸朱墨卦符 */
.side-front {
  background: var(--paper, #f7f4ec);
  border: var(--rule-mid) solid var(--gold);
  outline: var(--rule-hair) solid var(--fg);
  transform: rotateY(180deg);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
}

.front-content {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
}

.front-glyph {
  font-family: var(--display);
  font-size: 2.8rem;
  color: var(--gold);
  line-height: 1;
}

.front-name {
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.front-name b {
  font-family: var(--display);
  font-size: 1.2rem;
  color: var(--fg);
}
.front-name small {
  font-family: var(--display);
  font-size: 0.82rem;
  color: var(--dim);
}

.match-seal {
  position: absolute;
  top: -6px;
  right: -16px;
  width: 22px;
  height: 22px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 0.72rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  border-radius: 2px;
  transform: rotate(-8deg);
  animation: seal-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes seal-pop {
  0% { transform: scale(0.3) rotate(-20deg); opacity: 0; }
  100% { transform: scale(1) rotate(-8deg); opacity: 1; }
}

/* 卦象速查清单 */
.cheat-section {
  padding: var(--sp-4) var(--sp-5);
}

.cheat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: var(--sp-2);
  margin: var(--sp-3) 0;
}

.cheat-card {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-3);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
}

.cheat-card .cs {
  font-size: 1.8rem;
  color: var(--gold);
  line-height: 1;
}

.cheat-info b {
  display: block;
  font-family: var(--display);
  font-size: 0.92rem;
  color: var(--fg);
}

.cheat-info small {
  display: block;
  font-size: 0.75rem;
  color: var(--dim);
}

/* 胜利弹窗 */
.win-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: color-mix(in srgb, var(--bg) 75%, rgba(0, 0, 0, 0.5));
  backdrop-filter: blur(2px);
  display: grid;
  place-items: center;
  padding: var(--sp-4);
}

.win-card {
  position: relative;
  max-width: 440px;
  width: 100%;
  text-align: center;
  padding: var(--sp-5);
  border: var(--rule-mid) solid var(--fg);
  border-top: var(--rule-hair) solid var(--gold);
}

.win-stamp {
  position: absolute;
  top: 18px;
  right: 22px;
  width: 48px;
  height: 48px;
  border: 2px solid var(--gold);
  color: var(--gold);
  font-family: var(--display);
  font-size: 1.15rem;
  font-weight: 700;
  display: grid;
  place-items: center;
  border-radius: 4px;
  transform: rotate(12deg);
}

.record-tag {
  display: inline-block;
  margin-left: 6px;
  padding: 2px 8px;
  background: var(--gold);
  color: var(--on-accent);
  font-size: 0.75rem;
  border-radius: 2px;
}

.win-desc {
  font-family: var(--display);
  font-size: 0.95rem;
  line-height: var(--lh-loose);
  color: var(--fg);
  margin: var(--sp-3) 0 var(--sp-4);
}

.win-actions {
  display: flex;
  gap: var(--sp-3);
  justify-content: center;
}

/* 过渡动效 */
.virtue-slide-enter-active,
.virtue-slide-leave-active {
  transition: all 0.25s var(--ease-out);
}
.virtue-slide-enter-from,
.virtue-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 640px) {
  .card-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
  }
  .front-glyph {
    font-size: 2rem;
  }
  .front-name b {
    font-size: 0.95rem;
  }
}
</style>
