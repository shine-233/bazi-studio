<script setup lang="ts">
/**
 * 小六壬 · 掐指一算：诸葛马前课。
 * 心里想着要问的事，随口报一个数（或用今天的农历月日时），
 * 从「大安」起正月／起点数，依次点过六宫，落定之宫即为答案。
 * 三种起课方式：报一个数 / 报三个数 / 今日时辰自动起课。
 *
 * v3「朱墨刻本」：六宫从发光的圆球改回方章。v2 这一版每个宫是
 * radial-gradient 填的圆珠，指针走到哪就爆一圈 26px 金色光晕，落定之宫
 * 还挂着 1.8s 一呼一吸的 gong-glow，掌心那圈虚线圆盘 26 秒转一整周——
 * 六个发光球围着一个转盘，是这一页"难看"的全部来源。
 * 现在：六枚方章排成六宫盘，指针走过＝转朱＋朱框，落定之宫＝块首三分朱线，
 * 掌心圆盘不再转。吉凶不靠三种颜色分（青绿/琥珀/浅红），改走三级墨色：
 * 吉＝朱，小吉＝淡墨，凶＝重墨——字面已经写着吉凶，颜色不必再喊一遍。
 */
import { computed, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

type Gong = '大安' | '留连' | '速喜' | '赤口' | '小吉' | '空亡'

const GONGS: Array<{ name: Gong; judge: '吉' | '凶' | '小吉'; tip: string; element: string; verse: string }> = [
  {
    name: '大安',
    judge: '吉',
    element: '震木 · 青龙',
    verse: '大安事事昌，求谋在南方。失物寻即见，行人便书信。身疾从安泰，行人有动向。',
    tip: '心安事顺，守静持重。所谋已有根基，顺应常理徐行，切勿妄动躁进。',
  },
  {
    name: '留连',
    judge: '凶',
    element: '巽木 · 玄武',
    verse: '留连事难成，求谋日未明。官事只宜缓，去者未回程。失物当空失，提防小人侵。',
    tip: '事机淹留，反复多滞。慎防暗地迁延、口舌掣肘，事多稽迟，当敛神静待转机。',
  },
  {
    name: '速喜',
    judge: '吉',
    element: '离火 · 朱雀',
    verse: '速喜喜来临，求财向南行。失物申未见，行人立便寻。官事有贵人，身疾得安康。',
    tip: '喜信将至，捷报有期。所谋之事旬日内见端倪，吉星临照，宜奋发决断，莫失先机。',
  },
  {
    name: '赤口',
    judge: '凶',
    element: '兑金 · 白虎',
    verse: '赤口主口舌，官事且紧防。失物急寻觅，行人有惊慌。六畜多怪异，更防被犬伤。',
    tip: '口舌交攻，刑讼之象。目下宜谨言慎行，避防文书破损与口角争竞，退步自保。',
  },
  {
    name: '小吉',
    judge: '小吉',
    element: '坎水 · 六合',
    verse: '小吉最吉昌，路上好商量。阴人来报喜，失物在坤方。行人即便至，交关甚是良。',
    tip: '人和感通，阴骘相扶。微有所获，虽非开阖宏猷，然端稳遂意，谋为顺达。',
  },
  {
    name: '空亡',
    judge: '凶',
    element: '中宫土 · 腾蛇',
    verse: '空亡事不祥，阴人多乖张。求财无利益，行人有灾殃。失物寻不见，官事有刑伤。',
    tip: '气运沉潜，音信虚妄。时机未备，强取反生刑伤，当养晦守虚，静候乾坤复泰。',
  },
]

import VermilionSeal from './VermilionSeal.vue'

const mode = ref<'one' | 'three' | 'auto' | 'manual'>('one')
const viewMode = ref<'hand' | 'wheel'>('hand')
const manualCount = ref(0)
const manualCurrent = ref(0)
const oneNum = ref('')
const threeNums = ref<{ a: string; b: string; c: string }>({ a: '', b: '', c: '' })
const question = ref('')
const result = ref<number | null>(null)
const walking = ref(false)
const walkIdx = ref(0)

/** 手动指节掐算：点击关节步进 */
function pinchJoint(idx: number): void {
  if (walking.value) return
  if (mode.value !== 'manual') {
    peekGong(GONGS[idx]!)
    return
  }
  manualCount.value++
  manualCurrent.value = idx
  walkIdx.value = idx
  result.value = idx
  sfx.woodClack(0.05)
}

function startManual(): void {
  mode.value = 'manual'
  manualCount.value = 1
  manualCurrent.value = 0
  walkIdx.value = 0
  result.value = 0
  sfx.toggle()
  toast('已开启掌上掐指模式：依次点按指节，亲手掐算出落宫')
}

/** 点任意宫位：起课前先听道长讲讲这宫是啥意思。
 *  原来发 sage-say 事件给角落的像素道长，v3 外壳已经不挂道长了，
 *  事件没人接＝点了没反应，所以改走 toast。 */
function peekGong(g: { name: Gong; judge: string; tip: string }): void {
  if (walking.value) return
  sfx.blip()
  toast(`${g.name}（${g.judge}）：${g.tip}`, 4600)
}

/** 点数路径：每一步经过的宫序号 */
function stepsFor(a: number, b: number, c: number): number[] {
  const path: number[] = []
  let cur = 0 // 大安起
  for (let i = 0; i < a - 1; i++) { cur = (cur + 1) % 6; path.push(cur) }
  const afterM = cur
  cur = afterM
  for (let i = 0; i < b - 1; i++) { cur = (cur + 1) % 6; path.push(cur) }
  const afterD = cur
  cur = afterD
  for (let i = 0; i < c - 1; i++) { cur = (cur + 1) % 6; path.push(cur) }
  return path
}

/** 超过一百零八的大数按「减六的倍数」折回，落宫不变、动画不失控 */
function parseNum(s: string): number {
  const n = Math.floor(Math.abs(Number(s)))
  if (!Number.isFinite(n) || n <= 0) return 1
  return ((n - 1) % 108) + 1
}

async function cast(): Promise<void> {
  if (walking.value) return
  let nums: [number, number, number]
  const lunar = Solar.fromDate(new Date()).getLunar()
  if (mode.value === 'auto') {
    nums = [Math.abs(lunar.getMonth()), lunar.getDay(), (((new Date().getHours() + 1) % 24) >> 1) + 1]
  } else if (mode.value === 'one') {
    const n = parseNum(oneNum.value)
    nums = [n, n, n]
  } else {
    nums = [parseNum(threeNums.value.a), parseNum(threeNums.value.b), parseNum(threeNums.value.c)]
  }

  const path = stepsFor(...nums)
  walking.value = true
  result.value = null
  // 大数折算后仍可能上百步：只演最后一程，前面直接快进
  const animStart = Math.max(0, path.length - 48)
  for (let i = animStart; i < path.length; i++) {
    walkIdx.value = path[i]!
    sfx.tick()
    await new Promise((r) => setTimeout(r, Math.max(60, 220 - (i - animStart) * 4)))
  }
  result.value = path[path.length - 1] ?? 0
  walking.value = false
  sfx.gong()
}

const gongInfo = computed(() => (result.value === null ? null : GONGS[result.value]!))

const todayText = computed(() => {
  const l = Solar.fromDate(new Date()).getLunar()
  return `今日参照：${l.getMonthInChinese()}月${l.getDayInChinese()} ${l.getTimeZhi()}时`
})
</script>

<template>
  <div class="xlr-wrap">
    <div class="card head-card">
      <h2>小六壬 · 掐指一算</h2>
      <p class="sub">
        诸葛马前课，六宫定吉凶：心里想好要问的事，随口报个数就能起课。
        它是传统速占里最快的一种——梅花易数讲体用互变，小六壬只看落宫，适合问眼前一件具体的小事。
      </p>
      <div class="mode-row">
        <button class="ghost m-btn" :class="{ on: mode === 'one' }" @click="mode = 'one'; sfx.blip()">报一个数</button>
        <button class="ghost m-btn" :class="{ on: mode === 'three' }" @click="mode = 'three'; sfx.blip()">报三个数</button>
        <button class="ghost m-btn" :class="{ on: mode === 'auto' }" @click="mode = 'auto'; sfx.blip()">用时辰自动起课</button>
        <button class="ghost m-btn" :class="{ on: mode === 'manual' }" @click="startManual()">掌上自主掐指</button>
      </div>

      <div v-if="mode === 'one'" class="in-row">
        <input v-model="oneNum" type="number" min="1" placeholder="随口报一个数，如 108" />
      </div>
      <div v-else-if="mode === 'three'" class="in-row three">
        <input v-model="threeNums.a" type="number" min="1" placeholder="天数" />
        <input v-model="threeNums.b" type="number" min="1" placeholder="人数" />
        <input v-model="threeNums.c" type="number" min="1" placeholder="地数" />
      </div>
      <div v-else-if="mode === 'manual'" class="manual-guide">
        <span class="m-tip">自主掐指：以大安起第一步，按「顺时针三指六节」逐节掐算；或直接点按手掌关节。</span>
      </div>
      <div v-if="mode !== 'auto' && mode !== 'manual'" class="in-row">
        <input v-model="question" type="text" placeholder="想问的事（可不填，心里想着也行）" />
      </div>

      <div class="go-row">
        <button v-if="mode !== 'manual'" :disabled="walking" @click="cast()">☯ {{ walking ? '指上飞走…' : '起课' }}</button>
        <div v-else class="manual-actions">
          <button @click="pinchJoint((manualCurrent + 1) % 6)">➔ 掐下一步（第 {{ manualCount + 1 }} 步）</button>
          <button class="ghost small" @click="manualCount = 1; manualCurrent = 0; walkIdx = 0; result = 0; sfx.toggle()">重回大安</button>
        </div>
        <span class="note">{{ todayText }}</span>
      </div>
    </div>

    <div class="card palm-card">
      <div class="card-bar">
        <h3>{{ viewMode === 'hand' ? '诸葛马前 · 三指六节掌诀' : '小六壬 · 六宫轮转盘' }}</h3>
        <div class="view-toggles">
          <button class="ghost small v-toggle" :class="{ on: viewMode === 'hand' }" @click="viewMode = 'hand'; sfx.blip()">✋ 掌诀图</button>
          <button class="ghost small v-toggle" :class="{ on: viewMode === 'wheel' }" @click="viewMode = 'wheel'; sfx.blip()">☯ 六宫盘</button>
        </div>
      </div>

      <!-- 掌诀图视图 -->
      <div v-if="viewMode === 'hand'" class="hand-wrap">
        <div class="hand-diagram">
          <!-- 食指：上节留连(1)，下节大安(0) -->
          <div class="finger f-index">
            <div class="f-cap">食指</div>
            <button
              class="joint" :class="{ hot: walkIdx === 1, done: result === 1, sel: manualCurrent === 1 && mode === 'manual' }"
              @click="pinchJoint(1)"
            >
              <b class="j-name">留连</b>
              <span class="j-judge bad">凶</span>
              <span class="j-ele">巽木</span>
            </button>
            <div class="joint-crease"></div>
            <button
              class="joint" :class="{ hot: walkIdx === 0, done: result === 0, sel: manualCurrent === 0 && mode === 'manual' }"
              @click="pinchJoint(0)"
            >
              <b class="j-name">大安</b>
              <span class="j-judge good">吉</span>
              <span class="j-ele">震木</span>
            </button>
          </div>

          <!-- 中指：上节速喜(2)，下节空亡(5) -->
          <div class="finger f-middle">
            <div class="f-cap">中指</div>
            <button
              class="joint" :class="{ hot: walkIdx === 2, done: result === 2, sel: manualCurrent === 2 && mode === 'manual' }"
              @click="pinchJoint(2)"
            >
              <b class="j-name">速喜</b>
              <span class="j-judge good">吉</span>
              <span class="j-ele">离火</span>
            </button>
            <div class="joint-crease"></div>
            <button
              class="joint" :class="{ hot: walkIdx === 5, done: result === 5, sel: manualCurrent === 5 && mode === 'manual' }"
              @click="pinchJoint(5)"
            >
              <b class="j-name">空亡</b>
              <span class="j-judge bad">凶</span>
              <span class="j-ele">中土</span>
            </button>
          </div>

          <!-- 无名指：上节赤口(3)，下节小吉(4) -->
          <div class="finger f-ring">
            <div class="f-cap">无名指</div>
            <button
              class="joint" :class="{ hot: walkIdx === 3, done: result === 3, sel: manualCurrent === 3 && mode === 'manual' }"
              @click="pinchJoint(3)"
            >
              <b class="j-name">赤口</b>
              <span class="j-judge bad">凶</span>
              <span class="j-ele">兑金</span>
            </button>
            <div class="joint-crease"></div>
            <button
              class="joint" :class="{ hot: walkIdx === 4, done: result === 4, sel: manualCurrent === 4 && mode === 'manual' }"
              @click="pinchJoint(4)"
            >
              <b class="j-name">小吉</b>
              <span class="j-judge mid">小吉</span>
              <span class="j-ele">坎水</span>
            </button>
          </div>

          <div class="palm-belly">
            <span class="palm-title">掐指一算</span>
            <span class="palm-dir">顺时针六节循环 · 自大安起</span>
          </div>
        </div>
      </div>

      <!-- 六宫轮转盘视图 -->
      <div v-else class="palm">
        <button
          v-for="(g, i) in GONGS" :key="g.name"
          class="gong" :class="{ hot: walking && walkIdx === i, done: !walking && result === i }"
          :style="{ '--i': i }"
          @click="peekGong(g)"
        >
          <b>{{ g.name }}</b>
          <span class="judge" :class="{ good: g.judge === '吉', mid: g.judge === '小吉' }">{{ g.judge }}</span>
        </button>
        <div class="palm-core">掐<span>指</span>一<span>算</span></div>
      </div>

      <transition name="popv">
        <div v-if="gongInfo && !walking" class="verdict">
          <span class="tag gold">{{ gongInfo.name }}</span>
          <span class="tag">{{ gongInfo.judge === '小吉' ? '半吉' : gongInfo.judge }}</span>
          <span class="tag">{{ gongInfo.element }}</span>
          <span v-if="question.trim()" class="tag">所问：{{ question.trim().slice(0, 14) }}</span>
          <p class="sub v-text">{{ gongInfo.tip }}</p>
          <blockquote class="v-verse">
            <span class="verse-cap">《马前六星歌》</span>
            {{ gongInfo.verse }}
          </blockquote>
          <div class="seal-row">
            <VermilionSeal title="马前速课" :subtitle="gongInfo.name" />
          </div>
          <p class="note">小六壬答的是「眼前一件事的势」。大事婚姻事业投资，请回八字排盘细看，莫拿速占当终身判决。</p>
        </div>
      </transition>
      <p v-if="walking" class="note center-note">从大安起，指尖正点到第 {{ GONGS[walkIdx]?.name }} 宫…</p>
    </div>
  </div>
</template>

<style scoped>
.xlr-wrap { display: grid; gap: var(--sp-4); }
.head-card .sub { line-height: var(--lh-loose); }
.mode-row { display: flex; gap: var(--sp-2); flex-wrap: wrap; margin: var(--sp-3) 0; }
/* 起课方式＝三枚方章，选中转朱。原来是 999px 胶囊 + 主色底 */
.m-btn { padding: 6px var(--sp-3); }
.m-btn.on {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}

.in-row { display: flex; gap: var(--sp-2); margin-bottom: var(--sp-3); }
.in-row.three { max-width: 420px; }
.in-row input { flex: 1; }
.go-row { display: flex; align-items: center; gap: var(--sp-3); flex-wrap: wrap; }

.palm-card { text-align: center; }
.palm { position: relative; width: 320px; height: 320px; margin: var(--sp-2) auto var(--sp-3); }
/* 六宫盘：六枚方章绕掌心一圈。cos/sin 排位不动，只把发光圆珠改成方章 */
.gong {
  position: absolute;
  width: 84px; height: 84px;
  left: calc(50% + 118px * cos(var(--i) * 60deg - 90deg) - 42px);
  top: calc(50% + 118px * sin(var(--i) * 60deg - 90deg) - 42px);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel);
  color: var(--fg);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  padding: 0; min-height: 0;
  transition: border-color var(--dur-fast) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out),
              color var(--dur-fast) var(--ease-out);
}
.gong:hover { border-color: var(--gold); background: var(--panel-3); }
.gong b { font-family: var(--display); font-size: var(--fs-body); font-weight: 400; letter-spacing: normal; color: var(--fg); }
/* 吉凶三级墨：吉＝朱、小吉＝淡墨、凶＝重墨。字面已写着吉凶，颜色不必再喊一遍 */
.judge { font-size: var(--fs-note); letter-spacing: var(--ls-cap); color: var(--fg); }
.judge.good { color: var(--gold); }
.judge.mid { color: var(--dim); }
/* 指尖正点到的那一宫：整章转朱。原来 scale(1.22) 弹出 + 0 0 26px 光晕 */
.gong.hot {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--inset));
  z-index: 2;
}
.gong.hot b, .gong.hot .judge { color: var(--gold); }
/* 落定之宫：块首三分朱线 + 一圈朱框，替掉 1.8s 一呼一吸的 gong-glow */
.gong.done {
  border-color: var(--gold);
  border-top: var(--rule-head) solid var(--gold);
  outline: var(--rule-hair) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
}
/* 掌心：一圈虚线墨盘。原来 26 秒转满一周，现在钉住不动 */
.palm-core {
  position: absolute; left: 50%; top: 50%;
  transform: translate(-50%, -50%);
  width: 96px; height: 96px;
  border-radius: 50%;
  border: var(--rule-hair) dashed var(--line);
  display: flex; align-items: center; justify-content: center; gap: 3px;
  font-family: var(--display); font-size: var(--fs-body); color: var(--dim);
  letter-spacing: var(--ls-cap);
}

.verdict { margin-top: var(--sp-1); display: flex; flex-wrap: wrap; gap: var(--sp-2); justify-content: center; align-items: baseline; }
.v-text { flex-basis: 100%; max-width: var(--measure); margin: 6px auto 0; line-height: var(--lh-loose); }
.verdict .note { flex-basis: 100%; }
.center-note { letter-spacing: var(--ls-cap); padding-left: var(--ls-cap); }

.card-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
}
.card-bar h3 {
  margin: 0;
  font-size: var(--fs-sub);
  color: var(--fg);
}
.view-toggles {
  display: flex;
  gap: 4px;
}
.v-toggle.on {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
}

/* 掌诀图 */
.hand-wrap {
  display: flex;
  justify-content: center;
  padding: var(--sp-2) 0 var(--sp-3);
}
.hand-diagram {
  display: flex;
  gap: 14px;
  position: relative;
  padding: 16px 20px 58px;
  border: var(--rule-mid) solid var(--line);
  border-radius: var(--r-md);
  background: var(--inset);
}
.finger {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 86px;
}
.f-cap {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--dim);
  margin-bottom: 6px;
}
.joint {
  width: 100%;
  height: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 4px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  cursor: pointer;
  color: var(--fg);
  transition: all var(--dur-fast) var(--ease-out);
}
.joint:hover {
  border-color: var(--gold);
  background: var(--panel-2);
}
.joint-crease {
  width: 65%;
  height: 8px;
  border-top: var(--rule-hair) dashed var(--line);
  margin: 4px 0;
}
.j-name {
  font-family: var(--display);
  font-size: var(--fs-body);
  font-weight: 500;
}
.j-judge {
  font-size: 11px;
}
.j-judge.good { color: var(--gold); }
.j-judge.bad { color: var(--dim); }
.j-judge.mid { color: var(--amber, var(--gold)); }
.j-ele {
  font-size: 10px;
  color: var(--dim);
}

.joint.hot {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 14%, var(--panel));
  color: var(--gold);
}
.joint.hot .j-name { color: var(--gold); }

.joint.done {
  border-color: var(--gold);
  border-top: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--panel));
}

.joint.sel {
  outline: var(--rule-hair) solid var(--gold);
  outline-offset: 2px;
}

.palm-belly {
  position: absolute;
  bottom: 10px;
  left: 16px;
  right: 16px;
  padding-top: 8px;
  border-top: var(--rule-hair) solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: var(--fs-note);
  color: var(--dim);
}
.palm-title {
  font-family: var(--display);
  color: var(--fg);
  letter-spacing: 0.1em;
}

.manual-guide {
  margin-bottom: var(--sp-3);
  padding: 8px 12px;
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
  border-left: var(--rule-head) solid var(--gold);
  font-size: var(--fs-sub);
  color: var(--fg);
  text-align: left;
}
.manual-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.v-verse {
  width: 100%;
  max-width: var(--measure);
  margin: var(--sp-3) auto 0;
  padding: var(--sp-3) var(--sp-4);
  background: var(--inset);
  border-left: var(--rule-head) solid var(--gold);
  font-family: var(--display);
  font-size: var(--fs-sub);
  line-height: var(--lh-loose);
  color: var(--fg);
  text-align: left;
}
.verse-cap {
  display: block;
  font-size: var(--fs-note);
  color: var(--dim);
  margin-bottom: 4px;
}
.seal-row {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: var(--sp-3);
}

.popv-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.popv-enter-from { opacity: 0; transform: translateY(8px); }
.popv-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .gong, .joint, .m-btn, .popv-enter-active { transition: none; }
}

@media (max-width: 560px) {
  .palm { transform: scale(0.86); margin: -14px auto; }
  .hand-diagram { gap: 8px; padding: 12px 10px 52px; }
  .finger { width: 76px; }
  .joint { height: 72px; }
}
</style>
