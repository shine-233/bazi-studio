import { describe, expect, it } from 'vitest'
import { analyzeGlyph, glyphToChart, KANGXI_GLYPH_TABLE } from '../meihuaGlyph'

describe('邵康节字占测字算法', () => {
  it('单字测字：申字独体平分', () => {
    const res = glyphToChart('申', 7) // 午时 (7)
    expect(res.glyphA.char).toBe('申')
    expect(res.glyphA.strokes).toBe(5)
    expect(res.method).toBe('单字拆解')
    expect(res.chart.upperName).toBeDefined()
    expect(res.chart.lowerName).toBeDefined()
    expect(res.chart.movingLine).toBeGreaterThanOrEqual(1)
    expect(res.chart.movingLine).toBeLessThanOrEqual(6)
  })

  it('单字测字：梅字左右拆解', () => {
    const res = glyphToChart('梅', 5) // 辰时 (5)
    expect(res.glyphA.char).toBe('梅')
    expect(res.glyphA.structure).toBe('left-right')
    expect(res.glyphA.parts?.upperText).toBe('木')
    expect(res.glyphA.parts?.lowerText).toBe('每')
    expect(res.chart.upperName).toBe('震') // 木4画 -> 震4
  })

  it('双字测字：天下一统二字各占一卦', () => {
    const res = glyphToChart('明天', 1) // 子时 (1)
    expect(res.method).toBe('双字合占')
    expect(res.glyphA.char).toBe('明')
    expect(res.glyphB?.char).toBe('天')
    expect(res.chart.upperName).toBe('坤') // 8画 -> 坤8
    expect(res.chart.lowerName).toBe('震') // 4画 -> 震4
  })

  it('字典完整性', () => {
    expect(KANGXI_GLYPH_TABLE['申']).toBeDefined()
    expect(KANGXI_GLYPH_TABLE['问']).toBeDefined()
    const ga = analyzeGlyph('问')
    expect(ga.structure).toBe('top-bottom')
  })
})
