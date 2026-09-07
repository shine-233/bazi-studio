import { Element } from '../lib/constants'

/**
 * 体素调色 · v3「朱墨刻本」
 * v2 这里是 16 个硬编码十六进制（#7bc47f 绿、#ef7d57 橙、#e8c473 金…），
 * 六套纸墨换皮时一动不动——三维场景里那五个模型永远是同一副颜色。
 * v3 只记「哪一支五行、第几档明暗」，真实色值由 VoxelWuxing 在运行时
 * 从 --wood / --fire / --earth / --metal / --water 读，跟着主题走。
 *
 * k = 0 为该五行的本色；k < 0 逐档压暗（背光面、树干、山石）；
 * k > 0 逐档提亮（火心、浪花、元宝镶边）。
 */
export interface VoxelRole { el: Element; k: number }

export const VOXEL_ROLE: Record<string, VoxelRole> = {
  // 木：叶面本色 / 暗叶 / 树干（借土的暗档，木自土出）
  G: { el: '木', k: 0 }, g: { el: '木', k: -1 }, T: { el: '土', k: -2 },
  // 火：焰身 / 焰心 / 焰尖
  F: { el: '火', k: 0 }, f: { el: '火', k: 1 }, Y: { el: '火', k: 2 },
  // 土：山体 / 阴面 / 岩层
  E: { el: '土', k: 0 }, e: { el: '土', k: -1 }, R: { el: '土', k: -2 },
  // 金：元宝本色 / 阴面 / 镶边（借土的亮档，取其暖）
  M: { el: '金', k: 0 }, m: { el: '金', k: -1 }, O: { el: '土', k: 1 },
  // 水：浪身 / 深水 / 浪花
  W: { el: '水', k: 0 }, w: { el: '水', k: -1 }, C: { el: '水', k: 2 },
}

const TREE = [
  '....gGGGg...',
  '...GGGGGGG..',
  '..GGGGGGGGG.',
  '.GGGGgGGGGG.',
  '..GGGGGGGG..',
  '...gGGGGg...',
  '.....TT.....',
  '.....TT.....',
  '.....TT.....',
  '.....TT.....',
  '....TTTT....',
]
const FLAME = [
  '.....Y......',
  '....YY......',
  '....YYF.....',
  '...YFFf.....',
  '...FFff.....',
  '..FFFffF....',
  '..Ffffff....',
  '.FfffffF....',
  '.Fffffff....',
  '.fFfffFf....',
  '..fffff.....',
]
const MOUNTAIN = [
  '......E.....',
  '.....EEE....',
  '....EEeEE...',
  '...EEeeeEE..',
  '..EEeeRReEE.',
  '.EEeeeeReEE.',
  'EEeeRRRRRREE',
  'EeeeeRRReeeE',
  'EeeeeeeeeeeE',
  'EEEEEEEEEEEE',
]
const INGOT = [
  '............',
  '............',
  '...OOOOOO...',
  '..OMMMMMMO..',
  '.OMMmmmmMMO.',
  'OMmmmmmmmMmO',
  'OMmmmmmmmMmO',
  '.OMMmmmmMMO.',
  '..OOMMMMmO..',
  '....OOOO....',
]
const WAVE = [
  '............',
  '..WWWW......',
  '.WwwwwWWW...',
  'WwwCCwwwwwW.',
  '.WwwwwwwwwW.',
  '..WWwwwwWW..',
  '.wWWwwwwWWw.',
  'WwwwwCCwwwwW',
  'WwwwwwCwwwwW',
  '.WWwwwwwwWW.',
]

export const WUXING_SPRITES: Record<Element, string[]> = {
  木: TREE,
  火: FLAME,
  土: MOUNTAIN,
  金: INGOT,
  水: WAVE,
}

export interface Voxel { x: number; y: number; el: Element; k: number }

export function elementVoxels(e: Element): Voxel[] {
  const out: Voxel[] = []
  const sprite = WUXING_SPRITES[e]!
  sprite.forEach((row, y) => {
    row.split('').forEach((ch, x) => {
      const role = VOXEL_ROLE[ch]
      if (role && ch !== '.') out.push({ x, y, el: role.el, k: role.k })
    })
  })
  return out
}

export const SHENG_CYCLE: Array<[Element, Element]> = [['木', '火'], ['火', '土'], ['土', '金'], ['金', '水'], ['水', '木']]
export const KE_CYCLE: Array<[Element, Element]> = [['木', '土'], ['土', '水'], ['水', '火'], ['火', '金'], ['金', '木']]
