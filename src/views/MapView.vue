<script setup lang="ts">
/**
 * 道观地图 · 宋式青绿水墨舆图与全景游历 (MapView.vue)
 * ====================================================
 * v3「朱墨刻本」高阶交互版：
 *   - 建筑界画舆图（Song-Dynasty Woodblock Architectural Panorama）：
 *     以宋代古画界画风格手绘全观二十进殿宇之山门、四柱殿、司星台、问卜院、
 *     藏经阁、五行坛与演易崖；
 *   - 青石云路连线与殿宇交互：
 *     鼠标轻抚殿宇即闻檐铃微动（sfx.tick）、提灯引路，驻足浮现当值道长引语；
 *   - 踏访钤印：点击直奔对应殿堂，加盖朱砂「入殿」印信；
 *   - 舆图画境 / 四路殿目 双模式无缝切换。
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { vReveal } from '../lib/reveal'

const router = useRouter()

interface Hall {
  to: string
  label: string
  glyph: string
  line: string
  courtyard: string
}

interface PavilionNode {
  id: string
  to: string
  name: string
  zone: string
  who: string
  quote: string
  x: number
  y: number
  w: number
  h: number
  glyph: string
}

const GROUPS: Array<{ name: string; halls: Hall[] }> = [
  {
    name: '前殿 · 算命问事',
    halls: [
      { to: '/chart', label: '八字排盘', glyph: '八', line: '四柱翻牌，七维评分', courtyard: '纯阳主殿' },
      { to: '/ziwei', label: '紫微命盘', glyph: '紫', line: '十二宫与星空盘', courtyard: '司星台' },
      { to: '/liuyao', label: '六爻纳甲', glyph: '爻', line: '摇铜钱装卦，附卦库', courtyard: '揲蓍堂' },
      { to: '/meihua', label: '梅花易数', glyph: '梅', line: '时间起卦，体用生克', courtyard: '触机轩' },
      { to: '/shuzi', label: '数字能量', glyph: '数', line: '号码起卦，梅花新玩', courtyard: '机变斋' },
    ],
  },
  {
    name: '偏殿 · 每日速占',
    halls: [
      { to: '/daily', label: '每日一签', glyph: '签', line: '签筒摇签，六十支池', courtyard: '解签亭' },
      { to: '/jiaobei', label: '杯筊问事', glyph: '筊', line: '掷筊问允否，三圣为凭', courtyard: '灵应坛' },
      { to: '/xiaoliuren', label: '小六壬', glyph: '掌', line: '掐指一算，速断小事', courtyard: '马前舍' },
      { to: '/almanac', label: '今日黄历', glyph: '历', line: '十二时辰黄黑道', courtyard: '司历台' },
    ],
  },
  {
    name: '后山 · 观星演道',
    halls: [
      { to: '/wuxing', label: '五行天穹', glyph: '五', line: '体素五行，拖拽环游', courtyard: '天穹坛' },
      { to: '/qimen', label: '奇门入门盘', glyph: '奇', line: '定局布仪，旬空驿马', courtyard: '玄机洞' },
      { to: '/yanyi', label: '演易长卷', glyph: '䷀', line: '从无极到六十四卦', courtyard: '演易崖' },
      { to: '/sages', label: '道长图鉴', glyph: '鉴', line: '十位当值道长在此', courtyard: '知客堂' },
      { to: '/memory', label: '卦象记忆', glyph: '忆', line: '翻牌配对记八卦', courtyard: '明心阁' },
      { to: '/story', label: '易道长卷', glyph: '易', line: '滚动叙事，六幕演进', courtyard: '问道长廊' },
    ],
  },
  {
    name: '藏经阁 · 资料库',
    halls: [
      { to: '/classics', label: '典籍语料', glyph: '卷', line: '七部古书主题密度', courtyard: '七经阁' },
      { to: '/geju', label: '格局辞典', glyph: '格', line: '49 格局五书互证', courtyard: '规矩殿' },
      { to: '/rules', label: '规则库', glyph: '规', line: '799 条规则可审计', courtyard: '持尺堂' },
      { to: '/cases', label: '案例库', glyph: '案', line: '两千余例按信度筛', courtyard: '拾遗阁' },
      { to: '/settings', label: '客舍', glyph: '舍', line: '皮肤偏好与记录管理', courtyard: '客舍' },
    ],
  },
]

/** 各殿当值道长的引路话 */
const GUIDE: Record<string, { who: string; line: string }> = {
  '/chart': { who: '丹霞', line: '客官里边请，罗盘都替你擦亮了。' },
  '/ziwei': { who: '星阑', line: '今夜星空刚归位，就差点灯人了。' },
  '/liuyao': { who: '灵蓍', line: '铜钱洗净了，想问什么，摇之前先想清楚。' },
  '/meihua': { who: '灵蓍', line: '梅花一枝，时间起卦，最快的一课。' },
  '/daily': { who: '梅雪', line: '签筒抱来了——一支就好，不许偷看下一支。' },
  '/jiaobei': { who: '梅雪', line: '筊杯掷得响，答案掷得准。允不允，问了才算。' },
  '/xiaoliuren': { who: '灵蓍', line: '大安留连速喜，掐指便知，小事别排盘。' },
  '/almanac': { who: '素问', line: '今日五行穿什么颜色、哪个时辰行事，历上都写着。' },
  '/shuzi': { who: '灵蓍', line: '一串数字也能起卦，手机号生日都使得。' },
  '/wuxing': { who: '素问', line: '五行天穹开着，进去转一圈，比背口诀快。' },
  '/qimen': { who: '丹霞', line: '奇门地基刚打好，先看定局布仪，别急着上天盘。' },
  '/yanyi': { who: '星阑', line: '从无极滚到六十四卦，一路往下看就是一部易学史。' },
  '/sages': { who: '青玄', line: '观里上下十位都在图鉴里，去挑个投缘的说话。' },
  '/memory': { who: '青玄', line: '翻牌配对玩两局，八卦长相就刻进脑子了。' },
  '/story': { who: '云笈', line: '易道长卷铺开了，慢慢往下滚，六幕一路看到底。' },
  '/classics': { who: '云笈', line: '藏经阁七部古书都在架上，我扫了这么久的地，随你翻。' },
  '/geju': { who: '霜华', line: '四十九族格局谱系，个个来路清白，尽管查。' },
  '/rules': { who: '守拙', line: '七百九十九条规则码得整整齐齐，欢迎挑刺。' },
  '/cases': { who: '拾遗', line: '两千多个命例落着灰，提灯给你照着挑。' },
  '/settings': { who: '青玄', line: '衣房在客舍里，六套道袍随主题换，慢慢挑。' },
}

/** 舆图核心殿宇建筑节点分布（坐标按 1000×560 界画空间排布） */
const MAP_PAVILIONS: PavilionNode[] = [
  {
    id: 'shanmen',
    to: '/sages',
    name: '山门知客坊',
    zone: '山门迎客',
    who: '青玄',
    quote: '两界分凡圣，入山且定心。',
    x: 460,
    y: 470,
    w: 80,
    h: 56,
    glyph: '门',
  },
  {
    id: 'chart',
    to: '/chart',
    name: '纯阳排盘大殿',
    zone: '前殿',
    who: '丹霞',
    quote: '四柱干支定五行，命局生克辨真章。',
    x: 320,
    y: 350,
    w: 96,
    h: 68,
    glyph: '八',
  },
  {
    id: 'ziwei',
    to: '/ziwei',
    name: '司星摘星台',
    zone: '前殿',
    who: '星阑',
    quote: '紫微天府照十二，星移斗转步玉虚。',
    x: 580,
    y: 340,
    w: 92,
    h: 68,
    glyph: '紫',
  },
  {
    id: 'liuyao',
    to: '/liuyao',
    name: '灵蓍揲蓍堂',
    zone: '偏殿',
    who: '灵蓍',
    quote: '三掷铜钱辨阴阳，六爻纳甲见吉凶。',
    x: 160,
    y: 330,
    w: 86,
    h: 60,
    glyph: '爻',
  },
  {
    id: 'daily',
    to: '/daily',
    name: '梅雪解签亭',
    zone: '偏殿',
    who: '梅雪',
    quote: '六十灵签藏玄机，心诚一动得天语。',
    x: 770,
    y: 330,
    w: 86,
    h: 60,
    glyph: '签',
  },
  {
    id: 'cangjing',
    to: '/classics',
    name: '三教藏经七层阁',
    zone: '藏经阁',
    who: '云笈',
    quote: '七部古书罗锦帙，七百九十九规矩严。',
    x: 230,
    y: 180,
    w: 104,
    h: 76,
    glyph: '卷',
  },
  {
    id: 'wuxing',
    to: '/wuxing',
    name: '五行天穹坛',
    zone: '后山',
    who: '素问',
    quote: '木火土金水，五气朝元旋玉宇。',
    x: 700,
    y: 170,
    w: 100,
    h: 74,
    glyph: '五',
  },
  {
    id: 'yanyi',
    to: '/yanyi',
    name: '太极演易崖',
    zone: '后山',
    who: '霜华',
    quote: '无极太极分两仪，长卷演历天地变。',
    x: 460,
    y: 110,
    w: 96,
    h: 70,
    glyph: '易',
  },
]

const hoveredNode = ref<PavilionNode | null>(null)
const selectedTo = ref<string | null>(null)
const viewMode = ref<'map' | 'list'>('map')

const activeInfo = computed(() => {
  if (hoveredNode.value) return hoveredNode.value
  if (selectedTo.value) {
    return MAP_PAVILIONS.find((p) => p.to === selectedTo.value) ?? null
  }
  return null
})

function onHoverNode(p: PavilionNode): void {
  if (hoveredNode.value?.id === p.id) return
  hoveredNode.value = p
  sfx.tick()
}

function onLeaveNode(): void {
  hoveredNode.value = null
}

function go(to: string): void {
  selectedTo.value = to
  sfx.sealStamp(0.1)
  const g = GUIDE[to]
  if (g) toast(`${g.who}：「${g.line}」`, 4200)
  setTimeout(() => {
    router.push(to)
  }, 220)
}
</script>

<template>
  <main class="page map-page">
    <div class="card intro-card" v-reveal>
      <div class="intro-header">
        <div>
          <h2>道观地图 · 宋式全景舆图</h2>
          <p class="sub">
            全观二十进殿宇分列前殿、偏殿、后山与藏经阁。
            轻触画中殿阁可听铃引路、叩访当值道长。
          </p>
        </div>
        <div class="view-toggles">
          <button
            class="toggle-btn"
            :class="{ on: viewMode === 'map' }"
            @click="viewMode = 'map'; sfx.toggle()"
          >
            舆图画境
          </button>
          <button
            class="toggle-btn"
            :class="{ on: viewMode === 'list' }"
            @click="viewMode = 'list'; sfx.toggle()"
          >
            殿堂名目
          </button>
        </div>
      </div>
    </div>

    <!-- 舆图画卷模式：宋式界画青石水墨画卷 -->
    <section v-if="viewMode === 'map'" class="card panorama-card" v-reveal="60">
      <div class="map-viewport">
        <!-- 舆图顶栏状态与批注 -->
        <div class="map-status-bar">
          <span class="status-seal">观</span>
          <span class="status-text">
            {{ activeInfo ? `【${activeInfo.name}】 · ${activeInfo.who}道长候驾` : '游目骋怀 · 悬停殿阁探听玄机' }}
          </span>
          <span v-if="activeInfo" class="status-quote">「{{ activeInfo.quote }}」</span>
        </div>

        <!-- 宋式全景建筑矢量舆图 -->
        <svg
          class="temple-svg"
          viewBox="0 0 1000 560"
          preserveAspectRatio="xMidYMid meet"
          aria-label="道观全景舆图"
        >
          <!-- 远山轮廓与水墨云烟 -->
          <g class="distant-mountains" opacity="0.35">
            <path
              d="M 20 220 Q 140 120 280 180 T 520 100 T 780 160 T 980 130 L 1000 560 L 0 560 Z"
              fill="color-mix(in srgb, var(--dim) 14%, var(--panel-2))"
            />
            <path
              d="M 120 180 Q 260 80 440 140 T 720 70 T 920 120 L 1000 560 L 0 560 Z"
              fill="color-mix(in srgb, var(--dim) 22%, var(--panel-3))"
            />
          </g>

          <!-- 祥云流霭 -->
          <g class="clouds" opacity="0.4">
            <path
              d="M 80 140 Q 110 120, 140 140 Q 170 125, 200 140 Q 180 155, 140 152 Z"
              fill="var(--inset)"
              stroke="var(--line)"
              stroke-width="1"
            />
            <path
              d="M 820 200 Q 850 180, 880 200 Q 910 185, 940 200 Q 920 215, 880 212 Z"
              fill="var(--inset)"
              stroke="var(--line)"
              stroke-width="1"
            />
            <path
              d="M 380 70 Q 410 50, 440 70 Q 470 55, 500 70 Q 480 85, 440 82 Z"
              fill="var(--inset)"
              stroke="var(--line)"
              stroke-width="1"
            />
          </g>

          <!-- 青石步道连线 (Connecting Pathways) -->
          <g class="stone-paths">
            <!-- 山门至纯阳大殿 -->
            <path d="M 500 470 L 500 420 L 370 420 L 370 380" class="path-line" />
            <!-- 山门至司星台 -->
            <path d="M 500 470 L 500 420 L 625 420 L 625 380" class="path-line" />
            <!-- 纯阳殿至揲蓍堂 -->
            <path d="M 320 380 L 205 380 L 205 360" class="path-line" />
            <!-- 司星台至解签亭 -->
            <path d="M 670 370 L 810 370 L 810 360" class="path-line" />
            <!-- 纯阳殿至藏经阁 -->
            <path d="M 370 350 L 370 290 L 280 290 L 280 220" class="path-line" />
            <!-- 司星台至五行天穹 -->
            <path d="M 625 340 L 625 280 L 750 280 L 750 210" class="path-line" />
            <!-- 藏经阁至演易崖 -->
            <path d="M 280 180 L 390 180 L 390 145 L 460 145" class="path-line" />
            <!-- 五行坛至演易崖 -->
            <path d="M 750 170 L 610 170 L 610 145 L 560 145" class="path-line" />
          </g>

          <!-- 各殿宇建筑节点 (Interactive Pavilions) -->
          <g
            v-for="p in MAP_PAVILIONS"
            :key="p.id"
            class="map-pavilion-node"
            :class="{ active: hoveredNode?.id === p.id || selectedTo === p.to }"
            @mouseenter="onHoverNode(p)"
            @mouseleave="onLeaveNode"
            @click="go(p.to)"
          >
            <!-- 殿基院落矩形台基 -->
            <rect
              :x="p.x - p.w / 2"
              :y="p.y - p.h / 2"
              :width="p.w"
              :height="p.h"
              class="pavilion-base"
              rx="4"
            />

            <!-- 殿顶重檐挑角轮廓 -->
            <path
              :d="`
                M ${p.x - p.w / 2 - 8} ${p.y - p.h / 2 + 10}
                Q ${p.x} ${p.y - p.h / 2 - 16} ${p.x + p.w / 2 + 8} ${p.y - p.h / 2 + 10}
                L ${p.x + p.w / 2} ${p.y - p.h / 2 + 14}
                L ${p.x - p.w / 2} ${p.y - p.h / 2 + 14}
                Z
              `"
              class="pavilion-roof"
            />
            <!-- 屋脊饰金点 -->
            <circle :cx="p.x" :cy="p.y - p.h / 2 - 15" r="2.8" class="roof-finial" />

            <!-- 飞檐檐角悬铃 -->
            <circle :cx="p.x - p.w / 2 - 7" :cy="p.y - p.h / 2 + 13" r="1.8" class="roof-bell" />
            <circle :cx="p.x + p.w / 2 + 7" :cy="p.y - p.h / 2 + 13" r="1.8" class="roof-bell" />

            <!-- 殿阁匾额朱印与字样 -->
            <rect
              :x="p.x - 14"
              :y="p.y - 12"
              width="28"
              height="24"
              class="pavilion-signboard"
              rx="2"
            />
            <text :x="p.x" :y="p.y + 4" class="pavilion-glyph">{{ p.glyph }}</text>

            <!-- 殿堂名称标签 -->
            <text :x="p.x" :y="p.y + p.h / 2 + 18" class="pavilion-label">
              {{ p.name }}
            </text>

            <!-- 当值道长名签 -->
            <g class="sage-tag-pill" :transform="`translate(${p.x + p.w / 2 - 16}, ${p.y - p.h / 2 - 10})`">
              <rect x="0" y="0" width="30" height="14" rx="2" class="tag-box" />
              <text x="15" y="10" class="tag-txt">{{ p.who }}</text>
            </g>
          </g>
        </svg>

        <!-- 悬停交互详情卡 -->
        <transition name="pop-card">
          <div v-if="hoveredNode" class="map-hover-card" :style="{ left: `${hoveredNode.x / 10}%`, top: `${hoveredNode.y / 5.6}%` }">
            <div class="hover-head">
              <span class="hover-seal">{{ hoveredNode.glyph }}</span>
              <div class="hover-titles">
                <b>{{ hoveredNode.name }}</b>
                <small>{{ hoveredNode.zone }} · 当值道长 {{ hoveredNode.who }}</small>
              </div>
            </div>
            <p class="hover-quote">「{{ hoveredNode.quote }}」</p>
            <button class="hover-enter-btn" @click.stop="go(hoveredNode.to)">
              移步入殿 →
            </button>
          </div>
        </transition>
      </div>
    </section>

    <!-- 四路殿堂名目（完整网格） -->
    <section
      v-for="(g, gi) in GROUPS"
      :key="g.name"
      v-reveal="gi * 60"
      class="zone"
    >
      <div class="zone-title-bar">
        <h2>{{ g.name }}</h2>
        <span class="zone-count">{{ g.halls.length }} 进院落</span>
      </div>
      <div class="hall-grid">
        <button
          v-for="h in g.halls"
          :key="h.to"
          class="hall"
          :class="{ selected: selectedTo === h.to }"
          @click="go(h.to)"
          @mouseenter="sfx.tick()"
        >
          <div class="hall-top">
            <span class="h-glyph">{{ h.glyph }}</span>
            <span class="h-court">{{ h.courtyard }}</span>
          </div>
          <span class="h-label">{{ h.label }}</span>
          <span class="h-line">{{ h.line }}</span>
          <span class="h-guide" v-if="GUIDE[h.to]">
            <i>{{ GUIDE[h.to]!.who }}：</i>{{ GUIDE[h.to]!.line }}
          </span>
          <i class="h-arrow" aria-hidden="true">→</i>
        </button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.map-page {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.intro-card {
  padding: var(--sp-4) var(--sp-5);
}

.intro-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
  flex-wrap: wrap;
}

.view-toggles {
  display: flex;
  gap: 6px;
  background: var(--inset);
  padding: 3px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
}

.toggle-btn {
  padding: 4px 14px;
  background: none;
  border: none;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
  border-radius: 2px;
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}
.toggle-btn.on {
  background: var(--panel);
  color: var(--gold);
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
}

/* 舆图全景画境卡片 */
.panorama-card {
  position: relative;
  padding: 0;
  overflow: hidden;
  border: var(--rule-mid) solid var(--fg);
  border-bottom: var(--rule-hair) solid var(--gold);
}

.map-viewport {
  position: relative;
  width: 100%;
  background: var(--paper, #f7f4ec);
  overflow: hidden;
}

.map-status-bar {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4);
  background: var(--panel);
  border-bottom: var(--rule-hair) solid var(--line);
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}

.status-seal {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  background: var(--gold);
  color: var(--on-accent);
  font-weight: 700;
  font-size: 0.8rem;
  border-radius: 2px;
}

.status-quote {
  color: var(--gold);
  font-style: italic;
  margin-left: auto;
}

.temple-svg {
  display: block;
  width: 100%;
  height: auto;
  min-height: 380px;
}

/* 青石古道 */
.path-line {
  fill: none;
  stroke: var(--line);
  stroke-width: 2.2;
  stroke-dasharray: 4 3;
  stroke-linecap: round;
}

/* 殿宇节点 */
.map-pavilion-node {
  cursor: pointer;
  transition: transform var(--dur-fast) var(--ease-out);
}

.pavilion-base {
  fill: var(--panel);
  stroke: var(--fg);
  stroke-width: 1.8;
  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.1));
  transition: all var(--dur-fast) var(--ease-out);
}

.pavilion-roof {
  fill: var(--panel-2);
  stroke: var(--fg);
  stroke-width: 1.6;
  transition: all var(--dur-fast) var(--ease-out);
}

.roof-finial {
  fill: var(--gold);
}

.roof-bell {
  fill: var(--fg);
  opacity: 0.7;
}

.pavilion-signboard {
  fill: var(--gold);
  transition: transform var(--dur-fast) var(--ease-out);
}

.pavilion-glyph {
  fill: var(--on-accent);
  font-family: var(--display);
  font-size: 13px;
  font-weight: 700;
  text-anchor: middle;
  dominant-baseline: middle;
}

.pavilion-label {
  fill: var(--fg);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  text-anchor: middle;
  letter-spacing: 0.06em;
}

.sage-tag-pill .tag-box {
  fill: var(--panel);
  stroke: var(--gold);
  stroke-width: 1;
}

.sage-tag-pill .tag-txt {
  fill: var(--gold);
  font-family: var(--display);
  font-size: 9px;
  text-anchor: middle;
  font-weight: 700;
}

/* 悬停与激活态 */
.map-pavilion-node:hover .pavilion-base,
.map-pavilion-node.active .pavilion-base {
  stroke: var(--gold);
  fill: color-mix(in srgb, var(--gold) 10%, var(--panel));
}

.map-pavilion-node:hover .pavilion-roof,
.map-pavilion-node.active .pavilion-roof {
  stroke: var(--gold);
  fill: color-mix(in srgb, var(--gold) 20%, var(--panel-2));
}

.map-pavilion-node:hover .pavilion-label,
.map-pavilion-node.active .pavilion-label {
  fill: var(--gold);
}

/* 浮动指引卡 */
.map-hover-card {
  position: absolute;
  transform: translate(-50%, -115%);
  z-index: 50;
  width: 240px;
  background: var(--paper, #f7f4ec);
  border: var(--rule-mid) solid var(--fg);
  border-radius: var(--r-sm);
  padding: var(--sp-3);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.22);
  pointer-events: auto;
}

.hover-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  border-bottom: var(--rule-hair) dashed var(--line);
  padding-bottom: 6px;
  margin-bottom: 6px;
}

.hover-seal {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 0.9rem;
  font-weight: 700;
  border-radius: 2px;
}

.hover-titles b {
  display: block;
  font-family: var(--display);
  font-size: 0.92rem;
  color: var(--fg);
}

.hover-titles small {
  display: block;
  font-size: 0.75rem;
  color: var(--dim);
}

.hover-quote {
  margin: 0 0 8px;
  font-family: var(--display);
  font-size: 0.82rem;
  color: var(--fg);
  line-height: var(--lh-loose);
  font-style: italic;
}

.hover-enter-btn {
  width: 100%;
  padding: 4px 0;
  background: var(--gold);
  color: var(--on-accent);
  border: none;
  border-radius: 2px;
  font-family: var(--display);
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  transition: opacity var(--dur-fast) var(--ease-out);
}
.hover-enter-btn:hover {
  opacity: 0.9;
}

/* 四路殿宇名目 */
.zone {
  margin-bottom: var(--sp-4);
}

.zone-title-bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: var(--sp-3);
  border-bottom: var(--rule-hair) solid var(--line);
  padding-bottom: var(--sp-1);
}

.zone-count {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
}

.hall-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: var(--sp-3);
}

.hall {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: var(--sp-3) var(--sp-4) var(--sp-4);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  background: var(--panel-2);
  color: var(--fg);
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  min-height: 0;
  text-align: left;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}

.hall:hover {
  border-color: var(--gold);
  background: var(--panel-3);
}

.hall:focus-visible {
  outline: var(--rule-mid) solid var(--gold);
  outline-offset: 2px;
}

.hall-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.h-glyph {
  font-family: var(--display);
  font-size: var(--fs-h2);
  color: var(--gold);
  line-height: var(--lh-tight);
}

.h-court {
  font-family: var(--display);
  font-size: 0.75rem;
  color: var(--dim);
  background: var(--inset);
  padding: 2px 6px;
  border-radius: 2px;
  border: var(--rule-hair) solid var(--line);
}

.h-label {
  font-family: var(--display);
  font-size: var(--fs-body);
  color: var(--fg);
  font-weight: 700;
}

.h-line {
  font-size: var(--fs-note);
  color: var(--dim);
  line-height: var(--lh-tight);
}

.h-guide {
  font-size: 0.78rem;
  color: var(--fg);
  line-height: 1.4;
  margin-top: 4px;
  padding-top: 4px;
  border-top: var(--rule-hair) dashed var(--line);
  width: 100%;
}
.h-guide i {
  color: var(--gold);
  font-style: normal;
  font-weight: 700;
}

.h-arrow {
  position: absolute;
  right: var(--sp-3);
  bottom: var(--sp-3);
  font-style: normal;
  font-family: var(--mono);
  color: var(--dim);
  transition: color var(--dur-fast) var(--ease-out);
}
.hall:hover .h-arrow {
  color: var(--gold);
}

/* 动效 */
.pop-card-enter-active,
.pop-card-leave-active {
  transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.pop-card-enter-from,
.pop-card-leave-to {
  opacity: 0;
  transform: translate(-50%, -100%) scale(0.92);
}

@media (max-width: 640px) {
  .temple-svg {
    min-height: 280px;
  }
  .map-hover-card {
    width: 200px;
    font-size: 0.8rem;
  }
  .status-quote {
    display: none;
  }
}
</style>
