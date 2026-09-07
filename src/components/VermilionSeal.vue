<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { sfx } from '../lib/sfx'

interface Props {
  /** 印文（2至4字，如「天机阁藏」「天工妙算」「易筮定断」） */
  text?: string
  /** 尺寸档位 */
  size?: 'sm' | 'md' | 'lg'
  /** 印章形状 */
  shape?: 'square' | 'rect'
  /** 是否已被盖在纸上（若外部受控可传入） */
  modelValue?: boolean
  /** 默认是否已盖印 */
  stamped?: boolean
  /** 是否允许互动按压 */
  interactive?: boolean
  /** 提示文案 */
  tip?: string
}

const props = withDefaults(defineProps<Props>(), {
  text: '天机阁藏',
  size: 'md',
  shape: 'square',
  modelValue: undefined,
  stamped: false,
  interactive: true,
  tip: '点击钤印',
})

const emit = defineEmits<{
  (e: 'update:modelValue', val: boolean): void
  (e: 'stamp'): void
}>()

const internalStamped = ref(props.modelValue ?? props.stamped)
const isPressing = ref(false)
const justStamped = ref(false)

// 随机赋予每枚印章微小的自然角度与墨渍偏置，模仿手工钤印的金石感
const randomAngle = ref(-0.8)
onMounted(() => {
  randomAngle.value = (Math.random() - 0.5) * 3.2
})

const isStamped = computed(() => props.modelValue ?? internalStamped.value)

// 字符排布：传统篆刻顺序为从右上到右下，再左上到左下
const chars = computed(() => {
  const t = props.text.trim()
  if (t.length <= 2) return [t[0] || '天', t[1] || '机']
  if (t.length === 3) return [t[0], t[1], t[2], '印']
  return [t[0], t[1], t[2], t[3]]
})

interface DustGrain {
  id: number
  dx: number
  dy: number
  size: number
}
const dustParticles = ref<DustGrain[]>([])

function doStamp(): void {
  if (!props.interactive || isStamped.value) return
  isPressing.value = true
  sfx.sealStamp(0.09)

  setTimeout(() => {
    isPressing.value = false
    internalStamped.value = true
    justStamped.value = true
    emit('update:modelValue', true)
    emit('stamp')

    // 激荡飞溅 10 粒朱砂印泥微尘
    const grains: DustGrain[] = []
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.5
      const dist = 20 + Math.random() * 26
      grains.push({
        id: Date.now() + i,
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        size: 2 + Math.random() * 2.5,
      })
    }
    dustParticles.value = grains

    setTimeout(() => {
      dustParticles.value = []
      justStamped.value = false
    }, 580)
  }, 120)
}
</script>

<template>
  <div
    class="vermilion-seal"
    :class="[
      `size-${size}`,
      shape,
      {
        stamped: isStamped,
        interactive,
        pressing: isPressing,
        'just-stamped': justStamped,
      },
    ]"
    :style="{ '--stamp-angle': `${randomAngle}deg` }"
    :title="isStamped ? `${text} · 朱砂印信` : tip"
    :role="interactive && !isStamped ? 'button' : undefined"
    :tabindex="interactive && !isStamped ? 0 : -1"
    :aria-label="isStamped ? `${text} · 朱砂印信已钤` : `${tip}：${text}`"
    @click="doStamp"
    @keydown.enter.prevent="doStamp"
    @keydown.space.prevent="doStamp"
  >
    <!-- 印章本体外边框与墨破破损效果 -->
    <div class="seal-border">
      <!-- 白文/朱文刻石方印 -->
      <div v-if="chars.length === 2" class="col col-2">
        <span class="char">{{ chars[0] }}</span>
        <span class="char">{{ chars[1] }}</span>
      </div>
      <div v-else class="grid-2x2">
        <!-- 传统四字排布：右上、右下、左上、左下 -->
        <span class="char top-right">{{ chars[0] }}</span>
        <span class="char bottom-right">{{ chars[1] }}</span>
        <span class="char top-left">{{ chars[2] }}</span>
        <span class="char bottom-left">{{ chars[3] }}</span>
      </div>
    </div>

    <!-- 未钤印时的悬浮木柄虚影与微交互提示 -->
    <span v-if="!isStamped && interactive" class="seal-prompt">
      <i class="prompt-icon">印</i>
      <em class="prompt-text">{{ tip }}</em>
    </span>

    <!-- 朱砂微粒飞溅 -->
    <div v-if="dustParticles.length" class="dust-container" aria-hidden="true">
      <span
        v-for="p in dustParticles"
        :key="p.id"
        class="dust-grain"
        :style="{
          '--dx': `${p.dx}px`,
          '--dy': `${p.dy}px`,
          '--sz': `${p.size}px`,
        }"
      />
    </div>
  </div>
</template>

<style scoped>
.vermilion-seal {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
  vertical-align: middle;
  transition: transform var(--dur-fast) var(--ease-out), opacity var(--dur-fast) var(--ease-out);
}

/* 尺寸档位 */
.size-sm {
  width: 44px;
  height: 44px;
  font-size: 13px;
}
.size-sm.rect {
  width: 32px;
  height: 52px;
}

.size-md {
  width: 58px;
  height: 58px;
  font-size: 16px;
}
.size-md.rect {
  width: 38px;
  height: 68px;
}

.size-lg {
  width: 76px;
  height: 76px;
  font-size: 20px;
}
.size-lg.rect {
  width: 48px;
  height: 88px;
}

/* 印章边框与金石风骨 */
.seal-border {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 3px;
  box-sizing: border-box;
}

/* 四字 2×2 排列 */
.grid-2x2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-items: center;
  line-height: 1;
}

/* 双字纵列 */
.col-2 {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-around;
  width: 100%;
  height: 100%;
  line-height: 1;
}

.top-right { grid-column: 2; grid-row: 1; }
.bottom-right { grid-column: 2; grid-row: 2; }
.top-left { grid-column: 1; grid-row: 1; }
.bottom-left { grid-column: 1; grid-row: 2; }

.char {
  font-family: var(--display);
  font-weight: 700;
  letter-spacing: -0.05em;
  transform: scaleY(0.96);
  display: inline-block;
}

/* === 状态一：待盖印（印章悬空待落） === */
.vermilion-seal:not(.stamped) {
  opacity: 0.65;
  cursor: pointer;
  transform: translateY(-3px) scale(0.98);
}
.vermilion-seal:not(.stamped) .seal-border {
  border: 1.5px dashed var(--line);
  color: var(--dim);
  background: color-mix(in srgb, var(--gold) 4%, transparent);
}

.vermilion-seal:not(.stamped):hover {
  opacity: 1;
  transform: translateY(-5px) scale(1.03);
}
.vermilion-seal:not(.stamped):hover .seal-border {
  border: 1.5px dashed var(--gold);
  color: var(--gold);
}

.vermilion-seal:not(.stamped):focus-visible {
  outline: 2px solid var(--gold);
  outline-offset: 3px;
  border-radius: 4px;
}

.seal-prompt {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--panel) 88%, transparent);
  border-radius: 2px;
  z-index: 2;
  pointer-events: none;
  transition: opacity var(--dur-fast) var(--ease-out);
}
.prompt-icon {
  font-style: normal;
  font-family: var(--display);
  font-size: 14px;
  color: var(--gold);
}
.prompt-text {
  font-style: normal;
  font-size: 10px;
  color: var(--dim);
  white-space: nowrap;
}
.vermilion-seal:hover .seal-prompt {
  opacity: 0.2;
}

/* === 状态二：按压瞬间 === */
.vermilion-seal.pressing {
  transform: translateY(2px) scale(0.94) !important;
}

/* === 状态三：印落宣纸（朱墨浸染） === */
.vermilion-seal.stamped {
  opacity: 1;
  transform: rotate(var(--stamp-angle));
  cursor: default;
}
.vermilion-seal.stamped .seal-border {
  /* 朱砂色：既兼容赤/金，又具古本朱泥沉穆感 */
  border: 2px solid var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 9%, transparent);
  /* 金石崩口与微渗透质感 */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gold) 35%, transparent);
}

/* 刚刚盖下那一瞬间的微震动与墨韵 */
.vermilion-seal.just-stamped {
  animation: seal-thud 0.38s cubic-bezier(0.18, 0.89, 0.32, 1.28) both;
}

/* 朱砂微尘飞溅 */
.dust-container {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: visible;
  z-index: 10;
}
.dust-grain {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--sz);
  height: var(--sz);
  border-radius: 50%;
  background: var(--gold);
  animation: dustScatter 0.55s cubic-bezier(0.1, 0.8, 0.3, 1) forwards;
}
@keyframes dustScatter {
  0% {
    transform: translate(-50%, -50%) scale(1.1);
    opacity: 0.95;
  }
  100% {
    transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.2);
    opacity: 0;
  }
}

@keyframes seal-thud {
  0% {
    transform: translateY(-8px) scale(1.15) rotate(calc(var(--stamp-angle) - 3deg));
    opacity: 0.4;
  }
  45% {
    transform: translateY(1px) scale(0.95) rotate(var(--stamp-angle));
    opacity: 1;
  }
  100% {
    transform: translateY(0) scale(1) rotate(var(--stamp-angle));
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .vermilion-seal {
    transition: none !important;
    transform: none !important;
  }
  .vermilion-seal.just-stamped {
    animation: none !important;
  }
}
</style>
