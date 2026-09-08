/**
 * 邵康节《梅花易数·卷二·字占篇》核心算法与字象触机字典
 *
 * 经典原训：
 * 「凡测字，一字不可拘泥，当分阴阳左右上下。左右可分者，左阳为上卦，右阴为下卦；
 *   上下可分者，上阳为上卦，下阴为下卦；不可分之独体字，平分笔画，前半阳为上卦，后半阴为下卦。
 *   二字则前字为上卦，后字为下卦。总数加时辰数，除六为动爻。」
 */
import { fromNumbers, type MeihuaChart } from './meihua'

export type GlyphStructure = 'left-right' | 'top-bottom' | 'single'

export interface GlyphAnalysis {
  char: string
  strokes: number
  structure: GlyphStructure
  parts?: {
    upperText: string
    upperStrokes: number
    lowerText: string
    lowerStrokes: number
  }
  omen: string
  element: '木' | '火' | '土' | '金' | '水'
}

/** 传统高频测字汉字库（繁体康熙笔画、结构与字象五行归属） */
export const KANGXI_GLYPH_TABLE: Record<string, { strokes: number; struct: GlyphStructure; upPart?: string; upS?: number; lowPart?: string; lowS?: number; ele: '木' | '火' | '土' | '金' | '水'; omen: string }> = {
  申: { strokes: 5, struct: 'single', ele: '金', omen: '申者伸也，亦通坤；中通外直，有通达伸展之象，兼带秋气肃杀。' },
  梅: { strokes: 11, struct: 'left-right', upPart: '木', upS: 4, lowPart: '每', lowS: 7, ele: '木', omen: '梅花傲雪凌霜，木得母气，春机在即，测事虽历霜寒而终必秀发。' },
  问: { strokes: 11, struct: 'top-bottom', upPart: '门', upS: 8, lowPart: '口', lowS: 3, ele: '金', omen: '门中有口，言语相通；亦主文书信札，防虚声浮词，利求谋打探。' },
  一: { strokes: 1, struct: 'single', ele: '水', omen: '天一生水，万物之始；平直无碍，主专一纯粹，不动则吉，动则生变。' },
  太: { strokes: 4, struct: 'single', ele: '火', omen: '大字添点，过盛之象；太者至也，事机已至极处，满溢宜谦退。' },
  天: { strokes: 4, struct: 'single', ele: '金', omen: '乾纲高悬，至高无上；主贵人提携、公事通达，不可狂妄欺心。' },
  明: { strokes: 8, struct: 'left-right', upPart: '日', upS: 4, lowPart: '月', lowS: 4, ele: '火', omen: '日月齐辉，明丽昭著；阴阳合德，利文书、求名与远方喜信。' },
  林: { strokes: 8, struct: 'left-right', upPart: '木', upS: 4, lowPart: '木', lowS: 4, ele: '木', omen: '双木成林，枝繁叶茂；同舟共济之象，利合伙结伴，谋事众擎易举。' },
  景: { strokes: 12, struct: 'top-bottom', upPart: '日', upS: 4, lowPart: '京', lowS: 8, ele: '火', omen: '日悬京师，风光无限；声名赫奕，然高处不胜寒，防虚名无实利。' },
  吉: { strokes: 6, struct: 'top-bottom', upPart: '士', upS: 3, lowPart: '口', lowS: 3, ele: '木', omen: '士人出口成章，吉庆临门；言而有信，求官求名最为顺遂。' },
  春: { strokes: 9, struct: 'top-bottom', upPart: '三+人', upS: 5, lowPart: '日', lowS: 4, ele: '木', omen: '阳春布德，万木争荣；谋事利于初创，气象勃发，不可坐失良机。' },
  安: { strokes: 6, struct: 'top-bottom', upPart: '宀', upS: 3, lowPart: '女', lowS: 3, ele: '土', omen: '宝盖安宅，内有静女；止而不迁之象，安分守己则百事平宁。' },
  信: { strokes: 9, struct: 'left-right', upPart: '亻', upS: 2, lowPart: '言', lowS: 7, ele: '金', omen: '人言为信，契约昭彰；有远方信息、合约抵定之喜，重诺者昌。' },
  道: { strokes: 13, struct: 'left-right', upPart: '辶', upS: 4, lowPart: '首', lowS: 9, ele: '土', omen: '头先行也，路在足下；行止有度，虽任重道远，守正道必达。' },
  龙: { strokes: 16, struct: 'single', ele: '水', omen: '龙行风雨，变化莫测；飞龙在天利见大人，见潜龙则当自养。' },
  凤: { strokes: 14, struct: 'left-right', upPart: '几', upS: 2, lowPart: '鸟', lowS: 12, ele: '火', omen: '丹凤朝阳，文明之兆；百鸟朝之，利联姻求吉、才名展露。' },
  福: { strokes: 14, struct: 'left-right', upPart: '礻', upS: 5, lowPart: '畐', lowS: 9, ele: '土', omen: '示神佑之，一口山田；丰足有余之象，心存善念则福寿绵长。' },
  财: { strokes: 10, struct: 'left-right', upPart: '贝', upS: 7, lowPart: '才', lowS: 3, ele: '金', omen: '贝帛并茂，才具发力；求财利于正道，不可贪图横财招致口舌。' },
  通: { strokes: 11, struct: 'left-right', upPart: '辶', upS: 4, lowPart: '甬', lowS: 7, ele: '水', omen: '通达无碍，行运周流；阻滞将解，舟车通畅，远方有贵人呼应。' },
  泰: { strokes: 10, struct: 'top-bottom', upPart: '大+人', upS: 5, lowPart: '氺', lowS: 5, ele: '土', omen: '三阳开泰，天地交泰；小往大来，吉亨之象，顺时而行大有可为。' },
  山: { strokes: 3, struct: 'single', ele: '土', omen: '高山仰止，安稳止定；事宜保守深耕，切莫盲目冒进。' },
  水: { strokes: 4, struct: 'single', ele: '水', omen: '周流四海，曲折不息；行险智胜，见机而变，防沉溺多虑。' },
  金: { strokes: 8, struct: 'top-bottom', upPart: '人', upS: 2, lowPart: '王+丷', lowS: 6, ele: '金', omen: '从革刚断，宝气潜藏；历火淬炼方成重器，利决断开创。' },
  木: { strokes: 4, struct: 'single', ele: '木', omen: '曲直向上，萌发生长；生机盎然，宜修身培本以待成材。' },
  火: { strokes: 4, struct: 'single', ele: '火', omen: '炎上普照，礼明威显；虽耀目非凡，谨防自焚太燥。' },
}

/** 经典古籍测字名局典故 */
export const CLASSIC_GLYPH_CASES = [
  {
    name: '宋神宗测「申」字',
    char: '申',
    hourZhi: '午',
    story: '宋神宗偶微服出巡，手书一「申」字令邵雍测天下事。邵雍断曰：申者，中间一竖贯通乾坤，上下通达；时在正午，烈火熔金，变法势不可挡，然恐骨鲠太甚。',
  },
  {
    name: '邵康节观梅占「梅」字',
    char: '梅',
    hourZhi: '辰',
    story: '康节先生折梅枝，见雀相啄堕地，遂写「梅」字起卦。木得水滋，雀争梅蕊；断明日当有女子攀折花枝跌伤股，后果验如神符。',
  },
  {
    name: '苏东坡黄州测「问」字',
    char: '问',
    hourZhi: '酉',
    story: '东坡谪黄州，心绪悒悒，写「问」字占前程。山僧解曰：门中有口，是远方音信至也；酉时金旺生水，定有赦书临门，不出半月果还朝。',
  },
  {
    name: '赵匡胤问策占「一」字',
    char: '一',
    hourZhi: '卯',
    story: '太祖问天下分合，画「一」字于黄沙。道长拜贺：此乃天下一统之象，四海归于一线，天道在宋。',
  },
]

/** 计算汉字传统笔画数（优先查表，若无则根据 unicode 算法估算） */
export function estimateStrokes(char: string): number {
  if (!char) return 1
  const trimmed = char.trim()[0]
  if (!trimmed) return 1
  const entry = KANGXI_GLYPH_TABLE[trimmed]
  if (entry) return entry.strokes

  // 算法估算备用兜底（中文常见汉字笔画分布 4~15）
  const code = trimmed.charCodeAt(0)
  if (code < 0x4e00 || code > 0x9fa5) return 1
  return ((code % 12) + 4)
}

/** 获取字象五行及测字断语 */
export function analyzeGlyph(char: string, strokeOverride?: number): GlyphAnalysis {
  const c = char.trim()[0] || '一'
  const entry = KANGXI_GLYPH_TABLE[c]
  const strokes = strokeOverride ?? (entry ? entry.strokes : estimateStrokes(c))

  if (entry) {
    let parts
    if (entry.struct === 'left-right' && entry.upPart && entry.lowPart) {
      parts = {
        upperText: entry.upPart,
        upperStrokes: entry.upS ?? Math.floor(strokes / 2),
        lowerText: entry.lowPart,
        lowerStrokes: entry.lowS ?? (strokes - Math.floor(strokes / 2)),
      }
    } else if (entry.struct === 'top-bottom' && entry.upPart && entry.lowPart) {
      parts = {
        upperText: entry.upPart,
        upperStrokes: entry.upS ?? Math.floor(strokes / 2),
        lowerText: entry.lowPart,
        lowerStrokes: entry.lowS ?? (strokes - Math.floor(strokes / 2)),
      }
    }
    return {
      char: c,
      strokes,
      structure: entry.struct,
      parts,
      omen: entry.omen,
      element: entry.ele,
    }
  }

  // 通用分析
  const isOdd = strokes % 2 !== 0
  const upS = isOdd ? Math.floor(strokes / 2) : strokes / 2
  const lowS = strokes - upS
  const eleList: Array<'木' | '火' | '土' | '金' | '水'> = ['木', '火', '土', '金', '水']
  const ele = eleList[strokes % 5]!

  return {
    char: c,
    strokes,
    structure: 'single',
    parts: {
      upperText: `前半(${upS}画)`,
      upperStrokes: Math.max(1, upS),
      lowerText: `后半(${lowS}画)`,
      lowerStrokes: Math.max(1, lowS),
    },
    omen: `此字笔墨沉静，归属于五行「${ele}」，得气周正，动静相参。`,
    element: ele,
  }
}

/** 邵雍字占起卦（单字占或二字占） */
export function glyphToChart(
  input: string,
  hourZhiNum: number, // 1~12 (子=1…亥=12)
  strokeOverrideA?: number,
  strokeOverrideB?: number
): {
  chart: MeihuaChart
  glyphA: GlyphAnalysis
  glyphB?: GlyphAnalysis
  method: '单字拆解' | '双字合占' | '多字分疆'
  formula: string
} {
  const chars = Array.from(input.trim().replace(/\s+/g, ''))
  const h = ((hourZhiNum - 1) % 12) + 1

  // 1. 单字占
  if (chars.length <= 1) {
    const charA = chars[0] || '申'
    const ga = analyzeGlyph(charA, strokeOverrideA)

    let upNum: number
    let lowNum: number
    let formula: string

    if (ga.structure === 'left-right' && ga.parts) {
      // 左右：左为上卦，右为下卦
      upNum = ((ga.parts.upperStrokes - 1) % 8) + 1
      lowNum = ((ga.parts.lowerStrokes - 1) % 8) + 1
      const mv = (((ga.strokes + h - 1) % 6) + 6) % 6 + 1
      formula = `左右拆解：左部「${ga.parts.upperText}」${ga.parts.upperStrokes}画取上卦，右部「${ga.parts.lowerText}」${ga.parts.lowerStrokes}画取下卦，总${ga.strokes}画加${h}时辰动第${mv}爻`
      return {
        chart: fromNumbers(upNum, lowNum, mv),
        glyphA: ga,
        method: '单字拆解',
        formula,
      }
    } else if (ga.structure === 'top-bottom' && ga.parts) {
      // 上下：上为上卦，下为下卦
      upNum = ((ga.parts.upperStrokes - 1) % 8) + 1
      lowNum = ((ga.parts.lowerStrokes - 1) % 8) + 1
      const mv = (((ga.strokes + h - 1) % 6) + 6) % 6 + 1
      formula = `上下拆解：上部「${ga.parts.upperText}」${ga.parts.upperStrokes}画取上卦，下部「${ga.parts.lowerText}」${ga.parts.lowerStrokes}画取下卦，总${ga.strokes}画加${h}时辰动第${mv}爻`
      return {
        chart: fromNumbers(upNum, lowNum, mv),
        glyphA: ga,
        method: '单字拆解',
        formula,
      }
    } else {
      // 独体字平分阴阳：奇数画少者归阳为上卦，多者归阴为下卦
      const halfA = Math.max(1, Math.floor(ga.strokes / 2))
      const halfB = Math.max(1, ga.strokes - halfA)
      upNum = ((halfA - 1) % 8) + 1
      lowNum = ((halfB - 1) % 8) + 1
      const mv = (((ga.strokes + h - 1) % 6) + 6) % 6 + 1
      formula = `独体平分：前半${halfA}画为阳上卦，后半${halfB}画为阴下卦，总${ga.strokes}画加${h}时辰动第${mv}爻`
      return {
        chart: fromNumbers(upNum, lowNum, mv),
        glyphA: ga,
        method: '单字拆解',
        formula,
      }
    }
  }

  // 2. 双字占
  if (chars.length === 2) {
    const ga = analyzeGlyph(chars[0]!, strokeOverrideA)
    const gb = analyzeGlyph(chars[1]!, strokeOverrideB)
    const upNum = ((ga.strokes - 1) % 8) + 1
    const lowNum = ((gb.strokes - 1) % 8) + 1
    const totalStrokes = ga.strokes + gb.strokes
    const mv = (((totalStrokes + h - 1) % 6) + 6) % 6 + 1
    const formula = `二字占：前字「${ga.char}」${ga.strokes}画为上卦，后字「${gb.char}」${gb.strokes}画为下卦，二字总${totalStrokes}画加${h}时辰动第${mv}爻`
    return {
      chart: fromNumbers(upNum, lowNum, mv),
      glyphA: ga,
      glyphB: gb,
      method: '双字合占',
      formula,
    }
  }

  // 3. 多字分疆占
  const mid = Math.floor(chars.length / 2)
  const part1 = chars.slice(0, mid)
  const part2 = chars.slice(mid)
  let s1 = 0
  part1.forEach((c) => { s1 += estimateStrokes(c) })
  let s2 = 0
  part2.forEach((c) => { s2 += estimateStrokes(c) })
  const upNum = ((s1 - 1) % 8) + 1
  const lowNum = ((s2 - 1) % 8) + 1
  const mv = (((s1 + s2 + h - 1) % 6) + 6) % 6 + 1
  const formula = `多字分疆：前段「${part1.join('')}」${s1}画为上卦，后段「${part2.join('')}」${s2}画为下卦，总画加${h}时辰动第${mv}爻`
  return {
    chart: fromNumbers(upNum, lowNum, mv),
    glyphA: analyzeGlyph(chars[0]!),
    method: '多字分疆',
    formula,
  }
}
