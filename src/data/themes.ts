/** 全站皮肤：每套主题的变量在 global.css 中成套定义，内部色板自洽 */
import { ref } from 'vue'

export interface ThemeDef {
  id: string
  nameCn: string
  note: string
  /** 主题选择器里的小色卡（主底 / 强调 / 辅助） */
  swatch: [string, string, string]
}

export const THEMES: ThemeDef[] = [
  { id: 'xuan', nameCn: '朱墨刻本', note: '竹纸黑墨，朱批在侧', swatch: ['#e9eae4', '#b8362b', '#2a5a78'] },
  { id: 'yue', nameCn: '月白道袍', note: '月白如洗，靛青入鬓', swatch: ['#e6eaee', '#23557f', '#a8402f'] },
  { id: 'zhu', nameCn: '碑拓朱印', note: '墨底拓白，朱印压角', swatch: ['#17181a', '#e0705f', '#7ea8bf'] },
  { id: 'shui', nameCn: '松烟水墨', note: '宣纸纯墨，只留一印', swatch: ['#eeece5', '#33332c', '#9e4436'] },
  { id: 'zi', nameCn: '紫霄星穹', note: '紫墨为底，藤纸落笔', swatch: ['#16141c', '#b49ae0', '#86bfae'] },
  { id: 'qing', nameCn: '青梅烟雨', note: '松绿沉墨，梅黄点染', swatch: ['#141a16', '#d8b45c', '#8fbfa2'] },
]

const KEY = 'bs-theme'

/** 响应式主题 id：像素组件（牌背/吉祥物）据此联动换色 */
export const themeId = ref('xuan')

/** 像素资产的主题化配色：R 道袍主色 · D 辅色 · Y 饰金。
    v3 起像素精灵只出现在「道长图鉴」这类它本该在的地方，不再全站漂浮。 */
export const THEME_SPRITE_PALS: Record<string, { R: string; D: string; Y: string }> = {
  xuan: { R: '#b8362b', D: '#2a5a78', Y: '#8c2b22' },
  yue: { R: '#23557f', D: '#a8402f', Y: '#17405f' },
  zhu: { R: '#e0705f', D: '#7ea8bf', Y: '#ee8877' },
  shui: { R: '#33332c', D: '#9e4436', Y: '#14140f' },
  zi: { R: '#b49ae0', D: '#86bfae', Y: '#d3c4f0' },
  qing: { R: '#d8b45c', D: '#8fbfa2', Y: '#ecd08a' },
}

export function currentTheme(): string {
  try {
    const t = localStorage.getItem(KEY)
    return THEMES.some((x) => x.id === t) ? t! : 'xuan'
  } catch {
    return 'xuan'
  }
}

export function applyTheme(id: string): void {
  if (!THEMES.some((x) => x.id === id)) return
  themeId.value = id
  document.documentElement.dataset.theme = id
  try {
    localStorage.setItem(KEY, id)
  } catch { /* noop */ }
}

export function initTheme(): string {
  const t = currentTheme()
  themeId.value = t
  document.documentElement.dataset.theme = t
  return t
}
