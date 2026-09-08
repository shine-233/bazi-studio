<script setup lang="ts">
/**
 * 站级外壳 · v3「朱墨刻本」
 * ============
 * v2 的外壳同时跑着 14 套环境特效（极光 bloom、胶片颗粒、一炷香、光标环、
 * 光标拖尾、流星、道长巡游、每页精灵、符箓雨、旋转 logo、主题装饰、转场纱幕…），
 * 它们互相抢注意力，也是"难看"的主因之一。v3 全部删除，只留三件事：
 *   1. 版心口（masthead）：书名 + 四簇目录 + 工具
 *   2. 朱墨双线（2px 墨 + 1px 朱）——刻本翻开就该看到的那道印痕
 *   3. 回到卷首（BackToTop）——全站唯一的滚动辅助，v2 有三个
 * Ctrl/⌘ K 跳转面板（Palette）保留，它是真功能不是装饰。
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import Palette from './components/Palette.vue'
import BackToTop from './components/BackToTop.vue'
import ScrollProgress from './components/ScrollProgress.vue'
import InkFluid from './components/InkFluid.vue'
import TransitionVeil from './components/TransitionVeil.vue'
import VermilionBrush from './components/VermilionBrush.vue'
import SealWorkbench from './components/SealWorkbench.vue'
import CompanionSage from './components/CompanionSage.vue'
import TalismanEgg from './components/TalismanEgg.vue'
import InkCursorTrail from './components/InkCursorTrail.vue'
import SoundDesk from './components/SoundDesk.vue'
import DeskCheatSheet from './components/DeskCheatSheet.vue'
import DeskPhysicsPlayground from './components/DeskPhysicsPlayground.vue'
import SeasonalAtmosphere from './components/SeasonalAtmosphere.vue'
import DeskQuickDock from './components/DeskQuickDock.vue'
import { isSoundOn, sfx, toggleSound } from './lib/sfx'
import { THEMES, applyTheme, initTheme, themeId } from './data/themes'

const route = useRoute()
const soundOn = ref(isSoundOn())
const showSealWorkbench = ref(false)
const showSoundDesk = ref(false)
const showCheatSheet = ref(false)
const showPhysicsToy = ref(false)
function onToggleSound(): void {
  soundOn.value = toggleSound()
}

function onTriggerBrush(): void {
  window.dispatchEvent(new CustomEvent('toggle-vermilion-brush'))
}

/* 山门朱印三叩触发彩蛋 */
let sealClickCount = 0
let sealClickTimer: number | null = null
function onSealClick(e: MouseEvent): void {
  e.preventDefault()
  sealClickCount++
  sfx.sealStamp(0.08)
  if (sealClickTimer !== null) window.clearTimeout(sealClickTimer)
  if (sealClickCount >= 3) {
    sealClickCount = 0
    window.dispatchEvent(new CustomEvent('trigger-talisman-egg'))
  } else {
    sealClickTimer = window.setTimeout(() => {
      sealClickCount = 0
    }, 750)
  }
}

/* 皮肤：六套纸墨，切换即写 localStorage */
const showThemes = ref(false)
const activeTheme = themeId
function pickTheme(id: string): void {
  applyTheme(id)
  sfx.toggle()
}

/* 目录：桌面为四个下拉，窄屏收成一张整幅的目录页 */
const openMenu = ref<string | null>(null)
const mobileOpen = ref(false)
let openedByHover = false
let dropCloseTimer: number | null = null

function onDocClick(e: MouseEvent): void {
  const t = e.target as HTMLElement | null
  if (!t?.closest('.theme-wrap')) showThemes.value = false
  if (!t?.closest('.nav')) openMenu.value = null
}

/** 导航四簇：算（排盘问命）/ 占（每日速占）/ 游（互动体验）/ 藏（资料库）。
 *  20 个入口收在四簇里，Ctrl/⌘ K 面板兜底直达。分组与顺序沿用 v2，不动信息架构。 */
const NAV_GROUPS: Array<{
  key: string
  cap: string
  title: string
  items: Array<{ to: string; label: string; glyph: string }>
}> = [
  {
    key: 'suan',
    cap: '算',
    title: '排盘问命',
    items: [
      { to: '/chart', label: '八字排盘', glyph: '八' },
      { to: '/ziwei', label: '紫微命盘', glyph: '紫' },
      { to: '/qimen', label: '奇门入门', glyph: '奇' },
      { to: '/liuyao', label: '六爻纳甲', glyph: '爻' },
      { to: '/meihua', label: '梅花易数', glyph: '梅' },
      { to: '/shuzi', label: '数字能量', glyph: '数' },
    ],
  },
  {
    key: 'zhan',
    cap: '占',
    title: '每日速占',
    items: [
      { to: '/daily', label: '每日一签', glyph: '签' },
      { to: '/almanac', label: '今日黄历', glyph: '历' },
      { to: '/xiaoliuren', label: '小六壬', glyph: '掌' },
      { to: '/jiaobei', label: '杯筊问事', glyph: '筊' },
    ],
  },
  {
    key: 'you',
    cap: '游',
    title: '互动体验',
    items: [
      { to: '/wuxing', label: '五行天穹', glyph: '五' },
      { to: '/yanyi', label: '演易', glyph: '䷀' },
      { to: '/story', label: '易道长卷', glyph: '卷' },
      { to: '/map', label: '道观地图', glyph: '观' },
      { to: '/shanshui', label: '千里江山', glyph: '峦' },
      { to: '/weiqi', label: '手谈对弈', glyph: '棋' },
      { to: '/duobaoge', label: '案头多宝阁', glyph: '阁' },
      { to: '/talisman', label: '灵符工坊', glyph: '符' },
      { to: '/tea', label: '煮茶品茗', glyph: '茶' },
      { to: '/pond', label: '洗砚池', glyph: '鲤' },
      { to: '/bianzhong', label: '青铜编钟', glyph: '钟' },
      { to: '/sunmao', label: '榫卯营造', glyph: '卯' },
      { to: '/piying', label: '华县皮影', glyph: '影' },
      { to: '/didong', label: '候风地动仪', glyph: '动' },
      { to: '/luopan', label: '万安罗盘', glyph: '罗' },
      { to: '/yixiang', label: '水运仪象台', glyph: '象' },
      { to: '/ceramics', label: '官窑瓷艺', glyph: '瓷' },
      { to: '/huozi', label: '毕昇活字', glyph: '活' },
      { to: '/touguang', label: '西汉透光鉴', glyph: '鉴' },
      { to: '/zoumadeng', label: '宋代走马灯', glyph: '灯' },
      { to: '/lvlu', label: '律吕神机', glyph: '律' },
      { to: '/sinan', label: '磁石司南', glyph: '南' },
      { to: '/rigui', label: '赤道日晷', glyph: '晷' },
      { to: '/staratlas', label: '石刻天图', glyph: '星' },
      { to: '/longxi', label: '青铜龙洗', glyph: '洗' },
      { to: '/touhu', label: '宴饮投壶', glyph: '壶' },
      { to: '/kelou', label: '燕肃莲花漏', glyph: '漏' },
      { to: '/guche', label: '指南记里车', glyph: '车' },
      { to: '/jiulian', label: '案头九连环', glyph: '环' },
      { to: '/bazhen', label: '孔明八阵图', glyph: '阵' },
      { to: '/huarong', label: '木版华容道', glyph: '容' },
      { to: '/geyuan', label: '割圆密率', glyph: '割' },
      { to: '/sages', label: '道长图鉴', glyph: '图' },
      { to: '/memory', label: '卦象记忆', glyph: '忆' },
    ],
  },
  {
    key: 'cang',
    cap: '藏',
    title: '资料库',
    items: [
      { to: '/classics', label: '典籍语料', glyph: '书' },
      { to: '/geju', label: '格局辞典', glyph: '局' },
      { to: '/rules', label: '规则库', glyph: '规' },
      { to: '/cases', label: '命例库', glyph: '例' },
    ],
  },
]

function toggleMenu(key: string): void {
  if (openMenu.value === key && !openedByHover) {
    openMenu.value = null
  } else {
    openMenu.value = key
    openedByHover = false
    sfx.blip()
  }
}
function enterMenu(key: string): void {
  if (dropCloseTimer !== null) window.clearTimeout(dropCloseTimer)
  if (openMenu.value !== key) {
    openMenu.value = key
    openedByHover = true
  }
}
function leaveMenu(): void {
  if (dropCloseTimer !== null) window.clearTimeout(dropCloseTimer)
  dropCloseTimer = window.setTimeout(() => (openMenu.value = null), 160)
}
const activeGroup = computed(
  () => NAV_GROUPS.find((g) => g.items.some((i) => i.to === route.path))?.key ?? null,
)

/* 切页轻响 + 收起所有浮层 */
watch(
  () => route.path,
  () => {
    sfx.tick()
    openMenu.value = null
    mobileOpen.value = false
    showThemes.value = false
  },
)

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') {
    openMenu.value = null
    mobileOpen.value = false
    showThemes.value = false
    showSealWorkbench.value = false
    showSoundDesk.value = false
    showCheatSheet.value = false
    showPhysicsToy.value = false
    return
  }
  const target = e.target as HTMLElement | null
  if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
  if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      showCheatSheet.value = !showCheatSheet.value
      sfx.toggle()
    }
  }
  if ((e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    showSealWorkbench.value = !showSealWorkbench.value
    sfx.toggle()
  }
  if ((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    showSoundDesk.value = !showSoundDesk.value
    sfx.toggle()
  }
  if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault()
    showPhysicsToy.value = !showPhysicsToy.value
    sfx.toggle()
  }
}

onMounted(() => {
  initTheme()
  window.addEventListener('click', onDocClick)
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('click', onDocClick)
  window.removeEventListener('keydown', onKeydown)
  if (dropCloseTimer !== null) window.clearTimeout(dropCloseTimer)
})
</script>

<template>
  <!-- 版心口：书名在左，四簇目录居中，工具在右。整条只有一层纸，不浮动、不模糊。 -->
  <header class="masthead">
    <div class="mast-inner safe-x">
      <RouterLink to="/" class="brand" @click="sfx.blip()">
        <span class="seal" title="连叩三次，通感天机" aria-hidden="true" @click.stop="onSealClick">天</span>
        <span class="wordmark">
          <b>命理天工</b>
          <small>八字量化研究 · 规则公开</small>
        </span>
      </RouterLink>

      <nav class="nav" aria-label="主目录">
        <RouterLink
          to="/" class="nav-top home"
          :class="{ hot: route.path === '/' }"
          @click="sfx.blip()"
        >山门</RouterLink>
        <div
          v-for="g in NAV_GROUPS" :key="g.key" class="nav-drop"
          @mouseenter="enterMenu(g.key)" @mouseleave="leaveMenu()"
        >
          <button
            class="nav-top" :class="{ open: openMenu === g.key, hot: activeGroup === g.key }"
            :aria-expanded="openMenu === g.key" aria-haspopup="true"
            @click="toggleMenu(g.key)"
          >
            <i class="cap" aria-hidden="true">{{ g.cap }}</i>{{ g.title }}
          </button>
          <transition name="drop">
            <div v-if="openMenu === g.key" class="nav-panel">
              <RouterLink
                v-for="n in g.items" :key="n.to" :to="n.to" class="panel-link"
                :class="{ 'router-link-exact-active': route.path === n.to }"
                @click="sfx.blip()"
              >
                <i class="glyph" aria-hidden="true">{{ n.glyph }}</i>{{ n.label }}
              </RouterLink>
            </div>
          </transition>
        </div>
      </nav>
      <div class="tools">
        <Palette />
        <div class="theme-wrap">
          <button
            class="tool" :aria-expanded="showThemes"
            title="换一套纸墨"
            @click.stop="showThemes = !showThemes; sfx.toggle()"
          >纸墨</button>
          <transition name="drop">
            <div v-if="showThemes" class="theme-pop">
              <div class="pop-cap">挑一套纸墨</div>
              <button
                v-for="t in THEMES" :key="t.id"
                class="tp-item" :class="{ on: t.id === activeTheme }"
                @click="pickTheme(t.id)"
              >
                <span class="swatches" aria-hidden="true">
                  <i :style="{ background: t.swatch[0] }"></i>
                  <i :style="{ background: t.swatch[1] }"></i>
                  <i :style="{ background: t.swatch[2] }"></i>
                </span>
                <span class="tp-name">{{ t.nameCn }}</span>
                <span class="tp-note">{{ t.note }}</span>
              </button>
            </div>
          </transition>
        </div>
        <button class="tool" :title="soundOn ? '关闭音效' : '开启音效'" @click="onToggleSound">
          {{ soundOn ? '有声' : '静音' }}
        </button>
        <button class="tool sound-trigger" title="案头文人雅集 · 空谷听音台 (快捷键 A)" @click="showSoundDesk = true; sfx.toggle()">
          听音
        </button>
        <button class="tool brush-trigger" title="案头提笔朱批 (快捷键 B)" @click="onTriggerBrush">
          提笔
        </button>
        <button class="tool seal-trigger" title="案头金石治印 (快捷键 S)" @click="showSealWorkbench = true; sfx.toggle()">
          治印
        </button>
        <button class="tool physics-trigger" title="案头雅玩 · 物理重力散落与碰撞 (快捷键 G)" @click="showPhysicsToy = !showPhysicsToy; sfx.toggle()">
          雅玩
        </button>
        <button class="tool cheat-trigger" title="案头秘笈 · 快捷键与神机图录 (快捷键 ?)" @click="showCheatSheet = true; sfx.toggle()">
          秘笈
        </button>
        <RouterLink to="/settings" class="tool" title="设置与记录" @click="sfx.blip()">设置</RouterLink>
        <button
          class="tool index-btn" :aria-expanded="mobileOpen"
          @click.stop="mobileOpen = !mobileOpen"
        >目录</button>
      </div>
    </div>
    <div class="mast-rule" aria-hidden="true"></div>
  </header>

  <!-- 窄屏目录页：整幅一张，四簇竖排。
       v2 在 900px 以下把导航折成 order:3;width:100%，直接和 logo、四个浮动按钮撞在一起。 -->
  <transition name="drop">
    <nav v-if="mobileOpen" class="index-sheet safe-x" aria-label="目录">
      <section v-for="g in NAV_GROUPS" :key="g.key" class="idx-group">
        <h2 class="idx-cap">{{ g.cap }} · {{ g.title }}</h2>
        <RouterLink
          v-for="n in g.items" :key="n.to" :to="n.to" class="idx-link"
          :class="{ 'router-link-exact-active': route.path === n.to }"
        >
          <i class="glyph" aria-hidden="true">{{ n.glyph }}</i>{{ n.label }}
        </RouterLink>
      </section>
    </nav>
  </transition>

  <RouterView v-slot="{ Component }">
    <!-- :duration 显式声明过渡时长，Vue 改用定时器收尾，不再依赖 transitionend——
         后台标签页被 rAF 节流时（如切走再切回），out-in 不会卡在旧视图上几秒钟。 -->
    <transition name="fade" mode="out-in" :duration="{ enter: 460, leave: 210 }">
      <component :is="Component" />
    </transition>
  </RouterView>

  <footer class="footer safe-x">
    <span>规则全部公开，欢迎挑错</span>
    <span>断语仅供把玩参考，大事请多商量</span>
    <span>数据不出你的浏览器</span>
  </footer>

  <InkFluid />
  <TransitionVeil />
  <VermilionBrush />
  <SealWorkbench v-model:open="showSealWorkbench" />
  <SoundDesk v-model:open="showSoundDesk" />
  <DeskCheatSheet v-if="showCheatSheet" @close="showCheatSheet = false" />
  <CompanionSage />
  <TalismanEgg />
  <InkCursorTrail />
  <SeasonalAtmosphere />
  <DeskPhysicsPlayground v-if="showPhysicsToy" @close="showPhysicsToy = false" />
  <ScrollProgress />
  <BackToTop />
  <DeskQuickDock
    @open-seal="showSealWorkbench = true"
    @open-sound="showSoundDesk = true"
    @toggle-physics="showPhysicsToy = !showPhysicsToy"
    @open-cheatsheet="showCheatSheet = true"
  />
</template>

<style scoped>
/* ================= 版心口 ================= */
.masthead {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--bg);
}
.mast-inner {
  max-width: 1060px;
  margin: 0 auto;
  padding: var(--sp-3) var(--sp-5);
  display: flex;
  align-items: center;
  gap: var(--sp-5);
}
/* 朱墨双线：2px 墨在上，1px 朱在下——套印刻本翻开的第一道印痕 */
.mast-rule {
  height: 0;
  border-top: var(--rule-mid) solid var(--fg);
  border-bottom: var(--rule-hair) solid var(--gold);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  color: var(--fg);
  text-decoration: none;
  flex: none;
}
.brand:hover { text-decoration: none; }
/* 朱印：实心方章，不是旋转的太极图标 */
.seal {
  width: 34px;
  height: 34px;
  flex: none;
  display: grid;
  place-items: center;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 1.32rem;
  font-weight: 700;
  border-radius: var(--r-sm);
}
.wordmark { display: flex; flex-direction: column; line-height: 1.2; }
.wordmark b {
  font-family: var(--display);
  font-size: 1.18rem;
  font-weight: 700;
  letter-spacing: 0.06em;
}
.wordmark small {
  font-size: var(--fs-note);
  color: var(--dim);
  letter-spacing: var(--ls-cap);
}

/* ================= 目录（桌面） ================= */
.nav {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  margin-right: auto;
}
.nav-drop { position: relative; }
/* 目录项是排字，不是药丸按钮：底部一道朱线表示当前所在 */
.nav-top {
  background: transparent;
  border: 0;
  border-bottom: var(--rule-mid) solid transparent;
  border-radius: 0;
  color: var(--dim);
  font-family: var(--serif);
  font-size: var(--fs-sub);
  font-weight: 400;
  letter-spacing: 0.04em;
  padding: var(--sp-2) var(--sp-3);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
  transition: color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out);
}
.nav-top:hover, .nav-top.open { background: transparent; color: var(--fg); border-bottom-color: var(--line); }
.nav-top.hot { color: var(--fg); border-bottom-color: var(--gold); }
/* 簇首字：朱底小方章，一眼分出算/占/游/藏 */
.nav-top .cap {
  font-family: var(--display);
  font-style: normal;
  font-size: 0.82rem;
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  color: var(--gold);
  border: var(--rule-hair) solid var(--gold);
  border-radius: var(--r-sm);
}
.nav-top.hot .cap { background: var(--gold); color: var(--on-accent); }

/* 下拉：一张贴上来的小纸，直角、细线、无阴影 */
.nav-panel {
  position: absolute;
  top: calc(100% + var(--sp-2));
  left: 0;
  min-width: 176px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-top: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
  padding: var(--sp-1) 0;
  display: flex;
  flex-direction: column;
}
.panel-link {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-4);
  color: var(--fg);
  font-size: var(--fs-sub);
  text-decoration: none;
  border-left: var(--rule-mid) solid transparent;
}
.panel-link:hover { background: var(--panel-2); text-decoration: none; }
.panel-link.router-link-exact-active { border-left-color: var(--gold); color: var(--gold); }
.panel-link .glyph {
  font-family: var(--display);
  font-style: normal;
  color: var(--dim);
  width: 1.2em;
  text-align: center;
}
.panel-link:hover .glyph, .panel-link.router-link-exact-active .glyph { color: var(--gold); }

/* ================= 工具 ================= */
/* v2 是四个漂浮的 emoji 圆按钮（🎨🔊⚙）；v3 换成排字小标签，和目录同一族。 */
.tools { display: flex; align-items: center; gap: var(--sp-1); flex: none; }
.tool {
  background: transparent;
  border: var(--rule-hair) solid transparent;
  border-radius: var(--r-sm);
  color: var(--dim);
  font-family: var(--serif);
  font-size: var(--fs-note);
  font-weight: 400;
  letter-spacing: var(--ls-cap);
  padding: 6px var(--sp-2);
  min-height: 0;
  text-decoration: none;
  transition: color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out);
}
.tool:hover { background: transparent; color: var(--gold); border-color: var(--gold); }
.tool.brush-trigger:hover { color: var(--vermilion, #b83b26); border-color: var(--vermilion, #b83b26); }
.index-btn { display: none; }

.theme-wrap { position: relative; }
.theme-pop {
  position: absolute;
  top: calc(100% + var(--sp-2));
  right: 0;
  width: 232px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-top: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
  padding: var(--sp-2) 0;
  z-index: 120;
}
.pop-cap {
  font-size: var(--fs-note);
  color: var(--dim);
  letter-spacing: var(--ls-cap);
  padding: var(--sp-1) var(--sp-4) var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
  margin-bottom: var(--sp-1);
}
.tp-item {
  width: 100%;
  background: transparent;
  border: 0;
  border-left: var(--rule-mid) solid transparent;
  border-radius: 0;
  padding: var(--sp-2) var(--sp-4);
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas: 'sw name' 'sw note';
  gap: 0 var(--sp-3);
  text-align: left;
  color: var(--fg);
  font-family: var(--serif);
  font-weight: 400;
  letter-spacing: normal;
}
.tp-item:hover { background: var(--panel-2); }
.tp-item.on { border-left-color: var(--gold); }
.tp-item.on .tp-name { color: var(--gold); }
/* 色卡就是这套主题的纸 / 朱 / 次色三块，直角相接 */
.swatches { grid-area: sw; display: flex; align-self: center; border: var(--rule-hair) solid var(--line); }
.swatches i { width: 12px; height: 20px; display: block; }
.tp-name { grid-area: name; font-size: var(--fs-sub); }
.tp-note { grid-area: note; font-size: var(--fs-note); color: var(--dim); }

/* 下拉/浮层入场：只有 6px 的落纸位移 */
.drop-enter-active, .drop-leave-active {
  transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out);
}
.drop-enter-from, .drop-leave-to { opacity: 0; transform: translateY(-6px); }

/* ================= 窄屏目录页 ================= */
.index-sheet {
  position: sticky;
  top: 0;
  z-index: 90;
  background: var(--panel);
  border-bottom: var(--rule-mid) solid var(--fg);
  padding: var(--sp-4) var(--sp-4) var(--sp-5);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--sp-4) var(--sp-5);
}
.idx-group { min-width: 0; }
.idx-cap { font-size: var(--fs-sub); margin-bottom: var(--sp-2); }
.idx-link {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) 0;
  color: var(--fg);
  font-size: var(--fs-sub);
  text-decoration: none;
  border-bottom: var(--rule-hair) dashed var(--line);
}
.idx-link:last-child { border-bottom: none; }
.idx-link.router-link-exact-active { color: var(--gold); }
.idx-link .glyph { font-family: var(--display); font-style: normal; color: var(--dim); }

/* ================= 版权脚 ================= */
.footer {
  max-width: 1060px;
  margin: 0 auto;
  padding: var(--sp-5) var(--sp-5) calc(var(--sp-7) + env(safe-area-inset-bottom));
  border-top: var(--rule-hair) solid var(--line);
  color: var(--dim);
  font-size: var(--fs-note);
  line-height: var(--lh-body);
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2) var(--sp-4);
}
.footer span { position: relative; }
.footer span + span::before { content: '·'; position: absolute; left: calc(var(--sp-4) / -2 - 2px); }

/* ================= 窄屏 ================= */
/* v2 在这个断点把 .nav 折成 order:3;width:100%，于是目录、书名、四个浮动按钮
   全撞在 529px 宽的屏幕上。v3 直接把桌面目录换成"目录"按钮 + 整幅目录页。 */
@media (max-width: 900px) {
  .nav { display: none; }
  .index-btn { display: inline-block; }
  .mast-inner { gap: var(--sp-3); justify-content: space-between; }
}
@media (max-width: 560px) {
  .mast-inner { padding: var(--sp-2) var(--sp-3); }
  .wordmark small { display: none; }
  .wordmark b { font-size: 1.04rem; }
  .seal { width: 30px; height: 30px; font-size: 1.16rem; }
  .footer { padding: var(--sp-4) var(--sp-3) calc(var(--sp-7) + env(safe-area-inset-bottom)); }
  .index-sheet { grid-template-columns: repeat(2, 1fr); }
}
</style>








