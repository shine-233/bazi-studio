<script setup lang="ts">
/**
 * 五行体素天穹 · v3「朱墨刻本」
 * 互动：拖拽旋转 / 滚轮缩放 / 点击聚焦元素 / 闲置自转
 *
 * v2 是一座夜空布景：#0b0d12 的雾与底、UnrealBloom 辉光、700 颗星尘、
 * 一轮月与月晕、五盏发光底环、0x8899bb 冷环境光 + 0xffe3a8 金主光 + 0x5eead4 青轮廓光，
 * 相生弧是 0xe8c473 金管并按 sin 呼吸明暗，相克线是 0xf87171 红虚线。
 * 在四套浅色纸主题上，那是一块黑洞——整页刻本中间挖了个发光的窗。
 *
 * v3 把它当成纸上的一幅版画来渲：底透明（露出纸）、雾色即纸色（远处融进页面）、
 * 光近乎平光（体素只需读出方块的面，不需要布光），去掉辉光与后期链，
 * 星尘月轮一并撤走（纸上的散点只会读成脏）。相生＝朱线，相克＝墨虚线，
 * 底环＝印上去的一圈墨圈；五个模型的颜色全部从
 * --wood / --fire / --earth / --metal / --water 六套主题 token 现取，
 * 换皮时跟着一起换。REPAINT 收着各处的重上色闭包，主题一变全跑一遍。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { FrameGate, dprCap } from '../lib/perf'
import { SHENG_CYCLE, KE_CYCLE, elementVoxels } from '../data/wuxingData'
import { SHENG_ORDER } from '../lib/constants'
import type { Element } from '../lib/constants'
import { sfx } from '../lib/sfx'

const props = defineProps<{ counts?: Record<Element, number> | null }>()
const emit = defineEmits<{ select: [e: Element] }>()

const container = ref<HTMLDivElement | null>(null)
const hint = ref(true)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let rootGroup: THREE.Group | null = null
let raf = 0
let disposed = false
let gate: FrameGate | null = null

const GROUPS: Record<string, THREE.Group> = {}
const PICK_MESHES: THREE.InstancedMesh[] = []
const BASE_POS: Record<string, THREE.Vector3> = {}
/** 每处用了主题色的地方都往这里塞一个重上色闭包，换皮时统一重跑 */
const REPAINT: Array<() => void> = []
let themeWatcher: MutationObserver | null = null

const reduceMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** three.js 读不到 CSS 变量，只能在建场景时把当前主题的色抄下来 */
function cssColor(name: string, fallback: string): THREE.Color {
  const v = typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return new THREE.Color(v || fallback)
}
const paper = (): THREE.Color => cssColor('--inset', '#fbfbf8')
const ink = (): THREE.Color => cssColor('--fg', '#191a18')
const rule = (): THREE.Color => cssColor('--line', '#c6c8bf')
const verm = (): THREE.Color => cssColor('--gold', '#b8362b')

const ELE_TOKEN: Record<Element, string> = { 木: '--wood', 火: '--fire', 土: '--earth', 金: '--metal', 水: '--water' }
/** k<0 逐档压暗，k>0 逐档朝纸色提亮——体素精灵的三档明暗就是这么来的 */
function eleColor(e: Element, k = 0): THREE.Color {
  const c = cssColor(ELE_TOKEN[e], '#7a7a7a')
  if (k < 0) c.multiplyScalar(Math.pow(0.68, -k))
  else if (k > 0) c.lerp(paper(), Math.min(0.7, 0.3 * k))
  return c
}

let dragging = false
let lastX = 0
let lastY = 0
let moved = 0
let targetRotY = 0.4
let targetRotX = 0.16
let idleTimer: number | null = null
let camZ = 17
const raycaster = new THREE.Raycaster()
const pointerNdc = new THREE.Vector2()
let selected: Element | null = null

/** 太极台的贴图：一版刻在纸上的太极与外圈刻度，不是发光的塑料盘 */
function drawTaiji(c: HTMLCanvasElement): void {
  const g = c.getContext('2d')!
  const css = (name: string, fallback: string): string => {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
    return v || fallback
  }
  const pg = css('--inset', '#fbfbf8')
  const fg = css('--fg', '#191a18')
  const ln = css('--line', '#c6c8bf')
  const gd = css('--gold', '#b8362b')
  g.clearRect(0, 0, 512, 512)
  g.fillStyle = pg
  g.fillRect(0, 0, 512, 512)
  const cx = 256
  const r = 190
  // 外环刻度：六十四道细线，长短分组
  g.strokeStyle = ln
  g.lineWidth = 3
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2
    g.beginPath()
    g.moveTo(cx + Math.cos(a) * (r + 12), cx + Math.sin(a) * (r + 12))
    g.lineTo(cx + Math.cos(a) * (r + (i % 8 === 0 ? 34 : 22)), cx + Math.sin(a) * (r + (i % 8 === 0 ? 34 : 22)))
    g.stroke()
  }
  // 太极：一半留纸，一半上墨
  g.fillStyle = pg
  g.beginPath(); g.arc(cx, cx, r, Math.PI / 2, Math.PI * 1.5); g.fill()
  g.fillStyle = fg
  g.beginPath(); g.arc(cx, cx, r, (Math.PI / 2) * 3, Math.PI / 2); g.fill()
  g.fillStyle = pg
  g.beginPath(); g.arc(cx, cx - r / 2, r / 2, 0, Math.PI * 2); g.fill()
  g.fillStyle = fg
  g.beginPath(); g.arc(cx, cx + r / 2, r / 2, 0, Math.PI * 2); g.fill()
  // 阴中之阳点用朱，阳中之阴点用墨
  g.fillStyle = gd
  g.beginPath(); g.arc(cx, cx - r / 2, 18, 0, Math.PI * 2); g.fill()
  g.fillStyle = fg
  g.beginPath(); g.arc(cx, cx + r / 2, 18, 0, Math.PI * 2); g.fill()
  // 圆周一道墨边，把台子收住
  g.strokeStyle = fg
  g.lineWidth = 4
  g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.stroke()
}

function taijiTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  drawTaiji(c)
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  REPAINT.push(() => {
    drawTaiji(c)
    tex.needsUpdate = true
  })
  return tex
}

function buildElement(e: Element): void {
  const voxels = elementVoxels(e)
  const depth = 3
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.52, 0.52, 0.52),
    new THREE.MeshLambertMaterial(),
    voxels.length * depth,
  )
  const m = new THREE.Matrix4()
  const color = new THREE.Color()
  const paintVoxels = (): void => {
    let idx = 0
    for (let z = 0; z < depth; z++) {
      voxels.forEach((v) => {
        m.setPosition((v.x - 6) * 0.56, (10 - v.y) * 0.56, (z - (depth - 1) / 2) * 0.58)
        mesh.setMatrixAt(idx, m)
        // 前后两层各压一档，让三层体素读出厚度
        const shade = z === 0 ? 0.78 : z === depth - 1 ? 1 : 0.9
        color.copy(eleColor(v.el, v.k)).multiplyScalar(shade)
        mesh.setColorAt(idx, color)
        idx++
      })
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  paintVoxels()
  REPAINT.push(paintVoxels)
  mesh.userData.element = e
  PICK_MESHES.push(mesh)

  const grp = new THREE.Group()
  grp.add(mesh)
  const ang = (SHENG_ORDER.indexOf(e) / 5) * Math.PI * 2 - Math.PI / 2
  const pos = new THREE.Vector3(Math.cos(ang) * 6.2, 2.6, Math.sin(ang) * 6.2)
  grp.position.copy(pos)
  BASE_POS[e] = pos.clone()
  GROUPS[e] = grp
  rootGroup!.add(grp)

  // 底座：印上去的一圈墨圈。原来是元素色的发光光环（opacity 0.28）
  const ringMat = new THREE.MeshBasicMaterial({ color: rule(), transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.88, 2.0, 48), ringMat)
  halo.rotation.x = -Math.PI / 2
  halo.position.y = -2.35
  grp.add(halo)
  REPAINT.push(() => ringMat.color.copy(rule()))
}

function build(): void {
  const el = container.value
  if (!el) return
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(el.clientWidth, el.clientHeight)
  renderer.setPixelRatio(dprCap(2))
  // 底透明：露出下面那张纸，不再自带一块 #0b0d12 的夜空
  renderer.setClearAlpha(0)
  gate = gate ?? new FrameGate(renderer.domElement)
  el.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  // 雾色即纸色：远处融进页面，而不是沉进黑里
  const fog = new THREE.Fog(paper().getHex(), 26, 52)
  scene.fog = fog
  REPAINT.push(() => fog.color.copy(paper()))
  camera = new THREE.PerspectiveCamera(48, el.clientWidth / el.clientHeight, 0.1, 120)
  camera.position.set(0, 7.5, camZ)
  camera.lookAt(0, 1.6, 0)

  // 近乎平光：体素只需读出方块的三个面，不需要布光。
  // 原来是 0x8899bb 冷环境光 + 0xffe3a8 金主光 + 0x5eead4 青轮廓光，
  // 三盏灯各自往体素上抹一层色，五行本色反倒读不准。
  scene.add(new THREE.AmbientLight(0xffffff, 0.92))
  const key = new THREE.DirectionalLight(0xffffff, 0.55)
  key.position.set(5, 13, 9)
  scene.add(key)

  rootGroup = new THREE.Group()
  scene.add(rootGroup)

  // 太极台：台面一张刻本贴图，侧壁一圈墨
  const sideMat = new THREE.MeshLambertMaterial({ color: rule() })
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.4, 0.7, 64), [
    new THREE.MeshLambertMaterial({ map: taijiTexture() }),
    sideMat,
  ])
  disc.position.y = -2.7
  rootGroup.add(disc)
  REPAINT.push(() => sideMat.color.copy(rule()))

  SHENG_ORDER.forEach(buildElement)

  // 相生朱弧
  SHENG_CYCLE.forEach(([a, b]) => addArc(a, b))
  // 相克墨虚线
  KE_CYCLE.forEach(([a, b]) => addKe(a, b))

  bindEvents()
  watchTheme()
  tick()
}

function arcMid(a: THREE.Vector3, b: THREE.Vector3, lift: number): THREE.Vector3 {
  return a.clone().add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, lift, 0))
}

/** 相生＝一道朱弧。原来是 0xe8c473 金管，还在 tick 里按 sin 呼吸明暗 */
function addArc(a: Element, b: Element): void {
  const pa = BASE_POS[a]!.clone().add(new THREE.Vector3(0, 1.4, 0))
  const pb = BASE_POS[b]!.clone().add(new THREE.Vector3(0, 1.4, 0))
  const curve = new THREE.CatmullRomCurve3([pa, arcMid(pa, pb, 3.4), pb])
  const mat = new THREE.MeshBasicMaterial({ color: verm(), transparent: true, opacity: 0.9 })
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.05, 8, false), mat)
  rootGroup!.add(tube)
  REPAINT.push(() => mat.color.copy(verm()))
}

/** 相克＝一道墨虚线。原来是 0xf87171 的红虚线；朱只留给相生，两条线才分得开 */
function addKe(a: Element, b: Element): void {
  const pa = BASE_POS[a]!.clone().setY(0.4)
  const pb = BASE_POS[b]!.clone().setY(0.4)
  const geo = new THREE.BufferGeometry().setFromPoints([pa, pb])
  const mat = new THREE.LineDashedMaterial({ color: ink(), dashSize: 0.28, gapSize: 0.22, transparent: true, opacity: 0.5 })
  const line = new THREE.Line(geo, mat)
  line.computeLineDistances()
  rootGroup!.add(line)
  REPAINT.push(() => mat.color.copy(ink()))
}

/** 换皮时把所有用了主题色的地方重上一遍：贴图重画、材质换色、体素重着色 */
function watchTheme(): void {
  if (typeof MutationObserver === 'undefined') return
  themeWatcher = new MutationObserver(() => {
    REPAINT.forEach((f) => f())
    wake()
  })
  themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}

function bindEvents(): void {
  const dom = renderer!.domElement
  // 双指捏合缩放
  const activePtrs = new Map<number, { x: number; y: number }>()
  let pinchStartDist = 0
  let pinchStartZ = 0
  const ptrDist = (): number => {
    const [a, b] = [...activePtrs.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  const onDown = (ev: PointerEvent): void => {
    activePtrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    if (activePtrs.size === 2) {
      dragging = false
      pinchStartDist = ptrDist()
      pinchStartZ = camZ
      wake()
      return
    }
    dragging = true
    moved = 0
    lastX = ev.clientX
    lastY = ev.clientY
    dom.setPointerCapture(ev.pointerId)
    wake()
  }
  const onMove = (ev: PointerEvent): void => {
    if (activePtrs.has(ev.pointerId)) activePtrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    if (activePtrs.size >= 2) {
      const d = ptrDist()
      if (pinchStartDist > 0 && d > 0) {
        camZ = Math.max(9, Math.min(27, (pinchStartZ * pinchStartDist) / d))
        wake()
      }
      return
    }
    if (!dragging) return
    const dx = ev.clientX - lastX
    const dy = ev.clientY - lastY
    moved += Math.abs(dx) + Math.abs(dy)
    lastX = ev.clientX
    lastY = ev.clientY
    targetRotY += dx * 0.007
    targetRotX = Math.max(-0.5, Math.min(0.85, targetRotX + dy * 0.005))
    wake()
  }
  const onUp = (ev: PointerEvent): void => {
    activePtrs.delete(ev.pointerId)
    if (activePtrs.size === 1) {
      const [rest] = [...activePtrs.values()]
      if (rest) {
        lastX = rest.x
        lastY = rest.y
      }
      dragging = true
      moved = 99 // 捏合结束不触发拾取
      return
    }
    if (activePtrs.size > 0) return
    dragging = false
    try { dom.releasePointerCapture(ev.pointerId) } catch { /* noop */ }
    if (moved < 6) pick(ev)
  }
  const onWheel = (ev: WheelEvent): void => {
    ev.preventDefault()
    camZ = Math.max(9, Math.min(27, camZ + ev.deltaY * 0.012))
    wake()
  }
  // 浏览器接管手势（竖滑滚页面）时把状态清干净，别留下"半按着"的僵尸指针
  const onCancel = (ev: PointerEvent): void => {
    activePtrs.delete(ev.pointerId)
    dragging = false
  }
  dom.addEventListener('pointerdown', onDown)
  dom.addEventListener('pointermove', onMove)
  dom.addEventListener('pointerup', onUp)
  dom.addEventListener('pointercancel', onCancel)
  dom.addEventListener('wheel', onWheel, { passive: false })

  cleanupFns.push(() => {
    dom.removeEventListener('pointerdown', onDown)
    dom.removeEventListener('pointermove', onMove)
    dom.removeEventListener('pointerup', onUp)
    dom.removeEventListener('pointercancel', onCancel)
    dom.removeEventListener('wheel', onWheel)
  })
}

function zoomBy(dir: number): void {
  camZ = Math.max(9, Math.min(27, camZ + dir * 2.4))
  wake()
}

const cleanupFns: Array<() => void> = []

function pick(ev: PointerEvent): void {
  const rect = renderer!.domElement.getBoundingClientRect()
  pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
  pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera!)
  const hits = raycaster.intersectObjects(PICK_MESHES, false)
  if (hits.length && hits[0]!.object.userData.element) {
    const e = hits[0]!.object.userData.element as Element
    selected = selected === e ? null : e
    emit('select', e)
    sfx.pop()
    hint.value = false
    if (selected) {
      focusOn(selected)
    } else {
      camZ = 17
      wake()
    }
  }
}

/** 镜头聚焦：把选中元素转到镜头正前方并拉近，选中期间暂停自转 */
function focusOn(e: Element): void {
  const baseAng = (SHENG_ORDER.indexOf(e) / 5) * Math.PI * 2 - Math.PI / 2
  const want = Math.PI / 2 - baseAng
  let delta = (want - targetRotY) % (Math.PI * 2)
  if (delta > Math.PI) delta -= Math.PI * 2
  if (delta < -Math.PI) delta += Math.PI * 2
  targetRotY += delta
  targetRotX = 0.14
  camZ = Math.max(12.5, camZ - 3.5)
  wake()
}

function wake(): void {
  hint.value = false
  if (idleTimer !== null) window.clearTimeout(idleTimer)
  idleTimer = window.setTimeout(() => (idleTimer = null), 2600)
}

const clock = new THREE.Clock()

/** 爆裂粒子：小方块从元素位置向外飞散，受重力下坠后消散 */
interface Burst { meshes: THREE.Mesh[]; vels: THREE.Vector3[]; born: number }
const BURSTS: Burst[] = []
const burstGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14)

function triggerBurst(e: Element): void {
  const grp = GROUPS[e]
  if (!grp || !scene || reduceMotion()) return
  const origin = new THREE.Vector3()
  grp.getWorldPosition(origin)
  origin.y += 0.6
  const color = eleColor(e)
  const meshes: THREE.Mesh[] = []
  const vels: THREE.Vector3[] = []
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(burstGeo, new THREE.MeshBasicMaterial({ color, transparent: true }))
    m.position.copy(origin)
    const a = Math.random() * Math.PI * 2
    const speed = 2.2 + Math.random() * 4.2
    vels.push(new THREE.Vector3(Math.cos(a) * speed, 2.5 + Math.random() * 4.5, Math.sin(a) * speed))
    m.scale.setScalar(0.7 + Math.random() * 1.1)
    scene.add(m)
    meshes.push(m)
  }
  BURSTS.push({ meshes, vels, born: performance.now() })
  sfx.pop()
  wake()
}

function stepBursts(dtRaw: number): void {
  const now = performance.now()
  for (let bi = BURSTS.length - 1; bi >= 0; bi--) {
    const b = BURSTS[bi]!
    const age = (now - b.born) / 1400
    if (age >= 1) {
      b.meshes.forEach((m) => {
        scene?.remove(m)
        ;(m.material as THREE.Material).dispose()
      })
      BURSTS.splice(bi, 1)
      continue
    }
    const dt = Math.min(dtRaw, 0.05) + 0.0001
    b.meshes.forEach((m, mi) => {
      const v = b.vels[mi]!
      v.y -= 7.5 * dt * 8
      m.position.addScaledVector(v, dt)
      ;(m.material as THREE.MeshBasicMaterial).opacity = 1 - age
      m.rotation.x += dt * 5
      m.rotation.z += dt * 4
    })
  }
}

function tick(): void {
  if (disposed) return
  raf = requestAnimationFrame(tick)
  const dt = clock.getDelta()
  const t = clock.elapsedTime
  const calm = reduceMotion()

  stepBursts(dt)

  if (!calm && !dragging && idleTimer === null && !selected && rootGroup) targetRotY += dt * 0.12
  if (rootGroup) {
    rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.09
    rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.09
  }
  SHENG_ORDER.forEach((e, i) => {
    const grp = GROUPS[e]
    if (!grp) return
    // 减弱动效时五个模型停在基准高度，不再上下浮
    grp.position.y = BASE_POS[e]!.y + (calm ? 0 : Math.sin(t * 1.4 + i * 1.25) * 0.22)
    const cnt = props.counts?.[e] ?? null
    const targetScale = cnt === null ? 1 : 0.72 + Math.min(cnt, 4) * 0.13
    const selBoost = selected === e ? 1.16 : selected ? 0.94 : 1
    const cur = grp.scale.x + (targetScale * selBoost - grp.scale.x) * 0.08
    grp.scale.setScalar(cur)
    grp.rotation.y = calm ? 0 : Math.sin(t * 0.5 + i) * 0.14
  })
  if (camera) {
    camera.position.z += (camZ - camera.position.z) * 0.07
    camera.lookAt(0, 1.4, 0)
  }
  // 后期链撤了（辉光是 v2 的），直接出图
  if (gate?.shouldRender && renderer && scene && camera) renderer.render(scene, camera)
}

function onResize(): void {
  const el = container.value
  if (!el || !renderer || !camera) return
  renderer.setSize(el.clientWidth, el.clientHeight)
  camera.aspect = el.clientWidth / el.clientHeight
  camera.updateProjectionMatrix()
}

onMounted(() => {
  build()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(raf)
  gate?.dispose()
  themeWatcher?.disconnect()
  themeWatcher = null
  REPAINT.length = 0
  window.removeEventListener('resize', onResize)
  cleanupFns.forEach((f) => f())
  // 遍历整棵场景树释放 geometry / material / 贴图（太极 CanvasTexture 挂在材质上，随材质一起放）
  const releaseMat = (m: THREE.Material): void => {
    ;(m as unknown as { map?: THREE.Texture | null }).map?.dispose()
    m.dispose()
  }
  scene?.traverse((o) => {
    const mesh = o as THREE.Mesh
    mesh.geometry?.dispose()
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
    if (Array.isArray(mat)) mat.forEach(releaseMat)
    else if (mat) releaseMat(mat)
  })
  scene?.clear()
  burstGeo.dispose()
  scene = null
  rootGroup = null
  renderer?.dispose()
  renderer?.domElement.remove()
  renderer = null
})

defineExpose({
  clearSelect: () => (selected = null),
  triggerBurst,
  selectExternal: (e: Element) => {
    selected = e
    hint.value = false
    wake()
    focusOn(e)
  },
})
</script>

<template>
  <div class="vx-wrap">
    <div ref="container" class="vx-canvas"></div>
    <transition name="fadeh">
      <div v-if="hint" class="hint">
        <span class="hint-fine">拖拽旋转 · 滚轮缩放 · 点击元素查看生克</span>
        <span class="hint-coarse">左右拖动旋转 · 点击元素查看生克</span>
      </div>
    </transition>
    <div class="zoom-btns">
      <button aria-label="推近" @click.stop.prevent="zoomBy(-1)">＋</button>
      <button aria-label="拉远" @click.stop.prevent="zoomBy(1)">－</button>
    </div>
    <div class="legend">
      <span class="lg"><i class="ln sheng"></i>相生朱弧</span>
      <span class="lg"><i class="ln ke"></i>相克墨虚线</span>
    </div>
  </div>
</template>

<style scoped>
/* v2 这一框是 14px 圆角、900×500 的金色 radial-gradient 压在 #0b0d12 上；
   缩放按钮是半透明黑圆钮 + blur(4px) 毛玻璃 + --gold-bright 字，按下还 scale(0.92)；
   提示条是 999px 黑胶囊 + blur(6px)；图例的相生线是金渐变 + 0 0 6px 光晕。
   v3 一律换成纸与墨：画布底透明由 --inset 托着，按钮与提示都是纸片，
   图例两道线一朱一墨，与场景里的弧线虚线对得上。 */
.vx-wrap {
  position: relative;
  border-radius: var(--r-sm);
  overflow: hidden;
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
}
.vx-canvas { width: 100%; height: 520px; cursor: grab; touch-action: pan-y; }
.vx-canvas:active { cursor: grabbing; }

.zoom-btns {
  position: absolute;
  right: var(--sp-3);
  bottom: var(--sp-3);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
/* 两枚方钮＝贴在画上的纸片。全局按钮基线的 700 字重与 0.18em 字距会把
   ＋－ 挤歪，所以四件中和一并补上 */
.zoom-btns button {
  width: 32px;
  height: 32px;
  min-height: 0;
  padding: 0;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
  color: var(--fg);
  font-family: inherit;
  font-weight: 400;
  letter-spacing: normal;
  font-size: var(--fs-sub);
  line-height: 1;
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
}
.zoom-btns button:hover { border-color: var(--gold); color: var(--gold); }
.zoom-btns button:focus-visible { outline: var(--rule-mid) solid var(--gold); outline-offset: 2px; }

.hint-coarse { display: none; }
@media (pointer: coarse) {
  .hint-fine { display: none; }
  .hint-coarse { display: inline; }
}
/* 提示条＝夹在画下的一条纸签 */
.hint {
  position: absolute;
  left: 50%; bottom: var(--sp-4);
  transform: translateX(-50%);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  padding: 5px var(--sp-3);
  border-radius: var(--r-sm);
  font-size: var(--fs-note);
  color: var(--dim);
  white-space: nowrap;
}
.fadeh-leave-active { transition: opacity var(--dur-med) var(--ease-out); }
.fadeh-leave-to { opacity: 0; }

.legend { position: absolute; right: var(--sp-3); top: var(--sp-2); display: flex; flex-direction: column; gap: 5px; }
.lg { display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-note); color: var(--dim); }
.ln { width: 22px; height: var(--rule-mid); display: inline-block; }
.ln.sheng { background: var(--gold); }
.ln.ke { background: repeating-linear-gradient(90deg, var(--fg) 0 4px, transparent 4px 7px); }

@media (prefers-reduced-motion: reduce) {
  .zoom-btns button, .fadeh-leave-active { transition: none; }
}
@media (max-width: 720px) { .vx-canvas { height: 380px; } }
</style>
