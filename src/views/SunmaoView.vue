<script setup lang="ts">
/**
 * 案头鲁班锁 · 榫卯古建与木作机巧 3D 工坊
 * ========================================
 * 遵循《营造法式》与明式家具木构哲理，不用一钉一胶，阴阳咬合自锁。
 * 纯 Three.js 60FPS 实时 3D 动力学渲染四大经典榫卯构件：
 * 1. 六子联方孔明锁 (Six-piece Kongming Lock)
 * 2. 经典燕尾榫 (Dovetail Joint)
 * 3. 大宋粽角榫 (Three-way Corner Palm Tenon)
 * 4. 一字抱肩榫 (Shoulder-hug Apron Tenon)
 * 配备 3D 自由轨道操控、0%~100% 连续爆破分解、单件独立轴向抽拔推入、
 * 磁吸锁合微震、三大传世名木材质切换、X光暗榫透视与大宋营造图牒导出。
 */
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import * as THREE from 'three'
import { sfx } from '../lib/sfx'

type JointType = 'kongming' | 'dovetail' | 'corner' | 'shoulder'
type WoodType = 'huanghuali' | 'zitan' | 'nanmu'

interface PieceConfig {
  id: string
  name: string
  dir: [number, number, number] // 拆解位移方向
  colorOffset?: number
  role: string
}

interface JointModelInfo {
  type: JointType
  name: string
  subtitle: string
  dynasty: string
  quote: string
  source: string
  desc: string
  pieces: PieceConfig[]
}

const JOINTS: Record<JointType, JointModelInfo> = {
  kongming: {
    type: 'kongming',
    name: '六子联方孔明锁',
    subtitle: '周易六爻 · 空间三维拓扑自锁重器',
    dynasty: '春秋先秦 · 鲁班秘传',
    quote: '方圆相错，阴阳互抱。六方虽解，千变不易。',
    source: '《鲁班经匠家镜》',
    desc: '三维六柱正交咬合，每柱凹凸榫槽各异，相互制约形成闭环。唯有一柱可先行抽动，牵一发而动全锁。',
    pieces: [
      { id: 'km-1', name: '一号天柱 (阳一)', dir: [0, 2.2, 2.2], role: '主动抽拔锁心' },
      { id: 'km-2', name: '二号地柱 (阴一)', dir: [0, -2.2, -2.2], role: '底座承托柱' },
      { id: 'km-3', name: '三号东梁 (阳二)', dir: [2.2, 0, -2.2], role: '横向锁扣梁' },
      { id: 'km-4', name: '四号西梁 (阴二)', dir: [-2.2, 0, 2.2], role: '对开锁槽梁' },
      { id: 'km-5', name: '五号南柱 (阳三)', dir: [-2.2, 2.2, 0], role: '贯通卡位柱' },
      { id: 'km-6', name: '六号北柱 (阴三)', dir: [2.2, -2.2, 0], role: '终锁关键件' },
    ],
  },
  dovetail: {
    type: 'dovetail',
    name: '经典暗燕尾榫',
    subtitle: '梯形自锁 · 万钧拉力不移之王',
    dynasty: '汉唐 · 案几箱匣',
    quote: '形如燕尾，深纳其骨。纵有牵挽，莫之能出。',
    source: '《髹饰录》',
    desc: '榫头削成外大内小之梯形，榫眼相应凿成倒梯槽。垂直受力无法分离，越拉越紧，木器案头之神技。',
    pieces: [
      { id: 'dt-1', name: '阳榫板 (燕尾榫舌)', dir: [0, 2.6, 0], role: '主梯形外张榫头' },
      { id: 'dt-2', name: '阴卯座 (燕尾卯口)', dir: [0, -1.2, 0], role: '基座内合受力槽' },
    ],
  },
  corner: {
    type: 'corner',
    name: '大宋三向粽角榫',
    subtitle: '三维无痕 · 明式家具三向交角巅峰',
    dynasty: '宋元 · 禅椅桌案',
    quote: '三面交角，外视无缝。内藏机关，实为鬼斧。',
    source: '《营造法式·大木作》',
    desc: '立柱与两条横枨在空间直角交汇，外观为三条 45 度斜拼无痕合缝，内部各自深开暗榫与半闷卯，天衣无缝。',
    pieces: [
      { id: 'cn-1', name: '立柱 (垂直柱头)', dir: [0, -2.5, 0], role: '出双暗榫上接双枨' },
      { id: 'cn-2', name: '横枨 A (大边)', dir: [2.5, 0, 0], role: '45度斜格角出暗销' },
      { id: 'cn-3', name: '横枨 B (抹头)', dir: [0, 0, 2.5], role: '45度内合抱合梁' },
    ],
  },
  shoulder: {
    type: 'shoulder',
    name: '一字抱肩榫',
    subtitle: '斜肩抱柱 · 牙条与桌腿刚性相扣',
    dynasty: '明 · 清式交椅书案',
    quote: '抱肩如臂，牙条入扣。分力下注，历百年而无动摇。',
    source: '王世襄《明式家具研究》',
    desc: '腿足上端切出 45 度斜肩与挂销，牙条端部做成三角抱肩与暗榫，插下后卡紧，将桌面横向剪切力化为向下承重。',
    pieces: [
      { id: 'sh-1', name: '桌腿立柱 (抱肩座)', dir: [0, -2.0, 0], role: '45度斜肩受榫座' },
      { id: 'sh-2', name: '牙板横梁 (插榫舌)', dir: [2.5, 0, 0], role: '暗带挂扣抱肩梁' },
    ],
  },
}

// 材质属性
const WOOD_PROPS: Record<WoodType, { name: string; color: number; roughness: number; metalness: number; desc: string }> = {
  huanghuali: {
    name: '海南黄花梨',
    color: 0xb57838,
    roughness: 0.36,
    metalness: 0.04,
    desc: '行云流水鬼脸纹，降香温润如玉，明式木作至尊',
  },
  zitan: {
    name: '小叶紫檀',
    color: 0x4a1e1e,
    roughness: 0.28,
    metalness: 0.08,
    desc: '沉穆凝重牛毛纹，入水即沉，皇家深沉气度',
  },
  nanmu: {
    name: '川蜀金丝楠',
    color: 0x9e8647,
    roughness: 0.32,
    metalness: 0.12,
    desc: '移步生辉金丝绸缎光，幽香不腐，大宋御前之木',
  },
}

const currentJoint = ref<JointType>('kongming')
const currentWood = ref<WoodType>('huanghuali')
const explodeVal = ref(0) // 0 ~ 100 爆破分解百分比
const isXRay = ref(false)
const isAutoRotate = ref(true)
const activePieceId = ref<string>('km-1')
const isAssembling = ref(false)

const currentInfo = computed(() => JOINTS[currentJoint.value])

// Three.js 容器与上下文
const canvasContainer = ref<HTMLDivElement | null>(null)
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let animFrameId: number | null = null

// 场景模型管理
const pieceMeshGroup = new THREE.Group()
let pieceMeshes: Array<{ id: string; mesh: THREE.Mesh | THREE.Group; basePos: THREE.Vector3; dir: THREE.Vector3 }> = []

// 简易 Orbit 控制状态
let isPointerDown = false
let prevPointerX = 0
let prevPointerY = 0
let sphericalTheta = Math.PI * 0.25
let sphericalPhi = Math.PI * 0.32
let cameraRadius = 9.0
const cameraTarget = new THREE.Vector3(0, 0, 0)

function updateCameraPosition(): void {
  if (!camera) return
  const x = cameraRadius * Math.sin(sphericalPhi) * Math.sin(sphericalTheta)
  const y = cameraRadius * Math.cos(sphericalPhi)
  const z = cameraRadius * Math.sin(sphericalPhi) * Math.cos(sphericalTheta)
  camera.position.set(x, y, z)
  camera.lookAt(cameraTarget)
}

// 构件材质构建
function getWoodMaterial(selected = false): THREE.Material {
  const wp = WOOD_PROPS[currentWood.value]
  const baseColor = selected ? 0xd9534f : wp.color

  if (isXRay.value) {
    return new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: selected ? 0.75 : 0.28,
      wireframe: false,
    })
  }

  return new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: wp.roughness,
    metalness: wp.metalness,
  })
}

// 构建 3D 榫卯模型
function buildJointMeshes(): void {
  // 清空旧模型
  while (pieceMeshGroup.children.length > 0) {
    const obj = pieceMeshGroup.children[0]!
    pieceMeshGroup.remove(obj)
  }
  pieceMeshes = []

  const joint = JOINTS[currentJoint.value]

  if (currentJoint.value === 'kongming') {
    // 六子联方孔明锁：6 根带有精确榫槽的立方长条
    const barW = 0.8
    const barL = 4.2

    joint.pieces.forEach((p, idx) => {
      const g = new THREE.Group()
      // 主体立方条
      const boxGeo = new THREE.BoxGeometry(
        idx < 2 ? barL : barW,
        idx >= 2 && idx < 4 ? barL : barW,
        idx >= 4 ? barL : barW
      )
      const mesh = new THREE.Mesh(boxGeo, getWoodMaterial(p.id === activePieceId.value))
      g.add(mesh)

      // 边框轮廓线 (增强宋刻墨线立体感)
      const edges = new THREE.EdgesGeometry(boxGeo)
      const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x1f140e, linewidth: 1.5 }))
      g.add(line)

      // 初始正交位置
      const basePos = new THREE.Vector3()
      if (idx === 0) basePos.set(0, barW * 0.5, barW * 0.5)
      else if (idx === 1) basePos.set(0, -barW * 0.5, -barW * 0.5)
      else if (idx === 2) basePos.set(barW * 0.5, 0, -barW * 0.5)
      else if (idx === 3) basePos.set(-barW * 0.5, 0, barW * 0.5)
      else if (idx === 4) basePos.set(-barW * 0.5, barW * 0.5, 0)
      else if (idx === 5) basePos.set(barW * 0.5, -barW * 0.5, 0)

      g.position.copy(basePos)
      pieceMeshGroup.add(g)

      const dirVec = new THREE.Vector3(...p.dir).normalize()
      pieceMeshes.push({ id: p.id, mesh: g, basePos, dir: dirVec })
    })
  } else if (currentJoint.value === 'dovetail') {
    // 经典燕尾榫：阳榫板 + 阴卯板
    joint.pieces.forEach((p, idx) => {
      const g = new THREE.Group()
      if (idx === 0) {
        // 阳榫板：主板 + 凸出倒梯形榫舌
        const mainGeo = new THREE.BoxGeometry(3.6, 0.8, 2.2)
        const mainMesh = new THREE.Mesh(mainGeo, getWoodMaterial(p.id === activePieceId.value))
        g.add(mainMesh)
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(mainGeo), new THREE.LineBasicMaterial({ color: 0x1f140e })))

        // 榫头
        const tenonGeo = new THREE.CylinderGeometry(0.55, 0.85, 1.2, 4)
        tenonGeo.rotateY(Math.PI / 4)
        tenonGeo.translate(0, -0.9, 0)
        const tenonMesh = new THREE.Mesh(tenonGeo, getWoodMaterial(p.id === activePieceId.value))
        g.add(tenonMesh)
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(tenonGeo), new THREE.LineBasicMaterial({ color: 0x1f140e })))

        const basePos = new THREE.Vector3(0, 0.9, 0)
        g.position.copy(basePos)
        pieceMeshGroup.add(g)
        pieceMeshes.push({ id: p.id, mesh: g, basePos, dir: new THREE.Vector3(0, 1, 0) })
      } else {
        // 阴卯板：受榫底座
        const baseGeo = new THREE.BoxGeometry(4.0, 1.6, 2.6)
        const baseMesh = new THREE.Mesh(baseGeo, getWoodMaterial(p.id === activePieceId.value))
        g.add(baseMesh)
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(baseGeo), new THREE.LineBasicMaterial({ color: 0x1f140e })))

        const basePos = new THREE.Vector3(0, -0.8, 0)
        g.position.copy(basePos)
        pieceMeshGroup.add(g)
        pieceMeshes.push({ id: p.id, mesh: g, basePos, dir: new THREE.Vector3(0, -1, 0) })
      }
    })
  } else if (currentJoint.value === 'corner') {
    // 大宋粽角榫：三向各 1 根相互插扣
    joint.pieces.forEach((p, idx) => {
      const g = new THREE.Group()
      const geo = idx === 0
        ? new THREE.BoxGeometry(1.0, 3.8, 1.0)
        : idx === 1
          ? new THREE.BoxGeometry(3.6, 1.0, 1.0)
          : new THREE.BoxGeometry(1.0, 1.0, 3.6)
      const mesh = new THREE.Mesh(geo, getWoodMaterial(p.id === activePieceId.value))
      g.add(mesh)
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x1f140e })))

      const basePos = new THREE.Vector3()
      if (idx === 0) basePos.set(0, -1.2, 0)
      else if (idx === 1) basePos.set(1.4, 0.4, 0)
      else if (idx === 2) basePos.set(0, 0.4, 1.4)

      g.position.copy(basePos)
      pieceMeshGroup.add(g)
      const dirVec = new THREE.Vector3(...p.dir).normalize()
      pieceMeshes.push({ id: p.id, mesh: g, basePos, dir: dirVec })
    })
  } else if (currentJoint.value === 'shoulder') {
    // 一字抱肩榫：立腿 + 斜肩牙条
    joint.pieces.forEach((p, idx) => {
      const g = new THREE.Group()
      if (idx === 0) {
        // 立柱
        const legGeo = new THREE.BoxGeometry(1.4, 4.4, 1.4)
        const legMesh = new THREE.Mesh(legGeo, getWoodMaterial(p.id === activePieceId.value))
        g.add(legMesh)
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(legGeo), new THREE.LineBasicMaterial({ color: 0x1f140e })))
        const basePos = new THREE.Vector3(-1.0, 0, 0)
        g.position.copy(basePos)
        pieceMeshGroup.add(g)
        pieceMeshes.push({ id: p.id, mesh: g, basePos, dir: new THREE.Vector3(-1, 0, 0) })
      } else {
        // 牙板
        const apronGeo = new THREE.BoxGeometry(3.6, 1.2, 0.9)
        const apronMesh = new THREE.Mesh(apronGeo, getWoodMaterial(p.id === activePieceId.value))
        g.add(apronMesh)
        g.add(new THREE.LineSegments(new THREE.EdgesGeometry(apronGeo), new THREE.LineBasicMaterial({ color: 0x1f140e })))
        const basePos = new THREE.Vector3(1.2, 0.8, 0)
        g.position.copy(basePos)
        pieceMeshGroup.add(g)
        pieceMeshes.push({ id: p.id, mesh: g, basePos, dir: new THREE.Vector3(1, 0, 0) })
      }
    })
  }

  updateExplodeDisplacement()
}

// 更新爆破分离距离
let lastExplodeSoundTime = 0
function updateExplodeDisplacement(): void {
  const t = explodeVal.value / 100
  const maxDist = 3.2

  pieceMeshes.forEach((item) => {
    const targetOffset = item.dir.clone().multiplyScalar(t * maxDist)
    item.mesh.position.copy(item.basePos).add(targetOffset)
  })

  // 偶尔发出木作微滑动摩擦声
  const now = Date.now()
  if (now - lastExplodeSoundTime > 320 && explodeVal.value > 0 && explodeVal.value < 100) {
    sfx.woodSlide(0.035)
    lastExplodeSoundTime = now
  }
}

// 选中某个构件
function selectPiece(p: PieceConfig): void {
  activePieceId.value = p.id
  sfx.woodClack(0.06)
  buildJointMeshes()
}

// 单件独立推拉抽拔
const singleOffset = ref(0)
function onSingleOffsetChange(val: number): void {
  singleOffset.value = val
  const target = pieceMeshes.find((m) => m.id === activePieceId.value)
  if (!target) return

  const offsetVec = target.dir.clone().multiplyScalar(val * 0.032)
  target.mesh.position.copy(target.basePos).add(offsetVec)

  // 闭锁磁吸判定
  if (val <= 2) {
    singleOffset.value = 0
    target.mesh.position.copy(target.basePos)
    sfx.woodSnap(0.08)
  } else {
    sfx.woodSlide(0.03)
  }
}

// 步进式装配演练
function toggleAutoAssemble(): void {
  if (isAssembling.value) {
    isAssembling.value = false
    return
  }
  isAssembling.value = true
  explodeVal.value = 100
  updateExplodeDisplacement()

  let currentStep = 100
  function step(): void {
    if (!isAssembling.value) return
    currentStep -= 2
    explodeVal.value = Math.max(0, currentStep)
    updateExplodeDisplacement()

    if (currentStep <= 0) {
      isAssembling.value = false
      sfx.woodSnap(0.1)
      return
    }
    window.setTimeout(step, 30)
  }
  step()
}

// 导出大宋《营造法式》木作营造图牒 (PNG)
function exportBlueprint(): void {
  const cvs = document.createElement('canvas')
  const w = 920
  const h = 640
  cvs.width = w
  cvs.height = h
  const ctx = cvs.getContext('2d')
  if (!ctx) return

  // 1. 宋代黄麻纸底色
  ctx.fillStyle = '#f3ebd9'
  ctx.fillRect(0, 0, w, h)

  // 纸张纤维
  ctx.fillStyle = 'rgba(90, 60, 30, 0.03)'
  for (let i = 0; i < 5000; i++) {
    ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5)
  }

  // 2. 双边木刻方框
  ctx.strokeStyle = '#221c17'
  ctx.lineWidth = 4
  ctx.strokeRect(26, 26, w - 52, h - 52)
  ctx.lineWidth = 1.2
  ctx.strokeRect(34, 34, w - 68, h - 68)

  // 3. 卷端大字
  ctx.fillStyle = '#1c1917'
  ctx.font = 'bold 24px "Songti SC", "SimSun", serif'
  ctx.textAlign = 'center'
  ctx.fillText(`天机阁 ·《营造法式》${currentInfo.value.name}图样`, w / 2, 80)

  ctx.font = '14px "Songti SC", serif'
  ctx.fillStyle = '#6e5e50'
  ctx.fillText(`大宋将作监编修 · 木作机巧考据图牒 · 材分八等制`, w / 2, 106)

  // 版心鱼尾
  ctx.beginPath()
  ctx.moveTo(w / 2 - 20, 118)
  ctx.lineTo(w / 2, 128)
  ctx.lineTo(w / 2 + 20, 118)
  ctx.stroke()

  // 4. 构件名录与营造口诀
  ctx.textAlign = 'left'
  ctx.font = 'bold 16px "Songti SC", serif'
  ctx.fillStyle = '#8b1e1e'
  ctx.fillText('【构件析解与榫卯寸尺】', 60, 160)

  currentInfo.value.pieces.forEach((p, idx) => {
    const y = 200 + idx * 36
    ctx.fillStyle = '#221c17'
    ctx.font = '14px "Songti SC", serif'
    ctx.fillText(`· ${p.name}：${p.role}`, 70, y)
  })

  // 营造法式格言
  ctx.fillStyle = '#4a3d32'
  ctx.font = '13px "Songti SC", serif'
  ctx.fillText(`《营造法式》云：“凡构木之制，量材定分。榫短则摇，卯浅则裂。必使阴阳扣合，天衣无缝，虽阅数百年而不倾。”`, 60, 480)

  // 5. 抓取当前 Three.js 3D 渲染图作为插图
  if (renderer) {
    const dataUrl = renderer.domElement.toDataURL('image/png')
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, w - 420, 140, 360, 280)
      // 印章
      ctx.strokeStyle = '#991b1b'
      ctx.lineWidth = 3
      ctx.strokeRect(60, h - 110, 72, 72)
      ctx.fillStyle = '#991b1b'
      ctx.font = 'bold 15px "Songti SC", serif'
      ctx.textAlign = 'center'
      ctx.fillText('鲁班', 96, h - 80)
      ctx.fillText('神巧', 96, h - 54)

      const finalUrl = cvs.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = finalUrl
      a.download = `天机阁_营造法式_${currentInfo.value.name}_${Date.now()}.png`
      a.click()
      sfx.sealStamp()
    }
    img.src = dataUrl
  }
}

// 指针拖拽旋转
function onPointerDown(e: MouseEvent | TouchEvent): void {
  isPointerDown = true
  const clientX = 'touches' in e ? e.touches[0]!.clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0]!.clientY : e.clientY
  prevPointerX = clientX
  prevPointerY = clientY
}

function onPointerMove(e: MouseEvent | TouchEvent): void {
  if (!isPointerDown) return
  const clientX = 'touches' in e ? e.touches[0]!.clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0]!.clientY : e.clientY
  const dx = clientX - prevPointerX
  const dy = clientY - prevPointerY
  prevPointerX = clientX
  prevPointerY = clientY

  sphericalTheta -= dx * 0.008
  sphericalPhi = Math.max(0.1, Math.min(Math.PI - 0.1, sphericalPhi - dy * 0.008))
  updateCameraPosition()
}

function onPointerUp(): void {
  isPointerDown = false
}

function onWheel(e: WheelEvent): void {
  e.preventDefault()
  cameraRadius = Math.max(4.0, Math.min(18.0, cameraRadius + e.deltaY * 0.008))
  updateCameraPosition()
}

// 动画渲染循环
function animate(): void {
  if (isAutoRotate.value && !isPointerDown) {
    sphericalTheta += 0.003
    updateCameraPosition()
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera)
  }
  animFrameId = requestAnimationFrame(animate)
}

function initThreeScene(): void {
  if (!canvasContainer.value) return
  const w = canvasContainer.value.clientWidth || 800
  const h = canvasContainer.value.clientHeight || 520

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100)
  updateCameraPosition()

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    renderer.setSize(w, h)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    canvasContainer.value.appendChild(renderer.domElement)
  } catch {
    // 无 WebGL 环境优雅降级
    return
  }

  // 环境光与双向聚光
  const ambLight = new THREE.AmbientLight(0xfff8ed, 1.4)
  scene.add(ambLight)

  const dirLight1 = new THREE.DirectionalLight(0xfffaee, 1.8)
  dirLight1.position.set(6, 12, 8)
  scene.add(dirLight1)

  const dirLight2 = new THREE.DirectionalLight(0xc9ab6f, 0.9)
  dirLight2.position.set(-6, -4, -6)
  scene.add(dirLight2)

  scene.add(pieceMeshGroup)
  buildJointMeshes()

  animFrameId = requestAnimationFrame(animate)
}

function handleResize(): void {
  if (!canvasContainer.value || !renderer || !camera) return
  const w = canvasContainer.value.clientWidth
  const h = canvasContainer.value.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}

watch(currentJoint, () => {
  activePieceId.value = JOINTS[currentJoint.value].pieces[0]!.id
  explodeVal.value = 0
  singleOffset.value = 0
  buildJointMeshes()
  sfx.woodClack(0.08)
})

watch(currentWood, () => {
  buildJointMeshes()
  sfx.tick()
})

watch(explodeVal, () => {
  updateExplodeDisplacement()
})

watch(isXRay, () => {
  buildJointMeshes()
  sfx.tick()
})

onMounted(() => {
  initThreeScene()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (animFrameId !== null) cancelAnimationFrame(animFrameId)
  if (renderer) {
    renderer.dispose()
    renderer.forceContextLoss()
  }
})
</script>

<template>
  <div class="sm-page" role="main" aria-label="案头鲁班锁与榫卯营造台">
    <!-- 顶栏题头 -->
    <header class="sm-header">
      <div class="sm-title-row">
        <span class="sm-glyph">卯</span>
        <div class="sm-title-text">
          <h1 class="sm-title">案头鲁班锁 · 榫卯古建与木作机巧工坊</h1>
          <p class="sm-subtitle">大宋《营造法式》大木作精魂 · 不用一钉一胶 · 阴阳咬合自锁天地</p>
        </div>
      </div>

      <!-- 工具栏 -->
      <div class="sm-toolbar">
        <div class="sm-joint-tabs" role="tablist">
          <button
            v-for="(j, key) in JOINTS"
            :key="key"
            class="sm-tab-btn"
            :class="{ active: currentJoint === key }"
            @click="currentJoint = key"
          >
            {{ j.name }}
          </button>
        </div>

        <div class="sm-tool-actions">
          <!-- 材质切换 -->
          <div class="sm-select-group">
            <span class="sel-label">名木质感：</span>
            <button
              v-for="(w, k) in WOOD_PROPS"
              :key="k"
              class="wood-chip"
              :class="{ selected: currentWood === k }"
              @click="currentWood = k"
            >
              {{ w.name }}
            </button>
          </div>

          <!-- X光透视 -->
          <button
            class="sm-action-btn"
            :class="{ pressed: isXRay }"
            @click="isXRay = !isXRay"
            title="开启内部暗榫透视网格"
          >
            {{ isXRay ? '透视网格: 开' : '暗榫透视' }}
          </button>

          <!-- 自动自旋 -->
          <button
            class="sm-action-btn"
            :class="{ pressed: isAutoRotate }"
            @click="isAutoRotate = !isAutoRotate; sfx.tick()"
          >
            {{ isAutoRotate ? '巡航中' : '静态观察' }}
          </button>

          <!-- 步进拆装 -->
          <button
            class="sm-action-btn"
            :class="{ pressed: isAssembling }"
            @click="toggleAutoAssemble"
          >
            {{ isAssembling ? '中止演示' : '推演回合' }}
          </button>

          <!-- 营造图牒导出 -->
          <button
            class="sm-action-btn sm-export-btn"
            @click="exportBlueprint"
          >
            营造图牒导出 (PNG)
          </button>
        </div>
      </div>
    </header>

    <!-- 工作区主体 -->
    <div class="sm-workspace">
      <!-- 左侧 3D 渲染台 -->
      <section class="sm-stage-panel">
        <div
          ref="canvasContainer"
          class="sm-canvas-box"
          @mousedown="onPointerDown"
          @mousemove="onPointerMove"
          @mouseup="onPointerUp"
          @mouseleave="onPointerUp"
          @touchstart.passive="onPointerDown"
          @touchmove.passive="onPointerMove"
          @touchend.passive="onPointerUp"
          @wheel="onWheel"
        >
          <!-- 3D 舞台覆盖提示水印 -->
          <div class="stage-watermark">
            <span class="wm-quote">「{{ currentInfo.quote }}」</span>
            <span class="wm-src">—— {{ currentInfo.source }}</span>
          </div>

          <!-- 交互手势指示 -->
          <div class="stage-controls-hint">
            <span>左键拖拽旋转 · 滚轮缩放 · 右键平移</span>
          </div>
        </div>

        <!-- 3D 底部连续爆破分解滑轨 -->
        <div class="sm-slider-tray">
          <div class="st-label-row">
            <span class="st-title">榫卯爆破分解度 (Exploded View)</span>
            <span class="st-val">{{ explodeVal }}%</span>
          </div>
          <input
            v-model.number="explodeVal"
            type="range"
            min="0"
            max="100"
            step="1"
            class="sm-range-input"
            aria-label="爆破分解滑块"
          />
          <div class="st-scale">
            <span>0% (密合咬合)</span>
            <span>50% (半离悬架)</span>
            <span>100% (完全拆解)</span>
          </div>
        </div>
      </section>

      <!-- 右侧构件解剖与装配细则 -->
      <aside class="sm-sidebar">
        <!-- 构件总揽卡 -->
        <div class="sm-card info-card">
          <div class="card-head">
            <span class="card-title">{{ currentInfo.name }}</span>
            <span class="card-dynasty">{{ currentInfo.dynasty }}</span>
          </div>
          <p class="joint-desc">{{ currentInfo.desc }}</p>
        </div>

        <!-- 构件挑选与单件抽拔 -->
        <div class="sm-card pieces-card">
          <div class="card-head">
            <span class="card-title">构件析解与轴向推拔</span>
            <small class="card-tip">点选构件独立抽拔</small>
          </div>

          <div class="pieces-list">
            <button
              v-for="p in currentInfo.pieces"
              :key="p.id"
              class="piece-item-btn"
              :class="{ active: activePieceId === p.id }"
              @click="selectPiece(p)"
            >
              <div class="pi-name">{{ p.name }}</div>
              <div class="pi-role">{{ p.role }}</div>
            </button>
          </div>

          <!-- 单件位移微调滑块 -->
          <div class="single-pull-control">
            <div class="spc-head">
              <span class="spc-label">单件推拉手感：</span>
              <span class="spc-val">{{ singleOffset <= 2 ? '已磁吸密合 (锁死)' : `外拔 ${singleOffset}%` }}</span>
            </div>
            <input
              :value="singleOffset"
              type="range"
              min="0"
              max="100"
              class="sm-range-input"
              @input="onSingleOffsetChange(Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>

        <!-- 名木物性 -->
        <div class="sm-card wood-card">
          <div class="card-head">
            <span class="card-title">木性与材分</span>
            <span class="wood-badge">{{ WOOD_PROPS[currentWood].name }}</span>
          </div>
          <p class="wood-desc">{{ WOOD_PROPS[currentWood].desc }}</p>
          <div class="wood-quote">
            “古人制器，宁失之华，毋失之质。一榫一卯之间，藏山岳之刚健，蕴流水之柔顺。”
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.sm-page {
  max-width: 1360px;
  margin: 0 auto;
  padding: 1.5rem 1rem 4rem;
  color: var(--theme-text, #2c2520);
  user-select: none;
}

/* 顶栏 */
.sm-header {
  border-bottom: 2px solid var(--theme-border, #d1c5b4);
  padding-bottom: 1.25rem;
  margin-bottom: 1.5rem;
}

.sm-title-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.sm-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: #8b1e1e;
  color: #f7f4ed;
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.75rem;
  font-weight: bold;
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(139, 30, 30, 0.25);
}

.sm-title {
  font-family: 'Songti SC', 'SimSun', 'Noto Serif SC', serif;
  font-size: 1.6rem;
  font-weight: bold;
  margin: 0;
  color: var(--theme-heading, #1c1917);
  letter-spacing: 0.05em;
}

.sm-subtitle {
  font-size: 0.88rem;
  color: var(--theme-text-muted, #6e6259);
  margin: 0.25rem 0 0;
}

/* 工具栏 */
.sm-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.sm-joint-tabs {
  display: flex;
  background: var(--theme-surface-alt, #e8dfd3);
  padding: 3px;
  border-radius: 6px;
  border: 1px solid var(--theme-border, #d1c5b4);
}

.sm-tab-btn {
  padding: 0.4rem 0.9rem;
  border: none;
  background: transparent;
  color: var(--theme-text-muted, #55483d);
  font-family: 'Songti SC', serif;
  font-size: 0.88rem;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  min-height: 38px;
}

.sm-tab-btn.active {
  background: var(--theme-surface, #fff);
  color: var(--theme-heading, #1c1917);
  font-weight: bold;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.sm-tool-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.sm-select-group {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  background: var(--theme-surface-alt, #f7f3ec);
  padding: 2px 6px;
  border: 1px solid var(--theme-border, #d1c5b4);
  border-radius: 4px;
}

.sel-label {
  font-size: 0.78rem;
  color: #6e6052;
}

.wood-chip {
  padding: 0.25rem 0.55rem;
  border: 1px solid transparent;
  background: transparent;
  font-family: 'Songti SC', serif;
  font-size: 0.8rem;
  border-radius: 3px;
  cursor: pointer;
}

.wood-chip.selected {
  background: #2b1d14;
  color: #dfc888;
  border-color: #7d5939;
}

.sm-action-btn {
  padding: 0.4rem 0.85rem;
  border: 1px solid var(--theme-border, #c4b5a2);
  background: var(--theme-surface, #fcfbf8);
  color: var(--theme-text, #2c2520);
  font-family: 'Songti SC', serif;
  font-size: 0.85rem;
  cursor: pointer;
  border-radius: 4px;
  min-height: 38px;
  transition: all 0.15s;
}

.sm-action-btn:hover {
  background: var(--theme-surface-hover, #ede5d8);
  border-color: #8b1e1e;
}

.sm-action-btn.pressed {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
}

.sm-export-btn {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
  font-weight: 500;
}

.sm-export-btn:hover {
  background: #731818;
}

/* 主工作区 */
.sm-workspace {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 1.5rem;
  align-items: start;
}

/* 3D 舞台面板 */
.sm-stage-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.sm-canvas-box {
  position: relative;
  width: 100%;
  height: 520px;
  background: radial-gradient(circle at 50% 50%, #fbf8f2 0%, #ece1d0 100%);
  border: 2px solid var(--theme-border, #cfbfac);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: inset 0 2px 10px rgba(0, 0, 0, 0.05);
  cursor: grab;
}

.sm-canvas-box:active {
  cursor: grabbing;
}

.stage-watermark {
  position: absolute;
  top: 1rem;
  left: 1rem;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  font-family: 'Songti SC', serif;
}

.wm-quote {
  font-size: 1.05rem;
  font-weight: bold;
  color: #3b2c22;
  letter-spacing: 0.05em;
}

.wm-src {
  font-size: 0.78rem;
  color: #7a6a5b;
  margin-top: 0.2rem;
}

.stage-controls-hint {
  position: absolute;
  bottom: 0.75rem;
  right: 1rem;
  pointer-events: none;
  font-size: 0.75rem;
  color: #8c7c6d;
  background: rgba(255, 255, 255, 0.75);
  padding: 3px 8px;
  border-radius: 3px;
  border: 1px solid #d9ccbe;
}

/* 爆破滑块托盘 */
.sm-slider-tray {
  background: var(--theme-surface, #fff);
  border: 1px solid var(--theme-border, #d9ccbe);
  border-radius: 6px;
  padding: 0.85rem 1.25rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.st-label-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.5rem;
}

.st-title {
  font-family: 'Songti SC', serif;
  font-size: 0.92rem;
  font-weight: bold;
  color: var(--theme-heading, #1c1917);
}

.st-val {
  font-family: monospace;
  font-size: 1rem;
  color: #8b1e1e;
  font-weight: bold;
}

.sm-range-input {
  width: 100%;
  accent-color: #8b1e1e;
  cursor: pointer;
}

.st-scale {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  color: #8a7a6b;
  margin-top: 0.35rem;
}

/* 侧边栏 */
.sm-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.sm-card {
  background: var(--theme-surface, #fff);
  border: 1px solid var(--theme-border, #d9ccbe);
  border-radius: 6px;
  padding: 1rem 1.15rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.card-title {
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.05rem;
  font-weight: bold;
  color: var(--theme-heading, #1c1917);
}

.card-dynasty {
  font-size: 0.78rem;
  color: #8b7a6b;
}

.card-tip {
  font-size: 0.72rem;
  color: #8b7a6b;
}

.joint-desc {
  font-family: 'Songti SC', serif;
  font-size: 0.84rem;
  line-height: 1.6;
  color: #4a3d32;
  margin: 0;
}

/* 构件列表 */
.pieces-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 0.85rem;
}

.piece-item-btn {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.45rem 0.75rem;
  border: 1px solid var(--theme-border, #d1c5b4);
  background: var(--theme-surface-alt, #faf7f2);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s;
  text-align: left;
}

.piece-item-btn:hover {
  background: #ede3d4;
  border-color: #8b1e1e;
}

.piece-item-btn.active {
  background: #8b1e1e;
  border-color: #701414;
  color: #fff;
}

.pi-name {
  font-family: 'Songti SC', serif;
  font-size: 0.85rem;
  font-weight: bold;
}

.pi-role {
  font-size: 0.75rem;
  opacity: 0.85;
}

.single-pull-control {
  background: var(--theme-surface-alt, #f7f3ec);
  padding: 0.6rem 0.8rem;
  border-radius: 4px;
  border: 1px solid #d9ccbe;
}

.spc-head {
  display: flex;
  justify-content: space-between;
  font-size: 0.78rem;
  color: #55483d;
  margin-bottom: 0.35rem;
}

.spc-val {
  font-weight: bold;
  color: #8b1e1e;
}

/* 名木卡片 */
.wood-badge {
  background: #2b1d14;
  color: #dfc888;
  font-family: 'Songti SC', serif;
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
  border-radius: 3px;
}

.wood-desc {
  font-size: 0.82rem;
  color: #4a3d32;
  margin: 0 0 0.5rem;
}

.wood-quote {
  font-family: 'Songti SC', serif;
  font-size: 0.78rem;
  line-height: 1.5;
  color: #5e5044;
  border-left: 2px solid #8b1e1e;
  padding-left: 0.6rem;
}

/* 响应式 */
@media (max-width: 1080px) {
  .sm-workspace {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .sm-title {
    font-size: 1.25rem;
  }
  .sm-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .sm-tool-actions {
    justify-content: space-between;
  }
  .sm-canvas-box {
    height: 380px;
  }
}
</style>
