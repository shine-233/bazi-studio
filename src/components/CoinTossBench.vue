<script setup lang="ts">
/**
 * 案头金钱卦掷卜台 (Interactive Coin Toss Bench)
 * ===============================================
 * 遵循 v3「朱墨刻本」物性仿真美学：
 * - 红木托毡掷钱案 + 三枚「天机通宝」青铜通宝
 * - 真实投掷微物理：
 *   - 指针/触屏按住铜钱向上滑掷（Flick to toss），根据滑拂初速抛射升空
 *   - 3D 自由翻滚回旋（rotateX, rotateY, rotateZ），空中微碰撞
 *   - 落地两段式减速弹跳，伴随物理建模青铜撞击脆响（sfx.coinClash）
 * - 逐爻笔意堆叠：从初爻（底）至上爻（顶）生动排布，区分老阳、少阳、老阴、少阴
 */
import { onBeforeUnmount, ref } from 'vue'
import { sfx } from '../lib/sfx'

const props = withDefaults(
  defineProps<{
    tosses?: number[] // 0~3，背面的数量 (3=老阳/重, 2=少阴/拆, 1=少阳/单, 0=老阴/交)
    disabled?: boolean
  }>(),
  {
    tosses: () => [],
    disabled: false,
  },
)

const emit = defineEmits<{
  toss: [backs: number, coins: [boolean, boolean, boolean]]
  reset: []
}>()

interface CoinPhysics {
  x: number
  y: number
  z: number
  vz: number
  vx: number
  vy: number
  rotX: number
  rotY: number
  rotZ: number
  vRotX: number
  vRotY: number
  vRotZ: number
  isBack: boolean
  bounces: number
}

const coins = ref<CoinPhysics[]>([
  { x: -70, y: 0, z: 0, vz: 0, vx: 0, vy: 0, rotX: 0, rotY: 0, rotZ: -12, vRotX: 0, vRotY: 0, vRotZ: 0, isBack: false, bounces: 0 },
  { x: 0, y: -10, z: 0, vz: 0, vx: 0, vy: 0, rotX: 0, rotY: 0, rotZ: 8, vRotX: 0, vRotY: 0, vRotZ: 0, isBack: false, bounces: 0 },
  { x: 70, y: 5, z: 0, vz: 0, vx: 0, vy: 0, rotX: 0, rotY: 0, rotZ: 22, vRotX: 0, vRotY: 0, vRotZ: 0, isBack: false, bounces: 0 },
])

const isAirborne = ref(false)
let raf = 0

// 触摸/鼠标拖拽抛掷
const isDragging = ref(false)
let dragLastY = 0
let dragLastTime = 0
let dragSpeedY = 0

function tossCoins(speed = 18): void {
  if (isAirborne.value || props.disabled || (props.tosses?.length ?? 0) >= 6) return
  isAirborne.value = true
  sfx.coinClash(0.09)

  coins.value.forEach((c, i) => {
    c.z = 2
    c.vz = speed + (Math.random() - 0.5) * 4
    c.vx = (Math.random() - 0.5) * 3 + (i - 1) * 0.8
    c.vy = (Math.random() - 0.5) * 3
    c.vRotX = (Math.random() * 25 + 18) * (Math.random() < 0.5 ? 1 : -1)
    c.vRotY = (Math.random() * 25 + 18) * (Math.random() < 0.5 ? 1 : -1)
    c.vRotZ = (Math.random() * 10 - 5)
    c.bounces = 0
    // 最终正反随机决定
    c.isBack = Math.random() < 0.5
  })

  const gravity = 0.92

  function updatePhysics(): void {
    let allSettled = true

    coins.value.forEach((c) => {
      if (c.bounces < 3) {
        allSettled = false
        c.z += c.vz
        c.vz -= gravity

        c.x += c.vx
        c.y += c.vy
        c.rotX += c.vRotX
        c.rotY += c.vRotY
        c.rotZ += c.vRotZ

        // 触底弹跳
        if (c.z <= 0) {
          c.z = 0
          c.bounces++
          if (c.bounces === 1) {
            c.vz = -c.vz * 0.42
            sfx.coinClash(0.07)
          } else if (c.bounces === 2) {
            c.vz = -c.vz * 0.28
            sfx.coinClash(0.035)
          } else {
            c.vz = 0
            c.vx = 0
            c.vy = 0
            // 落定时将角度转为平整面 (0 或 180 度)
            c.rotX = c.isBack ? 180 : 0
            c.rotY = 0
          }
          c.vRotX *= 0.3
          c.vRotY *= 0.3
        }
      }
    })

    if (!allSettled) {
      raf = requestAnimationFrame(updatePhysics)
    } else {
      isAirborne.value = false
      const backs = coins.value.filter((c) => c.isBack).length
      const faces: [boolean, boolean, boolean] = [
        coins.value[0]!.isBack,
        coins.value[1]!.isBack,
        coins.value[2]!.isBack,
      ]
      emit('toss', backs, faces)
    }
  }

  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(updatePhysics)
}

function onPointerDown(e: PointerEvent): void {
  if (isAirborne.value || props.disabled || (props.tosses?.length ?? 0) >= 6) return
  isDragging.value = true
  dragLastY = e.clientY
  dragLastTime = performance.now()
  dragSpeedY = 0
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!isDragging.value) return
  const now = performance.now()
  const dt = Math.max(1, now - dragLastTime)
  const dy = e.clientY - dragLastY
  dragSpeedY = -dy / dt // 向上速度为正
  dragLastY = e.clientY
  dragLastTime = now
}

function onPointerUp(): void {
  if (!isDragging.value) return
  isDragging.value = false
  if (dragSpeedY > 0.4) {
    const power = Math.min(26, Math.max(14, dragSpeedY * 16))
    tossCoins(power)
  } else {
    // 速度不足则视为普通点击投掷
    tossCoins(18)
  }
}

function yaoName(backs: number): { name: string; type: string; isYang: boolean; isMoving: boolean } {
  switch (backs) {
    case 3: return { name: '老阳', type: '重 ⭘ 阳变阴', isYang: true, isMoving: true }
    case 2: return { name: '少阴', type: '拆 ⚋ 阴爻静', isYang: false, isMoving: false }
    case 1: return { name: '少阳', type: '单 ⚊ 阳爻静', isYang: true, isMoving: false }
    default: return { name: '老阴', type: '交 ✕ 阴变阳', isYang: false, isMoving: true }
  }
}

const POS_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="toss-bench" role="region" aria-label="案头金钱掷卜台">
    <!-- 顶部状态栏 -->
    <div class="bench-header">
      <div class="header-left">
        <span class="wood-seal">卜台</span>
        <b class="title-text">青铜金钱 · 抛掷掷卦</b>
      </div>
      <div class="header-right">
        <span class="count-pill">第 {{ Math.min(6, (tosses.length || 0) + 1) }} / 6 爻</span>
        <button
          v-if="(tosses.length || 0) > 0 && !isAirborne"
          class="ghost reset-btn"
          @click="emit('reset')"
        >重置</button>
      </div>
    </div>

    <div class="bench-body">
      <!-- 物理抛掷托盘案面 -->
      <div
        class="coin-felt-tray"
        :class="{ dragging: isDragging, airborne: isAirborne }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
      >
        <div class="tray-texture" aria-hidden="true"></div>

        <!-- 三枚铜钱 -->
        <div
          v-for="(c, i) in coins"
          :key="i"
          class="phys-coin-anchor"
          :style="{
            transform: `translate3d(${c.x}px, ${c.y - c.z * 1.8}px, 0)`,
          }"
        >
          <!-- 投影跟随高度缩放与模糊 -->
          <div
            class="coin-shadow"
            :style="{
              transform: `scale(${Math.max(0.3, 1 - c.z / 140)})`,
              opacity: `${Math.max(0.12, 0.45 - c.z / 220)}`,
            }"
            aria-hidden="true"
          ></div>

          <div
            class="phys-coin-mesh"
            :style="{
              transform: `rotateX(${c.rotX}deg) rotateY(${c.rotY}deg) rotateZ(${c.rotZ}deg)`,
            }"
          >
            <!-- 正面：字面（天机通宝） -->
            <div class="coin-face coin-front">
              <span class="hole"></span>
              <span class="mint mint-t">天</span>
              <span class="mint mint-b">宝</span>
              <span class="mint mint-l">机</span>
              <span class="mint mint-r">通</span>
            </div>
            <!-- 背面：满文/背纹 -->
            <div class="coin-face coin-back">
              <span class="hole"></span>
              <span class="mint mint-t mint-sm">满</span>
              <span class="mint mint-b mint-sm">泉</span>
              <span class="mint mint-l mint-sm">宝</span>
              <span class="mint mint-r mint-sm">文</span>
            </div>
          </div>
        </div>

        <div class="tray-action-hint">
          <span v-if="(tosses.length || 0) < 6">
            {{ isAirborne ? '铜钱在空中飞旋相击…' : '按住铜钱向上滑掷 · 亦可直接点击抛钱' }}
          </span>
          <span v-else class="done-hint">六爻俱定，已具卦象</span>
        </div>
      </div>

      <!-- 右侧/下侧：六爻生成进度塔 -->
      <div class="yao-ladder">
        <div class="ladder-title">爻位进象</div>
        <div class="ladder-slots">
          <!-- 自上而下展示 6 爻 (上爻到初爻) -->
          <div
            v-for="idx in 6"
            :key="idx"
            class="yao-slot"
            :class="{
              filled: 6 - idx < (tosses.length || 0),
              active: 6 - idx === (tosses.length || 0) && !isAirborne,
            }"
          >
            <span class="slot-pos">{{ POS_NAMES[6 - idx] }}</span>
            <div class="slot-line">
              <template v-if="6 - idx < (tosses.length || 0)">
                <div
                  class="yao-bar"
                  :class="{
                    yang: yaoName(tosses[6 - idx]!).isYang,
                    moving: yaoName(tosses[6 - idx]!).isMoving,
                  }"
                >
                  <template v-if="yaoName(tosses[6 - idx]!).isYang">
                    <span class="solid-line"></span>
                  </template>
                  <template v-else>
                    <span class="broken-line-l"></span>
                    <span class="broken-line-r"></span>
                  </template>
                </div>
                <span class="yao-label" :class="{ moving: yaoName(tosses[6 - idx]!).isMoving }">
                  {{ yaoName(tosses[6 - idx]!).name }}（{{ yaoName(tosses[6 - idx]!).type }}）
                </span>
              </template>
              <template v-else>
                <span class="empty-line">待掷</span>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部触发条 -->
    <div class="bench-footer">
      <button
        class="primary cast-action-btn"
        :disabled="isAirborne || disabled || (tosses.length || 0) >= 6"
        @click="tossCoins(18)"
      >
        <span class="btn-glyph">☯</span>
        {{ (tosses.length || 0) >= 6 ? '六爻已成' : isAirborne ? '抛掷中…' : `掷第 ${Math.min(6, (tosses.length || 0) + 1)} 爻` }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.toss-bench {
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  box-shadow: inset 0 0 0 1px var(--panel-2);
  margin-bottom: var(--sp-4);
  padding: var(--sp-3);
}

.bench-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--sp-2);
  border-bottom: var(--rule-hair) solid var(--line);
  margin-bottom: var(--sp-3);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.wood-seal {
  font-family: var(--display);
  font-size: var(--fs-note);
  background: var(--gold);
  color: var(--on-accent);
  padding: 1px 6px;
  border-radius: var(--r-sm);
  font-weight: 700;
}

.title-text {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.count-pill {
  font-size: var(--fs-note);
  color: var(--dim);
  background: var(--panel-2);
  padding: 2px 8px;
  border: var(--rule-hair) solid var(--line);
}

.reset-btn {
  font-size: var(--fs-note);
  padding: 2px 8px;
  color: var(--dim);
}

/* 主容器：左托盘 + 右爻阶 */
.bench-body {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: var(--sp-3);
  align-items: stretch;
}

/* ---- 物理托盘案台 ---- */
.coin-felt-tray {
  position: relative;
  background: color-mix(in srgb, var(--panel-2) 92%, #2d241e);
  border: var(--rule-mid) solid #4a3828;
  box-shadow: inset 0 0 16px rgba(0, 0, 0, 0.25), 0 4px 10px rgba(0, 0, 0, 0.1);
  min-height: 220px;
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: hidden;
  cursor: grab;
  user-select: none;
  touch-action: none;
  perspective: 700px;
}
.coin-felt-tray:active {
  cursor: grabbing;
}

.tray-texture {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
  background-size: 14px 14px;
  pointer-events: none;
}

.tray-action-hint {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--fs-note);
  color: var(--dim);
  white-space: nowrap;
  pointer-events: none;
}
.done-hint {
  color: var(--gold);
  font-weight: 500;
}

/* ---- 青铜钱币 3D 造型 ---- */
.phys-coin-anchor {
  position: absolute;
  width: 58px;
  height: 58px;
  pointer-events: none;
}

.coin-shadow {
  position: absolute;
  width: 54px;
  height: 18px;
  left: 2px;
  bottom: -10px;
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.6) 0%, transparent 75%);
  border-radius: 50%;
  pointer-events: none;
}

.phys-coin-mesh {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.05s linear;
}

.coin-face {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  backface-visibility: hidden;
  border: 3px solid #7d6b47;
  background: radial-gradient(circle, #bfa674 0%, #8c764e 65%, #594a2e 100%);
  box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.3);
  display: flex;
  justify-content: center;
  align-items: center;
}

.coin-back {
  transform: rotateY(180deg);
  background: radial-gradient(circle, #af9865 0%, #7d6842 65%, #4e3f26 100%);
}

.hole {
  width: 17px;
  height: 17px;
  background: #251c14;
  border: 1.5px solid #4a3a25;
  box-shadow: inset 0 0 3px rgba(0, 0, 0, 0.8);
}

.mint {
  position: absolute;
  font-family: var(--display);
  font-size: 11px;
  font-weight: 700;
  color: #2b2014;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.2);
}
.mint-t { top: 2px; }
.mint-b { bottom: 2px; }
.mint-l { left: 4px; }
.mint-r { right: 4px; }
.mint-sm { font-size: 9px; opacity: 0.85; }

/* ---- 右侧：爻阶进展 ---- */
.yao-ladder {
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: var(--sp-2) var(--sp-3);
  display: flex;
  flex-direction: column;
}

.ladder-title {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--dim);
  border-bottom: var(--rule-hair) solid var(--line);
  padding-bottom: 4px;
  margin-bottom: 6px;
}

.ladder-slots {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  justify-content: space-between;
}

.yao-slot {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 3px 6px;
  border-radius: var(--r-sm);
  background: var(--panel);
  border: var(--rule-hair) solid transparent;
  transition: all var(--dur-fast) var(--ease-out);
}
.yao-slot.active {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
}
.yao-slot.filled {
  border-color: var(--line);
}

.slot-pos {
  font-family: var(--display);
  font-size: var(--fs-note);
  color: var(--dim);
  width: 2.4em;
}

.slot-line {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex: 1;
}

.empty-line {
  font-size: var(--fs-note);
  color: var(--dim);
  opacity: 0.5;
}

.yao-bar {
  display: flex;
  align-items: center;
  width: 62px;
  height: 8px;
}
.solid-line {
  width: 100%;
  height: 6px;
  background: var(--fg);
  border-radius: 1px;
}
.broken-line-l, .broken-line-r {
  width: 27px;
  height: 6px;
  background: var(--fg);
  border-radius: 1px;
}
.broken-line-l { margin-right: auto; }

.yao-bar.moving .solid-line,
.yao-bar.moving .broken-line-l,
.yao-bar.moving .broken-line-r {
  background: var(--gold);
}

.yao-label {
  font-size: var(--fs-note);
  color: var(--fg);
}
.yao-label.moving {
  color: var(--gold);
  font-weight: 500;
}

.bench-footer {
  margin-top: var(--sp-3);
  display: flex;
  justify-content: center;
}

.cast-action-btn {
  padding: 8px 32px;
  font-size: var(--fs-sub);
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
}

@media (max-width: 640px) {
  .bench-body {
    grid-template-columns: 1fr;
  }
  .coin-felt-tray {
    min-height: 190px;
  }
}
</style>
