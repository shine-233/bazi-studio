<script setup lang="ts">
/**
 * 推演长卷：太极生两仪、两仪生四象……直到四柱成盘。
 * 粘性视口 + 单一滚动进度驱动全部七幕（无 GSAP，纯 rAF 读滚动）。
 * 系统减少动效时退化为普通纵向排版。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { TRI_BITS, TRI_NATURE, TRI_WUXING, TRIGRAMS as LIUYAO_TRIGRAMS, nameFromBits } from '../lib/liuyaoExtra'
import type { Trigram } from '../lib/liuyaoExtra'

const wrap = ref<HTMLElement | null>(null)
const progress = ref(0)

/* 六十四卦演易变卦推演器 */
const yaos = ref<number[]>([1, 1, 1, 1, 1, 1]) // 0: 初爻 ... 5: 上爻
const YAONAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']

const bits = computed(() => yaos.value.join(''))
const currentGuaName = computed(() => nameFromBits(bits.value) || '周易六十四卦')

const lowerTrig = computed<Trigram>(() => {
  const b = bits.value.slice(0, 3)
  return (LIUYAO_TRIGRAMS.find((t) => TRI_BITS[t] === b) as Trigram) ?? '乾'
})
const upperTrig = computed<Trigram>(() => {
  const b = bits.value.slice(3, 6)
  return (LIUYAO_TRIGRAMS.find((t) => TRI_BITS[t] === b) as Trigram) ?? '乾'
})

function toggleYao(idx: number): void {
  yaos.value[idx] = yaos.value[idx] === 1 ? 0 : 1
  sfx.woodClack(0.08)
}

function randomizeGua(): void {
  yaos.value = Array.from({ length: 6 }, () => (Math.random() > 0.5 ? 1 : 0))
  sfx.bambooRattle(1.1)
}

function invertAll(): void {
  yaos.value = yaos.value.map((y) => (y === 1 ? 0 : 1))
  sfx.flip(0.04)
}

function reverseAll(): void {
  yaos.value = [...yaos.value].reverse()
  sfx.toggle()
}

function setPreset(type: 'qian' | 'kun' | 'tai' | 'pi'): void {
  const presets: Record<string, number[]> = {
    qian: [1, 1, 1, 1, 1, 1], // 乾为天
    kun: [0, 0, 0, 0, 0, 0], // 坤为地
    tai: [1, 1, 1, 0, 0, 0], // 地天泰
    pi: [0, 0, 0, 1, 1, 1], // 天地否
  }
  yaos.value = [...(presets[type] ?? [1, 1, 1, 1, 1, 1])]
  sfx.chime(330, 1.5, 0.05)
}

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

let ticking = false
function onScroll(): void {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    ticking = false
    const el = wrap.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    const total = el.offsetHeight - window.innerHeight
    progress.value = Math.min(1, Math.max(0, -rect.top / Math.max(1, total)))
  })
}

/** 混沌墨云呼吸相位：模板里直接算 Date.now() 非响应式会冻结画面，改由定时器驱动 */
const chaosWave = ref(0)
let chaosTimer: number | null = null

onMounted(() => {
  if (!reducedMotion) window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  // 减少动效时不启动呼吸动画；250ms 一跳足够顺滑又不至于太密
  if (!reducedMotion) {
    chaosTimer = window.setInterval(() => {
      chaosWave.value = Math.sin(Date.now() / 900)
    }, 250)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  if (chaosTimer !== null) window.clearInterval(chaosTimer)
})

/** 某幕的局部进度 0..1 */
function sp(start: number, end: number): number {
  return Math.min(1, Math.max(0, (progress.value - start) / (end - start)))
}
/** 入场透明度：前段淡入，末段保持（最后一幕不退出） */
function vis(start: number, end: number, hold = 0.08): number {
  const a = sp(start, end)
  const out = progress.value > end + hold ? 1 - sp(end + hold, end + hold + 0.05) : 1
  return Math.min(a, out)
}
const ease = (k: number): number => 1 - Math.pow(1 - k, 3)

// 七幕区间
const S = [
  { start: 0.0, end: 0.12, title: '混沌', text: '天地未分，是一团没有名字的气。' },
  { start: 0.12, end: 0.26, title: '两仪', text: '一动一静，剖出阴阳——清气上升为天，浊气下沉为地。' },
  { start: 0.26, end: 0.4, title: '四象', text: '阳再分太阳少阳，阴再分太阴少阴，四象各踞一方。' },
  { start: 0.4, end: 0.55, title: '八卦', text: '三爻成卦，天地风雷水火山泽，万物有了八个抽屉。' },
  { start: 0.55, end: 0.7, title: '干支', text: '十干十二支如齿轮咬合，时间从此有了刻度与循环。' },
  { start: 0.7, end: 0.85, title: '四柱', text: '年月日时各立一柱，八个字把一个人出生的时刻钉进宇宙坐标。' },
  { start: 0.85, end: 1.0, title: '解盘', text: '每一分怎么来的都写在明处。不服哪个数，去规则页当场拆它。' },
]

const stageVis = computed(() => S.map((s) => vis(s.start, s.end)))

const TRIGRAMS = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷']
const ZHI12 = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const GAN10 = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const PILLARS = [
  { gan: '甲', zhi: '子', label: '年柱' },
  { gan: '丙', zhi: '寅', label: '月柱' },
  { gan: '戊', zhi: '午', label: '日柱' },
  { gan: '庚', zhi: '申', label: '时柱' },
]

const pFinal = computed(() => sp(0.85, 1))
</script>

<template>
  <main class="page">
    <div class="card intro">
      <h2>推演长卷 · 从混沌到八字</h2>
      <p class="sub">
        太极生两仪，两仪生四象，四象生八卦——往下慢慢滚，看八字是怎么一步步从一团气里长出来的。
      </p>
    </div>

    <!-- 减少动效：退化为纵向章节 -->
    <div v-if="reducedMotion" class="fallback">
      <div v-for="s in S" :key="s.title" class="card fb-card">
        <h3 class="gold-t">{{ s.title }}</h3>
        <p class="sub">{{ s.text }}</p>
      </div>
    </div>

    <div v-else ref="wrap" class="scroll-stage">
      <div class="sticky">
        <svg viewBox="0 0 640 420" class="scene" role="img" aria-label="八字推演过程动画">
          <!-- 0 混沌：三圈呼吸的墨线。原来是一团 radialGradient（青→褐→透明）的雾，
               刻本里没有雾，只有线——一团没有名字的气就画成几圈还没定形的圈 -->
          <g :style="{ opacity: stageVis[0] }">
            <circle cx="320" cy="210" :r="70 + chaosWave * 4" class="chaos-ring" />
            <circle cx="320" cy="210" :r="48 + chaosWave * 3" class="chaos-ring" />
            <circle cx="320" cy="210" :r="26 + chaosWave * 2" class="chaos-ring" />
            <text x="320" y="330" class="cap" :style="{ opacity: stageVis[0] }">混沌 · 无名之气</text>
          </g>

          <!-- 1 两仪：太极分黑白。原来两半是死值 #e9e4d5 / #232a3a，深色主题上反着看 -->
          <g :style="{ opacity: stageVis[1] }">
            <g :style="{ transform: `rotate(${sp(0.12, 0.26) * 180}deg)`, transformOrigin: '320px 210px' }">
              <circle cx="320" cy="210" r="86" class="taiji-ring" />
              <path d="M320 124 A86 86 0 0 1 320 296 A43 43 0 0 1 320 210 A43 43 0 0 0 320 124" class="f-paper" />
              <path d="M320 124 A86 86 0 0 0 320 296 A43 43 0 0 0 320 210 A43 43 0 0 1 320 124" class="f-ink" />
              <circle cx="320" cy="167" r="9" class="f-ink" />
              <circle cx="320" cy="253" r="9" class="f-paper" />
            </g>
            <text x="320" y="330" class="cap" :style="{ opacity: stageVis[1] }">两仪 · 一动一静</text>
          </g>

          <!-- 2 四象：四个两爻符号 -->
          <g :style="{ opacity: stageVis[2] }">
            <g
              v-for="(sym, i) in [
                { x: 320, y: 128, lines: [1, 1], name: '太阳' },
                { x: 428, y: 210, lines: [1, 0], name: '少阳' },
                { x: 320, y: 292, lines: [0, 1], name: '少阴' },
                { x: 212, y: 210, lines: [0, 0], name: '太阴' },
              ]"
              :key="sym.name"
              :style="{
                opacity: Math.max(0, sp(0.26, 0.4) * 1.6 - i * 0.18),
                transform: `scale(${0.4 + ease(sp(0.26, 0.4)) * 0.6})`,
                transformOrigin: `${sym.x}px ${sym.y}px`,
              }"
            >
              <rect
                v-for="(ln, li) in sym.lines"
                :key="li"
                :x="sym.x - 26" :y="sym.y - 14 + li * 16"
                :width="ln ? 52 : 22" height="10" rx="1"
                :class="ln ? 'yao-yang' : 'yao-yin'"
              />
              <text :x="sym.x" :y="sym.y + 44" class="cap small">{{ sym.name }}</text>
            </g>
            <text x="320" y="366" class="cap" :style="{ opacity: stageVis[2] }">四象 · 太阳少阳太阴少阴</text>
          </g>

          <!-- 3 八卦 -->
          <g :style="{ opacity: stageVis[3] }">
            <g
              v-for="(t, i) in TRIGRAMS"
              :key="t"
              :style="{
                opacity: Math.max(0, sp(0.4, 0.55) * 1.8 - i * 0.12),
                transform: `rotate(${(1 - ease(sp(0.4, 0.55))) * -220 + i * 45}deg) translate(0, -128px)`,
                transformOrigin: '320px 210px',
              }"
            >
              <text x="320" y="210" class="trig">{{ t }}</text>
            </g>
            <circle cx="320" cy="210" r="30" class="trig-hub" />
            <text x="320" y="216" text-anchor="middle" class="trig taiji-ch">☯</text>
            <text x="320" y="366" class="cap" :style="{ opacity: stageVis[3] }">八卦 · 万物的八个抽屉</text>
          </g>

          <!-- 4 干支双环 -->
          <g :style="{ opacity: stageVis[4] }">
            <g
              v-for="(z, i) in ZHI12"
              :key="'z' + z"
              :style="{
                opacity: Math.max(0, sp(0.55, 0.7) * 2 - i * 0.1),
                transform: `rotate(${i * 30 + (1 - ease(sp(0.55, 0.7))) * -160}deg) translate(0, -140px)`,
                transformOrigin: '320px 210px',
              }"
            >
              <text x="320" y="216" class="zhi-t">{{ z }}</text>
            </g>
            <g
              v-for="(g, i) in GAN10"
              :key="'g' + g"
              :style="{
                opacity: Math.max(0, sp(0.55, 0.7) * 2 - i * 0.12),
                transform: `rotate(${-i * 36 + (1 - ease(sp(0.55, 0.7))) * 200}deg) translate(0, -92px)`,
                transformOrigin: '320px 210px',
              }"
            >
              <text x="320" y="214" class="gan-t">{{ g }}</text>
            </g>
            <text x="320" y="366" class="cap" :style="{ opacity: stageVis[4] }">天干地支 · 时间的齿轮</text>
          </g>

          <!-- 5 四柱 -->
          <g :style="{ opacity: stageVis[5] }">
            <g
              v-for="(pl, i) in PILLARS"
              :key="pl.label"
              :style="{
                opacity: Math.max(0, sp(0.7, 0.85) * 2.2 - i * 0.28),
                transform: `translateY(${(1 - ease(sp(0.7, 0.85))) * 60}px)`,
              }"
            >
              <rect :x="196 + i * 66" :y="118" width="46" height="150" rx="2" class="pillar-box" />
              <text :x="219 + i * 66" y="168" class="pillar-gan">{{ pl.gan }}</text>
              <text :x="219 + i * 66" y="228" class="pillar-zhi">{{ pl.zhi }}</text>
              <text :x="219 + i * 66" y="292" class="cap small">{{ pl.label }}</text>
            </g>
            <text x="320" y="352" class="cap" :style="{ opacity: stageVis[5] }">四柱八字 · 出生时刻的宇宙坐标</text>
          </g>

          <!-- 6 解盘。原来底环是 rgba(139,147,167,0.3)、进度环是 #5eead4 的霓虹青圆头 -->
          <g :style="{ opacity: stageVis[6] }">
            <circle cx="320" cy="196" r="86" class="score-track" />
            <circle
              cx="320" cy="196" r="86" class="score-arc"
              stroke-dasharray="264" :stroke-dashoffset="264 - ease(pFinal) * 232"
              transform="rotate(-90 320 196)"
            />
            <text x="320" y="206" text-anchor="middle" class="score-t">{{ Math.round(ease(pFinal) * 88) }}</text>
            <text x="320" y="330" class="cap" :style="{ opacity: stageVis[6] }">分数怎么算的，规则页里全有</text>
          </g>
        </svg>

        <a
          href="#/chart"
          class="go-btn"
          :class="{ show: sp(0.95, 1) > 0 }"
          :style="{ opacity: sp(0.95, 1) }"
          @click="sfx.ding()"
        >去排你的盘 →</a>

        <!-- 幕间字幕 -->
        <div class="caption">
          <transition name="capfade" mode="out-in">
            <div :key="Math.min(6, Math.floor(progress * 7.2) || 0)" class="cap-inner">
              <b class="gold-t">{{ S[Math.min(6, Math.floor(progress * 7.2))]!.title }}</b>
              <span class="sub">{{ S[Math.min(6, Math.floor(progress * 7.2))]!.text }}</span>
            </div>
          </transition>
        </div>

        <!-- 进度轴 -->
        <div class="rail">
          <div class="rail-fill" :style="{ height: `${progress * 100}%` }"></div>
          <div
            v-for="(s, i) in S"
            :key="s.title"
            class="rail-dot"
            :class="{ on: progress >= s.start - 0.02 }"
            :style="{ top: `${(s.start + 0.04) * 100}%` }"
          >{{ i + 1 }}</div>
        </div>
      </div>
    </div>

    <!-- 六十四卦演易变卦推演器 -->
    <section class="card transformer-card" aria-label="六十四卦动爻推演台">
      <div class="tf-head">
        <span class="tf-seal">易</span>
        <div>
          <h2>六十四卦动爻推演台 · 触爻生变</h2>
          <p class="sub">点击任一爻画可翻转阴阳（阳爻 变 阴爻），体验《周易》时空流转与动爻演化之妙</p>
        </div>
      </div>

      <div class="tf-body">
        <!-- 卦画实体架 (上爻至初爻) -->
        <div class="gua-rack">
          <div
            v-for="idx in [5, 4, 3, 2, 1, 0]"
            :key="idx"
            class="yao-line-row"
            :class="{ yang: yaos[idx] === 1, yin: yaos[idx] === 0 }"
            :title="`点击翻转${YAONAMES[idx]}（当前为${yaos[idx] === 1 ? '阳爻' : '阴爻'}）`"
            @click="toggleYao(idx)"
          >
            <span class="yao-name">{{ YAONAMES[idx] }}</span>
            <div class="yao-bar">
              <!-- 阳爻：一条整画 -->
              <div v-if="yaos[idx] === 1" class="bar-yang"></div>
              <!-- 阴爻：两段断画 -->
              <div v-else class="bar-yin">
                <span class="yin-seg"></span>
                <span class="yin-gap"></span>
                <span class="yin-seg"></span>
              </div>
            </div>
            <span class="yao-state">{{ yaos[idx] === 1 ? '九 · 阳' : '六 · 阴' }}</span>
          </div>
        </div>

        <!-- 卦义与时空推演面板 -->
        <div class="gua-info-panel">
          <div class="gua-title-row">
            <span class="gua-main-name">{{ currentGuaName }}</span>
            <span class="tag gold">{{ upperTrig }}上{{ lowerTrig }}下</span>
          </div>

          <div class="trig-breakdown">
            <div class="tb-item">
              <span class="tb-cap">上卦（外卦）</span>
              <b>{{ upperTrig }} · {{ TRI_NATURE[upperTrig] }}</b>
              <small>五行属{{ TRI_WUXING[upperTrig] }}</small>
            </div>
            <div class="tb-sep">☷</div>
            <div class="tb-item">
              <span class="tb-cap">下卦（内卦）</span>
              <b>{{ lowerTrig }} · {{ TRI_NATURE[lowerTrig] }}</b>
              <small>五行属{{ TRI_WUXING[lowerTrig] }}</small>
            </div>
          </div>

          <div class="tf-tools">
            <button class="ghost tf-btn" @click="randomizeGua">🎲 随机得卦</button>
            <button class="ghost tf-btn" @click="invertAll">☯ 错卦（阴阳反转）</button>
            <button class="ghost tf-btn" @click="reverseAll">⚡ 综卦（上下颠倒）</button>
            <button class="ghost tf-btn" @click="setPreset('tai')">地天泰</button>
            <button class="ghost tf-btn" @click="setPreset('qian')">乾为天</button>
            <button class="ghost tf-btn" @click="setPreset('kun')">坤为地</button>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
/* 推演长卷 · v3「朱墨刻本」
   v2 的账：混沌是一团 radialGradient 雾（青 + 褐）；太极两半写死 #e9e4d5 / #232a3a；
   四象的爻是 #e8c473 金条与 #3a4258 蓝灰条，圆角 3；八卦中心一圈 rgba(232,196,115,0.1)；
   四柱是 10 圆角的金框；解盘环是 #5eead4 霓虹青圆头；「去排你的盘」是 999px 金渐变胶囊
   加 0 6px 22px 的投影，悬停 brightness(1.1)；进度轴是青→金渐变、圆点带 0 0 10px 光晕；
   字幕转场 transition: all 0.45s 带上下位移。
   v3：阴阳＝纸与墨（跟着主题走，深色纸上自动反过来），阳爻朱、阴爻墨；
   环是线不是光；按钮就是全站那枚朱印；轴上是七个方号，进度是一道朱。 */
.intro { padding-bottom: var(--sp-2); }
.scroll-stage { height: 520vh; position: relative; }
.sticky {
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.scene { width: min(92vw, 760px); max-height: 86vh; }

/* SVG 内部的字号是 viewBox 用户单位（640×420 再整体缩放），不是 CSS px，
   所以这里留数字；--fs-* 那套是排版用的，塞进来会跟着缩放乱掉。 */
.cap {
  font-family: var(--display);
  font-size: 19px;
  fill: var(--dim);
  text-anchor: middle;
  letter-spacing: var(--ls-cap);
}
.cap.small { font-size: 12px; letter-spacing: 0.12em; }

/* 一团还没定形的气：三圈细墨线 */
.chaos-ring { fill: none; stroke: var(--line); stroke-width: 1; }
/* 阴阳两色即纸与墨——六套主题各自的纸、各自的墨 */
.f-paper { fill: var(--inset); }
.f-ink { fill: var(--fg); }
.taiji-ring { fill: none; stroke: var(--gold); stroke-width: 1; }
/* 阳爻朱、阴爻墨：这是全站「朱作批注、墨作结构」的同一条规矩 */
.yao-yang { fill: var(--gold); }
.yao-yin { fill: var(--fg); }
.trig-hub { fill: color-mix(in srgb, var(--gold) 10%, transparent); }
.taiji-ch { font-size: 26px; }

.trig { font-size: 30px; fill: var(--gold); text-anchor: middle; dominant-baseline: central; }
.zhi-t { font-size: 17px; fill: var(--fg); text-anchor: middle; dominant-baseline: central; font-family: var(--display); }
.gan-t { font-size: 13px; fill: var(--dim); text-anchor: middle; dominant-baseline: central; }
.pillar-box { fill: color-mix(in srgb, var(--gold) 6%, transparent); stroke: var(--gold); stroke-width: 1; }
.pillar-gan { font-size: 24px; fill: var(--gold); text-anchor: middle; font-family: var(--display); }
.pillar-zhi { font-size: 24px; fill: var(--teal); text-anchor: middle; font-family: var(--display); }
/* 评分环：底是墨槽色，进度是一道朱，方头 */
.score-track { fill: none; stroke: var(--bar); stroke-width: 7; }
.score-arc { fill: none; stroke: var(--gold); stroke-width: 7; }
.score-t { font-size: 44px; fill: var(--gold); text-anchor: middle; font-family: var(--display); dominant-baseline: central; }

/* 这枚 <a> 就按全站主按钮那枚朱印来，原来是金渐变胶囊 + 投影 */
.go-btn {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: 6%;
  padding: 10px var(--sp-4);
  border: var(--rule-hair) solid var(--btn-b);
  border-radius: var(--r-sm);
  background: var(--btn-a);
  color: var(--btn-ink);
  font-family: var(--display);
  font-size: var(--fs-sub);
  letter-spacing: var(--ls-cap);
  text-decoration: none;
  transition: background-color var(--dur-fast) var(--ease-out);
  /* 淡入完成前禁点，避免透明按钮被误触 */
  pointer-events: none;
}
.go-btn.show { pointer-events: auto; }
.go-btn:hover { text-decoration: none; background: var(--btn-b); }

.caption {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: 13%;
  text-align: center;
  width: min(86vw, 560px);
  pointer-events: none;
}
.cap-inner { display: flex; flex-direction: column; gap: 4px; }
/* .gold-t 全站没定过，这里两处（回退章节标题与字幕幕名）原来是空挂的 */
.gold-t { color: var(--gold); font-family: var(--display); }
.capfade-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.capfade-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.capfade-enter-from, .capfade-leave-to { opacity: 0; }

.rail {
  position: absolute;
  right: max(18px, env(safe-area-inset-right));
  top: 50%;
  transform: translateY(-50%);
  height: 46vh;
  width: 26px;
}
.rail::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 0; bottom: 0;
  width: var(--rule-mid);
  transform: translateX(-50%);
  background: var(--line);
}
/* 进度是一道朱，压在墨轴上；高度直接跟滚动，不再补一层 0.1s 过渡 */
.rail-fill {
  position: absolute;
  left: 50%;
  top: 0;
  width: var(--rule-mid);
  transform: translateX(-50%);
  background: var(--gold);
}
/* 七个方号，像卷上标的页码；原来是带光晕的圆点 */
.rail-dot {
  position: absolute;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 20px; height: 20px;
  border-radius: var(--r-sm);
  background: var(--card-2);
  border: var(--rule-hair) solid var(--line);
  color: var(--dim);
  font-family: var(--mono);
  font-size: var(--fs-note);
  display: flex; align-items: center; justify-content: center;
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.rail-dot.on { border-color: var(--gold); color: var(--gold); }

.fallback { display: flex; flex-direction: column; gap: var(--sp-3); margin-top: var(--sp-3); }
.fb-card { padding: var(--sp-4); }

@media (prefers-reduced-motion: reduce) {
  .go-btn, .rail-dot, .capfade-enter-active, .capfade-leave-active { transition: none; }
}

@media (max-width: 720px) {
  .rail { display: none; }
  .cap { font-size: 14px; }
  .tf-body { grid-template-columns: 1fr; }
}

/* 六十四卦演易推演台 */
.transformer-card {
  margin-top: var(--sp-6);
  border-top: var(--rule-mid) solid var(--gold);
}
.tf-head {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-bottom: var(--sp-4);
}
.tf-seal {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-weight: 700;
  font-size: 1.1rem;
  border-radius: var(--r-sm);
  flex: none;
}
.tf-body {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--sp-6);
  align-items: center;
}

/* 卦画实体架 */
.gua-rack {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--inset);
  padding: var(--sp-4);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  user-select: none;
}
.yao-line-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  cursor: pointer;
  padding: 4px var(--sp-2);
  border-radius: var(--r-sm);
  transition: background-color var(--dur-fast) var(--ease-out);
}
.yao-line-row:hover {
  background: color-mix(in srgb, var(--gold) 10%, var(--inset));
}
.yao-name {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
  width: 36px;
  text-align: center;
}
.yao-bar {
  flex: 1;
  height: 18px;
  display: flex;
  align-items: center;
}
.bar-yang {
  width: 100%;
  height: 10px;
  background: var(--gold);
  border-radius: 1px;
}
.bar-yin {
  width: 100%;
  height: 10px;
  display: flex;
  gap: 16px;
}
.yin-seg {
  flex: 1;
  background: var(--fg);
  border-radius: 1px;
}
.yin-gap {
  width: 18px;
}
.yao-state {
  font-family: var(--serif);
  font-size: var(--fs-note);
  color: var(--dim);
  width: 52px;
  text-align: right;
}

/* 卦义与时空推演面板 */
.gua-info-panel {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.gua-title-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.gua-main-name {
  font-family: var(--display);
  font-size: 1.8rem;
  font-weight: 700;
  color: var(--fg);
}
.trig-breakdown {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  background: var(--card-2);
  padding: var(--sp-3) var(--sp-4);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
}
.tb-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tb-cap {
  font-size: var(--fs-note);
  color: var(--dim);
}
.tb-item b {
  font-family: var(--display);
  font-size: 1.1rem;
  color: var(--fg);
}
.tb-item small {
  color: var(--gold);
}
.tb-sep {
  font-size: 1.4rem;
  color: var(--line);
}
.tf-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tf-btn {
  font-size: var(--fs-sub);
  padding: 4px 10px;
}
</style>
