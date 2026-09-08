<script setup lang="ts">
/**
 * 易道长卷 —— 滚动叙事线
 * 六幕：无极 → 太极 → 两仪 → 五行 → 八卦 → 六十四卦。
 * 滚动只改数字（progress），画面在 rAF 里读取；文字面板按进度窗口淡入淡出。
 *
 * v3「朱墨刻本」：场里原来是一片发光塑料——500 颗 #e8c473 的金星尘、#e8c473 金盘
 * 压 #10131c 黑鱼的太极、两颗 AdditiveBlending 的径向渐变光球（#ffe3a8/#7fa8e8）、
 * 五颗硬编码五行色光球（#7bc47f/#ef7d57/#c9a15f/#d8dde6/#64a7e8）、#ffe3a8 的卦符、
 * 0xe8c473 的六十四格。现在全部改成印在纸上的东西：纸与墨的太极、纸底细边的圆片、
 * 朱的卦符与格子，色一律从主题 token 现取，换皮时 REPAINT 重跑一遍。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import * as THREE from 'three'
import { FrameGate, dprCap } from '../lib/perf'
import { sfx } from '../lib/sfx'

const router = useRouter()

/** 每处用了主题色的地方都往这里塞一个重上色闭包，换皮时统一重跑 */
const REPAINT: Array<() => void> = []
let themeWatcher: MutationObserver | null = null

/** three.js 与 canvas 都读不到 CSS 变量，只能现从根元素上抄 */
function css(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}
const cssColor = (name: string, fallback: string): THREE.Color => new THREE.Color(css(name, fallback))
/** 贴图里写字：先落一个稳的字体栈兜底，再试主题的 --display；后者不合法则被忽略 */
function setFont(g: CanvasRenderingContext2D, px: number): void {
  g.font = `${px}px "Noto Serif SC", serif`
  g.font = `${px}px ${css('--display', '"Noto Serif SC", serif')}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
}

const CHAPTERS = [
  { key: 'wuji', title: '无极', sub: '开始之前', text: '什么都没有。连「没有」这两个字，都还没有。' },
  { key: 'taiji', title: '太极', sub: '一动', text: '有了一点点不一样。动的那半边叫阳，静的那半边叫阴。' },
  { key: 'liangyi', title: '两仪', sub: '分阴分阳', text: '阳的一半显出来，阴的一半收进去。昼夜、进退、呼吸，都照这个分法。' },
  { key: 'wuxing', title: '五行', sub: '五种脾气', text: '木火土金水挨个登场。万物各有各的性子，相生相克，谁也别想独走。' },
  { key: 'bagua', title: '八卦', sub: '八个符号', text: '先民把整个世界，压缩成三根爻的八种排列。天、地、雷、风、水、火、山、泽。' },
  { key: 'liushisi', title: '六十四卦', sub: '六十四种处境', text: '卦是处境的名字。六十四格里，总有一格像你此刻站着的地方。' },
] as const

// 每幕在总进度里的窗口 [起, 峰, 落]
const WINDOWS: Array<[number, number, number]> = [
  [0.0, 0.06, 0.16],
  [0.16, 0.26, 0.34],
  [0.34, 0.43, 0.51],
  [0.51, 0.6, 0.69],
  [0.69, 0.78, 0.86],
  [0.86, 0.95, 1.0],
]

const wrap = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const progress = ref(0)
const activeIdx = ref(0)

function chapterAlpha(i: number): number {
  const p = progress.value
  const [a, b, c] = WINDOWS[i]!
  if (p < a || p > c) return 0
  if (p < b) return (p - a) / (b - a)
  const tail = c - b
  return tail < 1e-4 ? 1 : 1 - (p - b) / tail
}

const panelStyles = computed(() =>
  CHAPTERS.map((_, i) => ({
    opacity: chapterAlpha(i).toFixed(3),
    transform: `translateY(${(1 - chapterAlpha(i)) * 26}px)`,
  })),
)

function railClick(i: number): void {
  sfx.blip()
  const el = wrap.value
  if (!el) return
  const top = el.offsetTop + (i / CHAPTERS.length + 0.02) * (el.clientHeight - window.innerHeight)
  window.scrollTo({ top, behavior: 'smooth' })
}

function onKeyDown(e: KeyboardEvent): void {
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) {
    if (activeIdx.value < CHAPTERS.length - 1) {
      e.preventDefault()
      railClick(activeIdx.value + 1)
    }
  } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) {
    if (activeIdx.value > 0) {
      e.preventDefault()
      railClick(activeIdx.value - 1)
    }
  }
}

function goChart(): void {
  sfx.ding()
  router.push('/chart')
}

/* ---------- three.js 场景 ---------- */
let disposed = false
let gate: FrameGate | null = null
let raf = 0

/** 太极盘贴图：一半留纸一半上墨，阴中之阳点用朱，外圈一道墨边收住 */
function drawTaiji(c: HTMLCanvasElement): void {
  const g = c.getContext('2d')!
  const s = c.width
  const pg = css('--inset', '#fbfbf8')
  const fg = css('--fg', '#191a18')
  const gd = css('--gold', '#b8362b')
  const cx = s / 2
  const r = s / 2 - 10
  g.clearRect(0, 0, s, s)
  g.fillStyle = pg
  g.beginPath(); g.arc(cx, cx, r, Math.PI / 2, Math.PI * 1.5); g.fill()
  g.fillStyle = fg
  g.beginPath(); g.arc(cx, cx, r, Math.PI * 1.5, Math.PI / 2); g.fill()
  g.fillStyle = pg
  g.beginPath(); g.arc(cx, cx - r / 2, r / 2, 0, Math.PI * 2); g.fill()
  g.fillStyle = fg
  g.beginPath(); g.arc(cx, cx + r / 2, r / 2, 0, Math.PI * 2); g.fill()
  g.fillStyle = gd
  g.beginPath(); g.arc(cx, cx - r / 2, r / 15, 0, Math.PI * 2); g.fill()
  g.fillStyle = fg
  g.beginPath(); g.arc(cx, cx + r / 2, r / 15, 0, Math.PI * 2); g.fill()
  g.strokeStyle = fg
  g.lineWidth = 5
  g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.stroke()
}

function taijiTexture(): THREE.Texture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  drawTaiji(cv)
  const tex = new THREE.CanvasTexture(cv)
  tex.anisotropy = 4
  REPAINT.push(() => { drawTaiji(cv); tex.needsUpdate = true })
  return tex
}

/** 一枚印上去的圆片：纸底或墨底，外一道细边，中间压一个字 */
function drawDisc(c: HTMLCanvasElement, fillV: string, lineV: string, glyph: string, glyphV: string): void {
  const g = c.getContext('2d')!
  const s = c.width
  const r = s / 2 - 10
  g.clearRect(0, 0, s, s)
  g.fillStyle = css(fillV, '#fbfbf8')
  g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = css(lineV, '#191a18')
  g.lineWidth = 6
  g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.stroke()
  setFont(g, Math.round(s * 0.44))
  g.fillStyle = css(glyphV, '#191a18')
  g.fillText(glyph, s / 2, s / 2 + s * 0.02)
}

function discTexture(fillV: string, lineV: string, glyph: string, glyphV: string): THREE.Texture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  drawDisc(cv, fillV, lineV, glyph, glyphV)
  const tex = new THREE.CanvasTexture(cv)
  tex.anisotropy = 4
  REPAINT.push(() => { drawDisc(cv, fillV, lineV, glyph, glyphV); tex.needsUpdate = true })
  return tex
}

/** 卦符贴图：一个朱印上去的三爻符 */
function drawTrigram(c: HTMLCanvasElement, sym: string): void {
  const g = c.getContext('2d')!
  const s = c.width
  g.clearRect(0, 0, s, s)
  setFont(g, 84)
  g.fillStyle = css('--gold', '#b8362b')
  g.fillText(sym, s / 2, s / 2 + 4)
}

function trigramTexture(sym: string): THREE.Texture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  drawTrigram(cv, sym)
  const tex = new THREE.CanvasTexture(cv)
  REPAINT.push(() => { drawTrigram(cv, sym); tex.needsUpdate = true })
  return tex
}

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const host = stage.value!
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch {
    return // 无 WebGL 环境静默降级，文字面板仍可用 CSS 展示
  }
  renderer.setPixelRatio(dprCap(2))
  gate = gate ?? new FrameGate(renderer.domElement)
  renderer.setSize(host.clientWidth, host.clientHeight)
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, host.clientWidth / host.clientHeight, 0.1, 100)
  camera.position.set(0, 0, 11)

  // 无极：纸上还没落字，只有纸自己的一点纤维。原来是 500 颗 #e8c473 的金星尘
  const dustGeo = new THREE.BufferGeometry()
  const dustN = 500
  const pos = new Float32Array(dustN * 3)
  for (let i = 0; i < dustN; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 40
    pos[i * 3 + 1] = (Math.random() - 0.5) * 24
    pos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 4
  }
  const origPos = new Float32Array(pos)
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dustMat = new THREE.PointsMaterial({ color: cssColor('--line', '#c6c8bf'), size: 0.045, transparent: true, opacity: 0.5 })
  REPAINT.push(() => dustMat.color.copy(cssColor('--line', '#c6c8bf')))
  const dust = new THREE.Points(dustGeo, dustMat)
  scene.add(dust)

  // 太极盘
  const taiji = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 5.4),
    new THREE.MeshBasicMaterial({ map: taijiTexture(), transparent: true, opacity: 0 }),
  )
  scene.add(taiji)

  // 两仪：阳是纸片压墨字，阴是墨片压纸字。原来是两颗 additive 混合的渐变光球
  const yangOrb = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTexture('--inset', '--fg', '阳', '--fg'), transparent: true, opacity: 0, depthWrite: false }))
  const yinOrb = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTexture('--fg', '--fg', '阴', '--inset'), transparent: true, opacity: 0, depthWrite: false }))
  yangOrb.scale.setScalar(2.6)
  yinOrb.scale.setScalar(2.6)
  scene.add(yangOrb, yinOrb)

  // 五行五片：纸底，边与字取该行的主题色（五行的色是有信息量的一路，但得从 token 来）
  const WX = [
    { glyph: '木', v: '--wood' },
    { glyph: '火', v: '--fire' },
    { glyph: '土', v: '--earth' },
    { glyph: '金', v: '--metal' },
    { glyph: '水', v: '--water' },
  ]
  const wxOrbs = WX.map(({ glyph, v }) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTexture('--inset', v, glyph, v), transparent: true, opacity: 0, depthWrite: false }))
    sp.scale.setScalar(1.9)
    scene.add(sp)
    return sp
  })

  // 八卦符
  const SYMS = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷']
  const tris = SYMS.map((sym) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 1.35),
      new THREE.MeshBasicMaterial({ map: trigramTexture(sym), transparent: true, opacity: 0 }),
    )
    scene.add(m)
    return m
  })

  // 六十四卦点阵（8×8），一格一枚朱印
  const gridGeo = new THREE.BoxGeometry(0.22, 0.22, 0.05)
  const gridMat = new THREE.MeshBasicMaterial({ color: cssColor('--gold', '#b8362b'), transparent: true, opacity: 0 })
  REPAINT.push(() => gridMat.color.copy(cssColor('--gold', '#b8362b')))
  const grid = new THREE.InstancedMesh(gridGeo, gridMat, 64)
  const dummy = new THREE.Object3D()
  scene.add(grid)

  const smooth01 = (x: number): number => {
    const v = Math.max(0, Math.min(1, x))
    return v * v * (3 - 2 * v)
  }
  /** 幕内局部进度 0~1 */
  const local = (i: number): number => {
    const [a, , c] = WINDOWS[i]!
    return Math.max(0, Math.min(1, (progress.value - a) / Math.max(1e-4, c - a)))
  }

  let mx = 0
  let my = 0
  let clickWave = 0
  let clickWaveX = 0
  let clickWaveY = 0

  const onMouse = (e: MouseEvent): void => {
    mx = (e.clientX / window.innerWidth - 0.5) * 2
    my = -((e.clientY / window.innerHeight - 0.5) * 2)
  }
  window.addEventListener('mousemove', onMouse)

  const onStageClick = (e: MouseEvent): void => {
    sfx.chime(440, 1.4, 0.05)
    clickWave = 0.1
    const rect = host.getBoundingClientRect()
    clickWaveX = ((e.clientX - rect.left) / rect.width - 0.5) * 16
    clickWaveY = -((e.clientY - rect.top) / rect.height - 0.5) * 10
  }
  host.addEventListener('click', onStageClick)

  // 触屏没有 mousemove：滚动速度给镜头一点横向摇曳，手机上画面也活
  let lastScrollY: number | null = null
  let sway = 0
  const onTouchSway = (): void => {
    const y = window.scrollY
    if (lastScrollY !== null) sway = Math.max(-1, Math.min(1, sway + (y - lastScrollY) * 0.004))
    lastScrollY = y
  }
  window.addEventListener('scroll', onTouchSway, { passive: true })

  const resize = (): void => {
    renderer.setSize(host.clientWidth, host.clientHeight)
    camera.aspect = host.clientWidth / host.clientHeight
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', resize)

  const clock = new THREE.Clock()
  const tick = (): void => {
    if (disposed) return
    raf = requestAnimationFrame(tick)
    if (document.hidden) return
    const t = clock.getElapsedTime()
    const p = progress.value

    // 1 无极：纸纤维浮起来一点
    const wu = smooth01(chapterAlpha(0))
    ;(dust.material as THREE.PointsMaterial).opacity = 0.15 + wu * 0.35

    // 光标引力扰动纸尘粒子与震荡波
    const pArr = (dustGeo.attributes.position as THREE.BufferAttribute).array as Float32Array
    const curMx = mx * 10
    const curMy = my * 6
    if (clickWave > 0) {
      clickWave += 0.35
      if (clickWave > 14) clickWave = 0
    }
    for (let i = 0; i < dustN; i++) {
      const ox = origPos[i * 3]!
      const oy = origPos[i * 3 + 1]!
      const dx = ox - curMx
      const dy = oy - curMy
      const d2 = dx * dx + dy * dy
      let offX = 0
      let offY = 0
      if (d2 < 16) {
        const force = (1 - Math.sqrt(d2) / 4) * 0.4
        offX += (dx / (Math.sqrt(d2) + 0.1)) * force
        offY += (dy / (Math.sqrt(d2) + 0.1)) * force
      }
      if (clickWave > 0) {
        const cdx = ox - clickWaveX
        const cdy = oy - clickWaveY
        const dist = Math.sqrt(cdx * cdx + cdy * cdy)
        const diff = Math.abs(dist - clickWave)
        if (diff < 1.2) {
          const wavePush = (1.2 - diff) * 0.5
          offX += (cdx / (dist + 0.1)) * wavePush
          offY += (cdy / (dist + 0.1)) * wavePush
        }
      }
      pArr[i * 3] = ox + offX
      pArr[i * 3 + 1] = oy + offY
    }
    dustGeo.attributes.position.needsUpdate = true

    // 2 太极
    const tj = smooth01(chapterAlpha(1))
    ;(taiji.material as THREE.MeshBasicMaterial).opacity = tj * 0.92
    taiji.scale.setScalar(0.25 + tj * 0.75 + local(1) * 0.08)
    taiji.rotation.z = t * 0.25

    // 3 两仪：双鱼离盘成双珠
    const ly = smooth01(chapterAlpha(2))
    ;(yangOrb.material as THREE.SpriteMaterial).opacity = ly * 0.9
    ;(yinOrb.material as THREE.SpriteMaterial).opacity = ly * 0.9
    ;(taiji.material as THREE.MeshBasicMaterial).opacity *= 1 - local(2) * 0.85
    yangOrb.position.set(Math.cos(t * 0.9) * 3.4, Math.sin(t * 0.9) * 2.2, 1)
    yinOrb.position.set(-Math.cos(t * 0.9) * 3.4, -Math.sin(t * 0.9) * 2.2, 1)

    // 4 五行环
    const wxA = smooth01(chapterAlpha(3))
    wxOrbs.forEach((sp, i) => {
      ;(sp.material as THREE.SpriteMaterial).opacity = wxA * 0.85
      const a = t * 0.55 + (i * Math.PI * 2) / 5
      sp.position.set(Math.cos(a) * 4.1, Math.sin(a) * 4.1 * 0.62, 0.6)
    })

    // 5 八卦环
    const bg = smooth01(chapterAlpha(4))
    tris.forEach((m, i) => {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2
      m.position.set(Math.cos(a) * 5.1, Math.sin(a) * 5.1 * 0.72, 0.8)
      ;(m.material as THREE.MeshBasicMaterial).opacity = bg * 0.95
      m.rotation.y = Math.sin(t * 0.6 + i) * 0.18
    })

    // 6 六十四卦点阵
    const ls = smooth01(chapterAlpha(5))
    gridMat.opacity = ls * 0.9
    const spread = 0.62
    for (let i = 0; i < 64; i++) {
      const gx = (i % 8) - 3.5
      const gy = Math.floor(i / 8) - 3.5
      const appear = Math.max(0, Math.min(1, local(5) * 1.6 - i / 64))
      dummy.position.set(gx * spread * 1.15, gy * spread, 1.4)
      dummy.rotation.z = t * 0.1
      dummy.scale.setScalar(appear)
      dummy.updateMatrix()
      grid.setMatrixAt(i, dummy.matrix)
    }
    grid.instanceMatrix.needsUpdate = true

    dust.rotation.y = p * 0.8
    // 镜头横移 = 鼠标（桌面）+ 滚动进度漂移（全设备）+ 滚速摇曳（触屏）
    sway *= 0.94
    const wantX = mx * 0.6 + Math.sin(p * Math.PI * 2) * 0.35 + sway * 0.8
    camera.position.x += (wantX - camera.position.x) * 0.04
    camera.lookAt(0, 0, 0)

    if (gate?.shouldRender) renderer.render(scene, camera)
    if (reduced) return
  }
  tick()

  const onScroll = (): void => {
    const el = wrap.value
    if (!el) return
    const total = el.clientHeight - window.innerHeight
    progress.value = Math.max(0, Math.min(1, (window.scrollY - el.offsetTop) / Math.max(1, total)))
    activeIdx.value = WINDOWS.findIndex(([a, , c]) => progress.value >= a && progress.value <= c)
    if (activeIdx.value < 0) activeIdx.value = progress.value < 0 ? 0 : CHAPTERS.length - 1
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKeyDown)
  onScroll()

  // 换皮：根元素上的 data-theme 一变，所有取过色的地方重跑一遍（贴图重画 + 材质换色）
  themeWatcher = new MutationObserver(() => REPAINT.forEach((f) => f()))
  themeWatcher.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  onBeforeUnmountCleanup(() => {
    disposed = true
    cancelAnimationFrame(raf)
    gate?.dispose()
    themeWatcher?.disconnect()
    themeWatcher = null
    REPAINT.length = 0
    window.removeEventListener('mousemove', onMouse)
    host.removeEventListener('click', onStageClick)
    window.removeEventListener('scroll', onTouchSway)
    window.removeEventListener('resize', resize)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('keydown', onKeyDown)
    // 遍历整棵场景树释放 geometry / material / 贴图（太极、卦符、双珠的 CanvasTexture 都挂在材质上）
    const releaseMat = (m: THREE.Material): void => {
      ;(m as unknown as { map?: THREE.Texture | null }).map?.dispose()
      m.dispose()
    }
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      mesh.geometry?.dispose()
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach(releaseMat)
      else if (mat) releaseMat(mat)
    })
    scene.clear()
    renderer.dispose()
    host.contains(renderer.domElement) && host.removeChild(renderer.domElement)
  })
})

function onBeforeUnmountCleanup(fn: () => void): void {
  cleanups.push(fn)
}
const cleanups: Array<() => void> = []
onBeforeUnmount(() => {
  cleanups.forEach((f) => f())
})
</script>

<template>
  <div ref="wrap" class="story">
    <!-- 长卷画布（粘性视口） -->
    <div class="pin">
      <div ref="stage" class="stage"></div>
      <div
        v-for="(ch, i) in CHAPTERS"
        :key="ch.key"
        class="panel"
        :style="panelStyles[i]"
      >
        <span class="no">第{{ ['一', '二', '三', '四', '五', '六'][i] }}幕</span>
        <h2>{{ ch.title }}</h2>
        <em>{{ ch.sub }}</em>
        <p>{{ ch.text }}</p>
        <button v-if="i === CHAPTERS.length - 1" class="cta" @click="goChart()">☯ 去排一盘</button>
      </div>

      <!-- 右侧进度轨 -->
      <nav class="rail" aria-label="长卷各幕导览">
        <button
          v-for="(ch, i) in CHAPTERS"
          :key="'r' + ch.key"
          :class="{ on: activeIdx === i }"
          :aria-label="`第${['一', '二', '三', '四', '五', '六'][i]}幕：${ch.title}`"
          @click="railClick(i)"
        >
          <span class="rail-tooltip">{{ ch.title }}</span>
        </button>
      </nav>
      <div class="hint" :style="{ opacity: progress < 0.02 ? 1 : 0 }">↓ 慢慢往下滚</div>
    </div>
    <!-- 撑出滚动长度 -->
    <div class="spacer"></div>
  </div>
</template>

<style scoped>
/* 易道长卷 · v3「朱墨刻本」
   v2 的账（画面部分记在 script 顶部）：幕名是 var(--cute) 的 --gold-bright 加
   0 0 30px var(--glow) 的光晕；右轨是 11px 圆点，选中时 0 0 12px 光晕并放大 1.25 倍，
   过渡是 transition: all 0.25s cubic-bezier(0.34,1.56,0.64,1) 的回弹；
   字号行高间距一路写死 rem/px。
   v3：幕名是朱印的大字，不发光；右轨是六个方号——长卷侧边标的页码，选中就整块填朱。 */
.story {
  position: relative;
  height: 720vh;
}
.pin {
  position: sticky;
  top: 0;
  height: 100vh;
  overflow: hidden;
}
.stage {
  position: absolute;
  inset: 0;
}
.stage :deep(canvas) {
  width: 100%;
  height: 100%;
  display: block;
}
.panel {
  position: absolute;
  left: clamp(20px, 8vw, 120px);
  top: 50%;
  width: min(420px, 76vw);
  transform: translateY(-50%);
  pointer-events: none;
}
.panel .no {
  display: inline-block;
  font-size: var(--fs-note);
  letter-spacing: var(--ls-eyebrow);
  color: var(--teal);
  margin-bottom: var(--sp-2);
}
/* 幕名＝这一屏唯一的大字，朱印上去；原来还挂 0 0 30px var(--glow) */
.panel h2 {
  font-family: var(--display);
  font-size: var(--fs-display);
  color: var(--gold);
  line-height: var(--lh-display);
  margin-bottom: var(--sp-2);
}
.panel em {
  display: block;
  font-style: normal;
  font-family: var(--display);
  font-size: var(--fs-body);
  color: var(--gold);
  letter-spacing: var(--ls-cap);
  margin-bottom: var(--sp-3);
}
.panel p {
  font-size: var(--fs-body);
  line-height: var(--lh-loose);
  color: var(--fg);
}
.cta {
  pointer-events: auto;
  margin-top: var(--sp-4);
  padding: 10px var(--sp-5);
}
.rail {
  position: absolute;
  right: clamp(14px, 3vw, 40px);
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
/* 六个方号，像长卷侧边标的页码 */
.rail button {
  position: relative;
  width: 12px;
  height: 12px;
  border-radius: var(--r-sm);
  border: var(--rule-hair) solid var(--line);
  background: var(--inset);
  cursor: pointer;
  padding: 0;
  min-height: 0;
  transition: border-color var(--dur-fast) var(--ease-out),
              background-color var(--dur-fast) var(--ease-out),
              transform var(--dur-fast) var(--ease-out);
}
.rail button:hover {
  border-color: var(--gold);
  transform: scale(1.3);
}
.rail button.on {
  border-color: var(--gold);
  background: var(--gold);
  transform: scale(1.2);
}
.rail-tooltip {
  position: absolute;
  right: 22px;
  top: 50%;
  transform: translateY(-50%);
  background: var(--panel);
  border: var(--rule-hair) solid var(--line);
  color: var(--fg);
  font-family: var(--display);
  font-size: var(--fs-note);
  padding: 2px 6px;
  border-radius: var(--r-sm);
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--dur-fast) var(--ease-out);
}
.rail button:hover .rail-tooltip,
.rail button:focus-visible .rail-tooltip {
  opacity: 1;
}
.hint {
  position: absolute;
  bottom: var(--sp-6);
  left: 50%;
  transform: translateX(-50%);
  color: var(--dim);
  font-family: var(--display);
  letter-spacing: var(--ls-cap);
  transition: opacity var(--dur-med) var(--ease-out);
}

@media (max-width: 720px) {
  .story { height: 620vh; }
  .panel { left: 20px; right: 60px; width: auto; }
  .rail { right: 14px; }
}
/* ≤1100px 时右侧方号轨与 App 一炷香（right:7px）几乎贴边，移到左缘避开 */
@media (min-width: 721px) and (max-width: 1100px) {
  .rail { right: auto; left: 14px; }
}
/* 减动效：不做滚动动画，六幕文字改为顺序常显，内容不能跟着动画一起消失 */
@media (prefers-reduced-motion: reduce) {
  .story { height: auto; }
  .pin { position: static; height: auto; min-height: 60vh; padding: 48px 20px; }
  .panel {
    position: static;
    opacity: 1 !important;
    transform: none !important;
    width: auto;
    max-width: var(--measure);
    margin: 0 auto var(--sp-6);
    pointer-events: auto;
  }
  .rail { display: none; }
  .hint { display: none; }
}
</style>
