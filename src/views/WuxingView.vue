<script setup lang="ts">
import DecryptTitle from '../components/DecryptTitle.vue'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import VoxelWuxing from '../components/VoxelWuxing.vue'
import RichText from '../components/RichText.vue'
import { ELE_S, ELE_B, ELEMENT_DESC, SHENG_ORDER } from '../lib/constants'
import type { Element } from '../lib/constants'
import { elementAdvice } from '../lib/interpret'
import type { ChartResult } from '../lib/engine'
import { loadHistory, HistoryItem } from '../lib/history'
import { runChart } from '../lib/runtime'
import { sfx } from '../lib/sfx'

const router = useRouter()
const selected = ref<Element>('木')
const chart = ref<ChartResult | null>(null)
const lastHistory = ref<HistoryItem | null>(loadHistory()[0] ?? null)

const voxel = ref<InstanceType<typeof VoxelWuxing> | null>(null)

function onSelect(e: Element): void {
  selected.value = e
}

function pick(e: Element): void {
  selected.value = e
  sfx.blip()
  // 页签与 3D 双向联动：点档案聚焦天穹同款元素，再赏一朵粒子花
  voxel.value?.selectExternal(e)
  voxel.value?.triggerBurst(e)
}

function recount(): void {
  const h = lastHistory.value
  if (!h) return
  sfx.gong()
  chart.value = runChart(h.y, h.m, h.d, h.hh, h.mm, h.gender)
}

function clearChart(): void {
  chart.value = null
  sfx.toggle()
}
</script>

<template>
  <main class="page">
    <div class="card intro">
      <h2><DecryptTitle text="五行天穹 · 体素建模" /></h2>
      <p class="sub">
        木火土金水五个体素模型环绕太极台徐徐公转，朱色弧线为相生循环，虚线为相克对角。
        点击任意元素聚焦查看它的生克关系；排盘后各元素会按命局字数改变体量。
      </p>
    </div>

    <div class="sky-stage">
      <VoxelWuxing ref="voxel" :counts="chart ? chart.cnt : null" @select="onSelect" />
    </div>

    <div class="grid-2">
      <div class="card">
        <h2>元素档案</h2>
        <div class="ele-tabs">
          <button
            v-for="e in SHENG_ORDER" :key="e"
            class="ghost tab-btn" :class="{ on: selected === e }"
            @click="pick(e)"
          >
            <span :class="`ele-${e}`">{{ e }}</span>
          </button>
        </div>
        <!-- 五行的色是有信息量的一路（全站 .ele-* / --wood 等六套主题都带），
             但原来这里取的是 ELEMENT_DESC[].color 里的硬编码十六进制，换皮时一动不动。
             改成 data-e 挂钩主题 token，与 LiuyaoView 的 .gz[data-e] 一个写法。 -->
        <div class="profile" :data-e="selected">
          <div class="p-head" :class="`ele-${selected}`">
            <span class="p-char">{{ selected }}</span>
            <span class="p-kw">{{ ELEMENT_DESC[selected].keyword }}</span>
          </div>
        <div class="table-scroll">
          <table class="p-table">
              <tbody>
            <tr><th>方位季节</th><td>{{ ELEMENT_DESC[selected].season }}</td></tr>
            <tr><th>对应身体</th><td>{{ ELEMENT_DESC[selected].body }}</td></tr>
            <tr><th>我生</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 1) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 1) % 5] }}</b>（食伤·输出表达）</td></tr>
            <tr><th>我克</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 2) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 2) % 5] }}</b>（财星·掌控对象）</td></tr>
            <tr><th>克我</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 3) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 3) % 5] }}</b>（官杀·压力约束）</td></tr>
            <tr><th>生我</th><td><b :class="`ele-${SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 4) % 5]}`">{{ SHENG_ORDER[(SHENG_ORDER.indexOf(selected) + 4) % 5] }}</b>（印星·资源庇护）</td></tr>
                    </tbody>
          </table>
        </div>
          <p v-if="chart" class="sub advice"><RichText :text="elementAdvice(selected, chart.cnt) + '（本盘日主：' + chart.dmg + '）'" /></p>
        </div>
      </div>

      <div class="card">
        <h2>联动你的命盘</h2>
        <p v-if="!chart" class="sub">
          排盘后，天穹中五个元素的体量会按你八字里各五行的字数自动缩放——
          缺失的五行会明显“矮一截”。
        </p>
        <template v-if="chart">
          <div class="cnt-row">
            <div v-for="e in SHENG_ORDER" :key="e" class="cnt-item">
              <div class="cnt-num ele" :class="`ele-${e}`">{{ chart.cnt[e] }}</div>
              <div class="note">{{ e }}</div>
              <!-- 只有 width 是真动态值，才留在 style 里；填色交给 data-e -->
              <div class="cnt-bar"><i :data-e="e" :style="{ width: `${Math.min(100, (chart.cnt[e] / 8) * 100)}%` }"></i></div>
            </div>
          </div>
          <p class="sub">四柱 {{ chart.ps.join(' ') }} · 日主 {{ chart.dmg }} · 喜用 {{ chart.fav.join('、') || '中和' }}</p>
        </template>
        <div class="act-row">
          <button v-if="!chart && lastHistory" @click="recount()">☯ 用最近一次排盘联动</button>
          <button v-if="chart" class="ghost" @click="clearChart()">还原默认体量</button>
          <button v-if="!chart && !lastHistory" @click="router.push('/chart')">去排盘 →</button>
        </div>

        <h2 class="gz-h">干支速查五行</h2>
        <div class="gz-map">
          <span v-for="(e, g) in ELE_S" :key="'g' + g" class="tag" :class="`ele-${e}`">{{ g }}·{{ e }}</span>
        </div>
        <div class="gz-map gz-map-2">
          <span v-for="(e, b) in ELE_B" :key="'b' + b" class="tag" :class="`ele-${e}`">{{ b }}·{{ e }}</span>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
/* 五行天穹 · v3「朱墨刻本」
   v2 在 3D 画布上盖了一层「电影感」：feTurbulence 生成的 SVG 胶片颗粒
   （mix-blend-mode: soft-light）加一圈 radial-gradient(… rgba(4,6,12,0.4)) 暗角
   （mix-blend-mode: multiply）。刻本不做布光，两层一并删掉——四套浅色纸上
   那圈暗角本来就是一坨脏。元素档案的边框、标题色、条形填色原先都取
   ELEMENT_DESC[].color 里的硬编码十六进制，换皮时纹丝不动，现在一律走
   --wood/--fire/--earth/--metal/--water 六套主题 token。 */
.sky-stage { position: relative; }

.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sp-4); margin-top: var(--sp-4); }
.intro { padding-bottom: var(--sp-2); }

.ele-tabs { display: flex; gap: var(--sp-2); margin-bottom: var(--sp-3); }
.tab-btn { flex: 1; font-size: var(--fs-body); padding: var(--sp-2); }
/* 原来是 rgba(232,196,115,0.08) 的死金 */
.tab-btn.on { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 8%, var(--inset)); }

/* 元素档案＝一格框，框色随当值元素走 */
.profile {
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-3) var(--sp-4);
  transition: border-color var(--dur-fast) var(--ease-out);
}
.profile[data-e='木'] { border-color: color-mix(in srgb, var(--wood) 45%, var(--line)); }
.profile[data-e='火'] { border-color: color-mix(in srgb, var(--fire) 45%, var(--line)); }
.profile[data-e='土'] { border-color: color-mix(in srgb, var(--earth) 45%, var(--line)); }
.profile[data-e='金'] { border-color: color-mix(in srgb, var(--metal) 45%, var(--line)); }
.profile[data-e='水'] { border-color: color-mix(in srgb, var(--water) 45%, var(--line)); }

.p-head { display: flex; align-items: baseline; gap: var(--sp-3); margin-bottom: var(--sp-3); }
/* 原来 font-family: var(--cute) 且挂 text-shadow: 0 0 18px currentColor */
.p-char { font-family: var(--display); font-size: var(--fs-h1); line-height: var(--lh-tight); }
.p-kw { color: var(--dim); font-size: var(--fs-sub); }
.p-table td, .p-table th { padding: 6px var(--sp-2); }

.cnt-row { display: flex; gap: var(--sp-3); justify-content: space-between; margin: var(--sp-3) 0; }
.cnt-item { text-align: center; flex: 1; }
.cnt-num { font-family: var(--display); font-size: var(--fs-glyph); line-height: var(--lh-tight); }
/* 计数条：一道方口墨槽，填色是那一行五行自己的色 */
.cnt-bar {
  height: 8px;
  background: var(--bar);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  overflow: hidden;
  margin-top: 5px;
}
.cnt-bar > i { display: block; height: 100%; transition: width var(--dur-med) var(--ease-out); }
.cnt-bar > i[data-e='木'] { background: var(--wood); }
.cnt-bar > i[data-e='火'] { background: var(--fire); }
.cnt-bar > i[data-e='土'] { background: var(--earth); }
.cnt-bar > i[data-e='金'] { background: var(--metal); }
.cnt-bar > i[data-e='水'] { background: var(--water); }

.act-row { margin-top: var(--sp-3); display: flex; gap: var(--sp-2); flex-wrap: wrap; }
.gz-h { margin-top: var(--sp-5); }
.gz-map { display: flex; flex-wrap: wrap; gap: var(--sp-1); }
.gz-map-2 { margin-top: var(--sp-1); }
.advice { margin-top: var(--sp-3); line-height: var(--lh-loose); }

@media (prefers-reduced-motion: reduce) {
  .profile, .cnt-bar > i { transition: none; }
}

@media (max-width: 720px) {
  .grid-2 { grid-template-columns: 1fr; }
}
</style>
