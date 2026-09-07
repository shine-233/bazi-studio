<script setup lang="ts">
import { computed, ref } from 'vue'
import { buildTaoess, TAOESSES, TAOESS_IDS } from '../data/sageSprite'
import type { TaoessDef } from '../data/sageSprite'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import SageVoxel3D from '../components/SageVoxel3D.vue'

const selected3d = ref('qingxuan')
const sit = ref(false)
const stance = ref<'stand' | 'sit' | 'sword'>('stand')
const STANCE_LABEL = { stand: '姿态：站', sit: '姿态：坐', sword: '姿态：持剑' } as const
function cycleStance(): void {
  const order: Array<'stand' | 'sit' | 'sword'> = ['stand', 'sit', 'sword']
  stance.value = order[(order.indexOf(stance.value) + 1) % 3]!
  sfx.toggle()
}

function pick3d(id: string): void {
  selected3d.value = id
  sfx.blip()
}

interface Entry {
  def: TaoessDef
  pixels: ReturnType<typeof buildTaoess>
}

const ENTRIES: Entry[] = TAOESS_IDS.map((id) => ({ def: TAOESSES[id]!, pixels: buildTaoess(id) }))

const PAGE_OF: Record<string, string> = {
  qingxuan: '/',
  danxia: '/chart',
  xinglan: '/ziwei',
  suwen: '/wuxing',
  lingshi: '/liuyao',
  meixue: '/oracle',
  yunji: '/classics',
  shuanghua: '/geju',
  shouzhuo: '/rules',
  shiyi: '/cases',
}
const PAGE_NAME: Record<string, string> = {
  '/': '首页', '/chart': '排盘评分', '/ziwei': '紫微命盘', '/wuxing': '五行天穹',
  '/liuyao': '六爻问卦', '/oracle': '轻卜抽签', '/classics': '典籍语料',
  '/geju': '格局辞典', '/rules': '规则库', '/cases': '案例库',
}

const talking = ref<string | null>(null)
const bubbleTimer = ref<number | null>(null)

function talk(id: string): void {
  talking.value = id
  if (bubbleTimer.value !== null) window.clearTimeout(bubbleTimer.value)
  bubbleTimer.value = window.setTimeout(() => (talking.value = null), 3600)
  sfx.pop()
}

const spotlight = ref<string | null>(null)
const spotDef = computed(() => (spotlight.value ? TAOESSES[spotlight.value] : null))

function randomPick(): void {
  spotlight.value = TAOESS_IDS[Math.floor(Math.random() * TAOESS_IDS.length)]!
  sfx.gong()
}

/** 点立体道长：下方小卡片冒气泡，角标那位也跟着捎话 */
function talkStage(): void {
  const id = selected3d.value
  const def = TAOESSES[id]
  talk(id)
  if (def) toast(`${def.nameCn}：「${def.hello}」`, 4200)
}
</script>

<template>
  <main class="page">
    <div class="card">
      <h2>道长图鉴 · 观里的十位女道士</h2>
      <p class="sub intro">
        命理天工的每个功能间，都有一位当值的道长。点她一下，她会跟你搭话；
        卡片下方的去处，就是她的值房。
      </p>
      <div class="top-actions">
        <button @click="randomPick()">☯ 随缘指派一位</button>
        <button class="ghost sm" @click="cycleStance()">{{ STANCE_LABEL[stance] }}</button>
      </div>
    </div>

    <div class="card stage-card">
      <div class="stage-left">
        <SageVoxel3D :char="selected3d" @pick="talkStage" />
      </div>
      <div class="stage-right">
        <h3 class="gold-t2">立体道长 · 体素建模</h3>
        <p class="sub">像素画抬进了三维空间。拖一拖会转身，滚轮能拉近，点一下还会弹。</p>
<svg viewBox="0 0 48 56" class="stage-svg" aria-hidden="true">
<rect v-for="(p, i) in buildTaoess(selected3d, undefined, stance)" :key="'s' + i + String(sit)" :x="p.x + 0.06" :y="p.y + 0.06" width="0.88" height="0.88" :fill="p.fill" :opacity="(p.op ?? 1) * (0.93 + ((p.x * 7 + p.y * 13) % 5) * 0.0175)" />
        </svg>
        <div class="chip-row">
          <button
            v-for="id in TAOESS_IDS" :key="id"
            class="chip" :class="{ on: selected3d === id }"
            @click="pick3d(id)"
          >{{ TAOESSES[id]!.nameCn }}</button>
        </div>
        <p v-if="TAOESSES[selected3d]" class="sub spot-line">
          <b>{{ TAOESSES[selected3d]!.nameCn }} · {{ TAOESSES[selected3d]!.title }}</b><br />{{ TAOESSES[selected3d]!.hello }}
        </p>
      </div>
    </div>

    <transition name="pop">
      <div v-if="spotDef" class="card spot-card">
        <div class="spot-inner">
<svg viewBox="0 0 48 56" class="spot-svg" aria-hidden="true">
<rect v-for="(p, i) in buildTaoess(spotDef.id)" :key="i" :x="p.x + 0.06" :y="p.y + 0.06" width="0.88" height="0.88" :fill="p.fill" :opacity="(p.op ?? 1) * (0.93 + ((p.x * 7 + p.y * 13) % 5) * 0.0175)" />
          </svg>
          <div>
            <h3 class="gold-t2">{{ spotDef.nameCn }}<small>· {{ spotDef.title }}</small></h3>
            <p class="sub">{{ spotDef.hello }}</p>
          </div>
        </div>
      </div>
    </transition>

    <!-- 一张卡里两件事：搭话按钮 + 去值房的链接。
         原来整卡是 <button>，里头再套一个 @click.stop 的 <span> 当链接——
         嵌套交互键盘根本点不到，只能触发搭话。现在拆成按钮与真链接两件。 -->
    <section class="gallery">
      <article
        v-for="(en, i) in ENTRIES" :key="en.def.id"
        v-reveal="(i % 4) * 60"
        class="g-card"
        :class="{ talking: talking === en.def.id }"
      >
        <transition name="bubble">
          <span v-if="talking === en.def.id" class="mini-bubble">{{ en.def.hello }}</span>
        </transition>
        <button class="g-tap" :aria-label="`跟${en.def.nameCn}搭话`" @click="talk(en.def.id)">
          <span class="orbit">{{ en.def.orbit }}</span>
<svg viewBox="0 0 48 56" class="g-svg" aria-hidden="true">
<rect v-for="(p, pi) in en.pixels" :key="pi" :x="p.x + 0.06" :y="p.y + 0.06" width="0.88" height="0.88" :fill="p.fill" :opacity="(p.op ?? 1) * (0.93 + ((p.x * 7 + p.y * 13) % 5) * 0.0175)" />
          </svg>
          <span class="g-name">{{ en.def.nameCn }}<i>·</i>{{ en.def.title }}</span>
        </button>
        <a class="g-page" :href="`#${PAGE_OF[en.def.id]}`" @click="sfx.ding()">值房：{{ PAGE_NAME[PAGE_OF[en.def.id]] }} →</a>
      </article>
    </section>
  </main>
</template>

<style scoped>
/* 道长图鉴 · v3
   这一页原来是全站"糖分"最高的一处：十张卡各自 linear-gradient 卡面、
   14px 圆角、0 7px 13px 的 drop-shadow，十个人按 motionPersonas 各自
   无限摆动（g-bob / g-sway / g-tilt / g-bounce），其中一位还挂
   glow-pulse 的金光呼吸；角标 ✦ 每 2.2 秒 scale(0.75→1.2) 闪一次；
   气泡是写死的 #f6f1e3 底 #33404d 字，配 0 7px 19px 黑影。
   v3 的取舍：人物本身是年画，配色、抖动像素的手工 dither 都留着；
   围着人物转的那些 UI 糖——渐变、投影、光晕、无限摆动、闪烁角标——全部去掉。
   顺手把像素方块的 rx="0.22" 去了：刻本上的格子是方口。 */
.intro { margin-bottom: var(--sp-2); }
.top-actions { display: flex; gap: var(--sp-3); flex-wrap: wrap; }

.stage-card { display: grid; grid-template-columns: 1.25fr 1fr; gap: var(--sp-5); align-items: stretch; }
.stage-left { min-width: 0; }
.stage-right { display: flex; flex-direction: column; gap: var(--sp-3); justify-content: center; }
.stage-svg { width: 90px; margin: var(--sp-2) 0; image-rendering: pixelated; }

.chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
/* 名号签＝纸上一排小方签：选中压朱，不再是描光的胶囊 */
.chip {
  padding: 5px var(--sp-3);
  min-height: 0;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
  color: var(--dim);
  font-family: var(--display);
  font-weight: 400;
  letter-spacing: normal;
  font-size: var(--fs-sub);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.chip:hover { border-color: var(--gold); color: var(--fg); background: var(--panel-2); }
.chip.on {
  border-color: var(--gold);
  outline: var(--rule-hair) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
  color: var(--gold);
}
.spot-line { line-height: var(--lh-loose); }
.spot-line b { color: var(--fg); }

.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: var(--sp-3);
}
/* 卡＝一版人物画：纸底墨框，当值那位压朱边 */
.g-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-md);
  padding: var(--sp-4) var(--sp-3) var(--sp-3);
  color: var(--fg);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.g-card:hover { border-color: var(--gold); background: var(--panel-2); }
.g-card.talking { border-color: var(--teal); outline: var(--rule-hair) solid var(--teal); }
/* 搭话区＝整块可点：按钮的全局字重／字距／最小高度在这里都要还原 */
.g-tap {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 0;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  cursor: pointer;
}
.g-svg { width: 104px; image-rendering: pixelated; }
/* 星宿角标：朱字压在右上角，原来挂 0 0 9px 光晕并每 2.2 秒缩放闪烁 */
.orbit {
  position: absolute;
  top: 0;
  right: 0;
  color: var(--gold);
  font-size: var(--fs-sub);
}
.g-name { font-family: var(--display); font-size: var(--fs-body); }
.g-name i { font-style: normal; color: var(--dim); margin: 0 3px; }
.g-page {
  font-size: var(--fs-note);
  color: var(--teal);
  text-decoration: none;
  transition: color var(--dur-fast) var(--ease-out);
}
.g-card:hover .g-page { color: var(--gold); }

/* 搭话气泡＝贴上去的一张小纸条：墨线勾边、朱线压顶，尖角朝下靠左。
   原来是写死的 #f6f1e3 底 #33404d 字，配 0 7px 19px 的黑影——
   六套皮肤下它永远是同一张米色卡，深色皮肤里格外扎眼。 */
.mini-bubble {
  position: absolute;
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
  width: 170px;
  background: var(--panel);
  color: var(--fg);
  border: var(--rule-hair) solid var(--fg);
  border-top: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
  font-size: var(--fs-note);
  line-height: var(--lh-body);
  padding: var(--sp-2) var(--sp-3);
  z-index: 5;
  text-align: left;
}
.bubble-enter-active, .bubble-leave-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
}
.bubble-enter-from, .bubble-leave-to { opacity: 0; transform: translateX(-50%) translateY(6px); }
.bubble-enter-to, .bubble-leave-from { transform: translateX(-50%); }

/* 随缘指派的那张卡：朱线压顶交代"这是被点到的一位" */
.spot-card { border-top: var(--rule-head) solid var(--gold); }
.spot-inner { display: flex; gap: var(--sp-5); align-items: center; flex-wrap: wrap; }
.spot-svg { width: 110px; flex-shrink: 0; image-rendering: pixelated; }
.gold-t2 { color: var(--gold); margin-bottom: 6px; }
.spot-card h3 small { font-size: var(--fs-note); color: var(--dim); margin-left: 7px; font-weight: 400; }

.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; transform: translateY(10px); }
.pop-leave-active { display: none; }

@media (max-width: 720px) {
  .stage-card { grid-template-columns: 1fr; }
  .gallery { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
  .g-svg { width: 88px; }
}

/* 减弱动效：气泡与聚光卡直接落定 */
@media (prefers-reduced-motion: reduce) {
  .bubble-enter-active, .bubble-leave-active, .pop-enter-active { transition: none; }
}
</style>
