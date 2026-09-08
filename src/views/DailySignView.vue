<script setup lang="ts">
import { computed, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { hourGods } from '../data/oracleData'
import { ALL_SIGNS, drawSign, hashStr, todayKey, TIER_STYLE, type Sign } from '../data/dailySigns'
import { addRecord } from '../lib/records'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import VermilionSeal from '../components/VermilionSeal.vue'
import RubbingDesk from '../components/RubbingDesk.vue'

const showRubbing = ref(false)
function onPeeled(): void {
  markCollected(shown.value.no)
}

const dateKey = todayKey()
const todaySign = drawSign(dateKey)

// 黄黑道十二时辰
const d = new Date()
const lunar = Solar.fromDate(d).getLunar()
const hours = hourGods(lunar.getDayInGanZhi().slice(1))
const curZhi = lunar.getTimeZhi()

const shown = ref<Sign>(todaySign)
const revealed = ref(false)
const shaking = ref(false)
const stickFly = ref(false)
const isRandomPick = ref(false)
const question = ref('')
const history = ref<Array<{ sign: Sign; q: string; ts: number }>>([])

const tierStyle = computed(() => TIER_STYLE[shown.value.tier])

/** 集签册：抽到过的签存进浏览器，凑齐全套 */
const COLLECT_KEY = 'bs-sign-collected'
function loadCollected(): number[] {
  try {
    return JSON.parse(localStorage.getItem(COLLECT_KEY) ?? '[]') as number[]
  } catch {
    return []
  }
}
const collected = ref<number[]>(loadCollected())
const collectedSet = computed(() => new Set(collected.value))
function markCollected(no: number): void {
  if (!collected.value.includes(no)) {
    collected.value = [...collected.value, no]
    try {
      localStorage.setItem(COLLECT_KEY, JSON.stringify(collected.value))
    } catch { /* noop */ }
  }
}

const albumFilter = ref<'all' | 'got' | 'missing' | 'shangji'>('all')

const filteredSigns = computed(() => {
  if (albumFilter.value === 'got') return ALL_SIGNS.filter((s) => collectedSet.value.has(s.no))
  if (albumFilter.value === 'missing') return ALL_SIGNS.filter((s) => !collectedSet.value.has(s.no))
  if (albumFilter.value === 'shangji') return ALL_SIGNS.filter((s) => s.tier === '上吉')
  return ALL_SIGNS
})

/** 签卡来源：今日 / 随手 / 从册子里回看 */
type PickKind = 'daily' | 'random' | 'album'
const pickKind = ref<PickKind>('daily')
const kindLabel = computed(() =>
  pickKind.value === 'random' ? '随手签' : pickKind.value === 'album' ? '册中回看' : '今日首签',
)

/** 未收集的格子点了给个摇头反馈，不再静默无响应 */
const denyNo = ref<number | null>(null)
let denyTimer: number | null = null

function openFromAlbum(no: number): void {
  // 摇签动画进行中不开册，避免册中签刚翻开又被落定的随机签盖掉
  if (shaking.value) {
    toast('签筒还在摇，等这支落定再翻册～')
    return
  }
  if (!collectedSet.value.has(no)) {
    denyNo.value = no
    sfx.knock()
    if (denyTimer !== null) window.clearTimeout(denyTimer)
    denyTimer = window.setTimeout(() => (denyNo.value = null), 450)
    return
  }
  const s = ALL_SIGNS.find((x) => x.no === no)
  if (!s) return
  sfx.flip()
  shown.value = s
  pickKind.value = 'album'
  revealed.value = true
}

/** 生成式卦印：由签号决定六根爻的阴阳，每支签一枚独一无二的印章 */
const sealBars = computed(() => {
  const no = shown.value.no
  const bars: Array<{ x: number; y: number; w: number }> = []
  for (let i = 0; i < 6; i++) {
    const yang = ((no >> i) & 1) === 1
    const y = 8 + i * 7
    if (yang) bars.push({ x: 4, y, w: 24 })
    else {
      bars.push({ x: 4, y, w: 9 })
      bars.push({ x: 19, y, w: 9 })
    }
  }
  return bars
})

// 签筒交互拖拽微物理
const isDraggingTube = ref(false)
const tubeDragX = ref(0)
const tubeTilt = ref(0)
let lastDragX = 0
let lastDir = 0
let shakeCount = 0
let dragStartX = 0

function onTubePointerDown(e: PointerEvent): void {
  if (shaking.value || revealed.value) return
  isDraggingTube.value = true
  dragStartX = e.clientX
  lastDragX = e.clientX
  tubeDragX.value = 0
  tubeTilt.value = 0
  lastDir = 0
  shakeCount = 0
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onTubePointerMove(e: PointerEvent): void {
  if (!isDraggingTube.value || shaking.value) return
  const dx = e.clientX - dragStartX
  tubeDragX.value = Math.max(-42, Math.min(42, dx * 0.45))
  tubeTilt.value = Math.max(-18, Math.min(18, dx * 0.25))

  const delta = e.clientX - lastDragX
  const currentDir = delta > 2 ? 1 : delta < -2 ? -1 : 0

  if (currentDir !== 0 && currentDir !== lastDir && Math.abs(delta) > 4) {
    shakeCount++
    sfx.bambooRattle(0.75 + Math.min(0.5, Math.abs(delta) / 25))
    lastDir = currentDir

    // 连续左右摇晃3次以上自动脱出飞签
    if (shakeCount >= 3) {
      isDraggingTube.value = false
      tubeDragX.value = 0
      tubeTilt.value = 0
      try {
        ;(e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId)
      } catch { /* noop */ }
      shakeTube()
      return
    }
  }
  lastDragX = e.clientX
}

function onTubePointerUp(e: PointerEvent): void {
  if (!isDraggingTube.value) return
  isDraggingTube.value = false
  try {
    ;(e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch { /* noop */ }
  const count = shakeCount
  tubeDragX.value = 0
  tubeTilt.value = 0
  if (count >= 2) {
    shakeTube()
  }
}

function onTubePointerCancel(): void {
  isDraggingTube.value = false
  tubeDragX.value = 0
  tubeTilt.value = 0
}

function shakeTube(): void {
  if (shaking.value || revealed.value) return
  shaking.value = true
  sfx.bambooRattle(1.2)

  // 摇签过程中的两次竹签清脆碰撞声
  window.setTimeout(() => sfx.bambooRattle(0.9), 280)
  window.setTimeout(() => sfx.bambooRattle(1.15), 580)

  window.setTimeout(() => {
    stickFly.value = true
    sfx.woodClack(0.04)
    window.setTimeout(() => {
      shaking.value = false
      stickFly.value = false
      shown.value = ALL_SIGNS[hashStr(String(Date.now())) % ALL_SIGNS.length]!
      isRandomPick.value = true
      pickKind.value = 'random'
      markCollected(shown.value.no)
      revealed.value = true
      sfx.chime(330, 1.8, 0.05)
      history.value.unshift({ sign: shown.value, q: question.value.trim(), ts: Date.now() })
      if (history.value.length > 6) history.value.pop()
      addRecord({
        kind: 'sign',
        title: `随手签 · 第${shown.value.no}签 ${shown.value.tier}`,
        detail: question.value.trim() ? `问「${question.value.trim()}」` : shown.value.poem.join('，'),
      })
      toast(shown.value.tier === '小警'
        ? '这支签提个醒而已，不是坏兆头。'
        : `第${shown.value.no}签，${shown.value.tier}。解语你自己品品。`, 4200)
    }, 620)
  }, 900)
}

/** 展示今日首签的卡面 */
function showToday(): void {
  if (revealed.value || shaking.value) return
  sfx.flip()
  shown.value = todaySign
  isRandomPick.value = false
  pickKind.value = 'daily'
  markCollected(todaySign.no)
  revealed.value = true
}

function backToTube(): void {
  sfx.flip()
  revealed.value = false
  question.value = ''
}

/** 签文已翻开时的「再摇一支」：先收起签筒，紧接着自动再摇一支 */
function reshuffle(): void {
  if (shaking.value) return
  backToTube()
  shakeTube()
}
</script>

<template>
  <main class="page">
    <h1>云鹤灵签 · 感而遂通</h1>
    <p class="sub">
      六十甲子神签，秉天心以昭休咎。
      每日首签遵律历轮定，感应日精月华；遇事踌躇，默存所问，振掷竹筒以求「机缘随手签」。神明默契，吉凶由心。
    </p>

    <div class="grid-top" v-reveal>
      <!-- 今日首签 -->
      <div class="card today-card" role="button" tabindex="0" @click="showToday" @keydown.enter="showToday">
        <span class="badge">今日首签 · {{ todaySign.tier }}</span>
        <div class="poem">
          <span v-for="(l, i) in todaySign.poem" :key="i" :style="{ '--d': `${i * 0.14}s` }">{{ l }}</span>
        </div>
        <p class="jie">{{ todaySign.note }}</p>
        <p class="note tap-hint">点卡片看完整签文与宜忌</p>
      </div>

      <!-- 黄黑道时辰 -->
      <div class="card hours-card">
        <h2>今日时辰 · 黄黑道</h2>
        <div class="hours">
          <button
            v-for="h in hours"
            :key="h.zhi"
            class="hour-chip"
            :class="{ yellow: h.lucky, now: h.zhi === curZhi }"
            @click="toast(`${h.zhi}时 · ${h.god}：${h.note}`)"
          >
            <b>{{ h.zhi }}时</b>
            <em>{{ h.god }}</em>
          </button>
        </div>
        <p class="note">青龙明堂金匮天德玉堂司命为六黄道；白虎天刑朱雀天牢玄武勾陈为六黑道。金字为吉神照临，朱线标识目下当时。</p>
      </div>
    </div>

    <section class="card stage-card" v-reveal="80">
      <div class="q-row">
        <label>心里想问的事（可不填）</label>
        <input v-model="question" type="text" maxlength="30" placeholder="如：岁运谋迁、求财问利、问疾出行" />
      </div>

      <!-- 签筒：支持指针横向拖拽摇晃微物理与直接点按 -->
      <div v-if="!revealed" class="stage">
        <div
          class="tube-stage-box"
          :class="{ dragging: isDraggingTube, shaking }"
          role="button"
          tabindex="0"
          aria-label="拖拽左右摇晃竹筒，或点击下方按钮摇签"
          @pointerdown="onTubePointerDown"
          @pointermove="onTubePointerMove"
          @pointerup="onTubePointerUp"
          @pointercancel="onTubePointerCancel"
          @keydown.enter.prevent="shakeTube()"
          @keydown.space.prevent="shakeTube()"
        >
          <div
            class="tube-wrap"
            :class="{ shaking, dragging: isDraggingTube }"
            :style="isDraggingTube ? { transform: `translateX(${tubeDragX}px) rotate(${tubeTilt}deg)` } : undefined"
          >
            <div class="tube">
              <i
                v-for="n in 12" :key="n"
                class="stick"
                :style="{
                  '--r': (n - 6) * 4 + (isDraggingTube ? tubeTilt * 0.4 : 0) + 'deg',
                  '--h': 54 + ((n * 37) % 22) + 'px',
                  '--n': n
                }"
              ></i>
              <div class="band">雲鶴</div>
            </div>
          </div>
          <div v-if="stickFly" class="flying-stick"></div>
          <div class="tube-drag-hint">
            <span v-if="!shaking && !isDraggingTube">按住签筒左右摇晃 · 亦可直接点按</span>
            <span v-else-if="isDraggingTube" class="shaking-prompt">倾斜摇晃中…</span>
            <span v-else class="shaking-prompt">竹签跃动…</span>
          </div>
        </div>
        <div class="actions">
          <button class="big-btn" :disabled="shaking" @click="shakeTube()">
            {{ shaking ? '摇簽中…' : '☯ 摇一支随手签' }}
          </button>
        </div>
        <p class="note hint">随手签即摇即得；今日首签点上面的卡即可展开。</p>
      </div>

      <!-- 签文卡 -->
      <div v-else class="sign-wrap">
        <article class="sign-card">
          <header class="head">
            <span class="no">{{ kindLabel }} · 第 {{ shown.no }} 签</span>
            <b class="tier" :style="{ color: tierStyle.color }">{{ tierStyle.label }}</b>
          </header>
          <svg class="seal" viewBox="0 0 32 52" aria-hidden="true">
            <circle cx="16" cy="26" r="15" class="s-rim" />
            <circle cx="16" cy="26" r="12.5" class="s-rim2" />
            <rect v-for="(b, i) in sealBars" :key="i" :x="b.x" :y="b.y" :width="b.w" height="3.4" class="s-bar" />
          </svg>
          <div class="poem big">
            <span v-for="(l, i) in shown.poem" :key="i" :style="{ '--d': `${0.15 + i * 0.16}s` }">{{ l }}</span>
          </div>
          <p class="note-text">{{ shown.note }}</p>
          <p v-if="question.trim()" class="asked sub">所问：「{{ question.trim() }}」</p>
          <div class="dd">
            <span class="do"><b>宜</b>{{ shown.doText }}</span>
            <span class="dont"><b>忌</b>{{ shown.dontText }}</span>
          </div>
          <div class="sign-seal-footer">
            <VermilionSeal text="天工妙算" size="sm" shape="square" tip="钤印留念" />
          </div>
        </article>
        <div class="actions">
          <button class="primary" @click="showRubbing = true">
            <span>朱砂木刻拓印</span>
          </button>
          <button class="ghost" @click="reshuffle()">再摇一支</button>
          <button class="ghost" @click="backToTube">收起签筒</button>
        </div>
        <p class="note hint">共 {{ ALL_SIGNS.length }} 支签。签是好签，事在人为。</p>
      </div>
    </section>

    <!-- 小六壬有独立页面：这里只留入口卡，避免同一功能两处维护 -->
    <a class="card xlr-entry" href="#/xiaoliuren" v-reveal="60">
      <div class="xlr-left">
        <h2>小六壬 · 掐指速断</h2>
        <p class="sub">心里想事，报三个数，指尖点过六宫落定吉凶。诸葛马前课，最快的一种。</p>
      </div>
      <span class="xlr-go">去掐一算 →</span>
    </a>

    <!-- 集签册：抽到过的签点亮入册 -->
    <section v-reveal class="card">
      <div class="album-header">
        <h2>集签册 · 已集 {{ collected.length }} / {{ ALL_SIGNS.length }}</h2>
        <div class="album-tabs">
          <button class="ghost small a-tab" :class="{ on: albumFilter === 'all' }" @click="albumFilter = 'all'; sfx.blip()">全套 60</button>
          <button class="ghost small a-tab" :class="{ on: albumFilter === 'got' }" @click="albumFilter = 'got'; sfx.blip()">已收 ({{ collected.length }})</button>
          <button class="ghost small a-tab" :class="{ on: albumFilter === 'missing' }" @click="albumFilter = 'missing'; sfx.blip()">待收 ({{ ALL_SIGNS.length - collected.length }})</button>
          <button class="ghost small a-tab" :class="{ on: albumFilter === 'shangji' }" @click="albumFilter = 'shangji'; sfx.blip()">只看上吉</button>
        </div>
      </div>
      <!-- 60 格在窄屏不再挤扁：横向滚动取用，避免误触邻格 -->
      <div class="table-scroll album-wrap">
        <div v-if="filteredSigns.length > 0" class="album">
          <button
            v-for="s in filteredSigns"
            :key="s.no"
            class="slot"
            :class="{
              got: collectedSet.has(s.no),
              today: s.no === todaySign.no,
              on: revealed && shown.no === s.no,
              deny: denyNo === s.no,
            }"
            :title="collectedSet.has(s.no) ? `第${s.no}签 · ${s.tier}` : '尚未抽到'"
            @click="openFromAlbum(s.no)"
          >
            <b>{{ collectedSet.has(s.no) ? s.no : '·' }}</b>
          </button>
        </div>
        <p v-else class="empty-album-note">当前分类暂无签文，摇一支签即可自动点亮收录入册。</p>
      </div>
      <p class="note">抽到过的签自动入册，点亮的随时翻出来重读；今日首签点开即入册。什么时候集齐六十支，梅雪大概会请你喝茶。</p>
    </section>

    <section v-if="history.length > 0" class="card" v-reveal="120">
      <h2>本次所抽</h2>
      <div class="table-scroll">
        <table>
          <tbody>
            <tr v-for="h in history" :key="h.ts">
              <td><span class="tag g">{{ h.sign.tier }}</span></td>
              <td>第{{ h.sign.no }}签 · {{ h.sign.poem.join('') }}</td>
              <td class="note">{{ h.q || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <!-- 宣纸朱砂木刻拓印工坊 -->
    <RubbingDesk
      v-if="showRubbing"
      :sign="{
        no: shown.no,
        tier: shown.tier,
        poem: shown.poem,
        mean: shown.note,
      }"
      @close="showRubbing = false"
      @peeled="onPeeled"
    />
  </main>
</template>

<style scoped>
/* 云鹤灵签 · v3
   这一页的糖分集中在三处：签筒是四层渐变＋内外投影的塑料筒，
   签文卡是 radial+linear 渐变底＋16px 圆角＋0 18px 44px 巨影＋rotateX(70deg) 翻卡，
   集签册 60 个格子 hover 各自 translateY(-4px) rotate(-2deg) 回弹。
   v3 把它们改回刻本：筒是墨线勾的一只竹筒，卡是压了朱线的一张纸，格子只描边。 */
.grid-top { display: grid; grid-template-columns: 1fr 1.25fr; gap: var(--sp-3); align-items: stretch; }

/* 小六壬入口卡（功能已收敛到独立页 /xiaoliuren） */
.xlr-entry {
  display: flex; align-items: center; justify-content: space-between;
  gap: var(--sp-3); text-decoration: none; color: inherit;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.xlr-entry:hover { border-color: var(--gold); background: var(--panel-2); }
.xlr-go { flex-shrink: 0; color: var(--teal); font-family: var(--display); white-space: nowrap; }

.today-card {
  text-align: center;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.today-card:hover { border-color: var(--gold); background: var(--panel-2); }
.badge { display: block; font-size: var(--fs-note); color: var(--teal); letter-spacing: var(--ls-cap); margin-bottom: var(--sp-2); }
.tap-hint { margin-top: var(--sp-2); }

.poem { display: flex; justify-content: center; gap: clamp(14px, 4vw, 26px); margin: var(--sp-3) 0; min-height: 120px; }
/* 签诗竖排：原来挂 text-shadow 0 0 18px var(--glow)——而 --glow 已是 transparent，
   那行发光其实早就不生效了，一并删掉；入场也不再从 blur(4px) 里浮出来。
   0.38em 与筒身纸签的 0.32em 都不走 --ls-* token：竖排里这个值调的是字与字的间隔，
   跟横排的字距不是一件事，--ls-cap(0.18em) 会挤成一柱，--ls-eyebrow(0.42em) 又散。 */
.poem span {
  writing-mode: vertical-rl;
  font-family: var(--serif);
  font-size: var(--fs-h2);
  letter-spacing: 0.38em;
  color: var(--gold);
  opacity: 0;
  animation: verse-in var(--dur-med) var(--ease-out) forwards;
  animation-delay: var(--d);
}
.poem.big span { font-size: var(--fs-glyph); }
@keyframes verse-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}
.jie { font-size: var(--fs-sub); color: var(--dim); line-height: var(--lh-body); }

.hours { display: flex; flex-wrap: wrap; gap: var(--sp-2); margin: var(--sp-2) 0; }
.hour-chip {
  position: relative;
  display: flex; flex-direction: column; align-items: center;
  min-width: 58px;
  min-height: 0;
  padding: 6px var(--sp-2) 5px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
  color: inherit;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}
.hour-chip:hover { background: var(--panel-3); border-color: var(--gold); }
.hour-chip b { font-family: var(--display); font-weight: 700; font-size: var(--fs-sub); color: var(--fg); }
.hour-chip em { font-style: normal; font-size: var(--fs-note); margin-top: 2px; color: var(--dim); }
.hour-chip.yellow em { color: var(--gold); }
/* 「现在」是贴在角上的一枚方签，不是圆胶囊 */
.hour-chip.now { border-color: var(--teal); }
.hour-chip.now::after {
  content: '现在';
  position: absolute;
  top: -9px; right: -6px;
  font-size: var(--fs-note);
  color: var(--on-accent);
  background: var(--teal);
  border-radius: var(--r-sm);
  padding: 0 5px;
}

.q-row { max-width: 420px; }

.stage { text-align: center; position: relative; }
.tube-stage-box {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  touch-action: none;
  cursor: grab;
  user-select: none;
  padding: var(--sp-2) var(--sp-4);
  border-radius: var(--r-sm);
  border: 1px dashed transparent;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.tube-stage-box:hover {
  border-color: color-mix(in srgb, var(--gold) 35%, var(--line));
  background: color-mix(in srgb, var(--gold) 3%, transparent);
}
.tube-stage-box.dragging {
  cursor: grabbing;
  border-color: var(--gold);
}
.tube-stage-box:focus-visible {
  outline: var(--rule-mid) solid var(--gold);
  outline-offset: 4px;
}
.tube-drag-hint {
  font-size: var(--fs-note);
  color: var(--dim);
  margin-top: var(--sp-2);
  min-height: 1.4em;
}
.shaking-prompt { color: var(--gold); font-weight: 700; }
.tube-wrap { height: 150px; display: flex; align-items: flex-end; justify-content: center; margin-top: var(--sp-1); transition: transform 0.15s var(--ease-out); }
.tube-wrap.dragging { transition: none; }
/* 签筒＝墨线勾的一只竹筒：筒身一色，筒口一道横线交代圆口。
   原来是两层渐变叠出的塑料光泽，外加 inset 0 6px 14px 与 0 14px 30px 双层投影。
   筒身用 --panel-2 而不是 --wood：--wood 是五行「木」那一支的色（绿，
   BranchWheel 的三合线、六爻的木字都在用），拿来当竹料色会把两套语义焊死，
   而刻本里的一只筒本就是纸色加墨线。筒里的签比筒身浅一档，才分得开。 */
.tube {
  position: relative;
  width: 112px; height: 132px;
  border-radius: var(--r-sm);
  background: var(--panel-2);
  border: var(--rule-mid) solid var(--fg);
}
.tube::before {
  content: '';
  position: absolute;
  left: 0; right: 0; top: 12px;
  height: var(--rule-hair);
  background: var(--fg);
  opacity: 0.45;
}
.tube .stick {
  position: absolute;
  bottom: 62%;
  left: calc(50% + (var(--n) - 6.5) * 8px);
  width: 7px;
  height: var(--h);
  background: var(--inset);
  border: var(--rule-hair) solid var(--fg);
  border-radius: var(--r-sm);
  transform-origin: bottom center;
  transform: rotate(var(--r));
}
/* 筒身贴的一条纸签。筒身从绿改纸色后，原来的 --inset 白字就没影了，
   所以字与框一并转墨，底下再垫一层浅纸表示"贴上去的"。 */
.tube .band {
  position: absolute;
  left: 50%; top: 60%;
  transform: translate(-50%, -50%) rotate(-4deg);
  writing-mode: vertical-rl;
  font-family: var(--display);
  color: var(--fg);
  background: var(--inset);
  letter-spacing: 0.32em;
  font-size: var(--fs-sub);
  padding: var(--sp-2) var(--sp-1);
  border: var(--rule-hair) solid color-mix(in srgb, var(--fg) 45%, transparent);
  border-radius: var(--r-sm);
}
/* 摇筒与签的抖动：user 触发、900ms 后由 JS 关掉，infinite 只是"按住这段时间一直抖"。
   ease-in-out 没有对应 token 也不该换成 --ease-out——抖动两端都要收，
   单向减速会抖成一瘸一拐。 */
.shaking .tube { animation: tube-shake var(--dur-fast) ease-in-out infinite; }
.shaking .stick { animation: stick-rattle var(--dur-fast) ease-in-out infinite; }
@keyframes tube-shake {
  0%, 100% { transform: rotate(-5deg) translateY(-2px); }
  50% { transform: rotate(6deg) translateY(-2px); }
}
@keyframes stick-rattle {
  0%, 100% { transform: rotate(calc(var(--r) + 3deg)); }
  50% { transform: rotate(calc(var(--r) - 3deg)) translateY(-3px); }
}

/* 飞出来的那支签：和筒里的签同一副画法。
   0.62s 不是漏掉的 token——它对着 shakeTube() 里那个 620ms 的 setTimeout：
   签飞完的同一刻签文才落定。改这个数要连着 script 一起改。 */
.flying-stick {
  position: absolute;
  left: 50%; top: 30%;
  width: 8px; height: 66px;
  margin-left: -4px;
  background: var(--inset);
  border: var(--rule-hair) solid var(--fg);
  border-radius: var(--r-sm);
  animation: fly-up 0.62s var(--ease-out) forwards;
}
@keyframes fly-up {
  0% { transform: translateY(60px) rotate(0); opacity: 0; }
  30% { opacity: 1; }
  100% { transform: translateY(-130px) rotate(24deg); opacity: 0; }
}

.actions { display: flex; gap: var(--sp-2); justify-content: center; flex-wrap: wrap; margin-top: var(--sp-4); }
.big-btn { font-size: var(--fs-body); }
.hint { margin-top: var(--sp-3); }

.sign-wrap { width: 100%; max-width: 560px; margin: 0 auto; }
/* 签文卡＝抽出来的一张签纸：朱色块首线压顶，双框收边，不再是发光渐变卡 */
.sign-card {
  position: relative;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-top: var(--rule-head) solid var(--gold);
  border-radius: var(--r-md);
  padding: var(--sp-5) var(--sp-5) var(--sp-4);
  animation: sign-flip var(--dur-med) var(--ease-out);
}
/* 原来是 rotateX(70deg) 立起来翻下去；纸不会那样翻，改成落定 */
@keyframes sign-flip {
  from { transform: translateY(-6px); opacity: 0; }
  to { transform: none; opacity: 1; }
}
.head { display: flex; justify-content: space-between; align-items: baseline; border-bottom: var(--rule-hair) dashed var(--line); padding-bottom: var(--sp-2); }

/* 卦印：一枚盖上去的朱印，落印用缩放不用回弹 */
.seal {
  position: absolute;
  right: var(--sp-4);
  top: 46px;
  width: 46px;
  opacity: 0.85;
  animation: seal-in var(--dur-med) var(--ease-out) both 0.4s;
}
@keyframes seal-in {
  from { opacity: 0; transform: rotate(-8deg) scale(1.2); }
  to { opacity: 0.85; transform: none; }
}
/* 印的两道边与六根爻都走朱色：颜色写在样式里，
   免得 CSS 与 SVG presentation 属性两处各说一套；爻线切方口，不倒角 */
.seal .s-rim { fill: none; stroke: var(--gold); stroke-width: 1; opacity: 0.5; }
.seal .s-rim2 { fill: none; stroke: var(--gold); stroke-width: 0.6; opacity: 0.35; }
.seal .s-bar { fill: var(--gold); }
.no { font-family: var(--display); color: var(--dim); letter-spacing: var(--ls-cap); font-size: var(--fs-sub); }
.tier { font-family: var(--display); font-size: var(--fs-body); }
.note-text { line-height: var(--lh-loose); color: var(--fg); font-size: var(--fs-sub); margin-top: var(--sp-3); }
.asked { margin-top: var(--sp-2); }

.dd { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-2); margin-top: var(--sp-4); }
.sign-seal-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--sp-3);
  padding-top: var(--sp-2);
}

.album-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--sp-3);
  flex-wrap: wrap;
  margin-bottom: var(--sp-2);
}
.album-header h2 { margin: 0; }
.album-tabs { display: flex; gap: 4px; flex-wrap: wrap; }
.a-tab.on {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
}
.empty-album-note {
  padding: var(--sp-5) var(--sp-3);
  text-align: center;
  color: var(--dim);
  font-size: var(--fs-sub);
}

.album-wrap { margin-top: var(--sp-2); }
.album { display: grid; grid-template-columns: repeat(auto-fill, minmax(52px, 1fr)); gap: 6px; min-width: 480px; }
/* 集签册＝一版空格子，抽到的那些印上号码：得手的格子走朱字朱边，
   原来靠 linear-gradient 卡面＋inset 发光＋hover 抬起旋转来表示"已得" */
.slot {
  aspect-ratio: 3 / 4;
  min-height: 0;
  padding: 0;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
  color: var(--dim);
  font-family: var(--display);
  font-weight: 400;
  letter-spacing: normal;
  font-size: var(--fs-sub);
  cursor: default;
  display: flex; align-items: center; justify-content: center;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.slot.got {
  border-color: color-mix(in srgb, var(--gold) 55%, var(--line));
  color: var(--gold);
  background: var(--panel-2);
  cursor: pointer;
}
.slot.got:hover { background: var(--panel-3); border-color: var(--gold); }
.slot.today { border-style: dashed; border-color: var(--teal); }
.slot.on { border-color: var(--gold); outline: var(--rule-hair) solid var(--gold); z-index: 2; }
/* 点了没抽到的格子：摇头一下，幅度收窄 */
.slot.deny { animation: slot-deny var(--dur-med) var(--ease-out); }
@keyframes slot-deny {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  60% { transform: translateX(3px); }
}
.dd span { padding: var(--sp-2) var(--sp-3); border-radius: var(--r-sm); font-size: var(--fs-sub); line-height: var(--lh-tight); }
.dd b { display: inline-block; margin-right: var(--sp-2); font-family: var(--display); font-size: var(--fs-sub); }
.do { background: var(--inset); border: var(--rule-hair) solid color-mix(in srgb, var(--teal) 42%, var(--line)); }
.do b { color: var(--teal); }
.dont { background: var(--inset); border: var(--rule-hair) solid color-mix(in srgb, var(--red) 42%, var(--line)); }
.dont b { color: var(--red); }

@media (max-width: 720px) {
  .grid-top { grid-template-columns: 1fr; }
  .tube-wrap { height: 128px; }
  .tube { width: 88px; height: 108px; }
  .poem span { font-size: var(--fs-body); }
  .poem.big span { font-size: var(--fs-h2); }
  .dd { grid-template-columns: 1fr; }
}

/* 减弱动效：诗行、印章、签筒都停在终态。
   .poem span 基线是 opacity: 0 靠动画点亮，关动画必须补回不透明。 */
@media (prefers-reduced-motion: reduce) {
  .shaking .tube, .shaking .stick, .flying-stick, .seal, .slot.deny, .sign-card { animation: none; }
  .poem span { animation: none; opacity: 1; }
}
</style>
