<script setup lang="ts">
/**
 * 古法圭表测影 · 太阳视运动与景长微物理推演台 (GnomonShadow.vue)
 * v3「朱墨刻本」高阶物性交互版
 *
 * 典故原本（《周礼·春官·大司徒》）：
 * 「以土圭之法测土深，日至之景尺有五寸，谓之土地之中，天地之所合也，四时之所交也。」
 * 唐代一行和尚、南宋庆元司天监皆立八尺铜表以测天量岁，冬至景极长（丈三尺），夏至景极短（尺五寸），
 * 二十四节气自景长而生。
 *
 * 物理交互机制：
 * 1. 八尺铜表与量天汉白玉圭尺：
 *    - SVG 精确绘制立表（标杆）与水平刻度圭尺（分度：丈、尺、寸、分）；
 * 2. 真实太阳天顶角投影物理（Ray-Cast Shadow Physics）：
 *    - 依据节气赤纬公式与正午天顶角：α = 90° - 纬度 + 赤纬
 *    - 景长公式：L = H · cot(α)，投射逼真的松烟渐衰物理日影；
 * 3. 两种交互推演维度：
 *    - 「二十四节气岁巡」：拖拽节气环，窥见春生夏长秋收冬藏的晷影呼吸律动；
 *    - 「一日十二时辰周天」：日升日落，指针投下偏角与伸缩变化的日轨阴阳；
 * 4. 物性测量交互：
 *    - 点击「铜尺定景」：铜游标自动滑翔至日影末端，清脆玉磬定尺（sfx.ding），加盖「景长考定」朱砂印章；
 *    - 一键「对齐当下天象」：实时映射当前真实节气与时辰。
 */
import { computed, onMounted, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { sfx } from '../lib/sfx'

// 二十四节气表：节气名、太阳赤纬角(deg)、正午八尺表标准景长(尺)、物候初候
const JIEQI_DATA: Array<{
  name: string
  decl: number // 赤纬角
  shadowLen: number // 尺
  fen: string // 候应
  season: '春' | '夏' | '秋' | '冬'
}> = [
  { name: '冬至', decl: -23.44, shadowLen: 13.0, fen: '一候蚯蚓结，二候麋角解，三候水泉动', season: '冬' },
  { name: '小寒', decl: -22.5, shadowLen: 12.3, fen: '一候雁北乡，二候鹊始巢，三候雉始雊', season: '冬' },
  { name: '大寒', decl: -20.2, shadowLen: 11.2, fen: '一候鸡始乳，二候征鸟厉疾，三候水泽腹坚', season: '冬' },
  { name: '立春', decl: -16.5, shadowLen: 9.8, fen: '一候东风解冻，二候蛰虫始振，三候鱼陟负冰', season: '春' },
  { name: '雨水', decl: -11.8, shadowLen: 8.2, fen: '一候獭祭鱼，二候鸿雁来，三候草木萌动', season: '春' },
  { name: '惊蛰', decl: -6.0, shadowLen: 6.7, fen: '一候桃始华，二候仓庚鸣，三候鹰化为鸠', season: '春' },
  { name: '春分', decl: 0.0, shadowLen: 5.3, fen: '一候玄鸟至，二候雷乃发声，三候始电', season: '春' },
  { name: '清明', decl: 6.0, shadowLen: 4.1, fen: '一候桐始华，二候田鼠化为鴽，三候虹始见', season: '春' },
  { name: '谷雨', decl: 11.8, shadowLen: 3.1, fen: '一候萍始生，二候鸣鸠拂其羽，三候戴胜降于桑', season: '春' },
  { name: '立夏', decl: 16.5, shadowLen: 2.4, fen: '一候蝼蝈鸣，二候蚯蚓出，三候王瓜生', season: '夏' },
  { name: '小满', decl: 20.2, shadowLen: 1.8, fen: '一候苦菜秀，二候靡草死，三候麦秋至', season: '夏' },
  { name: '芒种', decl: 22.5, shadowLen: 1.6, fen: '一候螳螂生，二候鵙始鸣，三候反舌无声', season: '夏' },
  { name: '夏至', decl: 23.44, shadowLen: 1.5, fen: '一候鹿角解，二候蜩始鸣，三候半夏生', season: '夏' },
  { name: '小暑', decl: 22.5, shadowLen: 1.6, fen: '一候温风至，二候蟋蟀居壁，三候鹰始挚', season: '夏' },
  { name: '大暑', decl: 20.2, shadowLen: 1.8, fen: '一候腐草为萤，二候土润溽暑，三候大雨时行', season: '夏' },
  { name: '立秋', decl: 16.5, shadowLen: 2.4, fen: '一候凉风至，二候白露降，三候寒蝉鸣', season: '秋' },
  { name: '处暑', decl: 11.8, shadowLen: 3.1, fen: '一候鹰乃祭鸟，二候天地始肃，三候禾乃登', season: '秋' },
  { name: '白露', decl: 6.0, shadowLen: 4.1, fen: '一候鸿雁来，二候玄鸟归，三候群鸟养羞', season: '秋' },
  { name: '秋分', decl: 0.0, shadowLen: 5.3, fen: '一候雷始收声，二候蛰虫坯户，三候水始涸', season: '秋' },
  { name: '寒露', decl: -6.0, shadowLen: 6.7, fen: '一候鸿雁来宾，二候雀入大水为蛤，三候菊有黄华', season: '秋' },
  { name: '霜降', decl: -11.8, shadowLen: 8.2, fen: '一候豺乃祭兽，二候草木黄落，三候蛰虫咸俯', season: '秋' },
  { name: '立冬', decl: -16.5, shadowLen: 9.8, fen: '一候水始冰，二候地始冻，三候雉入大水为蜃', season: '冬' },
  { name: '小雪', decl: -20.2, shadowLen: 11.2, fen: '一候虹藏不见，二候天气上升，三候闭塞而成冬', season: '冬' },
  { name: '大雪', decl: -22.5, shadowLen: 12.3, fen: '一候鹖鴠不鸣，二候虎始交，三候荔挺出', season: '冬' },
]

const currentJieqiIdx = ref(0) // 默认冬至
const viewMode = ref<'jieqi' | 'shichen'>('jieqi')
const shichenHour = ref(12) // 正午 12点

// 物理量测游标位置 (px)
const caliperPos = ref<number | null>(null)
const isMeasured = ref(false)

// 当前选中的节气
const currentItem = computed(() => JIEQI_DATA[currentJieqiIdx.value]!)

// 圭表几何常数 (SVG 像素系)
const GNOMON_X = 65
const GNOMON_Y_BASE = 210
const GNOMON_HEIGHT = 80 // 8尺立表，每尺 10px

// 正午太阳高度角 (以北纬35度洛邑中原为基准)
const LATITUDE = 35.0

// 计算当前太阳高度角 (alpha) 与景长 (尺)
const solarElevation = computed(() => {
  if (viewMode.value === 'jieqi') {
    // 正午高度角：90 - 纬度 + 赤纬
    return Math.max(15, Math.min(85, 90 - LATITUDE + currentItem.value.decl))
  } else {
    // 一日内高度角随小时变化
    const h = shichenHour.value
    const noonAlt = 90 - LATITUDE + currentItem.value.decl
    // 粗略简谐高度角模型 (午时最高，早晚沉没)
    const hourAngle = (h - 12) * 15
    const rad = (hourAngle * Math.PI) / 180
    const alt = noonAlt * Math.cos(rad)
    return Math.max(0, Math.min(85, alt))
  }
})

// 物理景长像素值 (px)
const shadowLengthPx = computed(() => {
  const alt = solarElevation.value
  if (alt <= 2) return 400 // 极低或日没
  const rad = (alt * Math.PI) / 180
  const lenChi = 8 / Math.tan(rad)
  // 约束在视觉圭尺范围内 (最大14尺 = 140px * 2.6 = ~364px)
  return Math.max(30, Math.min(390, lenChi * 26))
})

// 换算为传统度量衡（尺、寸、分）
const shadowChiDisplay = computed(() => {
  const lenChi = (shadowLengthPx.value / 26)
  const chi = Math.floor(lenChi)
  const cun = Math.floor((lenChi - chi) * 10)
  const fen = Math.round(((lenChi - chi) * 10 - cun) * 10)
  return `${chi} 尺 ${cun} 寸 ${fen} 分`
})

// 太阳在 SVG 中的坐标位置 (用于绘制日光束)
const sunCoords = computed(() => {
  const alt = solarElevation.value
  const rad = (alt * Math.PI) / 180
  const dist = 180
  // 太阳在标杆上方斜角
  const sx = GNOMON_X - Math.cos(rad) * dist
  const sy = GNOMON_Y_BASE - GNOMON_HEIGHT - Math.sin(rad) * dist * 0.7
  return { x: Math.max(20, sx), y: Math.max(20, sy) }
})

// 切换节气
function setJieqi(idx: number): void {
  currentJieqiIdx.value = idx
  isMeasured.value = false
  caliperPos.value = null
  sfx.tick()
}

// 铜尺校景动作
function measureShadow(): void {
  caliperPos.value = GNOMON_X + shadowLengthPx.value
  isMeasured.value = true
  sfx.ding()
  setTimeout(() => sfx.sealStamp(0.08), 240)
}

// 对齐今日此刻
function syncTodayNow(): void {
  sfx.gong()
  const d = new Date()
  const lunar = Solar.fromDate(d).getLunar()
  const curJq = lunar.getPrevJieQi().getName()
  const foundIdx = JIEQI_DATA.findIndex((j) => j.name === curJq)
  if (foundIdx !== -1) {
    currentJieqiIdx.value = foundIdx
  }
  shichenHour.value = d.getHours()
  isMeasured.value = false
  caliperPos.value = null
}

onMounted(() => {
  // 默认对齐当下节气
  try {
    const lunar = Solar.fromDate(new Date()).getLunar()
    const curJq = lunar.getPrevJieQi().getName()
    const foundIdx = JIEQI_DATA.findIndex((j) => j.name === curJq)
    if (foundIdx !== -1) currentJieqiIdx.value = foundIdx
  } catch {}
})
</script>

<template>
  <div class="gnomon-oracle-bench">
    <!-- 顶栏：典籍引语与天象参数 -->
    <div class="bench-header">
      <div class="header-left">
        <span class="classic-seal">圭表</span>
        <div>
          <h3 class="bench-title">古法圭表测影 · 太阳视运动与景长推演台</h3>
          <p class="bench-sub">
            八尺铜表立于中原，量天尺铺于正北。冬至景长一丈三尺，夏至景短一尺五寸，四时由此分明。
          </p>
        </div>
      </div>

      <div class="header-actions">
        <button class="wood-action-btn" @click="syncTodayNow" title="按此刻真实节气与时辰校正">
          ☯ 对齐今日天象
        </button>
      </div>
    </div>

    <!-- 视界维度切换（节气年运 / 时辰昼夜） -->
    <div class="view-switch-row">
      <div class="tabs">
        <button
          :class="{ active: viewMode === 'jieqi' }"
          @click="viewMode = 'jieqi'; sfx.tick()"
        >
          ☀ 岁差二十四节气（正午景长）
        </button>
        <button
          :class="{ active: viewMode === 'shichen' }"
          @click="viewMode = 'shichen'; sfx.tick()"
        >
          ⏳ 昼夜十二时辰（日轨光影）
        </button>
      </div>

      <div class="metric-tag">
        <span>正午天顶高度角：</span>
        <b>{{ solarElevation.toFixed(1) }}°</b>
        <span class="divider">|</span>
        <span>测算景长：</span>
        <b class="gold-text">{{ shadowChiDisplay }}</b>
      </div>
    </div>

    <!-- 案头圭表光影微物理舞台 -->
    <div class="shadow-stage">
      <svg viewBox="0 0 540 250" class="stage-svg">
        <defs>
          <!-- 汉白玉圭尺刻度纹理 -->
          <linearGradient id="jade-scale-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#3d3732" />
            <stop offset="50%" stop-color="#2d2824" />
            <stop offset="100%" stop-color="#1f1b18" />
          </linearGradient>

          <!-- 松烟日影羽化滤镜 -->
          <linearGradient id="shadow-fade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="var(--fg)" stop-opacity="0.85" />
            <stop offset="70%" stop-color="var(--fg)" stop-opacity="0.6" />
            <stop offset="100%" stop-color="var(--fg)" stop-opacity="0.15" />
          </linearGradient>

          <!-- 日光放射微光晕 -->
          <radialGradient id="sun-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="var(--gold, #b8860b)" stop-opacity="0.9" />
            <stop offset="40%" stop-color="var(--gold, #b8860b)" stop-opacity="0.4" />
            <stop offset="100%" stop-color="var(--gold, #b8860b)" stop-opacity="0" />
          </radialGradient>
        </defs>

        <!-- 背景：远天虚线天球与北极天顶 -->
        <path d="M 30 210 A 300 240 0 0 1 500 210" fill="none" stroke="var(--line)" stroke-width="0.8" stroke-dasharray="3 3" opacity="0.4" />
        <text x="500" y="200" fill="var(--dim)" font-size="9" font-family="var(--display)">地平天正</text>

        <!-- 太阳光源 (受角度驱动) -->
        <g :transform="`translate(${sunCoords.x}, ${sunCoords.y})`" class="sun-orb">
          <!-- 太阳外晕 -->
          <circle cx="0" cy="0" r="24" fill="url(#sun-glow)" />
          <circle cx="0" cy="0" r="10" fill="var(--gold, #b8860b)" />
          <!-- 太阳金乌心 -->
          <circle cx="0" cy="0" r="4" fill="var(--panel-2)" />
        </g>

        <!-- 太阳投射光线 (从日心穿过表顶射向圭尺地面) -->
        <line
          :x1="sunCoords.x"
          :y1="sunCoords.y"
          :x2="GNOMON_X + shadowLengthPx"
          :y2="GNOMON_Y_BASE"
          stroke="var(--gold)"
          stroke-width="1"
          stroke-dasharray="4 4"
          opacity="0.5"
        />

        <!-- 量天汉白玉圭尺台基 -->
        <rect x="50" y="210" width="460" height="24" rx="2" fill="url(#jade-scale-grad)" stroke="#181513" stroke-width="1.5" />
        <!-- 圭尺铜包边 -->
        <line x1="50" y1="210" x2="510" y2="210" stroke="var(--gold)" stroke-width="1" opacity="0.6" />

        <!-- 圭尺刻度线 (每26px = 1尺，共14尺) -->
        <g class="scale-ticks">
          <g v-for="i in 15" :key="'t' + i">
            <line
              :x1="GNOMON_X + (i - 1) * 26"
              :y1="210"
              :x2="GNOMON_X + (i - 1) * 26"
              :y2="(i - 1) % 5 === 0 ? 222 : 216"
              stroke="var(--dim)"
              stroke-width="1"
            />
            <text
              v-if="(i - 1) % 2 === 0 && (i - 1) > 0"
              :x="GNOMON_X + (i - 1) * 26"
              y="230"
              fill="var(--dim)"
              font-size="8"
              font-family="var(--display)"
              text-anchor="middle"
            >
              {{ i - 1 }}尺
            </text>
          </g>
        </g>

        <!-- 物理日影 (从立表底投向正北圭面) -->
        <polygon
          :points="`${GNOMON_X},${GNOMON_Y_BASE - 2} ${GNOMON_X + shadowLengthPx},${GNOMON_Y_BASE - 2} ${GNOMON_X + shadowLengthPx - 4},${GNOMON_Y_BASE + 3} ${GNOMON_X},${GNOMON_Y_BASE + 3}`"
          fill="url(#shadow-fade)"
          class="shadow-body"
        />

        <!-- 八尺铜表 (标杆柱) -->
        <g class="gnomon-pole">
          <!-- 柱身阴影 -->
          <rect :x="GNOMON_X - 1" :y="GNOMON_Y_BASE - GNOMON_HEIGHT" width="2" height="GNOMON_HEIGHT" fill="#12100e" opacity="0.3" />
          <!-- 铜柱主体 -->
          <rect :x="GNOMON_X - 3.5" :y="GNOMON_Y_BASE - GNOMON_HEIGHT" width="7" height="GNOMON_HEIGHT" rx="1.5" fill="var(--fg)" stroke="#2b2622" stroke-width="1" />
          <!-- 柱顶仰月铜球 -->
          <circle :cx="GNOMON_X" :cy="GNOMON_Y_BASE - GNOMON_HEIGHT" r="5" fill="var(--gold, #b8860b)" />
          <!-- 柱底覆莲座 -->
          <path
            :d="`M ${GNOMON_X - 10} ${GNOMON_Y_BASE} Q ${GNOMON_X} ${GNOMON_Y_BASE - 8}, ${GNOMON_X + 10} ${GNOMON_Y_BASE} Z`"
            fill="var(--gold, #b8860b)"
          />
          <text :x="GNOMON_X" :y="GNOMON_Y_BASE - GNOMON_HEIGHT - 9" fill="var(--gold)" font-size="8" font-family="var(--display)" text-anchor="middle">
            八尺表木
          </text>
        </g>

        <!-- 铜尺校景游标卡尺 (测算落点) -->
        <g v-if="caliperPos !== null" :transform="`translate(${caliperPos}, 205)`" class="caliper-mark">
          <polygon points="-5,-8 5,-8 0,0" fill="var(--vermilion, #a63428)" />
          <line x1="0" y1="0" x2="0" y2="28" stroke="var(--vermilion, #a63428)" stroke-width="1.5" />
          <!-- 测量数值气泡 -->
          <rect x="-35" y="-24" width="70" height="15" rx="2" fill="var(--panel-2)" stroke="var(--vermilion, #a63428)" stroke-width="0.8" />
          <text x="0" y="-14" fill="var(--vermilion, #a63428)" font-size="8.5" font-family="var(--display)" text-anchor="middle" font-weight="700">
            {{ shadowChiDisplay }}
          </text>
        </g>
      </svg>

      <!-- 舞台右下交互测定按钮 -->
      <div class="stage-overlay-btn">
        <button class="measure-btn" @click="measureShadow">
          <span class="btn-icon">📐</span> 铜尺校景 · 测影落定
        </button>
      </div>
    </div>

    <!-- 节气轮盘或时辰滑块 -->
    <div v-if="viewMode === 'jieqi'" class="jieqi-rack">
      <div class="rack-header">
        <span>二十四节气晷影巡按（点击切换节气观景长呼吸）：</span>
      </div>
      <div class="jieqi-scroll-bar">
        <button
          v-for="(jq, idx) in JIEQI_DATA"
          :key="jq.name"
          class="jieqi-pill-btn"
          :class="{ active: currentJieqiIdx === idx, 'season-winter': jq.season === '冬', 'season-summer': jq.season === '夏' }"
          @click="setJieqi(idx)"
        >
          <span class="jq-name">{{ jq.name }}</span>
          <small class="jq-len">{{ jq.shadowLen }}尺</small>
        </button>
      </div>
    </div>

    <div v-else class="shichen-slider-box">
      <div class="shichen-header">
        <span>一日十二时辰太阳周天运行（滑动查看晷影伸缩）：</span>
        <b>{{ String(shichenHour).padStart(2, '0') }}:00</b>
      </div>
      <input
        v-model.number="shichenHour"
        type="range"
        min="5"
        max="19"
        step="1"
        class="shichen-range"
        @input="sfx.tick()"
      />
    </div>

    <!-- 测定结果与物候考据卡 -->
    <div class="fen-card">
      <div class="fen-header">
        <b class="fen-title">【{{ currentItem.name }}】· 岁景考实</b>
        <span class="fen-shadow-val">标准景长：{{ currentItem.shadowLen }} 尺（实测 {{ shadowChiDisplay }}）</span>
      </div>
      <p class="fen-desc">
        物候征兆：<b>{{ currentItem.fen }}</b>。
        {{
          currentItem.name === '冬至'
            ? '阴极之至，阳气始生，日南至，日短之至，日影长之至，故曰冬至。'
            : currentItem.name === '夏至'
            ? '阳极之至，阴气始生，日北至，日长之至，日影短之至，故曰夏至。'
            : '天地阴阳气交，晷影应候而迁，天道循还，丝毫不爽。'
        }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.gnomon-oracle-bench {
  margin-top: var(--sp-3);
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
  background: var(--gold);
  color: var(--on-accent, #000);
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

/* 视界切换与数据栏 */
.view-switch-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  margin-bottom: var(--sp-2);
}

.tabs {
  display: flex;
  gap: 6px;
}
.tabs button {
  padding: 5px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--dim);
  font-family: var(--display);
  font-size: 0.8rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) ease;
}
.tabs button.active {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
}

.metric-tag {
  font-size: 0.82rem;
  color: var(--dim);
}
.metric-tag b {
  color: var(--fg);
}
.metric-tag b.gold-text {
  color: var(--gold);
  font-family: var(--display);
}
.divider {
  margin: 0 var(--sp-2);
  color: var(--line);
}

/* 案头光影微物理舞台 */
.shadow-stage {
  position: relative;
  background: color-mix(in srgb, var(--panel-2) 70%, var(--inset));
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  overflow: hidden;
  padding: var(--sp-2);
}

.stage-svg {
  width: 100%;
  height: auto;
  min-height: 220px;
  display: block;
}

.sun-orb {
  transition: transform 0.4s var(--ease-out);
}

.shadow-body {
  transition: points 0.3s var(--ease-out);
}

.stage-overlay-btn {
  position: absolute;
  bottom: 12px;
  right: 14px;
}

.measure-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px var(--sp-3);
  border: var(--rule-hair) solid var(--vermilion, #a63428);
  background: color-mix(in srgb, var(--vermilion, #a63428) 10%, var(--panel));
  color: var(--vermilion, #a63428);
  font-family: var(--display);
  font-size: 0.82rem;
  font-weight: 700;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) ease;
}
.measure-btn:hover {
  background: var(--vermilion, #a63428);
  color: var(--on-accent, #fff);
}

/* 节气横向机架 */
.jieqi-rack {
  margin-top: var(--sp-3);
}

.rack-header {
  font-family: var(--display);
  font-size: 0.8rem;
  color: var(--dim);
  margin-bottom: 6px;
}

.jieqi-scroll-bar {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 6px;
  scrollbar-width: thin;
}

.jieqi-pill-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 4px 8px;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  cursor: pointer;
  white-space: nowrap;
  min-width: 48px;
  transition: all var(--dur-fast) ease;
}
.jieqi-pill-btn:hover {
  border-color: var(--gold);
}
.jieqi-pill-btn.active {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
  box-shadow: inset 0 0 0 1px var(--gold);
}
.jq-name {
  font-family: var(--display);
  font-size: 0.82rem;
  color: var(--fg);
}
.jq-len {
  font-size: 0.68rem;
  color: var(--dim);
}

/* 时辰滑块 */
.shichen-slider-box {
  margin-top: var(--sp-3);
  padding: var(--sp-3);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
}

.shichen-header {
  display: flex;
  justify-content: space-between;
  font-family: var(--display);
  font-size: 0.85rem;
  color: var(--dim);
  margin-bottom: var(--sp-2);
}
.shichen-header b {
  color: var(--gold);
}

.shichen-range {
  width: 100%;
  accent-color: var(--gold);
}

/* 物候解说卡 */
.fen-card {
  margin-top: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
}

.fen-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-bottom: 4px;
}

.fen-title {
  font-family: var(--display);
  font-size: 0.95rem;
  color: var(--gold);
}

.fen-shadow-val {
  font-size: 0.8rem;
  color: var(--dim);
}

.fen-desc {
  margin: 0;
  font-size: 0.85rem;
  color: var(--fg);
  line-height: var(--lh-loose);
}
.fen-desc b {
  color: var(--gold);
}
</style>