<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { GLOSSARY } from '../lib/glossary'
import { sfx } from '../lib/sfx'

interface Item {
  kind: '页面' | '术语'
  key: string
  sub: string
  go?: string
  term?: string
}

const PAGES: Item[] = [
  { kind: '页面', key: '首页', sub: '罗盘 · 今日一签 · 时辰钟', go: '/' },
  { kind: '页面', key: '排盘评分', sub: '四柱翻牌 · 七维雷达 · 大运河流', go: '/chart' },
  { kind: '页面', key: '紫微命盘', sub: '十二宫 · 三方四正连线', go: '/ziwei' },
  { kind: '页面', key: '五行天穹', sub: '体素建模 · 生克爆裂粒子', go: '/wuxing' },
  { kind: '页面', key: '六爻问卦', sub: '摇铜钱 · 纳甲装卦 · 卦库预习', go: '/liuyao' },
  { kind: '页面', key: '梅花易数', sub: '数字起卦 · 体用生克', go: '/meihua' },
  { kind: '页面', key: '每日一签', sub: '云鹤灵签 · 集签册 · 黄黑道', go: '/daily' },
  { kind: '页面', key: '今日黄历', sub: '宜忌 · 节气 · 月历', go: '/almanac' },
  { kind: '页面', key: '小六壬', sub: '掐指速断 · 三数起课', go: '/xiaoliuren' },
  { kind: '页面', key: '杯筊问事', sub: '掷筊问杯 · 三筊定吉凶', go: '/jiaobei' },
  { kind: '页面', key: '数字能量', sub: '号码起卦 · 梅花心易', go: '/shuzi' },
  { kind: '页面', key: '卦象记忆', sub: '八卦翻牌配对小游戏', go: '/memory' },
  { kind: '页面', key: '奇门入门', sub: '阴阳遁 · 九宫排盘 · 用神细断', go: '/qimen' },
  { kind: '页面', key: '演易', sub: '大衍之数 · 滚动叙事', go: '/yanyi' },
  { kind: '页面', key: '易道长卷', sub: 'WebGL 长卷 · 七幕推演', go: '/story' },
  { kind: '页面', key: '道观地图', sub: '十八进殿宇 · 全站导览', go: '/map' },
  { kind: '页面', key: '典籍语料', sub: '七书主题密度矩阵', go: '/classics' },
  { kind: '页面', key: '格局辞典', sub: '49 格局五书互证', go: '/geju' },
  { kind: '页面', key: '规则库', sub: '条件→结论解剖 · 调候速查', go: '/rules' },
  { kind: '页面', key: '案例库', sub: '古籍命例 · 千里命稿', go: '/cases' },
  { kind: '页面', key: '千里江山', sub: '郭熙三远法算法水墨山水工坊', go: '/shanshui' },
  { kind: '页面', key: '手谈对弈', sub: '榧木云子围棋死活推演与落子微物理', go: '/weiqi' },
  { kind: '页面', key: '案头多宝阁', sub: '十二文房古典器物博古架与手泽实操', go: '/duobaoge' },
  { kind: '页面', key: '道门灵符工坊', sub: '太清黄裱纸朱砂手书 · 敕印开光化符', go: '/talisman' },
  { kind: '页面', key: '煮茶品茗', sub: '铜铫注水 · 盖碗舒展 · 宣德焚香品道', go: '/tea' },
  { kind: '页面', key: '案头洗砚池', sub: '龙泉石池 · 碧波红鲤与松烟晕染', go: '/pond' },
  { kind: '页面', key: '青铜编钟', sub: '曾侯乙双音编钟 · 十二律吕 · 工尺谱工坊', go: '/bianzhong' },
  { kind: '页面', key: '榫卯营造', sub: '六子联方孔明锁 · 3D 爆破拆解 · 营造法式图牒', go: '/sunmao' },
  { kind: '页面', key: '华县皮影', sub: '牛皮透雕影人 · 双骨骼 IK 逆向解算 · 戏曲锣鼓戏台', go: '/piying' },
  { kind: '页面', key: '候风地动仪', sub: '张衡八龙吐丸 · 都柱倒摆微物理 · 九州地脉震波', go: '/didong' },
  { kind: '页面', key: '万安古罗盘', sub: '国家级非遗 · 徽州万安罗盘 · 天池磁针与天星理气', go: '/luopan' },
  { kind: '页面', key: '水运仪象台', sub: '北宋苏颂水力擒纵钟 · 天衡关舌 · 司辰木人出阁', go: '/yixiang' },
  { kind: '页面', key: '官窑瓷艺', sub: '五大名窑造物 · 陶车拉坯 · 柴窑控火 · 冰裂开片', go: '/ceramics' },
  { kind: '页面', key: '毕昇活字印刷', sub: '北宋毕昇泥活字 · 松脂蜡药平砥 · 覆纸擦印宋版', go: '/huozi' },
  { kind: '页面', key: '设置', sub: '皮肤 · 音效 · 手账管理', go: '/settings' },
]

const TERMS: Item[] = Object.entries(GLOSSARY).map(([name, e]) => ({
  kind: '术语',
  key: name,
  sub: e.text.slice(0, 26) + '…',
  term: name,
}))

const open = ref(false)
const query = ref('')
const cursor = ref(0)
const activeTerm = ref<Item | null>(null)
const router = useRouter()

const items = computed<Item[]>(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return [...PAGES, ...TERMS.slice(0, 14)]
  return [...PAGES, ...TERMS].filter((it) =>
    it.key.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q) || it.kind.includes(q),
  )
})

function show(): void {
  open.value = true
  query.value = ''
  cursor.value = 0
  sfx.pop()
}
function hide(): void {
  open.value = false
  activeTerm.value = null
}

function onKey(e: KeyboardEvent): void {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value ? hide() : show()
    return
  }
  if (e.key === 'Escape' && open.value) {
    activeTerm.value ? (activeTerm.value = null) : hide()
    return
  }
  if (!open.value || activeTerm.value) return
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    cursor.value = Math.min(cursor.value + 1, items.value.length - 1)
    sfx.tick()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    cursor.value = Math.max(cursor.value - 1, 0)
    sfx.tick()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    pick(items.value[cursor.value])
  }
}

watch(query, () => (cursor.value = 0))

function pick(it: Item | undefined): void {
  if (!it) return
  if (it.go) {
    hide()
    sfx.ding()
    void router.push(it.go)
  } else {
    sfx.blip()
    activeTerm.value = it
  }
}

function hover(i: number): void {
  cursor.value = i
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <button class="palette-btn" title="Ctrl+K 快速跳转" @click="show()">
    <span class="pk-glyph" aria-hidden="true">⌘</span>
    <span class="pk-label">跳转</span>
    <kbd>Ctrl K</kbd>
  </button>

  <teleport to="body">
    <transition name="pal-pop">
      <div v-if="open" class="pal-mask" @click.self="hide()">
        <div class="pal-panel card">
          <div class="pal-head">
            <span class="pal-logo">☯</span>
            <input
              v-model="query"
              class="pal-input"
              placeholder="搜页面或术语：雷达、用神、六爻…"
              autofocus
            />
            <kbd>Esc</kbd>
          </div>

          <!-- 术语卡 -->
          <div v-if="activeTerm" class="term-card">
            <b>{{ activeTerm.key }} <i class="cat">{{ activeTerm.sub.split('…')[0] }}</i></b>
            <p>{{ GLOSSARY[activeTerm.term!]!.text }}</p>
            <em>—— {{ GLOSSARY[activeTerm.term!]!.src }}</em>
          </div>

          <div v-else class="pal-list">
            <button
              v-for="(it, i) in items" :key="it.kind + it.key"
              class="pal-item" :class="{ on: i === cursor }"
              @mouseenter="hover(i)"
              @click="pick(it)"
            >
              <span class="kind" :class="it.kind === '页面' ? 'k-page' : 'k-term'">{{ it.kind }}</span>
              <b>{{ it.key }}</b>
              <span class="sub-line">{{ it.sub }}</span>
            </button>
            <p v-if="!items.length" class="note pal-empty">没有匹配项，换个词试试。</p>
          </div>

          <div class="pal-foot note">
            ↑↓ 选择 · Enter 进入 · Esc 关闭
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped>
/* 跳转面板 · v3
   触发键是版心口的一枚排字小标签，和「纸墨 / 有声 / 设置 / 目录」同一族——
   v2 它继承了全局主按钮样式，于是版心口出现一块比书名还响的实心色块。 */
.palette-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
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
  transition: color var(--dur-fast) var(--ease-out),
              border-color var(--dur-fast) var(--ease-out);
}
.palette-btn:hover { background: transparent; color: var(--gold); border-color: var(--gold); }
.pk-glyph { font-family: var(--mono); }
.pk-label { font-size: var(--fs-note); }
.palette-btn kbd {
  font-family: var(--mono);
  font-size: 0.62rem;
  color: var(--dim);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: 0 4px;
}
/* 触屏没有 Ctrl 键，提示就别占位置了 */
@media (pointer: coarse), (max-width: 560px) {
  .palette-btn kbd { display: none; }
}

/* ---- 浮层 ---- */
/* 一张压在纸上的检索签：墨色帘幕，无毛玻璃、无 80px 投影 */
.pal-mask {
  position: fixed;
  inset: 0;
  z-index: 2500;
  background: color-mix(in srgb, #000 46%, transparent);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 12vh var(--sp-4) 0;
}
.pal-panel {
  width: min(560px, 100%);
  margin: 0;
  padding: 0;
  overflow: hidden;
  border-top: var(--rule-head) solid var(--gold);
}
.pal-head {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  border-bottom: var(--rule-hair) solid var(--line);
}
.pal-logo { color: var(--gold); font-size: 1.1rem; }
.pal-input {
  flex: 1;
  background: transparent;
  border: none;
  font-size: 1rem;
  padding: 0;
  box-shadow: none !important;
}
.pal-input:focus { outline: none; }
.pal-head kbd, .pal-foot kbd {
  font-family: var(--mono);
  font-size: var(--fs-note);
  color: var(--dim);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: 1px 5px;
}

.pal-list { max-height: 46vh; overflow-y: auto; padding: var(--sp-1) 0; }
.pal-empty { padding: var(--sp-3); text-align: center; }
/* 命中项＝左侧一道朱线，不是圆角高亮块 */
.pal-item {
  display: grid;
  grid-template-columns: auto auto 1fr;
  align-items: baseline;
  gap: var(--sp-3);
  width: 100%;
  text-align: left;
  background: transparent;
  border: 0;
  border-left: var(--rule-mid) solid transparent;
  border-radius: 0;
  padding: var(--sp-2) var(--sp-4);
  color: var(--fg);
  font-family: var(--serif);
  font-weight: 400;
  letter-spacing: normal;
  font-size: var(--fs-sub);
}
.pal-item.on { background: var(--panel-2); border-left-color: var(--gold); }
.pal-item b { font-family: var(--display); font-weight: 700; color: var(--fg); }
.pal-item.on b { color: var(--gold); }
/* 类别章：方形细线，和全站 .tag 同一套 */
.kind {
  font-size: var(--fs-note);
  border-radius: var(--r-sm);
  padding: 0 5px;
  border: var(--rule-hair) solid var(--line);
  color: var(--dim);
  letter-spacing: var(--ls-cap);
}
.k-page { color: var(--teal); border-color: var(--teal); }
.k-term { color: var(--dim); border-color: var(--line); }
.sub-line {
  color: var(--dim);
  font-size: var(--fs-note);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.term-card { padding: var(--sp-4); border-bottom: var(--rule-hair) solid var(--line); }
.term-card b {
  font-family: var(--display);
  color: var(--fg);
  font-size: 1.06rem;
  display: block;
  margin-bottom: var(--sp-2);
}
.term-card .cat {
  font-style: normal;
  font-family: var(--serif);
  font-size: var(--fs-note);
  font-weight: 400;
  color: var(--teal);
  margin-left: var(--sp-2);
  letter-spacing: var(--ls-cap);
}
.term-card p {
  font-size: var(--fs-sub);
  line-height: var(--lh-loose);
  color: var(--fg);
  border-left: var(--rule-mid) solid var(--gold);
  padding-left: var(--sp-3);
}
.term-card em { display: block; text-align: right; font-size: var(--fs-note); color: var(--dim); margin-top: var(--sp-2); }

.pal-foot { padding: var(--sp-2) var(--sp-4); border-top: var(--rule-hair) solid var(--line); text-align: right; }

/* 入场只有 6px 落纸位移，没有 scale 弹入 */
.pal-pop-enter-active, .pal-pop-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.pal-pop-enter-from, .pal-pop-leave-to { opacity: 0; }
.pal-pop-enter-active .pal-panel { transition: transform var(--dur-fast) var(--ease-out); }
.pal-pop-enter-from .pal-panel { transform: translateY(-6px); }
</style>
