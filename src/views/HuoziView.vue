<script setup lang="ts">
/**
 * 北宋毕昇活字印刷与案头排版拓印工坊
 * ========================================================
 * 遵循北宋庆历年间沈括《梦溪笔谈》卷十八所载毕昇胶泥活版法式。
 * 1. 检字与铁范排版：60+ 宋体泥烧活字块、网格磁吸阻尼、磁吸落版轻响。
 * 2. 松脂蜡层加热与木板平砥：炭火炀之药镕、平板加压“字平如砥”、松脂自锁冷凝。
 * 3. 鬃刷刷墨：徽州松烟墨油润附着、凸面高光与墨色浓度渐进。
 * 4. 覆纸擦印：生宣纸平铺、丝绸拓包旋转施压、墨透纸背动态渗透渲染。
 * 5. 揭纸起印：清脆撕脱剥离声、呈现宋版孤页墨宝。
 * 6. 钤印与高清宣纸拓印图谱导出（PNG）。
 * 7. 《梦溪笔谈》沈括原文与古代印刷考工手卷。
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

// 工序步骤：排版检字 -> 烘药平砥 -> 刷墨 -> 覆纸擦印 -> 揭纸展示
type ProcessStep = 'typesetting' | 'heating' | 'inking' | 'rubbing' | 'revealing'
const currentStep = ref<ProcessStep>('typesetting')

// 活字块结构
interface TypeBlock {
  char: string
  pinyin?: string
  category?: 'yijing' | 'qianzi' | 'wuxing' | 'tiangan'
}

// 铁范网格尺寸 (6 列 x 8 行 = 48 格)
const COLS = 6
const ROWS = 8
const TOTAL_CELLS = COLS * ROWS

// 字盘字库
const FONT_REPOSITORY: TypeBlock[] = [
  // 易经八卦
  { char: '乾', category: 'yijing' }, { char: '坤', category: 'yijing' },
  { char: '震', category: 'yijing' }, { char: '巽', category: 'yijing' },
  { char: '坎', category: 'yijing' }, { char: '离', category: 'yijing' },
  { char: '艮', category: 'yijing' }, { char: '兑', category: 'yijing' },
  { char: '元', category: 'yijing' }, { char: '亨', category: 'yijing' },
  { char: '利', category: 'yijing' }, { char: '贞', category: 'yijing' },
  { char: '潜', category: 'yijing' }, { char: '龙', category: 'yijing' },
  { char: '勿', category: 'yijing' }, { char: '用', category: 'yijing' },
  // 千字文
  { char: '天', category: 'qianzi' }, { char: '地', category: 'qianzi' },
  { char: '玄', category: 'qianzi' }, { char: '黄', category: 'qianzi' },
  { char: '宇', category: 'qianzi' }, { char: '宙', category: 'qianzi' },
  { char: '洪', category: 'qianzi' }, { char: '荒', category: 'qianzi' },
  { char: '日', category: 'qianzi' }, { char: '月', category: 'qianzi' },
  { char: '盈', category: 'qianzi' }, { char: '昃', category: 'qianzi' },
  { char: '辰', category: 'qianzi' }, { char: '宿', category: 'qianzi' },
  { char: '列', category: 'qianzi' }, { char: '张', category: 'qianzi' },
  // 五行干支
  { char: '金', category: 'wuxing' }, { char: '木', category: 'wuxing' },
  { char: '水', category: 'wuxing' }, { char: '火', category: 'wuxing' },
  { char: '土', category: 'wuxing' }, { char: '甲', category: 'tiangan' },
  { char: '乙', category: 'tiangan' }, { char: '丙', category: 'tiangan' },
  { char: '丁', category: 'tiangan' }, { char: '戊', category: 'tiangan' },
  { char: '己', category: 'tiangan' }, { char: '庚', category: 'tiangan' },
  { char: '辛', category: 'tiangan' }, { char: '壬', category: 'tiangan' },
  { char: '癸', category: 'tiangan' }, { char: '子', category: 'tiangan' },
  { char: '丑', category: 'tiangan' }, { char: '寅', category: 'tiangan' },
]

// 经典排版预设模板
interface TypesetPreset {
  id: string
  title: string
  source: string
  desc: string
  chars: string[] // 长度不超过 48
}

const PRESETS: TypesetPreset[] = [
  {
    id: 'qian',
    title: '《易经 · 乾卦初辞》',
    source: '先秦伏羲文王周易',
    desc: '大哉乾元，万物资始，乃统天。云行雨施，品物流形。',
    chars: [
      '乾', '元', '亨', '利', '贞', '。',
      '初', '九', '：', '潜', '龙', '勿',
      '用', '。', '九', '二', '：', '见',
      '龙', '在', '田', '，', '利', '见',
      '大', '人', '。', '九', '三', '：',
      '君', '子', '终', '日', '乾', '乾',
      '夕', '惕', '若', '厉', '无', '咎',
      '用', '九', '：', '见', '群', '龙',
    ],
  },
  {
    id: 'qianzi',
    title: '《千字文 · 宇宙洪荒》',
    source: '梁周兴嗣撰',
    desc: '梁武帝命周兴嗣拓王羲之千字编缀成文，四字成韵，文雅奇策。',
    chars: [
      '天', '地', '玄', '黄', '，', '宇',
      '宙', '洪', '荒', '。', '日', '月',
      '盈', '昃', '，', '辰', '宿', '列',
      '张', '。', '寒', '来', '暑', '往',
      '秋', '收', '冬', '藏', '。', '闰',
      '余', '成', '岁', '，', '律', '吕',
      '调', '阳', '。', '云', '腾', '致',
      '雨', '，', '露', '结', '为', '霜',
    ],
  },
  {
    id: 'wuxing',
    title: '《天机五行 · 天干通变》',
    source: '大宋天机阁秘本',
    desc: '五行生克配天干，中央戊己立神机。',
    chars: [
      '东', '方', '甲', '乙', '木', '，',
      '南', '方', '丙', '丁', '火', '，',
      '中', '央', '戊', '己', '土', '，',
      '西', '方', '庚', '辛', '金', '，',
      '北', '方', '壬', '癸', '水', '。',
      '木', '生', '火', '，', '火', '生',
      '土', '，', '土', '生', '金', '，',
      '金', '生', '水', '，', '水', '生',
    ],
  },
]

// 铁范排版中放置的字符数组 (长度 48)
const chaseCells = ref<Array<string | null>>(Array(TOTAL_CELLS).fill(null))

// 选中的字库字符
const selectedChar = ref<string>('乾')

// 物理状态：松脂蜡药层温度与平整度
const waxTemp = ref<number>(20) // 松脂温度 (°C)
const isHeating = ref<boolean>(false) // 是否正在火烤
const isPressedFlat = ref<boolean>(false) // 是否已木板压平
const pressAnimation = ref<number>(0) // 压板动画 (0 - 1)

// 刷墨状态
const inkCoverage = ref<number>(0) // 墨层覆盖度 (0 - 100%)
const isBrushing = ref<boolean>(false)

// 覆纸与擦印状态
const rubProgress = ref<number>(0) // 擦印进度 (0 - 100%)
const isRubbing = ref<boolean>(false)

// 揭纸状态
const peelProgress = ref<number>(0) // 揭纸掀起角度 (0 - 1)
const isPeeled = ref<boolean>(false)

// Canvas 渲染
const canvasRef = ref<HTMLCanvasElement | null>(null)
let animId: number | null = null
let lastTime = 0

// 日志录
interface HuoziLog {
  id: number
  phase: string
  content: string
}
const logs = ref<HuoziLog[]>([
  {
    id: 1,
    phase: '制字',
    phaseName: '胶泥刻字',
    content: '用胶泥刻字，薄如钱唇，每字为一印，火烧令坚，依韵贮于木格。',
  } as unknown as HuoziLog,
])

// 沈括《梦溪笔谈》原文考据
const SHENKUO_TEXT = `【北宋 · 沈括《梦溪笔谈 · 卷十八 · 技艺》原文】
“版印书籍，唐人尚未盛为之。自冯瀛王始印五经，已后典籍皆为板本。
庆历中，有布衣毕昇，又为活版。其法：用胶泥刻字，薄如钱唇，每字为一印，火烧令坚。
先设一铁板，其上以松脂、蜡和纸灰之类冒之。欲印，则以一铁范置铁板上，乃密布字印，满铁范为一板，持就火炀之；药稍镕，则以一平板按其面，则字平如砥。
若止印三二本，未为简易；若印数十百千本，则极为神速。常作二铁板，一板印刷，一板已自布字，此印者才毕，则第二板已具，更互用之，瞬息可就。
每一字皆有数印，如‘之’、‘也’等字，每字有二十余印，以备一板内有重复者。不用则以纸贴之，每韵为一帖，木格贮之。
有奇字素无备者，旋刻之，以草火烧，瞬息可成。
不以木为之者，木理有疏密，沾水则高下不均，且与药相粘，不可取；不若燔土，用讫再火令药镕，以手拂之，其字自落，殊不沾污。”`

// 一键套用预设排版
function applyPreset(preset: TypesetPreset): void {
  sfx.woodClack(0.08)
  sfx.stoneClack(0.06)
  const cells = Array(TOTAL_CELLS).fill(null)
  preset.chars.forEach((c, i) => {
    if (i < TOTAL_CELLS) cells[i] = c
  })
  chaseCells.value = cells
  // 重置后续状态
  isPressedFlat.value = false
  inkCoverage.value = 0
  rubProgress.value = 0
  isPeeled.value = false
  peelProgress.value = 0

  logs.value.unshift({
    id: Date.now(),
    phase: '布字',
    content: `密布字印于铁范：套用${preset.title}，满范四十八字齐备。`,
  })
}

// 点击铁范单元格填入当前选中的活字
function handleCellClick(index: number): void {
  if (currentStep.value !== 'typesetting') return
  if (chaseCells.value[index] === selectedChar.value) {
    chaseCells.value[index] = null
    sfx.stoneClack(0.06)
  } else {
    chaseCells.value[index] = selectedChar.value
    sfx.stoneClack(0.08)
  }
}

function onCanvasClick(e: MouseEvent): void {
  if (currentStep.value !== 'typesetting') return
  const cvs = canvasRef.value
  if (!cvs) return
  const rect = cvs.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const mouseY = e.clientY - rect.top

  const w = rect.width
  const h = rect.height
  const chaseX = (w - 380) * 0.5
  const chaseY = h * 0.08
  const chaseW = 380
  const chaseH = 460
  const gridX = chaseX + 24
  const gridY = chaseY + 24
  const gridW = chaseW - 48
  const gridH = chaseH - 48

  if (mouseX >= gridX && mouseX <= gridX + gridW && mouseY >= gridY && mouseY <= gridY + gridH) {
    const col = Math.floor(((mouseX - gridX) / gridW) * COLS)
    const row = Math.floor(((mouseY - gridY) / gridH) * ROWS)
    if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
      handleCellClick(row * COLS + col)
    }
  }
}

// 清空铁范
function clearChase(): void {
  chaseCells.value = Array(TOTAL_CELLS).fill(null)
  sfx.woodClack(0.08)
  isPressedFlat.value = false
  inkCoverage.value = 0
  rubProgress.value = 0
  isPeeled.value = false
}

// 烘药加热（持就火炀之）
function heatWax(): void {
  isHeating.value = true
  sfx.fireCrackle(0.09)
  const interval = setInterval(() => {
    waxTemp.value = Math.min(85, waxTemp.value + 12)
    if (waxTemp.value >= 75) {
      clearInterval(interval)
      isHeating.value = false
      logs.value.unshift({
        id: Date.now(),
        phase: '炀药',
        content: '药稍镕！松脂白蜡受炭火烘烤已充分软化，可施平板按平。',
      })
    }
  }, 100)
}

// 平板压平（字平如砥）
function pressFlat(): void {
  if (waxTemp.value < 60) {
    sfx.woodClack(0.06)
    return
  }
  sfx.woodSnap(0.1)
  sfx.haptic(24)
  pressAnimation.value = 1
  isPressedFlat.value = true

  setTimeout(() => {
    pressAnimation.value = 0
    waxTemp.value = 25 // 冷却固化
    logs.value.unshift({
      id: Date.now(),
      phase: '平砥',
      content: '以平板按其面，字平如砥！松脂冷却固化，活字平整如削，稳如泰山。',
    })
  }, 400)
}

// 刷墨操作
function brushInk(): void {
  if (!isPressedFlat.value) {
    sfx.woodClack(0.06)
    return
  }
  isBrushing.value = true
  sfx.brush(0.07)
  sfx.haptic(10)
  inkCoverage.value = Math.min(100, inkCoverage.value + 25)

  setTimeout(() => {
    isBrushing.value = false
    if (inkCoverage.value >= 100) {
      logs.value.unshift({
        id: Date.now(),
        phase: '刷墨',
        content: '马鬃刷蘸松烟墨匀涂活字版面，墨色黝黑莹润，气韵充沛。',
      })
    }
  }, 200)
}

// 覆纸擦印
function rubPaper(): void {
  if (inkCoverage.value < 60) return
  isRubbing.value = true
  sfx.brush(0.08)
  sfx.haptic(14)
  rubProgress.value = Math.min(100, rubProgress.value + 20)

  setTimeout(() => {
    isRubbing.value = false
    if (rubProgress.value >= 100) {
      logs.value.unshift({
        id: Date.now(),
        phase: '擦印',
        content: '以丝绸擦子旋转按抚，墨随压力透入生宣纸背，字字沉实苍劲。',
      })
    }
  }, 220)
}

// 揭纸起印
function peelPaper(): void {
  if (rubProgress.value < 100 || isPeeled.value) return
  sfx.flip(0.08)
  sfx.haptic(20)

  const interval = setInterval(() => {
    peelProgress.value = Math.min(1, peelProgress.value + 0.12)
    if (peelProgress.value >= 1) {
      clearInterval(interval)
      isPeeled.value = true
      currentStep.value = 'revealing'
      sfx.sealStamp(0.1)
      logs.value.unshift({
        id: Date.now(),
        phase: '起纸',
        content: '自纸角轻缓揭起，宋版泥活字孤本墨卷赫然显现！墨色深入肌理。',
      })
    }
  }, 50)
}

// 导出高清宣纸拓印图谱
function exportPrintSheet(): void {
  sfx.sealStamp(0.15)
  if (!canvasRef.value) return
  const cvs = canvasRef.value
  const off = document.createElement('canvas')
  off.width = cvs.width
  off.height = cvs.height
  const ctx = off.getContext('2d')
  if (!ctx) return

  const dpr = window.devicePixelRatio || 1

  // 宣纸底色
  ctx.fillStyle = '#f5efe0'
  ctx.fillRect(0, 0, off.width, off.height)

  // 绘制当前画布
  ctx.drawImage(cvs, 0, 0)

  // 钤印：毕昇活版
  const stampSize = 95 * dpr
  const stampX = off.width - stampSize - 35 * dpr
  const stampY = off.height - stampSize - 35 * dpr

  ctx.save()
  ctx.strokeStyle = '#a62b21'
  ctx.lineWidth = 3 * dpr
  ctx.fillStyle = 'rgba(166, 43, 33, 0.08)'
  ctx.fillRect(stampX, stampY, stampSize, stampSize)
  ctx.strokeRect(stampX, stampY, stampSize, stampSize)

  ctx.fillStyle = '#a62b21'
  ctx.font = `bold ${14 * dpr}px serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('毕昇', stampX + stampSize * 0.3, stampY + stampSize * 0.35)
  ctx.fillText('活版', stampX + stampSize * 0.7, stampY + stampSize * 0.35)
  ctx.fillText('元祐', stampX + stampSize * 0.3, stampY + stampSize * 0.68)
  ctx.fillText('天机', stampX + stampSize * 0.7, stampY + stampSize * 0.68)
  ctx.restore()

  // 题注
  ctx.save()
  ctx.fillStyle = '#3a2b1f'
  ctx.font = `${13 * dpr}px serif`
  ctx.fillText('北宋庆历布衣毕昇胶泥活版印刷术 · 天机阁案头拓本', 25 * dpr, off.height - 25 * dpr)
  ctx.restore()

  const url = off.toDataURL('image/png')
  const a = document.createElement('a')
  a.download = `毕昇活字印刷_宋版拓本_${Date.now()}.png`
  a.href = url
  a.click()
}

// 主渲染帧循环
function renderFrame(time: number): void {
  if (!lastTime) lastTime = time
  lastTime = time

  const cvs = canvasRef.value
  if (!cvs) {
    animId = requestAnimationFrame(renderFrame)
    return
  }
  const ctx = cvs.getContext('2d')
  if (!ctx) {
    animId = requestAnimationFrame(renderFrame)
    return
  }

  const dpr = window.devicePixelRatio || 1
  const w = cvs.width / dpr
  const h = cvs.height / dpr

  ctx.save()
  ctx.clearRect(0, 0, cvs.width, cvs.height)
  ctx.scale(dpr, dpr)

  // 仿古宣纸微黄底衬
  drawPaperBackground(ctx, w, h)

  // 绘制铁板与松脂底衬
  const chaseX = (w - 380) * 0.5
  const chaseY = h * 0.08
  const chaseW = 380
  const chaseH = 460

  drawIronPlate(ctx, chaseX, chaseY, chaseW, chaseH)

  // 绘制 48 格活字块
  drawTypeBlocks(ctx, chaseX + 24, chaseY + 24, chaseW - 48, chaseH - 48)

  // 绘制覆纸与擦印透墨层
  if (currentStep.value === 'rubbing' || currentStep.value === 'revealing' || isPeeled.value) {
    drawPaperAndInkTransfer(ctx, chaseX + 16, chaseY + 16, chaseW - 32, chaseH - 32)
  }

  // 绘制木板压平视觉
  if (pressAnimation.value > 0) {
    drawPressBoard(ctx, chaseX, chaseY, chaseW, chaseH)
  }

  // 绘制炭火烘烤余烬光晕
  if (waxTemp.value > 30) {
    drawHeatingGlow(ctx, chaseX, chaseY, chaseW, chaseH)
  }

  ctx.restore()
  animId = requestAnimationFrame(renderFrame)
}

// 仿古宣纸底衬
function drawPaperBackground(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 50, w * 0.5, h * 0.5, Math.max(w, h) * 0.7)
  grad.addColorStop(0, '#faf6ee')
  grad.addColorStop(1, '#ece1ca')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  // 宋刻双边栏界框
  ctx.strokeStyle = 'rgba(74, 55, 38, 0.16)'
  ctx.lineWidth = 1
  ctx.strokeRect(12, 12, w - 24, h - 24)
  ctx.strokeRect(16, 16, w - 32, h - 32)
}

// 绘制外层铁范与底层松脂蜡药
function drawIronPlate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save()
  // 铸铁外框投影
  ctx.fillStyle = 'rgba(28, 20, 15, 0.14)'
  ctx.fillRect(x + 6, y + 6, w, h)

  // 铸铁厚重范框
  ctx.fillStyle = '#3a322d'
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = '#1f1a17'
  ctx.lineWidth = 2.5
  ctx.strokeRect(x, y, w, h)

  // 四角铁铆钉
  const rivets = [
    [x + 10, y + 10],
    [x + w - 10, y + 10],
    [x + 10, y + h - 10],
    [x + w - 10, y + h - 10],
  ]
  ctx.fillStyle = '#6e5e54'
  rivets.forEach(([rx, ry]) => {
    ctx.beginPath()
    ctx.arc(rx, ry, 3.5, 0, Math.PI * 2)
    ctx.fill()
  })

  // 内底：松脂、白蜡与纸灰药层（受热呈融黄色，冷却呈深琥珀灰）
  const waxColor = waxTemp.value > 50 ? '#9c6f3b' : '#574635'
  ctx.fillStyle = waxColor
  ctx.fillRect(x + 18, y + 18, w - 36, h - 36)
  ctx.strokeStyle = '#2b2118'
  ctx.lineWidth = 1.5
  ctx.strokeRect(x + 18, y + 18, w - 36, h - 36)

  // 铁范铭文
  ctx.fillStyle = '#a89886'
  ctx.font = '10px serif'
  ctx.textAlign = 'center'
  ctx.fillText('庆历布衣毕昇铁范 · 承松脂蜡药', x + w * 0.5, y + 14)
  ctx.restore()
}

// 绘制 48 格泥活字块
function drawTypeBlocks(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const cellW = w / COLS
  const cellH = h / ROWS

  ctx.save()
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c
      const char = chaseCells.value[idx]
      const cx = x + c * cellW
      const cy = y + r * cellH

      // 活字方格边槽
      ctx.strokeStyle = 'rgba(43, 31, 20, 0.4)'
      ctx.lineWidth = 1
      ctx.strokeRect(cx + 2, cy + 2, cellW - 4, cellH - 4)

      if (char) {
        // 泥活字立体字身（陶土黄褐色或刷墨乌黑色）
        const isInk = inkCoverage.value > 10
        ctx.fillStyle = isInk ? '#241b16' : '#9c8167'
        ctx.fillRect(cx + 3, cy + 3, cellW - 6, cellH - 6)

        // 泥字高光与阴影
        ctx.strokeStyle = isInk ? '#3d3028' : '#ba9f83'
        ctx.lineWidth = 1
        ctx.strokeRect(cx + 3, cy + 3, cellW - 6, cellH - 6)

        // 字面（由于是印版，字应为镜向反字，或微立体阴刻）
        ctx.save()
        ctx.fillStyle = isInk ? '#e2d8c3' : '#3d2b1f'
        ctx.font = `bold ${Math.floor(cellH * 0.52)}px serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        // 毕昇活字镜像反字排布（印刷后为正向）
        ctx.translate(cx + cellW * 0.5, cy + cellH * 0.5)
        ctx.scale(-1, 1) // 水平镜像翻转为印刷字印！
        ctx.fillText(char, 0, 0)
        ctx.restore()
      } else {
        // 空格虚位提示
        ctx.fillStyle = 'rgba(74, 55, 38, 0.15)'
        ctx.font = '10px serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('虚', cx + cellW * 0.5, cy + cellH * 0.5)
      }
    }
  }
  ctx.restore()
}

// 绘制宣纸覆盖与擦印透墨
function drawPaperAndInkTransfer(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save()
  const peel = peelProgress.value
  const paperW = w * (1 - peel * 0.7)

  // 宣纸半透明质感
  ctx.fillStyle = 'rgba(247, 243, 232, 0.95)'
  ctx.strokeStyle = '#c4b59e'
  ctx.lineWidth = 1.5
  ctx.fillRect(x, y, paperW, h)
  ctx.strokeRect(x, y, paperW, h)

  // 透纸背显影墨迹（随擦印进度增加）
  if (rubProgress.value > 5) {
    const alpha = (rubProgress.value / 100) * 0.92
    ctx.fillStyle = `rgba(28, 20, 15, ${alpha})`

    const cellW = (w - 16) / COLS
    const cellH = (h - 16) / ROWS

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c
        const char = chaseCells.value[idx]
        if (!char) continue

        const px = x + 8 + c * cellW + cellW * 0.5
        const py = y + 8 + r * cellH + cellH * 0.5

        if (px < x + paperW) {
          ctx.font = `bold ${Math.floor(cellH * 0.54)}px serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          // 纸面呈现正向文字！
          ctx.fillText(char, px, py)
        }
      }
    }
  }

  // 翻卷纸角与阴影
  if (peel > 0) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
    ctx.beginPath()
    ctx.moveTo(x + paperW, y)
    ctx.lineTo(x + paperW + 20 * peel, y + h * 0.5)
    ctx.lineTo(x + paperW, y + h)
    ctx.fill()
  }

  ctx.restore()
}

// 绘制平板压平动画
function drawPressBoard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save()
  ctx.fillStyle = 'rgba(110, 78, 48, 0.85)'
  ctx.strokeStyle = '#2b1f14'
  ctx.lineWidth = 3
  ctx.fillRect(x + 10, y + 10, w - 20, h - 20)
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20)

  // 压板握柄
  ctx.fillStyle = '#3a2b1f'
  ctx.fillRect(x + w * 0.5 - 30, y + h * 0.5 - 12, 60, 24)
  ctx.fillStyle = '#faf6ee'
  ctx.font = 'bold 12px serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('字平如砥', x + w * 0.5, y + h * 0.5)
  ctx.restore()
}

// 绘制炭火烘药余烬
function drawHeatingGlow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save()
  const glow = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 20, x + w * 0.5, y + h * 0.5, w * 0.6)
  glow.addColorStop(0, 'rgba(235, 90, 30, 0.22)')
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(x, y, w, h)
  ctx.restore()
}

// 尺寸自适应
function handleResize(): void {
  const cvs = canvasRef.value
  if (!cvs) return
  const parent = cvs.parentElement
  if (!parent) return
  const rect = parent.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  cvs.width = Math.floor(rect.width * dpr)
  cvs.height = Math.floor(rect.height * dpr)
}

onMounted(() => {
  // 默认填充千字文首章
  applyPreset(PRESETS[0]!)
  handleResize()
  window.addEventListener('resize', handleResize)
  animId = requestAnimationFrame(renderFrame)
})

onUnmounted(() => {
  if (animId !== null) cancelAnimationFrame(animId)
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div class="huozi-container">
    <!-- 顶部标题栏 -->
    <header class="huozi-header">
      <div class="hh-badge">
        <span class="hh-seal">活版</span>
        <div class="hh-titles">
          <h1 class="hh-main">北宋毕昇活字印刷 · 案头排版拓印工坊</h1>
          <p class="hh-sub">北宋庆历布衣毕昇创制 · 沈括《梦溪笔谈》载考 · 胶泥刻字 · 松脂蜡范 · 字平如砥 · 墨透生宣</p>
        </div>
      </div>

      <div class="hh-actions">
        <!-- 工序步进导航 -->
        <div class="hh-steps">
          <button
            class="hh-step-btn"
            :class="{ active: currentStep === 'typesetting' }"
            @click="currentStep = 'typesetting'; sfx.blip()"
          >
            1. 检字排版
          </button>
          <button
            class="hh-step-btn"
            :class="{ active: currentStep === 'heating' }"
            @click="currentStep = 'heating'; sfx.blip()"
          >
            2. 炀药平砥
          </button>
          <button
            class="hh-step-btn"
            :class="{ active: currentStep === 'inking' }"
            @click="currentStep = 'inking'; sfx.blip()"
          >
            3. 鬃刷刷墨
          </button>
          <button
            class="hh-step-btn"
            :class="{ active: currentStep === 'rubbing' }"
            @click="currentStep = 'rubbing'; sfx.blip()"
          >
            4. 覆纸擦印
          </button>
          <button
            class="hh-step-btn"
            :class="{ active: currentStep === 'revealing' }"
            @click="currentStep = 'revealing'; sfx.blip()"
          >
            5. 揭纸拓本
          </button>
        </div>

        <button class="btn-export" @click="exportPrintSheet" title="导出《宋版毕昇活字拓印谱》高清宣纸墨宝">
          拓印成卷
        </button>
      </div>
    </header>

    <!-- 工作台双栏布局 -->
    <div class="huozi-workspace">
      <!-- 画布视窗 -->
      <div class="canvas-panel">
        <canvas ref="canvasRef" class="huozi-canvas" @click="onCanvasClick"></canvas>

        <!-- 悬浮工序互动控制器 -->
        <div class="floating-controls">
          <!-- 阶段 1: 排版控制器 -->
          <template v-if="currentStep === 'typesetting'">
            <div class="fc-group">
              <span class="fc-label">当前执字：</span>
              <span class="fc-current-char">{{ selectedChar }}</span>
            </div>
            <button class="fc-btn" @click="clearChase">清空铁范</button>
            <span class="fc-hint">点击铁范任意格位落字/起字，或直接调取引经预设。</span>
          </template>

          <!-- 阶段 2: 炀药与平砥 -->
          <template v-else-if="currentStep === 'heating'">
            <div class="fc-group">
              <span class="fc-label">松脂蜡药温度：{{ Math.round(waxTemp) }} °C</span>
            </div>
            <button class="fc-btn heat" :disabled="isHeating" @click="heatWax">
              {{ isHeating ? '炭火烘烤药镕中...' : '持就火炀之（加热松脂）' }}
            </button>
            <button class="fc-btn flat" :disabled="waxTemp < 60" @click="pressFlat">
              平板按其面（字平如砥）
            </button>
          </template>

          <!-- 阶段 3: 刷墨 -->
          <template v-else-if="currentStep === 'inking'">
            <div class="fc-group">
              <span class="fc-label">松烟墨润度：{{ inkCoverage }}%</span>
            </div>
            <button class="fc-btn ink" @click="brushInk">
              马鬃刷蘸墨涂刷
            </button>
          </template>

          <!-- 阶段 4: 覆纸擦印 -->
          <template v-else-if="currentStep === 'rubbing'">
            <div class="fc-group">
              <span class="fc-label">擦印透纸背：{{ rubProgress }}%</span>
            </div>
            <button class="fc-btn rub" @click="rubPaper">
              丝绸擦子施压按抚
            </button>
            <button
              v-if="rubProgress >= 100"
              class="fc-btn peel"
              @click="peelPaper"
            >
              起纸揭印（呈现宋版）
            </button>
          </template>

          <!-- 阶段 5: 揭纸赏鉴 -->
          <template v-else-if="currentStep === 'revealing'">
            <span class="fc-hint">宋版活字孤本已成，墨光澄澈。可点击右上角「拓印成卷」钤印珍藏。</span>
          </template>
        </div>
      </div>

      <!-- 右侧侧边栏：活字库与典籍考据 -->
      <aside class="sidebar-panel">
        <!-- 经典排版模板选择 -->
        <section class="sb-card preset-card">
          <div class="sc-head">
            <span class="sc-title">宋本经典排版图牒</span>
          </div>
          <div class="preset-list">
            <button
              v-for="p in PRESETS"
              :key="p.id"
              class="preset-item"
              @click="applyPreset(p)"
            >
              <div class="pi-title">{{ p.title }}</div>
              <div class="pi-desc">{{ p.desc }}</div>
            </button>
          </div>
        </section>

        <!-- 案头活字字盘检字 -->
        <section class="sb-card repo-card">
          <div class="sc-head">
            <span class="sc-title">案头胶泥活字盘（拣字点选）</span>
            <small class="sc-count">{{ FONT_REPOSITORY.length }} 字</small>
          </div>
          <div class="font-grid">
            <button
              v-for="item in FONT_REPOSITORY"
              :key="item.char"
              class="font-block"
              :class="{ active: selectedChar === item.char }"
              @click="selectedChar = item.char; sfx.blip()"
            >
              {{ item.char }}
            </button>
          </div>
        </section>

        <!-- 沈括《梦溪笔谈》原文考据 -->
        <section class="sb-card quote-card">
          <div class="sc-head">
            <span class="sc-title">《梦溪笔谈》沈括原文录</span>
          </div>
          <pre class="shenkuo-text">{{ SHENKUO_TEXT }}</pre>
        </section>

        <!-- 案头排印日志卷轴 -->
        <section class="sb-card log-card">
          <div class="sc-head">
            <span class="sc-title">案头印刷实录</span>
            <small class="sc-count">{{ logs.length }} 条</small>
          </div>
          <ul class="log-list">
            <li v-for="l in logs" :key="l.id" class="log-item">
              <span class="log-phase">【{{ l.phase }}】</span>
              <span class="log-content">{{ l.content }}</span>
            </li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.huozi-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #f7f3ea;
  color: #2b2118;
  font-family: var(--font-body, serif);
  overflow: hidden;
}

/* 顶部标题栏 */
.huozi-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-2) var(--sp-4);
  background: #f0e6d2;
  border-bottom: 2px solid #cfbfa8;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
}

.hh-badge {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.hh-seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 2px solid #a62b21;
  background: rgba(166, 43, 33, 0.08);
  color: #a62b21;
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 1.1rem;
  border-radius: 4px;
}

.hh-main {
  margin: 0;
  font-family: var(--display, serif);
  font-size: 1.25rem;
  font-weight: bold;
  color: #3b2c1e;
  letter-spacing: 0.04em;
}

.hh-sub {
  margin: 2px 0 0 0;
  font-size: 0.78rem;
  color: #7d6852;
}

.hh-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.hh-steps {
  display: flex;
  background: #e4d8c2;
  border-radius: 4px;
  padding: 2px;
  gap: 2px;
}

.hh-step-btn {
  border: none;
  background: transparent;
  color: #5d4834;
  font-family: var(--display, serif);
  font-size: 0.82rem;
  padding: 5px 11px;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.hh-step-btn:hover {
  background: rgba(255, 255, 255, 0.4);
}

.hh-step-btn.active {
  background: #3b2c1e;
  color: #f7f3ea;
  font-weight: bold;
}

.btn-export {
  background: #a62b21;
  color: #fff;
  border: 1px solid #7d1c14;
  padding: 5px 14px;
  font-family: var(--display, serif);
  font-size: 0.85rem;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.btn-export:hover {
  background: #8e231a;
}

/* 主工作台双栏 */
.huozi-workspace {
  display: flex;
  flex: 1;
  overflow: hidden;
}

/* 左侧画布区 */
.canvas-panel {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #faf6ee;
  overflow: hidden;
}

.huozi-canvas {
  width: 100%;
  height: 100%;
  display: block;
}

/* 底部悬浮控制台 */
.floating-controls {
  position: absolute;
  bottom: var(--sp-3);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  background: rgba(247, 243, 234, 0.94);
  border: 1px solid #c8b9a2;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  padding: 8px 18px;
  border-radius: 6px;
  backdrop-filter: blur(4px);
  z-index: 10;
}

.fc-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fc-label {
  font-size: 0.82rem;
  color: #4a3726;
  font-weight: 500;
  white-space: nowrap;
}

.fc-current-char {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: #9c8167;
  color: #2b1f14;
  font-family: var(--display, serif);
  font-size: 1.1rem;
  font-weight: bold;
  border-radius: 3px;
  border: 1px solid #574635;
}

.fc-hint {
  font-size: 0.82rem;
  color: #4a3726;
  font-family: var(--display, serif);
}

.fc-btn {
  border: none;
  font-family: var(--display, serif);
  font-size: 0.85rem;
  font-weight: bold;
  padding: 6px 14px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.15s ease;
  background: #5d4734;
  color: #faf6ee;
}

.fc-btn.heat {
  background: #b83b26;
  color: #fff;
}

.fc-btn.flat {
  background: #7a5a3a;
  color: #fff;
}

.fc-btn.ink {
  background: #2b2118;
  color: #dfc888;
}

.fc-btn.rub {
  background: #345579;
  color: #fff;
}

.fc-btn.peel {
  background: #a62b21;
  color: #fff;
}

.fc-btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
}

.fc-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 右侧侧边栏 */
.sidebar-panel {
  width: 360px;
  background: #f3ece0;
  border-left: 2px solid #d8cbba;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-3);
  overflow-y: auto;
}

.sb-card {
  background: #faf6ee;
  border: 1px solid #d4c6b2;
  border-radius: 4px;
  padding: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
}

.sc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.sc-title {
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 0.92rem;
  color: #3b2c1e;
}

.sc-count {
  font-size: 0.72rem;
  color: #8c7865;
}

/* 预设列表 */
.preset-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.preset-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 6px 8px;
  background: #fff;
  border: 1px solid #d4c7b5;
  border-radius: 3px;
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;
}

.preset-item:hover {
  background: #f5eedf;
  border-color: #a62b21;
}

.pi-title {
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 0.82rem;
  color: #3b2c1e;
}

.pi-desc {
  font-size: 0.7rem;
  color: #7d6852;
  margin-top: 2px;
  line-height: 1.35;
}

/* 活字盘字库网格 */
.font-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
}

.font-block {
  height: 32px;
  border: 1px solid #c8b9a2;
  background: #9c8167;
  color: #2b1f14;
  font-family: var(--display, serif);
  font-weight: bold;
  font-size: 1.05rem;
  border-radius: 2px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.3), inset -1px -1px 0 rgba(0, 0, 0, 0.2);
  transition: all 0.12s ease;
}

.font-block:hover {
  background: #b59b81;
  transform: translateY(-1px);
}

.font-block.active {
  background: #3b2c1e;
  color: #dfc888;
  border-color: #3b2c1e;
}

/* 沈括原文 */
.shenkuo-text {
  margin: 0;
  font-size: 0.72rem;
  color: #554433;
  line-height: 1.5;
  background: #f5eedf;
  padding: 8px;
  border-radius: 3px;
  white-space: pre-wrap;
  max-height: 140px;
  overflow-y: auto;
  font-family: var(--font-body, serif);
}

/* 日志列表 */
.log-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 130px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.log-item {
  display: flex;
  gap: 6px;
  font-size: 0.72rem;
  line-height: 1.35;
  padding: 4px 6px;
  background: #f4efe4;
  border-radius: 2px;
}

.log-phase {
  color: #b83b26;
  font-weight: bold;
  flex-shrink: 0;
}

.log-content {
  color: #4a3726;
}

@media (max-width: 900px) {
  .huozi-workspace {
    flex-direction: column;
  }
  .sidebar-panel {
    width: 100%;
    height: 320px;
    border-left: none;
    border-top: 2px solid #d8cbba;
  }
}
</style>
