<script setup lang="ts">
import { computed, ref } from 'vue'
import { applyTheme, THEMES, themeId } from '../data/themes'
import { isSoundOn, sfx, toggleSound } from '../lib/sfx'
import { clearHistory } from '../lib/history'
import { clearRecords, loadRecords } from '../lib/records'
import InkstoneGrinder from '../components/InkstoneGrinder.vue'

const current = themeId
const soundOn = ref(isSoundOn())
const records = ref(loadRecords())
const cleared = ref(false)

/* 手账每条前面那个字＝这一卦是哪一门。原来是三个彩色 emoji（🪙❄🎋），
   刻本里不印彩图，改成一个朱字，全名挂在 title 上不丢信息 */
const KIND_META: Record<string, { glyph: string; label: string }> = {
  liuyao: { glyph: '爻', label: '六爻' },
  meihua: { glyph: '梅', label: '梅花易数' },
  sign: { glyph: '签', label: '灵签' },
}

function fmtTime(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 最近在前面，最多展示 12 条 */
const recent = computed(() => records.value.slice(0, 12))

function refresh(): void {
  records.value = loadRecords()
}

function pick(id: string): void {
  applyTheme(id)
  sfx.ding()
}

function onToggleSound(): void {
  soundOn.value = toggleSound()
}

const confirmArm = ref(false)
let armTimer: number | null = null

/** 两段式确认代替原生 confirm：第一下进入待发状态，3 秒内再点才真清 */
function doClear(): void {
  if (!confirmArm.value) {
    confirmArm.value = true
    sfx.tick()
    if (armTimer !== null) window.clearTimeout(armTimer)
    armTimer = window.setTimeout(() => (confirmArm.value = false), 3000)
    return
  }
  if (armTimer !== null) window.clearTimeout(armTimer)
  confirmArm.value = false
  clearRecords()
  clearHistory()
  refresh()
  cleared.value = true
  sfx.gong()
  window.setTimeout(() => (cleared.value = false), 2200)
}
</script>

<template>
  <main class="page">
    <h1>经阁营造 · 斋仪与书契</h1>
    <p class="sub">移换砚台纸墨光色，检点问筮录存。全盘考课与经案皆录于本地纸卷，不假外求，不传云端。</p>

    <section v-reveal="0" class="card">
      <h2>文房法物 · 宣纸墨韵六雅</h2>
      <p class="note">恪依金石刻本法度调谐：宣纸色泽、朱墨反差、线装界格与文房法器俱成规制，气脉自通。</p>
      <div class="wardrobe">
        <button
          v-for="t in THEMES"
          :key="t.id"
          class="skin"
          :class="{ active: current === t.id }"
          :style="{ '--pv-bg': t.swatch[0], '--pv-accent': t.swatch[1], '--pv-robe': t.swatch[2] }"
          @click="pick(t.id)"
        >
          <span class="swatches">
            <i class="sw bg"></i><i class="sw accent"></i><i class="sw robe"></i>
          </span>
          <b>{{ t.nameCn }}</b>
          <small>{{ t.note }}</small>
          <span v-if="current === t.id" class="on">当前奉行</span>
        </button>
      </div>

      <div class="preview-row">
        <div class="preview-note note">
          历代高真仙师各有巾冠法服之制，入「高真仙谱」可考其源流；
          变幻法度则法袍光华与全阁纸墨一同更迭。
        </div>
      </div>
    </section>

    <!-- 案头端溪古砚 · 徽州松烟研墨推演台 -->
    <InkstoneGrinder />

    <section v-reveal="100" class="card">
      <h2>问卜手卷 · {{ records.length }} 卷</h2>
      <div v-if="records.length === 0" class="sub empty-line">
        卷面尚虚，未录机锋。可入子平、六爻、梅花起局问卦，案验自当钤印载入此卷。
      </div>
      <ul v-else class="ledger">
        <li v-for="r in recent" :key="r.ts" class="ledger-row">
          <span class="lg-icon" :title="KIND_META[r.kind]?.label">{{ KIND_META[r.kind]?.glyph ?? '☯' }}</span>
          <span class="lg-main">
            <b>{{ r.title }}</b>
            <small>{{ r.detail }}</small>
          </span>
          <span class="lg-time">{{ fmtTime(r.ts) }}</span>
        </li>
      </ul>
      <div class="row-actions">
        <button class="ghost" @click="onToggleSound">{{ soundOn ? '音律已宣' : '清音已寂' }}</button>
        <button class="ghost danger" :class="{ armed: confirmArm }" @click="doClear">
          {{ confirmArm ? '再触一次 · 焚卷归虚（限三息内）' : '焚清全部手卷' }}
        </button>
        <transition name="pop">
          <span v-if="cleared" class="tag teal">卷帙已清</span>
        </transition>
      </div>
      <p class="note">手卷仅誊录于当台浏览器本地（localStorage），若行焚清，则旧案净尽，不可复追。</p>
    </section>

    <section v-reveal="180" class="card">
      <h2>天机精舍 · 研习述意</h2>
      <p class="sub about-text">
        《天机阁》宗奉周秦汉唐以降易象命理正脉，取《周易》《火珠林》《卜筮正宗》《滴天髓》《三命通会》《梅花易数》《紫微斗数全书》《协纪辨方书》之正典规制，重构为数理演算与沙盘推演系统。
        千古数术，皆在明阴阳消长、辩五行进退、尽人事而顺天道。学者当明物理、存敬畏、养德业，以数明理，勿困于死生休咎之表。所得盘卷皆于本地浏览器闭环化育，绝无外溢，以保私藏。
      </p>
    </section>
  </main>
</template>

<style scoped>
/* 设置 · v3「朱墨刻本」
   v2 的账：六张主题卡是 13px 圆角 + 1.5px 边，悬停整块上抬 4px，选中挂
   0 0 0 3px rgba(232,196,115,0.18) 与 0 10px 24px rgba(0,0,0,0.3) 双层投影，
   过渡是 transition: all 0.22s cubic-bezier(0.34,1.56,0.64,1) 的回弹；三枚色样是
   50% 圆点，挂 sw-in 0.4s 逐个弹入（还留着一条 nth-child(4) 的空延迟）；
   「穿着中」是 140deg 金渐变的 999px 胶囊压 #201804 深字；预览槽底色
   rgba(255,255,255,0.02)（浅纸上根本看不见）；手账行 10px 圆角、
   rgba(127,127,127,0.05) 底、悬停整行右移 4px 并描 --card-glow；
   清空按钮待发时抖一下（arm-shake）；字号一路写死 rem。
   v3：卡＝纸片，选中＝朱笔勾顶线加一层薄朱；色样是方色标（那三个色是主题的
   真身，是内容不是装饰，留着）；「穿着中」是一枚朱印；抖动与位移删净。 */
.wardrobe {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(158px, 1fr));
  gap: var(--sp-3);
  margin-top: var(--sp-3);
}
/* 主题卡：全局按钮基线的 700 字重与 0.18em 字距会把主题名与说明挤散，四件中和 */
.skin {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  text-align: left;
  background: var(--card-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-3);
  min-height: 0;
  cursor: pointer;
  color: var(--fg);
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.skin:hover { border-color: var(--gold); background: var(--panel-3); }
.skin:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }
/* 穿着中的那件＝被朱笔勾了顶线 */
.skin.active {
  border-color: var(--gold);
  border-top: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}
.swatches { display: flex; gap: 6px; }
/* 三枚方色标：这三个色是那套主题的真身，是内容。原来是圆点且逐个弹入 */
.sw { width: 20px; height: 20px; border-radius: var(--r-sm); border: var(--rule-hair) solid var(--line); }
.sw.bg { background: var(--pv-bg); }
.sw.accent { background: var(--pv-accent); }
.sw.robe { background: var(--pv-robe); }
.skin b { font-family: var(--display); font-size: var(--fs-body); }
.skin small { font-size: var(--fs-note); color: var(--dim); line-height: var(--lh-tight); }
/* 「穿着中」＝一枚盖在角上的朱印；原来是金渐变胶囊 */
.on {
  position: absolute;
  top: var(--sp-2);
  right: var(--sp-2);
  font-size: var(--fs-note);
  font-family: var(--display);
  color: var(--on-accent);
  background: var(--gold);
  padding: 1px var(--sp-2);
  border-radius: var(--r-sm);
}

.preview-row {
  margin-top: var(--sp-4);
  padding: var(--sp-4);
  border-radius: var(--r-sm);
  background: var(--inset);
  border: var(--rule-hair) dashed var(--line);
  display: flex;
  align-items: flex-end;
  gap: var(--sp-4);
  flex-wrap: wrap;
}
.preview-note { flex: 1; min-width: 220px; }

.row-actions { display: flex; gap: var(--sp-2); align-items: center; flex-wrap: wrap; margin-top: var(--sp-3); }
.danger:hover { border-color: var(--red); color: var(--red); }
/* 待发的清空键：红边红字加一层薄红底就够响了，原来还抖一下（arm-shake） */
.danger.armed {
  border-color: var(--red);
  color: var(--red);
  background: color-mix(in srgb, var(--red) 10%, var(--inset));
}

.ledger { list-style: none; display: flex; flex-direction: column; gap: var(--sp-2); }
/* 手账每行＝一条账簿记录。原来 10px 圆角、灰底，悬停整行右移 4px */
.ledger-row {
  display: grid;
  grid-template-columns: 2em 1fr auto;
  align-items: baseline;
  gap: var(--sp-3);
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r-sm);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  transition: border-color var(--dur-fast) var(--ease-out);
}
.ledger-row:hover { border-color: var(--teal); }
/* 门类字＝这一行唯一的朱 */
.lg-icon { font-family: var(--display); font-size: var(--fs-body); color: var(--gold); }
.lg-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.lg-main b { font-family: var(--display); font-weight: 400; font-size: var(--fs-sub); }
.lg-main small { color: var(--dim); font-size: var(--fs-note); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lg-time { color: var(--dim); font-size: var(--fs-note); font-family: var(--mono); white-space: nowrap; }
.empty-line { padding: var(--sp-2) 0; }

/* 「已清空」只淡进；原来是 transition: all 0.3s 带 scale(0.8) */
.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; }
.pop-leave-active { display: none; }

.about-text { max-width: var(--measure); }

@media (prefers-reduced-motion: reduce) {
  .skin, .ledger-row, .pop-enter-active { transition: none; }
}

/* 窄屏：时间戳挪到标题下面，别跟长标题挤一行 */
@media (max-width: 560px) {
  .ledger-row { grid-template-columns: 2em 1fr; row-gap: 2px; }
  .lg-time { grid-column: 2; white-space: normal; }
  .skin { padding: var(--sp-2); }
}
</style>
