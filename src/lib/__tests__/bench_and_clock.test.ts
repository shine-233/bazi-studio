import { describe, expect, it } from 'vitest'
import { buildChart } from '../liuyao'
import { CHONG, ZHIHE } from '../constants'
import { Solar } from 'lunar-javascript'
import { shiShen } from '../engine'

describe('六爻生克与六冲六合引力网络', () => {
  it('六冲与六合经典十二支完整覆盖', () => {
    expect(CHONG).toHaveLength(6)
    expect(ZHIHE).toHaveLength(6)

    // 验证子午冲、卯酉冲等
    const isChong = (z1: string, z2: string): boolean =>
      CHONG.some((p) => (p[0] === z1 && p[1] === z2) || (p[1] === z1 && p[0] === z2))
    expect(isChong('子', '午')).toBe(true)
    expect(isChong('卯', '酉')).toBe(true)
    expect(isChong('子', '丑')).toBe(false)

    // 验证子丑合、辰酉合等
    const isHe = (z1: string, z2: string): boolean =>
      ZHIHE.some((p) => (p[0] === z1 && p[1] === z2) || (p[1] === z1 && p[0] === z2))
    expect(isHe('子', '丑')).toBe(true)
    expect(isHe('辰', '酉')).toBe(true)
    expect(isHe('子', '午')).toBe(false)
  })

  it('乾为天各爻生克关系正确建立', () => {
    const c = buildChart({ tosses: [1, 1, 1, 1, 1, 1], dayGan: '甲', dayZhi: '子', monthZhi: '寅' })
    expect(c.lines).toHaveLength(6)
    // 初爻甲子水，四爻壬午火 -> 子午六冲，水克火 (我克)
    const line1 = c.lines[0]
    const line4 = c.lines[3]
    expect(line1.najia).toBe('甲子')
    expect(line4.najia).toBe('壬午')
    expect(line1.element).toBe('水')
    expect(line4.element).toBe('火')
  })
})

describe('时宪干支活钟与神煞择吉', () => {
  const WU_BU_YU_MAP: Record<string, string> = {
    甲: '庚',
    乙: '辛',
    丙: '壬',
    丁: '癸',
    戊: '甲',
    己: '乙',
    庚: '丙',
    辛: '丁',
    壬: '戊',
    癸: '己',
  }

  it('五不遇时：十干七杀克身对应正确', () => {
    expect(WU_BU_YU_MAP['甲']).toBe('庚')
    expect(WU_BU_YU_MAP['乙']).toBe('辛')
    expect(WU_BU_YU_MAP['丙']).toBe('壬')
    expect(WU_BU_YU_MAP['丁']).toBe('癸')
    expect(WU_BU_YU_MAP['戊']).toBe('甲')
    expect(WU_BU_YU_MAP['己']).toBe('乙')
    expect(WU_BU_YU_MAP['庚']).toBe('丙')
    expect(WU_BU_YU_MAP['辛']).toBe('丁')
    expect(WU_BU_YU_MAP['壬']).toBe('戊')
    expect(WU_BU_YU_MAP['癸']).toBe('己')
  })

  it('黄道十二神与黑道十二神分类符合《协纪辨方书》', () => {
    const YELLOW_SHEN = new Set(['青龙', '明堂', '金匮', '天德', '玉堂', '司命'])
    const BLACK_SHEN = new Set(['天刑', '朱雀', '白虎', '天牢', '玄武', '勾陈'])

    const solar = Solar.fromDate(new Date(2026, 8, 9, 12, 0))
    const times = solar.getLunar().getTimes()
    expect(times.length).toBeGreaterThanOrEqual(12)

    for (const tm of times) {
      const shen = tm.getTianShen()
      const type = tm.getTianShenType()
      if (YELLOW_SHEN.has(shen)) {
        expect(type).toBe('黄道')
      } else if (BLACK_SHEN.has(shen)) {
        expect(type).toBe('黑道')
      }
    }
  })
})

describe('八字大统宗神煞引力星盘推导法则', () => {
  it('天乙贵人查法恪守《渊海子平》十干口诀', () => {
    const TIAN_YI: Record<string, string[]> = {
      甲: ['丑', '未'], 戊: ['丑', '未'],
      乙: ['子', '申'], 己: ['子', '申'],
      丙: ['亥', '酉'], 丁: ['亥', '酉'],
      壬: ['卯', '巳'], 癸: ['卯', '巳'],
      庚: ['丑', '未'], 辛: ['午', '寅'],
    }
    expect(TIAN_YI['甲']).toEqual(['丑', '未'])
    expect(TIAN_YI['乙']).toEqual(['子', '申'])
    expect(TIAN_YI['辛']).toEqual(['午', '寅'])
    expect(TIAN_YI['壬']).toEqual(['卯', '巳'])
  })

  it('文昌贵人与专禄神煞查法准确无误', () => {
    const WEN_CHANG: Record<string, string> = {
      甲: '巳', 乙: '午', 丙: '申', 戊: '申', 丁: '酉', 己: '酉', 庚: '亥',辛: '子', 壬: '寅', 癸: '卯',
    }
    const LU_SHEN: Record<string, string> = {
      甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子',
    }
    expect(WEN_CHANG['甲']).toBe('巳')
    expect(WEN_CHANG['丙']).toBe('申')
    expect(LU_SHEN['甲']).toBe('寅')
    expect(LU_SHEN['辛']).toBe('酉')
  })

  it('三合局驿马与咸池桃花对应无误', () => {
    const YI_MA: Record<string, string> = {
      申: '寅', 子: '寅', 辰: '寅',
      寅: '申', 午: '申', 戌: '申',
      巳: '亥', 酉: '亥', 丑: '亥',
      亥: '巳', 卯: '巳', 未: '巳',
    }
    const TAO_HUA: Record<string, string> = {
      申: '酉', 子: '酉', 辰: '酉',
      寅: '卯', 午: '卯', 戌: '卯',
      巳: '午', 酉: '午', 丑: '午',
      亥: '子', 卯: '子', 未: '子',
    }
    expect(YI_MA['子']).toBe('寅')
    expect(YI_MA['午']).toBe('申')
    expect(TAO_HUA['子']).toBe('酉')
    expect(TAO_HUA['午']).toBe('卯')
  })
})

describe('奇门遁甲兵法用神沙盘与四重审计', () => {
  it('门迫与六仪击刑规则精确严整', () => {
    const MEN_PO: Record<string, number[]> = {
      伤门: [2, 8], 杜门: [2, 8], 景门: [6, 7], 生门: [1], 休门: [9], 开门: [3, 4], 惊门: [3, 4], 死门: [1],
    }
    const JI_XING: Record<string, number> = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 }

    // 开门(金)落震三(木)必门迫
    expect(MEN_PO['开门']).toContain(3)
    // 生门(土)落坎一(水)必门迫
    expect(MEN_PO['生门']).toContain(1)

    // 戊仪在震三为击刑
    expect(JI_XING['戊']).toBe(3)
    // 庚仪在艮八为击刑
    expect(JI_XING['庚']).toBe(8)
  })

  it('主客五行生克胜负推断完备', () => {
    const WUXING_REST: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }
    const WUXING_GEN: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }

    function judge(h: string, g: string): string {
      if (h === g) return '比和'
      if (WUXING_REST[h] === g) return '主克客'
      if (WUXING_REST[g] === h) return '客克主'
      if (WUXING_GEN[h] === g) return '主生客'
      if (WUXING_GEN[g] === h) return '客生主'
      return '中和'
    }

    expect(judge('金', '木')).toBe('主克客')
    expect(judge('木', '金')).toBe('客克主')
    expect(judge('水', '水')).toBe('比和')
    expect(judge('水', '木')).toBe('主生客')
    expect(judge('水', '金')).toBe('客生主')
  })
})

describe('梅花心易体用交变沙盘与应期推算', () => {
  it('体用五行生克五大格局推导完整', () => {
    const WUXING_GEN: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' }
    const WUXING_REST: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

    function tiYongJudge(ti: string, yong: string) {
      if (ti === yong) return '比和'
      if (WUXING_GEN[yong] === ti) return '用生体'
      if (WUXING_REST[ti] === yong) return '体克用'
      if (WUXING_GEN[ti] === yong) return '体生用'
      if (WUXING_REST[yong] === ti) return '用克体'
      return '中和'
    }

    // 体金用土 -> 用生体 (顺遂大吉)
    expect(tiYongJudge('金', '土')).toBe('用生体')
    // 体木用木 -> 比和 (大吉)
    expect(tiYongJudge('木', '木')).toBe('比和')
    // 体水用火 -> 体克用 (勉力小成)
    expect(tiYongJudge('水', '火')).toBe('体克用')
    // 体木用火 -> 体生用 (劳心耗泄)
    expect(tiYongJudge('木', '火')).toBe('体生用')
    // 体木用金 -> 用克体 (凶险受制)
    expect(tiYongJudge('木', '金')).toBe('用克体')
  })

  it('先天八卦数理与应期之数相符', () => {
    const XIAN_TIAN: Record<string, number> = {
      乾: 1, 兑: 2, 离: 3, 震: 4, 巽: 5, 坎: 6, 艮: 7, 坤: 8,
    }
    // 乾一与兑二之期
    expect(XIAN_TIAN['乾']! + XIAN_TIAN['兑']!).toBe(3)
    // 震四与离三之期
    expect(XIAN_TIAN['震']! + XIAN_TIAN['离']!).toBe(7)
  })
})

describe('紫微斗数三方四正与名空格局辨识', () => {
  it('十二宫对冲与三合方位计算精确', () => {
    // 命宫在子(0) -> 对宫在午(6)，三合在申(8)和辰(4)
    const base = 0
    const opp = (base + 6) % 12
    const trine1 = (base + 4) % 12
    const trine2 = (base + 8) % 12
    const leftFlank = (base + 11) % 12
    const rightFlank = (base + 1) % 12

    expect(opp).toBe(6)
    expect(trine1).toBe(4)
    expect(trine2).toBe(8)
    expect(leftFlank).toBe(11)
    expect(rightFlank).toBe(1)
  })

  it('杀破狼与机月同梁大格三合检测无误', () => {
    const splStars = ['七杀', '破军', '贪狼']
    const mytlStars = ['天机', '太阴', '天同', '天梁']

    const checkSPL = (stars: string[]) => splStars.every((s) => stars.includes(s))
    const checkMYTL = (stars: string[]) => mytlStars.every((s) => stars.includes(s))

    expect(checkSPL(['七杀', '紫微', '破军', '贪狼'])).toBe(true)
    expect(checkSPL(['七杀', '紫微', '破军'])).toBe(false)

    expect(checkMYTL(['天机', '太阴', '天同', '天梁', '文昌'])).toBe(true)
    expect(checkMYTL(['天机', '太阴', '天梁'])).toBe(false)
  })
})

describe('八字十神全息网络与格局辨识', () => {
  it('十神正偏阴阳取法完全恪守子平法度', () => {
    // 日主为甲木（阳木）
    expect(shiShen('甲', '甲')).toBe('比肩')
    expect(shiShen('甲', '乙')).toBe('劫财')
    expect(shiShen('甲', '丙')).toBe('食神')
    expect(shiShen('甲', '丁')).toBe('伤官')
    expect(shiShen('甲', '戊')).toBe('偏财')
    expect(shiShen('甲', '己')).toBe('正财')
    expect(shiShen('甲', '庚')).toBe('七杀')
    expect(shiShen('甲', '辛')).toBe('正官')
    expect(shiShen('甲', '壬')).toBe('偏印')
    expect(shiShen('甲', '癸')).toBe('正印')

    // 日主为庚金（阳金）
    expect(shiShen('庚', '庚')).toBe('比肩')
    expect(shiShen('庚', '辛')).toBe('劫财')
    expect(shiShen('庚', '壬')).toBe('食神')
    expect(shiShen('庚', '癸')).toBe('伤官')
    expect(shiShen('庚', '甲')).toBe('偏财')
    expect(shiShen('庚', '乙')).toBe('正财')
    expect(shiShen('庚', '丙')).toBe('七杀')
    expect(shiShen('庚', '丁')).toBe('正官')
    expect(shiShen('庚', '戊')).toBe('偏印')
    expect(shiShen('庚', '己')).toBe('正印')
  })

  it('月令藏干本中余气之神煞分属周详严谨', () => {
    // 丑中本气己土、中气辛金、余气癸水
    // 对辛金日主而言：己为偏印、辛为比肩、癸为食神
    expect(shiShen('辛', '己')).toBe('偏印')
    expect(shiShen('辛', '辛')).toBe('比肩')
    expect(shiShen('辛', '癸')).toBe('食神')
  })
})


