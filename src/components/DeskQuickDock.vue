<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { isSoundOn, sfx, toggleSound } from '../lib/sfx'

const emit = defineEmits<{
  (e: 'open-seal'): void
  (e: 'open-sound'): void
  (e: 'toggle-physics'): void
  (e: 'open-cheatsheet'): void
}>()

const isExpanded = ref(false)
const soundActive = ref(isSoundOn())
const isAudioPulsing = ref(false)

function onToggleSound(): void {
  soundActive.value = toggleSound()
  if (soundActive.value) {
    pulseAudio()
  }
}

function pulseAudio(): void {
  isAudioPulsing.value = true
  setTimeout(() => {
    isAudioPulsing.value = false
  }, 450)
}

function toggleExpand(): void {
  isExpanded.value = !isExpanded.value
  sfx.toggle()
}

function triggerBrush(): void {
  sfx.blip()
  window.dispatchEvent(new CustomEvent('toggle-vermilion-brush'))
}

function triggerSeal(): void {
  sfx.toggle()
  emit('open-seal')
}

function triggerSoundDesk(): void {
  sfx.toggle()
  emit('open-sound')
}

function triggerInkTrail(): void {
  sfx.blip()
  window.dispatchEvent(new CustomEvent('toggle-ink-trail'))
}

function triggerWeather(): void {
  sfx.toggle()
  window.dispatchEvent(new CustomEvent('toggle-seasonal-atmosphere'))
}

function triggerPhysics(): void {
  sfx.toggle()
  emit('toggle-physics')
}

function triggerCheatSheet(): void {
  sfx.flip()
  emit('open-cheatsheet')
}

// 监听全局音效
function handleGlobalAudioPulse(): void {
  pulseAudio()
}

onMounted(() => {
  window.addEventListener('sfx-played', handleGlobalAudioPulse)
})

onBeforeUnmount(() => {
  window.removeEventListener('sfx-played', handleGlobalAudioPulse)
})
</script>

<template>
  <div class="desk-quick-dock" :class="{ expanded: isExpanded }">
    <!-- 展开后的神机工具栏 -->
    <transition name="dock-pop">
      <div v-if="isExpanded" class="dock-panel" role="toolbar" aria-label="案头神机快捷栏">
        <div class="dock-panel-header">
          <span class="dph-tag">案头雅具</span>
          <span class="dph-sub">随手唤起</span>
        </div>

        <div class="dock-items">
          <!-- 1. 案头朱批 -->
          <button
            class="dock-item-btn"
            title="案头朱批 (快捷键 B)"
            @click="triggerBrush"
          >
            <span class="btn-glyph">🖌️</span>
            <span class="btn-text">朱批</span>
            <kbd class="btn-key">B</kbd>
          </button>

          <!-- 2. 金石治印 -->
          <button
            class="dock-item-btn"
            title="金石治印 (快捷键 S)"
            @click="triggerSeal"
          >
            <span class="btn-glyph">🪨</span>
            <span class="btn-text">治印</span>
            <kbd class="btn-key">S</kbd>
          </button>

          <!-- 3. 空谷听音 -->
          <button
            class="dock-item-btn"
            title="空谷雅乐 (快捷键 A)"
            @click="triggerSoundDesk"
          >
            <span class="btn-glyph">🎵</span>
            <span class="btn-text">雅乐</span>
            <kbd class="btn-key">A</kbd>
          </button>

          <!-- 4. 毫端生烟 -->
          <button
            class="dock-item-btn"
            title="毫端生烟 (快捷键 C)"
            @click="triggerInkTrail"
          >
            <span class="btn-glyph">💨</span>
            <span class="btn-text">生烟</span>
            <kbd class="btn-key">C</kbd>
          </button>

          <!-- 5. 四时风物 -->
          <button
            class="dock-item-btn"
            title="四时风物节气 (快捷键 W)"
            @click="triggerWeather"
          >
            <span class="btn-glyph">🌸</span>
            <span class="btn-text">风物</span>
            <kbd class="btn-key">W</kbd>
          </button>

          <!-- 6. 案头雅玩刚体沙盒 -->
          <button
            class="dock-item-btn"
            title="案头雅玩沙盒 (快捷键 G)"
            @click="triggerPhysics"
          >
            <span class="btn-glyph">🎲</span>
            <span class="btn-text">雅玩</span>
            <kbd class="btn-key">G</kbd>
          </button>

          <!-- 7. 案头秘笈 -->
          <button
            class="dock-item-btn"
            title="案头秘笈全览 (快捷键 ?)"
            @click="triggerCheatSheet"
          >
            <span class="btn-glyph">📜</span>
            <span class="btn-text">秘笈</span>
            <kbd class="btn-key">?</kbd>
          </button>

          <!-- 8. 物性声音开关 -->
          <button
            class="dock-item-btn sound-btn"
            :class="{ active: soundActive, pulsing: isAudioPulsing }"
            :title="soundActive ? '点击静音' : '开启案头物性音效'"
            @click="onToggleSound"
          >
            <span class="btn-glyph">{{ soundActive ? '🔊' : '🔇' }}</span>
            <span class="btn-text">{{ soundActive ? '有声' : '静音' }}</span>
          </button>
        </div>
      </div>
    </transition>

    <!-- 悬浮主召唤按钮 -->
    <button
      class="dock-trigger-btn"
      :class="{ open: isExpanded, pulsing: isAudioPulsing && soundActive }"
      :title="isExpanded ? '收起案头神机浮岛' : '展开案头神机浮岛 (随时调用全套案台)'"
      @click="toggleExpand"
    >
      <div class="trigger-inner">
        <span class="trigger-icon">{{ isExpanded ? '✕' : '❖' }}</span>
        <span class="trigger-label">{{ isExpanded ? '收起' : '案头' }}</span>
      </div>
      <!-- 呼吸声学涟漪指示环 -->
      <span v-if="soundActive" class="sound-ripple-indicator"></span>
    </button>
  </div>
</template>

<style scoped>
.desk-quick-dock {
  position: fixed;
  right: 1.5rem;
  bottom: 1.8rem;
  z-index: 85;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  pointer-events: none;
  user-select: none;
}

.desk-quick-dock > * {
  pointer-events: auto;
}

/* 主召唤按钮（仿宋代朱砂印章与铜铃） */
.dock-trigger-btn {
  position: relative;
  width: 50px;
  height: 50px;
  border-radius: 8px;
  border: 1.5px solid rgba(184, 59, 46, 0.4);
  background: #201915;
  color: #eedcc5;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s cubic-bezier(0.2, 0.8, 0.3, 1);
  outline: none;
}

.dock-trigger-btn:hover {
  transform: translateY(-2px);
  border-color: #b83b2e;
  box-shadow: 0 6px 20px rgba(184, 59, 46, 0.35);
  background: #2a201a;
}

.dock-trigger-btn.open {
  background: #b83b2e;
  border-color: #ff6655;
  color: #fff;
  transform: rotate(90deg);
}

.trigger-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1;
  gap: 2px;
}

.trigger-icon {
  font-size: 1.1rem;
}

.trigger-label {
  font-family: "STKaiti", "KaiTi", serif;
  font-size: 0.72rem;
  letter-spacing: 0.05em;
}

/* 声音微澜指示环 */
.sound-ripple-indicator {
  position: absolute;
  inset: -3px;
  border-radius: 11px;
  border: 1px solid rgba(220, 150, 90, 0.4);
  pointer-events: none;
  opacity: 0.6;
}

.dock-trigger-btn.pulsing .sound-ripple-indicator {
  animation: audioRipple 0.5s ease-out forwards;
}

@keyframes audioRipple {
  0% {
    inset: -2px;
    opacity: 0.8;
    border-color: #e5bf7d;
  }
  100% {
    inset: -10px;
    opacity: 0;
    border-color: transparent;
  }
}

/* 展开工具面板 */
.dock-panel {
  margin-bottom: 0.75rem;
  background: rgba(28, 23, 19, 0.94);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(160, 130, 95, 0.35);
  border-radius: 8px;
  padding: 0.75rem 0.65rem;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 170px;
}

.dock-panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 0.3rem 0.4rem;
  border-bottom: 1px solid rgba(140, 115, 85, 0.2);
}

.dph-tag {
  font-family: "STKaiti", "KaiTi", serif;
  font-size: 0.85rem;
  font-weight: 700;
  color: #eedcc5;
}

.dph-sub {
  font-size: 0.72rem;
  color: #8c7d6f;
}

.dock-items {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.dock-item-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.6rem;
  border-radius: 4px;
  background: transparent;
  border: 1px solid transparent;
  color: #d8c8b4;
  font-family: inherit;
  font-size: 0.88rem;
  cursor: pointer;
  transition: all 0.18s ease;
  text-align: left;
}

.dock-item-btn:hover {
  background: rgba(184, 59, 46, 0.2);
  border-color: rgba(184, 59, 46, 0.4);
  color: #fff;
}

.btn-glyph {
  font-size: 1rem;
  width: 20px;
  display: inline-block;
  text-align: center;
}

.btn-text {
  flex: 1;
  font-family: "STSong", "SimSun", serif;
}

.btn-key {
  font-family: monospace;
  font-size: 0.68rem;
  padding: 0.1rem 0.3rem;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(140, 115, 85, 0.35);
  border-radius: 3px;
  color: #a8947e;
}

.dock-item-btn.sound-btn.active {
  color: #e5bf7d;
}

/* 动效 */
.dock-pop-enter-active,
.dock-pop-leave-active {
  transition: all 0.22s cubic-bezier(0.2, 0.8, 0.3, 1);
}

.dock-pop-enter-from,
.dock-pop-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.95);
}
</style>
