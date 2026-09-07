<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { sfx } from '../lib/sfx'

const show = ref(false)

function onScroll(): void {
  show.value = window.scrollY > 640
}
function top(): void {
  sfx.toggle()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <transition name="fab-pop">
    <button v-if="show" class="to-top" title="回到卷首" aria-label="回到卷首" @click="top()">
      回到卷首
    </button>
  </transition>
</template>

<style scoped>
/* 回到卷首 · v3
   v2 是左下角一枚 ☝ 圆形浮标（22px 投影 + 过冲回弹），右下角还站着一个吉祥物。
   v3 换成右下角一枚方形纸签：直角、细线、朱字，和全站的排字标签同族。
   吉祥物已收回「道长图鉴」，右下角空出来了。 */
.to-top {
  position: fixed;
  right: var(--sp-4);
  bottom: calc(var(--sp-4) + env(safe-area-inset-bottom));
  z-index: 1100;
  padding: var(--sp-2) var(--sp-3);
  min-height: 0;
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-head) solid var(--gold);
  border-radius: var(--r-sm);
  color: var(--fg);
  font-family: var(--display);
  font-size: var(--fs-note);
  font-weight: 400;
  letter-spacing: var(--ls-cap);
}
.to-top:hover { background: var(--panel-3); color: var(--gold); }
.fab-pop-enter-active, .fab-pop-leave-active {
  transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out);
}
.fab-pop-enter-from, .fab-pop-leave-to { opacity: 0; transform: translateY(6px); }
@media (max-width: 560px) {
  .to-top { right: var(--sp-3); bottom: calc(var(--sp-3) + env(safe-area-inset-bottom)); }
}
</style>
