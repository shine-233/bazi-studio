<script setup lang="ts">
/** 卦象记忆 · 八卦翻牌配对：玩两轮，把八卦的脸记熟 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { TRI_NATURE, type Trigram } from '../lib/liuyaoExtra'
import { sfx } from '../lib/sfx'

interface TriCard {
  key: number
  name: Trigram
  sym: string
}

const TRIS: Array<{ name: Trigram; sym: string }> = [
  { name: '乾', sym: '☰' },
  { name: '兑', sym: '☱' },
  { name: '离', sym: '☲' },
  { name: '震', sym: '☳' },
  { name: '巽', sym: '☴' },
  { name: '坎', sym: '☵' },
  { name: '艮', sym: '☶' },
  { name: '坤', sym: '☷' },
]

function shuffle(): TriCard[] {
  const deck: TriCard[] = []
  TRIS.forEach((t, i) => {
    deck.push({ key: i * 2, ...t }, { key: i * 2 + 1, ...t })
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

const won = computed(() => matched.value.length === deck.value.length)
/** 遮罩可手动关掉；won 是只读计算值，别直接写它 */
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
  sfx.blip()
  flipped.value.push(c.key)
  if (flipped.value.length < 2) return
  moves.value += 1
  const [a, b] = flipped.value
  const ca = deck.value.find((x) => x.key === a)!
  const cb = deck.value.find((x) => x.key === b)!
  if (ca.name === cb.name) {
    matched.value.push(a!, b!)
    flipped.value = []
    sfx.ding()
    if (matched.value.length === deck.value.length) win()
  } else {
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
  const cur = { moves: moves.value, secs: secs.value }
  const beat =
    !best.value || cur.moves < best.value.moves || (cur.moves === best.value.moves && cur.secs < best.value.secs)
  newRecord.value = beat
  if (beat) {
    best.value = cur
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(cur))
    } catch {
      /* 隐私模式就算了 */
    }
  }
  maskOpen.value = true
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
  sfx.toggle()
}

onBeforeUnmount(stopTimer)
</script>

<template>
  <main class="page">
    <h1>卦象记忆</h1>
    <p class="sub">
      十六张牌、八对卦。翻两张，一样的就配成一对——几步之内全翻开，八卦长什么样也就刻进脑子里了。
      纯练记性，不玄。
    </p>

    <section class="card">
      <div class="hud">
        <span class="tag gold">步数 {{ moves }}</span>
        <span class="tag">用时 {{ secs }} 秒</span>
        <span v-if="best" class="tag">最佳 {{ best.moves }} 步 / {{ best.secs }} 秒</span>
        <button class="ghost small" @click="restart">↺ 重洗一局</button>
      </div>

      <div class="m-grid">
        <button
          v-for="c in deck"
          :key="c.key"
          class="m-card"
          :class="{ open: flipped.includes(c.key) || matched.includes(c.key), done: matched.includes(c.key) }"
          :aria-label="flipped.includes(c.key) || matched.includes(c.key) ? c.name : '未翻开的牌'"
          @click="flip(c)"
        >
          <span class="face back"><i>☯</i></span>
          <span class="face front">
            <b>{{ c.sym }}</b>
            <em>{{ c.name }}·{{ TRI_NATURE[c.name] }}</em>
          </span>
        </button>
      </div>
    </section>

    <section class="card" v-reveal>
      <h2>翻完顺便记一遍 · 八卦家底</h2>
      <div class="cheat">
        <div v-for="t in TRIS" :key="t.sym" class="cheat-row">
          <span class="cs">{{ t.sym }}</span>
          <b>{{ t.name }}</b>
          <span class="cn">{{ TRI_NATURE[t.name] }}</span>
        </div>
      </div>
      <p class="note">先天数：乾一、兑二、离三、震四、巽五、坎六、艮七、坤八。梅花起卦用的就是这套编号。</p>
    </section>

    <transition name="pop">
      <div v-if="won && maskOpen" class="win-mask" @click="maskOpen = false">
        <div class="card win-card" @click.stop>
          <h2>☰ 全配对了 ☱</h2>
          <p class="sub">{{ moves }} 步 · {{ secs }} 秒{{ newRecord ? ' · 新纪录！' : '' }}</p>
          <p class="note">乾天坤地，离火坎水，震雷艮山，巽风兑泽——这八个字现在归你了。</p>
          <button @click="restart">再来一局</button>
        </div>
      </div>
    </transition>
  </main>
</template>

<style scoped>
/* 卦象记忆 · v3「朱墨刻本」
   v2 牌背是 155deg 渐变卡，中间那个 ☯ 挂 0 0 14px 光晕并 bob 3s 上下浮；
   牌面是 rgba(--acc-rgb,0.16) 渐变底，配对成功再加 0 0 12px 金色投影并压到 0.85 透明；
   通关遮罩是 rgba(5,6,10,0.62) + backdrop-filter: blur(4px)，在四套浅色纸上像盖了块黑玻璃。
   v3：牌＝纸片，牌背一个墨色 ☯，牌面朱字卦符；配对成功改 3px 朱顶线；
   遮罩换成墨色水洗（跟着主题走），去掉毛玻璃。翻牌的 rotateY 留着——那是动作本身。 */
.hud { display: flex; gap: var(--sp-2); align-items: center; flex-wrap: wrap; margin-bottom: var(--sp-4); }
.hud .ghost { margin-left: auto; }
/* 全局没有 .small，这枚重洗按钮的 class 原来是空挂的 */
.small { padding: 5px var(--sp-3); font-size: var(--fs-note); min-height: 0; }

.m-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--sp-2);
  max-width: 560px;
  margin: 0 auto;
}
.m-card {
  position: relative;
  aspect-ratio: 3 / 4;
  border: none;
  background: transparent;
  padding: 0;
  min-height: 0;
  cursor: pointer;
  perspective: 600px;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
}
.m-card:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }
.face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: var(--r-sm);
  backface-visibility: hidden;
  transition: transform var(--dur-med) var(--ease-out);
}
/* 牌背：一张素纸，中间一个墨色 ☯。原来是渐变卡 + 光晕 + bob 浮动 */
.face.back {
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  color: var(--fg);
  font-size: var(--fs-glyph);
}
.face.back i { font-style: normal; opacity: 0.55; }
/* 牌面：翻开就是朱字卦符压在浅纸上 */
.face.front {
  background: color-mix(in srgb, var(--gold) 7%, var(--inset));
  border: var(--rule-hair) solid color-mix(in srgb, var(--gold) 45%, var(--line));
  transform: rotateY(180deg);
}
.m-card.open .face.back, .m-card.done .face.back { transform: rotateY(180deg); }
.m-card.open .face.front, .m-card.done .face.front { transform: rotateY(0); }
/* 配对成功＝这张牌被朱笔勾上了，用顶线不用投影 */
.m-card.done .face.front { border-color: var(--gold); border-top: var(--rule-head) solid var(--gold); }
.face.front b { font-family: var(--display); font-size: var(--fs-h1); color: var(--gold); line-height: var(--lh-tight); }
.face.front em { font-style: normal; font-size: var(--fs-note); color: var(--dim); white-space: nowrap; }

.cheat { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: var(--sp-2); margin-bottom: var(--sp-3); }
/* 原来底色是 rgba(255,255,255,0.02)——在四套浅色纸上等于没有 */
.cheat-row {
  display: flex; align-items: center; gap: var(--sp-2);
  padding: 7px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel-2);
}
.cheat-row .cs { font-size: var(--fs-glyph); color: var(--gold); line-height: var(--lh-tight); }
.cheat-row b { font-family: var(--display); }
.cheat-row .cn { color: var(--dim); font-size: var(--fs-note); margin-left: auto; }

/* 通关遮罩：一层墨水洗，跟着主题走；原来是固定的近黑 + 毛玻璃 */
.win-mask {
  position: fixed; inset: 0; z-index: 1500;
  background: color-mix(in srgb, var(--fg) 55%, transparent);
  display: flex; align-items: center; justify-content: center;
  padding: var(--sp-5);
}
.win-card { max-width: 380px; text-align: center; }
.win-card h2 { color: var(--gold); }
.win-card button { margin-top: var(--sp-3); }

.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; }
.pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .face, .pop-enter-active { transition: none; }
}

@media (max-width: 560px) {
  .m-grid { gap: 6px; }
  .face.front b { font-size: var(--fs-h2); }
  .face.front em { font-size: 0.66rem; }
}
</style>
