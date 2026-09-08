<script setup lang="ts">
/**
 * 大宋浑天黄道仪 · 三重天环 (Interactive 3D Armillary Sphere)
 * ==========================================================
 * 依据北宋苏颂《新仪象法要》与张衡浑天仪制式建立：
 * - 外层「六合仪」：双环子午圈与地平圈，定子午卯酉与周天三百六十五度
 * - 中层「三辰仪」：黄道环倾斜24°，周天刻注二十八宿与二十四节气
 * - 内层「四游仪」：绕天北极紫微轴自由旋转，贯穿青铜窥管
 * - 底座「蟠龙十字水准座」：素雅宋刻墨线质感
 *
 * 物理交互：
 * - 鼠标/手指在仪器上自由拖拽，具备角动量惯性滑行与阻尼减速
 * - 拨动转环滑过星宿刻度，触发物性齿轮声（sfx.tick）与定宿磬音（sfx.chime）
 * - 实时显示当前窥管所指星宿象意与今日当令节气联动
 * - 「对齐今日节气」机巧：一键将黄道环自动旋转至当前当令节气
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { Solar } from 'lunar-javascript'
import { dprCap, FrameGate } from '../lib/perf'
import { sfx } from '../lib/sfx'

const container = ref<HTMLDivElement | null>(null)

// 28星宿与四象分组
const MANSIONS = [
  { name: '角', beast: '木蛟', palace: '东宫青龙', desc: '苍龙之首，春生之象，主万物生发' },
  { name: '亢', beast: '金龙', palace: '东宫青龙', desc: '苍龙之颈，刚健亨通，主号令清明' },
  { name: '氐', beast: '土貉', palace: '东宫青龙', desc: '苍龙之胸，承上启下，宜固基培元' },
  { name: '房', beast: '日兔', palace: '东宫青龙', desc: '苍龙之腹，吉星高照，主丰饶安泰' },
  { name: '心', beast: '月狐', palace: '东宫青龙', desc: '大火天心，光明赫奕，忌急功近利' },
  { name: '尾', beast: '火虎', palace: '东宫青龙', desc: '龙尾摇曳，后劲绵长，主功成名遂' },
  { name: '箕', beast: '水豹', palace: '东宫青龙', desc: '风伯之位，动荡有为，行舟扬帆之兆' },

  { name: '斗', beast: '木獬', palace: '北宫玄武', desc: '南斗延寿，挹注生机，主福寿考录' },
  { name: '牛', beast: '金牛', palace: '北宫玄武', desc: '稼穑之勤，沉稳厚重，功不唐捐' },
  { name: '女', beast: '土蝠', palace: '北宫玄武', desc: '玄阴之精，内秀巧密，利于艺文' },
  { name: '虚', beast: '日鼠', palace: '北宫玄武', desc: '空灵静穆，休养生息，主虚以待物' },
  { name: '危', beast: '月燕', palace: '北宫玄武', desc: '登高之台，履险如夷，宜慎始敬终' },
  { name: '室', beast: '火猪', palace: '北宫玄武', desc: '营室安邦，土木大吉，主奠定居所' },
  { name: '壁', beast: '水貐', palace: '北宫玄武', desc: '图书府库，文采华章，主文运昌盛' },

  { name: '奎', beast: '木狼', palace: '西宫白虎', desc: '文曲奎星，文章领袖，主科名文运' },
  { name: '娄', beast: '金狗', palace: '西宫白虎', desc: '聚众兴牧，万汇充盈，利于聚财' },
  { name: '胃', beast: '土雉', palace: '西宫白虎', desc: '五谷仓廪，储蓄丰茂，主食禄无缺' },
  { name: '昴', beast: '日鸡', palace: '西宫白虎', desc: '天之耳目，秋高气爽，宜明辨是非' },
  { name: '毕', beast: '月乌', palace: '西宫白虎', desc: '毕宿降雨，滋润田畴，主膏泽万方' },
  { name: '觜', beast: '火猴', palace: '西宫白虎', desc: '机变灵警，洞察先机，利于运筹' },
  { name: '参', beast: '水猿', palace: '西宫白虎', desc: '商参二宿，西方威柄，勇烈决断' },

  { name: '井', beast: '木犴', palace: '南宫朱雀', desc: '天泉甘冽，润泽万物，宜清静自守' },
  { name: '鬼', beast: '金羊', palace: '南宫朱雀', desc: '天目照幽，肃穆庄敬，宜祭祀祈福' },
  { name: '柳', beast: '土獐', palace: '南宫朱雀', desc: '柔顺轻扬，依顺大势，忌刚愎自用' },
  { name: '星', beast: '日马', palace: '南宫朱雀', desc: '朱雀颈心，灿如列星，主文明昌盛' },
  { name: '张', beast: '月鹿', palace: '南宫朱雀', desc: '开张万象，宴飨嘉宾，主大展宏图' },
  { name: '翼', beast: '火蛇', palace: '南宫朱雀', desc: '羽翼双展，乘风起势，主四方通达' },
  { name: '轸', beast: '水蚓', palace: '南宫朱雀', desc: '天车所载，轸宿告成，主行止由心' },
]

// 二十四节气
const JIEQI = [
  '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
  '立冬', '小雪', '大雪', '冬至', '小寒', '大寒',
]

const curMansionIdx = ref(0)
const activeMansion = ref(MANSIONS[0]!)
const curJieqi = ref('')

// 计算今天农历节气
function detectTodayJieqi(): void {
  try {
    const s = Solar.fromDate(new Date())
    const l = s.getLunar()
    curJieqi.value = l.getPrevJieQi().getName()
  } catch {
    curJieqi.value = '春分'
  }
}
detectTodayJieqi()

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let group: THREE.Group | null = null
let ringEcliptic: THREE.Group | null = null // 三辰仪黄道环
let ringEquator: THREE.Group | null = null  // 赤道环
let ringInner: THREE.Group | null = null    // 四游仪
let gate: FrameGate | null = null
let raf = 0
let disposed = false

// 旋转物理
let rotY = 0.45
let rotX = 0.35
let velY = 0.002
let velX = 0
let isDragging = false
let startX = 0
let startY = 0

function cssHex(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function createTextRingTexture(items: string[], count: number, isVermilion = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  const step = canvas.width / count
  const fontFam = cssHex('--display', 'serif')
  ctx.font = `bold 52px ${fontFam}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = isVermilion ? cssHex('--gold', '#b8362b') : cssHex('--fg', '#191a18')

  items.forEach((txt, i) => {
    const x = (i + 0.5) * step
    ctx.fillText(txt, x, 64)
  })

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.needsUpdate = true
  return tex
}

function initThree(): void {
  const host = container.value
  if (!host) return

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    return
  }

  renderer.setPixelRatio(dprCap(2))
  renderer.setSize(host.clientWidth, host.clientHeight)
  host.appendChild(renderer.domElement)
  gate = new FrameGate(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(40, host.clientWidth / host.clientHeight, 0.1, 100)
  camera.position.set(0, 0, 8.8)

  group = new THREE.Group()
  scene.add(group)

  const matBrass = new THREE.LineBasicMaterial({
    color: new THREE.Color(cssHex('--fg', '#191a18')),
    transparent: true,
    opacity: 0.85,
  })

  const matVermilion = new THREE.LineBasicMaterial({
    color: new THREE.Color(cssHex('--gold', '#b8362b')),
    transparent: true,
    opacity: 0.9,
  })

  // 1. 外层 · 六合仪 (固定地平圈与子午圈)
  const rOuter = 2.4
  const horizonGeo = new THREE.BufferGeometry()
  const meridianGeo = new THREE.BufferGeometry()
  const ptsH: THREE.Vector3[] = []
  const ptsM: THREE.Vector3[] = []
  const segs = 128
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2
    ptsH.push(new THREE.Vector3(rOuter * Math.cos(a), 0, rOuter * Math.sin(a)))
    ptsM.push(new THREE.Vector3(rOuter * Math.cos(a), rOuter * Math.sin(a), 0))
  }
  horizonGeo.setFromPoints(ptsH)
  meridianGeo.setFromPoints(ptsM)
  group.add(new THREE.Line(horizonGeo, matBrass))
  group.add(new THREE.Line(meridianGeo, matBrass))

  // 六合仪十字地平支撑梁
  const crossGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-rOuter, 0, 0), new THREE.Vector3(rOuter, 0, 0),
    new THREE.Vector3(0, 0, -rOuter), new THREE.Vector3(0, 0, rOuter),
  ])
  group.add(new THREE.LineSegments(crossGeo, matBrass))

  // 2. 中层 · 三辰仪 (可旋转赤道与黄道双环)
  ringEcliptic = new THREE.Group()
  const rMid = 2.05

  // 赤道环
  const eqGeo = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: segs + 1 }, (_, i) => {
      const a = (i / segs) * Math.PI * 2
      return new THREE.Vector3(rMid * Math.cos(a), 0, rMid * Math.sin(a))
    }),
  )
  ringEquator = new THREE.Group()
  ringEquator.add(new THREE.Line(eqGeo, matBrass))
  group.add(ringEquator)

  // 黄道环 (倾斜 24° 夹角)
  const eclGeo = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: segs + 1 }, (_, i) => {
      const a = (i / segs) * Math.PI * 2
      return new THREE.Vector3(rMid * Math.cos(a), 0, rMid * Math.sin(a))
    }),
  )
  const eclMesh = new THREE.Line(eclGeo, matVermilion)
  ringEcliptic.add(eclMesh)
  ringEcliptic.rotation.z = (23.5 * Math.PI) / 180
  group.add(ringEcliptic)

  // 贴图圆环条带展示二十八宿
  const bandGeo = new THREE.CylinderGeometry(rMid, rMid, 0.22, 64, 1, true)
  const mansionTex = createTextRingTexture(MANSIONS.map(m => m.name), 28, true)
  const bandMat = new THREE.MeshBasicMaterial({
    map: mansionTex,
    transparent: true,
    side: THREE.DoubleSide,
    opacity: 0.92,
  })
  const bandMesh = new THREE.Mesh(bandGeo, bandMat)
  ringEcliptic.add(bandMesh)

  // 3. 内层 · 四游仪 (窥管与极轴)
  ringInner = new THREE.Group()
  const rIn = 1.72
  const innerCircleGeo = new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: segs + 1 }, (_, i) => {
      const a = (i / segs) * Math.PI * 2
      return new THREE.Vector3(0, rIn * Math.cos(a), rIn * Math.sin(a))
    }),
  )
  ringInner.add(new THREE.Line(innerCircleGeo, matBrass))

  // 窥管 (青铜长管贯穿中心)
  const tubeGeo = new THREE.CylinderGeometry(0.04, 0.04, 3.8, 16)
  const tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(cssHex('--fg', '#191a18')) })
  const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat)
  ringInner.add(tubeMesh)
  group.add(ringInner)

  // 4. 底座支架 (蟠龙十字台)
  const baseLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -rOuter, 0), new THREE.Vector3(0, -rOuter - 0.7, 0),
    new THREE.Vector3(-1.2, -rOuter - 0.7, 0), new THREE.Vector3(1.2, -rOuter - 0.7, 0),
    new THREE.Vector3(0, -rOuter - 0.7, -1.2), new THREE.Vector3(0, -rOuter - 0.7, 1.2),
  ])
  group.add(new THREE.LineSegments(baseLineGeo, matBrass))

  // 渲染主循环
  const animate = (): void => {
    if (disposed) return
    raf = requestAnimationFrame(animate)
    if (!gate?.shouldRender) return

    if (!isDragging) {
      rotY += velY
      rotX += velX
      velY *= 0.985 // 平滑惯性衰减
      velX *= 0.985
      if (Math.abs(velY) < 0.0008) velY = 0.0008 // 保留极微弱自然周转
    }

    if (group) {
      group.rotation.y = rotY
      group.rotation.x = rotX
    }

    // 三辰仪慢转，四游仪微动
    if (ringEcliptic) ringEcliptic.rotation.y = rotY * 1.4
    if (ringInner) ringInner.rotation.x = Math.sin(rotY * 0.5) * 0.35

    // 计算当前窥管所对二十八宿
    const normRot = ((rotY * 1.4 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
    const mIdx = Math.floor((normRot / (Math.PI * 2)) * 28) % 28
    if (mIdx !== curMansionIdx.value) {
      curMansionIdx.value = mIdx
      activeMansion.value = MANSIONS[mIdx]!
      // 每换一宿发出细腻刻度声
      sfx.tick()
    }

    if (renderer && scene && camera) {
      renderer.render(scene, camera)
    }
  }

  animate()
}

function onPointerDown(e: PointerEvent): void {
  isDragging = true
  startX = e.clientX
  startY = e.clientY
  velY = 0
  velX = 0
  ;(e.target as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onPointerMove(e: PointerEvent): void {
  if (!isDragging) return
  const dx = e.clientX - startX
  const dy = e.clientY - startY
  startX = e.clientX
  startY = e.clientY

  const sens = 0.0065
  rotY += dx * sens
  rotX += dy * sens
  velY = dx * sens * 0.4
  velX = dy * sens * 0.4

  // 阻尼约束俯仰角
  rotX = Math.max(-0.8, Math.min(0.8, rotX))
}

function onPointerUp(): void {
  isDragging = false
  sfx.woodClack(0.04)
}

/** 一键将浑天仪对准当令节气宿度 */
function alignToday(): void {
  sfx.chime(520, 1.8, 0.08)
  const targetIdx = (JIEQI.indexOf(curJieqi.value) + 4) % 28
  const targetRot = (targetIdx / 28) * Math.PI * 2 / 1.4
  const startRot = rotY
  const diff = targetRot - (startRot % (Math.PI * 2))
  const t0 = performance.now()

  function step(t: number): void {
    const k = Math.min(1, (t - t0) / 900)
    const e = 1 - Math.pow(1 - k, 3)
    rotY = startRot + diff * e
    if (k < 1) requestAnimationFrame(step)
    else {
      curMansionIdx.value = targetIdx
      activeMansion.value = MANSIONS[targetIdx]!
      sfx.sealStamp(0.07)
    }
  }
  requestAnimationFrame(step)
}

onMounted(() => {
  initThree()
})

onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(raf)
  gate?.dispose()
  renderer?.dispose()
  if (renderer?.domElement.parentElement) {
    renderer.domElement.parentElement.removeChild(renderer.domElement)
  }
})
</script>

<template>
  <div class="sphere-card">
    <div class="sphere-stage" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp">
      <div ref="container" class="canvas-host" role="img" aria-label="大宋浑天黄道仪三维天球"></div>
      <div class="sphere-hint" aria-hidden="true">
        <span>拖拽天环旋动 · 拨弄璇玑</span>
      </div>
    </div>

    <!-- 仪象读数牌 -->
    <div class="sphere-hud">
      <div class="hud-top">
        <div class="hud-mansion">
          <span class="m-seal">{{ activeMansion.palace.slice(0, 2) }}</span>
          <b class="m-name">{{ activeMansion.name }}宿 · {{ activeMansion.beast }}</b>
          <span class="m-palace">{{ activeMansion.palace }}</span>
        </div>
        <button class="ghost align-btn" @click="alignToday">
          <span>对齐{{ curJieqi }}节气</span>
        </button>
      </div>
      <p class="hud-desc">{{ activeMansion.desc }}</p>
      <div class="hud-metrics">
        <span class="hud-tag">六合环 · 子午周天</span>
        <span class="hud-tag">三辰环 · 黄赤交角廿四度</span>
        <span class="hud-tag">四游环 · 直指紫微</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sphere-card {
  position: relative;
  background: var(--panel);
  border: var(--rule-mid) solid var(--line);
  box-shadow: inset 0 0 0 1px var(--panel-2);
  margin-bottom: var(--sp-6);
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  align-items: center;
  overflow: hidden;
}

.sphere-stage {
  position: relative;
  width: 100%;
  height: 340px;
  cursor: grab;
  user-select: none;
  touch-action: none;
}
.sphere-stage:active {
  cursor: grabbing;
}

.canvas-host {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.sphere-hint {
  position: absolute;
  bottom: 8px;
  left: 12px;
  font-size: var(--fs-note);
  color: var(--dim);
  pointer-events: none;
  border-left: 2px solid var(--gold);
  padding-left: 6px;
}

.sphere-hud {
  padding: var(--sp-4);
  border-left: var(--rule-hair) solid var(--line);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.hud-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.hud-mansion {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.m-seal {
  font-family: var(--display);
  font-size: var(--fs-note);
  background: var(--gold);
  color: var(--on-accent);
  padding: 1px 5px;
  border-radius: var(--r-sm);
  font-weight: 700;
}

.m-name {
  font-family: var(--display);
  font-size: 1.25rem;
  color: var(--fg);
}

.m-palace {
  font-size: var(--fs-note);
  color: var(--dim);
}

.align-btn {
  font-size: var(--fs-note);
  padding: 2px 8px;
  color: var(--gold);
  border-color: var(--gold);
}

.hud-desc {
  font-size: var(--fs-sub);
  color: var(--fg);
  line-height: var(--lh-loose);
  margin: var(--sp-1) 0;
}

.hud-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-top: auto;
}

.hud-tag {
  font-size: var(--fs-note);
  background: var(--panel-2);
  border: var(--rule-hair) solid var(--line);
  padding: 2px 6px;
  color: var(--dim);
}

@media (max-width: 768px) {
  .sphere-card {
    grid-template-columns: 1fr;
  }
  .sphere-hud {
    border-left: none;
    border-top: var(--rule-hair) solid var(--line);
  }
  .sphere-stage {
    height: 280px;
  }
}
</style>
