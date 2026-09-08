<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { sfx, isSoundOn } from '../lib/sfx'

const router = useRouter()

// 盆器型号
interface BasinType {
  id: string
  name: string
  dynasty: string
  desc: string
  baseFreq: number
  dragons: number
  material: string
}

const BASINS: BasinType[] = [
  {
    id: 'shuangyu',
    name: '南宋绍兴御府双鱼洗',
    dynasty: '南宋 · 绍兴年造',
    desc: '内底双鱼首尾相衔，浮雕游鳞。双手搓摩双耳，四波腹处水柱腾空数寸。',
    baseFreq: 130.81, // C3
    dragons: 4,
    material: '熟青铜 · 铜绿温润',
  },
  {
    id: 'silong',
    name: '汉建武青铜四龙喷水洗',
    dynasty: '东汉 · 建武年造',
    desc: '盆底铸凸起四神龙，龙口正对驻波波腹。自激共鸣时四龙同时喷涌水箭。',
    baseFreq: 110.00, // A2
    dragons: 4,
    material: '古青铜 · 苍绿沉穆',
  },
  {
    id: 'xuande',
    name: '明宣德洒金海水龙洗',
    dynasty: '明 · 宣德御制',
    desc: '胎体沉厚，金斑错落。高Q值青铜合金，龙吟金声穿透力极强。',
    baseFreq: 146.83, // D3
    dragons: 4,
    material: '宣德红铜 · 点金斑驳',
  },
]

const currentBasinIndex = ref(0)
const currentBasin = computed(() => BASINS[currentBasinIndex.value]!)

// 水深选项 (深浅影响固有共振频率与水柱高度)
type WaterLevel = 'shallow' | 'medium' | 'deep'
const waterLevel = ref<WaterLevel>('medium')

const waterDepthParams = computed(() => {
  switch (waterLevel.value) {
    case 'shallow':
      return { label: '浅水三寸', pitchMult: 1.25, splashScale: 1.35, sprayHeight: 8.5, damping: 0.045 }
    case 'medium':
      return { label: '平水六寸', pitchMult: 1.0, splashScale: 1.0, sprayHeight: 6.2, damping: 0.038 }
    case 'deep':
      return { label: '满水九寸', pitchMult: 0.82, splashScale: 0.75, sprayHeight: 4.8, damping: 0.032 }
  }
})

// 辅助模式开关
const showChladniLines = ref(true)
const slowMotion = ref(false)
const autoRubbing = ref(false)

// 摩擦力学与物理共振系统
const resonanceEnergy = ref(0) // 0.0 ~ 1.0
const rubSpeed = ref(0)
const lastRubTime = ref(0)
const activeHandle = ref<'left' | 'right' | null>(null)
const fountainHeight = ref(0) // 寸 (0 ~ 8)
const isSpouting = ref(false)
const resonantPitch = computed(() => {
  return (currentBasin.value.baseFreq * waterDepthParams.value.pitchMult).toFixed(1)
})

// 水花粒子系统
interface WaterDroplet {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  alpha: number
  life: number
  maxLife: number
}

interface SurfaceRipple {
  x: number
  y: number
  radius: number
  maxRadius: number
  alpha: number
}

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animFrameId: number | null = null
const droplets: WaterDroplet[] = []
const ripples: SurfaceRipple[] = []

// 双耳摩擦状态跟踪
let leftHandleY = 0
let rightHandleY = 0
let lastLeftPointerY = 0
let lastRightPointerY = 0
let lastRubHand: 'left' | 'right' | null = null
let alternatingBonus = 1.0
let audioIntervalTimer: number | null = null

// 搓摩把手触发
function handlePointerDown(handle: 'left' | 'right', e: PointerEvent): void {
  activeHandle.value = handle
  const target = e.currentTarget as HTMLElement | null
  if (target) {
    target.setPointerCapture(e.pointerId)
  }
  if (handle === 'left') lastLeftPointerY = e.clientY
  else lastRightPointerY = e.clientY
  lastRubTime.value = performance.now()
}

function handlePointerMove(handle: 'left' | 'right', e: PointerEvent): void {
  if (activeHandle.value !== handle) return
  const now = performance.now()
  const dt = Math.max(8, now - lastRubTime.value)
  const prevY = handle === 'left' ? lastLeftPointerY : lastRightPointerY
  const dy = Math.abs(e.clientY - prevY)
  
  if (handle === 'left') {
    leftHandleY += (e.clientY - lastLeftPointerY) * 0.15
    lastLeftPointerY = e.clientY
  } else {
    rightHandleY += (e.clientY - lastRightPointerY) * 0.15
    lastRightPointerY = e.clientY
  }

  const speed = (dy / dt) * 16 // 归一化手速
  rubSpeed.value = Math.min(3.5, speed)

  // 双手交替搓摩奖励机制 (真正古法双手对称/交替搓摩)
  if (lastRubHand && lastRubHand !== handle) {
    alternatingBonus = Math.min(2.0, alternatingBonus + 0.15)
  } else {
    alternatingBonus = Math.max(0.8, alternatingBonus - 0.05)
  }
  lastRubHand = handle

  // 自激振动能量输入方程：E_input = k * v * alternatingBonus
  if (speed > 0.2) {
    const energyInput = 0.045 * Math.min(2.0, speed) * alternatingBonus
    resonanceEnergy.value = Math.min(1.0, resonanceEnergy.value + energyInput)
    
    // 摩擦声
    if (Math.random() < 0.35) {
      sfx.bronzeRub(speed, 0.045)
    }
  }

  lastRubTime.value = now
}

function handlePointerUp(handle: 'left' | 'right', e: PointerEvent): void {
  if (activeHandle.value === handle) {
    activeHandle.value = null
  }
  const target = e.currentTarget as HTMLElement | null
  if (target && target.hasPointerCapture(e.pointerId)) {
    target.releasePointerCapture(e.pointerId)
  }
}

// 轻叩盆沿
function tapRim(): void {
  sfx.ceramicTap(waterDepthParams.value.pitchMult, 0.08)
  sfx.chime(currentBasin.value.baseFreq * waterDepthParams.value.pitchMult * 2, 1.2, 0.06)
  resonanceEnergy.value = Math.min(1.0, resonanceEnergy.value + 0.12)
  addCenterRipple(0, 0, 0.6)
}

// 添水一瓢
function pourWater(): void {
  sfx.waterPour(0.08)
  sfx.waterRipple(0.06)
  for (let i = 0; i < 5; i++) {
    const rx = (Math.random() - 0.5) * 60
    const ry = (Math.random() - 0.5) * 60
    setTimeout(() => {
      addCenterRipple(rx, ry, 0.8)
    }, i * 70)
  }
}

function addCenterRipple(x: number, y: number, alpha: number): void {
  ripples.push({
    x,
    y,
    radius: 4,
    maxRadius: 110 + Math.random() * 30,
    alpha,
  })
}

// 切换盆器
function switchBasin(idx: number): void {
  currentBasinIndex.value = idx
  resonanceEnergy.value = 0
  sfx.luopanClick(0.06)
  sfx.chime(currentBasin.value.baseFreq, 1.4, 0.07)
}

// 切换水深
function selectWaterLevel(level: WaterLevel): void {
  waterLevel.value = level
  sfx.waterRipple(0.06)
  sfx.tick()
}

// 自动搓摩推演
function toggleAutoRubbing(): void {
  autoRubbing.value = !autoRubbing.value
  sfx.toggle()
  if (autoRubbing.value) {
    sfx.bronzeRub(1.5, 0.05)
  }
}

// 产生喷水水滴
function spawnDroplets(dragonIdx: number, intensity: number): void {
  const angles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]
  const baseAngle = angles[dragonIdx % 4]!
  const mouthRadius = 88 // 龙口在盆底的径向距离
  const originX = Math.cos(baseAngle) * mouthRadius
  const originY = Math.sin(baseAngle) * mouthRadius

  // 喷涌数量取决于共振强度
  const count = Math.floor(3 + intensity * 6)
  for (let i = 0; i < count; i++) {
    // 速度矢量朝向盆中心且向上喷射
    const spread = (Math.random() - 0.5) * 0.4
    const speedH = (1.5 + Math.random() * 2.8) * intensity
    const speedV = (3.5 + Math.random() * 4.5) * intensity * waterDepthParams.value.splashScale

    droplets.push({
      x: originX + (Math.random() - 0.5) * 8,
      y: originY + (Math.random() - 0.5) * 8,
      z: 0,
      vx: -Math.cos(baseAngle + spread) * speedH,
      vy: -Math.sin(baseAngle + spread) * speedH,
      vz: speedV,
      size: 1.8 + Math.random() * 2.2,
      alpha: 0.85 + Math.random() * 0.15,
      life: 0,
      maxLife: 40 + Math.floor(Math.random() * 30),
    })
  }

  // 偶尔产生小水花音效
  if (Math.random() < 0.25) {
    sfx.waterDropletSplash(0.035 * intensity)
  }
}

// 主绘制循环 (物理模拟 + Canvas 2D 渲染)
function render(): void {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = canvas.width
  const height = canvas.height
  const cx = width / 2
  const cy = height / 2
  const basinRadius = 145

  ctx.clearRect(0, 0, width, height)

  const timeScale = slowMotion.value ? 0.3 : 1.0

  // 1. 自动搓摩机械震荡输入
  if (autoRubbing.value) {
    const t = performance.now() * 0.004
    rubSpeed.value = 1.6 + 0.4 * Math.sin(t * 3.5)
    resonanceEnergy.value = Math.min(1.0, resonanceEnergy.value + 0.012)
    leftHandleY = Math.sin(t * 7) * 8
    rightHandleY = -Math.sin(t * 7) * 8
    if (Math.random() < 0.12) {
      sfx.bronzeRub(1.2, 0.03)
    }
  } else {
    // 摩擦停止后，阻尼衰减
    const now = performance.now()
    if (now - lastRubTime.value > 120) {
      rubSpeed.value = Math.max(0, rubSpeed.value * 0.92)
      resonanceEnergy.value = Math.max(0, resonanceEnergy.value - waterDepthParams.value.damping * timeScale)
    }
    leftHandleY *= 0.9
    rightHandleY *= 0.9
  }

  const energy = resonanceEnergy.value
  isSpouting.value = energy > 0.35
  fountainHeight.value = parseFloat((energy * waterDepthParams.value.sprayHeight).toFixed(1))

  // 2. 绘制青铜双耳把手 (Left & Right Handles)
  ctx.save()
  ctx.translate(cx, cy)

  // 绘制左把手 (西耳)
  ctx.save()
  ctx.translate(-basinRadius - 20, leftHandleY)
  const gradLeft = ctx.createLinearGradient(-15, -45, 15, 45)
  gradLeft.addColorStop(0, '#5a6b57')
  gradLeft.addColorStop(0.5, '#2e382b')
  gradLeft.addColorStop(1, '#687864')
  ctx.fillStyle = gradLeft
  ctx.strokeStyle = '#1d241b'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(-16, -42, 24, 84, 8)
  ctx.fill()
  ctx.stroke()
  // 搓摩接触水光反光
  if (activeHandle.value === 'left' || autoRubbing.value) {
    ctx.fillStyle = 'rgba(210, 240, 220, 0.45)'
    ctx.fillRect(-12, -36, 16, 72)
  }
  ctx.restore()

  // 绘制右把手 (东耳)
  ctx.save()
  ctx.translate(basinRadius + 20, rightHandleY)
  const gradRight = ctx.createLinearGradient(-15, -45, 15, 45)
  gradRight.addColorStop(0, '#5a6b57')
  gradRight.addColorStop(0.5, '#2e382b')
  gradRight.addColorStop(1, '#687864')
  ctx.fillStyle = gradRight
  ctx.strokeStyle = '#1d241b'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(-8, -42, 24, 84, 8)
  ctx.fill()
  ctx.stroke()
  if (activeHandle.value === 'right' || autoRubbing.value) {
    ctx.fillStyle = 'rgba(210, 240, 220, 0.45)'
    ctx.fillRect(-4, -36, 16, 72)
  }
  ctx.restore()

  // 3. 绘制青铜盆外壁与折沿 (Cast Bronze Basin Rim)
  ctx.beginPath()
  ctx.arc(0, 0, basinRadius + 14, 0, Math.PI * 2)
  const rimGrad = ctx.createRadialGradient(0, 0, basinRadius - 5, 0, 0, basinRadius + 14)
  rimGrad.addColorStop(0, '#3a4437')
  rimGrad.addColorStop(0.6, '#4f5c4a')
  rimGrad.addColorStop(1, '#283125')
  ctx.fillStyle = rimGrad
  ctx.fill()
  ctx.strokeStyle = '#1a2217'
  ctx.lineWidth = 4
  ctx.stroke()

  // 盆壁金石雷纹装饰圈
  ctx.beginPath()
  ctx.arc(0, 0, basinRadius + 6, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(180, 160, 110, 0.35)'
  ctx.lineWidth = 2
  ctx.stroke()

  // 4. 水体背景 (Water Body with Basin Bottom Pattern)
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, basinRadius, 0, Math.PI * 2)
  ctx.clip()

  // 盆底青铜色
  const bottomGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, basinRadius)
  if (currentBasinIndex.value === 0) {
    // 双鱼洗温润铜绿
    bottomGrad.addColorStop(0, '#1c2e26')
    bottomGrad.addColorStop(0.7, '#13221b')
    bottomGrad.addColorStop(1, '#0c1611')
  } else if (currentBasinIndex.value === 1) {
    // 汉四龙洗苍绿
    bottomGrad.addColorStop(0, '#1a2b28')
    bottomGrad.addColorStop(0.7, '#101d1a')
    bottomGrad.addColorStop(1, '#0b1310')
  } else {
    // 宣德洒金
    bottomGrad.addColorStop(0, '#2e2618')
    bottomGrad.addColorStop(0.7, '#1e180d')
    bottomGrad.addColorStop(1, '#110d06')
  }
  ctx.fillStyle = bottomGrad
  ctx.fill()

  // 盆底中央浮雕图腾 (双鱼戏珠 或 四龙)
  ctx.save()
  const wobble = Math.sin(performance.now() * 0.003) * (energy * 3)
  ctx.rotate(wobble * 0.05)

  if (currentBasinIndex.value === 0) {
    // 双鱼浮雕
    ctx.strokeStyle = 'rgba(160, 195, 170, 0.35)'
    ctx.lineWidth = 3
    // 鱼一 (南)
    ctx.beginPath()
    ctx.ellipse(0, 32, 28, 14, Math.PI * 0.15, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(25, 36)
    ctx.lineTo(44, 42)
    ctx.lineTo(40, 26)
    ctx.closePath()
    ctx.stroke()
    // 鱼二 (北)
    ctx.beginPath()
    ctx.ellipse(0, -32, 28, 14, -Math.PI * 0.85, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-25, -36)
    ctx.lineTo(-44, -42)
    ctx.lineTo(-40, -26)
    ctx.closePath()
    ctx.stroke()
    // 宝珠
    ctx.beginPath()
    ctx.arc(0, 0, 7, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(230, 200, 130, 0.45)'
    ctx.fill()
  } else {
    // 四龙龙首图腾
    const angles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]
    angles.forEach((ang) => {
      ctx.save()
      ctx.rotate(ang)
      ctx.strokeStyle = 'rgba(175, 200, 160, 0.38)'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(60, 0, 18, 0, Math.PI * 2)
      ctx.stroke()
      // 龙角与龙须
      ctx.beginPath()
      ctx.moveTo(76, 0)
      ctx.lineTo(88, 0)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(88, 0, 3.5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(240, 180, 100, 0.5)'
      ctx.fill()
      ctx.restore()
    })
  }
  ctx.restore()

  // 5. 水面驻波四极子干涉条纹 (Chladni Standing Waves & Nodal Lines)
  // W(r, theta) = A * J2(kr) * cos(2 theta) * sin(omega t)
  const waveTime = performance.now() * 0.015
  const waveAmp = energy * 18

  if (energy > 0.05) {
    ctx.save()
    // 绘制波腹高亮区域 (4 Antinodes at 45°, 135°, 225°, 315°)
    const waveGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, basinRadius)
    waveGrad.addColorStop(0, 'rgba(180, 235, 220, 0.03)')
    waveGrad.addColorStop(0.6, `rgba(180, 240, 225, ${(0.12 * energy).toFixed(2)})`)
    waveGrad.addColorStop(1, `rgba(140, 210, 190, ${(0.05 * energy).toFixed(2)})`)
    ctx.fillStyle = waveGrad
    ctx.fill()

    // 绘制法拉第毛细波纹 (Faraday Instability Ripple Rings)
    const ringCount = 5
    for (let r = 1; r <= ringCount; r++) {
      const rad = 25 + r * 22 + Math.sin(waveTime + r) * (waveAmp * 0.4)
      ctx.beginPath()
      ctx.arc(0, 0, Math.max(5, rad), 0, Math.PI * 2)
      ctx.strokeStyle = `rgba(215, 245, 235, ${(0.18 * energy * (1 - r / ringCount)).toFixed(2)})`
      ctx.lineWidth = 1.5 + energy * 1.5
      ctx.stroke()
    }
    ctx.restore()
  }

  // 6. 克拉尼节线显影 (Chladni Nodal Lines)
  if (showChladniLines.value) {
    ctx.save()
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)'
    ctx.setLineDash([4, 4])
    ctx.lineWidth = 1.5
    // 水平与垂直波节线 (0° 与 90°)
    ctx.beginPath()
    ctx.moveTo(-basinRadius, 0)
    ctx.lineTo(basinRadius, 0)
    ctx.moveTo(0, -basinRadius)
    ctx.lineTo(0, basinRadius)
    ctx.stroke()
    ctx.setLineDash([])

    // 标出四波节 (N) 与四波腹 (A)
    ctx.font = '10px serif'
    ctx.fillStyle = 'rgba(212, 175, 55, 0.75)'
    ctx.fillText('节线 (零振幅)', 12, -basinRadius + 16)
    ctx.restore()
  }

  // 7. 水面落入水波波纹更新与渲染 (Surface Ripples)
  for (let i = ripples.length - 1; i >= 0; i--) {
    const rip = ripples[i]!
    rip.radius += 1.8 * timeScale
    rip.alpha -= 0.016 * timeScale
    if (rip.alpha <= 0 || rip.radius >= rip.maxRadius) {
      ripples.splice(i, 1)
      continue
    }
    ctx.beginPath()
    ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(200, 240, 230, ${rip.alpha.toFixed(2)})`
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  // 8. 龙口喷射水滴粒子系统 (Fountain Droplets)
  if (isSpouting.value) {
    // 四个波腹点龙口同步喷射水花
    for (let d = 0; d < 4; d++) {
      spawnDroplets(d, energy)
    }
  }

  // 更新水滴物理：x, y, z 与重力 g
  const g = 0.18 * timeScale
  for (let i = droplets.length - 1; i >= 0; i--) {
    const drop = droplets[i]!
    drop.x += drop.vx * timeScale
    drop.y += drop.vy * timeScale
    drop.z += drop.vz * timeScale
    drop.vz -= g
    drop.life += timeScale

    // 水滴回落到水面 (z <= 0 且生命超过 6 帧)
    if (drop.z <= 0 && drop.life > 6) {
      // 激起水花涟漪
      addCenterRipple(drop.x, drop.y, 0.35 * energy)
      droplets.splice(i, 1)
      continue
    }

    if (drop.life > drop.maxLife) {
      droplets.splice(i, 1)
      continue
    }

    // 绘制水滴 (根据高度 z 进行三维正交透视投影与阴影)
    // 投影阴影在水面上
    ctx.beginPath()
    ctx.arc(drop.x, drop.y, drop.size * 0.7, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(10, 25, 20, 0.28)'
    ctx.fill()

    // 水滴实体 (向上抬升 -z)
    const dropY = drop.y - drop.z
    ctx.beginPath()
    ctx.arc(drop.x, dropY, drop.size, 0, Math.PI * 2)
    const dropGrad = ctx.createRadialGradient(drop.x - 0.5, dropY - 0.5, 0, drop.x, dropY, drop.size)
    dropGrad.addColorStop(0, '#ffffff')
    dropGrad.addColorStop(0.5, '#c8f0e4')
    dropGrad.addColorStop(1, '#6eb6a2')
    ctx.fillStyle = dropGrad
    ctx.fill()
  }

  ctx.restore() // 恢复剪裁区域

  // 9. 盆沿水光与青铜高光
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, basinRadius, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()

  ctx.restore() // 恢复全局画布原点

  animFrameId = requestAnimationFrame(render)
}

// 周期性连续自激声学合成驱动
function startContinuousAudioLoop(): void {
  audioIntervalTimer = window.setInterval(() => {
    if (!isSoundOn()) return
    const e = resonanceEnergy.value
    if (e > 0.15) {
      // 龙吟基音与泛音谐振
      sfx.dragonResonance(e, waterDepthParams.value.pitchMult, 0.07 * e)
    }
    if (e > 0.5) {
      // 四龙激水如沸飞瀑喷涌声
      sfx.waterFountainGush(0.06 * e)
    }
  }, 280)
}

onMounted(() => {
  sfx.chime(currentBasin.value.baseFreq, 1.4, 0.06)
  render()
  startContinuousAudioLoop()
})

onBeforeUnmount(() => {
  if (animFrameId) cancelAnimationFrame(animFrameId)
  if (audioIntervalTimer) clearInterval(audioIntervalTimer)
})
</script>

<template>
  <div class="longxi-workbench">
    <div class="lx-container safe-x">
      <!-- 页面版口 -->
      <header class="lx-header">
        <div class="lx-colophon">
          <span class="lx-colo-tag">大宋天工重器 · 卷二十六</span>
          <span class="lx-colo-divider">/</span>
          <span class="lx-colo-title">大宋青铜龙洗 · 摩擦共振喷水工坊</span>
          <span class="lx-colo-divider">/</span>
          <span class="lx-colo-date">绍兴御府法物</span>
        </div>

        <div class="lx-title-row">
          <div class="lx-title-group">
            <h1 class="lx-title">青铜双鱼龙洗</h1>
            <p class="lx-subtitle">双手搓摩双耳，自激驻波四极共振，激水如沸，龙吟出跃</p>
          </div>
          <div class="lx-actions">
            <button class="lx-btn ghost" @click="router.push('/duobaoge')">
              ← 案头多宝阁
            </button>
            <button class="lx-btn primary" @click="toggleAutoRubbing">
              {{ autoRubbing ? '停止自动搓摩' : '⚙️ 自动搓摩推演' }}
            </button>
          </div>
        </div>
      </header>

      <!-- 主工坊分栏：左侧主操作台与龙洗水池，右侧控制与物理面板 -->
      <div class="lx-grid">
        <!-- 龙洗核心推演盘 -->
        <div class="lx-stage-card">
          <!-- 顶部状态指示栏 -->
          <div class="lx-stage-head">
            <div class="lx-indicator-group">
              <span class="ind-pill" :class="{ active: resonanceEnergy > 0.35 }">
                {{ resonanceEnergy > 0.8 ? '四龙飞跃 · 激水如沸' : resonanceEnergy > 0.35 ? '驻波涌起 · 细雾微溅' : '水面初平 · 凝如明镜' }}
              </span>
              <span class="ind-stat">
                共振度：<b>{{ (resonanceEnergy * 100).toFixed(0) }}%</b>
              </span>
              <span class="ind-stat">
                喷射高度：<b>{{ fountainHeight }} 寸</b>
              </span>
              <span class="ind-stat">
                基音：<b>{{ resonantPitch }} Hz</b>
              </span>
            </div>

            <div class="lx-stage-quick-btns">
              <button class="sq-btn" title="轻叩铜壁" @click="tapRim">
                叩铜辨声
              </button>
              <button class="sq-btn" title="添水一瓢" @click="pourWater">
                添水一瓢
              </button>
            </div>
          </div>

          <!-- 双耳把手与水池交互视窗 -->
          <div class="lx-canvas-wrapper">
            <!-- 左耳搓摩热区 (西耳) -->
            <div
              class="handle-touch-zone left"
              :class="{ active: activeHandle === 'left' }"
              @pointerdown="handlePointerDown('left', $event)"
              @pointermove="handlePointerMove('left', $event)"
              @pointerup="handlePointerUp('left', $event)"
              @pointercancel="handlePointerUp('left', $event)"
            >
              <div class="handle-guide">
                <span class="hg-arrow">▲</span>
                <span class="hg-label">搓摩左耳</span>
                <span class="hg-arrow">▼</span>
              </div>
            </div>

            <!-- Canvas 物理水体与青铜盆视口 -->
            <canvas
              ref="canvasRef"
              class="lx-canvas"
              width="480"
              height="440"
              @click="tapRim"
            ></canvas>

            <!-- 右耳搓摩热区 (东耳) -->
            <div
              class="handle-touch-zone right"
              :class="{ active: activeHandle === 'right' }"
              @pointerdown="handlePointerDown('right', $event)"
              @pointermove="handlePointerMove('right', $event)"
              @pointerup="handlePointerUp('right', $event)"
              @pointercancel="handlePointerUp('right', $event)"
            >
              <div class="handle-guide">
                <span class="hg-arrow">▲</span>
                <span class="hg-label">搓摩右耳</span>
                <span class="hg-arrow">▼</span>
              </div>
            </div>
          </div>

          <!-- 底部操作提示 -->
          <div class="lx-stage-hint">
            <span class="hint-icon">🤲</span>
            <span>操作指南：按住左耳或右耳<b>上下连续快速搓摩</b>。双手交替搓摩时能量成倍累积，达到共振阈值（35%）即触发龙口喷水。</span>
          </div>
        </div>

        <!-- 右侧物理与史料控制面板 -->
        <div class="lx-panel-card">
          <!-- 1. 盆器规制选择 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">器</span>
              <h3 class="sec-title">盆器法制选择</h3>
            </div>
            <div class="basin-list">
              <button
                v-for="(b, idx) in BASINS"
                :key="b.id"
                class="basin-btn"
                :class="{ active: currentBasinIndex === idx }"
                @click="switchBasin(idx)"
              >
                <div class="bb-name">{{ b.name }}</div>
                <div class="bb-sub">{{ b.dynasty }} ｜ {{ b.material }}</div>
              </button>
            </div>
          </section>

          <!-- 2. 水深调音与喷射参数 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">水</span>
              <h3 class="sec-title">水深调律 (水深与固有频率)</h3>
            </div>
            <div class="water-tabs">
              <button
                class="w-tab"
                :class="{ active: waterLevel === 'shallow' }"
                @click="selectWaterLevel('shallow')"
              >
                浅水三寸 (高脆·喷水极易)
              </button>
              <button
                class="w-tab"
                :class="{ active: waterLevel === 'medium' }"
                @click="selectWaterLevel('medium')"
              >
                平水六寸 (经典·双龙吐水)
              </button>
              <button
                class="w-tab"
                :class="{ active: waterLevel === 'deep' }"
                @click="selectWaterLevel('deep')"
              >
                满水九寸 (深沉·浑厚低音)
              </button>
            </div>
          </section>

          <!-- 3. 辅助观测模式 -->
          <section class="panel-section">
            <div class="section-head">
              <span class="sec-glyph">观</span>
              <h3 class="sec-title">物理观测与慢动作</h3>
            </div>
            <div class="toggle-row">
              <label class="toggle-item">
                <input v-model="showChladniLines" type="checkbox" />
                <span class="t-text">标示四极波节线与波腹 (Chladni)</span>
              </label>
              <label class="toggle-item">
                <input v-model="slowMotion" type="checkbox" />
                <span class="t-text">慢动作微观水滴轨迹 (0.3x)</span>
              </label>
            </div>
          </section>

          <!-- 4. 经典文献考据 -->
          <section class="panel-section scholarship">
            <div class="section-head">
              <span class="sec-glyph">考</span>
              <h3 class="sec-title">先贤典籍考证</h3>
            </div>
            <blockquote class="lx-quote">
              “世有双龙洗，灌水其中，摩其两耳，则水涌射如汤沸，龙吟隐隐，声若钟磬。盖两耳搓摩，自激振动与水体圆盆谐振，四腹激越而起。”
            </blockquote>
            <div class="lx-quote-author">—— 北宋 · 沈括《梦溪笔谈 · 乐律》</div>

            <div class="physics-note">
              <b>物理学解密：</b>双手摩擦把手产生自激振荡（Stick-Slip Oscillation）。当摩擦频率激发青铜盆固有弯曲模态（$m=2, n=0$ 四极子振型）时，盆壁形成四个波腹与四个波节。在波腹处，强烈的垂直加速度突破法拉第表面张力阈值，使水花自龙口激射跃空数寸。
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.longxi-workbench {
  min-height: 100vh;
  background: var(--color-bg, #f7f4ed);
  color: var(--color-text, #2a2421);
  padding: 1.5rem 1rem 3rem;
  box-sizing: border-box;
}

.lx-container {
  max-width: 1160px;
  margin: 0 auto;
}

/* 顶部版口 */
.lx-header {
  border-bottom: 2px solid var(--color-ink, #2a2421);
  padding-bottom: 1rem;
  margin-bottom: 1.5rem;
}

.lx-colophon {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.8rem;
  color: var(--color-text-muted, #7c6c5e);
  margin-bottom: 0.4rem;
  font-family: var(--font-display, "STKaiti", serif);
}

.lx-colo-tag {
  color: var(--color-vermilion, #b83b2e);
  font-weight: 700;
}

.lx-colo-divider {
  opacity: 0.4;
}

.lx-title-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
}

.lx-title {
  margin: 0;
  font-size: 1.85rem;
  font-weight: 800;
  font-family: var(--font-display, "STKaiti", serif);
  letter-spacing: 0.06em;
}

.lx-subtitle {
  margin: 0.3rem 0 0;
  font-size: 0.95rem;
  color: #5c4a3d;
}

.lx-actions {
  display: flex;
  gap: 0.75rem;
}

.lx-btn {
  padding: 0.45rem 1.1rem;
  border-radius: 3px;
  font-size: 0.88rem;
  font-family: inherit;
  cursor: pointer;
  transition: all 0.18s ease;
}

.lx-btn.primary {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border: 1px solid var(--color-vermilion, #b83b2e);
}

.lx-btn.primary:hover {
  background: #982a20;
}

.lx-btn.ghost {
  background: transparent;
  border: 1px solid rgba(140, 115, 85, 0.35);
  color: #5c4a3d;
}

.lx-btn.ghost:hover {
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

/* 主网格布局 */
.lx-grid {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 1.5rem;
  align-items: start;
}

@media (max-width: 900px) {
  .lx-grid {
    grid-template-columns: 1fr;
  }
}

/* 左侧舞台卡片 */
.lx-stage-card {
  background: #efebe2;
  border: 1px solid rgba(140, 115, 85, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  border-radius: 4px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.lx-stage-head {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed rgba(140, 115, 85, 0.25);
}

.lx-indicator-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.ind-pill {
  padding: 0.2rem 0.55rem;
  background: rgba(0, 0, 0, 0.05);
  border: 1px solid rgba(140, 115, 85, 0.2);
  border-radius: 3px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #5c4a3d;
}

.ind-pill.active {
  background: rgba(184, 59, 46, 0.12);
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

.ind-stat {
  font-size: 0.8rem;
  color: #6a584a;
}

.lx-stage-quick-btns {
  display: flex;
  gap: 0.4rem;
}

.sq-btn {
  padding: 0.25rem 0.6rem;
  font-size: 0.78rem;
  border: 1px solid rgba(140, 115, 85, 0.3);
  background: rgba(255, 255, 255, 0.6);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.sq-btn:hover {
  background: #fff;
  border-color: var(--color-vermilion, #b83b2e);
  color: var(--color-vermilion, #b83b2e);
}

/* 水池画布与双耳搓摩热区容器 */
.lx-canvas-wrapper {
  position: relative;
  width: 100%;
  max-width: 480px;
  display: flex;
  justify-content: center;
  align-items: center;
  user-select: none;
  touch-action: none;
}

.lx-canvas {
  width: 100%;
  height: auto;
  max-width: 480px;
  display: block;
  border-radius: 4px;
}

/* 把手操作提示热区 */
.handle-touch-zone {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 58px;
  height: 180px;
  border: 2px dashed rgba(140, 115, 85, 0.35);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.15);
  cursor: ns-resize;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  z-index: 5;
}

.handle-touch-zone:hover {
  background: rgba(184, 59, 46, 0.08);
  border-color: var(--color-vermilion, #b83b2e);
}

.handle-touch-zone.active {
  background: rgba(184, 59, 46, 0.18);
  border-color: var(--color-vermilion, #b83b2e);
  border-style: solid;
}

.handle-touch-zone.left {
  left: -8px;
}

.handle-touch-zone.right {
  right: -8px;
}

.handle-guide {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  pointer-events: none;
  color: #7c6856;
}

.hg-arrow {
  font-size: 0.65rem;
  opacity: 0.6;
}

.hg-label {
  writing-mode: vertical-rl;
  font-size: 0.78rem;
  letter-spacing: 0.2em;
  font-family: var(--font-display, "STKaiti", serif);
}

.lx-stage-hint {
  margin-top: 1.25rem;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: 0.84rem;
  line-height: 1.6;
  color: #604f41;
  background: rgba(0, 0, 0, 0.03);
  padding: 0.65rem 0.85rem;
  border-radius: 4px;
}

.hint-icon {
  font-size: 1.1rem;
}

/* 右侧控制面板卡片 */
.lx-panel-card {
  background: #efebe2;
  border: 1px solid rgba(140, 115, 85, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  border-radius: 4px;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.panel-section {
  border-bottom: 1px dashed rgba(140, 115, 85, 0.25);
  padding-bottom: 1.1rem;
}

.panel-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.section-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-bottom: 0.75rem;
}

.sec-glyph {
  width: 1.4rem;
  height: 1.4rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  font-size: 0.75rem;
  border-radius: 2px;
  font-family: var(--font-display, "STKaiti", serif);
}

.sec-title {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 700;
  font-family: var(--font-display, "STKaiti", serif);
  letter-spacing: 0.04em;
}

/* 盆器列表 */
.basin-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.basin-btn {
  padding: 0.55rem 0.75rem;
  text-align: left;
  border: 1px solid rgba(140, 115, 85, 0.25);
  background: rgba(255, 255, 255, 0.5);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.basin-btn:hover {
  background: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

.basin-btn.active {
  border-color: var(--color-vermilion, #b83b2e);
  background: rgba(184, 59, 46, 0.08);
}

.bb-name {
  font-size: 0.92rem;
  font-weight: 700;
  color: #2a2421;
}

.bb-sub {
  font-size: 0.76rem;
  color: #7c6856;
  margin-top: 0.2rem;
}

/* 水深按钮 */
.water-tabs {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.w-tab {
  padding: 0.45rem 0.65rem;
  font-size: 0.84rem;
  text-align: left;
  border: 1px solid rgba(140, 115, 85, 0.25);
  background: rgba(255, 255, 255, 0.5);
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.w-tab:hover {
  background: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

.w-tab.active {
  background: var(--color-vermilion, #b83b2e);
  color: #fff;
  border-color: var(--color-vermilion, #b83b2e);
}

/* 辅助选项开关 */
.toggle-row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.toggle-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.84rem;
  color: #5c4a3d;
  cursor: pointer;
}

.toggle-item input {
  accent-color: var(--color-vermilion, #b83b2e);
  cursor: pointer;
}

/* 经典文献引言与考证 */
.lx-quote {
  margin: 0 0 0.5rem;
  padding: 0.6rem 0.85rem;
  background: rgba(0, 0, 0, 0.03);
  border-left: 3px solid var(--color-vermilion, #b83b2e);
  font-size: 0.86rem;
  line-height: 1.7;
  color: #4a3b2f;
  font-style: italic;
  border-radius: 0 3px 3px 0;
}

.lx-quote-author {
  font-size: 0.78rem;
  text-align: right;
  color: #7c6856;
  margin-bottom: 0.75rem;
}

.physics-note {
  font-size: 0.8rem;
  line-height: 1.65;
  color: #6a584a;
  background: rgba(255, 255, 255, 0.4);
  padding: 0.65rem 0.8rem;
  border-radius: 3px;
}
</style>
