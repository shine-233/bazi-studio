<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'
import GanzhiClock from '../components/GanzhiClock.vue'
import GnomonShadow from '../components/GnomonShadow.vue'
import AlmanacXuanjiWorkbench from '../components/AlmanacXuanjiWorkbench.vue'

const offset = ref(0)
const pickedDate = computed(() => new Date(Date.now() + offset.value * 86400000))

/** ===== 月历总览 ===== */
const calBase = ref(new Date())
interface DayCell {
  date: Date
  day: number
  inMonth: boolean
  isToday: boolean
  isPicked: boolean
  level: 'good' | 'bad' | 'flat'
}
const calCells = computed<DayCell[]>(() => {
  const base = calBase.value
  const y = base.getFullYear()
  const m = base.getMonth()
  const firstDow = new Date(y, m, 1).getDay()
  const start = new Date(y, m, 1 - firstDow)
  const todayMid = new Date(new Date().toDateString()).getTime()
  const pickedMid = new Date(new Date(Date.now() + offset.value * 86400000).toDateString()).getTime()
  const cells: DayCell[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const l = Solar.fromDate(d).getLunar()
    const yi = l.getDayYi() as string[]
    const ji = l.getDayJi() as string[]
    let level: DayCell['level'] = 'flat'
    if (ji.includes('诸事不宜')) level = 'bad'
    else if (yi.includes('诸事可行')) level = 'good'
    else if (yi.length >= 9) level = 'good'
    else if (ji.length >= 6) level = 'bad'
    cells.push({
      date: d,
      day: d.getDate(),
      inMonth: d.getMonth() === m,
      isToday: d.getTime() === todayMid,
      isPicked: d.getTime() === pickedMid,
      level,
    })
  }
  return cells
})
function calShift(n: number): void {
  sfx.blip()
  calBase.value = new Date(calBase.value.getFullYear(), calBase.value.getMonth() + n, 1)
  activeZhi.value = null
  pickedItem.value = null
}
function pickDay(c: DayCell): void {
  sfx.blip()
  const mid = new Date(new Date().toDateString()).getTime()
  offset.value = Math.round((c.date.getTime() - mid) / 86400000)
  activeZhi.value = null
  pickedItem.value = null
}

/** lunar-javascript 无官方类型，这里按用到的 API 手写最小接口 */
interface LunarTimeLike {
  getGanZhi(): string
  getTianShenLuck(): string
  getTianShen(): string
  getMinHm(): string
  getMaxHm(): string
  getYi(): string[]
  getJi(): string[]
  getZhiIndex(): number
}
interface HourCell {
  gz: string
  luck: string
  shen: string
  range: string
  yi: string[]
  ji: string[]
  zhiIndex: number
}

const info = computed(() => {
  const solar = Solar.fromDate(new Date(Date.now() + offset.value * 86400000))
  const lunar = solar.getLunar()
  const yi = lunar.getDayYi() as string[]
  const ji = lunar.getDayJi() as string[]
  return {
    solarText: `${solar.getMonth()}月${solar.getDay()}日`,
    week: ['日', '一', '二', '三', '四', '五', '六'][solar.getWeek()],
    lunarText: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    yearGz: lunar.getYearInGanZhi(),
    dayGz: lunar.getDayInGanZhi(),
    monthGz: lunar.getMonthInGanZhi(),
    jieQi: lunar.getJieQi(),
    yueXiang: lunar.getYueXiang(),
    pengZu: `${lunar.getPengZuGan()}　${lunar.getPengZuZhi()}`,
    chong: lunar.getDayChongDesc(),
    xi: lunar.getDayPositionXiDesc(),
    cai: lunar.getDayPositionCaiDesc(),
    fu: lunar.getDayPositionFuDesc(),
    xun: lunar.getDayXun(),
    lunarDay: lunar.getDay(),
    yi,
    ji,
    /** 十二时辰全套（吉凶 / 天神 / 干支 / 时辰宜忌） */
    times: (lunar.getTimes() as LunarTimeLike[]).map((tm): HourCell => ({
      gz: tm.getGanZhi(),
      luck: tm.getTianShenLuck(),
      shen: tm.getTianShen(),
      range: `${tm.getMinHm()} – ${tm.getMaxHm()}`,
      yi: tm.getYi().slice(0, 6),
      ji: tm.getJi().slice(0, 6),
      zhiIndex: tm.getZhiIndex(),
    })),
  }
})

/** 用农历日在月中的位置画一个示意月相：阴影圆的偏移 */
const shadowCx = computed(() => 50 + Math.cos(Math.min(info.value.lunarDay / 30, 1) * Math.PI * 2) * 34)

/* ---------- 十二时辰互动 ---------- */
const ZHI_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const activeZhi = ref<number | null>(null)
/**
 * getTimes() 实际返回 13 段：首段是早子（0~1 点）、末段是晚子（23~24 点），
 * 中间 12 段依次对应十二支。支名按每段的 zhiIndex 取，避免第 13 枚芯片显示 undefined；
 * 早晚子分别标注以免混淆。
 */
function zhiName(i: number): string {
  const t = info.value.times[i]
  if (!t) return ''
  if (i === 0) return ZHI_NAMES[t.zhiIndex] ?? '子'
  return i === info.value.times.length - 1 ? `晚${ZHI_NAMES[t.zhiIndex] ?? '子'}` : ZHI_NAMES[t.zhiIndex] ?? '子'
}
function pickZhi(i: number): void {
  activeZhi.value = activeZhi.value === i ? null : i
  sfx.blip()
}
/** 当前真实时辰（仅看今天时高亮）；23 点要落到第 13 段晚子而不是第 0 段早子。
 *  每分钟自增一次驱动重算，跨时辰瞬间高亮会自己跳过去。 */
const nowTick = ref(0)
let tickTimer: number | null = null
onMounted(() => {
  tickTimer = window.setInterval(() => {
    nowTick.value++
  }, 60000)
})
onBeforeUnmount(() => {
  if (tickTimer !== null) window.clearInterval(tickTimer)
})
const liveZhi = computed(() => {
  void nowTick.value
  if (offset.value !== 0) return -1
  const h = new Date().getHours()
  if (h === 23) return info.value.times.length - 1
  return Math.floor(((h + 1) % 24) / 2)
})

/* ---------- 宜忌点读小词典 ---------- */
const YIJI_DICT: Record<string, string> = {
  祭祀: '敬神祭祖。旧时大事前都要先问过祖宗。',
  祈福: '向神明求好运，适合许愿。',
  求嗣: '求子嗣、求后福，也可理解为「求个结果」。',
  开光: '给神像法物开眼点睛，引申为「启用新物件」。',
  出行: '出门远行、出差旅行都算。',
  嫁娶: '男娶女嫁的正式仪式。',
  纳采: '提亲送聘，古六礼的第一步。',
  订盟: '订婚、签婚约，也泛指订立约定。',
  动土: '开工挖地基、破土兴建。',
  破土: '专指开挖墓穴、动坟地。',
  安葬: '下葬立碑事宜。',
  入殓: '将逝者移入棺木。',
  修造: '修缮房屋、改建工程。',
  盖屋: '加盖屋顶、搭建棚舍。',
  上梁: '安放房梁，旧时建房的大日子。',
  开市: '店铺开门营业、公司挂牌。',
  开业: '生意正式开张。',
  交易: '买卖签约、谈钱的事。',
  纳财: '收账进货、置办财物。',
  栽种: '种树播种，也可以是「开始养个长期项目」。',
  纳畜: '买进牲口宠物——领养猫狗的好日子。',
  牧养: '饲养动物。',
  扫舍: '大扫除、除旧布新。',
  沐浴: '洗澡斋戒，引申为「净化一下」。',
  理发: '剃头剪发。旧时正月不剃头就靠黄历找日子。',
  求医: '看病问药、调理身体。',
  治病: '针对已确诊的病症施治。',
  解除: '化解灾厄、解除契约恩怨。',
  入宅: '搬进新家、乔迁。',
  移徙: '搬家挪窝，远近都算。',
  安床: '安置床铺，婚嫁搬家的配套动作。',
  拆卸: '拆旧房子、拆设备。',
  出火: '移灶点火，入伙迁居的仪式环节。',
  作灶: '砌炉灶——厨房动工的日子。',
  立券: '签合同立字据，交易落纸的日子。',
  会亲友: '走亲访友、聚会宴请。',
  赴任: '上任就职，第一天上班的老讲究。',
  裁衣: '裁剪制衣，也适合定做重要场合的衣服。',
  造仓: '修建仓库，引申为「整理收纳」。',
  平治道涂: '修路平整地面。',
  修坟: '修缮坟墓。',
  启钻: '迁坟开穴的前期工序。',
  谢土: '工程完成后答谢土地的仪式。',
  斋醮: '道教设坛祈福法事。',
  酬神: '还愿谢神。',
  塑绘: '雕塑绘画神像，引申为艺术创作。',
}
function dictOf(item: string): string {
  return YIJI_DICT[item] ?? '时令所合之传统庶事，顺天行气，各得其宜。'
}

/* ---------- 月相知识卡 ---------- */
const MOON_KNOWLEDGE: Array<{ match: RegExp; name: string; text: string }> = [
  { match: /朔|新月/, name: '朔 · 新月', text: '月亮躲在地球和太阳中间，整夜看不见。旧历以朔为每月初一——万事「重新开始」的日子。' },
  { match: /既朔/, name: '既朔', text: '朔日刚过的两三天，月亮只露一条细边，古人叫它「蛾眉未成」。' },
  { match: /蛾眉|娥眉|眉月/, name: '蛾眉月', text: '弯弯一道细钩。日落后的西天能看到它，是「许个小愿」的时候。' },
  { match: /上弦/, name: '上弦月', text: '农历初七前后，半轮明月挂在傍晚的南天。上弦到满月这几天，月亮一天比一天圆。' },
  { match: /盈凸|渐盈/, name: '盈凸月', text: '比半圆胖、比满圆瘦。涨潮最猛的日子，古人认为做事的势头也在涨。' },
  { match: /望|满月/, name: '望 · 满月', text: '日月相对，整夜通明。农历十五是潮汐最强、也是传说里最容易「心事上头」的一夜。' },
  { match: /亏凸|渐亏/, name: '亏凸月', text: '满月开始收窄。该收尾的事在这几天收尾，顺势而为。' },
  { match: /下弦/, name: '下弦月', text: '农历廿二前后，半夜才升起的半轮月。古人拿它提醒自己：事情过了顶峰要懂得收。' },
  { match: /残月|晓月|晦/, name: '残月 · 晦', text: '黎明前的最后一线月光。晦日是农历最后一天，「辞旧」的日子。' },
]
const showMoonCard = ref(false)
const moonKnowledge = computed(() => {
  const yx = info.value.yueXiang
  return MOON_KNOWLEDGE.find((k) => k.match.test(yx)) ?? MOON_KNOWLEDGE[0]!
})
function toggleMoon(): void {
  showMoonCard.value = !showMoonCard.value
  sfx.ding()
}

/* ---------- 宜忌点读 ---------- */
const pickedItem = ref<{ text: string; kind: 'yi' | 'ji' } | null>(null)
function pickItem(text: string, kind: 'yi' | 'ji'): void {
  pickedItem.value = pickedItem.value?.text === text && pickedItem.value.kind === kind ? null : { text, kind }
  sfx.blip()
}

const isTearing = ref(false)

/* 纸本撕历折角微物理 */
const isDraggingCorner = ref(false)
const cornerCurl = ref(0)
let cornerStartX = 0
let cornerStartY = 0

function onCornerPointerDown(e: PointerEvent): void {
  isDraggingCorner.value = true
  cornerStartX = e.clientX
  cornerStartY = e.clientY
  cornerCurl.value = 32
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
  sfx.flip(0.02)
}

function onCornerPointerMove(e: PointerEvent): void {
  if (!isDraggingCorner.value) return
  const dx = cornerStartX - e.clientX
  const dy = cornerStartY - e.clientY
  const dist = Math.max(0, Math.hypot(Math.max(0, dx), Math.max(0, dy)))
  cornerCurl.value = Math.min(130, Math.max(24, dist * 0.85))
}

function onCornerPointerUp(e: PointerEvent): void {
  if (!isDraggingCorner.value) return
  isDraggingCorner.value = false
  try {
    ;(e.target as HTMLElement)?.releasePointerCapture?.(e.pointerId)
  } catch {
    // noop
  }
  if (cornerCurl.value > 65) {
    tearOffNextDay()
  } else {
    cornerCurl.value = 0
  }
}

function tearOffNextDay(): void {
  sfx.flip(0.06)
  isTearing.value = true
  offset.value++
  activeZhi.value = null
  pickedItem.value = null
  cornerCurl.value = 0
  window.setTimeout(() => {
    isTearing.value = false
  }, 320)
}

function step(n: number): void {
  sfx.flip()
  isTearing.value = true
  offset.value += n
  activeZhi.value = null
  pickedItem.value = null
  window.setTimeout(() => {
    isTearing.value = false
  }, 280)
}
function backToday(): void {
  sfx.sealStamp(0.06)
  offset.value = 0
  activeZhi.value = null
  pickedItem.value = null
}

function scrollToWorkbench(id: string): void {
  sfx.blip()
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function onSelectWorkbenchDate(d: Date): void {
  const mid = new Date(new Date().toDateString()).getTime()
  offset.value = Math.round((d.getTime() - mid) / 86400000)
  activeZhi.value = null
  pickedItem.value = null
  calBase.value = new Date(d.getFullYear(), d.getMonth(), 1)
}
</script>

<template>
  <main class="page">
    <h1>今日黄历 · 协纪辨方</h1>
    <p class="sub">钦定《协纪辨方书》时宪岁历。推步五行用事、神煞飞宫、日值宜忌、节气月相与十二时辰吉凶，天人感应，顺时而动。</p>

    <!-- 时宪机括快捷导引栏 -->
    <nav class="almanac-quick-dock" aria-label="时宪机括快捷导引">
      <span class="dock-label font-mono">时宪机括直达：</span>
      <button class="dock-btn" @click="scrollToWorkbench('almanac-today')">
        <span class="dock-icon">☽</span> 刻本月相日宪
      </button>
      <button class="dock-btn" @click="scrollToWorkbench('almanac-cal')">
        <span class="dock-icon">📅</span> 岁历月建通书
      </button>
      <button class="dock-btn" @click="scrollToWorkbench('almanac-clock')">
        <span class="dock-icon">☯</span> 时宪干支活钟
      </button>
      <button class="dock-btn" @click="scrollToWorkbench('almanac-xuanji')">
        <span class="dock-icon">❖</span> 协纪辨方择吉台
      </button>
      <button class="dock-btn" @click="scrollToWorkbench('almanac-gnomon')">
        <span class="dock-icon">☼</span> 古法圭表测影台
      </button>
    </nav>

    <section id="almanac-today" v-reveal="0" class="card head-card" :class="{ 'page-tearing': isTearing }">
      <button class="ghost nav" @click="step(-1)">← 前一日</button>
      <div class="date-block">
        <div class="moon-wrap">
          <!-- 刻本月轮：外圈墨线、受光面朱、背光面纸。
               原来是 #20263a 的底盘配 #0d1017 的阴影，外面再挂一层金色发光——
               换到竹纸上就是一枚深蓝铁饼。颜色全部交给令牌，六套皮肤各有其月色。 -->
          <svg class="moon" viewBox="0 0 100 100" aria-hidden="true" @click="toggleMoon">
            <clipPath id="mclip"><circle cx="50" cy="50" r="40" /></clipPath>
            <g clip-path="url(#mclip)">
              <circle cx="50" cy="50" r="40" class="m-lit" />
              <circle :cx="shadowCx" cy="50" r="40" class="m-dark" />
            </g>
            <circle cx="50" cy="50" r="40" class="m-rim" />
          </svg>
          <!-- 点击涟漪 -->
          <span v-if="showMoonCard" class="moon-ring" aria-hidden="true" />
        </div>
        <div class="date-main">
          <span class="solar">{{ info.solarText }} <i>周{{ info.week }}</i></span>
          <b class="lunar">农历 {{ info.lunarText }}</b>
          <span class="gz">{{ info.yearGz }}年 · {{ info.monthGz }}月 · {{ info.dayGz }}日</span>
          <span v-if="info.jieQi" class="tag red jq">{{ info.jieQi }}</span>
        </div>
        <button class="moon-name moon-btn" @click="toggleMoon">
          <span>{{ info.yueXiang }}</span>
          <small>察月相奥义</small>
        </button>
      </div>
      <Transition name="moon-card">
        <p v-if="showMoonCard" class="moon-knowledge">
          <b>☽ {{ moonKnowledge.name }}</b>
          {{ moonKnowledge.text }}
        </p>
      </Transition>
      <button class="ghost nav" @click="backToday">回到今天</button>
      <button class="ghost nav" @click="step(1)">后一天 →</button>

      <!-- 物理撕历折角 -->
      <div
        class="tear-corner"
        :class="{ dragging: isDraggingCorner }"
        :style="{
          '--curl-size': `${cornerCurl || 28}px`,
        }"
        title="按住折角向左上撕扯 · 撕历翻至明日"
        @pointerdown="onCornerPointerDown"
        @pointermove="onCornerPointerMove"
        @pointerup="onCornerPointerUp"
        @pointercancel="onCornerPointerUp"
      >
        <div class="corner-fold"></div>
        <span class="corner-text">撕历</span>
      </div>
    </section>

    <!-- 月历总览：整月吉凶速览，点选任意一天 -->
    <section id="almanac-cal" v-reveal="60" class="card cal-card">
      <div class="cal-head">
        <h2>{{ calBase.getFullYear() }} 年 {{ calBase.getMonth() + 1 }} 月</h2>
        <div class="cal-nav">
          <button class="ghost" @click="calShift(-1)">‹ 上月</button>
          <button class="ghost" @click="calShift(1)">下月 ›</button>
        </div>
      </div>
      <div class="cal-grid">
        <span v-for="w in ['日', '一', '二', '三', '四', '五', '六']" :key="'w' + w" class="cal-week">{{ w }}</span>
        <button
          v-for="(c, i) in calCells"
          :key="i"
          class="cal-cell"
          :class="[c.level, { out: !c.inMonth, today: c.isToday, picked: c.isPicked }]"
          @click="pickDay(c)"
        >
          <b>{{ c.day }}</b>
          <i class="dot" />
        </button>
      </div>
      <p class="note">绿点宜事多、红点忌事多、灰点平常——老黄历的粗略气象，图个参考。点任意一天看详情。</p>
    </section>

    <section v-reveal="120" class="cols">
      <div class="card col-card">
        <h2>宜</h2>
        <transition-group name="yi-in" tag="ul" class="items do-list">
          <li v-for="(y, i) in info.yi" :key="y" :class="{ picked: pickedItem?.text === y && pickedItem.kind === 'yi' }" :style="{ '--i': i }" @click="pickItem(y, 'yi')">{{ y }}</li>
        </transition-group>
      </div>
      <div class="card col-card">
        <h2>忌</h2>
        <transition-group name="ji-in" tag="ul" class="items dont-list">
          <li v-for="(j, i) in info.ji" :key="j" :class="{ picked: pickedItem?.text === j && pickedItem.kind === 'ji' }" :style="{ '--i': i }" @click="pickItem(j, 'ji')">{{ j }}</li>
        </transition-group>
      </div>
    </section>
    <Transition name="dict-pop">
      <p v-if="pickedItem" class="card dict-card">
        <b :class="pickedItem.kind === 'yi' ? 'd-do' : 'd-dont'">「{{ pickedItem.text }}」</b>
        {{ dictOf(pickedItem.text) }}
      </p>
    </Transition>

    <section id="almanac-clock" v-reveal="200" class="card hour-card">
      <h2>十二时辰吉凶 · 时宪干支活钟</h2>
      <p class="hour-hint">恪依《协纪辨方书》日支起十二天神法度。拨动活钟罗盘或点选时辰，即现黄道黑道吉凶、九宫喜财福神方位与时家神煞。</p>

      <!-- 干支时宪活钟罗盘交互仪 -->
      <div class="clock-embed-box">
        <GanzhiClock
          :date="pickedDate"
          :model-value="activeZhi !== null ? (activeZhi >= 12 ? 0 : activeZhi) : (liveZhi >= 0 && liveZhi < 12 ? liveZhi : 0)"
          @update:model-value="(v) => activeZhi = v"
        />
      </div>

      <div class="hour-chips">
        <button
          v-for="(tm, i) in info.times"
          :key="i"
          class="hour-chip"
          :class="[tm.luck === '吉' ? 'luck-good' : 'luck-bad', { active: activeZhi === i, live: i === liveZhi }]"
          :style="{ '--i': i }"
          @click="pickZhi(i)"
        >
          <b>{{ zhiName(i) }}{{ i === liveZhi ? ' · 现在' : '' }}</b>
          <small>{{ tm.range.split(' – ')[0] }}~{{ tm.range.split(' – ')[1].slice(0, 2) }}</small>
          <em>{{ tm.shen }}</em>
        </button>
      </div>
      <Transition name="dict-pop">
        <div v-if="activeZhi !== null" class="hour-detail">
          <header>
            <b class="hd-title">{{ zhiName(activeZhi) }}时 · {{ info.times[activeZhi]!.gz }}</b>
            <span class="hd-luck" :class="info.times[activeZhi]!.luck === '吉' ? 'g' : 'b'">
              {{ info.times[activeZhi]!.shen }}（{{ info.times[activeZhi]!.luck }}）
            </span>
            <span class="hd-range">{{ info.times[activeZhi]!.range }}</span>
          </header>
          <div class="hd-cols">
            <p><label>时辰宜</label>{{ info.times[activeZhi]!.yi.join('、') || '—' }}</p>
            <p><label>时辰忌</label>{{ info.times[activeZhi]!.ji.join('、') || '—' }}</p>
          </div>
        </div>
      </Transition>
    </section>

    <section v-reveal="240" class="card meta-card">
      <h2>杂项参考</h2>
      <div class="meta-grid">
        <div><label>喜神方位</label><b class="dir">{{ info.xi }}</b></div>
        <div><label>财神方位</label><b class="dir">{{ info.cai }}</b></div>
        <div><label>福神方位</label><b class="dir">{{ info.fu }}</b></div>
        <div><label>日冲</label><b>{{ info.chong || '—' }}</b></div>
        <div><label>旬空</label><b>{{ info.xun }}旬</b></div>
        <div><label>彭祖百忌</label><b class="pz">{{ info.pengZu }}</b></div>
      </div>
      <p class="note">《彭祖百忌》为道家时宪干支克戒古籍，明示天干地支当值之精微禁忌，重在存养敬慎之意。</p>
    </section>

    <!-- 《协纪辨方书》择吉璇玑与神煞飞星台 -->
    <section id="almanac-xuanji" v-reveal="260">
      <AlmanacXuanjiWorkbench
        :current-date="pickedDate"
        @select-date="onSelectWorkbenchDate"
      />
    </section>

    <!-- 古法圭表测影 · 太阳视运动与景长推演台 -->
    <div id="almanac-gnomon">
      <GnomonShadow />
    </div>
  </main>
</template>

<style scoped>
/* 今日黄历 · v3
   这一页是全站最"糖"的一屏：月轮挂 16px 金色 drop-shadow 每 5 秒呼吸一次，
   宜忌是 999px 药丸加 0.34,1.56 回弹和 translateY(-3px) scale(1.05) 的悬浮投影，
   时辰芯片 12px 圆角带双层金色投影，月历格子 hover 又回弹放大一次。
   v3 一律落回刻本：药丸→方签、投影→墨线、回弹→var(--ease-out)。
   顺手修一个真 bug：月历选中格的底色写的是 var(--glow)，而 v3 里 --glow 已是
   transparent——那层"选中底"六套皮肤下一直没画出来；今日与选中又都用金边，
   两种状态根本分不出来。现在选中走朱底朱边、今日走靛边。 */
.head-card {
  position: relative;
  padding: var(--sp-4) var(--sp-5);
  transition: transform 0.28s var(--ease-out), opacity 0.28s ease;
}

/* 撕页脱落飞走动效 */
.head-card.page-tearing {
  animation: page-rip 0.32s cubic-bezier(0.2, 0.9, 0.3, 1) forwards;
}
@keyframes page-rip {
  0% { transform: scale(1) rotate(0deg); opacity: 1; }
  40% { transform: translate(-14px, -18px) rotate(-3deg); opacity: 0.85; }
  100% { transform: translate(-38px, -50px) rotate(-9deg); opacity: 0; }
}

/* 物理撕历折角 */
.tear-corner {
  position: absolute;
  right: 0;
  bottom: 0;
  width: var(--curl-size, 32px);
  height: var(--curl-size, 32px);
  cursor: grab;
  touch-action: none;
  user-select: none;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  transition: width 0.18s ease, height 0.18s ease;
}
.tear-corner.dragging {
  cursor: grabbing;
  transition: none;
}
.corner-fold {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, transparent 50%, color-mix(in srgb, var(--gold) 24%, var(--inset)) 50%);
  border-top-left-radius: 4px;
  box-shadow: -2px -2px 6px rgba(0, 0, 0, 0.08);
  border-top: 1px solid var(--gold);
  border-left: 1px solid var(--gold);
}
.corner-text {
  position: relative;
  z-index: 2;
  font-family: var(--serif);
  font-size: 0.62rem;
  color: var(--gold);
  padding: 2px 4px;
  opacity: 0.85;
}
.tear-corner:hover .corner-text {
  opacity: 1;
  font-weight: 700;
}
.date-block {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-5);
  flex-wrap: wrap;
  margin-top: var(--sp-2);
}
.moon-wrap { position: relative; display: inline-block; }
.moon { width: 92px; height: 92px; cursor: pointer; }
.m-lit { fill: var(--gold); }
.m-dark { fill: var(--bar-bg); }
.m-rim { fill: none; stroke: var(--fg); stroke-width: 1.6; transition: stroke var(--dur-fast) var(--ease-out); }
.moon:hover .m-rim { stroke: var(--gold); }
/* 点月轮的反馈：一圈朱线荡开，不是光晕扩散 */
.moon-ring {
  position: absolute;
  inset: -6px;
  border-radius: 50%;
  border: var(--rule-mid) solid var(--gold);
  opacity: 0;
  animation: ring-out 0.6s var(--ease-out) forwards;
  pointer-events: none;
}
@keyframes ring-out { from { transform: scale(0.86); opacity: 0.75; } to { transform: scale(1.3); opacity: 0; } }

.date-main { display: flex; flex-direction: column; gap: var(--sp-1); min-width: 190px; }
.solar { color: var(--dim); font-size: var(--fs-sub); font-family: var(--mono); font-variant-numeric: tabular-nums; }
.solar i { font-style: normal; font-size: var(--fs-note); margin-left: 6px; font-family: var(--serif); }
.lunar { font-family: var(--display); font-size: var(--fs-h2); color: var(--gold); line-height: var(--lh-tight); }
.gz { color: var(--dim); font-size: var(--fs-note); letter-spacing: var(--ls-cap); font-family: var(--display); }
/* 节气签不再每 2.6 秒缩放一次——它是印在纸上的一枚小签 */
.jq { align-self: flex-start; }
.moon-name { text-align: center; }
.moon-btn {
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  cursor: pointer;
  padding: var(--sp-2) var(--sp-3);
  min-height: 0;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}
.moon-btn:hover { background: var(--panel-3); border-color: var(--gold); }
.moon-btn span { display: block; font-family: var(--display); color: var(--gold); font-size: var(--fs-body); }
.moon-btn small { color: var(--dim); font-size: var(--fs-note); letter-spacing: var(--ls-cap); }

/* 月相知识卡＝夹在页里的一张纸条：朱色块首线，不是虚线糖果框 */
.moon-knowledge {
  margin: var(--sp-3) auto 0;
  max-width: 520px;
  padding: var(--sp-3) var(--sp-4);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-head) solid var(--gold);
  border-radius: var(--r-sm);
  background: var(--inset);
  color: var(--fg);
  line-height: var(--lh-body);
  font-size: var(--fs-sub);
  text-align: left;
}
.moon-knowledge b { display: block; margin-bottom: 3px; color: var(--gold); font-family: var(--display); font-weight: 700; }
.moon-card-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.moon-card-enter-from { opacity: 0; transform: translateY(-6px); }
.moon-card-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.moon-card-leave-to { opacity: 0; }

.nav { align-self: center; }

.page-tearing {
  animation: page-tear 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes page-tear {
  0% { transform: translateY(0) rotate(0deg); opacity: 0.95; }
  40% { transform: translateY(-4px) rotate(-0.5deg); opacity: 0.88; }
  100% { transform: translateY(0) rotate(0deg); opacity: 1; }
}

.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--sp-3); }
.col-card h2 { text-align: center; }
.items { list-style: none; display: flex; flex-wrap: wrap; gap: var(--sp-2); padding: var(--sp-2) 2px; }
/* 宜忌条目＝一枚枚方签，不是药丸：原来 999px 圆角＋回弹＋悬浮投影 */
.items li {
  padding: 6px var(--sp-3);
  border-radius: var(--r-sm);
  font-family: var(--display);
  font-size: var(--fs-sub);
  cursor: pointer;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
  animation: item-in var(--dur-med) var(--ease-out) both;
  animation-delay: calc(var(--i) * 0.04s);
}
.items li.picked { outline: var(--rule-mid) dashed currentColor; outline-offset: 2px; }
@keyframes item-in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
.do-list li { background: var(--inset); border: var(--rule-hair) solid color-mix(in srgb, var(--teal) 42%, var(--line)); color: var(--teal); }
.dont-list li { background: var(--inset); border: var(--rule-hair) solid color-mix(in srgb, var(--red) 42%, var(--line)); color: var(--red); }
.do-list li:hover, .dont-list li:hover { background: var(--panel-3); }
.do-list li:hover { border-color: var(--teal); }
.dont-list li:hover { border-color: var(--red); }

.dict-card { margin-top: var(--sp-3); line-height: var(--lh-body); animation: none; }
.dict-card b { margin-right: var(--sp-2); font-family: var(--display); }
.dict-card .d-do { color: var(--teal); }
.dict-card .d-dont { color: var(--red); }
.dict-pop-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.dict-pop-enter-from { opacity: 0; transform: translateY(6px); }
.dict-pop-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.dict-pop-leave-to { opacity: 0; }

/* 十二时辰：芯片＝时辰牌，吉凶写在顶边那道线上（黄道靛线、黑道朱线） */
.hour-card h2 { margin-bottom: var(--sp-1); }
.hour-hint { color: var(--dim); font-size: var(--fs-note); margin: 0 0 var(--sp-3); }
.hour-chips { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: var(--sp-2); }
.hour-chip {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--sp-2) var(--sp-1) 6px;
  min-height: 0;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  border-top: var(--rule-mid) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  cursor: pointer;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
  animation: item-in var(--dur-med) var(--ease-out) both;
  animation-delay: calc(var(--i) * 0.03s);
}
.hour-chip b { font-family: var(--display); font-weight: 700; font-size: var(--fs-body); }
.hour-chip small { color: var(--dim); font-size: var(--fs-note); font-family: var(--mono); font-variant-numeric: tabular-nums; }
.hour-chip em { font-style: normal; font-size: var(--fs-note); }
.hour-chip.luck-good em { color: var(--teal); }
.hour-chip.luck-bad em { color: var(--red); }
.hour-chip.luck-good { border-top-color: var(--teal); }
.hour-chip.luck-bad { border-top-color: var(--red); }
.hour-chip:hover { background: var(--panel-3); border-color: var(--gold); }
.hour-chip.active {
  background: color-mix(in srgb, var(--gold) 8%, transparent);
  border-color: var(--gold);
  outline: var(--rule-hair) solid var(--gold);
}
/* 「现在」标记：一枚朱色小方，呼吸只改透明度不改大小 */
.hour-chip.live::after {
  content: '';
  position: absolute;
  top: 6px;
  right: 6px;
  width: 6px;
  height: 6px;
  border-radius: var(--r-sm);
  background: var(--gold);
  animation: live-pulse 2s var(--ease-out) infinite;
}
@keyframes live-pulse { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }

/* 时辰详情＝翻开的一格：朱色块首线压在纸底上，原来是虚线糖果框 */
.hour-detail {
  margin-top: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-head) solid var(--gold);
  border-radius: var(--r-sm);
  background: var(--inset);
}
.hour-detail header { display: flex; align-items: baseline; gap: var(--sp-3); flex-wrap: wrap; }
.hd-title { font-family: var(--display); font-weight: 700; color: var(--gold); font-size: var(--fs-body); }
.hd-luck.g { color: var(--teal); font-size: var(--fs-sub); }
.hd-luck.b { color: var(--red); font-size: var(--fs-sub); }
.hd-range { color: var(--dim); font-size: var(--fs-note); margin-left: auto; font-family: var(--mono); font-variant-numeric: tabular-nums; }
.hd-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--sp-1) var(--sp-5); margin-top: var(--sp-2); }
.hd-cols p { margin: 0; line-height: var(--lh-body); font-size: var(--fs-sub); }
.hd-cols label { display: block; color: var(--dim); font-size: var(--fs-note); letter-spacing: var(--ls-cap); }

.meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--sp-3);
}
.meta-grid label { margin-top: 0; }
.meta-grid b { font-size: var(--fs-body); color: var(--fg); display: block; margin-top: 3px; }
.dir { font-family: var(--display); color: var(--gold) !important; font-size: var(--fs-h2) !important; }
.pz { font-size: var(--fs-sub) !important; line-height: var(--lh-tight); }

.yi-in-enter-active, .ji-in-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
  transition-delay: calc(var(--i) * 0.04s);
}
.yi-in-enter-from { opacity: 0; transform: translateX(-10px); }
.ji-in-enter-from { opacity: 0; transform: translateX(10px); }

@media (max-width: 560px) {
  .date-block { gap: var(--sp-3); }
  /* 芯片辅助文字已经是 --fs-note，窄屏不必再单独抬字号 */
  .hour-chips { grid-template-columns: repeat(3, 1fr); }
}

@media (prefers-reduced-motion: reduce) {
  .hour-chip.live::after, .moon-ring { animation: none; }
}

.cal-card { overflow: hidden; }
.cal-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--sp-2); }
.cal-nav { display: flex; gap: var(--sp-2); }
.cal-nav button { padding: var(--sp-1) var(--sp-3); font-size: var(--fs-note); min-height: 0; }
.cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: var(--sp-1); margin-top: var(--sp-3); }
.cal-week { text-align: center; font-size: var(--fs-note); color: var(--dim); padding: var(--sp-1) 0; letter-spacing: var(--ls-cap); }
/* 月历格＝方格纸的一格：hover 只描边不放大（原来是 0.34,1.56 回弹 + scale(1.04)）。
   今日走靛边、选中走朱边，原先两者都是金边，根本分不出来。 */
.cal-cell {
  position: relative;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 44px;
  min-width: 0;
  padding: 0;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid transparent;
  background: var(--inset);
  color: var(--fg);
  cursor: pointer;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  transition: background-color var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out);
}
.cal-cell b { font-size: var(--fs-sub); font-family: var(--mono); font-variant-numeric: tabular-nums; }
/* 吉凶点：宜多为靛、忌多为朱、平常一枚灰点，都不发光 */
.cal-cell .dot { width: 5px; height: 5px; border-radius: var(--r-sm); margin-top: 3px; background: var(--dim); opacity: 0.4; }
.cal-cell.good .dot { background: var(--teal); opacity: 1; }
.cal-cell.bad .dot { background: var(--red); opacity: 1; }
.cal-cell:hover { background: var(--panel-3); border-color: var(--gold); z-index: 2; }
.cal-cell.out { opacity: 0.4; }
.cal-cell.today { border-color: var(--teal); }
.cal-cell.picked { background: color-mix(in srgb, var(--gold) 10%, transparent); border-color: var(--gold); }
@media (max-width: 560px) {
  .cal-cell { min-height: 42px; }
  .cal-cell b { font-size: var(--fs-note); }
}

.clock-embed-box {
  margin: var(--sp-4) 0;
  padding: var(--sp-3);
  background: var(--inset);
  border: 1px solid var(--line);
}

.almanac-quick-dock {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  padding: 0.5rem 0.75rem;
  margin: 1rem 0;
  background: rgba(0, 0, 0, 0.02);
  border: 1px solid var(--line);
  font-family: var(--font-serif, "Noto Serif SC", serif);
}
:global(.dark) .almanac-quick-dock {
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
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--bg));
}
.dock-icon {
  font-size: 0.85rem;
  opacity: 0.85;
}
</style>
