<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DayunItem } from '../lib/engine'
import { sfx } from '../lib/sfx'

const props = defineProps<{ items: DayunItem[]; activeIndex?: number | null }>()
const emit = defineEmits<{ pick: [i: number | null] }>()
const shown = ref(false)
const active = ref<number | null>(null)
let showTimer = 0
onMounted(() => {
  showTimer = window.setTimeout(() => (shown.value = true), 200)
})
onBeforeUnmount(() => window.clearTimeout(showTimer))

/** 与三维山河图双向联动：点山峰定位到那十年；三维侧取消（null）也同步清掉高亮，防两处选中态漂移 */
watch(() => props.activeIndex, (i) => {
  active.value = typeof i === 'number' && i >= 0 ? i : null
})

/** 顺/平/逆 三档：靛=顺、土黄=平、朱=逆。原来「逆」是硬编码 #f87171，
    朱墨本上一点亮粉红，且六套皮肤全都一样。 */
function colorOf(fin: number): string {
  return fin >= 0.6 ? 'var(--teal)' : fin >= 0.3 ? 'var(--amber)' : 'var(--red)'
}
function pick(i: number): void {
  active.value = active.value === i ? null : i
  // 点时间轴也要回传父级，让三维山河图的光环同步亮起
  emit('pick', active.value)
  sfx.blip()
}
</script>

<template>
  <div class="tl-wrap">
    <div class="tl-line"></div>
    <div class="tl-scroll">
      <div
        v-for="(dy, i) in props.items" :key="i"
        class="tl-node" :class="{ on: shown, sel: active === i }"
        :style="{ transitionDelay: `${i * 90}ms` }"
        role="button" tabindex="0"
        @click="pick(i)"
        @keydown.enter.prevent="pick(i)"
        @keydown.space.prevent="pick(i)"
      >
        <div class="gz" :style="{ color: colorOf(dy.fin) }">{{ dy.gz }}</div>
        <div class="win">{{ dy.window }}</div>
        <div class="dot" :style="{ borderColor: colorOf(dy.fin) }"><i :style="{ background: colorOf(dy.fin), height: `${Math.round(dy.fin * 100)}%` }"></i></div>
        <div class="fin">{{ dy.fin.toFixed(2) }}</div>
      </div>
    </div>
    <transition name="pop">
      <div v-if="active !== null && props.items[active]" class="detail">
        {{ props.items[active]!.gz }} 大运 · {{ props.items[active]!.window }} ·
        亲和度 {{ props.items[active]!.fin.toFixed(2)}}，
        {{ props.items[active]!.fin >= 0.6 ? '顺风行舟，宜进取开拓' : props.items[active]!.fin >= 0.3 ? '平缓守成，稳中求进' : '逆水寒滩，宜守不宜攻' }}
      </div>
    </transition>
  </div>
</template>

<style scoped>
/* 大运时间轴 · v3
   一条横线上排十步运，每步一支竖着的量筒。改掉的都是"在浅色纸上等于不存在"的那类：
   悬停底色 rgba(255,255,255,.04)、量筒底 rgba(255,255,255,.03)、
   量筒边框 #333、以及两端淡出的渐变横线（刻本里横线就是横线）。
   详情条原是青色霓虹框，现在是一张压了靛边的纸签。 */
.tl-wrap { position: relative; }
.tl-scroll { display: flex; gap: 4px; overflow-x: auto; padding: 6px 2px 10px; scrollbar-width: thin; }
.tl-node {
  min-width: 74px;
  text-align: center;
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity var(--dur-med) var(--ease-out),
    transform var(--dur-med) var(--ease-out),
    background-color var(--dur-fast) var(--ease-out);
  cursor: pointer;
  border-radius: var(--r-sm);
  padding: 8px 4px;
}
.tl-node:hover { background: var(--panel-2); }
.tl-node:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: -2px; }
/* 选中＝朱框圈住的一格，不是发光块 */
.tl-node.sel {
  background: color-mix(in srgb, var(--gold) 8%, transparent);
  outline: var(--rule-hair) solid var(--gold);
}
.tl-node.on { opacity: 1; transform: none; }
.tl-line { position: absolute; left: 0; right: 0; top: 58px; height: var(--rule-hair); background: var(--line); }
.gz { font-family: var(--display); font-size: var(--fs-body); font-weight: 700; }
.win, .fin {
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  font-size: var(--fs-note);
  color: var(--dim);
}
.win { margin: 3px 0 7px; }
/* 亲和度量筒：墨线细边＋纸底，液面高度就是数值 */
.dot {
  width: 14px; height: 40px;
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  margin: 0 auto 6px;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
  background: var(--bar-bg);
}
.dot > i { display: block; width: 100%; transition: height 1s var(--ease-out); }

.detail {
  margin-top: 10px;
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r-sm);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-head) solid var(--teal);
  font-size: var(--fs-sub);
  line-height: var(--lh-body);
  color: var(--fg);
}
.pop-enter-active { transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out); }
.pop-leave-active { transition: opacity var(--dur-fast) var(--ease-out); }
.pop-enter-from, .pop-leave-to { opacity: 0; transform: translateY(6px); }
</style>
