/**
 * 云鹤观灵签 · 六十支
 * 前三十六支为七言体，后二十四支由「观卜」五绝签并入，统一为同一套格式。
 * 抽签按「日期 + 签筒种子」哈希决定，同一天同一支，全站一致。
 */

import { SIGNS as ORACLE_SIGNS } from './oracleData'

export type Tier = '上吉' | '中吉' | '平' | '小警'

export interface Sign {
  no: number
  tier: Tier
  /** 竖排诗句，两行七言或四行五绝 */
  poem: string[]
  note: string
  doText: string
  dontText: string
}

export const SIGNS: Sign[] = [
  {
    no: 1,
    tier: '上吉',
    poem: ['云开千里月当楼', '一棹春风到渡头'],
    note: '压了许久的雾散了。等的那个人、问的那件事，这几天会有准信。船到了渡口，你只管抬脚上去。',
    doText: '启程、签约、把话说开',
    dontText: '磨蹭',
  },
  {
    no: 2,
    tier: '中吉',
    poem: ['老树着花无丑枝', '旧瓮新醅自有期'],
    note: '别嫌手里的东西旧。那门手艺、那段关系、那个搁置的计划，底子还在，缓一缓就回甘。',
    doText: '修旧、续缘、重启旧业',
    dontText: '喜新厌旧',
  },
  {
    no: 3,
    tier: '平',
    poem: ['檐雨滴阶声细细', '闲人莫问几时晴'],
    note: '天要下雨，让它下。今天不适合催促任何事，也不适合催自己。听听声音就过去了。',
    doText: '收拾屋子、还小额人情',
    dontText: '赶工、赶路',
  },
  {
    no: 4,
    tier: '中吉',
    poem: ['灯下裁书寄远人', '纸短情长字字真'],
    note: '有话就直说，写信也好、当面也好。你憋了很久的那句，对方其实一直在等。',
    doText: '表白、道歉、主动联络',
    dontText: '绕弯子',
  },
  {
    no: 5,
    tier: '小警',
    poem: ['急水行舟篙打滑', '不如泊岸看烟霞'],
    note: '这阵子的水有点急，硬撑容易翻船。退半步不是输，是给自己找块站稳的地方。',
    doText: '缓办大事、先睡好觉',
    dontText: '赌气硬来',
  },
  {
    no: 6,
    tier: '中吉',
    poem: ['山寺钟声隔水闻', '行人到此自停轮'],
    note: '有贵人，但不一定出手帮你——他只是在合适的时候说了句合适的话，你要听得见。',
    doText: '多听少辩、拜会长辈',
    dontText: '逞口舌之快',
  },
  {
    no: 7,
    tier: '上吉',
    poem: ['金鳞岂是池中物', '一遇风云便化龙'],
    note: '平台给你了，风口也到了。之前攒的本事这回都用得上，别客气。',
    doText: '应考、面试、接大活',
    dontText: '妄自菲薄',
  },
  {
    no: 8,
    tier: '平',
    poem: ['磨刀不误砍柴工', '且待秋深试锋芒'],
    note: '准备期还没走完，急也无用。把工具磨亮、把功课做足，到时候自然手起刀落。',
    doText: '学习、练基本功',
    dontText: '提前交卷',
  },
  {
    no: 9,
    tier: '中吉',
    poem: ['邻家灯火夜来温', '一碗热汤暖客魂'],
    note: '最近的暖意来自身边人：家人、老友、楼下熟识的小店。多走动走动，福气在烟火里。',
    doText: '回家吃饭、探望故人',
    dontText: '闭门不出',
  },
  {
    no: 10,
    tier: '小警',
    poem: ['莫向歧途问去程', '回头即是旧山青'],
    note: '有一条路看着近，其实是绕远的。心里那点犹豫不是胆小，是提醒。',
    doText: '止损、回头、听劝',
    dontText: '将错就错',
  },
  {
    no: 11,
    tier: '中吉',
    poem: ['春园移得异花栽', '他日庭前次第开'],
    note: '新东西进门的兆头：新工作、新伙伴、新爱好。刚种下看不出什么，浇水就好。',
    doText: '尝试新路子、结识新人',
    dontText: '急于求成',
  },
  {
    no: 12,
    tier: '平',
    poem: ['秤平斗满不亏人', '小利让三分心安'],
    note: '该让人处且让人，账面上吃了点小亏，换来的是长久太平。这笔账不亏。',
    doText: '让利、和解、认个小错',
    dontText: '斤斤计较',
  },
  {
    no: 13,
    tier: '上吉',
    poem: ['久旱逢霖苗自苏', '开门笑纳四时福'],
    note: '困了很久的事开始松动。好消息未必轰烈，可能就是一句“行，就这么办”。',
    doText: '推进搁置已久的事',
    dontText: '疑神疑鬼',
  },
  {
    no: 14,
    tier: '平',
    poem: ['古井无波映月明', '人间有味是清宁'],
    note: '没有波澜就是最好的波澜。守着眼前的一亩三分地，把日子过匀实。',
    doText: '规律作息、存点钱',
    dontText: '折腾',
  },
  {
    no: 15,
    tier: '中吉',
    poem: ['渡口潮平舟自横', '不须摇橹自前行'],
    note: '借势。大环境推着你走的时候，少用力、多搭车，比闷头划桨快得多。',
    doText: '跟对人、顺势而为',
    dontText: '逆势硬扛',
  },
  {
    no: 16,
    tier: '小警',
    poem: ['镜里霜华惊岁晚', '莫将岁月付闲棋'],
    note: '时间过得比你以为的快。那句“以后再说”，已经可以说“这次就算了”了。',
    doText: '定个死线、立刻做一件',
    dontText: '再拖一年',
  },
  {
    no: 17,
    tier: '中吉',
    poem: ['石上清泉漱玉鸣', '源头活水自天成'],
    note: '灵感、财源、人脉，都是活水。堵住的是出口而不是源头，去把出口疏通就好。',
    doText: '输出、表达、开源',
    dontText: '自我封闭',
  },
  {
    no: 18,
    tier: '平',
    poem: ['市声喧处且低眉', '各人有各自的碑'],
    note: '别人的热闹与你无关，你的节奏也不必对谁交代。少刷手机，多看自己的路。',
    doText: '专注己事、减少比较',
    dontText: '眼红、跟风',
  },
  {
    no: 19,
    tier: '上吉',
    poem: ['雪尽青山现马蹄', '一路梅花一路泥'],
    note: '路是有的，泥也是有的。好事不会干干净净地来，带着点麻烦才显得真。',
    doText: '动身、拍板、领功',
    dontText: '嫌麻烦',
  },
  {
    no: 20,
    tier: '平',
    poem: ['灶冷方知柴米贵', '添薪何若早归炊'],
    note: '有些成本是省出来的。与其在外面耗着，不如回家把日子过仔细。',
    doText: '记账、节流、早睡',
    dontText: '铺张、熬夜',
  },
  {
    no: 21,
    tier: '中吉',
    poem: ['雁阵南飞头雁稳', '随行万里不劳神'],
    note: '跟着靠谱的人走，省心省力。这段时间不必当头雁，站好队列就是本事。',
    doText: '入伙、协作、抱团',
    dontText: '单打独斗',
  },
  {
    no: 22,
    tier: '小警',
    poem: ['双头蛇影杯中过', '疑心生出暗鬼多'],
    note: '很多坏事只发生在想象里。求证一次，胜过胡思乱想十次。',
    doText: '当面问清楚',
    dontText: '脑补、猜忌',
  },
  {
    no: 23,
    tier: '中吉',
    poem: ['荒径锄开见旧碑', '前人手泽尚依稀'],
    note: '你正在做的事，前人做过并且留下了记号。找到它，能少走很多弯路。',
    doText: '查资料、请教前辈',
    dontText: '闭门造车',
  },
  {
    no: 24,
    tier: '平',
    poem: ['风过竹林留竹语', '事过心田莫留痕'],
    note: '过去的事让它过去，翻篇的速度决定了你下一章的开局质量。',
    doText: '放下、原谅、断舍离',
    dontText: '翻旧账',
  },
  {
    no: 25,
    tier: '上吉',
    poem: ['丹桂飘香月正圆', '蟾宫折桂在眼前'],
    note: '考试、评审、竞标、晋升——近期有一场“摘果子”式的胜利在等你，伸手的姿势要对。',
    doText: '应考、述职、冲刺',
    dontText: '临阵退缩',
  },
  {
    no: 26,
    tier: '平',
    poem: ['细雨湿衣看不见', '闲花落地听无声'],
    note: '有些变化悄悄发生了：身体的、感情的、账上的。细心一点，趁早打理。',
    doText: '体检、盘点、复盘',
    dontText: '粗心大意',
  },
  {
    no: 27,
    tier: '中吉',
    poem: ['野渡无人舟自横', '静候佳客渡春江'],
    note: '机会还没露面，但船已经备好了。把自己收拾利索，客人自然上门。',
    doText: '备货、打磨作品集',
    dontText: '空等、躺平',
  },
  {
    no: 28,
    tier: '小警',
    poem: ['满斟之酒易倾覆', '话到唇边留三分'],
    note: '满招损。合同条款、酒后承诺、群里的牢骚，都要留有余地。',
    doText: '谨言、审慎签字',
    dontText: '说满话、拍胸脯',
  },
  {
    no: 29,
    tier: '中吉',
    poem: ['药圃亲锄病叶稀', '一身轻健胜药医'],
    note: '病灶找到了就是好事，哪怕过程疼一点。拔掉烂叶子，整株都精神。',
    doText: '解决积怨、处理隐患',
    dontText: '讳疾忌医',
  },
  {
    no: 30,
    tier: '平',
    poem: ['棋至中盘无一杀', '细看处处皆可活'],
    note: '局面僵住不代表输了。换只眼看，到处是活口；关键是先别掀桌子。',
    doText: '换个思路、再谈一轮',
    dontText: '意气用事',
  },
  {
    no: 31,
    tier: '上吉',
    poem: ['沧海月明珠有泪', '曾经辛苦终成辉'],
    note: '以前咽下去的那些苦，正在变成你的光泽。有人看见了，并且愿意为它出价。',
    doText: '展示成果、谈价钱',
    dontText: '自贬身价',
  },
  {
    no: 32,
    tier: '平',
    poem: ['邻翁种豆我得荫', '坐享其成莫忘恩'],
    note: '最近沾了不少光，有些是别人替你扛的。记得回头道谢，礼多人不怪。',
    doText: '致谢、回礼、请客',
    dontText: '理所当然',
  },
  {
    no: 33,
    tier: '中吉',
    poem: ['破庙重修梁柱正', '香烟再起不求人'],
    note: '根基修好了，运气是自己长出来的。这段日子宜打地基，不宜放烟花。',
    doText: '夯实基础、立规矩',
    dontText: '走捷径',
  },
  {
    no: 34,
    tier: '小警',
    poem: ['夜航船小载千金', '风浪一来难转身'],
    note: '摊子铺太大了，船就会吃水过深。卸掉一半，剩下的才运得动。',
    doText: '减负、收缩、聚焦',
    dontText: '加杠杆、接新活',
  },
  {
    no: 35,
    tier: '中吉',
    poem: ['稚子学书墨满襟', '歪斜字里见天真'],
    note: '新手期的好处是可以理直气壮地笨。大胆写坏第一张纸，进步藏在里面。',
    doText: '学新东西、带新人',
    dontText: '怕出丑',
  },
  {
    no: 36,
    tier: '上吉',
    poem: ['千帆过尽始安然', '灯火阑珊是故园'],
    note: '兜兜转转一圈，答案还是在最初的地方：那个人、那件事、那座城。回去看看吧。',
    doText: '回归初心、兑现旧约',
    dontText: '再折腾一圈',
  },
]

export const TIER_STYLE: Record<Tier, { color: string; label: string }> = {
  上吉: { color: 'var(--gold)', label: '上吉 · 大顺' },
  中吉: { color: 'var(--teal)', label: '中吉 · 向好' },
  平: { color: 'var(--dim)', label: '平签 · 守常' },
  小警: { color: 'var(--red)', label: '小警 · 宜慎' },
}

/** 观卜五绝签 → 统一格式的映射表（等级归并 + 补宜忌） */
const ORACLE_CONVERT: Array<{ tier: Tier; doText: string; dontText: string }> = [
  { tier: '上吉', doText: '捡起搁置的事、顺势启程', dontText: '犹豫观望' },
  { tier: '中吉', doText: '扎根、打基础', dontText: '急于求成' },
  { tier: '平', doText: '守住已有的', dontText: '贪多冒进' },
  { tier: '中吉', doText: '咬牙过坎，最难处已近', dontText: '半途而废' },
  { tier: '平', doText: '顾好基本盘、多陪人', dontText: '折腾新摊子' },
  { tier: '中吉', doText: '主动联络旧友', dontText: '等对方先开口' },
  { tier: '平', doText: '琐事一件件来', dontText: '越乱越急' },
  { tier: '上吉', doText: '多开口问一句', dontText: '闷头等机会上门' },
  { tier: '中吉', doText: '继续磨自己', dontText: '急着证明自己' },
  { tier: '平', doText: '料理家门口的事', dontText: '远行、大动干戈' },
  { tier: '中吉', doText: '耐心等收成', dontText: '临门变卦' },
  { tier: '平', doText: '盯好自己的航道', dontText: '与人攀比' },
  { tier: '上吉', doText: '坚持到见分晓', dontText: '功亏一篑' },
  { tier: '平', doText: '看清脚下、行得正', dontText: '心虚冒进' },
  { tier: '中吉', doText: '大方接住好意', dontText: '谦虚过头错失机会' },
  { tier: '中吉', doText: '借力使力', dontText: '一个人硬扛' },
  { tier: '平', doText: '少争执、多吃饭', dontText: '争闲气' },
  { tier: '平', doText: '想清最坏结果再落子', dontText: '落子后反悔' },
  { tier: '上吉', doText: '往外走一步', dontText: '缩在舒适区里' },
  { tier: '中吉', doText: '收下人情与进项', dontText: '客套推辞' },
  { tier: '平', doText: '找准病根慢慢调', dontText: '硬扛拖延' },
  { tier: '中吉', doText: '给误会一点时间', dontText: '急着辩解' },
  { tier: '中吉', doText: '报名应考、动笔写', dontText: '荒废功课' },
  { tier: '平', doText: '在旧底子上翻新', dontText: '推倒重来' },
]

/** 全量签池：三十六支七言 + 二十四支五绝（并入后统一编号） */
export const ALL_SIGNS: Sign[] = [
  ...SIGNS,
  ...ORACLE_SIGNS.map((s, i) => ({
    no: SIGNS.length + i + 1,
    tier: ORACLE_CONVERT[i]!.tier,
    poem: s.poem,
    note: s.jie,
    doText: ORACLE_CONVERT[i]!.doText,
    dontText: ORACLE_CONVERT[i]!.dontText,
  })),
]

/** 稳定哈希：同一天同一支签 */
export function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function drawSign(dateKey: string): Sign {
  const idx = hashStr('yunheguan:' + dateKey) % ALL_SIGNS.length
  return ALL_SIGNS[idx]
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
