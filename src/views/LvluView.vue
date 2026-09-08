<script setup lang="ts">
/**
 * 明代朱载堉十二平均律 · 律管吹灰与隔八相生神机台 (LvlüView.vue)
 * =================================================================
 * 严格遵照 v3「朱墨刻本」古典视觉美学与明万历《律学新说》、沈括《梦溪笔谈》乐律考释。
 *
 * 核心物理与交互系统：
 * 1. 黄花梨案头十二律管架：十二律管严格依物理管长递减（黄钟九寸，以 2^(1/12) 递减）
 * 2. 古代密室「吹灰候气」微物理：点击或调换节气，管内共鸣喷射极轻柔的白葭莩之灰涡流粒子
 * 3. 双律双规深度比对：朱载堉新法密率 (12-TET) vs 先秦三分损益五度相生律
 * 4. 三分损益狼音 (Wolf Tone) 拍频实听：聆听第十二次生律无法闭合产生的 23.46 音分刺耳拍频
 * 5. 管内空气柱驻波与声学节点动态可视化：动态计算波长与波腹/波节
 * 6. 朱载堉八十一档大算盘开方演算：展示开十二次方根至 25 位小数的数学奇迹
 * 7. 纯 Web Audio 加法合成：纯净竹管空气柱谐波组、唇息微风噪与双耳微拍频
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// === 律制系统模式 ===
type TemperamentMode = 'equal' | 'pythagorean'
const currentMode = ref<TemperamentMode>('equal')

// === 十二律管定义 ===
interface PitchPipe {
  index: number
  name: string
  alias: string
  note: string
  freqEqual: number // 十二平均律频率
  freqPyth: number // 三分损益律频率
  centDiff: number // 音分偏差 (cents)
  branch: string // 十二地支
  jieqi: string // 对应二十四节气
  season: string // 季节
  lengthInch: number // 管长（寸）
  color: string // 律管材质辉光
}

const PIPES: PitchPipe[] = [
  { index: 0, name: '黄钟', alias: '子月律', note: 'C4', freqEqual: 261.63, freqPyth: 261.63, centDiff: 0, branch: '子', jieqi: '冬至', season: '仲冬', lengthInch: 9.00, color: '#ecd07a' },
  { index: 1, name: '大吕', alias: '丑月律', note: 'C#4', freqEqual: 277.18, freqPyth: 274.65, centDiff: -15.8, branch: '丑', jieqi: '大寒', season: '季冬', lengthInch: 8.49, color: '#e0c06a' },
  { index: 2, name: '太簇', alias: '寅月律', note: 'D4', freqEqual: 293.66, freqPyth: 294.33, centDiff: +3.9, branch: '寅', jieqi: '雨水', season: '孟春', lengthInch: 8.02, color: '#d2b45e' },
  { index: 3, name: '夹钟', alias: '卯月律', note: 'D#4', freqEqual: 311.13, freqPyth: 308.98, centDiff: -12.0, branch: '卯', jieqi: '春分', season: '仲春', lengthInch: 7.57, color: '#c4a652' },
  { index: 4, name: '姑洗', alias: '辰月律', note: 'E4', freqEqual: 329.63, freqPyth: 331.12, centDiff: +7.8, branch: '辰', jieqi: '谷雨', season: '季春', lengthInch: 7.14, color: '#b69a46' },
  { index: 5, name: '仲吕', alias: '巳月律', note: 'F4', freqEqual: 349.23, freqPyth: 347.65, centDiff: -7.8, branch: '巳', jieqi: '小满', season: '孟夏', lengthInch: 6.74, color: '#a88c3a' },
  { index: 6, name: '蕤宾', alias: '午月律', note: 'F#4', freqEqual: 369.99, freqPyth: 372.51, centDiff: +11.7, branch: '午', jieqi: '夏至', season: '仲夏', lengthInch: 6.36, color: '#9c7e30' },
  { index: 7, name: '林钟', alias: '未月律', note: 'G4', freqEqual: 392.00, freqPyth: 392.44, centDiff: +1.9, branch: '未', jieqi: '大暑', season: '季夏', lengthInch: 6.00, color: '#8e7226' },
  { index: 8, name: '夷则', alias: '申月律', note: 'G#4', freqEqual: 415.30, freqPyth: 411.97, centDiff: -13.9, branch: '申', jieqi: '处暑', season: '孟秋', lengthInch: 5.66, color: '#82661e' },
  { index: 9, name: '南吕', alias: '酉月律', note: 'A4', freqEqual: 440.00, freqPyth: 441.50, centDiff: +5.9, branch: '酉', jieqi: '秋分', season: '仲秋', lengthInch: 5.34, color: '#745a16' },
  { index: 10, name: '无射', alias: '戌月律', note: 'A#4', freqEqual: 466.16, freqPyth: 463.47, centDiff: -10.0, branch: '戌', jieqi: '霜降', season: '季秋', lengthInch: 5.04, color: '#685010' },
  { index: 11, name: '应钟', alias: '亥月律', note: 'B4', freqEqual: 493.88, freqPyth: 496.69, centDiff: +9.8, branch: '亥', jieqi: '小雪', season: '孟冬', lengthInch: 4.76, color: '#5c440a' },
]

// 当前选中/发音的律管
const activePipeIndex = ref<number>(0)
const activePipe = computed(() => PIPES[activePipeIndex.value] ?? PIPES[0]!)

// 当前生效频率
const activeFrequency = computed(() => {
  return currentMode.value === 'equal' ? activePipe.value.freqEqual : activePipe.value.freqPyth
})

// === 葭莩之灰粒子系统 (Reed Membrane Ash Particles) ===
interface AshParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
}
const ashParticles = ref<AshParticle[]>([])

// 驻波示踪时间相位
const wavePhase = ref(0)

// 敲击或吹奏指定律管
function playPipe(index: number, triggerAsh = true): void {
  activePipeIndex.value = index
  const pipe = PIPES[index]!
  const freq = currentMode.value === 'equal' ? pipe.freqEqual : pipe.freqPyth

  sfx.pitchPipe(freq, 0.08)

  if (triggerAsh) {
    blowAsh(index)
  }
}

// 案头吹灰候气微物理 (Expel Reed Ash)
function blowAsh(index: number): void {
  sfx.ashPuff(0.06)
  // 喷射 35 颗轻柔白芦灰粒子
  const pipeX = 60 + index * 52
  for (let i = 0; i < 35; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.9
    const spd = 1.5 + Math.random() * 3.5
    ashParticles.value.push({
      x: pipeX + (Math.random() - 0.5) * 14,
      y: 110,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 2.5 + Math.random() * 4.5,
      alpha: 0.9,
      life: 1.0,
    })
  }
}

// 播放三分损益“狼音”刺耳拍频
function playWolfDemonstration(): void {
  sfx.wolfBeating(261.63, 0.08)
}

// 一键依序连奏十二律（旋宫转调巡礼）
let arpeggioTimer: number | null = null
const isPlayingArpeggio = ref(false)

function playAllPipes(): void {
  if (isPlayingArpeggio.value) return
  isPlayingArpeggio.value = true
  let step = 0
  arpeggioTimer = window.setInterval(() => {
    if (step < 12) {
      playPipe(step, true)
      step++
    } else {
      if (arpeggioTimer !== null) clearInterval(arpeggioTimer)
      isPlayingArpeggio.value = false
    }
  }, 320)
}

// 粒子与驻波动画帧循环
let animId: number | null = null
let lastTime = performance.now()

function updatePhysics(now: number): void {
  const dt = Math.min(0.1, (now - lastTime) / 1000)
  lastTime = now

  // 驻波相位递增
  wavePhase.value += dt * (activeFrequency.value / 15)

  // 芦灰粒子动力学更新（浮力、空气阻力与重力）
  for (let i = ashParticles.value.length - 1; i >= 0; i--) {
    const p = ashParticles.value[i]!
    p.x += p.vx
    p.y += p.vy
    p.vx *= 0.96 // 横向阻力
    p.vy += 0.05 // 重力
    p.alpha -= dt * 0.75
    p.life -= dt * 0.75
    if (p.life <= 0 || p.alpha <= 0) {
      ashParticles.value.splice(i, 1)
    }
  }

  animId = requestAnimationFrame(updatePhysics)
}

onMounted(() => {
  lastTime = performance.now()
  animId = requestAnimationFrame(updatePhysics)
  // 初次进入轻拂黄钟
  playPipe(0, false)
})

onBeforeUnmount(() => {
  if (animId !== null) cancelAnimationFrame(animId)
  if (arpeggioTimer !== null) clearInterval(arpeggioTimer)
})
</script>

<template>
  <div class="lvl-page" :class="`mode-${currentMode}`">
    <!-- 顶栏：宋刻版心与律吕标头 -->
    <header class="lvl-head">
      <div class="lvl-head-wrap">
        <button class="lvl-back" @click="router.back()">
          <span class="back-arrow">←</span>
          <span>还案</span>
        </button>
        <div class="lvl-title-box">
          <div class="lvl-fishtail">
            <span class="ft-line"></span>
            <span class="ft-label">【 大 明 新 法 密 率 】</span>
            <span class="ft-line"></span>
          </div>
          <h1 class="lvl-title">朱载堉十二平均律 · 律管吹灰神机台</h1>
          <p class="lvl-subtitle">明万历十二年《律学新说》：八十一档大算盘首创十二平均律，候气密室葭莩之灰飞如白烟</p>
        </div>
        <div class="lvl-actions">
          <button
            class="lvl-act-btn"
            :class="{ active: isPlayingArpeggio }"
            title="依序连奏十二律吕"
            @click="playAllPipes"
          >
            <span class="act-icon">🎶</span>
            <span>十二律回环连奏</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 主工坊：左侧律管架与吹灰台，右侧数理驻波与律制比对 -->
    <main class="lvl-workbench">
      <!-- 左区：黄花梨十二律管案台与吹灰微物理 -->
      <section class="lvl-rack-section" aria-label="黄花梨十二律管架">
        <div class="rack-card">
          <!-- 案台顶层标头 -->
          <div class="rack-header">
            <div class="rack-status">
              <span class="rack-title">黄花梨嵌玉律管架 · 吹灰候气密室</span>
              <span class="status-sep">|</span>
              <span class="status-mode">
                律制：{{ currentMode === 'equal' ? '朱载堉新法密率 (12-TET)' : '先秦三分损益律' }}
              </span>
            </div>
            <!-- 律制模式切换 -->
            <div class="mode-toggles">
              <button
                class="mt-btn"
                :class="{ active: currentMode === 'equal' }"
                title="朱载堉十二平均律：半音比恒定为 12 次方根，完美闭环"
                @click="currentMode = 'equal'; sfx.toggle()"
              >
                朱载堉平均律
              </button>
              <button
                class="mt-btn"
                :class="{ active: currentMode === 'pythagorean' }"
                title="三分损益律：五度相生，第十二律存在 23.46 音分狼音"
                @click="currentMode = 'pythagorean'; sfx.toggle()"
              >
                三分损益律
              </button>
            </div>
          </div>

          <!-- 律管案台物理舞台 -->
          <div class="rack-stage">
            <!-- 葭莩之灰飞散粒子层 -->
            <div class="ash-particle-layer" aria-hidden="true">
              <span
                v-for="(p, pi) in ashParticles"
                :key="pi"
                class="ash-flake"
                :style="{
                  transform: `translate(${p.x}px, ${p.y}px)`,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  opacity: p.alpha,
                }"
              ></span>
            </div>

            <!-- 十二律管实体排架 -->
            <div class="pipes-container">
              <div
                v-for="p in PIPES"
                :key="p.index"
                class="pipe-item"
                :class="{ active: activePipeIndex === p.index }"
                :style="{
                  height: `${140 + p.lengthInch * 24}px`,
                }"
                @click="playPipe(p.index, true)"
              >
                <!-- 管口薄膜与葭莩之灰 -->
                <div class="pipe-mouth">
                  <span class="reed-ash-cap" title="葭莩之灰"></span>
                </div>

                <!-- 律管管身（斑竹或润玉肌理） -->
                <div class="pipe-shaft" :style="{ backgroundColor: p.color }">
                  <!-- 管身刻字 -->
                  <div class="pipe-engraving">
                    <span class="pe-name">{{ p.name }}</span>
                    <span class="pe-note">{{ p.note }}</span>
                    <span class="pe-jieqi">{{ p.jieqi }}</span>
                  </div>
                  <!-- 声波驻波发光光纹 -->
                  <div v-if="activePipeIndex === p.index" class="pipe-glow"></div>
                </div>

                <!-- 底部地气基座 -->
                <div class="pipe-base">
                  <span class="base-branch">{{ p.branch }}</span>
                </div>
              </div>
            </div>

            <!-- 底部案头木框与操作提示 -->
            <div class="stage-footer-bar">
              <span class="tip-txt">
                💨 提示：点击任意律管即可吹奏正声，激发管口「葭莩之灰」腾空起舞
              </span>
            </div>
          </div>

          <!-- 当前律管实时数据条 -->
          <div class="pipe-detail-bar">
            <div class="pdb-main">
              <div class="pdb-badge">
                <span class="pdb-glyph">律</span>
                <div class="pdb-texts">
                  <b class="pdb-name">{{ activePipe.name }}（{{ activePipe.alias }}）</b>
                  <span class="pdb-sub">地支【{{ activePipe.branch }}】· 节气【{{ activePipe.jieqi }}】· 对应乐音【{{ activePipe.note }}】</span>
                </div>
              </div>

              <div class="pdb-metrics">
                <div class="pm-item">
                  <span class="pm-label">管长：</span>
                  <span class="pm-val">{{ activePipe.lengthInch.toFixed(2) }} 寸</span>
                </div>
                <div class="pm-item">
                  <span class="pm-label">当前频率：</span>
                  <span class="pm-val highlight">{{ activeFrequency.toFixed(2) }} Hz</span>
                </div>
                <div v-if="currentMode === 'pythagorean'" class="pm-item">
                  <span class="pm-label">音分偏差：</span>
                  <span class="pm-val diff" :class="{ wolf: activePipe.index === 11 }">
                    {{ activePipe.centDiff > 0 ? `+${activePipe.centDiff}` : activePipe.centDiff }} cents
                  </span>
                </div>
              </div>
            </div>

            <div class="pdb-actions">
              <button class="pdb-btn" @click="blowAsh(activePipeIndex)">
                <span>💨 再次吹灰</span>
              </button>
              <button
                v-if="currentMode === 'pythagorean'"
                class="pdb-btn wolf-btn"
                title="聆听三分损益第十二律刺耳狼音拍频"
                @click="playWolfDemonstration"
              >
                <span>🐺 试听狼音拍频</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 右区：律制数理比对、管内驻波与朱载堉大算盘考据 -->
      <section class="lvl-math-section" aria-label="数理驻波与乐律考释">
        <!-- 管内空气柱驻波可视化 -->
        <div class="standing-wave-card">
          <header class="swc-head">
            <span class="swc-badge">【 空 气 柱 声 学 驻 波 】</span>
            <h3 class="swc-title">开管与闭管声学共振节点</h3>
          </header>

          <div class="swc-visual">
            <svg viewBox="0 0 400 120" class="wave-svg" aria-hidden="true">
              <!-- 背景网格与中心轴 -->
              <line x1="20" y1="60" x2="380" y2="60" class="wave-axis" />

              <!-- 正向与反向驻波曲线 (Standing Waves) -->
              <path
                :d="`M 20 60 Q 110 ${60 + Math.sin(wavePhase) * 45} 200 60 Q 290 ${60 - Math.sin(wavePhase) * 45} 380 60`"
                class="wave-curve primary"
              />
              <path
                :d="`M 20 60 Q 110 ${60 - Math.sin(wavePhase) * 45} 200 60 Q 290 ${60 + Math.sin(wavePhase) * 45} 380 60`"
                class="wave-curve secondary"
              />

              <!-- 波节 (Nodes) 与波腹 (Anti-nodes) 标定 -->
              <circle cx="20" cy="60" r="4" class="wave-node" />
              <circle cx="200" cy="60" r="4" class="wave-node" />
              <circle cx="380" cy="60" r="4" class="wave-node" />

              <!-- 标注文字 -->
              <text x="105" y="108" class="wave-txt">波腹 (位移最大)</text>
              <text x="190" y="50" class="wave-txt-node">波节 (压强最大)</text>
              <text x="285" y="108" class="wave-txt">波腹 (位移最大)</text>
            </svg>
          </div>
          <p class="swc-desc">
            波长公式：$\lambda = 2L$。管口空气质点剧烈震荡喷射葭莩之灰，管内中段形成压强驻波波节。
          </p>
        </div>

        <!-- 朱载堉八十一档大算盘考释 -->
        <div class="abacus-proof-card">
          <header class="apc-head">
            <span class="apc-badge">【 八 十 一 档 大 算 盘 奇 迹 】</span>
            <h3 class="apc-title">世界首创新法密率 $2^{1/12}$ 演算</h3>
          </header>

          <div class="apc-body">
            <div class="math-formula-box">
              <span class="mf-title">朱载堉十二平均律公比公式：</span>
              <div class="mf-code">
                $$r = \sqrt[12]{2} = \sqrt{\sqrt{\sqrt[3]{2}}} pprox 1.059463094359295264561825$$
              </div>
            </div>

            <div class="proof-points">
              <div class="pp-item">
                <span class="pp-idx">壹</span>
                <div class="pp-info">
                  <b>先秦三分损益之困境（毕达哥拉斯差）</b>
                  <p>以九寸黄钟生律十二次，得 $9 	imes (4/3)^6 	imes (2/3)^6 pprox 8.878$ 寸，无法精确还原九寸黄钟，形成刺耳狼音，两千年无解。</p>
                </div>
              </div>

              <div class="pp-item">
                <span class="pp-idx">贰</span>
                <div class="pp-info">
                  <b>八十一档巨型算盘连求方根</b>
                  <p>明万历十二年，朱载堉弃王位潜心律学，自造八十一档特大红木算盘，历经数十年推求出 25 位有效数字精度的开十二次方根。</p>
                </div>
              </div>

              <div class="pp-item">
                <span class="pp-idx">叁</span>
                <div class="pp-info">
                  <b>比西方早近两百年</b>
                  <p>欧洲直到 18 世纪巴赫创作《平均律键盘曲集》（1722年）才开始全面普及，朱载堉的世界科学第一发明被李约瑟誉为东方奇迹。</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
/* =====================================================================
 * v3「朱墨刻本」明代律吕工坊样式体系
 * ===================================================================== */
.lvl-page {
  min-height: 100vh;
  background-color: var(--color-bg, #f4efe6);
  color: var(--color-text, #1c1815);
  display: flex;
  flex-direction: column;
  position: relative;
  user-select: none;
}

/* 顶栏 */
.lvl-head {
  border-bottom: 2px solid var(--color-ink, #231f1d);
  background: var(--color-surface, #ece5d8);
  padding: 0.75rem 1.5rem;
}
.lvl-head-wrap {
  max-width: 1380px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.lvl-back {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  color: var(--color-text, #1c1815);
  font-size: 0.88rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.lvl-back:hover {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
}
.lvl-title-box {
  text-align: center;
}
.lvl-fishtail {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.2rem;
}
.ft-line {
  width: 28px;
  height: 1px;
  background: var(--color-vermilion, #b83b26);
}
.ft-label {
  font-size: 0.78rem;
  color: var(--color-vermilion, #b83b26);
  letter-spacing: 0.12em;
  font-weight: 600;
}
.lvl-title {
  font-size: 1.32rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  margin: 0;
  font-family: 'Songti SC', 'SimSun', serif;
}
.lvl-subtitle {
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0.2rem 0 0;
}
.lvl-act-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  color: var(--color-text, #1c1815);
  font-size: 0.85rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.lvl-act-btn:hover,
.lvl-act-btn.active {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
  background: rgba(184, 59, 38, 0.08);
}

/* 主双区工作矩阵 */
.lvl-workbench {
  max-width: 1380px;
  width: 100%;
  margin: 1.5rem auto;
  padding: 0 1.5rem;
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

/* 左区：律管排架 */
.lvl-rack-section {
  display: flex;
  flex-direction: column;
}
.rack-card {
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 3px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.rack-header {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.82rem;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.rack-title {
  font-weight: 600;
  color: var(--color-ink, #231f1d);
}
.status-sep {
  opacity: 0.4;
  margin: 0 0.4rem;
}
.status-mode {
  color: var(--color-text-muted, #7c7267);
}
.mode-toggles {
  display: flex;
  gap: 0.35rem;
}
.mt-btn {
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  font-size: 0.76rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.mt-btn.active {
  border-color: var(--color-vermilion, #b83b26);
  background: rgba(184, 59, 38, 0.1);
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}

/* 舞台视口 */
.rack-stage {
  height: 480px;
  background: radial-gradient(circle, #382c23 0%, #1c1511 100%);
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
}

/* 葭莩之灰飞散粒子 */
.ash-particle-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.ash-flake {
  position: absolute;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.85);
  filter: blur(0.5px);
}

/* 十二律管容器 */
.pipes-container {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  padding: 0 1rem 1.8rem;
  height: 400px;
}
.pipe-item {
  width: 38px;
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.2s ease;
}
.pipe-item:hover,
.pipe-item.active {
  transform: translateY(-6px);
}
.pipe-mouth {
  width: 24px;
  height: 8px;
  background: #2b221a;
  border-radius: 4px;
  display: flex;
  justify-content: center;
  position: relative;
  border: 1px solid #5a4430;
}
.reed-ash-cap {
  width: 14px;
  height: 3px;
  background: #fdfaf6;
  border-radius: 2px;
  box-shadow: 0 0 4px #ffffff;
}
.pipe-shaft {
  width: 20px;
  flex: 1;
  border-radius: 2px;
  border: 1px solid rgba(0, 0, 0, 0.4);
  box-shadow: inset -2px 0 6px rgba(0, 0, 0, 0.5), inset 2px 0 6px rgba(255, 255, 255, 0.3);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.pipe-engraving {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  font-family: 'Songti SC', 'SimSun', serif;
  color: #2b1f15;
  text-shadow: 0 1px 1px rgba(255, 255, 255, 0.4);
}
.pe-name {
  font-size: 0.85rem;
  font-weight: bold;
  writing-mode: vertical-lr;
  letter-spacing: 0.1em;
}
.pe-note {
  font-size: 0.65rem;
  font-family: monospace;
}
.pe-jieqi {
  font-size: 0.65rem;
  writing-mode: vertical-lr;
  opacity: 0.75;
}
.pipe-glow {
  position: absolute;
  inset: -2px;
  border-radius: 3px;
  box-shadow: 0 0 14px rgba(255, 220, 100, 0.8);
  border: 1px solid #fff5cc;
  pointer-events: none;
}
.pipe-base {
  width: 32px;
  height: 14px;
  background: #4a3424;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #6b4d36;
}
.base-branch {
  font-size: 0.72rem;
  color: #eedc98;
  font-family: serif;
}

.stage-footer-bar {
  padding: 0.4rem 1rem;
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(4px);
  text-align: center;
}
.tip-txt {
  font-size: 0.76rem;
  color: rgba(255, 255, 255, 0.75);
}

/* 律管数据栏 */
.pipe-detail-bar {
  padding: 0.85rem 1.2rem;
  background: var(--color-card, #fbf8f2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.pdb-main {
  display: flex;
  align-items: center;
  gap: 1.2rem;
}
.pdb-badge {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.pdb-glyph {
  width: 32px;
  height: 32px;
  background: var(--color-vermilion, #b83b26);
  color: #fff;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: serif;
  font-weight: bold;
}
.pdb-texts {
  display: flex;
  flex-direction: column;
}
.pdb-name {
  font-size: 0.98rem;
  font-family: 'Songti SC', 'SimSun', serif;
}
.pdb-sub {
  font-size: 0.74rem;
  color: var(--color-text-muted, #7c7267);
}
.pdb-metrics {
  display: flex;
  gap: 1rem;
  font-size: 0.82rem;
}
.pm-val {
  font-family: monospace;
  font-weight: 600;
}
.pm-val.highlight {
  color: var(--color-vermilion, #b83b26);
}
.pm-val.diff {
  color: #a46d18;
}
.pm-val.diff.wolf {
  color: #d12e1a;
  font-weight: bold;
}
.pdb-actions {
  display: flex;
  gap: 0.5rem;
}
.pdb-btn {
  padding: 0.4rem 0.85rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-surface, #ece5d8);
  font-size: 0.8rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.pdb-btn:hover {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
}
.pdb-btn.wolf-btn {
  border-color: #d12e1a;
  color: #d12e1a;
  background: rgba(209, 46, 26, 0.08);
}

/* 右区：驻波与大算盘卡片 */
.lvl-math-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.standing-wave-card,
.abacus-proof-card {
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 3px;
  padding: 1.2rem;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.05);
}
.swc-head, .apc-head {
  margin-bottom: 0.85rem;
}
.swc-badge, .apc-badge {
  font-size: 0.76rem;
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
  letter-spacing: 0.1em;
}
.swc-title, .apc-title {
  font-size: 1.15rem;
  margin: 0.2rem 0;
  font-family: 'Songti SC', 'SimSun', serif;
}

/* 驻波 SVG */
.swc-visual {
  background: #231c18;
  border-radius: 3px;
  padding: 0.75rem;
  border: 1px solid #45362e;
}
.wave-svg {
  width: 100%;
  height: auto;
}
.wave-axis {
  stroke: #5c473c;
  stroke-width: 1;
  stroke-dasharray: 4 3;
}
.wave-curve.primary {
  fill: none;
  stroke: #eed07a;
  stroke-width: 2.2;
}
.wave-curve.secondary {
  fill: none;
  stroke: #a88a45;
  stroke-width: 1.5;
  stroke-dasharray: 5 3;
  opacity: 0.6;
}
.wave-node {
  fill: #d12e1a;
  stroke: #ffffff;
  stroke-width: 1.5;
}
.wave-txt {
  fill: #e8d8b8;
  font-size: 10px;
}
.wave-txt-node {
  fill: #ff7766;
  font-size: 10px;
  font-weight: bold;
}
.swc-desc {
  font-size: 0.78rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0.6rem 0 0;
  line-height: 1.5;
}

/* 大算盘数学推导 */
.math-formula-box {
  background: var(--color-card, #fbf8f2);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 2px;
  padding: 0.8rem 1rem;
  margin-bottom: 1rem;
}
.mf-title {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-vermilion, #b83b26);
}
.mf-code {
  font-size: 0.95rem;
  color: var(--color-ink, #231f1d);
  margin-top: 0.4rem;
  font-family: monospace;
}
.proof-points {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.pp-item {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
}
.pp-idx {
  font-family: serif;
  font-size: 1.05rem;
  font-weight: bold;
  color: var(--color-vermilion, #b83b26);
  line-height: 1;
}
.pp-info b {
  font-size: 0.85rem;
  color: var(--color-text, #1c1815);
}
.pp-info p {
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0.2rem 0 0;
  line-height: 1.5;
}

/* 响应式 */
@media (max-width: 1024px) {
  .lvl-workbench {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .pipes-container {
    padding: 0 0.5rem 1.2rem;
  }
  .pipe-item {
    width: 26px;
  }
  .pdb-main {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
