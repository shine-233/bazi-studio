/**
 * 命盘分享图：纯 Canvas 绘制 900×1260 宋刻经折装册页。
 * 宣纸底色 + 乌金双栏 + 版心鱼尾 + 楷宋雕版排字 + 仿木刻朱砂方印，零依赖。
 */

export interface ShareSpec {
  title: string
  subtitle?: string
  /** 四柱等大字，如 ['壬午','庚戌','丁卯','乙巳'] */
  pillars?: string[]
  /** 分数行：[标签, 数值0-10] */
  scores?: Array<[string, number]>
  /** 总分大字 */
  total?: string
  /** 备注小字 */
  notes?: string[]
  footer?: string
}

const W = 900
const H = 1260

const FONT_SERIF = '"LXGW WenKai Screen", "LXGW WenKai", "Songti SC", "Noto Serif SC", "SimSun", serif'

function wrapText(g: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const ch of text) {
    if (g.measureText(line + ch).width > maxWidth && line) {
      lines.push(line)
      line = ch
    } else {
      line += ch
    }
  }
  if (line) lines.push(line)
  return lines
}

/** 绘制宋刻经折装宣纸底与纸浆肌理 */
function drawXuanPaper(g: CanvasRenderingContext2D): void {
  // 温润宣纸渐变底色（米白泛微黄，如陈年生宣）
  const paperGrad = g.createLinearGradient(0, 0, W, H)
  paperGrad.addColorStop(0, '#faf8f2')
  paperGrad.addColorStop(0.5, '#f6f3eb')
  paperGrad.addColorStop(1, '#f3efe5')
  g.fillStyle = paperGrad
  g.fillRect(0, 0, W, H)

  // 宣纸内部细微植物纤维沉淀（纯确定性伪随机，保证每次绘制完全一致）
  let seed = 108
  const rnd = (): number => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }

  g.save()
  // 极淡的植物纤维点与纵向帘纹
  g.fillStyle = '#8f8574'
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const r = rnd() * 1.1 + 0.3
    g.globalAlpha = 0.04 + rnd() * 0.06
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }

  // 极细的帘线阴影（模拟手工捞纸竹帘印记）
  g.strokeStyle = 'rgba(160, 145, 125, 0.045)'
  g.lineWidth = 1
  for (let y = 60; y < H - 60; y += 48) {
    g.beginPath()
    g.moveTo(40, y)
    g.lineTo(W - 40, y)
    g.stroke()
  }
  g.restore()
}

/** 绘制乌金双栏框与版心 */
function drawClassicalFrame(g: CanvasRenderingContext2D): void {
  g.save()

  // 外栏粗线 (焦墨)
  g.strokeStyle = '#27231f'
  g.lineWidth = 3.5
  g.strokeRect(30, 30, W - 60, H - 60)

  // 内栏细线 (文墨)
  g.strokeStyle = '#5a534c'
  g.lineWidth = 1.2
  g.strokeRect(42, 42, W - 84, H - 84)

  // 四角刻本回纹饰线
  const corners = [
    [30, 30],
    [W - 30, 30],
    [30, H - 30],
    [W - 30, H - 30],
  ] as const
  g.fillStyle = '#27231f'
  corners.forEach(([cx, cy]) => {
    g.fillRect(cx - 3, cy - 3, 6, 6)
  })

  // 顶端版心鱼尾标（古典雕版书脊特征）
  const fishY = 56
  g.fillStyle = '#453e37'
  g.beginPath()
  g.moveTo(W / 2 - 24, fishY)
  g.lineTo(W / 2 + 24, fishY)
  g.lineTo(W / 2, fishY + 8)
  g.closePath()
  g.fill()

  g.restore()
}

/** 绘制朱砂印章（方寸之间，金石之韵） */
function drawVermilionSeal(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  chars: [string, string, string, string],
  angle = -0.015,
): void {
  g.save()
  g.translate(x + size / 2, y + size / 2)
  g.rotate(angle)

  const half = size / 2

  // 钤印微墨晕底
  g.fillStyle = 'rgba(185, 44, 40, 0.08)'
  g.fillRect(-half - 2, -half - 2, size + 4, size + 4)

  // 朱砂主色
  g.strokeStyle = '#b92c28'
  g.lineWidth = 2.4
  g.strokeRect(-half, -half, size, size)

  // 内侧金石崩口内圈
  g.strokeStyle = 'rgba(185, 44, 40, 0.5)'
  g.lineWidth = 0.8
  g.strokeRect(-half + 3, -half + 3, size - 6, size - 6)

  // 印文：四字（右上、右下、左上、左下）
  g.fillStyle = '#b92c28'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `bold ${Math.round(size * 0.36)}px ${FONT_SERIF}`

  const q = size * 0.24
  g.fillText(chars[0], q, -q + 1) // 右上
  g.fillText(chars[1], q, q + 1) // 右下
  g.fillText(chars[2], -q, -q + 1) // 左上
  g.fillText(chars[3], -q, q + 1) // 左下

  g.restore()
}

export function drawShareCard(spec: ShareSpec): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!

  // 1. 铺宣纸基底与帘纹
  drawXuanPaper(g)

  // 2. 绘制古典双栏与版心
  drawClassicalFrame(g)

  let y = 110

  // 3. 卷首堂号小字
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  g.fillStyle = '#7a7064'
  g.font = `18px ${FONT_SERIF}`
  g.fillText('天 机 阁 秘 卷 · 钦 天 鉴 核', W / 2, y)

  // 4. 标题大字
  y += 56
  g.fillStyle = '#1c1a17'
  g.font = `bold 48px ${FONT_SERIF}`
  g.fillText(spec.title, W / 2, y)

  // 5. 副标题 / 案头引文
  if (spec.subtitle) {
    y += 42
    g.fillStyle = '#5c544a'
    g.font = `20px ${FONT_SERIF}`
    g.fillText(spec.subtitle, W / 2, y)
  }

  // 6. 分隔细墨线
  y += 30
  g.strokeStyle = '#d4cebe'
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(120, y)
  g.lineTo(W - 120, y)
  g.stroke()

  // 7. 四柱八字牌位 (若有)
  if (spec.pillars?.length) {
    y += 50
    const pillarLabels = ['年柱', '月柱', '日柱', '时柱']
    const count = spec.pillars.length
    const cardW = 120
    const cardH = 154
    const gap = 24
    const totalW = count * cardW + (count - 1) * gap
    const startX = (W - totalW) / 2

    spec.pillars.forEach((p, i) => {
      const cx = startX + i * (cardW + gap)

      // 牌位矩形（木刻书栏）
      g.fillStyle = '#f7f4ec'
      g.fillRect(cx, y, cardW, cardH)
      g.strokeStyle = '#3e3731'
      g.lineWidth = 1.6
      g.strokeRect(cx, y, cardW, cardH)

      // 内部细墨栏
      g.strokeStyle = '#bbb3a3'
      g.lineWidth = 0.8
      g.strokeRect(cx + 4, y + 4, cardW - 8, cardH - 8)

      // 柱标 (年/月/日/时)
      g.fillStyle = '#8a7d6e'
      g.font = `14px ${FONT_SERIF}`
      g.fillText(pillarLabels[i] || `柱${i + 1}`, cx + cardW / 2, y + 26)

      // 干支大字 (分两行雕版)
      g.fillStyle = '#221e1a'
      g.font = `bold 44px ${FONT_SERIF}`
      const gan = p[0] || ''
      const zhi = p[1] || ''
      g.fillText(gan, cx + cardW / 2, y + 78)
      g.fillText(zhi, cx + cardW / 2, y + 130)
    })

    y += cardH + 20
  }

  // 8. 综合评分 / 断语大标
  if (spec.total) {
    y += 46
    g.fillStyle = '#b92c28'
    g.font = `bold 52px ${FONT_SERIF}`
    g.fillText(spec.total, W / 2, y)

    y += 24
    g.fillStyle = '#8f8475'
    g.font = `15px ${FONT_SERIF}`
    g.fillText('【 天 演 格 局 总 成 】', W / 2, y)
  }

  // 9. 七维分数刻度 (若有)
  if (spec.scores?.length) {
    y += 36
    const barW = 560
    const bx = (W - barW) / 2
    g.textAlign = 'left'

    spec.scores.forEach(([label, v]) => {
      y += 44
      // 标签
      g.fillStyle = '#3a342e'
      g.font = `18px ${FONT_SERIF}`
      g.fillText(label, bx, y)

      // 数值
      g.textAlign = 'right'
      g.fillStyle = '#b92c28'
      g.font = `bold 18px ${FONT_SERIF}`
      g.fillText(v.toFixed(1), bx + barW, y)
      g.textAlign = 'left'

      // 刻度底槽 (宣纸阴影)
      const barY = y + 8
      g.fillStyle = '#e8e2d4'
      g.fillRect(bx, barY, barW, 6)

      // 刻度朱墨填充
      const filledW = Math.max(4, (barW * Math.min(10, Math.max(0, v))) / 10)
      g.fillStyle = '#3a342e'
      g.fillRect(bx, barY, filledW, 6)

      // 刻度端点朱墨标记
      g.fillStyle = '#b92c28'
      g.fillRect(bx + filledW - 3, barY - 1, 3, 8)
    })

    y += 18
  }

  // 10. 笺注与古诀
  if (spec.notes?.length) {
    y += 38
    g.textAlign = 'center'
    g.fillStyle = '#6b6154'
    g.font = `17px ${FONT_SERIF}`

    spec.notes.forEach((n) => {
      const wrapped = wrapText(g, n, 680)
      wrapped.forEach((line) => {
        y += 28
        g.fillText(line, W / 2, y)
      })
    })
  }

  // 11. 右下方落款朱印：「天机阁藏」
  drawVermilionSeal(g, W - 140, H - 180, 72, ['天', '机', '阁', '藏'], -0.018)

  // 12. 左下方引首章：「天工」
  drawVermilionSeal(g, 68, 68, 48, ['天', '工', '妙', '算'], 0.012)

  // 13. 卷末刊记底栏
  g.textAlign = 'center'
  g.fillStyle = '#9b9080'
  g.font = `14px ${FONT_SERIF}`
  g.fillText(spec.footer || '天机阁藏板 · 遵古法算理 · 仅供传统文化研易与修身省察', W / 2, H - 54)

  return c
}

export function downloadShareCard(spec: ShareSpec, filename = 'tianji-share.png'): void {
  const c = drawShareCard(spec)
  c.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 3000)
  }, 'image/png')
}
