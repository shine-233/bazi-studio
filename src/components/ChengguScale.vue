<script setup lang="ts">
/**
 * 袁天罡称骨神台 · 物理戥秤 (Interactive Antique Steelyard Scale)
 * ==========================================================
 * 遵循 v3「朱墨刻本」物性微物理：
 * - 中国传统精密衡器「戥子秤」（象牙秤杆 + 提纽 + 黄铜秤盘 + 悬绳秤砣）
 * - 真实力矩杠杆微物理：
 *   - 秤盘装入生辰「年、月、日、时」四枚生辰金银砝码，产生重力矩导致秤杆左沉
 *   - 拖拽或轻点秤砣沿秤杆星花刻度滑动，实时计算杠杆平衡：
 *     τ = W_盘 × L_左 - W_砣 × L_右
 *   - 秤砣滑过星花发出微小刻度哒哒声（sfx.tick）
 *   - 平衡时秤头悬铃轻鸣（sfx.ding），加盖「平水定骨」朱砂钤印，揭晓袁天罡断命诗
 * - 亦提供「一键定衡」机巧快速自动归平
 */
import { computed, onMounted, ref, watch } from 'vue'
import { sfx } from '../lib/sfx'

const props = defineProps<{
  yearGz: string
  lunarMonth: number
  lunarDay: number
  hourZhi: string
}>()

// 袁天罡称骨简表 (重量单位：钱，10 钱 = 1 两)
// 60干支年骨重表 (钱)
const YEAR_WEIGHTS: Record<string, number> = {
  甲子: 12, 乙丑: 9, 丙寅: 6, 丁卯: 7, 戊辰: 12, 己巳: 5, 庚午: 9, 辛未: 8, 壬申: 7, 癸酉: 8,
  甲戌: 15, 乙亥: 9, 丙子: 16, 丁丑: 8, 戊寅: 8, 己卯: 19, 庚辰: 12, 辛巳: 6, 壬午: 8, 癸未: 7,
  甲申: 5, 乙酉: 15, 丙戌: 6, 丁亥: 16, 戊子: 15, 己丑: 7, 庚寅: 9, 辛卯: 12, 壬辰: 10, 癸巳: 7,
  甲午: 15, 乙未: 6, 丙申: 5, 丁酉: 14, 戊戌: 14, 己亥: 9, 庚子: 7, 辛丑: 7, 壬寅: 9, 癸卯: 12,
  甲辰: 8, 乙巳: 7, 丙午: 13, 丁未: 5, 戊申: 14, 己酉: 9, 庚戌: 9, 辛亥: 17, 壬子: 5, 癸丑: 7,
  甲寅: 12, 乙卯: 8, 丙辰: 8, 丁巳: 6, 戊午: 19, 己未: 6, 庚申: 8, 辛酉: 16, 壬戌: 10, 癸亥: 6,
}

// 农历月份骨重 (1~12月)
const MONTH_WEIGHTS = [6, 7, 18, 9, 5, 16, 9, 15, 18, 8, 9, 5]

// 农历日骨重 (初一至三十)
const DAY_WEIGHTS = [
  5, 10, 8, 15, 16, 15, 8, 16, 8, 16,
  9, 17, 8, 17, 10, 8, 9, 18, 5, 15,
  10, 9, 8, 9, 15, 18, 7, 8, 16, 6,
]

// 十二时辰骨重
const HOUR_WEIGHTS: Record<string, number> = {
  子: 16, 丑: 6, 寅: 7, 卯: 10, 辰: 9, 巳: 16, 午: 10, 未: 8, 申: 8, 酉: 9, 戌: 6, 亥: 6,
}

// 袁天罡称骨总重断语诗 (以两钱合计)
const CHENGGU_POEMS: Record<number, { title: string; poem: string[] }> = {
  21: { title: '短祚孤苦之命', poem: ['身微运蹇事难成', '求谋奔波总落空', '家道伶仃无倚仗', '终朝碌碌度浮生'] },
  22: { title: '稚幼孤露之命', poem: ['此命推来福禄轻', '祖业飘零少亲朋', '自力更生宜早立', '他乡谋计始安宁'] },
  23: { title: '劳碌未就之命', poem: ['做事生涯未得齐', '经营涉历总相违', '辛苦操持成底事', '且待交运渐逢时'] },
  24: { title: '福禄微薄之命', poem: ['平生福禄也寻常', '成败荣枯不可量', '亲戚六亲难借力', '白手成家自芬芳'] },
  25: { title: '六亲少力之命', poem: ['祖业微薄少田庄', '出外谋生走他乡', '勤俭持家需努力', '中运渐好见荣光'] },
  26: { title: '平生衣禄之命', poem: ['平生衣禄苦中求', '独自营谋未得休', '晚景渐安堪自足', '清闲自得少忧愁'] },
  27: { title: '聪明自立之命', poem: ['一生作事少商量', '独立成家自作主', '早年劳碌心力费', '晚岁丰盈福自舒'] },
  28: { title: '自卓自立之命', poem: ['一生行事似浮萍', '祖业飘零少弟兄', '若要立身图大计', '出门离祖可安宁'] },
  29: { title: '才能早慧之命', poem: ['初年运限未曾通', '纵有功名在后冲', '傲雪寒梅先受苦', '春风一拂满堂春'] },
  30: { title: '辛苦成家之命', poem: ['劳劳碌碌苦中求', '东奔西跑未有休', '若待三十五六岁', '方见荣华解千忧'] },
  31: { title: '先苦后甜之命', poem: ['忙忙碌碌苦中求', '何日云开见日头', '难得祖基家业好', '中年方见好田畴'] },
  32: { title: '初运坎坷之命', poem: ['初年运蹇事难齐', '恰似行船遇顺泥', '行至三十五六上', '自然渐见好亨逵'] },
  33: { title: '求名遂志之命', poem: ['早年做事事难成', '百计徒劳枉费心', '半世自成家业后', '春风得意自欣欣'] },
  34: { title: '福气渐进之命', poem: ['此命福气果如何', '僧道门中衣禄多', '离祖成家方为贵', '荣华富贵少奔波'] },
  35: { title: '福禄初成之命', poem: ['生平福量不周全', '祖业根基亦少传', '营谋辛苦难留贮', '晚境方得小安然'] },
  36: { title: '波澜渐平之命', poem: ['不须劳碌过平生', '独自成家立计成', '福禄自然天注定', '中年渐入泰平程'] },
  37: { title: '事事称心之命', poem: ['此命推来福不轻', '自成自立显门庭', '从来富贵由天定', '正笏垂绅谒圣明'] },
  38: { title: '骨肉相亲之命', poem: ['一身骨肉最相亲', '早岁名成誉满旬', '此际风云若际会', '门庭光彩自超群'] },
  39: { title: '安享福泰之命', poem: ['少年运舛未能通', '老景光华渐自浓', '终朝无病身长健', '四海声名处处崇'] },
  40: { title: '富贵得名之命', poem: ['平生衣禄是天生', '富贵荣华四海行', '泉石优游消岁月', '满堂宾客尽欢情'] },
  41: { title: '天禄自来之命', poem: ['此命推来自不同', '为人能干异寻常', '中年自有财星照', '丰衣足食自昂昂'] },
  42: { title: '寒谷回春之命', poem: ['得宽怀处且宽怀', '何须劳碌苦营斋', '若得中年运通达', '宛如枯木遇春开'] },
  43: { title: '步步高升之命', poem: ['为人心性最聪明', '作事轩昂有始终', '四海闻名名誉重', '功名得第福寿崇'] },
  44: { title: '自成家业之命', poem: ['万事由天莫强求', '何须作意苦营筹', '时来运转财星照', '晚景丰隆福自悠'] },
  45: { title: '福寿双全之命', poem: ['名利推求两相宜', '为人忠厚秉仁义', '老来清福安闲度', '寿比南山福寿齐'] },
  46: { title: '富贵清高之命', poem: ['东西南北尽皆通', '出姓移名整旧容', '衣禄丰盈无所挂', '晚年优游作富翁'] },
  47: { title: '功成名就之命', poem: ['此命推来旺末年', '妻荣子贵自相显', '平生衣禄无亏欠', '门第清高世代传'] },
  48: { title: '初运平常晚景好', poem: ['幼年做事未周全', '长成方得祖基传', '四十年前多波折', '五旬开外有良田'] },
  49: { title: '交友多益之命', poem: ['此命推来福禄宏', '家庭和睦子孙隆', '满门金玉多称意', '世代簪缨显赫门'] },
  50: { title: '文武兼资之命', poem: ['为人心性最温良', '早岁成名四海香', '富贵荣华天注定', '晚年福寿乐徜徉'] },
  51: { title: '波澜壮阔之命', poem: ['一世荣华事事成', '不须劳力自然亨', '宗族欣然皆仰望', '子孙昌盛福长生'] },
  52: { title: '顺水行舟之命', poem: ['一世荣华自不同', '风调雨顺乐从中', '生平若问荣华处', '积玉堆金自满公'] },
}

// 权重计算
const wYear = computed(() => YEAR_WEIGHTS[props.yearGz] || 10)
const wMonth = computed(() => MONTH_WEIGHTS[Math.max(0, Math.min(11, props.lunarMonth - 1))] || 8)
const wDay = computed(() => DAY_WEIGHTS[Math.max(0, Math.min(29, props.lunarDay - 1))] || 8)
const wHour = computed(() => HOUR_WEIGHTS[props.hourZhi] || 8)

const totalQian = computed(() => wYear.value + wMonth.value + wDay.value + wHour.value)
const targetLiang = computed(() => totalQian.value / 10)

// 秤砣位置 (单位: 两，范围 1.5 ~ 7.5 两)
const poiseWeight = ref(2.0)
const isBalanced = ref(false)
const isDraggingPoise = ref(false)
let lastSoundPos = 0

// 杠杆力矩平衡计算
const torqueDiff = computed(() => targetLiang.value - poiseWeight.value)
const beamAngle = computed(() => {
  // 倾斜角度受力矩差驱动，限制在 -16度 ~ 16度
  const deg = Math.max(-16, Math.min(16, torqueDiff.value * 12))
  return deg
})

function checkBalance(): void {
  const diff = Math.abs(torqueDiff.value)
  if (diff < 0.08) {
    if (!isBalanced.value) {
      isBalanced.value = true
      poiseWeight.value = targetLiang.value
      sfx.ding()
      setTimeout(() => sfx.sealStamp(0.08), 260)
    }
  } else {
    isBalanced.value = false
  }
}

function autoBalance(): void {
  sfx.chime(440, 1.4, 0.05)
  const start = poiseWeight.value
  const target = targetLiang.value
  const t0 = performance.now()
  function step(t: number): void {
    const k = Math.min(1, (t - t0) / 600)
    const e = 1 - Math.pow(1 - k, 3)
    poiseWeight.value = Number((start + (target - start) * e).toFixed(1))
    if (k < 1) requestAnimationFrame(step)
    else {
      checkBalance()
    }
  }
  requestAnimationFrame(step)
}

function onRodPointerDown(e: PointerEvent): void {
  isDraggingPoise.value = true
  updatePoiseFromPointer(e)
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onRodPointerMove(e: PointerEvent): void {
  if (!isDraggingPoise.value) return
  updatePoiseFromPointer(e)
}

function onRodPointerUp(): void {
  isDraggingPoise.value = false
  checkBalance()
}

function updatePoiseFromPointer(e: PointerEvent): void {
  const target = e.currentTarget as HTMLElement
  const rect = target.getBoundingClientRect()
  const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
  const ratio = x / rect.width
  // 刻度范围从 1.5两 到 7.0两
  const w = Number((1.5 + ratio * 5.5).toFixed(1))
  poiseWeight.value = w

  // 滑过 0.2 两微步刻度时响一声
  if (Math.abs(w - lastSoundPos) >= 0.2) {
    sfx.tick()
    lastSoundPos = w
  }
  checkBalance()
}

const currentPoem = computed(() => {
  const key = Math.floor(targetLiang.value * 10)
  return CHENGGU_POEMS[key] || CHENGGU_POEMS[36]!
})

watch(
  () => props.yearGz,
  () => {
    isBalanced.value = false
  },
)

onMounted(() => {
  // 初始将秤砣置于 2.2 两
  poiseWeight.value = 2.2
})
</script>

<template>
  <div class="chenggu-box" role="region" aria-label="袁天罡称骨神台">
    <div class="chenggu-header">
      <div class="header-left">
        <span class="wood-seal">称骨</span>
        <b class="title-text">袁天罡 · 案头物理戥秤</b>
      </div>
      <div class="header-right">
        <span class="bone-target">
          四柱生辰骨重：<b>{{ Math.floor(targetLiang) }}两{{ Math.round((targetLiang % 1) * 10) }}钱</b>
        </span>
        <button class="ghost auto-btn" @click="autoBalance">一键定衡</button>
      </div>
    </div>

    <!-- 物理戥秤天平主台 -->
    <div class="scale-stage">
      <!-- 提纽悬挂立架 -->
      <div class="scale-fulcrum-post" aria-hidden="true">
        <div class="fulcrum-ring"></div>
        <div class="fulcrum-string"></div>
      </div>

      <!-- 可力矩摆动的秤杆系统 -->
      <div
        class="scale-beam-group"
        :style="{
          transform: `rotate(${beamAngle}deg)`,
        }"
      >
        <!-- 象牙白秤杆本体 -->
        <div class="scale-rod" @pointerdown="onRodPointerDown" @pointermove="onRodPointerMove" @pointerup="onRodPointerUp">
          <!-- 秤杆上的星花刻度点 (1.5 ~ 7.0 两) -->
          <span
            v-for="dot in 12"
            :key="dot"
            class="star-dot"
            :style="{ left: `${(dot / 12) * 100}%` }"
          ></span>

          <!-- 秤砣悬挂系 (可沿秤杆滑动) -->
          <div
            class="poise-assembly"
            :style="{
              left: `${((poiseWeight - 1.5) / 5.5) * 100}%`,
            }"
          >
            <div class="poise-string"></div>
            <div class="brass-poise" title="黄铜秤砣 · 可拖动">
              <span class="poise-val num">{{ poiseWeight }}</span>
            </div>
          </div>
        </div>

        <!-- 左臂：秤盘吊绳与黄铜秤盘 -->
        <div class="pan-assembly">
          <div class="pan-strings">
            <span class="str str-1"></span>
            <span class="str str-2"></span>
          </div>
          <!-- 盛有年月日时四颗生辰砝码的黄铜盘 -->
          <div class="brass-pan">
            <div class="pan-weights">
              <span class="w-ingot" :title="`年柱骨重：${wYear}钱`">年</span>
              <span class="w-ingot" :title="`月柱骨重：${wMonth}钱`">月</span>
              <span class="w-ingot" :title="`日柱骨重：${wDay}钱`">日</span>
              <span class="w-ingot" :title="`时柱骨重：${wHour}钱`">时</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 平衡准星红线 -->
      <div class="balance-sight-line" :class="{ aligned: isBalanced }" aria-hidden="true">
        <span class="sight-label">{{ isBalanced ? '【已平水】' : '水平照准线' }}</span>
      </div>

      <div class="scale-hint">
        <span>{{ isBalanced ? '戥秤平水定骨！请看下方命辞' : '拖动右侧黄铜秤砣左右滑动 · 调平天平秤杆' }}</span>
      </div>
    </div>

    <!-- 称骨断语展示 -->
    <div class="chenggu-verdict" :class="{ revealed: isBalanced }">
      <div class="verdict-card">
        <div class="v-head">
          <span class="v-seal">断</span>
          <b class="v-title">{{ currentPoem.title }}</b>
          <span class="v-weight">{{ Math.floor(targetLiang) }}两{{ Math.round((targetLiang % 1) * 10) }}钱</span>
        </div>
        <div class="v-poem">
          <p v-for="(line, idx) in currentPoem.poem" :key="idx">{{ line }}</p>
        </div>
        <div class="v-footer">
          <span class="v-tag">唐·袁天罡推演</span>
          <span class="v-tag">以钱定骨，以骨断数</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chenggu-box {
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  box-shadow: inset 0 0 0 1px var(--panel-2);
  margin: var(--sp-4) 0;
  padding: var(--sp-3);
}

.chenggu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
  margin-bottom: var(--sp-3);
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.wood-seal {
  font-family: var(--display);
  font-size: var(--fs-note);
  background: var(--gold);
  color: var(--on-accent);
  padding: 1px 6px;
  border-radius: var(--r-sm);
  font-weight: 700;
}

.title-text {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.bone-target {
  font-size: var(--fs-note);
  color: var(--dim);
}
.bone-target b {
  color: var(--gold);
  font-size: var(--fs-sub);
  font-family: var(--display);
}

.auto-btn {
  font-size: var(--fs-note);
  padding: 2px 10px;
}

/* ---- 物理戥秤主台 ---- */
.scale-stage {
  position: relative;
  height: 240px;
  background: color-mix(in srgb, var(--panel-2) 90%, #201a14);
  border: var(--rule-hair) solid var(--line);
  overflow: hidden;
  user-select: none;
  touch-action: none;
}

/* 提纽悬挂立架 */
.scale-fulcrum-post {
  position: absolute;
  top: 10px;
  left: 32%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  z-index: 5;
}
.fulcrum-ring {
  width: 14px;
  height: 14px;
  border: 2px solid #8c764e;
  border-radius: 50%;
}
.fulcrum-string {
  width: 2px;
  height: 38px;
  background: #5c4728;
}

/* 摆动杠杆组 */
.scale-beam-group {
  position: absolute;
  top: 58px;
  left: 32%;
  width: 320px;
  transform-origin: 0% 50%;
  transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
  z-index: 4;
}

/* 象牙/竹骨秤杆 */
.scale-rod {
  position: absolute;
  left: 0;
  top: -3px;
  width: 280px;
  height: 6px;
  background: linear-gradient(90deg, #d8ceba 0%, #b8ab94 100%);
  border-radius: 3px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  cursor: ew-resize;
}

.star-dot {
  position: absolute;
  top: 1px;
  width: 3px;
  height: 3px;
  background: #3e3223;
  border-radius: 50%;
  transform: translateX(-50%);
}

/* 秤砣 */
.poise-assembly {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: grab;
}
.poise-assembly:active {
  cursor: grabbing;
}
.poise-string {
  width: 1.5px;
  height: 28px;
  background: #b8362b;
}
.brass-poise {
  width: 26px;
  height: 32px;
  background: radial-gradient(circle, #dfb746 0%, #9e7d23 80%, #5e480f 100%);
  border: 1px solid #4a3608;
  border-radius: 4px 4px 12px 12px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.4);
  display: grid;
  place-items: center;
}
.poise-val {
  font-size: 10px;
  font-weight: 700;
  color: #2b1f06;
}

/* 左臂秤盘 */
.pan-assembly {
  position: absolute;
  left: -84px;
  top: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.pan-strings {
  position: relative;
  width: 60px;
  height: 48px;
}
.str {
  position: absolute;
  top: 0;
  width: 1.5px;
  height: 50px;
  background: #8c764e;
}
.str-1 { left: 10px; transform: rotate(18deg); }
.str-2 { right: 10px; transform: rotate(-18deg); }

.brass-pan {
  width: 80px;
  height: 14px;
  background: radial-gradient(ellipse at center, #d4af37 0%, #8c6d23 85%, #594311 100%);
  border: 1px solid #4a3810;
  border-radius: 0 0 40px 40px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.45);
  display: flex;
  justify-content: center;
  align-items: center;
}

.pan-weights {
  display: flex;
  gap: 3px;
  transform: translateY(-8px);
}
.w-ingot {
  font-family: var(--display);
  font-size: 9px;
  font-weight: 700;
  background: #e6c875;
  color: #3b2c09;
  border: 1px solid #6b5113;
  border-radius: 2px;
  padding: 0 3px;
}

/* 水平照准线 */
.balance-sight-line {
  position: absolute;
  top: 58px;
  left: 0;
  right: 0;
  height: 1px;
  background: rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: flex-end;
  padding-right: 12px;
  pointer-events: none;
}
.balance-sight-line.aligned {
  background: var(--gold);
}
.sight-label {
  font-size: 10px;
  color: var(--dim);
  transform: translateY(-14px);
}
.balance-sight-line.aligned .sight-label {
  color: var(--gold);
  font-weight: 700;
}

.scale-hint {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--fs-note);
  color: var(--dim);
  white-space: nowrap;
}

/* 断语卡 */
.chenggu-verdict {
  margin-top: var(--sp-3);
  opacity: 0.35;
  filter: blur(1px);
  transition: all var(--dur-mid) var(--ease-out);
}
.chenggu-verdict.revealed {
  opacity: 1;
  filter: none;
}

.verdict-card {
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: var(--sp-3);
  text-align: center;
}

.v-head {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
}

.v-seal {
  font-family: var(--display);
  font-size: var(--fs-note);
  background: var(--gold);
  color: var(--on-accent);
  padding: 1px 6px;
  border-radius: var(--r-sm);
  font-weight: 700;
}

.v-title {
  font-family: var(--display);
  font-size: 1.15rem;
  color: var(--fg);
}

.v-weight {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--gold);
}

.v-poem {
  margin: var(--sp-2) 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.v-poem p {
  font-family: var(--display);
  font-size: 1.05rem;
  letter-spacing: 0.08em;
  color: var(--fg);
  margin: 0;
}

.v-footer {
  display: flex;
  justify-content: center;
  gap: var(--sp-3);
  font-size: var(--fs-note);
  color: var(--dim);
  border-top: var(--rule-hair) dashed var(--line);
  padding-top: 6px;
  margin-top: 6px;
}
</style>
