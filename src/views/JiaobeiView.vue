<script setup lang="ts">
/** 杯筊问事 · v3「朱墨刻本」
 *  v2 两片筊是 165deg 渐变木纹（#e8d5a8→#b8935c 与 #a2917a→#7c684e 两套硬编码色），
 *  阴面靠 rotateY(180deg) 翻过去表示，读者只能凭深浅猜哪面是凸；
 *  结果行挂 0 0 16px 的金色光晕，圣杯记号是三颗发光圆珠。
 *  v3：筊＝墨线勾的木片，凸/平直接刻在面上（原来只有颜色深浅暗示）；
 *  圣杯记号收成方章，断语一律朱线起头。翻掷的那一下留着——那是动作本身。 */
import { ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import { addRecord } from '../lib/records'
import SectionCard from '../components/SectionCard.vue'

type Face = 'yang' | 'yin'
interface Toss { a: Face; b: Face; ok: boolean }

const question = ref('')
const tossing = ref(false)
const current = ref<Toss | null>(null)
const history = ref<boolean[]>([])
const spinning = ref(false)

function rand(): Face {
  return Math.random() < 0.5 ? 'yang' : 'yin'
}

function judge(t: Toss): string {
  if (t.ok) return '圣杯 · 允许'
  if (t.a === 'yin' && t.b === 'yin') return '阴杯 · 不宜'
  return '笑杯 · 再问'
}

const verdict = ref('')

async function throwOnce(): Promise<void> {
  spinning.value = true
  sfx.knock()
  await new Promise((r) => setTimeout(r, 650))
  const a = rand()
  const b = rand()
  // 一平一凸即圣杯
  const t: Toss = { a, b, ok: a !== b }
  current.value = t
  spinning.value = false
  sfx.knock()
  return new Promise((r) => setTimeout(r, 500))
}

async function cast(): Promise<void> {
  if (tossing.value) return
  tossing.value = true
  history.value = []
  verdict.value = ''
  await throwOnce()
  history.value.push(current.value!.ok)
  tossing.value = false
  addRecord({ kind: 'sign', title: `杯筊·${judge(current.value!)}`, detail: question.value || '未记所问' })
}

async function castThree(): Promise<void> {
  if (tossing.value) return
  tossing.value = true
  history.value = []
  verdict.value = ''
  sfx.gong()
  for (let i = 0; i < 3; i++) {
    await throwOnce()
    history.value.push(current.value!.ok)
  }
  tossing.value = false
  const n = history.value.filter(Boolean).length
  verdict.value = [
    '三阴，此事眼下不成。换个时机或换个问法。',
    '一圣，念头未定。先静三日再来问。',
    '两圣，大体可行。细节还需自己拿捏。',
    '三圣，允了！放手去做，记得回头还愿。',
  ][n]!
  sfx.ding()
  toast(`杯筊三问得${['零', '一', '两', '三'][n]}圣：${verdict.value}`, 4200)
  addRecord({ kind: 'sign', title: `杯筊三问·${n}圣`, detail: question.value || '未记所问' })
}
</script>

<template>
  <main class="page">
    <SectionCard title="杯筊问事 · 一问一掷见分晓">
      <p class="sub">
        两片半月木筊掷在地上：一片平一面凸即是<b class="gold-t">圣杯</b>（应允），
        两片皆凸是<b>阴杯</b>（不宜），两片皆平是<b>笑杯</b>（一笑置之，再问问看）。
        庙里规矩：一事一问，连得三圣才算数。
      </p>
      <label class="q-label">所问何事（可不填）</label>
      <input v-model="question" maxlength="24" placeholder="例：这周末要不要回家看看" />
      <div class="jb-btns">
        <button :disabled="tossing" @click="cast()">☯ 掷一次</button>
        <button class="ghost" :disabled="tossing" @click="castThree()">连掷三次定乾坤</button>
      </div>
    </SectionCard>

    <SectionCard class="center-card" :delay="80">
      <!-- 两片筊只是图示，凸/平的结论由下面 .res-line 说出来。
           注意 yang＝平面（陽面）、yin＝凸面（陰面）：judge() 里两片皆 yin 判阴杯，
           就是"两片皆凸"，别把这两个字对调了。 -->
      <div class="blocks" :class="{ spin: spinning }" aria-hidden="true">
        <div
          v-for="s in ['a', 'b'] as const" :key="s"
          class="jiao" :class="[current ? current[s] : 'yang', `pos-${s}`]"
        ><span v-if="current && !spinning" class="face">{{ current[s] === 'yin' ? '凸' : '平' }}</span></div>
      </div>
      <transition name="pop">
        <p v-if="current && !spinning" class="res-line">{{ judge(current) }}</p>
      </transition>
      <p v-if="!current" class="note idle-note">
        筊已备好，还没掷。心里默念所问之事，点上面「掷一次」——
        <a href="#/daily">拿不定先抽支签</a> 也行。
      </p>
      <div v-if="history.length" class="beads">
        <span v-for="(ok, i) in history" :key="i" class="bead" :class="{ ok }">{{ ok ? '圣' : '×' }}</span>
      </div>
      <transition name="pop">
        <p v-if="verdict" class="verdict">{{ verdict }}</p>
      </transition>
    </SectionCard>
  </main>
</template>

<style scoped>
.q-label { margin-top: var(--sp-3); }
.jb-btns { display: flex; gap: var(--sp-2); margin-top: var(--sp-4); flex-wrap: wrap; }
.center-card { text-align: center; }
.idle-note { margin-top: var(--sp-3); }

.blocks { display: flex; gap: var(--sp-6); justify-content: center; margin: var(--sp-5) 0 var(--sp-2); min-height: 92px; align-items: center; }
/* 一片筊＝墨线勾的半月木片。半月的轮廓留着——那是这件东西的长相，
   跟签筒的圆口一样属于"画出来的物"，不是 UI 的圆角。
   原来是 165deg 渐变填的两套硬编码木色，阴面靠 rotateY(180deg) 翻过去。
   底色用 --panel-2 而不是 --wood：--wood 是五行「木」那一支的色（绿），
   给它当木料色会把两套语义焊在一起，而刻本里的木片本就该是纸色加墨线。 */
.jiao {
  width: 64px;
  height: 88px;
  border-radius: 32px 32px var(--r-sm) var(--r-sm);
  background: var(--panel-2);
  border: var(--rule-mid) solid var(--fg);
  position: relative;
  display: flex; align-items: flex-end; justify-content: center;
  transition: transform var(--dur-med) var(--ease-out);
}
/* 木片内圈再收一道细线，示意削出来的那层厚度 */
.jiao::after {
  content: '';
  position: absolute;
  inset: 6px;
  border-radius: 26px 26px var(--r-sm) var(--r-sm);
  border: var(--rule-hair) solid color-mix(in srgb, var(--fg) 35%, transparent);
}
/* 凸面／平面直接刻字，不靠颜色深浅让人猜 */
.face {
  position: relative; z-index: 1;
  font-family: var(--display);
  font-size: var(--fs-h2);
  color: var(--fg);
  padding-bottom: var(--sp-3);
}
.jiao.yang { transform: translateY(-4px) rotate(-3deg); }
.jiao.pos-b.yang { transform: translateY(-4px) rotate(3deg); }
.jiao.yin { transform: translateY(3px) rotate(2deg); }
.jiao.pos-b.yin { transform: translateY(3px) rotate(-2deg); }
/* 翻掷的那一下是动作本身，留着 */
.blocks.spin .jiao { animation: jiao-toss 0.28s linear infinite; }
.blocks.spin .jiao::after { opacity: 0.4; }
@keyframes jiao-toss {
  0% { transform: translateY(0) rotateX(0); }
  50% { transform: translateY(-26px) rotateX(200deg); }
  100% { transform: translateY(0) rotateX(360deg); }
}

/* 结果行原来挂 0 0 16px 的金色光晕 */
.res-line { font-family: var(--display); font-size: var(--fs-h2); color: var(--gold); margin-top: var(--sp-2); }

/* 圣杯记号：三枚方章，得圣的转朱。原来是 50% 圆珠 */
.beads { display: flex; gap: var(--sp-2); justify-content: center; margin-top: var(--sp-3); }
.bead {
  width: 30px; height: 30px; border-radius: var(--r-sm);
  display: inline-flex; align-items: center; justify-content: center;
  font-family: var(--display); font-size: var(--fs-sub);
  border: var(--rule-hair) solid var(--line); color: var(--dim);
}
.bead.ok {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--inset));
}

/* 三问断语：与全站一致，朱线起头 */
.verdict {
  margin-top: var(--sp-4);
  padding: var(--sp-3) var(--sp-4);
  border-radius: var(--r-sm);
  border-left: var(--rule-head) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
  font-family: var(--display);
  line-height: var(--lh-loose);
  font-size: var(--fs-body);
  color: var(--fg);
  text-align: left;
}

/* 原来是 transition: all 0.35s cubic-bezier(0.34,1.56,0.64,1) + scale(0.95) 回弹 */
.pop-enter-active { transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out); }
.pop-enter-from { opacity: 0; transform: translateY(8px); }
.pop-leave-active { display: none; }

@media (prefers-reduced-motion: reduce) {
  .jiao { transition: none; }
  .blocks.spin .jiao { animation: none; }
  .pop-enter-active { transition: none; }
}
</style>
