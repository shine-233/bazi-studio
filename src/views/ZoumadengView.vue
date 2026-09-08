<script setup lang="ts">
/**
 * 宋代走马灯 · 案头热对流风轮影戏工坊 (ZoumadengView.vue)
 * =======================================================
 * 严格遵照 v3「朱墨刻本」古典视觉美学与宋代《东京梦华录》、辛弃疾《青玉案·元夕》考释。
 *
 * 核心物理与交互系统：
 * 1. 烛火热力对流微物理：真实热浮力上升气流微粒仿真，火焰高度、微风扰动与摇曳倾角
 * 2. 气体涡轮风轮气动力学：倾斜纸叶受热升力驱动旋转转矩方程 (I dw/dt = Tau_thermal - gamma*w)
 * 3. 案头手势自由拨弄与转动惯量：支持触控/光标滑动风轮，带阻尼动量衰减
 * 4. 绢帛皮纸漫射光影投影：烛光点光源投射内影轮皮影剪影于八角绢窗之上
 * 5. 案头青铜烛剪剪烛芯微互动：剪去炭化棉芯，火星飞溅，火焰重放明光 (sfx.scissorSnip)
 * 6. 案头团扇引风微物理：拂扇产生阵风，风轮急转或烛火微颤
 * 7. 四套宋代经典剪纸皮影剧目：八骏奔腾、鱼跃龙门、飞天仙鹤、哪吒闹海
 * 8. 3D 三视角切换：八角正视、俯瞰风轮热流、剔透内部剖面
 * 9. 纯 Web Audio 物理声学合成：风轮纸叶旋转掠风声、烛火炭爆声、青铜剪烛脆鸣
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

// === 剧目模式 ===
type PlayId = 'horses' | 'carps' | 'cranes' | 'nezha'
interface ShadowPlay {
  id: PlayId
  name: string
  tag: string
  quote: string
  desc: string
  silhouettes: Array<{ char: string; glyph: string; title: string }>
}

const PLAYS: ShadowPlay[] = [
  {
    id: 'horses',
    name: '穆王八骏奔腾图',
    tag: '天子八骏',
    quote: '宝马雕车香满路。凤箫声动，玉壶光转，一夜鱼龙舞。',
    desc: '周穆王八骏神驹：绝地、翻羽、奔宵、越影、逾辉、超光、腾雾、挟翼。四蹄腾空，逐日逐风。',
    silhouettes: [
      { char: '绝地', glyph: '🐎', title: '足不践土，腾空飞驰' },
      { char: '翻羽', glyph: '🐎', title: '行逾飞禽，轻疾如羽' },
      { char: '奔宵', glyph: '🐎', title: '夜行万里，追星逐月' },
      { char: '越影', glyph: '🐎', title: '逐日而驰，追光越影' },
      { char: '逾辉', glyph: '🐎', title: '毛色炳耀，光照四野' },
      { char: '超光', glyph: '🐎', title: '一形十影，超尘绝俗' },
      { char: '腾雾', glyph: '🐎', title: '乘云御雾，霄汉翻飞' },
      { char: '挟翼', glyph: '🐎', title: '身生双翼，凌厉如鹰' },
    ],
  },
  {
    id: 'carps',
    name: '九曲黄河鱼跃龙门',
    tag: '金鳞化龙',
    quote: '三级飞波翻白昼，一跃青云化苍龙。',
    desc: '黄河鲤鱼溯流激浪，逆三叠飞瀑而上，跃过龙门天堑，点化紫金神龙。',
    silhouettes: [
      { char: '锦鳞', glyph: '🐟', title: '潜游灵沼，含珠戏浪' },
      { char: '溯流', glyph: '🌊', title: '激流勇进，破浪而击' },
      { char: '凌波', glyph: '🐟', title: '腾跃水面，玉珠飞溅' },
      { char: '点化', glyph: '✨', title: '风雷相随，骨生龙鬣' },
      { char: '化龙', glyph: '🐉', title: '长啸九天，腾云入海' },
      { char: '瑞彩', glyph: '☁️', title: '祥云捧足，天下同吉' },
    ],
  },
  {
    id: 'cranes',
    name: '瑶池飞天仙鹤呈祥',
    tag: '仙姿仙鹤',
    quote: '晴空一鹤排云上，便引诗情到碧霄。',
    desc: '宋代崇尚羽客道韵，瑶池仙鹤振翅九皋，飞天玉女霓裳起舞，环佩叮当。',
    silhouettes: [
      { char: '排云', glyph: '🕊️', title: '双翼垂天，冲霄直上' },
      { char: '飞天', glyph: '🧝', title: '长袖舒展，身披轻绡' },
      { char: '闻韶', glyph: '🪈', title: '吹玉笙簧，空谷传响' },
      { char: '舞羽', glyph: '🕊️', title: '鹤舞千寻，仪态万方' },
      { char: '祥瑞', glyph: '🌸', title: '天花乱坠，地涌金莲' },
    ],
  },
  {
    id: 'nezha',
    name: '九湾河哪吒闹东海',
    tag: '神话史诗',
    quote: '手提乾坤圈，身缠混天绫。金霞耀海岳，风火破重溟。',
    desc: '陈塘关哪吒三太子大闹水晶宫，混天绫摇动乾坤，脚踏金霞风火轮，英雄英姿。',
    silhouettes: [
      { char: '太子', glyph: '🧒', title: '哪吒现身，威风凛凛' },
      { char: '金圈', glyph: '⭕', title: '乾坤宝圈，金芒万道' },
      { char: '绫飞', glyph: '🧣', title: '混天赤绫，翻搅沧海' },
      { char: '风火', glyph: '🔥', title: '风火双轮，急电如飞' },
      { char: '龙宫', glyph: '🌊', title: '海潮掀浪，八荒震动' },
    ],
  },
]

const currentPlayId = ref<PlayId>('horses')
const currentPlay = computed(() => PLAYS.find((p) => p.id === currentPlayId.value) ?? PLAYS[0]!)

// === 视角切换 ===
// 'front': 正视八角走马灯, 'top': 俯瞰热对流风轮, 'inside': 透视内部机械结构
type ViewAngle = 'front' | 'top' | 'inside'
const currentView = ref<ViewAngle>('front')

// === 烛火物理状态 ===
const flameHeat = ref<number>(1.8) // 火力强度 (0.0: 熄灭, 1.0: 幽烛, 2.0: 旺盛, 3.0: 熊熊)
const isCandleLit = computed(() => flameHeat.value > 0.05)
const carbonWickLevel = ref<number>(0.2) // 烛芯炭化结球度 (0.0 ~ 1.0)
const draftForce = ref<number>(0) // 瞬时风力 (0 ~ 1)

// === 风轮旋转物理模拟 (Rigid Body Rotational Physics) ===
const drumAngle = ref<number>(0) // 旋转绝对角度 (度)
const angularVelocity = ref<number>(24) // 角速度 (度/秒)
const isSpinningManual = ref(false)
let lastDragAngle = 0
let lastDragTime = 0
let whirSoundInterval = 0

// === 上升热空气粒子系统 ===
interface ThermalParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
  temp: number // 对应颜色温度
}
const thermalParticles = ref<ThermalParticle[]>([])

// === 飞溅火星粒子 ===
interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  alpha: number
  life: number
}
const sparkParticles = ref<SparkParticle[]>([])

// 烛火摇曳位移 (微风颤动)
const flameFlickerX = ref(0)
const flameFlickerScale = ref(1)

// === 手动拨弄风轮 (Drag & Flick) ===
function onDrumPointerDown(e: MouseEvent | TouchEvent): void {
  isSpinningManual.value = true
  const pt = 'touches' in e ? e.touches[0]! : e
  lastDragAngle = pt.clientX
  lastDragTime = performance.now()
}

function onDrumPointerMove(e: MouseEvent | TouchEvent): void {
  if (!isSpinningManual.value) return
  const pt = 'touches' in e ? e.touches[0]! : e
  const now = performance.now()
  const dx = pt.clientX - lastDragAngle
  const dt = Math.max(1, now - lastDragTime) / 1000

  // 映射到旋转角速度
  drumAngle.value += dx * 0.8
  angularVelocity.value = (dx / dt) * 0.25

  lastDragAngle = pt.clientX
  lastDragTime = now
}

function onDrumPointerUp(): void {
  if (isSpinningManual.value) {
    isSpinningManual.value = false
    sfx.pop()
  }
}

// 案头团扇拂扇生风 (Fan Draft Gust)
function fanDraft(): void {
  draftForce.value = 1.0
  sfx.flip(0.06)
  sfx.turbineWhir(2.0, 0.07)
  // 风吹给风轮额外角加速度冲量
  angularVelocity.value += (Math.random() > 0.2 ? 65 : -65)
  // 火苗剧烈摇曳
  flameFlickerX.value = (Math.random() - 0.5) * 35
}

// 案头青铜烛剪剪烛芯 (Bronze Scissor Snip)
function snipWick(): void {
  carbonWickLevel.value = 0.0
  sfx.scissorSnip(0.08)
  // 飞溅火星
  for (let i = 0; i < 20; i++) {
    const ang = Math.random() * Math.PI * 2
    const spd = 2 + Math.random() * 5
    sparkParticles.value.push({
      x: 0,
      y: 0,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 2,
      alpha: 1.0,
      life: 1.0,
    })
  }
  // 火焰更亮
  flameHeat.value = Math.min(3.0, flameHeat.value + 0.4)
  sfx.fireCrackle(0.06)
}

// 吹熄与重新引火 (Blow out / Relight)
function toggleCandle(): void {
  if (flameHeat.value > 0) {
    flameHeat.value = 0
    sfx.fireCrackle(0.04)
    sfx.pop()
  } else {
    flameHeat.value = 1.8
    carbonWickLevel.value = 0.2
    sfx.fireCrackle(0.08)
    sfx.ding()
  }
}

// 切换剧目
function selectPlay(p: ShadowPlay): void {
  currentPlayId.value = p.id
  sfx.woodClack(0.07)
  sfx.haptic(14)
}

// 切换视角
function setView(v: ViewAngle): void {
  currentView.value = v
  sfx.toggle()
}

// === 物理帧循环 (Physics Tick) ===
let animFrame: number | null = null
let lastFrameTime = performance.now()

function physicsLoop(now: number): void {
  const dt = Math.min(0.1, (now - lastFrameTime) / 1000)
  lastFrameTime = now

  // 1. 烛芯炭化递增
  if (isCandleLit.value) {
    carbonWickLevel.value = Math.min(1.0, carbonWickLevel.value + dt * 0.003)
  }

  // 2. 阵风指数衰减
  if (draftForce.value > 0.01) {
    draftForce.value -= dt * 1.5
  } else {
    draftForce.value = 0
  }

  // 3. 火焰颤动与微摇晃
  if (isCandleLit.value) {
    const jitter = (Math.random() - 0.5) * (0.12 * flameHeat.value + draftForce.value * 0.4)
    flameFlickerX.value += (jitter * 20 - flameFlickerX.value) * 0.15
    flameFlickerScale.value = 1 + (Math.sin(now * 0.012) * 0.06 + (Math.random() - 0.5) * 0.04) * flameHeat.value
  }

  // 4. 热气流驱动转矩解算 (Thermal Updraft Torque)
  // 热浮力产生的上升流速与温差平方根成正比
  const effectiveHeat = isCandleLit.value ? flameHeat.value * (1 - carbonWickLevel.value * 0.35) : 0
  const updraftVelocity = Math.sqrt(Math.max(0, effectiveHeat)) * 24 + draftForce.value * 35
  const thermalTorque = updraftVelocity * 3.8

  // 滚动阻尼与空气阻力 (gamma * omega)
  const damping = 0.85

  if (!isSpinningManual.value) {
    // 匀加速或达到热动平衡 (Terminal Rotational Velocity)
    const targetOmega = thermalTorque * 2.2
    angularVelocity.value += (targetOmega - angularVelocity.value) * dt * damping
    drumAngle.value += angularVelocity.value * dt
  }

  // 5. 走马灯叶轮风声合成调度
  if (Math.abs(angularVelocity.value) > 15 && isCandleLit.value) {
    whirSoundInterval += dt
    if (whirSoundInterval > 0.25) {
      whirSoundInterval = 0
      const spdNorm = Math.abs(angularVelocity.value) / 60
      sfx.turbineWhir(spdNorm, 0.035)
    }
  }

  // 6. 热空气对流粒子生成与更新
  if (isCandleLit.value && Math.random() < 0.6 * flameHeat.value) {
    thermalParticles.value.push({
      x: (Math.random() - 0.5) * 16 + flameFlickerX.value * 0.4,
      y: 0,
      vx: (Math.random() - 0.5) * 0.8 + flameFlickerX.value * 0.05,
      vy: -1.8 - Math.random() * 2.2 * flameHeat.value,
      size: 3 + Math.random() * 5,
      alpha: 0.8,
      life: 1.0,
      temp: flameHeat.value,
    })
  }

  for (let i = thermalParticles.value.length - 1; i >= 0; i--) {
    const p = thermalParticles.value[i]!
    p.x += p.vx
    p.y += p.vy
    p.size += dt * 4 // 热空气上升发散
    p.alpha -= dt * 1.1
    p.life -= dt * 1.1
    if (p.life <= 0 || p.alpha <= 0) {
      thermalParticles.value.splice(i, 1)
    }
  }

  // 7. 火星粒子更新
  for (let i = sparkParticles.value.length - 1; i >= 0; i--) {
    const sp = sparkParticles.value[i]!
    sp.x += sp.vx
    sp.y += sp.vy
    sp.vy += 0.2 // 重力
    sp.alpha -= dt * 2.2
    if (sp.alpha <= 0) {
      sparkParticles.value.splice(i, 1)
    }
  }

  animFrame = requestAnimationFrame(physicsLoop)
}

onMounted(() => {
  lastFrameTime = performance.now()
  animFrame = requestAnimationFrame(physicsLoop)
})

onBeforeUnmount(() => {
  if (animFrame !== null) cancelAnimationFrame(animFrame)
})
</script>

<template>
  <div class="zmd-page" :class="[`view-${currentView}`, { 'candle-out': !isCandleLit }]">
    <!-- 顶栏：宋刻版心与走马灯标头 -->
    <header class="zmd-head">
      <div class="zmd-head-wrap">
        <button class="zmd-back" @click="router.back()">
          <span class="back-arrow">←</span>
          <span>还案</span>
        </button>
        <div class="zmd-title-box">
          <div class="zmd-fishtail">
            <span class="ft-line"></span>
            <span class="ft-label">【 大 宋 走 马 影 灯 】</span>
            <span class="ft-line"></span>
          </div>
          <h1 class="zmd-title">宋代走马灯 · 热对流风轮影戏工坊</h1>
          <p class="zmd-subtitle">《东京梦华录》元夕盛景：剪纸为轮，烛热生风，轮转影动，一夜鱼龙舞</p>
        </div>
        <div class="zmd-actions">
          <button
            class="zmd-act-btn"
            :class="{ active: !isCandleLit }"
            title="吹熄或引燃红烛"
            @click="toggleCandle"
          >
            <span class="act-icon">{{ isCandleLit ? '🕯️ 吹熄红烛' : '🔥 引火点烛' }}</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 主工坊：左侧走马灯 3D 展台，右侧调控与剧目长卷 -->
    <main class="zmd-workbench">
      <!-- 左区：走马灯 3D 实体展示与光影投影舞台 -->
      <section class="zmd-stage-section" aria-label="八角走马灯物理舞台">
        <div class="stage-card">
          <!-- 舞台顶部状态条 -->
          <div class="stage-header">
            <div class="header-tags">
              <span class="lamp-tag">宋代花梨木八角雕花灯</span>
              <span class="tag-sep">|</span>
              <span class="rpm-tag">
                风轮转速：{{ Math.abs(Math.round((angularVelocity * 60) / 360)) }} 匝/分 (RPM)
              </span>
            </div>
            <!-- 视角切换器 -->
            <div class="view-switchers">
              <button
                class="vs-btn"
                :class="{ active: currentView === 'front' }"
                title="八角宫灯正面光影"
                @click="setView('front')"
              >
                八角正视
              </button>
              <button
                class="vs-btn"
                :class="{ active: currentView === 'top' }"
                title="俯瞰热气流上升叶轮"
                @click="setView('top')"
              >
                俯瞰风轮
              </button>
              <button
                class="vs-btn"
                :class="{ active: currentView === 'inside' }"
                title="透视内部烛台与影轮轴心"
                @click="setView('inside')"
              >
                内部透视
              </button>
            </div>
          </div>

          <!-- 走马灯核心 3D/Canvas 舞台 -->
          <div
            class="lamp-scene"
            @mousedown="onDrumPointerDown"
            @mousemove="onDrumPointerMove"
            @mouseup="onDrumPointerUp"
            @touchstart.passive="onDrumPointerDown"
            @touchmove.passive="onDrumPointerMove"
            @touchend="onDrumPointerUp"
          >
            <!-- 舞台漫射暖烛辉光 (Ambient Glow) -->
            <div
              class="lamp-ambient-glow"
              :style="{
                opacity: isCandleLit ? 0.35 + flameHeat * 0.2 : 0.05,
                transform: `scale(${flameFlickerScale})`,
              }"
            ></div>

            <!-- 走马灯整体结构 -->
            <div class="lamp-structure" :class="currentView">
              <!-- 顶部宝盖与提梁 (Roof & Hanger) -->
              <div class="lamp-roof">
                <div class="roof-crown"></div>
                <div class="roof-eaves">
                  <span v-for="i in 8" :key="i" class="eave-spoke"></span>
                </div>
              </div>

              <!-- 热对流风轮叶轮 (Overhead Paper Turbine) -->
              <div
                class="turbine-assembly"
                :style="{ transform: `rotate(${drumAngle}deg)` }"
              >
                <div class="turbine-hub"></div>
                <div
                  v-for="vi in 12"
                  :key="vi"
                  class="turbine-vane"
                  :style="{ transform: `rotate(${vi * 30}deg) translateY(-46px) rotateX(32deg)` }"
                >
                  <span class="vane-blade"></span>
                </div>
              </div>

              <!-- 主灯体与八角罗绢白纸窗 (Outer Frame & Screens) -->
              <div class="lamp-body">
                <!-- 外框八角红木立柱 -->
                <div class="octagonal-frame" aria-hidden="true">
                  <span v-for="c in 8" :key="c" class="frame-pillar" :style="{ left: `${(c - 1) * 12.5}%` }"></span>
                </div>

                <!-- 半透生宣罗绢纸窗 (Translucent Silk Paper) -->
                <div class="paper-windows">
                  <!-- 内层旋转皮影剪影 (Rotating Silhouettes Projected) -->
                  <div
                    class="inner-silhouette-strip"
                    :style="{ transform: `translateX(${-((drumAngle * 2.8) % 680)}px)` }"
                  >
                    <!-- 循环展开剧目剪影 -->
                    <div
                      v-for="(s, sIdx) in [...currentPlay.silhouettes, ...currentPlay.silhouettes, ...currentPlay.silhouettes]"
                      :key="sIdx"
                      class="shadow-figure"
                    >
                      <span class="shadow-glyph">{{ s.glyph }}</span>
                      <span class="shadow-label">{{ s.char }}</span>
                    </div>
                  </div>

                  <!-- 烛光投射在纸面的柔和光斑 -->
                  <div
                    class="projection-light-pool"
                    :style="{
                      opacity: isCandleLit ? 0.7 + flameHeat * 0.1 : 0.05,
                      transform: `translate(${flameFlickerX}px, 0) scale(${flameFlickerScale})`,
                    }"
                  ></div>
                </div>

                <!-- 内部红烛与烛台 (Central Candle Assembly) -->
                <div class="candle-stand">
                  <!-- 青铜托盘 -->
                  <div class="bronze-tray"></div>
                  <!-- 朱红蜡烛柱 -->
                  <div class="red-candle">
                    <!-- 烛芯 -->
                    <div class="candle-wick">
                      <span
                        class="wick-carbon"
                        :style="{ height: `${4 + carbonWickLevel * 7}px`, width: `${2 + carbonWickLevel * 3}px` }"
                        title="点击青铜烛剪可剪去炭化球"
                      ></span>
                    </div>

                    <!-- 动态火焰 (Flame) -->
                    <div
                      v-if="isCandleLit"
                      class="flame-container"
                      :style="{
                        transform: `translate(${flameFlickerX}px, 0) scale(${flameFlickerScale})`,
                      }"
                    >
                      <div class="flame-outer"></div>
                      <div class="flame-inner"></div>
                      <div class="flame-core"></div>
                    </div>
                  </div>

                  <!-- 对流热气微粒 -->
                  <div class="thermal-convection-layer" aria-hidden="true">
                    <span
                      v-for="(tp, tIdx) in thermalParticles"
                      :key="tIdx"
                      class="thermal-bubble"
                      :style="{
                        transform: `translate(${tp.x}px, ${tp.y}px)`,
                        width: `${tp.size}px`,
                        height: `${tp.size}px`,
                        opacity: tp.alpha,
                      }"
                    ></span>
                    <!-- 烛剪火星微粒 -->
                    <span
                      v-for="(sp, sIdx) in sparkParticles"
                      :key="`sp-${sIdx}`"
                      class="spark-bubble"
                      :style="{
                        transform: `translate(${sp.x}px, ${sp.y}px)`,
                        opacity: sp.alpha,
                      }"
                    ></span>
                  </div>
                </div>
              </div>

              <!-- 底部红木底座与流苏 (Base & Tassels) -->
              <div class="lamp-base">
                <div class="base-carving"></div>
                <div class="base-tassels">
                  <span v-for="t in 6" :key="t" class="tassel-drop"></span>
                </div>
              </div>
            </div>

            <!-- 舞台操作提示 -->
            <div class="scene-hints">
              <span class="hint-text">
                🖐️ 提示：用鼠标/手指左右横滑拨动灯罩，可施加自旋惯性
              </span>
            </div>
          </div>

          <!-- 案头交互工具条 -->
          <div class="desk-tools-bar">
            <div class="dt-group">
              <button class="tool-btn" title="青铜烛剪：剪除炭结，火焰更明" @click="snipWick">
                <span class="tool-ico">✂️</span>
                <span>剪烛芯 ({{ Math.round(carbonWickLevel * 100) }}% 炭化)</span>
              </button>
              <button class="tool-btn" title="团扇引风：拂扇生风，加速风轮" @click="fanDraft">
                <span class="tool-ico">🪭</span>
                <span>拂扇引风</span>
              </button>
            </div>

            <div class="dt-group sliders">
              <label class="dt-slider-label">
                <span>烛火火力：</span>
                <input
                  v-model.number="flameHeat"
                  type="range"
                  min="0"
                  max="3.0"
                  step="0.1"
                  class="flame-slider"
                  @input="sfx.fireCrackle(0.04)"
                />
                <span class="val-txt">{{ flameHeat.toFixed(1) }} 阶</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      <!-- 右区：剧目演习、物理考据与宋诗长卷 -->
      <section class="zmd-control-section" aria-label="走马灯剧目与宋诗考释">
        <!-- 剧目选择卡片 -->
        <div class="plays-card">
          <header class="pc-head">
            <span class="pc-badge">【 四 大 宋 代 影 戏 剧 目 】</span>
            <h3 class="pc-title">案头更替走马剪纸</h3>
            <p class="pc-desc">点选更换内影轮纸剪，光影随风轮流转不息</p>
          </header>

          <div class="plays-grid">
            <div
              v-for="p in PLAYS"
              :key="p.id"
              class="play-item"
              :class="{ active: currentPlayId === p.id }"
              @click="selectPlay(p)"
            >
              <div class="pi-head">
                <span class="pi-tag">{{ p.tag }}</span>
                <b class="pi-title">{{ p.name }}</b>
              </div>
              <p class="pi-desc">{{ p.desc }}</p>
            </div>
          </div>

          <!-- 当前剧目人物谱展 -->
          <div class="char-strip-box">
            <span class="csb-title">当前影轮轮廓谱：</span>
            <div class="csb-list">
              <div v-for="(ch, ci) in currentPlay.silhouettes" :key="ci" class="csb-item">
                <span class="csb-glyph">{{ ch.glyph }}</span>
                <span class="csb-char">{{ ch.char }}</span>
                <small class="csb-detail">{{ ch.title }}</small>
              </div>
            </div>
          </div>
        </div>

        <!-- 宋代热机科学与诗词考据长卷 -->
        <div class="lore-scroll-card">
          <header class="lsc-head">
            <span class="lsc-mark">【 梦 华 元 夕 · 热 机 先 驱 】</span>
            <h3 class="lsc-title">人类最早燃气涡轮之雏形</h3>
          </header>

          <div class="lsc-body">
            <div class="song-poem">
              <p class="poem-line">“东风夜放花千树。更吹落、星如雨。宝马雕车香满路。凤箫声动，玉壶光转，一夜鱼龙舞。”</p>
              <span class="poem-author">——南宋 · 辛弃疾《青玉案·元夕》</span>
            </div>

            <div class="lore-points">
              <div class="lp-item">
                <span class="lp-idx">壹</span>
                <div class="lp-info">
                  <b>热浮力流体对流 (Buoyancy Convection)</b>
                  <p>蜡烛燃烧产生炽热气体，空气受热膨胀密度下降（$ho = rac{pM}{RT}$），浮力迫使上升热气流穿过顶部纸叶轮。</p>
                </div>
              </div>

              <div class="lp-item">
                <span class="lp-idx">贰</span>
                <div class="lp-info">
                  <b>倾斜叶片气动升力 (Aerodynamic Lift)</b>
                  <p>风轮叶片呈 $30^\circ$ 倾角，上升气流冲击斜面产生气动升力与水平切向分力，合力矩驱动中心竹针转轴旋转，堪称现代燃气轮机最早的民间物理应用。</p>
                </div>
              </div>

              <div class="lp-item">
                <span class="lp-idx">叁</span>
                <div class="lp-info">
                  <b>点光源漫射正投影 (Point-Source Shadow Casting)</b>
                  <p>细窄红烛充当点光源，光线射向内影轮上的精雕剪纸，在半透宣纸绢窗上投下边缘柔和的动态剪影，如真似幻。</p>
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
 * v3「朱墨刻本」宋代走马灯工坊样式体系
 * ===================================================================== */
.zmd-page {
  min-height: 100vh;
  background-color: var(--color-bg, #f4efe6);
  color: var(--color-text, #1c1815);
  display: flex;
  flex-direction: column;
  position: relative;
  user-select: none;
}

/* 顶栏 */
.zmd-head {
  border-bottom: 2px solid var(--color-ink, #231f1d);
  background: var(--color-surface, #ece5d8);
  padding: 0.75rem 1.5rem;
}
.zmd-head-wrap {
  max-width: 1380px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.zmd-back {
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
.zmd-back:hover {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
}
.zmd-title-box {
  text-align: center;
}
.zmd-fishtail {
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
.zmd-title {
  font-size: 1.32rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  margin: 0;
  font-family: 'Songti SC', 'SimSun', serif;
}
.zmd-subtitle {
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0.2rem 0 0;
}
.zmd-act-btn {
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
.zmd-act-btn:hover,
.zmd-act-btn.active {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
  background: rgba(184, 59, 38, 0.08);
}

/* 主双区工作矩阵 */
.zmd-workbench {
  max-width: 1380px;
  width: 100%;
  margin: 1.5rem auto;
  padding: 0 1.5rem;
  display: grid;
  grid-template-columns: 1.15fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

/* 左区：舞台卡片 */
.zmd-stage-section {
  display: flex;
  flex-direction: column;
}
.stage-card {
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 3px;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.stage-header {
  padding: 0.65rem 1rem;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.82rem;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.header-tags {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.lamp-tag {
  font-weight: 600;
  color: var(--color-ink, #231f1d);
}
.tag-sep {
  opacity: 0.4;
}
.rpm-tag {
  color: #a46d18;
  font-family: monospace;
  font-weight: bold;
}
.view-switchers {
  display: flex;
  gap: 0.35rem;
}
.vs-btn {
  padding: 0.25rem 0.65rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-card, #fbf8f2);
  font-size: 0.76rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.vs-btn.active {
  border-color: var(--color-vermilion, #b83b26);
  background: rgba(184, 59, 38, 0.1);
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}

/* 走马灯 3D 舞台视口 */
.lamp-scene {
  height: 520px;
  background: radial-gradient(circle, #2d231b 0%, #17120e 100%);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  touch-action: none;
  border-bottom: 1px solid var(--color-border, #cfc6b6);
}
.lamp-scene:active {
  cursor: grabbing;
}

/* 环境暖辉 */
.lamp-ambient-glow {
  position: absolute;
  width: 440px;
  height: 440px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(245, 155, 45, 0.4) 0%, rgba(200, 80, 20, 0.15) 55%, transparent 75%);
  filter: blur(28px);
  pointer-events: none;
  transition: opacity 0.3s ease;
}

/* 走马灯整体装配体 */
.lamp-structure {
  width: 320px;
  height: 460px;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: transform 0.4s ease;
}

/* 视角变体 */
.view-top .lamp-structure {
  transform: perspective(600px) rotateX(60deg) scale(0.9);
}
.view-inside .lamp-structure {
  transform: scale(1.1);
}
.view-inside .octagonal-frame {
  opacity: 0.2;
}
.view-inside .paper-windows {
  opacity: 0.4;
}

/* 顶部宝盖 */
.lamp-roof {
  width: 240px;
  height: 42px;
  position: relative;
  background: linear-gradient(to bottom, #543825 0%, #3a2517 100%);
  border-radius: 8px 8px 0 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.6);
  border: 1px solid #735038;
}
.roof-crown {
  position: absolute;
  top: -12px;
  left: 50%;
  transform: translateX(-50%);
  width: 32px;
  height: 14px;
  background: #a98038;
  border-radius: 6px 6px 0 0;
  border: 1px solid #d4a754;
}
.roof-eaves {
  position: absolute;
  bottom: -4px;
  inset-inline: 0;
  height: 8px;
  background: #2b1a10;
}

/* 热对流风轮 */
.turbine-assembly {
  position: absolute;
  top: 36px;
  width: 140px;
  height: 140px;
  z-index: 10;
  pointer-events: none;
  transform-style: preserve-3d;
}
.turbine-hub {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 18px;
  height: 18px;
  background: #d4a754;
  border-radius: 50%;
  box-shadow: 0 0 6px rgba(0, 0, 0, 0.6);
}
.turbine-vane {
  position: absolute;
  top: 50%;
  left: 50%;
  transform-origin: center center;
}
.vane-blade {
  display: block;
  width: 14px;
  height: 38px;
  background: linear-gradient(to top, rgba(235, 220, 195, 0.85) 0%, rgba(255, 248, 235, 0.95) 100%);
  border: 1px solid #ab9273;
  border-radius: 2px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.35);
}

/* 主灯身框架 */
.lamp-body {
  width: 220px;
  height: 320px;
  position: relative;
  background: rgba(20, 14, 10, 0.4);
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.8);
  overflow: hidden;
}

/* 八角立柱 */
.octagonal-frame {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 8;
}
.frame-pillar {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 6px;
  background: linear-gradient(to right, #6b472e 0%, #432a1a 100%);
  border-right: 1px solid #855c3e;
}

/* 宣纸绢窗与剪影 */
.paper-windows {
  position: absolute;
  inset: 0;
  background: rgba(255, 240, 215, 0.15);
  backdrop-filter: blur(1px);
  overflow: hidden;
  z-index: 5;
}

/* 旋转内影轮剪影带 */
.inner-silhouette-strip {
  position: absolute;
  top: 25px;
  height: 270px;
  display: flex;
  gap: 24px;
  align-items: center;
  will-change: transform;
}
.shadow-figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 60px;
  color: #170f0a;
  filter: drop-shadow(0 0 8px rgba(0, 0, 0, 0.85));
}
.shadow-glyph {
  font-size: 2.8rem;
  line-height: 1;
}
.shadow-label {
  font-size: 0.72rem;
  font-family: 'Songti SC', 'SimSun', serif;
  font-weight: bold;
  letter-spacing: 0.1em;
  color: #2b180d;
  margin-top: 4px;
  background: rgba(255, 255, 255, 0.4);
  padding: 1px 4px;
  border-radius: 2px;
}

/* 烛光柔和漫射池 */
.projection-light-pool {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at center, rgba(255, 200, 100, 0.45) 0%, rgba(220, 100, 30, 0.2) 60%, transparent 80%);
  pointer-events: none;
  mix-blend-mode: color-dodge;
  transition: opacity 0.2s ease;
}

/* 内部蜡烛座 */
.candle-stand {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 80px;
  height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  z-index: 3;
}
.bronze-tray {
  width: 68px;
  height: 10px;
  background: #735832;
  border-radius: 4px;
  border: 1px solid #ab8c56;
}
.red-candle {
  width: 22px;
  height: 80px;
  background: linear-gradient(to right, #ab281b 0%, #7d180e 100%);
  border-radius: 3px 3px 0 0;
  position: relative;
  display: flex;
  justify-content: center;
  box-shadow: inset 0 0 6px rgba(0, 0, 0, 0.4);
}
.candle-wick {
  position: absolute;
  top: -12px;
  width: 2px;
  height: 14px;
  background: #2b2520;
  display: flex;
  justify-content: center;
}
.wick-carbon {
  position: absolute;
  top: 0;
  background: #110e0c;
  border-radius: 50%;
  box-shadow: 0 0 4px #ff5522;
}

/* 烛火 */
.flame-container {
  position: absolute;
  top: -34px;
  width: 18px;
  height: 32px;
  pointer-events: none;
}
.flame-outer {
  position: absolute;
  inset: 0;
  border-radius: 50% 50% 35% 35%;
  background: radial-gradient(circle at 50% 80%, #ffbb33 0%, #ff5511 60%, transparent 80%);
  filter: blur(1.5px);
}
.flame-inner {
  position: absolute;
  inset: 3px;
  border-radius: 50% 50% 35% 35%;
  background: radial-gradient(circle at 50% 75%, #ffffff 0%, #ffe066 60%, transparent 90%);
}
.flame-core {
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 6px;
  height: 8px;
  background: #4477ff;
  border-radius: 50%;
  opacity: 0.65;
}

/* 热对流上升微泡粒子 */
.thermal-convection-layer {
  position: absolute;
  top: -80px;
  width: 100%;
  height: 140px;
  pointer-events: none;
}
.thermal-bubble {
  position: absolute;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 210, 110, 0.45) 0%, transparent 80%);
  filter: blur(2px);
}
.spark-bubble {
  position: absolute;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: #ffea78;
  box-shadow: 0 0 6px #ff7722;
}

/* 底部红木底座 */
.lamp-base {
  width: 250px;
  height: 36px;
  background: linear-gradient(to bottom, #432a1a 0%, #2b1a10 100%);
  border-radius: 0 0 6px 6px;
  border: 1px solid #6b472e;
  position: relative;
}
.base-tassels {
  position: absolute;
  bottom: -18px;
  inset-inline: 16px;
  display: flex;
  justify-content: space-around;
}
.tassel-drop {
  width: 4px;
  height: 20px;
  background: linear-gradient(to bottom, #a9281e 0%, #68150e 100%);
  border-radius: 1px;
}

.scene-hints {
  position: absolute;
  bottom: 0.8rem;
  font-size: 0.76rem;
  color: rgba(255, 255, 255, 0.75);
  background: rgba(0, 0, 0, 0.45);
  padding: 0.25rem 0.85rem;
  border-radius: 20px;
  backdrop-filter: blur(4px);
  pointer-events: none;
}

/* 案头交互工具条 */
.desk-tools-bar {
  padding: 0.75rem 1.2rem;
  background: var(--color-card, #fbf8f2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.dt-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.tool-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.85rem;
  border: 1px solid var(--color-border, #cfc6b6);
  background: var(--color-surface, #ece5d8);
  color: var(--color-text, #1c1815);
  font-size: 0.82rem;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.2s ease;
}
.tool-btn:hover {
  border-color: var(--color-vermilion, #b83b26);
  color: var(--color-vermilion, #b83b26);
}
.dt-slider-label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.82rem;
  font-weight: 600;
}
.flame-slider {
  width: 110px;
  accent-color: var(--color-vermilion, #b83b26);
  cursor: pointer;
}
.val-txt {
  font-family: monospace;
  color: var(--color-vermilion, #b83b26);
}

/* 右区：剧目与考据卡片 */
.zmd-control-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.plays-card, .lore-scroll-card {
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 3px;
  padding: 1.2rem;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.05);
}
.pc-head, .lsc-head {
  margin-bottom: 0.85rem;
}
.pc-badge, .lsc-mark {
  font-size: 0.76rem;
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
  letter-spacing: 0.1em;
}
.pc-title, .lsc-title {
  font-size: 1.15rem;
  margin: 0.2rem 0;
  font-family: 'Songti SC', 'SimSun', serif;
}
.pc-desc {
  font-size: 0.78rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0;
}

.plays-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.8rem;
  margin-bottom: 1rem;
}
.play-item {
  background: var(--color-card, #fbf8f2);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 2px;
  padding: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
}
.play-item:hover, .play-item.active {
  border-color: var(--color-vermilion, #b83b26);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(184, 59, 38, 0.12);
}
.pi-tag {
  font-size: 0.72rem;
  color: var(--color-vermilion, #b83b26);
  font-weight: 600;
}
.pi-title {
  display: block;
  font-size: 0.92rem;
  font-family: 'Songti SC', 'SimSun', serif;
  margin: 0.15rem 0 0.35rem;
}
.pi-desc {
  font-size: 0.74rem;
  color: var(--color-text-muted, #7c7267);
  line-height: 1.45;
  margin: 0;
}

.char-strip-box {
  background: var(--color-card, #fbf8f2);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 2px;
  padding: 0.75rem;
}
.csb-title {
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--color-ink, #231f1d);
  display: block;
  margin-bottom: 0.4rem;
}
.csb-list {
  display: flex;
  gap: 0.6rem;
  overflow-x: auto;
  padding-bottom: 0.3rem;
}
.csb-item {
  min-width: 60px;
  background: var(--color-surface, #ece5d8);
  border: 1px solid var(--color-border, #cfc6b6);
  border-radius: 2px;
  padding: 0.4rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.csb-glyph {
  font-size: 1.5rem;
}
.csb-char {
  font-size: 0.76rem;
  font-weight: bold;
  margin: 2px 0;
}
.csb-detail {
  font-size: 0.68rem;
  color: var(--color-text-muted, #7c7267);
}

/* 诗词长卷 */
.song-poem {
  background: var(--color-card, #fbf8f2);
  border-left: 3px solid var(--color-vermilion, #b83b26);
  padding: 0.8rem 1rem;
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 0.88rem;
  line-height: 1.6;
  color: var(--color-text, #1c1815);
  margin-bottom: 1rem;
}
.poem-author {
  display: block;
  text-align: right;
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  margin-top: 0.35rem;
}

.lore-points {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.lp-item {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
}
.lp-idx {
  font-family: serif;
  font-size: 1.05rem;
  font-weight: bold;
  color: var(--color-vermilion, #b83b26);
  line-height: 1;
}
.lp-info b {
  font-size: 0.85rem;
  color: var(--color-text, #1c1815);
}
.lp-info p {
  font-size: 0.76rem;
  color: var(--color-text-muted, #7c7267);
  margin: 0.2rem 0 0;
  line-height: 1.5;
}

/* 移动端与窄屏自适应 */
@media (max-width: 1024px) {
  .zmd-workbench {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .lamp-scene {
    height: 420px;
  }
  .lamp-structure {
    transform: scale(0.85);
  }
  .plays-grid {
    grid-template-columns: 1fr;
  }
}
</style>
