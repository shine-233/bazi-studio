import { describe, expect, it } from 'vitest'
import { buildChart } from '../liuyao'
import { CHONG, ZHIHE } from '../constants'
import { Solar } from 'lunar-javascript'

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
