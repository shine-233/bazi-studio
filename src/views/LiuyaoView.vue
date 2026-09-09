<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { analyzeYongshen, buildChart, summarize, tossText, YONGSHEN_MAP, type LiuYaoChart } from '../lib/liuyao'
import { guaCatalog, GUA_TIP, install, TRI_NATURE } from '../lib/liuyaoExtra'
import { Lunar } from 'lunar-javascript'
import { addRecord } from '../lib/records'
import { ELE_B } from '../lib/constants'
import { sfx } from '../lib/sfx'
import VermilionSeal from '../components/VermilionSeal.vue'
import CoinTossBench from '../components/CoinTossBench.vue'
import YarrowStalksBench from '../components/YarrowStalksBench.vue'
import LiuyaoNuclearCompass from '../components/LiuyaoNuclearCompass.vue'
import LiuyaoInteractionBench from '../components/LiuyaoInteractionBench.vue'
import LiuyaoFushenWorkbench from '../components/LiuyaoFushenWorkbench.vue'
import LiuyaoYongshenWorkbench from '../components/LiuyaoYongshenWorkbench.vue'

const lunar = computed(() => Lunar.fromDate(new Date()))

type Phase = 'ready' | 'casting' | 'done'

const phase = ref<Phase>('ready')
const tosses = ref<number[]>([])
const question = ref(YONGSHEN_MAP[0].key)
const autoMode = ref(true)
const divinationTool = ref<'coins' | 'yarrow'>('coins')

const chart = computed<LiuYaoChart | null>(() => {
  if (tosses.value.length !== 6) return null
  const l = Lunar.fromDate(new Date())
  return buildChart({
    tosses: [...tosses.value],
    dayGan: l.getDayInGanZhi()[0],
    dayZhi: l.getDayInGanZhi()[1],
    monthZhi: l.getMonthInGanZhi()[1],
  })
})
const verdict = computed(() => {
  if (!chart.value) return null
  const y = YONGSHEN_MAP.find((x) => x.key === question.value)!
  const v = analyzeYongshen(chart.value, y.liuqin, Lunar.fromDate(new Date()).getMonthInGanZhi()[1], Lunar.fromDate(new Date()).getDayInGanZhi()[1])
  return { label: y.label, v, text: summarize(v, chart.value, y.label) }
})

const currentCoins = ref<[boolean, boolean, boolean]>([false, false, false])

let timer: number | null = null
let doneTimer: number | null = null

function castOnce(): void {
  // 每枚铜钱独立掷正反，背面数即爻的结果 (true 为背/阴，false 为字/阳)
  const c1 = Math.random() < 0.5
  const c2 = Math.random() < 0.5
  const c3 = Math.random() < 0.5
  currentCoins.value = [c1, c2, c3]
  const backs = (c1 ? 1 : 0) + (c2 ? 1 : 0) + (c3 ? 1 : 0)
  tosses.value.push(backs)
  sfx.coinClash(0.08)
}

function onBenchToss(backs: number, coins: [boolean, boolean, boolean]): void {
  currentCoins.value = coins
  tosses.value.push(backs)
  if (tosses.value.length >= 6) {
    phase.value = 'done'
    sfx.gong()
    if (chart.value) {
      addRecord({
        kind: 'liuyao',
        title: `六爻 · ${chart.value.name}${chart.value.changedName ? ' 之 ' + chart.value.changedName : ''}`,
        detail: YONGSHEN_MAP.find((x) => x.key === question.value)!.label,
      })
    }
  }
}

function onYarrowCast(backs: number, _yaoIndex: number, _num: number): void {
  // backs: 0 (少阳), 1 (老阳), 2 (少阴), 3 (老阴)
  if (backs === 0) currentCoins.value = [false, false, false]
  else if (backs === 1) currentCoins.value = [true, false, false]
  else if (backs === 2) currentCoins.value = [true, true, false]
  else currentCoins.value = [true, true, true]

  tosses.value.push(backs)
  if (tosses.value.length >= 6) {
    phase.value = 'done'
    sfx.gong()
    if (chart.value) {
      addRecord({
        kind: 'liuyao',
        title: `大衍六爻 · ${chart.value.name}${chart.value.changedName ? ' 之 ' + chart.value.changedName : ''}`,
        detail: YONGSHEN_MAP.find((x) => x.key === question.value)!.label,
      })
    }
  }
}

function scrollToWorkbench(id: string): void {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    sfx.flip(0.06)
  }
}

function startCast(): void {
  if (phase.value === 'done') {
    tosses.value = []
  }
  phase.value = 'casting'
  const step = (): void => {
    castOnce()
    if (tosses.value.length >= 6) {
      if (timer !== null) window.clearInterval(timer)
      timer = null
      doneTimer = window.setTimeout(() => {
        doneTimer = null
        // 中途重置或已离开页面就不再落定，避免把空卦强设成 done 造成按钮死锁
        if (tosses.value.length !== 6) return
        phase.value = 'done'
        sfx.gong()
        if (chart.value) {
          addRecord({
            kind: 'liuyao',
            title: `六爻 · ${chart.value.name}${chart.value.changedName ? ' 之 ' + chart.value.changedName : ''}`,
            detail: YONGSHEN_MAP.find((x) => x.key === question.value)!.label,
          })
        }
      }, 450)
    }
  }
  step()
  timer = window.setInterval(step, 950)
}

function pickManual(n: number): void {
  sfx.coinClash(0.06)
  if (n === 3) currentCoins.value = [true, true, true]
  else if (n === 2) currentCoins.value = [true, true, false]
  else if (n === 1) currentCoins.value = [true, false, false]
  else currentCoins.value = [false, false, false]
  tosses.value.push(n)
  if (tosses.value.length >= 6) {
    phase.value = 'done'
    sfx.gong()
    if (chart.value) {
      addRecord({
        kind: 'liuyao',
        title: `六爻 · ${chart.value.name}${chart.value.changedName ? ' 之 ' + chart.value.changedName : ''}`,
        detail: YONGSHEN_MAP.find((x) => x.key === question.value)!.label,
      })
    }
  }
}

function toggleYao(pos: number): void {
  if (tosses.value.length < 6) return
  const curVal = tosses.value[pos] ?? 1
  const NEXT: Record<number, number> = { 1: 3, 3: 2, 2: 0, 0: 1 }
  tosses.value[pos] = NEXT[curVal] ?? 1
  sfx.coinClash(0.065)
}

function reset(): void {
  if (timer !== null) window.clearInterval(timer)
  timer = null
  if (doneTimer !== null) window.clearTimeout(doneTimer)
  doneTimer = null
  phase.value = 'ready'
  tosses.value = []
}

onBeforeUnmount(() => {
  if (timer !== null) window.clearInterval(timer)
  timer = null
  if (doneTimer !== null) window.clearTimeout(doneTimer)
  doneTimer = null
})

/* ===== 六十四卦卦库速览 ===== */
const CATALOG = guaCatalog()
const libOpen = ref(false)
const libSel = ref<string | null>(null)
const libEntry = computed(() => (libSel.value ? CATALOG.find((g) => g.bits === libSel.value) ?? null : null))

function pickLib(bits: string): void {
  libSel.value = libSel.value === bits ? null : bits
  sfx.blip()
}

const libRows = computed(() => {
  if (!libEntry.value) return []
  const g = install(libEntry.value.bits, '甲')
  return g.yaos
    .slice()
    .reverse()
    .map((y) => ({
      label: `${y.liuqin}·${y.najia}`,
      wx: ELE_B[y.najia[1]!]!,
      mark: y.shi ? '世' : y.ying ? '应' : '',
      yang: y.yang,
    }))
})
</script>

<template>
  <main class="page">
    <h1>六爻纳甲 · 京氏易课</h1>
    <p class="sub">
      端诚存念，三钱六掷。辨阳九阴六之策，定世应飞伏之机。
      恪遵汉京氏纳甲《火珠林》正轨，按日干系六兽、配世应、推互错综之象，察五行克应与伏神暗动，考问吉凶休咎。
    </p>

    <section v-reveal="0" class="card">
      <div class="form-row">
        <div class="q-wrap">
          <label>所占事由 · 定取用神</label>
          <select v-model="question" :disabled="phase === 'casting' || tosses.length > 0">
            <option v-for="y in YONGSHEN_MAP" :key="y.key" :value="y.key">{{ y.label }}</option>
          </select>
        </div>
        <div class="mode-toggle">
          <label>演易仪轨（当前：{{ autoMode ? '机发天机' : '端诚手执' }}）</label>
          <button
            class="ghost small"
            :disabled="phase === 'casting'"
            :title="phase === 'casting' ? '摇卦进行中，等这一卦落定再切换' : undefined"
            @click="autoMode = !autoMode; sfx.toggle()"
          >{{ autoMode ? '切换为端诚手执' : '切换为机发天机' }}</button>
        </div>
        <button class="cast-btn" :disabled="phase === 'casting' || phase === 'done' || !autoMode" @click="startCast">
          {{ phase === 'ready' ? '☯ 诚意正心 · 始摇初爻' : phase === 'casting' ? '神机运转中…' : '六爻已定' }}
        </button>
        <button class="ghost small" :disabled="tosses.length === 0" @click="reset">拂几重占</button>
      </div>

      <!-- 问卦器具切换：以钱代蓍 / 大衍揲蓍 -->
      <div class="divination-tool-tabs">
        <button
          class="tool-tab-btn"
          :class="{ active: divinationTool === 'coins' }"
          @click="divinationTool = 'coins'; sfx.tick()"
        >
          <span class="tab-glyph">🪙</span> 案头青铜通宝抛掷台 · 以钱代蓍
        </button>
        <button
          class="tool-tab-btn"
          :class="{ active: divinationTool === 'yarrow' }"
          @click="divinationTool = 'yarrow'; sfx.tick()"
        >
          <span class="tab-glyph">🎋</span> 大衍筮法四十九策 · 揲蓍神机
        </button>
      </div>

      <!-- 案头青铜通宝抛掷台 -->
      <CoinTossBench
        v-if="divinationTool === 'coins'"
        :tosses="tosses"
        :disabled="phase === 'casting'"
        @toss="onBenchToss"
        @reset="reset"
      />

      <!-- 大衍筮法四十九策神机台 -->
      <YarrowStalksBench
        v-else
        :completed-count="tosses.length"
        :is-done="phase === 'done'"
        @cast="onYarrowCast"
      />

      <!-- 手动记录 -->
      <div v-if="!autoMode && phase !== 'done'" class="manual">
        <label>第 {{ tosses.length + 1 }} 爻 · 手头有真铜钱的话，照落下的样子点：</label>
        <div class="pick-row">
          <button v-for="n in [3, 2, 1, 0]" :key="n" class="ghost small" @click="pickManual(n)">
            {{ tossText(n).label }}
          </button>
        </div>
      </div>

      <!-- 已落的爻 -->
      <transition-group name="line-in" tag="ol" class="lines">
        <li v-for="(t, i) in tosses" :key="i" class="line-item" :style="{ '--i': i }">
          <span class="pos">第{{ i + 1 }}爻</span>
          <span class="yao" :class="{ yang: t === 1 || t === 3 }">
            <template v-if="t === 1 || t === 3"><i></i></template>
            <template v-else><i></i><i></i></template>
          </span>
          <span class="tt">{{ tossText(t).detail }}</span>
          <span v-if="t === 3" class="mark move">○ 动</span>
          <span v-else-if="t === 0" class="mark move dark">× 动</span>
        </li>
      </transition-group>
    </section>

    <template v-if="phase === 'done' && chart && verdict">
      <section v-reveal="0" class="card">
        <h2>周易六爻 · 纳甲装卦盘</h2>
        <div class="board-head">
          <span class="tag gold">本卦 · {{ chart.name }}</span>
          <span v-if="chart.changedName" class="tag red">之卦 · {{ chart.changedName }}</span>
          <span class="tag">{{ chart.palace }} · {{ chart.seqRole }}</span>
          <span class="tag">旬空 {{ chart.xunkong.join('、') }}</span>
          <span class="tag interactive-tag">点爻发动/变卦</span>
        </div>
        <transition-group name="row-in" tag="div" class="gua-board">
          <div
            v-for="l in [...chart.lines].reverse()"
            :key="l.pos"
            class="gua-row interactive-row"
            :class="{ hit: l.liuqin === verdict.v.liuqin, 'has-changed': chart.changedName }"
            :style="{ '--i': 6 - l.pos }"
            role="button"
            tabindex="0"
            :title="`第${l.pos}爻：点按切换动静与阴阳`"
            @click="toggleYao(l.pos - 1)"
            @keydown.enter.prevent="toggleYao(l.pos - 1)"
            @keydown.space.prevent="toggleYao(l.pos - 1)"
          >
            <span class="beast">{{ l.beast }}</span>
            <span class="lq">{{ l.liuqin }}</span>
            <span class="gz ele-text" :data-e="l.element">{{ l.najia }}</span>
            <span class="yao-cell" :class="{ moving: l.moving }">
              <span class="yao" :class="{ yang: l.bit === 1 }"><i></i><i v-if="l.bit === 0"></i></span>
              <sup v-if="l.moving" class="mk">{{ l.mark }}</sup>
            </span>
            <span class="sy" :class="{ on: l.shiYing }">{{ l.shiYing ?? '' }}</span>
            <span v-if="chart.changedName" class="zhi-cell">
              <i class="zhi-arrow">➔</i>
              <span class="yao zhi-yao" :class="{ yang: (l.changedBit ?? l.bit) === 1, changed: l.moving }">
                <i></i><i v-if="(l.changedBit ?? l.bit) === 0"></i>
              </span>
            </span>
          </div>
        </transition-group>
        <p class="note">上为第六爻、下为初爻。○ 为老阳动、× 为老阴动；点按任意爻线可直接设为发动漫爻，实时推演之卦与用神变化。</p>
      </section>

      <section class="card verdict-card">
        <h2>白话断语 · 问「{{ verdict.label }}」取「{{ verdict.v.liuqin }}」为用神</h2>
        <p class="verdict-text">{{ verdict.text }}</p>
        <ul class="phrases">
          <li v-for="(p, i) in verdict.v.phrases" :key="i" :style="{ '--i': i }">{{ p }}</li>
        </ul>
        <div class="meter">
          <span class="meter-label">用神旺衰（传统口径的粗估）</span>
          <div class="bar"><i :style="{ width: ((verdict.v.strengthScore + 100) / 2) + '%' }"></i></div>
          <b class="meter-val" :data-c="verdict.v.conclusion">{{ verdict.v.conclusion }}</b>
        </div>
        <p class="note">易占以神遇而不以目视，以神感而不以力图。卦象吉凶既定，行事当修德顺天，敬慎自持。</p>
        <div class="verdict-seal-row">
          <VermilionSeal text="易筮定断" size="sm" shape="square" tip="钤印定断" />
        </div>
      </section>

      <!-- 易占工坊四大机括快捷导引栏 -->
      <nav class="liuyao-quick-dock" aria-label="易占机括快捷导引">
        <span class="dock-label font-mono">易占机括直达：</span>
        <button class="dock-btn" @click="scrollToWorkbench('ly-interaction')">
          <span class="dock-icon">✦</span> 纳甲六亲生克沙盘
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('ly-fushen')">
          <span class="dock-icon">★</span> 飞伏神机与进退透析
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('ly-yongshen')">
          <span class="dock-icon">⚖</span> 用神旺衰与应期推演
        </button>
        <button class="dock-btn" @click="scrollToWorkbench('ly-nuclear')">
          <span class="dock-icon">☯</span> 错综互卦象数罗盘
        </button>
      </nav>

      <!-- 六爻纳甲六亲生克沙盘推演仪 -->
      <div id="ly-interaction">
        <LiuyaoInteractionBench
          :chart="chart"
          :month-zhi="lunar.getMonthInGanZhi()[1]!"
          :day-zhi="lunar.getDayInGanZhi()[1]!"
        />
      </div>

      <!-- 六爻飞伏神机与进退吉凶透析仪 -->
      <div id="ly-fushen">
        <LiuyaoFushenWorkbench
          :chart="chart"
          :day-gan="lunar.getDayInGanZhi()[0]!"
          :day-zhi="lunar.getDayInGanZhi()[1]!"
          :month-zhi="lunar.getMonthInGanZhi()[1]!"
        />
      </div>

      <!-- 六爻用神旺衰与进退化绝应期推演仪 -->
      <div id="ly-yongshen">
        <LiuyaoYongshenWorkbench
          :chart="chart"
          :day-gan="lunar.getDayInGanZhi()[0]!"
          :day-zhi="lunar.getDayInGanZhi()[1]!"
          :month-zhi="lunar.getMonthInGanZhi()[1]!"
        />
      </div>

      <!-- 象数罗盘：错综互演与飞伏神盘 -->
      <div id="ly-nuclear">
        <LiuyaoNuclearCompass
          :chart="chart"
          :tosses="tosses"
          :day-gan="lunar.getDayInGanZhi()[0]!"
          :day-zhi="lunar.getDayInGanZhi()[1]!"
          :month-zhi="lunar.getMonthInGanZhi()[1]!"
        />
      </div>
    </template>

    <section class="card lib-card-wrap">
      <div class="board-head2">
        <h2>六十四卦象数大典 · 京氏八宫全览</h2>
        <button class="ghost small" @click="libOpen = !libOpen; sfx.toggle()">{{ libOpen ? '收起卦库 ▴' : '展开卦库 ▾' }}</button>
      </div>
      <p class="sub">恪依京房八宫法度排列。点选任一卦象，详考其纳甲爻辰、六亲六兽、世应居位与象传奥义。</p>
      <div v-if="libOpen" class="lib-grid">
        <button
          v-for="(g, gi) in CATALOG" :key="g.bits"
          v-reveal="(gi % 8) * 25"
          class="lib-cell"
          :class="{ on: libSel === g.bits }"
          @click="pickLib(g.bits)"
        >
          <span class="lib-lines"><i v-for="k in 6" :key="k" :class="{ yang: g.bits[k - 1] === '1' }"></i></span>
          <span class="lib-name">{{ g.name }}</span>
        </button>
      </div>
      <div v-if="libEntry" class="lib-detail">
        <h3>{{ libEntry.name }}<small>（{{ TRI_NATURE[libEntry.upper] }}上{{ TRI_NATURE[libEntry.lower] }}下 · {{ libEntry.gong }}宫）</small></h3>
        <p class="lib-tip">「{{ GUA_TIP[libEntry.name] ?? '卦象自明，细品则悟' }}」</p>
        <div class="lib-yaos">
          <span v-for="(r, i) in libRows" :key="i" class="lib-yao">
            <em class="lib-mark">{{ r.mark }}</em>
            <b :class="`ele-${r.wx}`">{{ r.label }}</b>
            <span class="lib-glyphs"><i :class="{ yang: r.yang }"></i><i v-if="!r.yang"></i></span>
          </span>
        </div>
        <p class="note">速览以甲日装卦示意；实际问卦时六兽随日干而定，动爻另有说法。</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* 六爻纳甲 · v3
   原来最"塑料"的是三枚铜钱：radial 高光＋145deg 渐变＋#8a6524 描边＋
   0 6px 14px 落影＋inset 内圈，摇卦时再换一层更大的影子。
   爻线是圆角发光条（阳爻挂 0 0 8px 金光），动爻每 1.6 秒 brightness(1.5) 闪一下，
   卦库格子 hover 抬四像素、选中挂 0 0 14px 光晕。
   v3 一律改成刻印：铜钱＝纸底＋两道墨圈＋方孔，爻线＝墨条（阴阳靠长短分，
   本来就不需要颜色），动爻改用朱色标出来而不是闪。
   顺手修一个真 bug：.gua-row.hit 的底色写的是 var(--glow)，而 --glow 六套皮肤
   下都是 transparent——用神那一行的高亮底其实一直没画出来，只剩左边一道线。 */
.form-row { display: flex; gap: var(--sp-3); align-items: flex-end; flex-wrap: wrap; }
.q-wrap { flex: 1; min-width: 180px; }
.mode-toggle { min-width: 130px; }
.mode-toggle button:disabled { opacity: 0.45; cursor: not-allowed; }
.small { padding: var(--sp-2) var(--sp-3); font-size: var(--fs-sub); }

.cast-btn { font-size: var(--fs-body); }

/* 问卦器具选项卡 */
.divination-tool-tabs {
  display: flex;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  margin-bottom: var(--sp-2);
}

.tool-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  padding: 8px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--dim);
  font-family: var(--display);
  font-size: 0.85rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}

.tool-tab-btn:hover {
  border-color: var(--gold);
  color: var(--fg);
  background: var(--panel-3);
}

.tool-tab-btn.active {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  box-shadow: inset 0 0 0 1px var(--gold);
}

.coin-stage {
  display: flex; justify-content: center; gap: 26px;
  padding: 30px 0 10px;
}
/* 铜钱＝纸上刻的一枚方孔钱：外圈墨线，内圈用 outline 再描一道（不是投影），
   中间那个方孔透出纸色 */
.coin {
  position: relative;
  width: 64px; height: 64px;
  border-radius: 50%;
  background: var(--inset);
  border: var(--rule-mid) solid var(--fg);
  outline: var(--rule-hair) solid var(--fg);
  outline-offset: -7px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  user-select: none;
  transition: transform 0.18s cubic-bezier(0.2, 0, 0, 1), background-color 0.18s var(--ease-out);
}
.coin:hover {
  transform: translateY(-2px) scale(1.04);
}
.coin.back {
  background: color-mix(in srgb, var(--gold) 7%, var(--inset));
  border-color: color-mix(in srgb, var(--gold) 45%, var(--fg));
  outline-color: color-mix(in srgb, var(--gold) 45%, var(--fg));
}
.coin .hole {
  position: absolute;
  width: 16px; height: 16px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--fg);
  pointer-events: none;
}
.coin.back .hole {
  border-color: color-mix(in srgb, var(--gold) 45%, var(--fg));
}
.coin .mint {
  position: absolute;
  font-family: var(--display);
  font-size: 11px;
  font-weight: 700;
  color: var(--fg);
  line-height: 1;
  pointer-events: none;
}
.coin.back .mint {
  color: var(--gold);
}
.coin .mint-t { top: 6px; left: 50%; transform: translateX(-50%); }
.coin .mint-b { bottom: 6px; left: 50%; transform: translateX(-50%); }
.coin .mint-l { left: 7px; top: 50%; transform: translateY(-50%); }
.coin .mint-r { right: 7px; top: 50%; transform: translateY(-50%); }
.coin .mint-sm { font-size: 9px; opacity: 0.85; }

.coin-hint {
  text-align: center;
  margin-top: 4px;
}
/* 抛掷是真在发生的事，动作留着；落影去掉 */
.coin.spin { animation: coin-toss 0.85s ease-in-out infinite; animation-delay: var(--d); }
@keyframes coin-toss {
  0% { transform: translateY(0) rotateX(0); }
  40% { transform: translateY(-46px) rotateX(360deg); }
  70% { transform: translateY(-10px) rotateX(560deg); }
  85% { transform: translateY(4px) rotateX(700deg); }
  100% { transform: translateY(0) rotateX(720deg); }
}

.manual { margin-top: var(--sp-4); }
.pick-row { display: flex; gap: var(--sp-2); flex-wrap: wrap; }

.lines { list-style: none; margin-top: 18px; display: flex; flex-direction: column-reverse; gap: 7px; }
.line-item {
  display: flex; align-items: center; gap: var(--sp-4);
  padding: 6px 10px;
  border-bottom: var(--rule-hair) dashed var(--line);
  font-size: var(--fs-sub);
}
.line-in-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
  transition-delay: calc(var(--i) * 0.04s);
}
.line-in-enter-from { opacity: 0; transform: translateX(-24px); }
.pos { color: var(--dim); white-space: nowrap; }
.tt { color: var(--dim); font-size: var(--fs-note); }
.mark.move { color: var(--gold); font-size: var(--fs-note); }
.mark.move.dark { color: var(--amber); }

/* 爻线＝墨条：阳一长、阴两短，长短本身就把阴阳说清楚了，
   所以两者同为墨色，原来阳爻是金条还挂 0 0 8px 的光。
   顺手把阴爻收成两段半宽——原来两段各 52px，阴爻反而比阳爻长出一倍。 */
.yao { display: inline-flex; gap: 7px; align-items: center; height: 14px; }
.yao i { display: block; width: 52px; height: 8px; border-radius: var(--r-sm); background: var(--fg); }
.yao:not(.yang) i { width: 22px; }

.board-head { display: flex; gap: var(--sp-2); flex-wrap: wrap; margin-bottom: var(--sp-4); }
.gua-board { display: flex; flex-direction: column; gap: 4px; }
.gua-row {
  display: grid;
  grid-template-columns: 3.2em 3.2em 4.6em 1fr 2.4em;
  align-items: center; gap: var(--sp-2);
  padding: 5px 8px;
  border-radius: var(--r-sm);
  background: var(--inset);
  font-size: var(--fs-sub);
}
.gua-row.has-changed {
  grid-template-columns: 3.2em 3.2em 4.6em 1fr 2.4em auto;
}
.interactive-row {
  cursor: pointer;
  user-select: none;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}
.interactive-row:hover {
  background: color-mix(in srgb, var(--gold) 10%, var(--inset));
}
.interactive-row:focus-visible {
  outline: var(--rule-hair) solid var(--gold);
  outline-offset: 1px;
}
.interactive-tag {
  border-color: color-mix(in srgb, var(--gold) 60%, var(--line)) !important;
  color: var(--gold) !important;
  background: color-mix(in srgb, var(--gold) 8%, transparent) !important;
}
.zhi-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-left: 8px;
  border-left: var(--rule-hair) dashed var(--line);
}
.zhi-arrow {
  font-style: normal;
  color: var(--dim);
  font-size: 11px;
}
.zhi-yao.changed i {
  background: var(--vermilion, var(--red));
}
/* 用神那一行：朱底朱线压左，原来底色写的是已经透明的 var(--glow) */
.gua-row.hit {
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
  border-left: var(--rule-head) solid var(--gold);
  animation: hit-in var(--dur-med) var(--ease-out) both;
  animation-delay: 0.5s;
}
@keyframes hit-in {
  from { opacity: 0; transform: translateX(-10px); }
  to { opacity: 1; transform: none; }
}
.row-in-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
  transition-delay: calc(var(--i) * 0.09s);
}
.row-in-enter-from { opacity: 0; transform: translateY(-14px); }
.beast, .lq { color: var(--dim); }
.gz { font-weight: bold; letter-spacing: 0.08em; }
.gz[data-e='木'] { color: var(--wood); }
.gz[data-e='火'] { color: var(--fire); }
.gz[data-e='土'] { color: var(--earth); }
.gz[data-e='金'] { color: var(--metal); }
.gz[data-e='水'] { color: var(--water); }
.yao-cell { position: relative; display: inline-flex; align-items: center; gap: 6px; justify-content: center; }
/* 动爻：改用朱色刻出来，原来是每 1.6 秒 brightness(1.5) 闪一次 */
.yao-cell.moving .yao i { background: var(--gold); }
.mk { color: var(--gold); font-size: var(--fs-note); }

.lib-card-wrap { margin-top: 4px; }
.board-head2 { display: flex; justify-content: space-between; align-items: center; gap: var(--sp-2); flex-wrap: wrap; }
.board-head2 h2 { margin-bottom: 0; }
.lib-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}
/* 卦库格子＝一版卦画：纸底墨框，选中加朱边，不再抬起来也不发光 */
.lib-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 6px 9px;
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--inset);
  color: var(--fg);
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  min-height: 0;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.lib-cell:hover { border-color: var(--gold); background: var(--panel-2); }
.lib-cell.on { border-color: var(--gold); outline: var(--rule-hair) solid var(--gold); }
.lib-lines { display: flex; flex-direction: column-reverse; gap: 3px; width: 46px; }
.lib-lines i { display: block; height: 4px; border-radius: var(--r-sm); background: var(--fg); }
.lib-lines i:not(.yang) { max-width: 60%; }
.lib-name { font-size: var(--fs-note); color: var(--dim); }
.lib-cell.on .lib-name { color: var(--gold); }

.lib-detail {
  margin-top: var(--sp-4);
  border: var(--rule-hair) dashed color-mix(in srgb, var(--gold) 45%, var(--line));
  border-radius: var(--r-sm);
  padding: var(--sp-4) var(--sp-4);
}
.lib-detail h3 { color: var(--fg); }
.lib-detail h3 small { font-size: var(--fs-note); color: var(--dim); margin-left: 6px; font-weight: 400; }
.lib-tip { font-family: var(--display); color: var(--gold); margin: 6px 0 12px; letter-spacing: 0.08em; }
.lib-yaos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px 18px; margin-bottom: var(--sp-2); }
.lib-yao { display: inline-flex; align-items: center; gap: var(--sp-2); font-size: var(--fs-sub); }
.lib-mark {
  font-style: normal;
  width: 18px;
  text-align: center;
  color: var(--gold);
  font-family: var(--display);
}
.lib-glyphs { display: inline-flex; gap: 4px; margin-left: auto; }
.lib-glyphs i { width: 20px; height: 5px; border-radius: var(--r-sm); background: var(--fg); }
.lib-glyphs i:not(.yang) { width: 8px; }
.sy { text-align: center; color: transparent; font-family: var(--display); }
.sy.on { color: var(--gold); }

/* 断语卡：朱线压顶交代"这是结论"，原来是一圈 --card-glow 的描边 */
.verdict-card { border-top: var(--rule-head) solid var(--gold); }
.verdict-seal-row {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--sp-3);
}
.verdict-text { font-size: var(--fs-body); line-height: var(--lh-loose); margin-bottom: var(--sp-3); }
.phrases { list-style: none; }
.phrases li {
  padding: 7px 0 7px 18px;
  position: relative;
  color: var(--fg);
  font-size: var(--fs-sub);
  line-height: var(--lh-loose);
  animation: phrase-in var(--dur-med) var(--ease-out) both;
  animation-delay: calc(var(--i) * 0.12s + 0.3s);
}
.phrases li::before { content: '▪'; position: absolute; left: 0; color: var(--gold); font-size: var(--fs-note); top: 9px; }
@keyframes phrase-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.meter { display: flex; align-items: center; gap: var(--sp-3); margin-top: var(--sp-4); }
.meter-label { font-size: var(--fs-note); color: var(--dim); white-space: nowrap; }
.meter { flex-wrap: wrap; }
.bar { flex: 1; min-width: 160px; }
.meter-val[data-c='旺'] { color: var(--teal); }
.meter-val[data-c='平'] { color: var(--amber); }
.meter-val[data-c='弱'] { color: var(--red); }

@media (max-width: 720px) {
  .gua-row { grid-template-columns: 3em 3em 4em 1fr 2em; gap: 6px; font-size: var(--fs-note); }
  .coin { width: 54px; height: 54px; }
  .lib-yaos { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
}

/* 减弱动效：铜钱不再翻，断语与卦行直接落定 */
@media (prefers-reduced-motion: reduce) {
  .coin.spin, .gua-row.hit, .phrases li { animation: none; }
  .line-in-enter-active, .row-in-enter-active { transition: none; }
}

/* 易占工坊机括快捷导引栏 (StyleKit Editorial) */
.liuyao-quick-dock {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 0.85rem;
  margin: 1.25rem 0;
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--line);
  font-family: var(--font-serif, "Noto Serif SC", serif);
}
:global(.dark) .liuyao-quick-dock {
  background: rgba(255, 255, 255, 0.02);
}
.dock-label {
  font-size: 0.75rem;
  color: var(--dim);
  letter-spacing: 0.08em;
}
.dock-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.28rem 0.65rem;
  font-size: 0.82rem;
  background: var(--bg);
  border: 1px solid var(--line);
  color: var(--fg);
  cursor: pointer;
  font-family: inherit;
  transition: all 0.15s ease;
}
.dock-btn:hover {
  border-color: var(--red);
  color: var(--red);
  background: rgba(153, 27, 27, 0.04);
}
.dock-icon {
  color: var(--gold);
  font-size: 0.85rem;
}
</style>
