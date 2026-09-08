<script setup lang="ts">
/**
 * 案头青铜编钟 · 曾侯乙编钟双音古乐台
 * =====================================
 * 严格还原战国曾侯乙编钟举世公认的“一钟双音”物理声学奇迹与古代十二律吕。
 * 16 口战国青铜钟（上层 8 钮钟、下层 8 甬钟）可击奏 32 个古代古乐音阶。
 * 纯 Web Audio 实时非谐波金属模态声学合成，配备单摆阻尼晃动、克拉尼声学驻波、
 * 钟槌跟随划奏、古乐流卷谱跟弹/代奏、朱墨木刻工尺谱导出与天象律历五行交感。
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { sfx } from '../lib/sfx'

interface Bell {
  id: string
  name: string
  tier: 'upper' | 'lower'
  pitchName: string // 十二律吕名
  freqSui: number  // 正鼓基频 (Hz)
  freqGu: number   // 侧鼓基频 (Hz)
  noteSui: string  // 工尺谱名
  noteGu: string
  wuxing: 'wood' | 'fire' | 'earth' | 'metal' | 'water'
  wuxingName: string
  shichen: string
  solarTerm: string
  month: string
  organ: string
  keyHint: string
  scaleDegree: string
  width: number // 相对尺寸 px
  height: number
}

const BELLS: Bell[] = [
  // 下层甬钟 8 枚（中低音雄浑端庄）
  {
    id: 'l1',
    name: '黄钟甬钟',
    tier: 'lower',
    pitchName: '黄钟',
    freqSui: 261.63, // C4
    freqGu: 311.13,  // Eb4
    noteSui: '合',
    noteGu: '夹',
    wuxing: 'earth',
    wuxingName: '土 · 宫音',
    shichen: '子时 (23:00-01:00)',
    solarTerm: '冬至 · 十一月建子',
    month: '仲冬',
    organ: '脾 · 思',
    keyHint: '1',
    scaleDegree: '中音黄钟 (C4)',
    width: 82,
    height: 120,
  },
  {
    id: 'l2',
    name: '大吕甬钟',
    tier: 'lower',
    pitchName: '大吕',
    freqSui: 277.18, // C#4
    freqGu: 329.63,  // E4
    noteSui: '下四',
    noteGu: '姑',
    wuxing: 'earth',
    wuxingName: '土 · 变宫',
    shichen: '丑时 (01:00-03:00)',
    solarTerm: '大寒 · 十二月建丑',
    month: '季冬',
    organ: '胃 · 承',
    keyHint: '2',
    scaleDegree: '中音大吕 (C#4)',
    width: 79,
    height: 116,
  },
  {
    id: 'l3',
    name: '太簇甬钟',
    tier: 'lower',
    pitchName: '太簇',
    freqSui: 293.66, // D4
    freqGu: 349.23,  // F4
    noteSui: '四',
    noteGu: '仲',
    wuxing: 'metal',
    wuxingName: '金 · 商音',
    shichen: '寅时 (03:00-05:00)',
    solarTerm: '雨水 · 正月建寅',
    month: '孟春',
    organ: '肺 · 魄',
    keyHint: '3',
    scaleDegree: '中音太簇 (D4)',
    width: 76,
    height: 112,
  },
  {
    id: 'l4',
    name: '夹钟甬钟',
    tier: 'lower',
    pitchName: '夹钟',
    freqSui: 311.13, // Eb4
    freqGu: 369.99,  // F#4
    noteSui: '一',
    noteGu: '蕤',
    wuxing: 'wood',
    wuxingName: '木 · 角音',
    shichen: '卯时 (05:00-07:00)',
    solarTerm: '春分 · 二月建卯',
    month: '仲春',
    organ: '肝 · 魂',
    keyHint: '4',
    scaleDegree: '中音夹钟 (Eb4)',
    width: 73,
    height: 108,
  },
  {
    id: 'l5',
    name: '姑洗甬钟',
    tier: 'lower',
    pitchName: '姑洗',
    freqSui: 329.63, // E4
    freqGu: 392.00,  // G4
    noteSui: '高一',
    noteGu: '林',
    wuxing: 'wood',
    wuxingName: '木 · 角音',
    shichen: '辰时 (07:00-09:00)',
    solarTerm: '谷雨 · 三月建辰',
    month: '季春',
    organ: '胆 · 决',
    keyHint: '5',
    scaleDegree: '中音姑洗 (E4)',
    width: 70,
    height: 104,
  },
  {
    id: 'l6',
    name: '仲吕甬钟',
    tier: 'lower',
    pitchName: '仲吕',
    freqSui: 349.23, // F4
    freqGu: 415.30,  // G#4
    noteSui: '上',
    noteGu: '夷',
    wuxing: 'fire',
    wuxingName: '火 · 变徵',
    shichen: '巳时 (09:00-11:00)',
    solarTerm: '小满 · 四月建巳',
    month: '孟夏',
    organ: '心 · 神',
    keyHint: '6',
    scaleDegree: '中音仲吕 (F4)',
    width: 67,
    height: 100,
  },
  {
    id: 'l7',
    name: '蕤宾甬钟',
    tier: 'lower',
    pitchName: '蕤宾',
    freqSui: 369.99, // F#4
    freqGu: 440.00,  // A4
    noteSui: '勾',
    noteGu: '南',
    wuxing: 'fire',
    wuxingName: '火 · 徵音',
    shichen: '午时 (11:00-13:00)',
    solarTerm: '夏至 · 五月建午',
    month: '仲夏',
    organ: '小肠 · 受',
    keyHint: '7',
    scaleDegree: '中音蕤宾 (F#4)',
    width: 64,
    height: 96,
  },
  {
    id: 'l8',
    name: '林钟甬钟',
    tier: 'lower',
    pitchName: '林钟',
    freqSui: 392.00, // G4
    freqGu: 466.16,  // A#4
    noteSui: '尺',
    noteGu: '无',
    wuxing: 'fire',
    wuxingName: '火 · 徵音',
    shichen: '未时 (13:00-15:00)',
    solarTerm: '大暑 · 六月建未',
    month: '季夏',
    organ: '脾胃 · 化',
    keyHint: '8',
    scaleDegree: '中音林钟 (G4)',
    width: 61,
    height: 92,
  },

  // 上层钮钟 8 枚（高音清越透亮）
  {
    id: 'u1',
    name: '夷则钮钟',
    tier: 'upper',
    pitchName: '夷则',
    freqSui: 415.30, // G#4
    freqGu: 493.88,  // B4
    noteSui: '高尺',
    noteGu: '应',
    wuxing: 'metal',
    wuxingName: '金 · 商音',
    shichen: '申时 (15:00-17:00)',
    solarTerm: '处暑 · 七月建申',
    month: '孟秋',
    organ: '大肠 · 传',
    keyHint: 'Q',
    scaleDegree: '高音夷则 (G#4)',
    width: 58,
    height: 86,
  },
  {
    id: 'u2',
    name: '南吕钮钟',
    tier: 'upper',
    pitchName: '南吕',
    freqSui: 440.00, // A4
    freqGu: 523.25,  // C5
    noteSui: '工',
    noteGu: '六',
    wuxing: 'water',
    wuxingName: '水 · 羽音',
    shichen: '酉时 (17:00-19:00)',
    solarTerm: '秋分 · 八月建酉',
    month: '仲秋',
    organ: '肾 · 志',
    keyHint: 'W',
    scaleDegree: '标准音南吕 (A4/440Hz)',
    width: 55,
    height: 82,
  },
  {
    id: 'u3',
    name: '无射钮钟',
    tier: 'upper',
    pitchName: '无射',
    freqSui: 466.16, // A#4
    freqGu: 554.37,  // C#5
    noteSui: '凡',
    noteGu: '高六',
    wuxing: 'metal',
    wuxingName: '金 · 变商',
    shichen: '戌时 (19:00-21:00)',
    solarTerm: '霜降 · 九月建戌',
    month: '季秋',
    organ: '心包 · 络',
    keyHint: 'E',
    scaleDegree: '高音无射 (A#4)',
    width: 52,
    height: 78,
  },
  {
    id: 'u4',
    name: '应钟钮钟',
    tier: 'upper',
    pitchName: '应钟',
    freqSui: 493.88, // B4
    freqGu: 587.33,  // D5
    noteSui: '高凡',
    noteGu: '五',
    wuxing: 'water',
    wuxingName: '水 · 变宫',
    shichen: '亥时 (21:00-23:00)',
    solarTerm: '小雪 · 十月建亥',
    month: '孟冬',
    organ: '三焦 · 决',
    keyHint: 'R',
    scaleDegree: '高音应钟 (B4)',
    width: 49,
    height: 74,
  },
  {
    id: 'u5',
    name: '黄钟清钮钟',
    tier: 'upper',
    pitchName: '清黄钟',
    freqSui: 523.25, // C5
    freqGu: 622.25,  // Eb5
    noteSui: '六',
    noteGu: '高夹',
    wuxing: 'earth',
    wuxingName: '土 · 清宫',
    shichen: '子时正位',
    solarTerm: '冬至一阳生',
    month: '子正',
    organ: '脾 · 坤元',
    keyHint: 'T',
    scaleDegree: '清音黄钟 (C5)',
    width: 46,
    height: 70,
  },
  {
    id: 'u6',
    name: '太簇清钮钟',
    tier: 'upper',
    pitchName: '清太簇',
    freqSui: 587.33, // D5
    freqGu: 698.46,  // F5
    noteSui: '五',
    noteGu: '高上',
    wuxing: 'metal',
    wuxingName: '金 · 清商',
    shichen: '寅时正位',
    solarTerm: '惊蛰发荣',
    month: '寅正',
    organ: '肺 · 宣通',
    keyHint: 'Y',
    scaleDegree: '清音太簇 (D5)',
    width: 43,
    height: 66,
  },
  {
    id: 'u7',
    name: '姑洗清钮钟',
    tier: 'upper',
    pitchName: '清姑洗',
    freqSui: 659.25, // E5
    freqGu: 783.99,  // G5
    noteSui: '乙',
    noteGu: '高尺',
    wuxing: 'wood',
    wuxingName: '木 · 清角',
    shichen: '辰时正位',
    solarTerm: '清明和煦',
    month: '辰正',
    organ: '肝 · 生发',
    keyHint: 'U',
    scaleDegree: '清音姑洗 (E5)',
    width: 40,
    height: 62,
  },
  {
    id: 'u8',
    name: '林钟清钮钟',
    tier: 'upper',
    pitchName: '清林钟',
    freqSui: 783.99, // G5
    freqGu: 932.33,  // A#5
    noteSui: '仩',
    noteGu: '高凡',
    wuxing: 'fire',
    wuxingName: '火 · 清徵',
    shichen: '未时正位',
    solarTerm: '小暑炎炎',
    month: '未正',
    organ: '心 · 光大',
    keyHint: 'I',
    scaleDegree: '清音林钟 (G5)',
    width: 37,
    height: 58,
  },
]

// 钟体单摆微物理状态
interface BellPhysics {
  angle: number // 摆动弧度
  vel: number   // 角速度
  lastStrike: number // 毫秒
  strikeType: 'sui' | 'gu' | null
  chladniPhase: number // 驻波波纹相位
}

const bellPhysicsMap = ref<Record<string, BellPhysics>>({})
BELLS.forEach((b) => {
  bellPhysicsMap.value[b.id] = {
    angle: 0,
    vel: 0,
    lastStrike: 0,
    strikeType: null,
    chladniPhase: 0,
  }
})

// 当前高亮律吕
const activeBellId = ref<string>('l1')
const activeStrikeType = ref<'sui' | 'gu'>('sui')
const activeBell = computed(() => BELLS.find((b) => b.id === activeBellId.value) ?? BELLS[0]!)

// 敲击模式与演奏模式
type PlayMode = 'free' | 'learn' | 'auto'
const playMode = ref<PlayMode>('free')
const shiftGuActive = ref(false) // 侧鼓击打强制切换

// 经典传世古曲库
interface MelodyStep {
  bellId: string
  strikeType: 'sui' | 'gu'
  duration: number // 毫秒
  lyric: string
}

interface Melody {
  id: string
  title: string
  desc: string
  author: string
  steps: MelodyStep[]
}

const MELODIES: Melody[] = [
  {
    id: 'canghai',
    title: '沧海一声笑',
    desc: '黄霑传世名曲 · 经典羽徵角商宫五音顺逆回旋',
    author: '黄霑 · 五声音阶古曲意境',
    steps: [
      { bellId: 'u2', strikeType: 'sui', duration: 480, lyric: '沧' }, // A4 工 (羽)
      { bellId: 'l8', strikeType: 'sui', duration: 480, lyric: '海' }, // G4 尺 (徵)
      { bellId: 'l5', strikeType: 'sui', duration: 480, lyric: '一' }, // E4 高一 (角)
      { bellId: 'l3', strikeType: 'sui', duration: 480, lyric: '声' }, // D4 四 (商)
      { bellId: 'l1', strikeType: 'sui', duration: 960, lyric: '笑' }, // C4 合 (宫)
      { bellId: 'l3', strikeType: 'sui', duration: 480, lyric: '滔' }, // D4 四
      { bellId: 'l5', strikeType: 'sui', duration: 480, lyric: '滔' }, // E4
      { bellId: 'l8', strikeType: 'sui', duration: 480, lyric: '两' }, // G4
      { bellId: 'u2', strikeType: 'sui', duration: 960, lyric: '岸' }, // A4
      { bellId: 'u5', strikeType: 'sui', duration: 640, lyric: '潮' }, // C5
      { bellId: 'u2', strikeType: 'sui', duration: 480, lyric: '浮' }, // A4
      { bellId: 'l8', strikeType: 'sui', duration: 480, lyric: '沉' }, // G4
      { bellId: 'l5', strikeType: 'sui', duration: 480, lyric: '随' }, // E4
      { bellId: 'l3', strikeType: 'sui', duration: 480, lyric: '浪' }, // D4
      { bellId: 'l1', strikeType: 'sui', duration: 1200, lyric: '记今朝' }, // C4
    ],
  },
  {
    id: 'yangguan',
    title: '阳关三叠',
    desc: '唐代经典琴歌 · 金石和鸣渭城朝雨',
    author: '王维《送元二使安西》',
    steps: [
      { bellId: 'l3', strikeType: 'sui', duration: 600, lyric: '渭' },
      { bellId: 'l5', strikeType: 'sui', duration: 600, lyric: '城' },
      { bellId: 'l8', strikeType: 'sui', duration: 600, lyric: '朝' },
      { bellId: 'u2', strikeType: 'sui', duration: 900, lyric: '雨' },
      { bellId: 'u2', strikeType: 'gu', duration: 600, lyric: '浥' },
      { bellId: 'l8', strikeType: 'sui', duration: 600, lyric: '轻' },
      { bellId: 'l5', strikeType: 'sui', duration: 1000, lyric: '尘' },
      { bellId: 'l5', strikeType: 'sui', duration: 600, lyric: '客' },
      { bellId: 'l8', strikeType: 'sui', duration: 600, lyric: '舍' },
      { bellId: 'u2', strikeType: 'sui', duration: 600, lyric: '青' },
      { bellId: 'u5', strikeType: 'sui', duration: 900, lyric: '青' },
      { bellId: 'u2', strikeType: 'sui', duration: 600, lyric: '柳' },
      { bellId: 'l8', strikeType: 'sui', duration: 600, lyric: '色' },
      { bellId: 'l5', strikeType: 'sui', duration: 1200, lyric: '新' },
    ],
  },
  {
    id: 'gaoshan',
    title: '高山流水',
    desc: '先秦伯牙子期古调 · 巍巍乎高山洋洋乎江河',
    author: '《列子·汤问》',
    steps: [
      { bellId: 'l1', strikeType: 'sui', duration: 700, lyric: '巍' },
      { bellId: 'l1', strikeType: 'gu', duration: 700, lyric: '巍' },
      { bellId: 'l3', strikeType: 'sui', duration: 700, lyric: '太' },
      { bellId: 'l5', strikeType: 'sui', duration: 900, lyric: '山' },
      { bellId: 'l8', strikeType: 'sui', duration: 700, lyric: '洋' },
      { bellId: 'u2', strikeType: 'sui', duration: 700, lyric: '洋' },
      { bellId: 'u5', strikeType: 'sui', duration: 900, lyric: '江' },
      { bellId: 'u6', strikeType: 'sui', duration: 1200, lyric: '河' },
      { bellId: 'u5', strikeType: 'sui', duration: 600, lyric: '知' },
      { bellId: 'u2', strikeType: 'sui', duration: 600, lyric: '音' },
      { bellId: 'l8', strikeType: 'sui', duration: 600, lyric: '千' },
      { bellId: 'l5', strikeType: 'sui', duration: 600, lyric: '古' },
      { bellId: 'l1', strikeType: 'sui', duration: 1400, lyric: '绝' },
    ],
  },
  {
    id: 'guanshan',
    title: '关山月',
    desc: '汉乐府横吹曲辞 · 明月出天山苍茫云海间',
    author: '李白 · 汉代金石遗韵',
    steps: [
      { bellId: 'l5', strikeType: 'sui', duration: 650, lyric: '明' },
      { bellId: 'l8', strikeType: 'sui', duration: 650, lyric: '月' },
      { bellId: 'u2', strikeType: 'sui', duration: 650, lyric: '出' },
      { bellId: 'u5', strikeType: 'sui', duration: 1000, lyric: '天' },
      { bellId: 'u2', strikeType: 'sui', duration: 650, lyric: '山' },
      { bellId: 'l8', strikeType: 'sui', duration: 650, lyric: '苍' },
      { bellId: 'l5', strikeType: 'sui', duration: 650, lyric: '茫' },
      { bellId: 'l3', strikeType: 'sui', duration: 650, lyric: '云' },
      { bellId: 'l1', strikeType: 'sui', duration: 1300, lyric: '海' },
    ],
  },
]

const currentMelodyIndex = ref(0)
const currentMelody = computed(() => MELODIES[currentMelodyIndex.value]!)
const melodyStepIndex = ref(0)
let autoPlayTimer: number | null = null
const isAutoPlaying = ref(false)

// 录音与工尺谱记录
interface RecordedNote {
  bellId: string
  pitchName: string
  noteName: string
  strikeType: 'sui' | 'gu'
  timestamp: number
  duration: number
}

const isRecording = ref(false)
const recordedNotes = ref<RecordedNote[]>([])
let recordStartTime = 0
let lastNoteTimestamp = 0

// 实体钟槌位置微物理
const malletX = ref(400)
const malletY = ref(250)
const isMalletStriking = ref(false)
const malletAngle = ref(-15) // 度数
const isGlissando = ref(false)
let lastGlissandoBellId = ''

// 击钟物理反应
function strikeBell(bell: Bell, type: 'sui' | 'gu', velocity = 1.0): void {
  const phys = bellPhysicsMap.value[bell.id]
  if (!phys) return

  // 1. 声学物理合成
  const freq = type === 'sui' ? bell.freqSui : bell.freqGu
  sfx.bronzeBell(freq, type, velocity)

  // 2. 单摆晃动物理驱动
  // 正击促发前后微幅左右晃，侧击激发更大的偏转角位移
  const impulse = (type === 'sui' ? 0.05 : 0.08) * velocity
  const dir = type === 'sui' ? (Math.random() > 0.5 ? 1 : -1) : 1
  phys.vel += impulse * dir
  phys.lastStrike = Date.now()
  phys.strikeType = type
  phys.chladniPhase = 1.0

  // 3. 当前高亮
  activeBellId.value = bell.id
  activeStrikeType.value = type

  // 4. 钟槌打击动作
  isMalletStriking.value = true
  malletAngle.value = 35
  window.setTimeout(() => {
    malletAngle.value = -15
    isMalletStriking.value = false
  }, 120)

  // 5. 录音记录
  if (isRecording.value) {
    const now = Date.now()
    const offset = now - recordStartTime
    const dur = lastNoteTimestamp ? Math.min(1500, now - lastNoteTimestamp) : 500
    recordedNotes.value.push({
      bellId: bell.id,
      pitchName: bell.pitchName,
      noteName: type === 'sui' ? bell.noteSui : bell.noteGu,
      strikeType: type,
      timestamp: offset,
      duration: dur,
    })
    lastNoteTimestamp = now
  }

  // 6. 研习跟弹校验
  if (playMode.value === 'learn' && !isAutoPlaying.value) {
    const targetStep = currentMelody.value.steps[melodyStepIndex.value]
    if (targetStep && targetStep.bellId === bell.id && targetStep.strikeType === type) {
      melodyStepIndex.value = (melodyStepIndex.value + 1) % currentMelody.value.steps.length
    }
  }
}

// 划奏（Glissando）支持
function onBellMouseEnter(bell: Bell, type: 'sui' | 'gu'): void {
  if (!isGlissando.value) return
  if (lastGlissandoBellId === bell.id + type) return
  lastGlissandoBellId = bell.id + type
  strikeBell(bell, type, 0.75)
}

// 自动演奏模式
function toggleAutoPlay(): void {
  if (isAutoPlaying.value) {
    stopAutoPlay()
  } else {
    startAutoPlay()
  }
}

function startAutoPlay(): void {
  stopAutoPlay()
  isAutoPlaying.value = true
  playMode.value = 'learn'
  melodyStepIndex.value = 0
  playNextStep()
}

function stopAutoPlay(): void {
  isAutoPlaying.value = false
  if (autoPlayTimer !== null) {
    window.clearTimeout(autoPlayTimer)
    autoPlayTimer = null
  }
}

function playNextStep(): void {
  if (!isAutoPlaying.value) return
  const melody = currentMelody.value
  const step = melody.steps[melodyStepIndex.value]
  if (!step) {
    stopAutoPlay()
    return
  }

  const bell = BELLS.find((b) => b.id === step.bellId)
  if (bell) {
    strikeBell(bell, step.strikeType, 1.0)
  }

  melodyStepIndex.value = (melodyStepIndex.value + 1) % melody.steps.length
  autoPlayTimer = window.setTimeout(() => {
    playNextStep()
  }, step.duration)
}

// 录制控制
function toggleRecording(): void {
  if (isRecording.value) {
    isRecording.value = false
    sfx.ding()
  } else {
    isRecording.value = true
    recordedNotes.value = []
    recordStartTime = Date.now()
    lastNoteTimestamp = 0
    sfx.woodClack(0.08)
  }
}

function playRecording(): void {
  if (recordedNotes.value.length === 0) return
  sfx.chime(523, 0.4, 0.04)
  let idx = 0
  function step(): void {
    if (idx >= recordedNotes.value.length) return
    const n = recordedNotes.value[idx]!
    const bell = BELLS.find((b) => b.id === n.bellId)
    if (bell) {
      strikeBell(bell, n.strikeType, 0.9)
    }
    idx++
    if (idx < recordedNotes.value.length) {
      const nextDelay = Math.max(160, recordedNotes.value[idx]!.timestamp - n.timestamp)
      window.setTimeout(step, nextDelay)
    }
  }
  step()
}

// 导出大宋双色朱墨工尺谱刻本画卷 (PNG)
function exportWoodblockScore(): void {
  const notes = recordedNotes.value.length > 0
    ? recordedNotes.value
    : currentMelody.value.steps.map((s, idx) => {
      const b = BELLS.find((item) => item.id === s.bellId)!
      return {
        bellId: b.id,
        pitchName: b.pitchName,
        noteName: s.strikeType === 'sui' ? b.noteSui : b.noteGu,
        strikeType: s.strikeType,
        timestamp: idx * 400,
        duration: s.duration,
      } as RecordedNote
    })

  const cvs = document.createElement('canvas')
  const w = 900
  const h = 600
  cvs.width = w
  cvs.height = h
  const ctx = cvs.getContext('2d')
  if (!ctx) return

  // 1. 仿宋黄宣纸底色
  ctx.fillStyle = '#f4ede1'
  ctx.fillRect(0, 0, w, h)

  // 纸张纤维微噪
  ctx.fillStyle = 'rgba(120, 85, 45, 0.04)'
  for (let i = 0; i < 4000; i++) {
    const rx = Math.random() * w
    const ry = Math.random() * h
    ctx.fillRect(rx, ry, 1.5, 1.5)
  }

  // 2. 宋代双边木刻黑线边框
  ctx.strokeStyle = '#2b2620'
  ctx.lineWidth = 4
  ctx.strokeRect(28, 28, w - 56, h - 56)
  ctx.lineWidth = 1.2
  ctx.strokeRect(36, 36, w - 72, h - 72)

  // 3. 鱼尾版心与卷端题头
  ctx.fillStyle = '#1c1917'
  ctx.font = 'bold 24px "Songti SC", "SimSun", "Noto Serif SC", serif'
  ctx.textAlign = 'center'
  ctx.fillText('天机阁 · 曾侯乙双音青铜编钟古乐谱牒', w / 2, 78)

  ctx.font = '14px "Songti SC", "SimSun", serif'
  ctx.fillStyle = '#574c43'
  ctx.fillText('大宋元丰御刻 · 十二律吕管律考据本', w / 2, 104)

  // 版心鱼尾
  ctx.beginPath()
  ctx.moveTo(w / 2 - 20, 118)
  ctx.lineTo(w / 2, 128)
  ctx.lineTo(w / 2 + 20, 118)
  ctx.stroke()

  // 4. 竖向排版工尺谱音符格网
  const colWidth = 65
  const startX = w - 100
  const startY = 160

  notes.slice(0, 48).forEach((note, idx) => {
    const col = Math.floor(idx / 6)
    const row = idx % 6
    const x = startX - col * colWidth
    const y = startY + row * 60

    // 竖线栏隔
    ctx.strokeStyle = '#d3c7b6'
    ctx.lineWidth = 1
    ctx.strokeRect(x - 24, y - 24, 48, 52)

    // 正鼓/侧鼓朱砂标识
    if (note.strikeType === 'gu') {
      ctx.fillStyle = '#991b1b'
      ctx.beginPath()
      ctx.arc(x + 14, y - 10, 4, 0, Math.PI * 2)
      ctx.fill()
    }

    // 工尺谱大字
    ctx.fillStyle = '#1c1917'
    ctx.font = 'bold 22px "Songti SC", "SimSun", serif'
    ctx.textAlign = 'center'
    ctx.fillText(note.noteName, x, y + 6)

    // 律吕小字注记
    ctx.fillStyle = '#786c5e'
    ctx.font = '10px sans-serif'
    ctx.fillText(note.pitchName, x, y + 22)
  })

  // 5. 朱砂神机印章
  ctx.save()
  ctx.translate(100, h - 110)
  ctx.strokeStyle = '#991b1b'
  ctx.lineWidth = 3
  ctx.strokeRect(0, 0, 72, 72)
  ctx.fillStyle = '#991b1b'
  ctx.font = 'bold 15px "Songti SC", "SimSun", serif'
  ctx.textAlign = 'center'
  ctx.fillText('金声', 36, 30)
  ctx.fillText('玉振', 36, 56)
  ctx.restore()

  // 6. 导出下载
  const url = cvs.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `天机阁_曾侯乙编钟律吕谱_${Date.now()}.png`
  a.click()
  sfx.sealStamp()
}

// 键盘快捷键击奏
function onKeyDown(e: KeyboardEvent): void {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

  if (e.key === 'Shift') {
    shiftGuActive.value = true
    return
  }

  // 数字键 1-8 击打下层甬钟
  const key = e.key.toUpperCase()
  const targetBell = BELLS.find((b) => b.keyHint === key)
  if (targetBell) {
    e.preventDefault()
    strikeBell(targetBell, shiftGuActive.value ? 'gu' : 'sui', 1.0)
  }
}

function onKeyUp(e: KeyboardEvent): void {
  if (e.key === 'Shift') {
    shiftGuActive.value = false
  }
}

// 60FPS 微物理动力学循环 (钟体单摆阻尼 + 克拉尼驻波波纹)
let animId: number | null = null
function physicsLoop(): void {
  const k = 0.08  // 单摆弹性恢复力常数
  const damping = 0.94 // 摆动空气阻尼比

  BELLS.forEach((b) => {
    const phys = bellPhysicsMap.value[b.id]
    if (!phys) return

    // 单摆方程: a = -k * angle
    const acc = -k * phys.angle
    phys.vel = (phys.vel + acc) * damping
    phys.angle += phys.vel

    // 停止微小抖动
    if (Math.abs(phys.angle) < 0.0005 && Math.abs(phys.vel) < 0.0005) {
      phys.angle = 0
      phys.vel = 0
    }

    // 克拉尼声学驻波相位衰减
    if (phys.chladniPhase > 0) {
      phys.chladniPhase = Math.max(0, phys.chladniPhase - 0.02)
    }
  })

  animId = requestAnimationFrame(physicsLoop)
}

// 鼠标钟槌物理跟随
function onStandMouseMove(e: MouseEvent): void {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  malletX.value = e.clientX - rect.left
  malletY.value = e.clientY - rect.top
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  animId = requestAnimationFrame(physicsLoop)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  if (animId !== null) cancelAnimationFrame(animId)
  stopAutoPlay()
})
</script>

<template>
  <div class="bz-page" role="main" aria-label="案头青铜编钟古乐台">
    <!-- 顶栏题头 -->
    <header class="bz-header">
      <div class="bz-title-row">
        <span class="bz-glyph">钟</span>
        <div class="bz-title-text">
          <h1 class="bz-title">案头青铜编钟 · 曾侯乙编钟双音古乐台</h1>
          <p class="bz-subtitle">战国曾侯乙墓出土重器 · 一钟双音物理奇迹 · 十二律吕管律历数</p>
        </div>
      </div>

      <!-- 操作工具条 -->
      <div class="bz-toolbar">
        <div class="bz-mode-tabs" role="tablist">
          <button
            class="bz-tab-btn"
            :class="{ active: playMode === 'free' }"
            @click="playMode = 'free'; stopAutoPlay()"
          >
            自由击奏
          </button>
          <button
            class="bz-tab-btn"
            :class="{ active: playMode === 'learn' }"
            @click="playMode = 'learn'; stopAutoPlay()"
          >
            古乐研习
          </button>
        </div>

        <div class="bz-tool-actions">
          <!-- 侧鼓开关 -->
          <button
            class="bz-action-btn"
            :class="{ pressed: shiftGuActive }"
            @click="shiftGuActive = !shiftGuActive; sfx.toggle()"
            title="按住 Shift 或点击切换侧鼓击打"
          >
            侧鼓音模式: {{ shiftGuActive ? '已开启 (升小三度)' : '正鼓音' }}
          </button>

          <!-- 划奏开关 -->
          <button
            class="bz-action-btn"
            :class="{ pressed: isGlissando }"
            @mousedown="isGlissando = true"
            @mouseup="isGlissando = false"
            @mouseleave="isGlissando = false"
            title="按住此键并横扫编钟即可划奏"
          >
            滑音刮奏 (按住横扫)
          </button>

          <!-- 录音控制 -->
          <button
            class="bz-action-btn bz-record-btn"
            :class="{ recording: isRecording }"
            @click="toggleRecording"
          >
            <span class="rec-dot"></span>
            {{ isRecording ? '录制中 (点击完成)' : '录制工尺谱' }}
          </button>

          <button
            v-if="recordedNotes.length > 0"
            class="bz-action-btn"
            @click="playRecording"
          >
            回放 ({{ recordedNotes.length }}音)
          </button>

          <!-- 木刻导出 -->
          <button
            class="bz-action-btn bz-export-btn"
            @click="exportWoodblockScore"
          >
            朱墨刻本谱牒导出 (PNG)
          </button>
        </div>
      </div>
    </header>

    <!-- 主展示工坊：左侧青铜钟架舞台 + 右侧天象律历与乐卷 -->
    <div class="bz-workspace">
      <!-- 钟架中央舞台 -->
      <section
        class="bz-stage-wrap"
        @mousemove="onStandMouseMove"
      >
        <!-- 宋式生漆雕花双层木质钟架 -->
        <div class="bell-stand">
          <!-- 架顶飞檐金饰与横梁 -->
          <div class="stand-roof">
            <span class="roof-ornament left">🪶</span>
            <span class="stand-plaque">金 声 玉 振</span>
            <span class="roof-ornament right">🪶</span>
          </div>

          <!-- 上层横梁：8 口钮钟 (高音清越) -->
          <div class="tier-rack upper-rack">
            <div class="beam upper-beam">
              <span class="beam-engraving">上层 · 八和钮钟 · 律吕清响</span>
            </div>

            <div class="bells-row upper-row">
              <div
                v-for="bell in BELLS.filter(b => b.tier === 'upper')"
                :key="bell.id"
                class="bell-cell"
                :style="{ width: `${bell.width + 12}px` }"
              >
                <!-- 悬挂铜钩与丝索 -->
                <div class="bell-cord"></div>

                <!-- 钟体实体 (带单摆阻尼晃动动画) -->
                <div
                  class="bell-body niu-bell"
                  :class="{
                    active: activeBellId === bell.id,
                    'target-learn': playMode === 'learn' && currentMelody.steps[melodyStepIndex]?.bellId === bell.id
                  }"
                  :style="{
                    width: `${bell.width}px`,
                    height: `${bell.height}px`,
                    transform: `rotate(${bellPhysicsMap[bell.id]?.angle || 0}rad)`
                  }"
                  @mouseenter="onBellMouseEnter(bell, shiftGuActive ? 'gu' : 'sui')"
                >
                  <!-- 钮钟顶冠与乳钉纹饰 -->
                  <div class="bell-crown"></div>
                  <div class="bell-relief">
                    <span class="boss-dot" v-for="n in 6" :key="n"></span>
                  </div>

                  <!-- 铭文刻名 -->
                  <div class="bell-nameplate">
                    <span class="bp-pitch">{{ bell.pitchName }}</span>
                    <span class="bp-key">[{{ bell.keyHint }}]</span>
                  </div>

                  <!-- 双击打区域：正鼓音 (中心) -->
                  <button
                    class="strike-zone sui-zone"
                    :class="{ 'zone-target': playMode === 'learn' && currentMelody.steps[melodyStepIndex]?.bellId === bell.id && currentMelody.steps[melodyStepIndex]?.strikeType === 'sui' }"
                    @click="strikeBell(bell, 'sui', 1.0)"
                    title="点击敲击正鼓音 (基频)"
                  >
                    <span class="sz-mark">正</span>
                    <span class="sz-note">{{ bell.noteSui }}</span>
                  </button>

                  <!-- 侧鼓音 (右侧 45 度) -->
                  <button
                    class="strike-zone gu-zone"
                    :class="{ 'zone-target': playMode === 'learn' && currentMelody.steps[melodyStepIndex]?.bellId === bell.id && currentMelody.steps[melodyStepIndex]?.strikeType === 'gu' }"
                    @click="strikeBell(bell, 'gu', 1.0)"
                    title="点击敲击侧鼓音 (升三度)"
                  >
                    <span class="sz-mark">侧</span>
                    <span class="sz-note">{{ bell.noteGu }}</span>
                  </button>

                  <!-- 克拉尼声学驻波震纹涟漪 -->
                  <div
                    v-if="bellPhysicsMap[bell.id]?.chladniPhase > 0"
                    class="chladni-ripple"
                    :class="bellPhysicsMap[bell.id]?.strikeType"
                    :style="{ opacity: bellPhysicsMap[bell.id]?.chladniPhase }"
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <!-- 下层横梁：8 口甬钟 (中低音雄浑) -->
          <div class="tier-rack lower-rack">
            <div class="beam lower-beam">
              <span class="beam-engraving">下层 · 八音甬钟 · 宫商正声</span>
            </div>

            <div class="bells-row lower-row">
              <div
                v-for="bell in BELLS.filter(b => b.tier === 'lower')"
                :key="bell.id"
                class="bell-cell"
                :style="{ width: `${bell.width + 16}px` }"
              >
                <!-- 甬钟长柄舞首悬纽 -->
                <div class="yong-stem"></div>

                <!-- 钟体实体 -->
                <div
                  class="bell-body yong-bell"
                  :class="{
                    active: activeBellId === bell.id,
                    'target-learn': playMode === 'learn' && currentMelody.steps[melodyStepIndex]?.bellId === bell.id
                  }"
                  :style="{
                    width: `${bell.width}px`,
                    height: `${bell.height}px`,
                    transform: `rotate(${bellPhysicsMap[bell.id]?.angle || 0}rad)`
                  }"
                  @mouseenter="onBellMouseEnter(bell, shiftGuActive ? 'gu' : 'sui')"
                >
                  <!-- 甬钟枚钟乳泡钉 (3行*6枚=18枚) -->
                  <div class="bell-bosses">
                    <div class="boss-col" v-for="c in 3" :key="c">
                      <span class="yong-boss" v-for="r in 3" :key="r"></span>
                    </div>
                  </div>

                  <!-- 铭文字刻 -->
                  <div class="bell-nameplate">
                    <span class="bp-pitch">{{ bell.pitchName }}</span>
                    <span class="bp-key">[{{ bell.keyHint }}]</span>
                  </div>

                  <!-- 正鼓区 -->
                  <button
                    class="strike-zone sui-zone"
                    :class="{ 'zone-target': playMode === 'learn' && currentMelody.steps[melodyStepIndex]?.bellId === bell.id && currentMelody.steps[melodyStepIndex]?.strikeType === 'sui' }"
                    @click="strikeBell(bell, 'sui', 1.0)"
                    title="点击敲击正鼓音 (基频)"
                  >
                    <span class="sz-mark">正</span>
                    <span class="sz-note">{{ bell.noteSui }}</span>
                  </button>

                  <!-- 侧鼓区 -->
                  <button
                    class="strike-zone gu-zone"
                    :class="{ 'zone-target': playMode === 'learn' && currentMelody.steps[melodyStepIndex]?.bellId === bell.id && currentMelody.steps[melodyStepIndex]?.strikeType === 'gu' }"
                    @click="strikeBell(bell, 'gu', 1.0)"
                    title="点击敲击侧鼓音 (升三度)"
                  >
                    <span class="sz-mark">侧</span>
                    <span class="sz-note">{{ bell.noteGu }}</span>
                  </button>

                  <!-- 克拉尼驻波震纹 -->
                  <div
                    v-if="bellPhysicsMap[bell.id]?.chladniPhase > 0"
                    class="chladni-ripple"
                    :class="bellPhysicsMap[bell.id]?.strikeType"
                    :style="{ opacity: bellPhysicsMap[bell.id]?.chladniPhase }"
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <!-- 木构底座与雕花足 -->
          <div class="stand-base">
            <div class="stand-post left-post"></div>
            <div class="stand-floor">
              <span>战国透雕漆木钟架 · 曾侯乙编钟测量标准</span>
            </div>
            <div class="stand-post right-post"></div>
          </div>
        </div>

        <!-- 案头实体钟槌 (鼠标跟随与挥击动画) -->
        <div
          class="wooden-mallet"
          :class="{ striking: isMalletStriking }"
          :style="{
            left: `${malletX}px`,
            top: `${malletY}px`,
            transform: `rotate(${malletAngle}deg)`
          }"
        >
          <div class="mallet-head"></div>
          <div class="mallet-handle"></div>
        </div>

        <!-- 底部快捷键盘操作指南 -->
        <div class="bz-keyboard-guide">
          <span class="kg-item"><kbd>1-8</kbd> 下层甬钟 (黄钟至林钟)</span>
          <span class="kg-item"><kbd>Q-I</kbd> 上层钮钟 (夷则至林钟清)</span>
          <span class="kg-item"><kbd>Shift</kbd> 侧鼓音 (一钟双音小三度)</span>
          <span class="kg-item">鼠标点击钟身「正/侧」或按住拖拽划奏</span>
        </div>
      </section>

      <!-- 右侧研习谱牒与天象律历盘 -->
      <aside class="bz-sidebar">
        <!-- 传世古曲研习卷轴 -->
        <div class="bz-card melody-card">
          <div class="card-head">
            <span class="card-title">古乐流卷谱牒</span>
            <button
              class="auto-btn"
              :class="{ playing: isAutoPlaying }"
              @click="toggleAutoPlay"
            >
              {{ isAutoPlaying ? '停止演奏' : '仙人代奏' }}
            </button>
          </div>

          <!-- 曲目切换 -->
          <div class="melody-select-row">
            <button
              v-for="(m, idx) in MELODIES"
              :key="m.id"
              class="melody-chip"
              :class="{ selected: currentMelodyIndex === idx }"
              @click="currentMelodyIndex = idx; melodyStepIndex = 0; stopAutoPlay(); sfx.tick()"
            >
              {{ m.title }}
            </button>
          </div>

          <p class="melody-desc">{{ currentMelody.desc }}</p>

          <!-- 流光音符卷轴 -->
          <div class="notation-scroll-box">
            <div class="scroll-ribbon">
              <div
                v-for="(step, idx) in currentMelody.steps"
                :key="idx"
                class="note-bead"
                :class="{
                  active: melodyStepIndex === idx,
                  passed: melodyStepIndex > idx
                }"
              >
                <span class="nb-lyric">{{ step.lyric }}</span>
                <span class="nb-note">
                  {{ BELLS.find(b => b.id === step.bellId)?.[step.strikeType === 'sui' ? 'noteSui' : 'noteGu'] }}
                </span>
                <span class="nb-type">{{ step.strikeType === 'sui' ? '正' : '侧' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 当前音阶：天象律历与气象五行交感 -->
        <div class="bz-card cosmology-card">
          <div class="card-head">
            <span class="card-title">律历气象交感</span>
            <span class="cosmo-badge" :class="activeBell.wuxing">{{ activeBell.wuxingName }}</span>
          </div>

          <div class="cosmo-pitch-banner">
            <div class="cp-big-name">{{ activeBell.pitchName }}</div>
            <div class="cp-detail">
              <span class="cp-freq">正鼓 {{ activeBell.freqSui.toFixed(1) }} Hz</span>
              <span class="cp-freq gu">侧鼓 {{ activeBell.freqGu.toFixed(1) }} Hz</span>
            </div>
          </div>

          <div class="cosmo-grid">
            <div class="cg-cell">
              <span class="cg-label">天时月份</span>
              <span class="cg-val">{{ activeBell.month }}</span>
            </div>
            <div class="cg-cell">
              <span class="cg-label">节气气机</span>
              <span class="cg-val">{{ activeBell.solarTerm }}</span>
            </div>
            <div class="cg-cell">
              <span class="cg-label">地支时辰</span>
              <span class="cg-val">{{ activeBell.shichen }}</span>
            </div>
            <div class="cg-cell">
              <span class="cg-label">脏腑神志</span>
              <span class="cg-val">{{ activeBell.organ }}</span>
            </div>
          </div>

          <div class="cp-quote">
            “截竹为管，吹之以定黄钟之均。凡律有十二，阳六为律，阴六为吕。律历合契，金石同声。”
            <span class="cp-quote-source">——《汉书·律历志》</span>
          </div>
        </div>

        <!-- 编钟声学物性解密 -->
        <div class="bz-card info-card">
          <div class="card-head">
            <span class="card-title">曾侯乙双音物性考</span>
          </div>
          <p class="bz-prose">
            古代圆钟敲击后向四周均匀辐射声波，基频单调。曾侯乙编钟采用<b>合瓦形扁圆</b>断面，正中带有纵向双铣棱，阻断了周向驻波传播，使钟体形成两组相互垂直正交的节线，正鼓与侧鼓各自发声独立，在战国时期便达到了现代声学工程的至高境界。
          </p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.bz-page {
  max-width: 1360px;
  margin: 0 auto;
  padding: 1.5rem 1rem 4rem;
  color: var(--theme-text, #2c2520);
  user-select: none;
}

/* 顶栏 */
.bz-header {
  border-bottom: 2px solid var(--theme-border, #d1c5b4);
  padding-bottom: 1.25rem;
  margin-bottom: 1.5rem;
}

.bz-title-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.bz-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: var(--theme-accent, #8b1e1e);
  color: #f7f4ed;
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.75rem;
  font-weight: bold;
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(139, 30, 30, 0.25);
}

.bz-title {
  font-family: 'Songti SC', 'SimSun', 'Noto Serif SC', serif;
  font-size: 1.6rem;
  font-weight: bold;
  margin: 0;
  color: var(--theme-heading, #1c1917);
  letter-spacing: 0.05em;
}

.bz-subtitle {
  font-size: 0.88rem;
  color: var(--theme-text-muted, #6e6259);
  margin: 0.25rem 0 0;
}

/* 工具条 */
.bz-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.bz-mode-tabs {
  display: flex;
  background: var(--theme-surface-alt, #e8dfd3);
  padding: 3px;
  border-radius: 6px;
  border: 1px solid var(--theme-border, #d1c5b4);
}

.bz-tab-btn {
  padding: 0.4rem 1rem;
  border: none;
  background: transparent;
  color: var(--theme-text-muted, #55483d);
  font-family: 'Songti SC', serif;
  font-size: 0.9rem;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s;
  min-height: 38px;
}

.bz-tab-btn.active {
  background: var(--theme-surface, #fff);
  color: var(--theme-heading, #1c1917);
  font-weight: bold;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.bz-tool-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.bz-action-btn {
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

.bz-action-btn:hover {
  background: var(--theme-surface-hover, #ede5d8);
  border-color: var(--theme-accent, #8b1e1e);
}

.bz-action-btn.pressed {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
}

.bz-record-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.rec-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #8b1e1e;
}

.bz-record-btn.recording {
  background: #991b1b;
  color: #fff;
}

.bz-record-btn.recording .rec-dot {
  background: #fff;
  animation: pulse 1s infinite alternate;
}

@keyframes pulse {
  from { opacity: 0.3; }
  to { opacity: 1; }
}

.bz-export-btn {
  background: var(--theme-accent, #8b1e1e);
  color: #fff;
  border-color: #701414;
  font-weight: 500;
}

.bz-export-btn:hover {
  background: #731818;
}

/* 主工作区 */
.bz-workspace {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 1.5rem;
  align-items: start;
}

/* 舞台容器 */
.bz-stage-wrap {
  position: relative;
  background: linear-gradient(180deg, #f7f3ec 0%, #ece2d2 100%);
  border: 2px solid var(--theme-border, #cfbfac);
  border-radius: 8px;
  padding: 1.5rem 1rem 1rem;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.04);
  cursor: crosshair;
  overflow: hidden;
}

/* 仿战国透雕双层漆木钟架 */
.bell-stand {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stand-roof {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  margin-bottom: 0.5rem;
}

.stand-plaque {
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.15rem;
  font-weight: bold;
  letter-spacing: 0.35em;
  padding: 0.25rem 1.5rem;
  background: #2b1d14;
  color: #dfc888;
  border: 1px solid #7d5939;
  border-radius: 3px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.25);
}

.roof-ornament {
  font-size: 1.4rem;
}

/* 横梁 */
.tier-rack {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 1rem;
}

.beam {
  width: 98%;
  height: 24px;
  background: #3a271b;
  border-top: 2px solid #5a3f2c;
  border-bottom: 3px solid #1a110a;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.2);
}

.beam-engraving {
  font-family: 'Songti SC', serif;
  font-size: 0.72rem;
  color: #c9ab6f;
  letter-spacing: 0.2em;
}

/* 钟排 */
.bells-row {
  display: flex;
  justify-content: space-around;
  align-items: flex-start;
  width: 96%;
  padding-top: 4px;
}

.bell-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.bell-cord {
  width: 2px;
  height: 12px;
  background: #a3382c;
}

.yong-stem {
  width: 8px;
  height: 18px;
  background: linear-gradient(90deg, #27493a, #47705c, #1a3227);
  border-radius: 1px;
}

/* 钟体实体 */
.bell-body {
  position: relative;
  border-radius: 4px 4px 18px 18px;
  background: linear-gradient(135deg, #335544 0%, #203b2e 50%, #15261d 100%);
  border: 1px solid #4d7a64;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
  transform-origin: 50% 0%;
  transition: border-color 0.15s, box-shadow 0.15s;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 4px 2px 6px;
  overflow: hidden;
}

.bell-body:hover {
  border-color: #dfc888;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
}

.bell-body.active {
  border-color: #dfc888;
  box-shadow: 0 0 16px rgba(223, 200, 136, 0.6);
}

.bell-body.target-learn {
  animation: learnGlow 1.2s infinite alternate;
}

@keyframes learnGlow {
  from { border-color: #8b1e1e; box-shadow: 0 0 8px rgba(139, 30, 30, 0.4); }
  to { border-color: #f59e0b; box-shadow: 0 0 16px rgba(245, 158, 11, 0.8); }
}

/* 钮钟纹样 */
.niu-bell {
  border-bottom: 2px solid #5d8e75;
}

.bell-crown {
  width: 40%;
  height: 6px;
  background: #1a2d23;
  border-radius: 2px;
}

.bell-relief {
  display: flex;
  gap: 3px;
  margin-top: 2px;
}

.boss-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #c9ab6f;
}

/* 甬钟泡钉 */
.yong-bell {
  border-bottom: 3px solid #63987e;
}

.bell-bosses {
  display: flex;
  justify-content: space-between;
  width: 80%;
  margin-top: 2px;
}

.boss-col {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.yong-boss {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #dfc888;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
}

/* 铭文标牌 */
.bell-nameplate {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #dfc888;
  font-family: 'Songti SC', serif;
  line-height: 1.1;
  pointer-events: none;
}

.bp-pitch {
  font-size: 0.72rem;
  font-weight: bold;
}

.bp-key {
  font-size: 0.62rem;
  opacity: 0.75;
}

/* 击打热区 */
.strike-zone {
  position: absolute;
  border-radius: 50%;
  border: 1px dashed rgba(223, 200, 136, 0.4);
  background: rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-family: 'Songti SC', serif;
  transition: all 0.12s;
  cursor: pointer;
  padding: 0;
}

.strike-zone:hover {
  background: rgba(139, 30, 30, 0.45);
  border-color: #dfc888;
  transform: scale(1.1);
}

.strike-zone.zone-target {
  background: rgba(245, 158, 11, 0.5);
  border-color: #fff;
  animation: targetPulse 0.8s infinite alternate;
}

@keyframes targetPulse {
  from { transform: scale(1.0); }
  to { transform: scale(1.15); }
}

.sui-zone {
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  width: 32px;
  height: 32px;
}

.gu-zone {
  bottom: 12px;
  right: 4px;
  width: 24px;
  height: 24px;
}

.sz-mark {
  font-size: 0.6rem;
  opacity: 0.85;
}

.sz-note {
  font-size: 0.68rem;
  font-weight: bold;
  color: #dfc888;
}

/* 克拉尼驻波波纹 */
.chladni-ripple {
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: 4px 4px 18px 18px;
}

.chladni-ripple.sui {
  border: 2px solid rgba(223, 200, 136, 0.8);
  box-shadow: inset 0 0 12px rgba(223, 200, 136, 0.5);
}

.chladni-ripple.gu {
  border: 2px solid rgba(139, 30, 30, 0.85);
  box-shadow: inset 0 0 14px rgba(139, 30, 30, 0.55);
}

/* 底座 */
.stand-base {
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-top: 0.25rem;
}

.stand-post {
  width: 24px;
  height: 80px;
  background: #2b1d14;
  border-left: 2px solid #4a3324;
  border-right: 2px solid #140d09;
}

.stand-floor {
  flex: 1;
  height: 20px;
  background: #332217;
  border-top: 2px solid #5a3d2b;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'Songti SC', serif;
  font-size: 0.72rem;
  color: #9c8065;
  letter-spacing: 0.15em;
}

/* 实体木钟槌 */
.wooden-mallet {
  position: absolute;
  pointer-events: none;
  z-index: 50;
  transform-origin: 10px 10px;
  transition: transform 0.08s ease-out;
}

.mallet-head {
  width: 22px;
  height: 18px;
  background: linear-gradient(180deg, #8a5a36, #59351d);
  border: 1px solid #b8865c;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.mallet-handle {
  width: 6px;
  height: 60px;
  background: #59351d;
  margin-left: 8px;
  border-radius: 0 0 3px 3px;
}

.wooden-mallet.striking {
  transform: rotate(35deg) scale(1.05);
}

/* 快捷键指南 */
.bz-keyboard-guide {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  font-size: 0.8rem;
  color: #5e5246;
}

.kg-item kbd {
  background: #fff;
  border: 1px solid #c9bdae;
  border-radius: 3px;
  padding: 1px 5px;
  font-family: monospace;
  font-size: 0.75rem;
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.1);
  color: #1c1917;
}

/* 侧边栏卡片 */
.bz-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.bz-card {
  background: var(--theme-surface, #fff);
  border: 1px solid var(--theme-border, #d9ccbe);
  border-radius: 6px;
  padding: 1rem 1.15rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.04);
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
}

.card-title {
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.05rem;
  font-weight: bold;
  color: var(--theme-heading, #1c1917);
}

.auto-btn {
  padding: 0.2rem 0.6rem;
  border: 1px solid var(--theme-border, #c4b5a2);
  background: var(--theme-surface-alt, #f7f3ec);
  font-family: 'Songti SC', serif;
  font-size: 0.8rem;
  border-radius: 3px;
  cursor: pointer;
  min-height: 28px;
}

.auto-btn.playing {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
}

/* 曲目芯片 */
.melody-select-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.5rem;
}

.melody-chip {
  padding: 0.25rem 0.6rem;
  border: 1px solid var(--theme-border, #d1c5b4);
  background: var(--theme-surface, #faf8f5);
  font-family: 'Songti SC', serif;
  font-size: 0.82rem;
  border-radius: 3px;
  cursor: pointer;
}

.melody-chip.selected {
  background: var(--theme-accent, #8b1e1e);
  color: #fff;
  border-color: #731818;
}

.melody-desc {
  font-size: 0.8rem;
  color: var(--theme-text-muted, #6e6259);
  margin: 0 0 0.75rem;
}

/* 音符卷轴 */
.notation-scroll-box {
  background: #faf6ee;
  border: 1px solid #d9ccbe;
  border-radius: 4px;
  padding: 0.6rem;
  overflow-x: auto;
}

.scroll-ribbon {
  display: flex;
  gap: 0.5rem;
  min-width: max-content;
}

.note-bead {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.4rem 0.6rem;
  background: #fff;
  border: 1px solid #d9ccbe;
  border-radius: 4px;
  font-family: 'Songti SC', serif;
  min-width: 44px;
  transition: all 0.15s;
}

.note-bead.active {
  background: #8b1e1e;
  color: #fff;
  border-color: #701414;
  transform: scale(1.08);
}

.note-bead.passed {
  opacity: 0.5;
}

.nb-lyric {
  font-size: 0.95rem;
  font-weight: bold;
}

.nb-note {
  font-size: 0.75rem;
  color: #7a6a5d;
}

.note-bead.active .nb-note {
  color: #dfc888;
}

.nb-type {
  font-size: 0.62rem;
  opacity: 0.75;
}

/* 天象律历盘 */
.cosmo-badge {
  padding: 0.15rem 0.5rem;
  font-size: 0.75rem;
  border-radius: 3px;
  font-family: 'Songti SC', serif;
  font-weight: 500;
}

.cosmo-badge.wood { background: #e6f4ea; color: #137333; }
.cosmo-badge.fire { background: #fce8e6; color: #c5221f; }
.cosmo-badge.earth { background: #fef7e0; color: #b06000; }
.cosmo-badge.metal { background: #f1f3f4; color: #3c4043; }
.cosmo-badge.water { background: #e8f0fe; color: #1a73e8; }

.cosmo-pitch-banner {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  background: var(--theme-surface-alt, #f7f3ec);
  padding: 0.6rem 0.85rem;
  border-radius: 4px;
  margin-bottom: 0.75rem;
}

.cp-big-name {
  font-family: 'Songti SC', 'SimSun', serif;
  font-size: 1.4rem;
  font-weight: bold;
  color: var(--theme-accent, #8b1e1e);
}

.cp-detail {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-size: 0.78rem;
  color: #55483d;
}

.cp-freq.gu {
  color: #8b1e1e;
}

.cosmo-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.cg-cell {
  background: var(--theme-surface-alt, #faf7f2);
  padding: 0.4rem 0.6rem;
  border-radius: 3px;
  display: flex;
  flex-direction: column;
}

.cg-label {
  font-size: 0.7rem;
  color: #7d6f62;
}

.cg-val {
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--theme-text, #2c2520);
}

.cp-quote {
  font-family: 'Songti SC', serif;
  font-size: 0.78rem;
  line-height: 1.5;
  color: #5e5044;
  border-left: 2px solid var(--theme-accent, #8b1e1e);
  padding-left: 0.6rem;
  margin-top: 0.5rem;
}

.cp-quote-source {
  display: block;
  text-align: right;
  font-size: 0.72rem;
  color: #8b7969;
}

.bz-prose {
  font-family: 'Songti SC', serif;
  font-size: 0.82rem;
  line-height: 1.6;
  color: #4f4339;
  margin: 0;
}

/* 响应式适配 */
@media (max-width: 1080px) {
  .bz-workspace {
    grid-template-columns: 1fr;
  }
  .bells-row {
    overflow-x: auto;
    justify-content: flex-start;
    gap: 0.5rem;
    padding-bottom: 0.5rem;
  }
}

@media (max-width: 640px) {
  .bz-title {
    font-size: 1.25rem;
  }
  .bz-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .bz-tool-actions {
    justify-content: space-between;
  }
  .stand-plaque {
    font-size: 0.9rem;
    letter-spacing: 0.2em;
    padding: 0.2rem 0.8rem;
  }
  .strike-zone {
    width: 28px;
    height: 28px;
  }
}
</style>
