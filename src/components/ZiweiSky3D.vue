<script setup lang="ts">
/**
 * 紫微星空盘 · v3「朱墨刻本」
 * 互动：拖拽旋转 / 滚轮升降 / 点击宫位选中（与平面盘联动）/ 闲置自转
 *
 * v2 是一方夜空：#07080d 的底压一层金色 radial-gradient，FogExp2(0x0b0d14)，
 * 十二宫是 0x223047 深蓝标准材质（命宫 0x8a6a2f、选中 0x6b5bd6）各带 emissive，
 * 三盏灯（0xf2ead8 环境 + 0xffeccb 金主光 + 0x6fb8ff 蓝轮廓光）往上打；
 * 每颗星是一个实心球外套一个 opacity 0.16 的大光球，星名贴图还把 shadowBlur = 18
 * 的辉光烤进纹理；选中光环按 0.32 + 0.26·sin(t·4.2) 永远呼吸；三百点星尘飘在四周。
 * 四套浅色纸主题上，这一框是页面中间挖开的一个发光黑洞。
 *
 * v3 当它是一幅刻在纸上的星图：底透明露出纸，雾色即纸色，灯全撤（版画不布光，
 * 材质一律 MeshBasicMaterial），十二宫是纸上一圈淡分野，宫界与内外圈用墨线画出来
 * ——深度靠线，不靠光。星尘撤走（纸上的散点只会读成脏）。
 *
 * 星的分类换了记法：v2 把 禄/权/科/忌 从星名里剥掉、改用四个写死的颜色区分，
 * 可六套皮肤的色板本来就窄——xuan 的 --red 与 --gold 同色、shui 的 --teal 与 --red
 * 同色，四类颜色一落到纸上就塌成两类。刻本的办法是把那个字写回去：星名用墨，
 * 四化那个字用朱补在后面（忌用赤），煞星整名染赤。字比色经得住换皮。
 *
 * 换皮时整盘重画：星名宫名的颜色是烤进 CanvasTexture 的，改材质救不回来。
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { FrameGate, dprCap } from '../lib/perf'
import { sfx } from '../lib/sfx'

export interface SkyPalace {
  index: number
  name: string
  ganzhi: string
  mains: string
  extras: string[]
}

const props = defineProps<{ palaces: SkyPalace[] | null; mingIndex: number; selected: number | null }>()
const emit = defineEmits<{ select: [i: number] }>()

const container = ref<HTMLDivElement | null>(null)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let group: THREE.Group | null = null
let sectorMeshes: THREE.Mesh[] = []
let haloMesh: THREE.Mesh | null = null
let raf = 0
let disposed = false
let gate: FrameGate | null = null
let themeObs: MutationObserver | null = null
let dragging = false
let lastX = 0
let movedPx = 0
let targetRotY = 0
let camY = 8.6
let camYTarget = 8.6
let idleTimer: number | null = null
const raycaster = new THREE.Raycaster()
const ndc = new THREE.Vector2()

let motionQ: MediaQueryList | null = null
function reduceMotion(): boolean {
  if (typeof window === 'undefined') return false
  motionQ = motionQ ?? window.matchMedia('(prefers-reduced-motion: reduce)')
  return motionQ.matches
}

/** three.js 与 canvas 都读不到 CSS 变量，只能在建场景时把当前主题的色抄下来 */
function cssHex(name: string, fallback: string): string {
  const v = typeof document === 'undefined'
    ? ''
    : getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}
function cssColor(name: string, fallback: string): THREE.Color {
  return new THREE.Color(cssHex(name, fallback))
}
const paper = (): THREE.Color => cssColor('--inset', '#fbfbf8')
const plate = (): THREE.Color => cssColor('--panel-2', '#eceee7')
const rule = (): THREE.Color => cssColor('--line', '#c6c8bf')
const ink = (): THREE.Color => cssColor('--fg', '#191a18')
const verm = (): THREE.Color => cssColor('--gold', '#b8362b')
/** 在 sRGB 里混色：THREE.Color 存的是线性值，直接 lerp 会把一档淡色混得过亮
 *  （在 zhu 上量过一次：0.26 的朱在线性空间里混出来是一整片鲜红楔形） */
function mixSrgb(a: THREE.Color, b: THREE.Color, k: number): THREE.Color {
  const x = a.getHex(THREE.SRGBColorSpace)
  const y = b.getHex(THREE.SRGBColorSpace)
  const ch = (v: number, s: number): number => (v >> s) & 255
  const m = (s: number): number => Math.round(ch(x, s) * (1 - k) + ch(y, s) * k)
  return new THREE.Color().setHex((m(16) << 16) | (m(8) << 8) | m(0), THREE.SRGBColorSpace)
}
/** 宫格底色：素纸一档，命宫与选中各朝朱色压一档 */
function plateWash(k: number): THREE.Color {
  return k <= 0 ? plate() : mixSrgb(plate(), verm(), k)
}

function angleOf(i: number): number {
  return -Math.PI / 2 + (i * Math.PI * 2) / 12
}
let pulseBeads: THREE.Mesh[] = []
let pulseTrack: THREE.Vector3[] = []

function disposeSceneObjects(): void {
  sectorMeshes = []
  haloMesh = null
  pulseBeads = []
  pulseTrack = []
  if (!group) return
  group.traverse((o) => {
    if (o instanceof THREE.Sprite) {
      // 贴片的 geometry 是 three 模块级的共享实例，只能放贴图与材质
      o.material.map?.dispose()
      o.material.dispose()
      return
    }
    const obj = o as THREE.Mesh | THREE.LineSegments
    obj.geometry?.dispose()
    const mat = obj.material as THREE.Material | THREE.Material[] | undefined
    const release = (m: THREE.Material): void => {
      // 选中光环的材质跨重建缓存，只摘不销毁，下次选宫还要用
      if (m === _haloMat) return
      m.dispose()
    }
    if (Array.isArray(mat)) mat.forEach(release)
    else if (mat) release(mat)
  })
  scene?.remove(group)
  group = null
}

let _haloMat: THREE.MeshBasicMaterial | null = null
/** 选中宫的那道朱弧。缓存一份，重建时顺手按当前主题重上色 */
function haloMaterial(): THREE.MeshBasicMaterial {
  if (!_haloMat) _haloMat = new THREE.MeshBasicMaterial({ color: verm(), transparent: true, opacity: 0.85 })
  else _haloMat.color.copy(verm())
  return _haloMat
}

interface Run { t: string; c: string }
/** 贴片上的字：一枚 canvas 贴图，字族用刻本正文那一套。
 *  原来写死 '600 52px "Noto Serif SC"'，还把 shadowBlur = 18 的辉光烤进纹理——纸上不要辉光。
 *  runs 分段上色，是为了「星名用墨、四化那个字用朱」能落在同一枚贴片里。 */
function textSprite(runs: Run[], scale = 1): THREE.Sprite {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 96
  const g = c.getContext('2d')!
  g.font = `400 52px ${cssHex('--display', 'serif')}`
  // 字族列表带引号与空格，万一整条 font 没解析成功，canvas 会留在 10px sans-serif
  if (!/52px/.test(g.font)) g.font = '400 52px serif'
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  const w = runs.map((r) => g.measureText(r.t).width)
  let x = 128 - w.reduce((a, b) => a + b, 0) / 2
  runs.forEach((r, i) => {
    g.fillStyle = r.c
    g.fillText(r.t, x, 50)
    x += w[i]!
  })
  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 2
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  const sp = new THREE.Sprite(mat)
  sp.scale.set(1.9 * scale, 0.72 * scale, 1)
  return sp
}

/** 煞星：整名染赤。原来的判定把「化忌」也算进煞，现在忌是四化里的一个字，各归各处 */
const SHA_RE = /^(擎羊|陀罗|火星|铃星|地空|地劫)/
const HUA_RE = /^(.+?)(禄|权|科|忌)$/

/** 星名分段：名用墨（煞星用赤），四化那个字补在后面用朱（忌用赤） */
function starRuns(name: string): Run[] {
  const m = HUA_RE.exec(name)
  const base = (m ? m[1]! : name).slice(0, 4)
  const mark = m ? m[2]! : ''
  const red = cssHex('--red', '#b8362b')
  const runs: Run[] = [{ t: base, c: SHA_RE.test(base) ? red : cssHex('--fg', '#191a18') }]
  if (mark) runs.push({ t: mark, c: mark === '忌' ? red : cssHex('--gold', '#b8362b') })
  return runs
}

function ringLine(r: number, y: number, mat: THREE.LineBasicMaterial): THREE.LineLoop {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
  }
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat)
}

/** 星图的墨线：内外两圈、十二道宫界、中宫一圈。盘的深度是这几道线画出来的，不是灯打出来的 */
function addChartRules(): void {
  const g = group
  if (!g) return
  const fine = new THREE.LineBasicMaterial({ color: rule() })
  const edge = new THREE.LineBasicMaterial({ color: ink(), transparent: true, opacity: 0.5 })
  g.add(ringLine(3.1, 0.015, fine))
  g.add(ringLine(1.05, 0.08, fine))
  g.add(ringLine(6.3, 0.015, edge))
  const pts: THREE.Vector3[] = []
  for (let i = 0; i < 12; i++) {
    const a = angleOf(i) - Math.PI / 12
    pts.push(new THREE.Vector3(Math.cos(a) * 3.1, 0.015, -Math.sin(a) * 3.1))
    pts.push(new THREE.Vector3(Math.cos(a) * 6.3, 0.015, -Math.sin(a) * 6.3))
  }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), fine))
}

function buildSky(): void {
  if (!scene || !props.palaces) return
  disposeSceneObjects()
  // 上一步已把旧容器连同资源整体摘除并置空，这里换一个干净的新容器挂回场景，
  // 避免对已置空的 group 再调 clear() 抛空指针
  group = new THREE.Group()
  scene.add(group)
  sectorMeshes = []

  const inkHex = cssHex('--fg', '#191a18')
  const vermHex = cssHex('--gold', '#b8362b')
  props.palaces.forEach((p, i) => {
    const a0 = angleOf(i) - Math.PI / 12 + 0.028
    const a1 = angleOf(i) + Math.PI / 12 - 0.028
    const geo = new THREE.RingGeometry(3.1, 6.3, 20, 1, -a1, a1 - a0)
    geo.rotateX(-Math.PI / 2)
    const isMing = p.index === props.mingIndex
    const isSel = props.selected === i
    // 宫格＝纸上一块淡分野；原来是带 emissive 的深蓝／金／紫标准材质。
    // 两档朱只压到 0.20／0.10：这一块是整个扇形的底，比 CSS 里那些小签的 12% 底吃眼得多
    const mat = new THREE.MeshBasicMaterial({ color: plateWash(isSel ? 0.2 : isMing ? 0.1 : 0) })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.userData.palaceIndex = i
    group!.add(mesh)
    sectorMeshes.push(mesh)

    /* 宫位名：命宫染朱，其余用墨 */
    const lr = 6.95
    const nameSp = textSprite([{ t: p.name.slice(0, 4), c: isMing ? vermHex : inkHex }], 0.86)
    nameSp.position.set(Math.cos(angleOf(i)) * lr, 0.16, -Math.sin(angleOf(i)) * lr)
    group!.add(nameSp)

    /* 星辰＝一颗墨点，主星大一档、余星小一档（星图里点的大小就是亮度）。
       原来每颗星外面还套一个 opacity 0.16 的大光球，那是纯粹的辉光几何 */
    p.mains.split(/\s+/).filter(Boolean).forEach((s, k) => {
      const rr = 3.75 + ((k * 0.53 + i * 0.31) % 1.9)
      const aa = angleOf(i) + (((k % 3) - 1) * 0.075)
      const hh = 0.42 + ((k * 0.37 + i * 0.19) % 0.66)
      const sg = new THREE.SphereGeometry(k === 0 ? 0.15 : 0.105, 14, 10)
      const smesh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: ink() }))
      smesh.position.set(Math.cos(aa) * rr, hh, -Math.sin(aa) * rr)
      group!.add(smesh)
      const lab = textSprite(starRuns(s), 0.62)
      lab.position.set(smesh.position.x, smesh.position.y + 0.46, smesh.position.z)
      group!.add(lab)
    })
  })

  addChartRules()

  /* 中宫＝一枚素纸台，台面压一枚朱印☯；原来是 metalness 0.5 的 0x1a2130 金属饼 */
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 0.14, 40),
    new THREE.MeshBasicMaterial({ color: plate() }),
  )
  group.add(core)
  const tai = textSprite([{ t: '☯', c: vermHex }], 1.7)
  tai.position.set(0, 0.85, 0)
  group.add(tai)

  /* 选中宫的内圈压一道朱弧；原来这道弧在 animate 里按 sin 永远呼吸 */
  if (props.selected !== null && props.selected >= 0) {
    const hg = new THREE.RingGeometry(3.02, 3.24, 24, 1, -(angleOf(props.selected) + Math.PI / 12), Math.PI / 6)
    hg.rotateX(-Math.PI / 2)
    haloMesh = new THREE.Mesh(hg, haloMaterial())
    haloMesh.position.y = 0.02
    group.add(haloMesh)
  }

  /* 选中宫或命宫的三方四正引力共鸣星网 */
  pulseBeads = []
  pulseTrack = []
  const focusIdx = props.selected !== null && props.selected >= 0 ? props.selected : props.mingIndex
  if (focusIdx !== null && focusIdx >= 0) {
    const p0 = focusIdx
    const p1 = (focusIdx + 4) % 12 // 财帛
    const p2 = (focusIdx + 6) % 12 // 迁移 (对宫)
    const p3 = (focusIdx + 8) % 12 // 官禄

    const posOf = (idx: number): THREE.Vector3 => {
      const a = angleOf(idx)
      const r = 4.7
      return new THREE.Vector3(Math.cos(a) * r, 0.14, -Math.sin(a) * r)
    }

    const v0 = posOf(p0)
    const v1 = posOf(p1)
    const v2 = posOf(p2)
    const v3 = posOf(p3)
    pulseTrack = [v0, v1, v2, v3]

    // 四边围合 + 双对角线
    const linePts: THREE.Vector3[] = [
      v0, v1,  v1, v2,  v2, v3,  v3, v0, // 四正环
      v0, v2,  v1, v3, // 本对与财官会照线
    ]

    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts)
    const lineMat = new THREE.LineBasicMaterial({
      color: verm(),
      transparent: true,
      opacity: 0.55,
    })
    const resonanceLines = new THREE.LineSegments(lineGeo, lineMat)
    group.add(resonanceLines)

    // 4个三方四正交点处各置一枚共鸣朱印枢纽珠
    ;[v0, v1, v2, v3].forEach((pos, ki) => {
      const beadGeo = new THREE.SphereGeometry(ki === 0 ? 0.16 : 0.11, 12, 8)
      const beadMat = new THREE.MeshBasicMaterial({ color: ki === 0 ? verm() : cssColor('--gold', '#b3884d') })
      const bead = new THREE.Mesh(beadGeo, beadMat)
      bead.position.copy(pos)
      group!.add(bead)
    })

    // 沿三方四正轨道游走滑行的引力共鸣能量微珠
    for (let k = 0; k < 2; k++) {
      const pGeo = new THREE.SphereGeometry(0.08, 8, 6)
      const pMat = new THREE.MeshBasicMaterial({ color: verm() })
      const pMesh = new THREE.Mesh(pGeo, pMat)
      pMesh.position.copy(v0)
      group.add(pMesh)
      pulseBeads.push(pMesh)
    }
  }
}

/** 换皮：星名宫名的颜色是烤进 CanvasTexture 的，改材质救不回来——整盘重画 */
function watchTheme(): void {
  if (typeof MutationObserver === 'undefined') return
  themeObs = new MutationObserver(() => {
    if (scene?.fog instanceof THREE.FogExp2) scene.fog.color.copy(paper())
    buildSky()
  })
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}

function animate(): void {
  if (disposed || !renderer || !scene || !camera || !group) return
  raf = requestAnimationFrame(animate)
  if (!dragging && !reduceMotion()) targetRotY += 0.0016
  group.rotation.y += (targetRotY - group.rotation.y) * 0.09
  camY += (camYTarget - camY) * 0.08
  camera.position.y = camY
  camera.lookAt(0, 0.4, 0)

  // 轨道引力共鸣能量微珠滑行
  if (pulseBeads.length > 0 && pulseTrack.length === 4 && !reduceMotion()) {
    const t = performance.now() * 0.0006
    pulseBeads.forEach((pb, ki) => {
      const cycle = (t + ki * 0.5) % 1
      const segment = cycle * 4
      const segIdx = Math.floor(segment) % 4
      const segFrac = segment - Math.floor(segment)
      const from = pulseTrack[segIdx]!
      const to = pulseTrack[(segIdx + 1) % 4]!
      pb.position.lerpVectors(from, to, segFrac)
    })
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
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onPointerMove(e: PointerEvent): void {
  if (!dragging) return
  const dx = e.clientX - lastX
  movedPx += Math.abs(dx)
  lastX = e.clientX
  targetRotY += dx * 0.0062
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
  camYTarget = Math.max(4.4, Math.min(15, camYTarget + dir * 1.7))
  scheduleIdle()
}
function pick(e: PointerEvent): void {
  const el = container.value
  if (!el || !camera) return
  const rect = el.getBoundingClientRect()
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
  raycaster.setFromCamera(ndc, camera)
  const hit = raycaster.intersectObjects(sectorMeshes, false)[0]
  if (hit) {
    const idx = (hit.object.userData as { palaceIndex?: number }).palaceIndex ?? null
    if (idx !== null && idx !== undefined) {
      emit('select', idx)
      sfx.pentatonic('gong', 0.06)
    }
  }
}
function onWheel(e: WheelEvent): void {
  e.preventDefault()
  camYTarget = Math.max(4.4, Math.min(15, camYTarget + e.deltaY * 0.011))
  scheduleIdle()
}
function scheduleIdle(): void {
  if (idleTimer !== null) window.clearTimeout(idleTimer)
  if (reduceMotion()) return
  idleTimer = window.setTimeout(() => {
    targetRotY += Math.PI * 2
  }, 5200)
}

/* 父组件重渲染会新建 palaces 数组，按身份比较会整景销毁重建——改为深比较，内容没变不动 */
watch(
  () => `${JSON.stringify(props.palaces)}#${props.mingIndex}#${String(props.selected)}`,
  () => buildSky(),
)

/* 选中宫位时，平滑旋转星盘正对该宫 */
watch(
  () => props.selected,
  (sel) => {
    if (sel !== null && sel >= 0 && !reduceMotion()) {
      const a = angleOf(sel)
      const targetAngle = -a - Math.PI / 2
      const currentNorm = targetRotY % (Math.PI * 2)
      let diff = (targetAngle - currentNorm) % (Math.PI * 2)
      if (diff > Math.PI) diff -= Math.PI * 2
      if (diff < -Math.PI) diff += Math.PI * 2
      targetRotY += diff
      sfx.chime(320 + (sel % 5) * 40, 1.4, 0.05)
    }
  },
)

onMounted(() => {
  const el = container.value
  if (!el) return
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(dprCap(2))
  // 底透明：露出下面那张纸，不再自带一块 #07080d 的夜空
  renderer.setClearAlpha(0)
  gate = gate ?? new FrameGate(renderer.domElement)
  renderer.setSize(el.clientWidth, el.clientHeight)
  el.appendChild(renderer.domElement)
  scene = new THREE.Scene()
  // 雾色即纸色：盘的远边融进页面，而不是沉进黑里
  scene.fog = new THREE.FogExp2(paper().getHex(), 0.028)
  camera = new THREE.PerspectiveCamera(46, el.clientWidth / el.clientHeight, 0.1, 140)
  camera.position.set(0, camY, 11.4)
  camera.lookAt(0, 0.3, 0)
  // 三盏灯全撤了：版画不需要布光，场上材质一律 MeshBasicMaterial

  group = new THREE.Group()
  scene.add(group)
  buildSky()
  watchTheme()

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
  disposeSceneObjects()
  _haloMat?.dispose()
  _haloMat = null
  renderer?.dispose()
  el?.querySelector('canvas')?.remove()
})
</script>

<template>
  <div class="zs-wrap">
    <div ref="container" class="zs-canvas"></div>
    <div v-if="props.selected !== null && props.palaces && props.palaces[props.selected]" class="resonance-tag">
      <span class="tag-dot"></span>
      <span class="tag-txt">三方四正 · 引力共鸣（{{ props.palaces[props.selected].name }}）</span>
    </div>
    <span class="zs-hint">
      <span class="hint-fine">拖拽旋转 · 滚轮升降 · 点击宫位查看详情</span>
      <span class="hint-coarse">左右拖动旋转 · 点击宫位查看详情</span>
    </span>
    <div class="zoom-btns">
      <button aria-label="升高视角" @click.stop.prevent="zoomBy(-1)">＋</button>
      <button aria-label="降低视角" @click.stop.prevent="zoomBy(1)">－</button>
    </div>
  </div>
</template>

<style scoped>
/* 紫微星空盘 · v3「朱墨刻本」
   v2 的账：这一框是 14px 圆角，底是 rgba(--acc-rgb,0.07) 的 radial-gradient 压在
   #07080d 上（六套皮肤全被它压成 v2 的夜色）；两枚缩放钮是半透明黑圆钮，挂
   backdrop-filter: blur(4px) 毛玻璃、--gold-bright 的字（v3 已无此 token），按下还
   scale(0.92)；提示条是 999px 黑胶囊压 0.68rem 写死字号。
   v3：框＝一张托着星图的纸，钮与提示都是贴在纸上的纸片（与五行体素天穹同一套）。 */
.zs-wrap {
  position: relative;
  width: 100%;
  height: 400px;
  border-radius: var(--r-sm);
  overflow: hidden;
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
}
.zs-canvas { position: absolute; inset: 0; cursor: grab; touch-action: pan-y; }
.zs-canvas:active { cursor: grabbing; }

.resonance-tag {
  position: absolute;
  top: var(--sp-2);
  left: var(--sp-3);
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--bg);
  border: 1px solid var(--gold);
  padding: 2px 8px;
  border-radius: var(--r-sm);
  pointer-events: none;
  font-family: var(--serif);
  font-size: var(--fs-note);
  color: var(--gold);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}
.tag-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--gold);
  animation: dot-pulse 1.8s infinite ease-in-out;
}
@keyframes dot-pulse {
  0%, 100% { transform: scale(0.85); opacity: 0.6; }
  50% { transform: scale(1.3); opacity: 1; }
}

.zoom-btns {
  position: absolute;
  right: var(--sp-3);
  bottom: var(--sp-6);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
/* 全局按钮基线的 700 字重与 0.18em 字距会把 ＋－ 挤歪，四件中和一并补上 */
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
/* 提示条＝夹在图下的一条纸签 */
.zs-hint {
  position: absolute;
  left: 50%; bottom: var(--sp-2);
  transform: translateX(-50%);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  padding: 3px var(--sp-3);
  border-radius: var(--r-sm);
  font-size: var(--fs-note);
  color: var(--dim);
  white-space: nowrap;
  pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
  .zoom-btns button { transition: none; }
}
@media (max-width: 720px) { .zs-wrap { height: 320px; } }
</style>

