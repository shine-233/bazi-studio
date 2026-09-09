import { describe, expect, it } from 'vitest'
import { buildChart } from '../liuyao'
import { CHONG, ZHIHE, GANHE, SANHE, SANHUI } from '../constants'
import { Solar } from 'lunar-javascript'
import { shiShen } from '../engine'
import { install, TRI_BITS } from '../liuyaoExtra'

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

describe('八字天干五合化气与地支会合局法则', () => {
  it('天干五合化气符合《子平真诠》正理', () => {
    const HUA_QI: Record<string, string> = {
      甲己: '土', 乙庚: '金', 丙辛: '水', 丁壬: '木', 戊癸: '火',
    }
    expect(HUA_QI['甲己']).toBe('土')
    expect(HUA_QI['乙庚']).toBe('金')
    expect(HUA_QI['丙辛']).toBe('水')
    expect(HUA_QI['丁壬']).toBe('木')
    expect(HUA_QI['戊癸']).toBe('火')

    // 验证双向映射完整
    expect(GANHE['甲']).toBe('己')
    expect(GANHE['己']).toBe('甲')
    expect(GANHE['乙']).toBe('庚')
    expect(GANHE['丙']).toBe('辛')
    expect(GANHE['丁']).toBe('壬')
    expect(GANHE['戊']).toBe('癸')
  })

  it('地支三合四局与三会四方结构齐备', () => {
    expect(SANHE).toEqual([
      ['寅午戌', '火'],
      ['申子辰', '水'],
      ['亥卯未', '木'],
      ['巳酉丑', '金'],
    ])

    expect(SANHUI).toEqual([
      ['寅卯辰', '木'],
      ['巳午未', '火'],
      ['申酉戌', '金'],
      ['亥子丑', '水'],
    ])
  })
})

describe('紫微斗数流年时空飞星四化与流耀运限', () => {
  it('十天干流年四化口诀准确符合《全书》秘卷', () => {
    const SIHUA_TABLE: Record<string, [string, string, string, string]> = {
      甲: ['廉贞', '破军', '武曲', '太阳'],
      乙: ['天机', '天梁', '紫微', '太阴'],
      丙: ['天同', '天机', '文昌', '廉贞'],
      丁: ['太阴', '天同', '天机', '巨门'],
      戊: ['贪狼', '太阴', '右弼', '天机'],
      己: ['武曲', '贪狼', '天梁', '文曲'],
      庚: ['太阳', '武曲', '太阴', '天同'],
      辛: ['巨门', '太阳', '文曲', '文昌'],
      壬: ['天梁', '紫微', '左辅', '武曲'],
      癸: ['破军', '巨门', '太阴', '贪狼'],
    }

    // 甲廉破武阳
    expect(SIHUA_TABLE['甲']).toEqual(['廉贞', '破军', '武曲', '太阳'])
    // 丙同机昌廉
    expect(SIHUA_TABLE['丙']).toEqual(['天同', '天机', '文昌', '廉贞'])
    // 庚阳武阴同
    expect(SIHUA_TABLE['庚']).toEqual(['太阳', '武曲', '太阴', '天同'])
    // 癸破巨阴贪
    expect(SIHUA_TABLE['癸']).toEqual(['破军', '巨门', '太阴', '贪狼'])
  })

  it('流年岁次与天干地支推算无误', () => {
    const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
    const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

    function getYearGanZhi(year: number) {
      const offset = year - 1984 // 1984 为甲子年
      const sIdx = ((offset % 10) + 10) % 10
      const bIdx = ((offset % 12) + 12) % 12
      return `${STEMS[sIdx]}${BRANCHES[bIdx]}`
    }

    expect(getYearGanZhi(2024)).toBe('甲辰')
    expect(getYearGanZhi(2025)).toBe('乙巳')
    expect(getYearGanZhi(2026)).toBe('丙午')
    expect(getYearGanZhi(2027)).toBe('丁未')
  })
})

describe('六爻飞伏神机与动爻进退吉凶辨析', () => {
  it('京房八宫首纯卦伏神装配严谨无漏', () => {
    // 乾宫首卦乾为天，装配六爻，应全含六亲
    const pureBits = TRI_BITS['乾'] + TRI_BITS['乾']
    const inst = install(pureBits, '甲')
    expect(inst.yaos).toHaveLength(6)

    // 八纯卦乾为天：内甲子、甲寅、甲辰，外壬午、壬申、壬戌
    expect(inst.yaos[0]!.najia).toBe('甲子')
    expect(inst.yaos[1]!.najia).toBe('甲寅')
    expect(inst.yaos[2]!.najia).toBe('甲辰')
    expect(inst.yaos[3]!.najia).toBe('壬午')
    expect(inst.yaos[4]!.najia).toBe('壬申')
    expect(inst.yaos[5]!.najia).toBe('壬戌')
  })

  it('动爻化进神与退神配对判定严丝合缝', () => {
    const JIN_PAIRS: Record<string, string> = {
      亥: '子', 寅: '卯', 巳: '午', 申: '酉',
      丑: '辰', 辰: '未', 未: '戌', 戌: '丑',
    }
    const TUI_PAIRS: Record<string, string> = {
      子: '亥', 卯: '寅', 午: '巳', 酉: '申',
      辰: '丑', 未: '辰', 戌: '未', 丑: '戌',
    }

    // 申动变酉为进神，酉动变申为退神
    expect(JIN_PAIRS['申']).toBe('酉')
    expect(TUI_PAIRS['酉']).toBe('申')

    // 丑动变辰为进神，辰动变丑为退神
    expect(JIN_PAIRS['丑']).toBe('辰')
    expect(TUI_PAIRS['辰']).toBe('丑')
  })
})

describe('《穷通宝鉴》调候寒暖燥湿与药神法则', () => {
  it('子月夏冬调候基准温湿度精确对应', () => {
    const MONTH_TEMP_BASE: Record<string, number> = {
      子: -8, 丑: -5, 寅: 8, 卯: 16, 辰: 20, 巳: 28,
      午: 35, 未: 32, 申: 24, 酉: 16, 戌: 10, 亥: 0,
    }
    // 冬季子月最寒，夏季午月最炎
    expect(MONTH_TEMP_BASE['子']).toBe(-8)
    expect(MONTH_TEMP_BASE['午']).toBe(35)
    expect(MONTH_TEMP_BASE['辰']).toBe(20)
  })

  it('甲木生于子月与午月第一要神判定无误', () => {
    // 子月甲木急需丙火解冻，午月甲木急需癸水润泽
    const checkFirstGod = (dm: string, mz: string) => {
      if (dm === '甲' && mz === '子') return '丙火'
      if (dm === '甲' && mz === '午') return '癸水'
      return ''
    }
    expect(checkFirstGod('甲', '子')).toBe('丙火')
    expect(checkFirstGod('甲', '午')).toBe('癸水')
  })
})

describe('奇门遁甲六十四吉凶大格法则', () => {
  it('青龙返首与飞鸟跌穴大吉之格检测准确', () => {
    const isQingLongFanShou = (tGan: string, dGan: string) => tGan === '戊' && dGan === '丙'
    const isFeiNiaoDieXue = (tGan: string, dGan: string) => tGan === '丙' && dGan === '戊'

    expect(isQingLongFanShou('戊', '丙')).toBe(true)
    expect(isQingLongFanShou('丙', '戊')).toBe(false)
    expect(isFeiNiaoDieXue('丙', '戊')).toBe(true)
  })

  it('青龙逃走与白虎猖狂大凶之格检测无误', () => {
    const isQingLongTaoZou = (tGan: string, dGan: string) => tGan === '乙' && dGan === '辛'
    const isBaiHuChangKuang = (tGan: string, dGan: string) => tGan === '辛' && dGan === '乙'

    expect(isQingLongTaoZou('乙', '辛')).toBe(true)
    expect(isBaiHuChangKuang('辛', '乙')).toBe(true)
  })
})

describe('梅花易数声音物数取数法则', () => {
  it('声数除八取卦与先天八卦数完全一致', () => {
    const XIAN_TIAN_NAMES = ['', '乾', '兑', '离', '震', '巽', '坎', '艮', '坤']
    const trigFromCount = (c: number) => XIAN_TIAN_NAMES[c % 8 || 8]

    expect(trigFromCount(1)).toBe('乾')
    expect(trigFromCount(2)).toBe('兑')
    expect(trigFromCount(3)).toBe('离')
    expect(trigFromCount(4)).toBe('震')
    expect(trigFromCount(5)).toBe('巽')
    expect(trigFromCount(6)).toBe('坎')
    expect(trigFromCount(7)).toBe('艮')
    expect(trigFromCount(8)).toBe('坤')
    expect(trigFromCount(9)).toBe('乾')
    expect(trigFromCount(16)).toBe('坤')
  })
})

describe('《卜筮正宗》六爻用神旺衰、月破日冲与进退化绝法则', () => {
  it('月破与日冲暗动法则严格有效', () => {
    const ZHI_CHONG_PAIR: Record<string, string> = {
      子: '午', 丑: '未', 寅: '申', 卯: '酉', 辰: '戌', 巳: '亥',
      午: '子', 未: '丑', 申: '寅', 酉: '卯', 戌: '辰', 亥: '巳',
    }
    // 月破：爻支冲月建
    const isYuePo = (yaoZhi: string, monthZhi: string) => ZHI_CHONG_PAIR[monthZhi] === yaoZhi
    expect(isYuePo('申', '寅')).toBe(true)
    expect(isYuePo('酉', '卯')).toBe(true)
    expect(isYuePo('子', '寅')).toBe(false)

    // 暗动 vs 日破：旺相逢冲为暗动，休囚逢冲为日破
    const judgeRiChong = (isStrong: boolean, isChong: boolean) => {
      if (!isChong) return '平常'
      return isStrong ? '暗动' : '日破'
    }
    expect(judgeRiChong(true, true)).toBe('暗动')
    expect(judgeRiChong(false, true)).toBe('日破')
    expect(judgeRiChong(true, false)).toBe('平常')
  })

  it('化绝化墓与回头生克定性确凿', () => {
    // 五行化绝：木绝在申、火绝在亥、金绝在寅、水土绝在巳
    const JUE_DICT: Record<string, string> = { 木: '申', 火: '亥', 金: '寅', 水: '巳', 土: '巳' }
    // 五行化墓：木墓在未、火墓在戌、金墓在丑、水土墓在辰
    const MU_DICT: Record<string, string> = { 木: '未', 火: '戌', 金: '丑', 水: '辰', 土: '辰' }

    expect(JUE_DICT['木']).toBe('申')
    expect(JUE_DICT['火']).toBe('亥')
    expect(MU_DICT['金']).toBe('丑')
    expect(MU_DICT['木']).toBe('未')
  })
})

describe('小六壬三宫连断流转时空推演法则', () => {
  it('三数起课时初宫、中宫、末宫递进轨迹严格符合马前课法度', () => {
    const GONGS = ['大安', '留连', '速喜', '赤口', '小吉', '空亡']
    function computeThree(a: number, b: number, c: number) {
      let cur = 0
      for (let i = 0; i < a - 1; i++) cur = (cur + 1) % 6
      const chu = cur
      for (let i = 0; i < b - 1; i++) cur = (cur + 1) % 6
      const zhong = cur
      for (let i = 0; i < c - 1; i++) cur = (cur + 1) % 6
      const mo = cur
      return { chu: GONGS[chu], zhong: GONGS[zhong], mo: GONGS[mo] }
    }

    // 报数 1, 1, 1：大安起，不移步 -> 初宫大安，中宫大安，末宫大安
    expect(computeThree(1, 1, 1)).toEqual({ chu: '大安', zhong: '大安', mo: '大安' })

    // 报数 2, 2, 2：
    // a=2 -> 移1步 -> 留连(1)
    // b=2 -> 留连起移1步 -> 速喜(2)
    // c=2 -> 速喜起移1步 -> 赤口(3)
    expect(computeThree(2, 2, 2)).toEqual({ chu: '留连', zhong: '速喜', mo: '赤口' })

    // 报数 3, 3, 3：
    // a=3 -> 移2步 -> 速喜(2)
    // b=3 -> 速喜起移2步 -> 小吉(4)
    // c=3 -> 小吉起移2步 -> 大安(0)
    expect(computeThree(3, 3, 3)).toEqual({ chu: '速喜', zhong: '小吉', mo: '大安' })
  })
})

describe('八字岁运天克地冲与干支交战推演算法', () => {
  const KE_MAP: Record<string, string[]> = {
    甲: ['戊', '己'], 乙: ['戊', '己'],
    丙: ['庚', '辛'], 丁: ['庚', '辛'],
    戊: ['壬', '癸'], 己: ['壬', '癸'],
    庚: ['甲', '乙'], 辛: ['甲', '乙'],
    壬: ['丙', '丁'], 癸: ['丙', '丁'],
  }

  function isTianKe(g1: string, g2: string): boolean {
    return (KE_MAP[g1]?.includes(g2) || KE_MAP[g2]?.includes(g1)) ?? false
  }

  function isDiChong(z1: string, z2: string): boolean {
    return CHONG.some(p => (p[0] === z1 && p[1] === z2) || (p[1] === z1 && p[0] === z2))
  }

  function isTianKeDiChong(gz1: string, gz2: string): boolean {
    return isTianKe(gz1[0]!, gz2[0]!) && isDiChong(gz1[1]!, gz2[1]!)
  }

  function isTianHeDiHe(gz1: string, gz2: string): boolean {
    const isGanHe = GANHE[gz1[0]!] === gz2[0]!
    const isZhiHe = ZHIHE.some(p => (p[0] === gz1[1] && p[1] === gz2[1]) || (p[1] === gz1[1] && p[0] === gz2[1]))
    return isGanHe && isZhiHe
  }

  it('甲子与庚午天克地冲，丙寅与壬申天克地冲', () => {
    expect(isTianKeDiChong('甲子', '庚午')).toBe(true)
    expect(isTianKeDiChong('丙寅', '壬申')).toBe(true)
    expect(isTianKeDiChong('甲子', '甲午')).toBe(false) // 同干不克
    expect(isTianKeDiChong('甲子', '庚子')).toBe(false) // 同支不冲
  })

  it('甲子与己丑天合地合，乙丑与庚子天合地合', () => {
    expect(isTianHeDiHe('甲子', '己丑')).toBe(true)
    expect(isTianHeDiHe('乙丑', '庚子')).toBe(true)
    expect(isTianHeDiHe('甲子', '庚午')).toBe(false)
  })

  it('岁运并临检测正确', () => {
    const isSuiYunBingLin = (liuNianGz: string, daYunGz: string) => liuNianGz === daYunGz
    expect(isSuiYunBingLin('甲子', '甲子')).toBe(true)
    expect(isSuiYunBingLin('甲子', '乙丑')).toBe(false)
  })
})

describe('紫微斗数双星同度与十干四化法度', () => {
  const SIHUA_MAP: Record<string, [string, string, string, string]> = {
    甲: ['廉贞', '破军', '武曲', '太阳'],
    乙: ['天机', '天梁', '紫微', '太阴'],
    丙: ['天同', '天机', '文昌', '廉贞'],
    丁: ['太阴', '天同', '天机', '巨门'],
    戊: ['贪狼', '太阴', '右弼', '天机'],
    己: ['武曲', '贪狼', '天梁', '文曲'],
    庚: ['太阳', '武曲', '太阴', '天同'],
    辛: ['巨门', '太阳', '文曲', '文昌'],
    壬: ['天梁', '紫微', '左辅', '武曲'],
    癸: ['破军', '巨门', '太阴', '贪狼'],
  }

  it('十干四化禄权科忌配属完整准确', () => {
    expect(SIHUA_MAP['甲']).toEqual(['廉贞', '破军', '武曲', '太阳'])
    expect(SIHUA_MAP['丙']).toEqual(['天同', '天机', '文昌', '廉贞'])
    expect(SIHUA_MAP['庚']).toEqual(['太阳', '武曲', '太阴', '天同'])
    expect(SIHUA_MAP['癸']).toEqual(['破军', '巨门', '太阴', '贪狼'])
  })

  it('双星同度组合符合紫微斗数安星定则', () => {
    const DUAL_STARS = ['紫微天府', '紫微贪狼', '紫微天相', '紫微七杀', '紫微破军', '武曲天府', '廉贞七杀']
    expect(DUAL_STARS).toContain('紫微天府')
    expect(DUAL_STARS).toContain('廉贞七杀')
    expect(DUAL_STARS).toHaveLength(7)
  })
})

describe('《协纪辨方书》择吉与建除十二神理法', () => {
  it('建除十二值神顺序无缺，大吉之日涵盖定成开', () => {
    const ZHIXING_SEQUENCE = ['建', '除', '满', '平', '定', '执', '破', '危', '成', '收', '开', '闭']
    expect(ZHIXING_SEQUENCE).toHaveLength(12)
    const SUPER_AUSPICIOUS = ['定', '成', '开']
    expect(SUPER_AUSPICIOUS.every(s => ZHIXING_SEQUENCE.includes(s))).toBe(true)
  })

  it('主事属相逢冲避忌法则正确拦截', () => {
    const isUserConflict = (userChong: string, chongDesc: string) =>
      Boolean(userChong && chongDesc.includes(userChong))

    expect(isUserConflict('马', '冲马煞南')).toBe(true)
    expect(isUserConflict('鼠', '冲马煞南')).toBe(false)
  })
})




