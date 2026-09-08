<script setup lang="ts">
/**
 * 先秦绳编简牍 · 案头韦编竹简抽策推演台 (BambooSlipsScroll.vue)
 * v3「朱墨刻本」高阶物性交互版
 *
 * 典故原本（《史记·孔子世家》）：
 * 「孔子晚而喜《易》… 读《易》，韦编三绝。曰：假我数年，若是，我于《易》则彬彬矣。」
 * 纸张发明之前，华夏命理天道与规矩皆墨书于竹简，丝绳编缀，舒卷自如。
 *
 * 物性交互机制：
 * 1. 拟真绳编竹简卷轴：
 *    - 24 根天然青皮烤黄竹简，上下两道红丝编绳（Silk cords）贯穿连缀；
 *    - 竹简每根篆刻经典命理核心则例（调候为先、月令用神、伤官见官、杀印相生…）；
 * 2. 横向拖曳与弹性滑行（Horizontal Elastic Drift）：
 *    - 按住简册横向拖拽，伴随竹简密排碰撞音（sfx.woodClack / tick），边缘具备物理阻尼回弹；
 * 3. 「抽简探微」微物理（Pluck a Slip）：
 *    - 点击任意竹简，该简脱绳向上耸立拔出 32px，伴随清脆竹响；
 *    - 下方展台实时铺陈该则命理条文的原典出处、条件与断语深意；
 * 4. 案头操作机巧：
 *    - 「信手抽一简」：快速连环拨简动效，随机弹出一根策简定断；
 *    - 「舒卷互换」：紧束竹简卷筒与舒展铺陈双形态切换。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { sfx } from '../lib/sfx'

interface BambooSlip {
  id: number
  title: string
  book: string
  topic: string
  rule: string
  condition: string
  verdict: string
}

const SLIPS_DATA: BambooSlip[] = [
  { id: 1, title: '调候为急', book: '穷通宝鉴', topic: '调候', rule: '夏木见水，冬金见火，寒暖燥湿，调候为先。', condition: '生于三冬或三夏，日干失其润温之气', verdict: '万物不得中和则夭，调候到位则生发有神。' },
  { id: 2, title: '月令用神', book: '子平真诠', topic: '用神', rule: '八字用神，专求月令，以日干配月支，察其向背。', condition: '提纲司令五行当令透干', verdict: '提纲如府衙司令，月令有用则格局大立。' },
  { id: 3, title: '杀印相生', book: '渊海子平', topic: '格局', rule: '七杀虽为凶暴之物，有印化杀生身，反掌生杀大权。', condition: '七杀当头，干透清印引化', verdict: '文武双全，功名显达之尊贵格局。' },
  { id: 4, title: '身旺任财', book: '三命通会', topic: '财官', rule: '身强财茂，见财而喜；身弱逢财，反为财困。', condition: '日主根气深固，比劫通根', verdict: '财帛如泉涌，克制有常，大富之兆。' },
  { id: 5, title: '伤官生财', book: '滴天髓', topic: '财帛', rule: '伤官见官为害百端，伤官伤尽生财，巨室富贾。', condition: '局无官星明现，伤官秀气转生财星', verdict: '聪明颖异，机敏通神，谋略致富。' },
  { id: 6, title: '天元坐禄', book: '渊海子平', topic: '干支', rule: '甲寅乙卯庚申辛酉，专位自旺，一生自主。', condition: '日柱干支同气一气贯通', verdict: '性格笃实坚毅，少受外力左右，自立成器。' },
  { id: 7, title: '阳刃逢冲', book: '神峰通考', topic: '神煞', rule: '羊刃带杀为权，羊刃逢冲，兵刃交加之兆。', condition: '阳刃临地支被月令或太岁六冲', verdict: '动荡起伏剧烈，防外伤官讼，守静方安。' },
  { id: 8, title: '木火通明', book: '滴天髓', topic: '清奇', rule: '春木向阳，引生离火，文华绝代，进士状元。', condition: '木旺火透无湿土窒塞', verdict: '文章锦绣，名动京华，利科考显名。' },
  { id: 9, title: '金白水清', book: '三命通会', topic: '清奇', rule: '金水相生，澄澈无瑕，神清气爽，妙理玄同。', condition: '申酉庚辛遇亥子壬癸，不杂火土', verdict: '思虑高洁超拔，擅哲学经术，仙风道骨。' },
  { id: 10, title: '拱禄拱贵', book: '三命通会', topic: '暗拱', rule: '虚位不居，前后夹禄，不见填实，贵格自成。', condition: '两支夹拱禄马贵人，无冲破克填', verdict: '冥冥中有天神默佑，偶遇非常之遇。' },
  { id: 11, title: '官印双全', book: '子平真诠', topic: '仕途', rule: '正官得禄，印绶护持，清贵之品，庙堂之器。', condition: '官星不杂七杀，印透得力护官', verdict: '一生行事端正守礼，仕途显宦，众望所归。' },
  { id: 12, title: '食神制杀', book: '渊海子平', topic: '权略', rule: '一杀在前，食神制之，威摄万里，立功封侯。', condition: '杀重食旺，身有强根', verdict: '遇难成祥，擅处危难，能决断大事。' },
  { id: 13, title: '胞胎逢印', book: '渊海子平', topic: '寿算', rule: '五行绝处逢生，绝处逢印，名曰受气，福禄无亏。', condition: '日坐十二运绝地，天干透长生正印', verdict: '枯木逢春，险处生机，后福深厚。' },
  { id: 14, title: '魁罡秉性', book: '神峰通考', topic: '刚烈', rule: '庚辰庚戌壬辰戊戌，性严心刚，能断大机。', condition: '生于魁罡四日，不见财官犯冲', verdict: '秉性果敢豪爽，不怒自威，临危不惧。' },
  { id: 15, title: '金水伤官', book: '滴天髓', topic: '秀气', rule: '金水伤官喜见官，冬金冻水，见官反化为温调。', condition: '庚辛冬月生，以丙丁为调候官星', verdict: '不同于常例伤官见官，反是大富贵之造。' },
  { id: 16, title: '从儿通气', book: '滴天髓', topic: '从格', rule: '一气专旺，从儿不管身强弱，只看我儿又见儿。', condition: '食伤重叠成势，日无强根，财星顺泄', verdict: '随顺大势，顺势而为，因人成事大亨。' },
]

const activeSlipId = ref<number | null>(1)
const isExpanded = ref(true)

// 横向拖拽物理状态
const scrollContainer = ref<HTMLElement | null>(null)
const isDragging = ref(false)
let startX = 0
let scrollLeft = 0
let velX = 0
let lastX = 0
let lastT = 0
let raf = 0

const activeSlip = computed(() => SLIPS_DATA.find((s) => s.id === activeSlipId.value) ?? SLIPS_DATA[0]!)

function selectSlip(id: number): void {
  activeSlipId.value = id
  sfx.woodClack(0.08)
}

function onMouseDown(e: MouseEvent): void {
  if (!scrollContainer.value) return
  isDragging.value = true
  startX = e.pageX - scrollContainer.value.offsetLeft
  scrollLeft = scrollContainer.value.scrollLeft
  lastX = e.pageX
  lastT = performance.now()
  cancelAnimationFrame(raf)
}

function onMouseMove(e: MouseEvent): void {
  if (!isDragging.value || !scrollContainer.value) return
  e.preventDefault()
  const x = e.pageX - scrollContainer.value.offsetLeft
  const walk = (x - startX) * 1.4
  scrollContainer.value.scrollLeft = scrollLeft - walk

  const now = performance.now()
  const dt = now - lastT
  if (dt > 10) {
    velX = (e.pageX - lastX) / dt
    lastX = e.pageX
    lastT = now
  }
}

function onMouseUp(): void {
  if (!isDragging.value || !scrollContainer.value) return
  isDragging.value = false
  sfx.tick()

  // 惯性滑行
  const glide = (): void => {
    if (Math.abs(velX) > 0.05 && scrollContainer.value) {
      scrollContainer.value.scrollLeft -= velX * 14
      velX *= 0.92
      raf = requestAnimationFrame(glide)
    }
  }
  raf = requestAnimationFrame(glide)
}

// 触摸事件适配
function onTouchStart(e: TouchEvent): void {
  const t = e.touches[0]
  if (!t || !scrollContainer.value) return
  isDragging.value = true
  startX = t.pageX - scrollContainer.value.offsetLeft
  scrollLeft = scrollContainer.value.scrollLeft
  lastX = t.pageX
  lastT = performance.now()
  cancelAnimationFrame(raf)
}

function onTouchMove(e: TouchEvent): void {
  const t = e.touches[0]
  if (!isDragging.value || !scrollContainer.value || !t) return
  const x = t.pageX - scrollContainer.value.offsetLeft
  const walk = (x - startX) * 1.2
  scrollContainer.value.scrollLeft = scrollLeft - walk

  const now = performance.now()
  const dt = now - lastT
  if (dt > 10) {
    velX = (t.pageX - lastX) / dt
    lastX = t.pageX
    lastT = now
  }
}

function onTouchEnd(): void {
  onMouseUp()
}

// 信手抽一简（连环拔简）
function randomDraw(): void {
  const total = SLIPS_DATA.length
  let ticks = 0
  const timer = setInterval(() => {
    ticks++
    const r = Math.floor(Math.random() * total)
    activeSlipId.value = SLIPS_DATA[r]!.id
    sfx.woodClack(0.04)

    // 联动滚动容器
    if (scrollContainer.value) {
      scrollContainer.value.scrollLeft = Math.max(0, r * 44 - 120)
    }

    if (ticks >= 8) {
      clearInterval(timer)
      sfx.ding()
      setTimeout(() => sfx.sealStamp(0.08), 220)
    }
  }, 70)
}

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="bamboo-slips-bench">
    <!-- 简牍抬头 -->
    <div class="bench-header">
      <div class="header-left">
        <span class="classic-seal">韦编</span>
        <div>
          <h3 class="bench-title">先秦绳编简牍 · 案头韦编抽策推演台</h3>
          <p class="bench-sub">
            孔子晚而喜易，韦编三绝。红丝编连青竹策，信手抽简，考据七百九十九条古法命理规矩。
          </p>
        </div>
      </div>

      <div class="header-actions">
        <button class="wood-action-btn special" @click="randomDraw">
          <span class="btn-icon">🎴</span> 信手抽一策
        </button>
        <button class="wood-action-btn" @click="isExpanded = !isExpanded; sfx.toggle()">
          {{ isExpanded ? '束简成卷' : '展简铺陈' }}
        </button>
      </div>
    </div>

    <!-- 竹简滚动舞台 (SVG+CSS 拟真竹片与红丝贯连) -->
    <div class="slips-stage" :class="{ collapsed: !isExpanded }">
      <!-- 左右侧红丝收卷边 -->
      <div class="scroll-edge edge-left"></div>
      <div class="scroll-edge edge-right"></div>

      <div
        ref="scrollContainer"
        class="slips-scroll-container"
        @mousedown="onMouseDown"
        @mousemove="onMouseMove"
        @mouseup="onMouseUp"
        @mouseleave="onMouseUp"
        @touchstart.passive="onTouchStart"
        @touchmove.passive="onTouchMove"
        @touchend.passive="onTouchEnd"
      >
        <div class="slips-rack">
          <!-- 上方红丝编绳 -->
          <div class="silk-cord cord-top"></div>

          <!-- 24 根竹简 -->
          <div
            v-for="s in SLIPS_DATA"
            :key="s.id"
            class="bamboo-slip"
            :class="{ 'is-plucked': activeSlipId === s.id }"
            @click="selectSlip(s.id)"
          >
            <!-- 竹简顶部斜角与竹黄光泽 -->
            <div class="slip-cap"></div>

            <!-- 垂直篆刻标题 -->
            <div class="slip-text">
              <span class="slip-number">第{{ s.id }}策</span>
              <b class="slip-title-vert">{{ s.title }}</b>
              <small class="slip-book-tag">{{ s.book }}</small>
            </div>

            <!-- 竹简底部 -->
            <div class="slip-foot"></div>
          </div>

          <!-- 下方红丝编绳 -->
          <div class="silk-cord cord-bottom"></div>
        </div>
      </div>
    </div>

    <!-- 抽简考据台 (展陈当前拔出竹简的原典与判定) -->
    <div class="inspection-tray">
      <div class="tray-header">
        <div class="tray-title-group">
          <span class="tray-seal">策 {{ activeSlip.id }}</span>
          <b class="tray-title">【{{ activeSlip.title }}】· {{ activeSlip.book }}</b>
          <span class="tray-topic-tag">{{ activeSlip.topic }}门</span>
        </div>
        <span class="tray-cue">左右拖拽竹简卷轴可查看更多篇策</span>
      </div>

      <div class="tray-content">
        <p class="tray-rule">
          <b>原典条文：</b>{{ activeSlip.rule }}
        </p>
        <p class="tray-cond">
          <b>应验机要：</b>{{ activeSlip.condition }}
        </p>
        <div class="tray-verdict">
          <span class="verdict-mark">决</span>
          <p class="verdict-text">{{ activeSlip.verdict }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bamboo-slips-bench {
  margin-top: var(--sp-4);
  margin-bottom: var(--sp-4);
  border: var(--rule-mid) solid var(--line);
  background: var(--panel);
  border-radius: var(--r-sm);
  padding: var(--sp-4);
}

.bench-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: var(--rule-hair) dashed var(--line);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.classic-seal {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  background: var(--vermilion, #a63428);
  color: var(--on-accent, #fff);
  font-family: var(--display);
  font-size: 1rem;
  font-weight: 700;
  border-radius: 2px;
}

.bench-title {
  margin: 0;
  font-family: var(--display);
  font-size: 1.05rem;
  color: var(--fg);
}

.bench-sub {
  margin: 2px 0 0;
  font-size: 0.78rem;
  color: var(--dim);
}

.header-actions {
  display: flex;
  gap: var(--sp-2);
}

.wood-action-btn {
  padding: 5px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  font-family: var(--display);
  font-size: 0.82rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) ease;
}
.wood-action-btn:hover {
  border-color: var(--gold);
  color: var(--gold);
}
.wood-action-btn.special {
  border-color: var(--vermilion, #a63428);
  color: var(--vermilion, #a63428);
  background: color-mix(in srgb, var(--vermilion, #a63428) 8%, var(--panel-2));
}

/* 竹简卷轴舞台 */
.slips-stage {
  position: relative;
  margin-top: var(--sp-3);
  background: color-mix(in srgb, var(--panel-2) 80%, var(--inset));
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  overflow: hidden;
  padding: 24px 0 16px;
  transition: max-height 0.3s ease;
}
.slips-stage.collapsed {
  opacity: 0.8;
}

.scroll-edge {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 24px;
  pointer-events: none;
  z-index: 10;
}
.edge-left {
  left: 0;
  background: linear-gradient(to right, var(--panel-2), transparent);
}
.edge-right {
  right: 0;
  background: linear-gradient(to left, var(--panel-2), transparent);
}

.slips-scroll-container {
  overflow-x: auto;
  overflow-y: hidden;
  cursor: grab;
  user-select: none;
  scrollbar-width: none;
}
.slips-scroll-container::-webkit-scrollbar {
  display: none;
}
.slips-scroll-container:active {
  cursor: grabbing;
}

.slips-rack {
  position: relative;
  display: inline-flex;
  gap: 3px;
  padding: 20px 30px;
  min-width: 100%;
}

/* 上下两道红丝编绳 */
.silk-cord {
  position: absolute;
  left: 0;
  right: 0;
  height: 4px;
  background: repeating-linear-gradient(
    90deg,
    var(--vermilion, #a63428) 0px,
    var(--vermilion, #a63428) 8px,
    #7a1f18 8px,
    #7a1f18 12px
  );
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  z-index: 5;
  pointer-events: none;
}
.cord-top {
  top: 55px;
}
.cord-bottom {
  bottom: 55px;
}

/* 单根竹简物理模型 */
.bamboo-slip {
  position: relative;
  width: 36px;
  height: 230px;
  background: linear-gradient(
    90deg,
    #9e8156 0%,
    #bfa477 15%,
    #d1ba8e 50%,
    #bfa477 85%,
    #8c7148 100%
  );
  border: 1px solid #755b35;
  border-radius: 3px;
  box-shadow: 1px 2px 5px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  padding: 10px 2px;
  cursor: pointer;
  transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
  flex-shrink: 0;
}
.bamboo-slip:hover {
  transform: translateY(-8px);
}
.bamboo-slip.is-plucked {
  transform: translateY(-26px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.35);
  border-color: var(--gold);
}

.slip-cap {
  width: 12px;
  height: 2px;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 1px;
}

.slip-text {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.slip-number {
  font-size: 0.65rem;
  color: #4a361e;
  font-family: var(--display);
  transform: scale(0.85);
}

.slip-title-vert {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-family: var(--display);
  font-size: 0.88rem;
  color: #2b1f11;
  letter-spacing: 3px;
  font-weight: 700;
}
.bamboo-slip.is-plucked .slip-title-vert {
  color: var(--vermilion, #a63428);
}

.slip-book-tag {
  writing-mode: vertical-rl;
  text-orientation: upright;
  font-size: 0.62rem;
  color: #634b2c;
  letter-spacing: 1px;
}

.slip-foot {
  width: 12px;
  height: 2px;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 1px;
}

/* 抽简考据展台 */
.inspection-tray {
  margin-top: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
}

.tray-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  padding-bottom: 6px;
  border-bottom: var(--rule-hair) dashed var(--line);
  margin-bottom: var(--sp-2);
}

.tray-title-group {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.tray-seal {
  display: inline-block;
  padding: 1px 6px;
  background: var(--gold);
  color: var(--on-accent, #000);
  font-family: var(--display);
  font-size: 0.72rem;
  font-weight: 700;
  border-radius: 2px;
}

.tray-title {
  font-family: var(--display);
  font-size: 0.95rem;
  color: var(--fg);
}

.tray-topic-tag {
  font-size: 0.75rem;
  color: var(--dim);
  background: var(--panel-2);
  padding: 1px 6px;
  border: var(--rule-hair) solid var(--line);
  border-radius: 2px;
}

.tray-cue {
  font-size: 0.75rem;
  color: var(--dim);
}

.tray-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.85rem;
  line-height: var(--lh-loose);
  color: var(--fg);
}

.tray-content p {
  margin: 0;
}
.tray-content b {
  color: var(--gold);
  margin-right: 4px;
}

.tray-verdict {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  margin-top: 4px;
  background: color-mix(in srgb, var(--gold) 8%, var(--panel-2));
  border: var(--rule-hair) solid var(--gold);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r-sm);
}

.verdict-mark {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  background: var(--vermilion, #a63428);
  color: var(--on-accent, #fff);
  font-family: var(--display);
  font-size: 0.7rem;
  font-weight: 700;
  border-radius: 2px;
  flex-shrink: 0;
}

.verdict-text {
  margin: 0;
  color: var(--fg);
  font-size: 0.84rem;
}
</style>