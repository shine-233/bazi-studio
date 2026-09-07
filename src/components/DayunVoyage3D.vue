<script setup lang="ts">
/**
 * 大运山河：十年一步化作连绵山峦，亲和度定山势高低与色泽
 * 互动：拖拽旋转 / 滚轮缩放 / 点击山峰选中该步大运 / 光点沿运途巡回
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { FrameGate, dprCap } from '../lib/perf'
import { sfx } from '../lib/sfx'

export interface VoyageStop {
  gz: string
  window: string
  fin: number
}

const props = defineProps<{ stops: VoyageStop[]; selected?: number | null }>()
const emit = defineEmits<{ select: [i: number] }>()

const container = ref<HTMLDivElement | null>(null)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let group: THREE.Group | null = null
let orb: THREE.Mesh | null = null
let orbLight: THREE.PointLight | null = null
let curve: THREE.CatmullRomCurve3 | null = null
let pillars: THREE.Mesh[] = []
let raf = 0
let disposed = false
let gate: FrameGate | null = null

let dragging = false
let lastX = 0
let lastY = 0
let movedPx = 0
let targetRotY = -0.5
let targetRotX = 0.22
let camZ = 15
let camZTarget = 15
let idleTimer: number | null = null
let themeObs: MutationObserver | null = null
const raycaster = new THREE.Raycaster()
const ndc = new THREE.Vector2()

/* WebGL 不认识 CSS 变量，所以这一景的颜色原来是六个写死的数字：
   0x5eead4 / 0xe8c473 / 0xf87171 的霓虹山峰、0xffd76e 的运途、
   0x33405a 的地面网格、#07080d 的天幕、还有近白的山名。
   六套皮肤下这块 380px 高的画布永远是同一片深蓝夜山，
   压在竹纸卡片里像开了个洞。改法：开场把令牌读成数字，
   data-theme 一变就重读重建。 */
function cssColor(name: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!raw) return fallback
  try {
    return new THREE.Color(raw).getHex()
  } catch {
    return fallback
  }
}

/** 山势三档与时间轴、命运长河同色：靛=顺、土黄=平、朱=逆 */
function readPal() {
  return {
    good: cssColor('--teal', 0x2a5a78),
    mid: cssColor('--amber', 0x7d5f1d),
    bad: cssColor('--red', 0xb8362b),
    // 平档取五行"金"的灰：--line 在纸底上太淡，山会看不见
    flat: cssColor('--metal', 0x5c6470),
    route: cssColor('--gold', 0xb8362b),
    orb: cssColor('--amber', 0x7d5f1d),
    line: cssColor('--line', 0xc6c8bf),
    ink: cssColor('--fg', 0x191a18),
    dim: cssColor('--dim', 0x4e534c),
    paper: cssColor('--inset', 0xfbfbf8),
  }
}
let pal = readPal()

function finColor(fin: number): number {
  if (fin >= 0.6) return pal.good
  if (fin >= 0.3) return pal.mid
  if (fin <= -0.3) return pal.bad
  return pal.flat
}

/** 山名牌：墨字压在纸上，不描光。原来主字 #f4efe2 副字 rgba(190,200,215,.9)，
    都是给深色天幕配的，换成纸底后等于白纸写白字。 */
function textSprite(main: string, sub: string): THREE.Sprite {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')!
  g.textAlign = 'center'
  g.font = '600 56px "Noto Serif SC", serif'
  g.fillStyle = '#' + pal.ink.toString(16).padStart(6, '0')
  g.fillText(main.slice(0, 2), 128, 52)
  g.font = '400 30px serif'
  g.fillStyle = '#' + pal.dim.toString(16).padStart(6, '0')
  g.fillText(sub, 128, 100)
  const tex = new THREE.CanvasTexture(c)
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  const sp = new THREE.Sprite(mat)
  sp.scale.set(2.1, 1.05, 1)
  return sp
}

function clearGroup(): void {
  if (!group) return
  group.traverse((o) => {
    if (o instanceof THREE.Sprite) {
      o.material.map?.dispose()
      o.material.dispose()
    }
  })
  pillars.forEach((p) => {
    p.geometry.dispose()
    ;(p.material as THREE.Material).dispose()
  })
  pillars = []
  group.clear()
}

function buildVoyage(): void {
  if (!scene || !group) return
  clearGroup()

  const n = props.stops.length
  const span = Math.max(10, n * 2.1)
  const tops: THREE.Vector3[] = []
  props.stops.forEach((s, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1)
    const x = (t - 0.5) * span
    const z = Math.sin(t * Math.PI * 2.3) * 2.6
    const h = 0.85 + Math.min(1, Math.abs(s.fin)) * 2.7
    const col = finColor(s.fin)
    const geo = new THREE.ConeGeometry(0.62 + Math.abs(s.fin) * 0.35, h, 6)
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(col).multiplyScalar(0.06),
      roughness: 0.55,
      metalness: 0.18,
      flatShading: true,
    })
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, h / 2, z)
    m.userData.stopIndex = i
    group!.add(m)
    pillars.push(m)

    const lab = textSprite(s.gz, s.window)
    lab.position.set(x, h + 0.78, z)
    group!.add(lab)

    /* 山脚光圈 */
    const rg = new THREE.RingGeometry(0.72, 0.92, 26)
    rg.rotateX(-Math.PI / 2)
    const rm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: props.selected === i ? 0.65 : 0.16 })
    const ring = new THREE.Mesh(rg, rm)
    ring.position.set(x, 0.02, z)
    group!.add(ring)

    tops.push(new THREE.Vector3(x, h + 0.25, z))
  })

  if (tops.length >= 2) {
    curve = new THREE.CatmullRomCurve3(tops, false, 'catmullrom', 0.35)
    const tg = new THREE.TubeGeometry(curve, Math.max(48, n * 12), 0.055, 8, false)
    const tm = new THREE.MeshBasicMaterial({ color: pal.route, transparent: true, opacity: 0.75 })
    group.add(new THREE.Mesh(tg, tm))
  } else {
    curve = null
  }

  /* 地面网格：格线走墨色，中线略重 */
  const grid = new THREE.GridHelper(span + 8, 24, pal.dim, pal.line)
  ;(grid.material as THREE.Material).transparent = true
  ;(grid.material as THREE.Material).opacity = 0.32
  group.add(grid)

  /* 巡回光点 */
  if (!orb) {
    orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 10),
      new THREE.MeshBasicMaterial({ color: pal.orb }),
    )
    orbLight = new THREE.PointLight(pal.orb, 2.2, 5)
    orb.add(orbLight)
    scene.add(orb)
  } else {
    ;(orb.material as THREE.MeshBasicMaterial).color.setHex(pal.orb)
    orbLight?.color.setHex(pal.orb)
  }
}

function animate(): void {
  if (disposed || !renderer || !scene || !camera || !group) return
  raf = requestAnimationFrame(animate)
  if (!dragging) targetRotY += 0.0012
  group.rotation.y += (targetRotY - group.rotation.y) * 0.09
  group.rotation.x += (targetRotX - group.rotation.x) * 0.09
  camZ += (camZTarget - camZ) * 0.08
  camera.position.set(0, 7.4, camZ)
  camera.lookAt(0, 0.8, 0)

  if (orb && curve) {
    const t = ((performance.now() / 1000) % 9) / 9
    const p = curve.getPointAt(Math.min(0.999, t))
    orb.position.copy(group.localToWorld(p.clone()))
  }

  if (gate?.shouldRender) renderer.render(scene, camera)
}

function onResize(): void {
  const el = container.value
  if (!el || !renderer || !camera) return
  renderer.setSize(el.clientWidth, el.clientHeight)
  camera.aspect = el.clientWidth / el.clientHeight
  camera.updateProjectionMatrix()
}

function onPointerDown(e: PointerEvent): void {
  dragging = true
  movedPx = 0
  lastX = e.clientX
  lastY = e.clientY
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onPointerMove(e: PointerEvent): void {
  if (!dragging) return
  const dx = e.clientX - lastX
  const dy = e.clientY - lastY
  movedPx += Math.abs(dx) + Math.abs(dy)
  lastX = e.clientX
  lastY = e.clientY
  targetRotY += dx * 0.0058
  targetRotX = Math.max(-0.1, Math.min(0.75, targetRotX + dy * 0.004))
}
function onPointerUp(e: PointerEvent): void {
  if (!dragging) return
  dragging = false
  scheduleIdle()
  if (movedPx < 6) pick(e)
}
function onPointerCancel(): void {
  dragging = false
}
function zoomBy(dir: number): void {
  camZTarget = Math.max(7, Math.min(26, camZTarget + dir * 2.4))
  scheduleIdle()
}
function pick(e: PointerEvent): void {
  const el = container.value
  if (!el || !camera) return
  const rect = el.getBoundingClientRect()
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
  raycaster.setFromCamera(ndc, camera)
  const hit = raycaster.intersectObjects(pillars, false)[0]
  if (hit) {
    const idx = (hit.object.userData as { stopIndex?: number }).stopIndex ?? null
    if (idx !== null && idx !== undefined) {
      emit('select', idx)
      sfx.pop()
    }
  }
}
function onWheel(e: WheelEvent): void {
  e.preventDefault()
  camZTarget = Math.max(7, Math.min(26, camZTarget + e.deltaY * 0.013))
  scheduleIdle()
}
function scheduleIdle(): void {
  if (idleTimer !== null) window.clearTimeout(idleTimer)
  idleTimer = window.setTimeout(() => {
    targetRotY += Math.PI * 2
  }, 5200)
}

/* 父组件重渲染会新建 stops 数组，按身份比较会整景销毁重建——改为深比较，内容没变不动 */
watch(
  () => `${JSON.stringify(props.stops)}#${String(props.selected)}`,
  () => buildVoyage(),
)

onMounted(() => {
  const el = container.value
  if (!el) return
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(dprCap(2))
  gate = gate ?? new FrameGate(renderer.domElement)
  renderer.setSize(el.clientWidth, el.clientHeight)
  el.appendChild(renderer.domElement)
  scene = new THREE.Scene()
  // 远山淡出到纸色（原来淡出到 0x0a0c12 的夜色，浅色皮肤下山脚会浮出一圈黑雾）
  scene.fog = new THREE.FogExp2(pal.paper, 0.03)
  camera = new THREE.PerspectiveCamera(46, el.clientWidth / el.clientHeight, 0.1, 160)

  scene.add(new THREE.AmbientLight(0xffffff, 0.86))
  const key = new THREE.DirectionalLight(0xfff6e6, 1.15)
  key.position.set(6, 11, 8)
  scene.add(key)
  // 补光取当前皮肤的靛，原为固定的 0x6fb8ff 冷蓝
  const rim = new THREE.DirectionalLight(cssColor('--teal', 0x2a5a78), 0.34)
  rim.position.set(-9, 6, -8)
  scene.add(rim)

  group = new THREE.Group()
  scene.add(group)
  buildVoyage()

  // 换皮肤即重读令牌重建山河
  themeObs = new MutationObserver(() => {
    pal = readPal()
    if (scene?.fog instanceof THREE.FogExp2) scene.fog.color.setHex(pal.paper)
    rim.color.setHex(cssColor('--teal', 0x2a5a78))
    buildVoyage()
  })
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  el.addEventListener('pointerdown', onPointerDown)
  el.addEventListener('pointermove', onPointerMove)
  el.addEventListener('pointerup', onPointerUp)
  el.addEventListener('pointercancel', onPointerCancel)
  el.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('resize', onResize)
  animate()
})

onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(raf)
    gate?.dispose()
  themeObs?.disconnect()
  themeObs = null
  window.removeEventListener('resize', onResize)
  const el = container.value
  if (el) {
    el.removeEventListener('pointerdown', onPointerDown)
    el.removeEventListener('pointermove', onPointerMove)
    el.removeEventListener('pointerup', onPointerUp)
    el.removeEventListener('pointercancel', onPointerCancel)
    el.removeEventListener('wheel', onWheel)
  }
  if (idleTimer !== null) window.clearTimeout(idleTimer)
  if (orb) {
    orb.geometry.dispose()
    ;(orb.material as THREE.Material).dispose()
    scene?.remove(orb)
    orb = null
    orbLight = null
  }
  clearGroup()
  renderer?.dispose()
  el?.querySelector('canvas')?.remove()
})
</script>

<template>
  <div class="dv-wrap">
    <div ref="container" class="dv-canvas"></div>
    <span class="dv-hint">
      <span class="hint-fine">拖拽环视 · 滚轮推近 · 点山峰看那十年的光景</span>
      <span class="hint-coarse">左右拖动环视 · 点山峰看那十年的光景</span>
    </span>
    <div class="zoom-btns">
      <button aria-label="推近" @click.stop.prevent="zoomBy(-1)">＋</button>
      <button aria-label="拉远" @click.stop.prevent="zoomBy(1)">－</button>
    </div>
  </div>
</template>

<style scoped>
/* 大运山河 · v3
   画布本身改成纸色（renderer 是 alpha:true，天幕其实由这层背景决定），
   原来是 #07080d 加一圈 radial-gradient 光晕——竹纸卡片上开的一个黑洞。
   两个 HUD 同理：缩放键原是 rgba(11,13,18,.72)+backdrop-blur 的玻璃圆钮，
   提示条原是 rgba(0,0,0,.3) 的 999px 胶囊，现在都是压了墨线的纸签。 */
.dv-wrap {
  position: relative;
  width: 100%;
  height: 380px;
  border-radius: var(--r-md);
  overflow: hidden;
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
}
.dv-canvas { position: absolute; inset: 0; cursor: grab; touch-action: pan-y; }
.dv-canvas:active { cursor: grabbing; }
.zoom-btns {
  position: absolute;
  right: 10px;
  bottom: 34px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.zoom-btns button {
  width: 40px;
  height: 40px;
  min-height: 0;
  padding: 0;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel);
  color: var(--gold);
  font-size: var(--fs-sub);
  letter-spacing: normal;
  line-height: 1;
  cursor: pointer;
}
.zoom-btns button:hover { border-color: var(--gold); }
.zoom-btns button:active { transform: translateY(1px); }
.hint-coarse { display: none; }
@media (pointer: coarse) {
  .hint-fine { display: none; }
  .hint-coarse { display: inline; }
}
.dv-hint {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translateX(-50%);
  font-size: var(--fs-note);
  color: var(--dim);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  padding: 2px 10px;
  border-radius: var(--r-sm);
  white-space: nowrap;
  pointer-events: none;
}
@media (max-width: 720px) { .dv-wrap { height: 300px; } }
</style>
