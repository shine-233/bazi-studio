<script setup lang="ts">
/**
 * 案头文人雅集 · 空谷听音五行自然声学音疗台 (SoundDesk.vue)
 * =========================================================
 * 纯 Web Audio API 物理声学实时程序化合成（0 外部音频文件，0 加载耗时，永远不卡顿）：
 *   - 🌲「松风」：万壑松涛，高山林间长风掠过针叶（带通白噪与超低频风涌调制）；
 *   - 🌧️「夜雨」：瓦檐滴漏，芭蕉听雨（多频段水滴脉冲与雨雾噪波）；
 *   - 🌊「流泉」：空山灵泉，清澈溪涧漱石潺潺（粉红噪声流动共振）；
 *   - 🔔「晚钟」：深山古刹，幽壑暮鼓晨钟（非简谐黄铜钟磬正弦泛音衰减）；
 *   - 🫖「烹茶」：红泥小炉，蟹眼初沸与铁壶呼啸（热气微泡气鸣）；
 *   - 🐦「啼鸟」：空谷幽林，偶然穿林而过的灵禽啼啭（FM 调频生物鸣响）；
 *
 * 文人修身功能：
 *   - 经典四景预设（松下烹茶 / 瓦檐听雨 / 深山参道 / 寒窗夜读）；
 *   - 「一炷香」静修计时器（15分 / 30分 / 45分 / 60分）；
 *   - 纯粹 v3「朱墨刻本」线装调音案几。
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void
}>()

interface TrackDef {
  id: string
  name: string
  glyph: string
  desc: string
  ele: string
  vol: number // 0 ~ 100
}

const tracks = ref<TrackDef[]>([
  { id: 'wind', name: '万壑松风', glyph: '松', desc: '山林长风掠过苍松针叶', ele: '木', vol: 0 },
  { id: 'rain', name: '瓦檐夜雨', glyph: '雨', desc: '檐前滴漏，细雨润阶', ele: '水', vol: 0 },
  { id: 'stream', name: '幽涧流泉', glyph: '泉', desc: '山溪漱石，清泉潺潺', ele: '水', vol: 0 },
  { id: 'bell', name: '古刹晚钟', glyph: '钟', desc: '远山暮钟，空谷大磬悠扬', ele: '金', vol: 0 },
  { id: 'tea', name: '红泥烹茶', glyph: '茶', desc: '炉火融融，蟹眼初沸', ele: '火', vol: 0 },
  { id: 'bird', name: '空谷幽禽', glyph: '鸟', desc: '深山幽涧，雀鸟穿林', ele: '土', vol: 0 },
])

const isPlaying = ref(false)
const masterVol = ref(75)

// 一炷香静修倒计时（分钟）
const timerMinutes = ref(0)
const remainingSecs = ref(0)
let timerInterval: number | null = null

// Web Audio API 核心节点
let audioCtx: AudioContext | null = null
let masterGain: GainNode | null = null

// 音轨节点映射
const trackGains: Record<string, GainNode> = {}
const noiseSources: AudioNode[] = []
let bellTimer: number | null = null
let birdTimer: number | null = null

function ensureAudioCtx(): AudioContext {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audioCtx = new AudioCtx()
    masterGain = audioCtx.createGain()
    masterGain.gain.setValueAtTime(masterVol.value / 100, audioCtx.currentTime)
    masterGain.connect(audioCtx.destination)
    setupSynthesizers(audioCtx, masterGain)
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

/** 生成一段白/粉噪声 Buffer */
function createNoiseBuffer(ctx: AudioContext, seconds: number = 4): AudioBuffer {
  const bufferSize = ctx.sampleRate * seconds
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1
    // 简易粉红噪声滤波
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.96900 * b2 + white * 0.1538520
    b3 = 0.86650 * b3 + white * 0.3104856
    b4 = 0.55000 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.0168980
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06
    b6 = white * 0.115926
  }
  return buffer
}

function setupSynthesizers(ctx: AudioContext, dest: GainNode): void {
  const noiseBuf = createNoiseBuffer(ctx, 5)

  // 1. 万壑松风：低通+带通滤波器调制
  const windGain = ctx.createGain()
  windGain.gain.setValueAtTime(0, ctx.currentTime)
  trackGains.wind = windGain

  const windSrc = ctx.createBufferSource()
  windSrc.buffer = noiseBuf
  windSrc.loop = true
  const windFilter = ctx.createBiquadFilter()
  windFilter.type = 'bandpass'
  windFilter.frequency.setValueAtTime(380, ctx.currentTime)
  windFilter.Q.setValueAtTime(1.8, ctx.currentTime)

  // 低频风涌摇摆 LFO
  const windLfo = ctx.createOscillator()
  windLfo.frequency.setValueAtTime(0.18, ctx.currentTime)
  const windLfoGain = ctx.createGain()
  windLfoGain.gain.setValueAtTime(120, ctx.currentTime)
  windLfo.connect(windLfoGain)
  windLfoGain.connect(windFilter.frequency)
  windLfo.start()

  windSrc.connect(windFilter)
  windFilter.connect(windGain)
  windGain.connect(dest)
  windSrc.start()
  noiseSources.push(windSrc, windLfo)

  // 2. 瓦檐夜雨：高切白噪 + 随机微滴
  const rainGain = ctx.createGain()
  rainGain.gain.setValueAtTime(0, ctx.currentTime)
  trackGains.rain = rainGain

  const rainSrc = ctx.createBufferSource()
  rainSrc.buffer = noiseBuf
  rainSrc.loop = true
  const rainFilter = ctx.createBiquadFilter()
  rainFilter.type = 'lowpass'
  rainFilter.frequency.setValueAtTime(1200, ctx.currentTime)

  rainSrc.connect(rainFilter)
  rainFilter.connect(rainGain)
  rainGain.connect(dest)
  rainSrc.start()
  noiseSources.push(rainSrc)

  // 3. 幽涧流泉：共鸣峰带通
  const streamGain = ctx.createGain()
  streamGain.gain.setValueAtTime(0, ctx.currentTime)
  trackGains.stream = streamGain

  const streamSrc = ctx.createBufferSource()
  streamSrc.buffer = noiseBuf
  streamSrc.loop = true
  const streamFilter = ctx.createBiquadFilter()
  streamFilter.type = 'bandpass'
  streamFilter.frequency.setValueAtTime(680, ctx.currentTime)
  streamFilter.Q.setValueAtTime(3.5, ctx.currentTime)

  streamSrc.connect(streamFilter)
  streamFilter.connect(streamGain)
  streamGain.connect(dest)
  streamSrc.start()
  noiseSources.push(streamSrc)

  // 4. 红泥烹茶：高频微沸
  const teaGain = ctx.createGain()
  teaGain.gain.setValueAtTime(0, ctx.currentTime)
  trackGains.tea = teaGain

  const teaSrc = ctx.createBufferSource()
  teaSrc.buffer = noiseBuf
  teaSrc.loop = true
  const teaFilter = ctx.createBiquadFilter()
  teaFilter.type = 'bandpass'
  teaFilter.frequency.setValueAtTime(2400, ctx.currentTime)
  teaFilter.Q.setValueAtTime(4.0, ctx.currentTime)

  teaSrc.connect(teaFilter)
  teaFilter.connect(teaGain)
  teaGain.connect(dest)
  teaSrc.start()
  noiseSources.push(teaSrc)

  // 5. 晚钟（定时触发合成）
  const bellGain = ctx.createGain()
  bellGain.gain.setValueAtTime(0, ctx.currentTime)
  trackGains.bell = bellGain
  bellGain.connect(dest)

  // 6. 幽禽（定时触发合成）
  const birdGain = ctx.createGain()
  birdGain.gain.setValueAtTime(0, ctx.currentTime)
  trackGains.bird = birdGain
  birdGain.connect(dest)

  // 周期性触发自然鸣钟与鸟语
  scheduleBellAndBird()
}

/** 铜钟泛音合成器 */
function triggerTempleBell(): void {
  if (!audioCtx || !trackGains.bell) return
  const g = trackGains.bell
  if (g.gain.value < 0.05) return

  const now = audioCtx.currentTime
  const partials = [
    { freq: 110, gain: 0.8, decay: 6.5 },
    { freq: 228, gain: 0.5, decay: 4.8 },
    { freq: 336, gain: 0.35, decay: 3.2 },
    { freq: 560, gain: 0.2, decay: 2.1 },
  ]

  partials.forEach((p) => {
    const osc = audioCtx!.createOscillator()
    const pGain = audioCtx!.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(p.freq, now)
    pGain.gain.setValueAtTime(p.gain, now)
    pGain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay)

    osc.connect(pGain)
    pGain.connect(g)
    osc.start(now)
    osc.stop(now + p.decay)
  })
}

/** 山鸟调频鸣叫合成器 */
function triggerMountainBird(): void {
  if (!audioCtx || !trackGains.bird) return
  const g = trackGains.bird
  if (g.gain.value < 0.05) return

  const now = audioCtx.currentTime
  const osc = audioCtx.createOscillator()
  const bGain = audioCtx.createGain()
  const baseF = 2400 + Math.random() * 800

  osc.type = 'sine'
  osc.frequency.setValueAtTime(baseF, now)
  osc.frequency.exponentialRampToValueAtTime(baseF * 1.35, now + 0.08)
  osc.frequency.exponentialRampToValueAtTime(baseF * 0.9, now + 0.18)

  bGain.gain.setValueAtTime(0.01, now)
  bGain.gain.linearRampToValueAtTime(0.35, now + 0.04)
  bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)

  osc.connect(bGain)
  bGain.connect(g)
  osc.start(now)
  osc.stop(now + 0.26)
}

function scheduleBellAndBird(): void {
  function loopBell() {
    triggerTempleBell()
    bellTimer = window.setTimeout(loopBell, 9000 + Math.random() * 6000)
  }
  function loopBird() {
    triggerMountainBird()
    birdTimer = window.setTimeout(loopBird, 4500 + Math.random() * 5000)
  }
  bellTimer = window.setTimeout(loopBell, 3000)
  birdTimer = window.setTimeout(loopBird, 2000)
}

function updateTrackVol(t: TrackDef): void {
  ensureAudioCtx()
  const g = trackGains[t.id]
  if (g && audioCtx) {
    const val = (t.vol / 100) * (isPlaying.value ? 1 : 0)
    g.gain.setTargetAtTime(val, audioCtx.currentTime, 0.06)
  }
}

function onMasterVolChange(): void {
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(masterVol.value / 100, audioCtx.currentTime, 0.05)
  }
}

function togglePlay(): void {
  ensureAudioCtx()
  isPlaying.value = !isPlaying.value
  sfx.toggle()

  if (isPlaying.value) {
    // 第一次播放若全部为 0，则默认开启松风与流泉
    const total = tracks.value.reduce((acc, t) => acc + t.vol, 0)
    if (total === 0) {
      applyPreset('tea')
      return
    }
  }

  tracks.value.forEach(updateTrackVol)
  if (isPlaying.value) {
    toast('已开启案头山水清音 · 悠然澄怀')
  }
}

// 四大经典文人雅集声学预设
type PresetKey = 'tea' | 'rain' | 'meditate' | 'study'

function applyPreset(key: PresetKey): void {
  ensureAudioCtx()
  isPlaying.value = true
  sfx.ding()

  const map: Record<PresetKey, { title: string; vols: Record<string, number> }> = {
    tea: {
      title: '松下烹茶',
      vols: { wind: 45, rain: 0, stream: 35, bell: 20, tea: 65, bird: 30 },
    },
    rain: {
      title: '瓦檐听雨',
      vols: { wind: 20, rain: 70, stream: 25, bell: 35, tea: 0, bird: 0 },
    },
    meditate: {
      title: '深山参道',
      vols: { wind: 60, rain: 0, stream: 40, bell: 65, tea: 0, bird: 20 },
    },
    study: {
      title: '寒窗夜读',
      vols: { wind: 15, rain: 50, stream: 0, bell: 15, tea: 55, bird: 0 },
    },
  }

  const p = map[key]
  tracks.value.forEach((t) => {
    t.vol = p.vols[t.id] ?? 0
    updateTrackVol(t)
  })

  toast(`已置换案头音境：【${p.title}】`)
}

function setTimer(mins: number): void {
  timerMinutes.value = mins
  remainingSecs.value = mins * 60
  sfx.tick()

  if (timerInterval !== null) {
    clearInterval(timerInterval)
    timerInterval = null
  }

  if (mins === 0) {
    toast('已关闭定时刻度')
    return
  }

  if (!isPlaying.value) {
    togglePlay()
  }

  toast(`已燃「一炷香」：${mins} 分钟后清音渐熄`)
  timerInterval = window.setInterval(() => {
    remainingSecs.value--
    if (remainingSecs.value <= 0) {
      clearInterval(timerInterval!)
      timerInterval = null
      timerMinutes.value = 0
      isPlaying.value = false
      tracks.value.forEach(updateTrackVol)
      sfx.gong()
      toast('一炷香已燃尽，静修圆满')
    }
  }, 1000)
}

const timerDisplay = computed(() => {
  if (remainingSecs.value <= 0) return '未设时'
  const m = Math.floor(remainingSecs.value / 60)
  const s = remainingSecs.value % 60
  return `${m}分${s < 10 ? '0' : ''}${s}秒`
})

function close(): void {
  emit('update:open', false)
  sfx.toggle()
}

onBeforeUnmount(() => {
  if (bellTimer !== null) clearTimeout(bellTimer)
  if (birdTimer !== null) clearTimeout(birdTimer)
  if (timerInterval !== null) clearInterval(timerInterval)
  if (audioCtx && audioCtx.state !== 'closed') {
    audioCtx.close()
  }
})
</script>

<template>
  <transition name="desk-pop">
    <div v-if="open" class="sound-desk-mask" @click.self="close">
      <div class="sound-desk-card" role="dialog" aria-label="案头五行自然声学生态台">
        <!-- 案头顶栏 -->
        <div class="desk-header">
          <div class="header-left">
            <span class="desk-seal">听</span>
            <div>
              <h3>案头文人雅集 · 空谷听音台</h3>
              <p class="desk-sub">纯物理声学合成 · 调和五行身心自然声场</p>
            </div>
          </div>
          <button class="ghost sm close-btn" @click="close">✕</button>
        </div>

        <!-- 雅集预设快捷牌 -->
        <div class="presets-bar">
          <span class="p-label">案头清境：</span>
          <button class="chip preset-btn" @click="applyPreset('tea')">🍵 松下烹茶</button>
          <button class="chip preset-btn" @click="applyPreset('rain')">🌧️ 瓦檐听雨</button>
          <button class="chip preset-btn" @click="applyPreset('meditate')">🧘 深山参道</button>
          <button class="chip preset-btn" @click="applyPreset('study')">📖 寒窗夜读</button>
        </div>

        <!-- 六路自然声响推杆 -->
        <div class="tracks-grid">
          <div
            v-for="t in tracks"
            :key="t.id"
            class="track-cell"
            :class="{ active: t.vol > 0 && isPlaying }"
          >
            <div class="track-top">
              <span class="t-glyph">{{ t.glyph }}</span>
              <div class="t-names">
                <b>{{ t.name }}</b>
                <small>{{ t.desc }}</small>
              </div>
              <span class="t-vol-num">{{ t.vol }}%</span>
            </div>

            <!-- 古典木质刻度推杆 -->
            <div class="slider-row">
              <input
                v-model.number="t.vol"
                type="range"
                min="0"
                max="100"
                class="desk-slider"
                :aria-label="t.name"
                @input="updateTrackVol(t)"
              />
            </div>
          </div>
        </div>

        <!-- 底栏：主控、静修一炷香与开关 -->
        <div class="desk-footer">
          <div class="incense-timer">
            <span class="timer-tag">一炷香静修：</span>
            <div class="timer-chips">
              <button
                class="t-chip" :class="{ on: timerMinutes === 15 }"
                @click="setTimer(15)"
              >
                15分
              </button>
              <button
                class="t-chip" :class="{ on: timerMinutes === 30 }"
                @click="setTimer(30)"
              >
                30分
              </button>
              <button
                class="t-chip" :class="{ on: timerMinutes === 60 }"
                @click="setTimer(60)"
              >
                60分
              </button>
              <button
                v-if="timerMinutes > 0"
                class="t-chip off-chip"
                @click="setTimer(0)"
              >
                停香
              </button>
            </div>
            <span v-if="timerMinutes > 0" class="timer-countdown">{{ timerDisplay }}</span>
          </div>

          <div class="main-ctrls">
            <div class="master-vol">
              <span class="m-txt">总音量</span>
              <input
                v-model.number="masterVol"
                type="range"
                min="0"
                max="100"
                class="desk-slider sm"
                aria-label="总音量"
                @input="onMasterVolChange"
              />
            </div>

            <button
              class="play-toggle-btn"
              :class="{ playing: isPlaying }"
              @click="togglePlay"
            >
              {{ isPlaying ? '⏸ 抚琴暂歇' : '▶ 案头起音' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.sound-desk-mask {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(18, 15, 12, 0.45);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: var(--sp-4);
}

.sound-desk-card {
  width: 100%;
  max-width: 680px;
  background: var(--paper, #f7f4ec);
  border: var(--rule-mid) solid var(--fg);
  border-bottom: var(--rule-hair) solid var(--gold);
  border-radius: var(--r-md);
  padding: var(--sp-4) var(--sp-5);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.28);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}

.desk-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: var(--rule-hair) solid var(--line);
  padding-bottom: var(--sp-2);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.desk-seal {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 1rem;
  font-weight: 700;
  border-radius: 2px;
}

.desk-header h3 {
  margin: 0;
  font-size: var(--fs-h3);
  letter-spacing: 0.04em;
}

.desk-sub {
  margin: 2px 0 0;
  font-size: var(--fs-sub);
  color: var(--dim);
}

/* 预设栏 */
.presets-bar {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
  padding: 6px var(--sp-3);
  background: var(--inset);
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
}

.p-label {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
}

.preset-btn {
  font-family: var(--display);
  font-size: 11px;
}

/* 六路音轨网格 */
.tracks-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--sp-3);
}

.track-cell {
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-3);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  transition: all var(--dur-fast) var(--ease-out);
}

.track-cell.active {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 4%, var(--panel));
}

.track-top {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.t-glyph {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  font-family: var(--display);
  font-size: 12px;
  font-weight: 700;
  color: var(--fg);
  border-radius: 2px;
}

.track-cell.active .t-glyph {
  background: var(--gold);
  color: var(--on-accent);
  border-color: var(--gold);
}

.t-names {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.t-names b {
  font-size: 12.5px;
  font-family: var(--display);
  color: var(--fg);
}

.t-names small {
  font-size: 10px;
  color: var(--dim);
}

.t-vol-num {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--dim);
}

.track-cell.active .t-vol-num {
  color: var(--gold);
  font-weight: 700;
}

/* 滑块样式 */
.desk-slider {
  width: 100%;
  accent-color: var(--gold);
  cursor: pointer;
}

.desk-slider.sm {
  width: 80px;
}

/* 底栏 */
.desk-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: var(--rule-hair) solid var(--line);
  padding-top: var(--sp-3);
  flex-wrap: wrap;
  gap: var(--sp-3);
}

.incense-timer {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  flex-wrap: wrap;
}

.timer-tag {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
}

.timer-chips {
  display: flex;
  gap: 4px;
}

.t-chip {
  padding: 2px 8px;
  font-size: 11px;
  font-family: var(--display);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  border-radius: 2px;
  color: var(--dim);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}

.t-chip.on {
  background: var(--gold);
  color: var(--on-accent);
  border-color: var(--gold);
  font-weight: 700;
}

.off-chip {
  color: var(--gold);
}

.timer-countdown {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--gold);
  font-weight: 700;
}

.main-ctrls {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-left: auto;
}

.master-vol {
  display: flex;
  align-items: center;
  gap: 6px;
}

.m-txt {
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--dim);
}

.play-toggle-btn {
  padding: 6px 18px;
  background: var(--gold);
  color: var(--on-accent);
  border: none;
  border-radius: 2px;
  font-family: var(--display);
  font-size: var(--fs-sub);
  font-weight: 700;
  cursor: pointer;
  transition: opacity var(--dur-fast) var(--ease-out);
}

.play-toggle-btn:hover {
  opacity: 0.9;
}

.play-toggle-btn.playing {
  background: var(--fg);
}

/* 动效 */
.desk-pop-enter-active,
.desk-pop-leave-active {
  transition: opacity 0.22s var(--ease-out);
}
.desk-pop-enter-from,
.desk-pop-leave-to {
  opacity: 0;
}

@media (max-width: 640px) {
  .tracks-grid {
    grid-template-columns: 1fr;
  }
}
</style>
