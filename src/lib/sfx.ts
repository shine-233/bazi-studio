/**
 * 物性音效合成器 (Acoustic Materiality Synthesizer)
 * 纯 Web Audio API 物理建模实时合成，零外部音频文件，零依赖。
 * 声音涵盖：青铜钱币相击、竹签筒摇晃摩擦、木制杯筊落地弹跳、大钟/颂钵长鸣、朱砂印章盖落。
 * 状态持久化于 localStorage ('bs-sound')。
 */

let ctx: AudioContext | null = null

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem('bs-sound') !== 'off'
  } catch {
    return true
  }
}

export function toggleSound(): boolean {
  const next = !isSoundOn()
  try {
    localStorage.setItem('bs-sound', next ? 'on' : 'off')
  } catch { /* noop */ }
  if (next) sfx.chime(880, 0.2, 0.04)
  return next
}

/** 微震触觉反馈 (Haptic tactile feedback) */
export function haptic(ms: number | number[] = 12): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms)
    }
  } catch { /* noop */ }
}

function ac(): AudioContext | null {
  if (!isSoundOn()) return null
  try {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!ctx) ctx = new AudioCtx()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** 铜钱撞击：青铜的高频非谐波共振簇与微小金属摩擦 */
function playCoinClash(vol = 0.07): void {
  const c = ac()
  if (!c) return

  // 模拟2-3枚钱币翻滚相撞的微小时间差 (0ms, 28ms, 52ms)
  const clashes = [0, 0.026, 0.052]
  clashes.forEach((delay, idx) => {
    const t0 = c.currentTime + delay
    const subVol = vol * (1 - idx * 0.28)

    // 金属高频共振分量 (青铜合金的典型非谐频比)
    const freqs = [2420 + Math.random() * 120, 3860 + Math.random() * 180, 5420 + Math.random() * 240, 7150]
    freqs.forEach((f, fi) => {
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f, t0)
      // 频率随震动极轻微下落
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, t0 + 0.07)

      const fVol = subVol * (0.05 / (fi + 1))
      gain.gain.setValueAtTime(fVol, t0)
      gain.gain.exponentialRampToValueAtTime(0.00001, t0 + 0.065 + fi * 0.015)

      osc.connect(gain).connect(c.destination)
      osc.start(t0)
      osc.stop(t0 + 0.1)
    })

    // 敲击瞬间的细微金属杂音
    const dur = 0.012
    const len = Math.floor(c.sampleRate * dur)
    const buf = c.createBuffer(1, len, c.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = c.createBufferSource()
    src.buffer = buf

    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 4200
    filter.Q.value = 4.0

    const nGain = c.createGain()
    nGain.gain.setValueAtTime(subVol * 0.35, t0)
    nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    src.connect(filter).connect(nGain).connect(c.destination)
    src.start(t0)
  })
}

/** 竹签筒摇动：多根竹签在筒内撞击摩擦的沙沙脆响 */
function playBambooRattle(intensity = 1): void {
  const c = ac()
  if (!c) return

  const count = Math.min(5, Math.max(2, Math.round(3 * intensity)))
  for (let i = 0; i < count; i++) {
    const delay = i * (0.022 + Math.random() * 0.028)
    const t0 = c.currentTime + delay

    // 竹身固有共鸣音 (木性空腔 600-1100Hz)
    const freq = 650 + Math.random() * 550
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, t0)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, t0 + 0.04)

    gain.gain.setValueAtTime(0.035 * intensity, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.038)
    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + 0.045)

    // 竹片相互擦挂的高频白噪冲激
    const dur = 0.025
    const len = Math.floor(c.sampleRate * dur)
    const buf = c.createBuffer(1, len, c.sampleRate)
    const data = buf.getChannelData(0)
    for (let j = 0; j < len; j++) data[j] = (Math.random() * 2 - 1) * (1 - j / len)
    const src = c.createBufferSource()
    src.buffer = buf

    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1600 + Math.random() * 900
    filter.Q.value = 2.5

    const nGain = c.createGain()
    nGain.gain.setValueAtTime(0.045 * intensity, t0)
    nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    src.connect(filter).connect(nGain).connect(c.destination)
    src.start(t0)
  }
}

/** 木杯筊落地：硬木掷地第一击 + 微小二次弹跳 */
function playWoodClack(vol = 0.08): void {
  const c = ac()
  if (!c) return

  // 主撞击与弹跳时间
  const impacts = [
    { delay: 0, v: vol, f: 190, clickF: 1100, dur: 0.08 },
    { delay: 0.048, v: vol * 0.42, f: 230, clickF: 1300, dur: 0.05 },
  ]

  impacts.forEach(({ delay, v, f, clickF, dur }) => {
    const t0 = c.currentTime + delay

    // 木质体感低音 (沉实厚重)
    const bodyOsc = c.createOscillator()
    const bodyGain = c.createGain()
    bodyOsc.type = 'triangle'
    bodyOsc.frequency.setValueAtTime(f, t0)
    bodyOsc.frequency.exponentialRampToValueAtTime(f * 0.55, t0 + dur)

    bodyGain.gain.setValueAtTime(v, t0)
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    bodyOsc.connect(bodyGain).connect(c.destination)
    bodyOsc.start(t0)
    bodyOsc.stop(t0 + dur + 0.01)

    // 边缘敲击瞬态高频
    const clickOsc = c.createOscillator()
    const clickGain = c.createGain()
    clickOsc.type = 'sine'
    clickOsc.frequency.setValueAtTime(clickF, t0)
    clickOsc.frequency.exponentialRampToValueAtTime(200, t0 + 0.025)

    clickGain.gain.setValueAtTime(v * 0.5, t0)
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.025)

    clickOsc.connect(clickGain).connect(c.destination)
    clickOsc.start(t0)
    clickOsc.stop(t0 + 0.03)
  })
}

/** 颂钵/禅钟鸣响：具有双耳拍频与纯净泛音的长衰减音 */
function playChime(freq = 280, dur = 2.0, vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 基频与带微小频差的同度音（产生沉静的自然拍频）
  const osc1 = c.createOscillator()
  const osc2 = c.createOscillator()
  const gain = c.createGain()

  osc1.type = 'sine'
  osc2.type = 'sine'
  osc1.frequency.setValueAtTime(freq, t0)
  osc2.frequency.setValueAtTime(freq + 1.2, t0) // 1.2Hz 自然低频波动

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015) // 极短的软起振
  gain.gain.exponentialRampToValueAtTime(0.00001, t0 + dur)

  osc1.connect(gain).connect(c.destination)
  osc2.connect(gain).connect(c.destination)
  osc1.start(t0)
  osc2.start(t0)
  osc1.stop(t0 + dur)
  osc2.stop(t0 + dur)

  // 金属泛音 1 (2.76倍频) 与 泛音 2 (5.4倍频)
  const overtone1 = c.createOscillator()
  const oGain1 = c.createGain()
  overtone1.type = 'sine'
  overtone1.frequency.setValueAtTime(freq * 2.76, t0)
  oGain1.gain.setValueAtTime(vol * 0.3, t0)
  oGain1.gain.exponentialRampToValueAtTime(0.00001, t0 + dur * 0.65)
  overtone1.connect(oGain1).connect(c.destination)
  overtone1.start(t0)
  overtone1.stop(t0 + dur * 0.7)
}

/** 朱砂盖印：实木/石印章按在宣纸毛毡上的沉稳噗印声 */
function playSealStamp(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 纸张纤维受压的低频空气阻尼感
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(110, t0)
  osc.frequency.exponentialRampToValueAtTime(36, t0 + 0.08)

  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + 0.1)

  // 极柔和的纸纤维微摩擦
  const dur = 0.035
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 450

  const nGain = c.createGain()
  nGain.gain.setValueAtTime(vol * 0.45, t0)
  nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(nGain).connect(c.destination)
  src.start(t0)
}

/** 宣纸轻翻声 */
function playPageFlip(vol = 0.032): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.06
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    // 缓起缓收的扫动包络
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(900, t0)
  filter.frequency.linearRampToValueAtTime(1800, t0 + dur)
  filter.Q.value = 1.2

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 玉片/轻音 */
function playJade(freq = 1046, vol = 0.035): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(freq, t0)
  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + 0.18)
}

/** 古琴五音（宫商角徵羽）物理建模：基频 + 泛音簇 + 丝弦轻微滑指衰减 */
function playPentatonic(tone: '宫' | '商' | '角' | '徵' | '羽' | string, vol = 0.06): void {
  const c = ac()
  if (!c) return

  // 对应正统五音声律 (C4, D4, E4, G4, A4)
  const freqs: Record<string, number> = {
    宫: 261.63, // 土
    商: 293.66, // 金
    角: 329.63, // 木
    徵: 392.00, // 火
    羽: 440.00, // 水
    gong: 261.63,
    shang: 293.66,
    jue: 329.63,
    zhi: 392.00,
    yu: 440.00,
    土: 261.63,
    金: 293.66,
    木: 329.63,
    火: 392.00,
    水: 440.00,
  }

  const base = freqs[tone] || 329.63
  const t0 = c.currentTime

  // 基频 + 2次泛音 + 3次泛音
  const harmonics = [
    { mult: 1, v: 1.0, decay: 1.3 },
    { mult: 2.002, v: 0.4, decay: 0.95 },
    { mult: 3.006, v: 0.16, decay: 0.65 },
    { mult: 4.01, v: 0.05, decay: 0.4 },
  ]

  harmonics.forEach(({ mult, v, decay }) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = mult === 1 ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(base * mult, t0)
    osc.frequency.exponentialRampToValueAtTime(base * mult * 0.998, t0 + decay)

    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.linearRampToValueAtTime(vol * v, t0 + 0.016)
    gain.gain.exponentialRampToValueAtTime(0.00001, t0 + decay)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + decay + 0.02)
  })
}

/**
 * 完整物性音效表：
 * 既提供专门的物理动作（coinClash、bambooRattle、woodClack、chime、sealStamp、pentatonic），
 * 又全面无损升级旧式 UI 触发接口（flip、ding、blip、pop、toggle、gong、tick、knock），
 * 确保全站每一个交互细节都沉浸在古典物性氛围中。
 */
export const sfx = {
  // === 物理建模合成 ===
  /** 铜钱相击 (六爻摇卦、金钱掷卜) */
  coinClash(vol = 0.07): void {
    playCoinClash(vol)
    haptic(10)
  },

  /** 竹签筒摇动摩擦 (抽签摇签) */
  bambooRattle(intensity = 1): void {
    playBambooRattle(intensity)
    haptic(6)
  },

  /** 木质杯筊落地弹跳 (掷筊) */
  woodClack(vol = 0.08): void {
    playWoodClack(vol)
    haptic(12)
  },

  /** 颂钵/晨钟清越鸣响 (解卦开盘、定乾坤) */
  chime(freq = 280, dur = 2.0, vol = 0.06): void { playChime(freq, dur, vol) },

  /** 朱砂盖印 (册页印记、落款) */
  sealStamp(vol = 0.08): void {
    playSealStamp(vol)
    haptic(22)
  },

  // === 经典接口物性化升级 ===
  /** 翻书折页 */
  flip(vol = 0.032): void { playPageFlip(vol) },

  /** 磬玉清脆 */
  ding(): void {
    playJade(880, 0.04)
    setTimeout(() => playJade(1320, 0.03), 80)
  },

  /** 细微墨滴 / 节点按压 */
  blip(): void { playJade(1174, 0.025) },

  /** 水滴入水 / 气泡 */
  pop(): void {
    const c = ac()
    if (!c) return
    const t0 = c.currentTime
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(320, t0)
    osc.frequency.exponentialRampToValueAtTime(680, t0 + 0.07)
    gain.gain.setValueAtTime(0.04, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07)
    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + 0.08)
  },

  /** 开关拨动 (木构机巧) */
  toggle(): void {
    playJade(587, 0.03)
  },

  /** 大磬大钟定乾坤 */
  gong(): void {
    playChime(216, 2.4, 0.075)
    haptic(28)
  },

  /** 尺规/微刻度指针轻跳 */
  tick(): void {
    const c = ac()
    if (!c) return
    const t0 = c.currentTime
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1400 + Math.random() * 400, t0)
    gain.gain.setValueAtTime(0.012, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.016)
    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + 0.02)
  },

  /** 轻叩木门 / 筊木轻碰 */
  knock(): void { playWoodClack(0.06) },

  /** 中国古乐五声音阶（宫、商、角、徵、羽，对应土金木火水五行本命音） */
  pentatonic(note: 'gong' | 'shang' | 'jiao' | 'jue' | 'zhi' | 'yu' | '宫' | '商' | '角' | '徵' | '羽' | '土' | '金' | '木' | '火' | '水' | string, vol = 0.06): void {
    playPentatonic(note, vol)
    haptic(8)
  },

  /** 案头提笔运笔 / 宣纸摩擦声 */
  brush(vol = 0.035): void { playBrushStroke(vol) },
  /** 围棋云子落榧木盘清脆击木声 */
  stoneClack(vol = 0.08): void { playStoneClack(vol) },
  /** 焚香化符 / 纸灰炭火细碎爆裂声 */
  fireCrackle(vol = 0.05): void { playFireCrackle(vol) },
  /** 道门敕符金石玄音大磬 / 铜钵双音长鸣 */
  incantation(vol = 0.08): void { playIncantation(vol) },
  /** 山泉注水入壶流体水声 */
  waterPour(vol = 0.05): void { playWaterPour(vol) },
  /** 文人浅啜热茶细润微响 */
  teaSip(vol = 0.04): void { playTeaSip(vol) },
  /** 清泉单滴入池清脆空谷水音 */
  waterDrop(vol = 0.04): void { playWaterDrop(vol) },
  /** 游鱼摆尾破水轻响 */
  fishSplash(vol = 0.05): void { playFishSplash(vol) },
  /** 战国曾侯乙青铜编钟物理双音敲击 (正鼓音 / 侧鼓音) */
  bronzeBell(freq: number, strikeType: 'sui' | 'gu' = 'sui', velocity = 1): void {
    playBronzeBell(freq, strikeType, velocity)
    haptic(strikeType === 'sui' ? 24 : 16)
  },
  /** 榫卯木作轴向推拉微摩擦声 */
  woodSlide(vol = 0.04): void { playWoodSlide(vol) },
  /** 榫卯咬合自锁到位清脆卡扣声 */
  woodSnap(vol = 0.08): void {
    playWoodSnap(vol)
    haptic(20)
  },
  /** 戏曲堂鼓（咚） */
  tanggu(vol = 0.08): void {
    playTanggu(vol)
    haptic(28)
  },
  /** 戏曲大锣（仓） */
  daluo(vol = 0.09): void {
    playDaluo(vol)
    haptic(24)
  },
  /** 戏曲小锣（台） */
  xiaoluo(vol = 0.06): void {
    playXiaoluo(vol)
    haptic(14)
  },
  /** 戏曲硬木梆子（笃） */
  bangzi(vol = 0.07): void {
    playBangzi(vol)
    haptic(12)
  },
  /** 戏曲小钹齐击（齐） */
  cymbals(vol = 0.07): void {
    playCymbals(vol)
    haptic(16)
  },
  /** 地动仪地气震波超低频地鸣轰鸣 */
  earthquakeRumble(vol = 0.08, dur = 1.4): void {
    playEarthquakeRumble(vol, dur)
    haptic(45)
  },
  /** 地动仪青铜牙机机关脱扣开释 */
  dragonTrip(vol = 0.08): void {
    playDragonTrip(vol)
    haptic(18)
  },
  /** 铜丸坠入青铜蟾蜍巨腹腔体爆鸣与回响 */
  toadCatchBall(vol = 0.1): void {
    playToadCatchBall(vol)
    haptic(32)
  },
  /** 罗盘天池精钢磁针高频微颤与玛瑙轴承微鸣 */
  needleBuzz(vol = 0.05): void {
    playNeedleBuzz(vol)
    haptic(10)
  },
  /** 徽州红椿木古罗盘转盘分金刻度棘齿紧凑木质微咔嗒声 */
  luopanClick(vol = 0.04): void {
    playLuopanClick(vol)
    haptic(8)
  },
  /** 天心十道红色蚕丝线紧绷拨动回弹微响 */
  silkCordSnap(vol = 0.06): void {
    playSilkCordSnap(vol)
    haptic(14)
  },
  /** 宋瓷官窑冰裂开片高频清脆玉音微裂 (Ping!) */
  glazeCrack(vol = 0.05): void {
    playGlazeCrack(vol)
    haptic(8)
  },
  /** 案头扣瓷辨声（胎体高Q值致密纯净金石清磬回响） */
  ceramicTap(pitchMult = 1, vol = 0.08): void {
    playCeramicTap(pitchMult, vol)
    haptic(18)
  },
  /** 西汉古青铜透光镜敲击金石长鸣与双耳微拍频 */
  mirrorChime(vol = 0.07): void {
    playMirrorChime(vol)
    haptic(16)
  },
  /** 熟鹿皮磨镜药擦拭青铜微摩擦吱声 */
  leatherRub(vol = 0.04): void {
    playLeatherRub(vol)
    haptic(8)
  },
  /** 光学微曲率焦散精准对焦共振音 */
  opticalFocus(vol = 0.06): void {
    playOpticalFocus(vol)
    haptic(22)
  },
  /** 走马灯热气流风轮叶片旋转轻风微鸣 */
  turbineWhir(speed = 1, vol = 0.04): void {
    playTurbineWhir(speed, vol)
  },
  /** 青铜烛剪剪烛芯脆响与火星微爆 */
  scissorSnip(vol = 0.06): void {
    playScissorSnip(vol)
    haptic(14)
  },
  /** 古代十二律管吹奏音（空气柱共振与竹腔泛音） */
  pitchPipe(freq = 261.63, vol = 0.08): void {
    playPitchPipe(freq, vol)
    haptic(18)
  },
  /** 律管吹灰气流喷吐轻息微声 */
  ashPuff(vol = 0.05): void {
    playAshPuff(vol)
    haptic(10)
  },
  /** 三分损益狼音拍频（古代五度生律不闭环刺耳拍频） */
  wolfBeating(freq = 261.63, vol = 0.07): void {
    playWolfBeating(freq, vol)
    haptic(24)
  },
  /** 龙泉青瓷水盂水波微泛与水珠滑落 */
  waterRipple(vol = 0.04): void {
    playWaterRipple(vol)
    haptic(6)
  },
  /** 汉代天然磁石勺青铜盘滑移摩擦 */
  spoonSpin(speed = 1, vol = 0.05): void {
    playSpoonSpin(speed, vol)
  },
  /** 强磁吸附与磁畴归正清脆卡哒瞬态 */
  magnetSnap(vol = 0.06): void {
    playMagnetSnap(vol)
    haptic(16)
  },
  /** 双手搓摩青铜洗把手摩擦金属啸鸣（stick-slip 自激振荡） */
  bronzeRub(speed = 1, vol = 0.05): void {
    playBronzeRub(speed, vol)
    haptic(speed > 1.2 ? [8, 12] : 6)
  },
  /** 青铜龙洗四龙喷水自激共振龙吟金石长鸣 */
  dragonResonance(energy = 0.5, pitchMult = 1, vol = 0.08): void {
    playDragonResonance(energy, pitchMult, vol)
    haptic(energy > 0.7 ? [12, 18, 12] : 10)
  },
  /** 单颗喷涌水珠坠落水面微水花水滴声 */
  waterDropletSplash(vol = 0.05): void {
    playWaterDropletSplash(vol)
  },
  /** 激水如沸四龙飞瀑喷涌复合水花轰鸣 */
  waterFountainGush(vol = 0.07): void {
    playWaterFountainGush(vol)
    haptic(22)
  },
  /** 竹矢破空激射呼啸声 */
  arrowWhoosh(speed = 1, vol = 0.06): void {
    playArrowWhoosh(speed, vol)
  },
  /** 箭矢撞击投壶青铜壶口/双耳铿然高频脆响 */
  potRimClang(force = 1, vol = 0.08): void {
    playPotRimClang(force, vol)
    haptic(14)
  },
  /** 箭矢正入投壶深沉落底木金撞击声 */
  potBottomThud(force = 1, vol = 0.09): void {
    playPotBottomThud(force, vol)
    haptic(26)
  },
  /** 宴席宾客欢呼赞叹与金磬彩乐 */
  applauseCheer(level = 1, vol = 0.08): void {
    playApplauseCheer(level, vol)
    haptic([16, 24, 32])
  },
  /** 莲花刻漏渴乌金针水滴空灵单滴声 */
  clepsydraDrop(pitchMult = 1, vol = 0.05): void {
    playClepsydraDrop(pitchMult, vol)
    haptic(6)
  },
  /** 渴乌铜管虹吸引流微水泡声 */
  clepsydraSiphonGurgle(vol = 0.04): void {
    playClepsydraSiphonGurgle(vol)
  },
  /** 莲花漏时辰轮转司辰击磬长鸣 */
  clepsydraHourBell(vol = 0.08): void {
    playClepsydraHourBell(vol)
    haptic([18, 30])
  },
  /** 古代青铜与硬木齿轮齿牙咬合清脆咔嗒声 */
  gearClick(pitchMult = 1, vol = 0.05): void {
    playGearClick(pitchMult, vol)
    haptic(6)
  },
  /** 记里鼓车一里木人击鼓：厚重牛皮战鼓沉闷打击 */
  cartDrumBeat(vol = 0.08): void {
    playCartDrumBeat(vol)
    haptic(22)
  },
  /** 记里鼓车十里木人击镯：上层青铜金镯清越长鸣 */
  cartBellChime(vol = 0.07): void {
    playCartBellChime(vol)
    haptic([16, 24])
  },
  /** 双轮古车在石板路面行进的木轴辘辘声 */
  woodenWheelRoll(vol = 0.04): void {
    playWoodenWheelRoll(vol)
  },
  /** 指南车差动齿轮箱高速差速旋转声 */
  differentialGearSpin(speed = 1, vol = 0.04): void {
    playDifferentialGearSpin(speed, vol)
    haptic(8)
  },
  /** 九连环铜环在铁剑上轴向滑移微金属摩擦 */
  ringSlide(vol = 0.04): void {
    playRingSlide(vol)
  },
  /** 铜环碰击铁剑或相邻铜环清脆高频叮当金石声 */
  ringChime(freq = 1400, vol = 0.06): void {
    playRingChime(freq, vol)
    haptic(8)
  },
  /** 铜环脱开或下落到底梁的沉着落木声 */
  ringDropThud(vol = 0.05): void {
    playRingDropThud(vol)
    haptic(14)
  },
  /** 九连环全环解开通关庆贺五音彩钟合鸣 */
  puzzleSolveChime(vol = 0.08): void {
    playPuzzleSolveChime(vol)
    haptic([20, 40, 60])
  },
  /** 八阵图三通战鼓连击 */
  warDrums(vol = 0.08): void {
    playWarDrums(vol)
    haptic([18, 28, 40])
  },
  /** 千军战骑铁蹄踏石微物理马蹄声 */
  horseHooves(vol = 0.05): void {
    playHorseHooves(vol)
  },
  /** 飞沙走石狂风穿石啸鸣 */
  sandWindWhoosh(vol = 0.06): void {
    playSandWindWhoosh(vol)
  },
  /** 短兵相接戈矛青铜交击声 */
  weaponClash(vol = 0.07): void {
    playWeaponClash(vol)
    haptic(16)
  },
  /** 巨石落地尘土飞扬沉重震击声 */
  stoneThud(vol = 0.07): void {
    playStoneThud(vol)
    haptic(24)
  },
  /** 华容道黄花梨木块在木槽中滑移的摩擦音 */
  woodBlockSlide(vol = 0.04): void {
    playWoodBlockSlide(vol)
  },
  /** 华容道木块落槽碰击四周榫卯边框的沉实笃笃声 */
  woodBlockThud(vol = 0.07): void {
    playWoodBlockThud(vol)
    haptic(14)
  },
  /** 华容道曹操脱险破关通关庆贺金石合鸣 */
  puzzleVictoryChime(vol = 0.09): void {
    playPuzzleVictoryChime(vol)
    haptic([20, 35, 60])
  },
  /** 刘徽割圆术每次加倍割分边长时的空灵墨线切分泛音 */
  chordSliceSound(pitchMult = 1, vol = 0.06): void {
    playChordSliceSound(pitchMult, vol)
    haptic(10)
  },
  /** 祖冲之圆周率密率铜天平摆动摩擦与平衡微钟鸣 */
  balanceBeamTilt(vol = 0.05): void {
    playBalanceBeamTilt(vol)
    haptic(8)
  },
  /** 硬件触感微震反馈 */
  haptic(ms: number | number[] = 12): void { haptic(ms) },
}

/** 围棋云子落榧木盘脆响：极短促石面高频瞬态击打 + 榧木盘腔深沉空谷回震 */
function playStoneClack(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 1. 云子玉石硬质接触高频瞬态
  const oscStone = c.createOscillator()
  const gainStone = c.createGain()
  oscStone.type = 'triangle'
  oscStone.frequency.setValueAtTime(2400 + Math.random() * 200, t0)
  oscStone.frequency.exponentialRampToValueAtTime(1200, t0 + 0.016)
  gainStone.gain.setValueAtTime(vol * 1.2, t0)
  gainStone.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.018)
  oscStone.connect(gainStone).connect(c.destination)
  oscStone.start(t0)
  oscStone.stop(t0 + 0.02)

  // 2. 厚实木盘中低频空腔共振
  const oscWood = c.createOscillator()
  const gainWood = c.createGain()
  oscWood.type = 'sine'
  oscWood.frequency.setValueAtTime(260 + Math.random() * 20, t0)
  oscWood.frequency.exponentialRampToValueAtTime(140, t0 + 0.065)
  gainWood.gain.setValueAtTime(vol * 0.9, t0)
  gainWood.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07)
  oscWood.connect(gainWood).connect(c.destination)
  oscWood.start(t0)
  oscWood.stop(t0 + 0.075)
}

/** 毛笔触纸运笔声：软毫划过生宣纸的沙沙微响与润墨感 */
function playBrushStroke(vol = 0.035): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.08 + Math.random() * 0.04
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  let b0 = 0
  let b1 = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.96 * b0 + white * 0.04
    b1 = 0.88 * b1 + white * 0.12
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (b0 + b1 * 0.5) * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1600 + Math.random() * 400, t0)
  filter.Q.value = 2.2

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 纸灰化符炭火微碎爆裂声：多段细微高频白噪脉冲 + 极轻微空气低频抽吸 */
function playFireCrackle(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const crackleCount = 4 + Math.floor(Math.random() * 3)
  for (let i = 0; i < crackleCount; i++) {
    const delay = i * (0.04 + Math.random() * 0.06)
    const t0 = c.currentTime + delay
    const dur = 0.012 + Math.random() * 0.018
    const len = Math.floor(c.sampleRate * dur)
    const buf = c.createBuffer(1, len, c.sampleRate)
    const data = buf.getChannelData(0)
    for (let j = 0; j < len; j++) {
      data[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 2)
    }
    const src = c.createBufferSource()
    src.buffer = buf

    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(2400 + Math.random() * 2600, t0)
    filter.Q.value = 3.5

    const gain = c.createGain()
    const subVol = vol * (0.4 + Math.random() * 0.6)
    gain.gain.setValueAtTime(subVol, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    src.connect(filter).connect(gain).connect(c.destination)
    src.start(t0)
  }
}

/** 道门金石大磬 / 铜钵双音长鸣：低频基频与金石和声长达 2.2 秒谐和悠远衰减 */
function playIncantation(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 2.2

  // 1. 基音（道家金石 174.61Hz F3）
  const osc1 = c.createOscillator()
  const gain1 = c.createGain()
  osc1.type = 'sine'
  osc1.frequency.setValueAtTime(174.61, t0)
  // 微小 LFO 颤音
  osc1.frequency.exponentialRampToValueAtTime(174.0, t0 + dur)
  gain1.gain.setValueAtTime(vol * 0.9, t0)
  gain1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  // 2. 五度谐和泛音（523.83Hz C5）
  const osc2 = c.createOscillator()
  const gain2 = c.createGain()
  osc2.type = 'sine'
  osc2.frequency.setValueAtTime(523.83, t0)
  gain2.gain.setValueAtTime(vol * 0.5, t0)
  gain2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.75)

  // 3. 敲击金属瞬态
  const oscTap = c.createOscillator()
  const gainTap = c.createGain()
  oscTap.type = 'triangle'
  oscTap.frequency.setValueAtTime(1200, t0)
  gainTap.gain.setValueAtTime(vol * 0.4, t0)
  gainTap.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02)

  osc1.connect(gain1).connect(c.destination)
  osc2.connect(gain2).connect(c.destination)
  oscTap.connect(gainTap).connect(c.destination)

  osc1.start(t0)
  osc1.stop(t0 + dur)
  osc2.start(t0)
  osc2.stop(t0 + dur)
  oscTap.start(t0)
  oscTap.stop(t0 + 0.03)
}

/** 山泉注水流体声：粉红噪声带通空腔共鸣 + 微小随机气泡音 */
function playWaterPour(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.45

  // 1. 连续流体冲激噪声
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  let b0 = 0
  let b1 = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.94 * b0 + white * 0.06
    b1 = 0.88 * b1 + white * 0.12
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (b0 + b1) * 0.5 * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(950, t0)
  filter.frequency.exponentialRampToValueAtTime(1400, t0 + dur)
  filter.Q.value = 3.0

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * 1.2, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)

  // 2. 2-3 个清脆上升气泡小音
  for (let i = 0; i < 3; i++) {
    const bDelay = 0.08 + i * 0.12 + Math.random() * 0.04
    const bt = t0 + bDelay
    const bOsc = c.createOscillator()
    const bGain = c.createGain()
    bOsc.type = 'sine'
    const startF = 450 + Math.random() * 150
    bOsc.frequency.setValueAtTime(startF, bt)
    bOsc.frequency.exponentialRampToValueAtTime(startF * 1.8, bt + 0.04)

    bGain.gain.setValueAtTime(vol * 0.4, bt)
    bGain.gain.exponentialRampToValueAtTime(0.0001, bt + 0.045)

    bOsc.connect(bGain).connect(c.destination)
    bOsc.start(bt)
    bOsc.stop(bt + 0.05)
  }
}

/** 文人品茶浅啜声：细腻唇齿空气带走微温水汽与建盏轻触 */
function playTeaSip(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.2

  // 啜饮气流微噪
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * Math.pow(env, 1.5)
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(2200, t0)
  filter.frequency.exponentialRampToValueAtTime(1600, t0 + dur)
  filter.Q.value = 2.5

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * 0.8, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)

  // 建盏瓷沿微碰
  const oscTap = c.createOscillator()
  const gainTap = c.createGain()
  oscTap.type = 'triangle'
  oscTap.frequency.setValueAtTime(1760, t0)
  gainTap.gain.setValueAtTime(vol * 0.35, t0)
  gainTap.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02)

  oscTap.connect(gainTap).connect(c.destination)
  oscTap.start(t0)
  oscTap.stop(t0 + 0.025)
}

/** 清泉水滴落池清脆水音：高频正弦上扬短促共鸣 */
function playWaterDrop(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.12

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(1180, t0)
  osc.frequency.exponentialRampToValueAtTime(1860, t0 + 0.032)
  osc.frequency.exponentialRampToValueAtTime(1600, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.3, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur)
}

/** 游鱼摆尾拨水轻响：中低频流体轻拍与水流尾音 */
function playFishSplash(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.09

  // 水拍低音
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(220, t0)
  osc.frequency.exponentialRampToValueAtTime(80, t0 + dur)

  gain.gain.setValueAtTime(vol * 0.9, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur)

  // 溅起微细水花噪声
  const len = Math.floor(c.sampleRate * 0.04)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(1200, t0)
  filter.Q.value = 2.0

  const nGain = c.createGain()
  nGain.gain.setValueAtTime(vol * 0.4, t0)
  nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04)

  src.connect(filter).connect(nGain).connect(c.destination)
  src.start(t0)
}

/**
 * 战国曾侯乙青铜编钟物理双音频谱合成
 * @param freq 正鼓基频 (Hz)，例如黄钟 261.63Hz
 * @param strikeType 'sui' (正鼓音，中心击打) | 'gu' (侧鼓音，侧翼45度击打，产生小三度至大三度正交频移)
 * @param velocity 击打力度 (0.2 ~ 2.0)
 */
function playBronzeBell(freq: number, strikeType: 'sui' | 'gu' = 'sui', velocity = 1): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const vel = Math.max(0.2, Math.min(2.0, velocity))

  // 侧鼓音频率比：约 1.20 倍（小三度关系，曾侯乙编钟测量标准模式）
  const actualFreq = strikeType === 'gu' ? freq * 1.20 : freq
  // 持续衰减时间：低频甬钟可长达 3.2s，高频钮钟约 1.4s - 2.0s
  const decay = Math.max(1.3, Math.min(3.4, 580 / Math.sqrt(actualFreq)))

  // 1. 敲击瞬态木槌微冲激 (Impact Click)
  const clickDur = 0.016
  const clickLen = Math.floor(c.sampleRate * clickDur)
  const clickBuf = c.createBuffer(1, clickLen, c.sampleRate)
  const clickData = clickBuf.getChannelData(0)
  for (let i = 0; i < clickLen; i++) {
    clickData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / clickLen, 3)
  }
  const clickSrc = c.createBufferSource()
  clickSrc.buffer = clickBuf
  const clickFilter = c.createBiquadFilter()
  clickFilter.type = 'bandpass'
  clickFilter.frequency.setValueAtTime(strikeType === 'sui' ? 2400 : 3200, t0)
  clickFilter.Q.value = 3.2
  const clickGain = c.createGain()
  clickGain.gain.setValueAtTime(0.09 * vel, t0)
  clickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + clickDur)
  clickSrc.connect(clickFilter).connect(clickGain).connect(c.destination)
  clickSrc.start(t0)
  clickSrc.stop(t0 + clickDur + 0.01)

  // 2. 青铜非谐波 Bessel 振动模簇 (Bessel Modal Ratios for Ancient Chinese Bells)
  const modes = [
    { ratio: 1.0, gain: 1.0, tau: decay },
    { ratio: strikeType === 'gu' ? 0.833 : 1.25, gain: 0.45, tau: decay * 0.75 },
    { ratio: 2.0, gain: 0.35, tau: decay * 0.5 },
    { ratio: 2.76, gain: 0.22, tau: decay * 0.35 },
    { ratio: 3.25, gain: 0.15, tau: decay * 0.25 },
    { ratio: 4.4, gain: 0.08, tau: decay * 0.15 },
  ]

  // 微小拍频 (Warble / Beating) 模拟古代铜锡合金自然不对称性
  const beatDelta = 1.15

  modes.forEach((m) => {
    const f = actualFreq * m.ratio
    if (f > 18000) return

    // 主振荡器
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f, t0)

    const baseVol = 0.065 * vel * m.gain
    gain.gain.setValueAtTime(baseVol, t0)
    gain.gain.exponentialRampToValueAtTime(0.00001, t0 + m.tau)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + m.tau + 0.05)

    // 针对基频模式叠加微小双峰拍频
    if (m.ratio === 1.0) {
      const oscBeat = c.createOscillator()
      const gainBeat = c.createGain()
      oscBeat.type = 'sine'
      oscBeat.frequency.setValueAtTime(f + beatDelta, t0)
      gainBeat.gain.setValueAtTime(baseVol * 0.55, t0)
      gainBeat.gain.exponentialRampToValueAtTime(0.00001, t0 + m.tau)
      oscBeat.connect(gainBeat).connect(c.destination)
      oscBeat.start(t0)
      oscBeat.stop(t0 + m.tau + 0.05)
    }
  })
}

/** 木作推拉滑动微摩擦声：木纹微粉噪 + 空腔共鸣 */
function playWoodSlide(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.16

  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(850, t0)
  filter.frequency.exponentialRampToValueAtTime(1250, t0 + dur)
  filter.Q.value = 3.5

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * 0.9, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 榫卯扣紧自锁清脆咬合声：硬木短瞬态双撞击 + 空腔卡榫收束 */
function playWoodSnap(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.055

  // 1. 榫头到位撞击
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(580, t0)
  osc.frequency.exponentialRampToValueAtTime(140, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.3, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)

  // 2. 闭锁微咔哒
  const oscClick = c.createOscillator()
  const gainClick = c.createGain()
  oscClick.type = 'sine'
  oscClick.frequency.setValueAtTime(2200, t0 + 0.006)
  oscClick.frequency.exponentialRampToValueAtTime(450, t0 + 0.024)

  gainClick.gain.setValueAtTime(vol * 0.7, t0 + 0.006)
  gainClick.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.025)

  oscClick.connect(gainClick).connect(c.destination)
  oscClick.start(t0 + 0.006)
  oscClick.stop(t0 + 0.03)
}

/** 戏曲堂鼓：深沉牛皮鼓面撞击 + 腔体低频下潜与松弛共振 */
function playTanggu(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.32

  // 1. 鼓皮基频下潜 (155Hz -> 45Hz)
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(155, t0)
  osc.frequency.exponentialRampToValueAtTime(62, t0 + 0.08)
  osc.frequency.exponentialRampToValueAtTime(45, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.5, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)

  // 2. 鼓槌触击瞬态
  const oscClick = c.createOscillator()
  const gainClick = c.createGain()
  oscClick.type = 'triangle'
  oscClick.frequency.setValueAtTime(480, t0)
  oscClick.frequency.exponentialRampToValueAtTime(80, t0 + 0.02)
  gainClick.gain.setValueAtTime(vol * 0.8, t0)
  gainClick.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02)
  oscClick.connect(gainClick).connect(c.destination)
  oscClick.start(t0)
  oscClick.stop(t0 + 0.025)
}

/** 戏曲大锣：高能青铜撞击 + 显著滑音特征（敲后音调迅速上扬回落）+ 丰富高频泛音 */
function playDaluo(vol = 0.09): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.85

  // 大锣特有的音高滑移
  const freqs = [320, 485, 780, 1180]
  freqs.forEach((f, idx) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f, t0)
    osc.frequency.exponentialRampToValueAtTime(f * 0.78, t0 + 0.12)
    osc.frequency.exponentialRampToValueAtTime(f * 0.74, t0 + dur)

    const subVol = vol * (0.8 / (idx + 1))
    gain.gain.setValueAtTime(subVol, t0)
    gain.gain.exponentialRampToValueAtTime(0.00001, t0 + dur * (1 - idx * 0.15))

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  })

  // 擦挂高频金属噪
  const noiseDur = 0.03
  const len = Math.floor(c.sampleRate * noiseDur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(3600, t0)
  filter.Q.value = 2.5
  const nGain = c.createGain()
  nGain.gain.setValueAtTime(vol * 0.6, t0)
  nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + noiseDur)
  src.connect(filter).connect(nGain).connect(c.destination)
  src.start(t0)
}

/** 戏曲小锣：高亢清亮上扬音（“台”~ 740Hz -> 920Hz） */
function playXiaoluo(vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.45

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(740, t0)
  osc.frequency.exponentialRampToValueAtTime(920, t0 + 0.08)
  osc.frequency.exponentialRampToValueAtTime(890, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.2, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}

/** 戏曲硬木梆子：极度脆硬短促单点木击（“笃”） */
function playBangzi(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.028

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1450, t0)
  osc.frequency.exponentialRampToValueAtTime(650, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.4, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.005)
}

/** 戏曲小钹齐击：两枚铜钹相互击擦爆发出清脆金石泛音（“齐”） */
function playCymbals(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.35

  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8)
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.setValueAtTime(4500, t0)

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * 1.1, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 地动仪地气震波超低频地鸣轰鸣 */
function playEarthquakeRumble(vol = 0.08, dur = 1.4): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 1. 低频布朗噪音
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  let lastOut = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    lastOut = (lastOut + 0.02 * white) / 1.02
    data[i] = lastOut * 3.5 * Math.sin(Math.PI * (i / len))
  }
  const noiseSrc = c.createBufferSource()
  noiseSrc.buffer = buf

  const lowpass = c.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.setValueAtTime(55, t0)
  lowpass.Q.setValueAtTime(4.0, t0)

  const noiseGain = c.createGain()
  noiseGain.gain.setValueAtTime(0.001, t0)
  noiseGain.gain.linearRampToValueAtTime(vol * 1.5, t0 + 0.25)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  noiseSrc.connect(lowpass).connect(noiseGain).connect(c.destination)
  noiseSrc.start(t0)

  // 2. 超低频次声波（32Hz-45Hz）
  const osc = c.createOscillator()
  const oscGain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(32, t0)
  osc.frequency.linearRampToValueAtTime(42, t0 + 0.3)
  osc.frequency.exponentialRampToValueAtTime(26, t0 + dur)

  oscGain.gain.setValueAtTime(0.001, t0)
  oscGain.gain.linearRampToValueAtTime(vol * 0.9, t0 + 0.2)
  oscGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(oscGain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** 地动仪青铜牙机机关脱扣开释 */
function playDragonTrip(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1800, t0)
  osc.frequency.exponentialRampToValueAtTime(380, t0 + 0.05)

  gain.gain.setValueAtTime(vol * 1.2, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + 0.07)

  const osc2 = c.createOscillator()
  const gain2 = c.createGain()
  osc2.type = 'square'
  osc2.frequency.setValueAtTime(3200, t0 + 0.01)
  osc2.frequency.exponentialRampToValueAtTime(950, t0 + 0.04)

  gain2.gain.setValueAtTime(vol * 0.5, t0 + 0.01)
  gain2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05)

  osc2.connect(gain2).connect(c.destination)
  osc2.start(t0 + 0.01)
  osc2.stop(t0 + 0.06)
}

/** 铜丸坠入青铜蟾蜍巨腹腔体爆鸣与回响 (CLANG!) */
function playToadCatchBall(vol = 0.1): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 金属撞击突波
  const impactLen = Math.floor(c.sampleRate * 0.04)
  const impactBuf = c.createBuffer(1, impactLen, c.sampleRate)
  const iData = impactBuf.getChannelData(0)
  for (let i = 0; i < impactLen; i++) {
    iData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / impactLen, 2)
  }
  const iSrc = c.createBufferSource()
  iSrc.buffer = impactBuf
  const iGain = c.createGain()
  iGain.gain.setValueAtTime(vol * 1.4, t0)
  iGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.04)
  iSrc.connect(iGain).connect(c.destination)
  iSrc.start(t0)

  // 青铜腹腔泛音 (680Hz, 1240Hz, 2150Hz, 3880Hz)
  const partials = [
    { f: 680, dur: 0.9, g: 0.8 },
    { f: 1240, dur: 0.65, g: 0.55 },
    { f: 2150, dur: 0.4, g: 0.35 },
    { f: 3880, dur: 0.25, g: 0.2 },
  ]
  for (const p of partials) {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(p.f + (Math.random() * 8 - 4), t0)
    gain.gain.setValueAtTime(vol * p.g, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + p.dur)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + p.dur + 0.02)
  }
}

/** 罗盘天池精钢磁针受磁力偏转极速微振 */
function playNeedleBuzz(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.08

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(2200, t0)
  osc.frequency.linearRampToValueAtTime(1400, t0 + dur)

  gain.gain.setValueAtTime(vol * 0.9, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}

/** 徽州红椿木古罗盘转盘分金刻度棘齿紧凑木质微咔嗒声 */
function playLuopanClick(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.02

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(950 + Math.random() * 200, t0)
  osc.frequency.exponentialRampToValueAtTime(400, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.3, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.005)
}

/** 天心十道红色蚕丝线紧绷拨动回弹微响 */
function playSilkCordSnap(vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.12

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(580, t0)
  osc.frequency.exponentialRampToValueAtTime(220, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.2, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}

/** 宋瓷官窑冰裂开片极高频清脆微晶断裂声 (Ping!) */
function playGlazeCrack(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.08 + Math.random() * 0.06

  const baseFreq = 3400 + Math.random() * 1400

  // 1. 超高频微裂谐波
  const osc1 = c.createOscillator()
  const gain1 = c.createGain()
  osc1.type = 'sine'
  osc1.frequency.setValueAtTime(baseFreq, t0)
  osc1.frequency.exponentialRampToValueAtTime(baseFreq * 0.98, t0 + dur)

  gain1.gain.setValueAtTime(vol * 1.5, t0)
  gain1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc1.connect(gain1).connect(c.destination)
  osc1.start(t0)
  osc1.stop(t0 + dur + 0.01)

  // 2. 泛音晶体微震
  const osc2 = c.createOscillator()
  const gain2 = c.createGain()
  osc2.type = 'triangle'
  osc2.frequency.setValueAtTime(baseFreq * 1.85, t0)
  gain2.gain.setValueAtTime(vol * 0.4, t0)
  gain2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.6)

  osc2.connect(gain2).connect(c.destination)
  osc2.start(t0)
  osc2.stop(t0 + dur * 0.6 + 0.01)
}

/** 案头扣瓷辨声（胎体高Q值致密纯净金石清磬长回响） */
function playCeramicTap(pitchMult = 1, vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 1.4

  const f0 = 1046 * pitchMult

  // 瞬态敲击冲击
  const clickLen = Math.floor(c.sampleRate * 0.008)
  const clickBuf = c.createBuffer(1, clickLen, c.sampleRate)
  const cData = clickBuf.getChannelData(0)
  for (let i = 0; i < clickLen; i++) cData[i] = (Math.random() * 2 - 1) * (1 - i / clickLen)
  const cSrc = c.createBufferSource()
  cSrc.buffer = clickBuf
  const cGain = c.createGain()
  cGain.gain.setValueAtTime(vol * 1.1, t0)
  cGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.008)
  cSrc.connect(cGain).connect(c.destination)
  cSrc.start(t0)

  // 瓷器谐振泛音分量 (致密玻化瓷胎具有类似石磬的高频非谐泛音)
  const partials = [
    { ratio: 1.0, gain: 1.0, decay: dur },
    { ratio: 2.76, gain: 0.45, decay: dur * 0.75 },
    { ratio: 5.4, gain: 0.18, decay: dur * 0.4 },
    { ratio: 8.9, gain: 0.08, decay: dur * 0.2 },
  ]

  for (const p of partials) {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f0 * p.ratio, t0)

    gain.gain.setValueAtTime(vol * p.gain, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + p.decay)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + p.decay + 0.02)
  }
}

/** 西汉高锡青铜透光镜敲击声（纯净玉音基频、双耳微拍频与超长共振尾音） */
function playMirrorChime(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 2.4

  const f0 = 1760 // A6

  // 1. 细微金属敲击瞬态冲激
  const clickLen = Math.floor(c.sampleRate * 0.006)
  const clickBuf = c.createBuffer(1, clickLen, c.sampleRate)
  const cData = clickBuf.getChannelData(0)
  for (let i = 0; i < clickLen; i++) cData[i] = (Math.random() * 2 - 1) * (1 - i / clickLen)
  const cSrc = c.createBufferSource()
  cSrc.buffer = clickBuf
  const cGain = c.createGain()
  cGain.gain.setValueAtTime(vol * 0.9, t0)
  cGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.006)
  cSrc.connect(cGain).connect(c.destination)
  cSrc.start(t0)

  // 2. 双峰基频微拍频（2.5Hz 慢拍频，表达两千年前古镜不对称铸造晶体微震）
  const beats = [
    { freq: f0, gain: 0.9, decay: dur },
    { freq: f0 + 2.4, gain: 0.8, decay: dur },
    { freq: f0 * 2.18, gain: 0.35, decay: dur * 0.6 },
    { freq: f0 * 3.48, gain: 0.16, decay: dur * 0.35 },
    { freq: f0 * 5.2, gain: 0.06, decay: dur * 0.2 },
  ]

  for (const b of beats) {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(b.freq, t0)
    gain.gain.setValueAtTime(vol * b.gain, t0)
    gain.gain.exponentialRampToValueAtTime(0.00001, t0 + b.decay)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + b.decay + 0.02)
  }
}

/** 熟鹿皮磨镜药擦拭青铜微摩擦吱声（带通滤波微粉噪 + 弹性短促摩擦） */
function playLeatherRub(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.09 + Math.random() * 0.04

  // 摩擦粉红噪声
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  const centerF = 2100 + Math.random() * 600
  filter.frequency.setValueAtTime(centerF, t0)
  filter.frequency.exponentialRampToValueAtTime(centerF * 1.3, t0 + dur)
  filter.Q.value = 4.2

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * 1.4, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)

  // 伴随极微弱的皮革挤压微谐波（吱声）
  const osc = c.createOscillator()
  const oGain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(820 + Math.random() * 200, t0)
  osc.frequency.exponentialRampToValueAtTime(1400, t0 + dur * 0.7)
  oGain.gain.setValueAtTime(vol * 0.35, t0)
  oGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.7)
  osc.connect(oGain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur * 0.7 + 0.01)
}

/** 光学微曲率焦散精准对焦共振音（空灵五度向上滑跃扫频 + 纯净泛音） */
function playOpticalFocus(vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 1.6

  // 基准音滑音 (D5 -> D6)
  const osc1 = c.createOscillator()
  const gain1 = c.createGain()
  osc1.type = 'sine'
  osc1.frequency.setValueAtTime(587.33, t0)
  osc1.frequency.exponentialRampToValueAtTime(1174.66, t0 + 0.35)

  gain1.gain.setValueAtTime(0.0001, t0)
  gain1.gain.linearRampToValueAtTime(vol * 1.2, t0 + 0.35)
  gain1.gain.exponentialRampToValueAtTime(0.00001, t0 + dur)

  osc1.connect(gain1).connect(c.destination)
  osc1.start(t0)
  osc1.stop(t0 + dur + 0.02)

  // 高度共振泛音 (A6)
  const osc2 = c.createOscillator()
  const gain2 = c.createGain()
  osc2.type = 'sine'
  osc2.frequency.setValueAtTime(1760, t0 + 0.3)
  gain2.gain.setValueAtTime(0.0001, t0 + 0.3)
  gain2.gain.linearRampToValueAtTime(vol * 0.6, t0 + 0.45)
  gain2.gain.exponentialRampToValueAtTime(0.00001, t0 + dur)

  osc2.connect(gain2).connect(c.destination)
  osc2.start(t0 + 0.3)
  osc2.stop(t0 + dur + 0.02)
}

/** 走马灯热气流风轮叶片旋转轻风微鸣（低频涡流掠风声与微小阻尼） */
function playTurbineWhir(speed = 1, vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.12

  const clampedSpeed = Math.max(0.2, Math.min(3.0, speed))
  const f0 = 120 + clampedSpeed * 80

  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(f0, t0)
  filter.Q.value = 2.8

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * 0.8 * Math.min(1.5, clampedSpeed), t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 青铜烛剪剪烛芯脆响（双金属刃片咬合瞬态 + 微小火星噼啪） */
function playScissorSnip(vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.045

  // 1. 金属双刃剪切瞬态敲击
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(2850, t0)
  osc.frequency.exponentialRampToValueAtTime(1600, t0 + dur)
  gain.gain.setValueAtTime(vol * 1.3, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)

  // 2. 剪断炭化烛芯的微小焦脆爆响
  const len = Math.floor(c.sampleRate * 0.015)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 3500
  const cGain = c.createGain()
  cGain.gain.setValueAtTime(vol * 0.7, t0)
  cGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.015)
  src.connect(filter).connect(cGain).connect(c.destination)
  src.start(t0)
}

/** 古代十二律管吹奏音（空气柱驻波加法合成 + 唇息微风噪 + 轻微双耳颤动） */
function playPitchPipe(freq = 261.63, vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 1.8

  // 1. 唇息喷流气流粉红噪声
  const noiseLen = Math.floor(c.sampleRate * 0.25)
  const noiseBuf = c.createBuffer(1, noiseLen, c.sampleRate)
  const nData = noiseBuf.getChannelData(0)
  for (let i = 0; i < noiseLen; i++) {
    const env = Math.sin((i / noiseLen) * Math.PI)
    nData[i] = (Math.random() * 2 - 1) * env
  }
  const nSrc = c.createBufferSource()
  nSrc.buffer = noiseBuf
  const nFilter = c.createBiquadFilter()
  nFilter.type = 'bandpass'
  nFilter.frequency.setValueAtTime(freq * 1.5, t0)
  nFilter.Q.value = 4.5
  const nGain = c.createGain()
  nGain.gain.setValueAtTime(vol * 0.5, t0)
  nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25)
  nSrc.connect(nFilter).connect(nGain).connect(c.destination)
  nSrc.start(t0)

  // 2. 空气柱驻波谐波组 (f0, 2f0, 3f0, 4f0)
  const harmonics = [
    { ratio: 1.0, gain: 1.0, tau: dur },
    { ratio: 2.0, gain: 0.38, tau: dur * 0.8 },
    { ratio: 3.0, gain: 0.18, tau: dur * 0.6 },
    { ratio: 4.0, gain: 0.07, tau: dur * 0.4 },
  ]

  for (const h of harmonics) {
    const f = freq * h.ratio
    if (f > 16000) continue
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f, t0)

    // 渐起渐落包络 (Attack 40ms -> Decay)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.linearRampToValueAtTime(vol * h.gain, t0 + 0.045)
    gain.gain.exponentialRampToValueAtTime(0.00001, t0 + h.tau)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + h.tau + 0.02)
  }
}

/** 律管吹灰微气流喷射轻息音 */
function playAshPuff(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.18

  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(450, t0)
  filter.frequency.exponentialRampToValueAtTime(180, t0 + dur)

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * 1.5, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 三分损益狼音拍频（黄钟与第十二次生律偏差叠加，剧烈拍频） */
function playWolfBeating(freq = 261.63, vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 2.2

  // 纯正基频
  const osc1 = c.createOscillator()
  const gain1 = c.createGain()
  osc1.type = 'sine'
  osc1.frequency.setValueAtTime(freq, t0)
  gain1.gain.setValueAtTime(vol, t0)
  gain1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc1.connect(gain1).connect(c.destination)
  osc1.start(t0)
  osc1.stop(t0 + dur + 0.02)

  // 毕达哥拉斯差偏频 (+23.46 音分，产生刺耳快速拍频)
  const commaFreq = freq * Math.pow(2, 23.46 / 1200)
  const osc2 = c.createOscillator()
  const gain2 = c.createGain()
  osc2.type = 'sine'
  osc2.frequency.setValueAtTime(commaFreq, t0)
  gain2.gain.setValueAtTime(vol * 0.95, t0)
  gain2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc2.connect(gain2).connect(c.destination)
  osc2.start(t0)
  osc2.stop(t0 + dur + 0.02)
}

/** 龙泉青瓷水波微泛与水珠滑落 */
function playWaterRipple(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 两重微小水泡正弦波扫频
  const freqs = [
    { start: 380 + Math.random() * 40, end: 620 + Math.random() * 40, dur: 0.05 },
    { start: 540 + Math.random() * 50, end: 860 + Math.random() * 50, dur: 0.04, delay: 0.025 },
  ]
  freqs.forEach((f) => {
    const t = t0 + (f.delay || 0)
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f.start, t)
    osc.frequency.exponentialRampToValueAtTime(f.end, t + f.dur)
    gain.gain.setValueAtTime(vol * 0.8, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + f.dur)
    osc.connect(gain).connect(c.destination)
    osc.start(t)
    osc.stop(t + f.dur + 0.01)
  })
}

/** 汉代磁石勺青铜盘滑移摩擦 */
function playSpoonSpin(speed = 1, vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = Math.min(0.22, 0.08 + speed * 0.08)
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    last = 0.92 * last + white * 0.08
    const env = Math.sin((i / len) * Math.PI)
    data[i] = last * env
  }
  const src = c.createBufferSource()
  src.buffer = buf

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(750 + speed * 300, t0)
  filter.Q.value = 3.0

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * Math.min(1.5, speed), t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(filter).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 强磁吸附与磁畴归正卡哒声 */
function playMagnetSnap(vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 1. 金属硬质吸合瞬态高频
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1850, t0)
  osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.025)
  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + 0.035)

  // 2. 磁石块体沉闷撞击低频
  const oscLow = c.createOscillator()
  const gainLow = c.createGain()
  oscLow.type = 'sine'
  oscLow.frequency.setValueAtTime(240, t0)
  oscLow.frequency.exponentialRampToValueAtTime(90, t0 + 0.04)
  gainLow.gain.setValueAtTime(vol * 0.9, t0)
  gainLow.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045)
  oscLow.connect(gainLow).connect(c.destination)
  oscLow.start(t0)
  oscLow.stop(t0 + 0.05)
}

/** 双手搓摩青铜把手摩擦自激啸鸣 (Stick-Slip Friction) */
function playBronzeRub(speed = 1, vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.12

  // 1. 掌心带水搓摩金属微摩擦噪波
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    last = 0.85 * last + white * 0.15
    const env = Math.sin((i / len) * Math.PI)
    data[i] = last * env
  }
  const noiseSrc = c.createBufferSource()
  noiseSrc.buffer = buf

  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.setValueAtTime(450 + speed * 180, t0)
  bp.Q.value = 4.2

  const noiseGain = c.createGain()
  noiseGain.gain.setValueAtTime(vol * Math.min(1.8, speed), t0)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  noiseSrc.connect(bp).connect(noiseGain).connect(c.destination)
  noiseSrc.start(t0)

  // 2. 金属柄微啸共鸣瞬态
  const osc = c.createOscillator()
  const oscGain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(580 + speed * 120, t0)
  oscGain.gain.setValueAtTime(vol * 0.4 * speed, t0)
  oscGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08)
  osc.connect(oscGain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + 0.085)
}

/** 青铜龙洗四龙喷水自激共振龙吟长鸣 (Chladni 四重四极子共鸣) */
function playDragonResonance(energy = 0.5, pitchMult = 1, vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.32

  // 四极子基频与各次金属泛音簇
  const freqs = [
    130.81 * pitchMult, // C3
    261.63 * pitchMult, // C4
    523.25 * pitchMult, // C5
    880.00 * pitchMult, // A5 龙吟清啸
    1760.0 * pitchMult, // A6 高频金石残响
  ]
  const weights = [0.45, 0.35, 0.22, 0.18, 0.09]

  freqs.forEach((freq, idx) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = idx < 2 ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(freq, t0)
    // 微颤音 (vibrato) 模拟龙洗剧烈水波回荡
    if (idx >= 2 && energy > 0.4) {
      osc.frequency.exponentialRampToValueAtTime(freq * (1 + 0.015 * Math.sin(idx * 2)), t0 + dur)
    }
    const currentVol = vol * weights[idx]! * energy
    gain.gain.setValueAtTime(currentVol, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  })
}

/** 单颗喷涌水珠坠落水面微水花水滴声 */
function playWaterDropletSplash(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const osc = c.createOscillator()
  const gain = c.createGain()

  const startFreq = 1600 + Math.random() * 400
  const endFreq = startFreq + (Math.random() > 0.5 ? 600 : -400)

  osc.type = 'sine'
  osc.frequency.setValueAtTime(startFreq, t0)
  osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + 0.03)

  gain.gain.setValueAtTime(vol * 0.8, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + 0.04)
}

/** 激水如沸四龙飞瀑喷涌复合水花轰鸣 */
function playWaterFountainGush(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.38

  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    last = 0.7 * last + white * 0.3
    const env = Math.sin((i / len) * Math.PI)
    // 15Hz 水花波涌调幅
    const am = 0.7 + 0.3 * Math.sin((i / len) * Math.PI * 12)
    data[i] = last * env * am
  }

  const src = c.createBufferSource()
  src.buffer = buf

  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.setValueAtTime(2200, t0)
  bp.Q.value = 1.8

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(bp).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 竹矢破空激射呼啸声 */
function playArrowWhoosh(speed = 1, vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.18

  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1
    const env = Math.sin((i / len) * Math.PI)
    data[i] = white * env
  }

  const src = c.createBufferSource()
  src.buffer = buf

  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.setValueAtTime(950 * speed, t0)
  bp.frequency.exponentialRampToValueAtTime(380, t0 + dur)
  bp.Q.value = 2.8

  const gain = c.createGain()
  gain.gain.setValueAtTime(vol * Math.min(1.8, speed), t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  src.connect(bp).connect(gain).connect(c.destination)
  src.start(t0)
}

/** 箭矢撞击投壶青铜壶口/双耳铿然脆响 (Ping!) */
function playPotRimClang(force = 1, vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.12

  // 1. 青铜硬度高频泛音
  const osc1 = c.createOscillator()
  const gain1 = c.createGain()
  osc1.type = 'triangle'
  osc1.frequency.setValueAtTime(1450 + Math.random() * 80, t0)
  gain1.gain.setValueAtTime(vol * force, t0)
  gain1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc1.connect(gain1).connect(c.destination)
  osc1.start(t0)
  osc1.stop(t0 + dur + 0.01)

  // 2. 金属微拍次泛音
  const osc2 = c.createOscillator()
  const gain2 = c.createGain()
  osc2.type = 'sine'
  osc2.frequency.setValueAtTime(2880 + Math.random() * 120, t0)
  gain2.gain.setValueAtTime(vol * 0.5 * force, t0)
  gain2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06)
  osc2.connect(gain2).connect(c.destination)
  osc2.start(t0)
  osc2.stop(t0 + 0.07)
}

/** 箭矢正入投壶深沉落底木金撞击声 (Dong!) */
function playPotBottomThud(force = 1, vol = 0.09): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime

  // 1. 竹木矢端撞击深沉低音
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(180, t0)
  osc.frequency.exponentialRampToValueAtTime(65, t0 + 0.08)
  gain.gain.setValueAtTime(vol * force, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + 0.11)

  // 2. 壶底空腔回响
  const oscCavity = c.createOscillator()
  const gainCavity = c.createGain()
  oscCavity.type = 'triangle'
  oscCavity.frequency.setValueAtTime(420, t0)
  gainCavity.gain.setValueAtTime(vol * 0.45 * force, t0)
  gainCavity.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14)
  oscCavity.connect(gainCavity).connect(c.destination)
  oscCavity.start(t0)
  oscCavity.stop(t0 + 0.15)
}

/** 宴席宾客欢呼赞叹与金磬彩乐 (雅乐三音琶音) */
function playApplauseCheer(_level = 1, vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const notes = [523.25, 659.25, 783.99] // C5, E5, G5 (宫、角、徵)

  notes.forEach((freq, idx) => {
    const delay = idx * 0.06
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t0 + delay)
    gain.gain.setValueAtTime(0.0001, t0 + delay)
    gain.gain.exponentialRampToValueAtTime(vol * 0.7, t0 + delay + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.35)
    osc.connect(gain).connect(c.destination)
    osc.start(t0 + delay)
    osc.stop(t0 + delay + 0.38)
  })
}

/** 莲花刻漏渴乌金针水滴空灵单滴声 (Drip!) */
function playClepsydraDrop(pitchMult = 1, vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.055

  // 1. 水滴高频纯正弦滑音
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime((1850 + Math.random() * 150) * pitchMult, t0)
  osc.frequency.exponentialRampToValueAtTime((880 + Math.random() * 80) * pitchMult, t0 + dur)

  gain.gain.setValueAtTime(vol, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)

  // 2. 铜壶空腔微回声
  const oscCavity = c.createOscillator()
  const gainCavity = c.createGain()
  oscCavity.type = 'triangle'
  oscCavity.frequency.setValueAtTime(520 * pitchMult, t0)
  gainCavity.gain.setValueAtTime(vol * 0.35, t0)
  gainCavity.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09)
  oscCavity.connect(gainCavity).connect(c.destination)
  oscCavity.start(t0)
  oscCavity.stop(t0 + 0.095)
}

/** 渴乌铜管虹吸引流微水泡声 (Gurgle) */
function playClepsydraSiphonGurgle(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.22

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(360, t0)
  osc.frequency.linearRampToValueAtTime(440, t0 + dur * 0.5)
  osc.frequency.linearRampToValueAtTime(320, t0 + dur)

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.04)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** 莲花漏时辰轮转司辰击磬长鸣 (Temple Bronze Bell) */
function playClepsydraHourBell(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 1.8

  const partials = [
    { f: 220.0, w: 0.5 },  // A3 基音
    { f: 440.0, w: 0.35 }, // A4 八度
    { f: 659.25, w: 0.25 }, // E5 五度
    { f: 880.0, w: 0.18 }, // A5
    { f: 1320.0, w: 0.08 },// E6
  ]

  partials.forEach((p) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(p.f, t0)
    // 微小失谐颤音
    osc.frequency.exponentialRampToValueAtTime(p.f * 1.002, t0 + dur)

    gain.gain.setValueAtTime(vol * p.w, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.05)
  })
}

/** 古代青铜与硬木齿轮齿牙咬合清脆咔嗒声 */
function playGearClick(pitchMult = 1, vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.035

  // 1. 齿尖撞击高频瞬态 (1800Hz -> 500Hz)
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime((1800 + Math.random() * 200) * pitchMult, t0)
  osc.frequency.exponentialRampToValueAtTime(500 * pitchMult, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.2, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)

  // 2. 轮齿木质空腔卡入
  const oscWood = c.createOscillator()
  const gainWood = c.createGain()
  oscWood.type = 'sine'
  oscWood.frequency.setValueAtTime(320 * pitchMult, t0)
  gainWood.gain.setValueAtTime(vol * 0.4, t0)
  gainWood.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045)
  oscWood.connect(gainWood).connect(c.destination)
  oscWood.start(t0)
  oscWood.stop(t0 + 0.05)
}

/** 记里鼓车一里木人击鼓：厚重牛皮战鼓沉闷打击 */
function playCartDrumBeat(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.28

  // 鼓皮基频下潜 (140Hz -> 48Hz)
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(140, t0)
  osc.frequency.exponentialRampToValueAtTime(70, t0 + 0.06)
  osc.frequency.exponentialRampToValueAtTime(48, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.6, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)

  // 鼓槌击打短瞬态
  const oscStick = c.createOscillator()
  const gainStick = c.createGain()
  oscStick.type = 'triangle'
  oscStick.frequency.setValueAtTime(520, t0)
  oscStick.frequency.exponentialRampToValueAtTime(90, t0 + 0.02)
  gainStick.gain.setValueAtTime(vol * 0.9, t0)
  gainStick.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02)
  oscStick.connect(gainStick).connect(c.destination)
  oscStick.start(t0)
  oscStick.stop(t0 + 0.025)
}

/** 记里鼓车十里木人击镯：上层青铜金镯清越长鸣 */
function playCartBellChime(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.95

  const partials = [
    { f: 1200, w: 0.6 },
    { f: 1780, w: 0.35 },
    { f: 2640, w: 0.2 },
    { f: 3820, w: 0.1 },
  ]
  partials.forEach((p) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(p.f, t0)
    osc.frequency.exponentialRampToValueAtTime(p.f * 1.003, t0 + dur)

    gain.gain.setValueAtTime(vol * p.w, t0)
    gain.gain.exponentialRampToValueAtTime(0.00005, t0 + dur)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  })
}

/** 双轮古车在石板路面行进的木轴辘辘声 */
function playWoodenWheelRoll(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.18

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(65 + Math.random() * 20, t0)
  osc.frequency.linearRampToValueAtTime(80, t0 + dur * 0.5)
  osc.frequency.linearRampToValueAtTime(55, t0 + dur)

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}

/** 指南车差动齿轮箱高速差速旋转声 */
function playDifferentialGearSpin(speed = 1, vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.12

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime((180 + Math.random() * 30) * speed, t0)
  osc.frequency.linearRampToValueAtTime((240 + Math.random() * 40) * speed, t0 + dur)

  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(600 * speed, t0)

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(filter).connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** 九连环铜环轴向滑移摩擦微声 */
function playRingSlide(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.06

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(880 + Math.random() * 120, t0)
  osc.frequency.exponentialRampToValueAtTime(420, t0 + dur)

  gain.gain.setValueAtTime(vol * 0.8, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}

/** 铜环相击高频叮当金石声 */
function playRingChime(baseFreq = 1400, vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.35

  const partials = [1.0, 1.414, 2.18, 3.2]
  partials.forEach((mult, i) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(baseFreq * mult, t0)
    osc.frequency.exponentialRampToValueAtTime(baseFreq * mult * 0.99, t0 + dur)

    const subVol = vol * (0.8 / (i + 1))
    gain.gain.setValueAtTime(subVol, t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * (1 - i * 0.15))

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.01)
  })
}

/** 铜环落到底梁沉稳触垫声 */
function playRingDropThud(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.045

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(260, t0)
  osc.frequency.exponentialRampToValueAtTime(80, t0 + dur)

  gain.gain.setValueAtTime(vol * 1.3, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}

/** 九连环解开通关庆贺五音彩钟合鸣 */
function playPuzzleSolveChime(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51]
  notes.forEach((freq, idx) => {
    const t0 = c.currentTime + idx * 0.07
    const dur = 1.2
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t0)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.linearRampToValueAtTime(vol * 0.8, t0 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  })
}

/** 八阵图三通战鼓：双棰三连点，低频震波 */
function playWarDrums(vol = 0.08): void {
  const c = ac()
  if (!c) return
  const beats = [0, 0.09, 0.22]
  beats.forEach((d, idx) => {
    const t0 = c.currentTime + d
    const dur = 0.18
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(110 + idx * 15, t0)
    osc.frequency.exponentialRampToValueAtTime(45, t0 + dur)
    gain.gain.setValueAtTime(vol * (0.8 + idx * 0.2), t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.01)
  })
}

/** 战马铁蹄双拍节律 (哒哒轻蹄) */
function playHorseHooves(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const taps = [0, 0.05]
  taps.forEach((d, i) => {
    const t0 = c.currentTime + d
    const dur = 0.035
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(320 - i * 40, t0)
    osc.frequency.exponentialRampToValueAtTime(90, t0 + dur)
    gain.gain.setValueAtTime(vol * (1 - i * 0.2), t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.01)
  })
}

/** 飞沙走石狂风气流啸鸣 */
function playSandWindWhoosh(vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.45

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(260, t0)
  osc.frequency.linearRampToValueAtTime(480, t0 + dur * 0.4)
  osc.frequency.exponentialRampToValueAtTime(160, t0 + dur)

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(380, t0)
  filter.frequency.linearRampToValueAtTime(750, t0 + dur * 0.4)
  filter.frequency.linearRampToValueAtTime(280, t0 + dur)
  filter.Q.setValueAtTime(3, t0)

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.06)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(filter).connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** 戈矛青铜短兵相接高频刮擦脆鸣 */
function playWeaponClash(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.15

  const freqs = [1600, 2400, 3800]
  freqs.forEach((f, i) => {
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(f, t0)
    osc.frequency.exponentialRampToValueAtTime(f * 0.7, t0 + dur)
    gain.gain.setValueAtTime(vol * (0.8 / (i + 1)), t0)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.01)
  })
}

/** 巨石落地沉稳厚重轰鸣 */
function playStoneThud(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.16

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(180, t0)
  osc.frequency.exponentialRampToValueAtTime(38, t0 + dur)
  gain.gain.setValueAtTime(vol * 1.5, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}





/** 华容道黄花梨木块滑移的温润微摩擦声 */
function playWoodBlockSlide(vol = 0.04): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.08

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(320 + Math.random() * 40, t0)
  osc.frequency.exponentialRampToValueAtTime(210, t0 + dur)

  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(450, t0)
  filter.Q.setValueAtTime(2, t0)

  gain.gain.setValueAtTime(vol * 0.7, t0)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(filter).connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}

/** 华容道木块碰槽落定笃声 */
function playWoodBlockThud(vol = 0.07): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.06

  const osc1 = c.createOscillator()
  const gain1 = c.createGain()
  osc1.type = 'sine'
  osc1.frequency.setValueAtTime(360, t0)
  osc1.frequency.exponentialRampToValueAtTime(110, t0 + dur)
  gain1.gain.setValueAtTime(vol * 1.4, t0)
  gain1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  const osc2 = c.createOscillator()
  const gain2 = c.createGain()
  osc2.type = 'triangle'
  osc2.frequency.setValueAtTime(840, t0)
  osc2.frequency.exponentialRampToValueAtTime(260, t0 + 0.02)
  gain2.gain.setValueAtTime(vol * 0.6, t0)
  gain2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02)

  osc1.connect(gain1).connect(c.destination)
  osc2.connect(gain2).connect(c.destination)
  osc1.start(t0)
  osc2.start(t0)
  osc1.stop(t0 + dur + 0.01)
  osc2.stop(t0 + 0.03)
}

/** 华容道通关大胜五音欢庆钟乐 */
function playPuzzleVictoryChime(vol = 0.09): void {
  const c = ac()
  if (!c) return
  const pitches = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]
  pitches.forEach((freq, idx) => {
    const t0 = c.currentTime + idx * 0.09
    const dur = 0.9
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t0)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.linearRampToValueAtTime(vol * (0.8 - idx * 0.05), t0 + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

    osc.connect(gain).connect(c.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
  })
}

/** 刘徽割圆术空灵墨线切分泛音 */
function playChordSliceSound(pitchMult = 1, vol = 0.06): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.28
  const baseFreq = 660 * Math.min(2.5, Math.max(0.6, pitchMult))

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(baseFreq, t0)
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, t0 + dur * 0.4)
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.2, t0 + dur)

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** 祖冲之圆周率密率铜天平微摆与配平微钟 */
function playBalanceBeamTilt(vol = 0.05): void {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime
  const dur = 0.25

  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(1480, t0)
  osc.frequency.exponentialRampToValueAtTime(1470, t0 + dur)

  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.linearRampToValueAtTime(vol * 0.8, t0 + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)

  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.01)
}
