<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ value: number; max: number; label: string; size?: number }>()

const R = 52
const CIRC = 2 * Math.PI * R
const shown = ref(0)
const dash = ref(0)
let raf = 0
const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function animate(target: number): void {
  cancelAnimationFrame(raf)
  if (reducedMotion) {
    shown.value = target
    dash.value = CIRC * Math.max(0, Math.min(1, target / props.max))
    return
  }
  const from = shown.value
  const t0 = performance.now()
  const dur = 900
  const step = (t: number): void => {
    const k = Math.min(1, (t - t0) / dur)
    const e = 1 - Math.pow(1 - k, 3)
    const v = from + (target - from) * e
    shown.value = v
    dash.value = CIRC * Math.max(0, Math.min(1, v / props.max))
    if (k < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}

onMounted(() => animate(props.value))
watch(() => props.value, (v) => animate(v))
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <div class="ring-wrap" :style="{ width: `${size ?? 150}px` }">
    <svg :width="size ?? 150" :height="size ?? 150" viewBox="0 0 130 130">
      <circle cx="65" cy="65" :r="R" fill="none" stroke="var(--bar-bg)" stroke-width="10" />
      <!-- 朱色实圈、方头收口。原来是 #5eead4→#e8c473 的青金渐变，
           两个都是 v2 的硬编码霓虹色，换主题也不动。 -->
      <circle
        cx="65" cy="65" :r="R" fill="none"
        stroke="var(--gold)" stroke-width="10"
        :stroke-dasharray="`${dash} ${CIRC}`" transform="rotate(-90 65 65)"
      />
      <text x="65" y="60" text-anchor="middle" class="ring-num">{{ shown.toFixed(1) }}</text>
      <text x="65" y="80" text-anchor="middle" class="ring-sub">/ {{ max }}</text>
    </svg>
    <div class="ring-label">{{ label }}</div>
  </div>
</template>

<style scoped>
.ring-wrap { display: inline-flex; flex-direction: column; align-items: center; gap: var(--sp-1); }
.ring-num {
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
  font-size: 26px;
  font-weight: 700;
  fill: var(--fg);
}
.ring-sub { font-size: 12px; fill: var(--dim); font-family: var(--mono); }
.ring-label { color: var(--dim); font-size: var(--fs-note); letter-spacing: var(--ls-cap); }
</style>
