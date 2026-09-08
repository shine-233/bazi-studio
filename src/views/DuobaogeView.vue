<script setup lang="ts">
/**
 * 案头多宝阁 · 文房古典神机总览
 * ==============================
 * 仿宋代花梨木错落多宝格（博古架）。
 * 集中供奉与交互展现天机阁 12 大古典物理微推演重器。
 * 支持 3D 悬停透视、请宝入案实时把玩、声学物性联动与一键直达深层工坊。
 */
import { computed, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const router = useRouter()

type Category = 'all' | 'divine' | 'ink' | 'music'

interface Treasure {
  id: string
  name: string
  dynasty: string
  category: 'divine' | 'ink' | 'music'
  tag: string
  route: string
  quote: string
  source: string
  desc: string
  icon: string
  size: 'large' | 'tall' | 'wide' | 'standard'
}

const TREASURES: Treasure[] = [
  {
    id: 'sphere',
    name: '大宋浑天黄道仪',
    dynasty: '宋 · 元丰年间',
    category: 'divine',
    tag: '天象神机',
    route: '/',
    quote: '浑天如鸡子，天体圆如弹丸，地如中黄。',
    source: '张衡《浑天仪图注》',
    desc: '三辰仪、六合仪、四游仪三重铜环同心嵌套，测定二十八宿度数与二十四节气黄道运行。',
    icon: '🪐',
    size: 'large',
  },
  {
    id: 'abacus',
    name: '古法红木算盘',
    dynasty: '明 · 柯尚迁《数学通轨》',
    category: 'divine',
    tag: '数术算法',
    route: '/shuzi',
    quote: '运筹帷幄之中，决胜千里之外。珠动则机发，算穷则理明。',
    source: '《算法统宗》',
    desc: '传统二五档红木算盘，上二珠下五珠，纯正滑动碰撞木声，与梅花易数变卦双向贯通。',
    icon: '🧮',
    size: 'wide',
  },
  {
    id: 'scale',
    name: '象牙刻度称骨戥秤',
    dynasty: '唐 · 袁天罡',
    category: 'divine',
    tag: '命量衡器',
    route: '/chart',
    quote: '平生福禄是前定，骨重千斤知命数。力矩守恒，秤毫克析。',
    source: '《袁天罡称骨歌》',
    desc: '精准复刻古代司南戥秤力矩平衡物理，象牙细杆、黄铜砣盘与十六两制分星刻度。',
    icon: '⚖️',
    size: 'tall',
  },
  {
    id: 'coins',
    name: '开元通宝三钱',
    dynasty: '唐 · 贞观武德',
    category: 'divine',
    tag: '六爻抛掷',
    route: '/liuyao',
    quote: '易有太极，是生两仪，两仪生四象，四象生八卦。',
    source: '《周易·系辞上》',
    desc: '三枚青铜通宝真 3D 抛掷台，抛起力学、空间翻滚与碰撞反弹，清脆金属撞击声。',
    icon: '🪙',
    size: 'standard',
  },
  {
    id: 'yarrow',
    name: '大衍蓍草四十九策',
    dynasty: '先秦 · 伏羲文王',
    category: 'divine',
    tag: '周易筮法',
    route: '/liuyao',
    quote: '大衍之数五十，其用四十有九。分而为二以象两，挂一以象三。',
    source: '《易经·系辞》',
    desc: '严格还原先秦古法大衍筮法四十九策，揲四归奇，三变而成一爻，十有八变而成卦。',
    icon: '🌿',
    size: 'tall',
  },
  {
    id: 'seal',
    name: '寿山芙蓉金石印章',
    dynasty: '明 · 文彭雪渔',
    category: 'ink',
    tag: '金石篆刻',
    route: '/seal',
    quote: '心印相契，石开见性。金石虽坚，不敌指掌虚灵之气。',
    source: '《印学心法》',
    desc: '寿山石、青田石等四大名石治印印床，钨钢刻刀物理刻痕、碎石飞溅与宣纸试钤。',
    icon: '🈴',
    size: 'standard',
  },
  {
    id: 'rubbing',
    name: '梨木经板宣纸拓印',
    dynasty: '宋 · 汴京官刻',
    category: 'ink',
    tag: '木刻拓墨',
    route: '/daily',
    quote: '梨枣刻就千载卷，朱砂拓出吉凶语。墨香浮纸，字骨如铁。',
    source: '《版刻考》',
    desc: '文人案头手工拓印台，丝绸拓包蘸朱砂涂擦，刮擦刮显蒙版与揭纸装裱翻转。',
    icon: '📜',
    size: 'wide',
  },
  {
    id: 'inkstone',
    name: '端溪老坑太史古砚',
    dynasty: '唐 · 李贺《杨生青花紫石砚歌》',
    category: 'ink',
    tag: '文房墨宝',
    route: '/settings',
    quote: '端州石工巧如神，踏天磨刀割紫云。滴水研朱，毫端生烟。',
    source: '宋 · 蔡襄《砚记》',
    desc: '水滴调润砚堂，徽州松烟墨锭圆转研磨，清析淡墨、浓墨、焦墨浓度与运笔试墨。',
    icon: '🪨',
    size: 'standard',
  },
  {
    id: 'slips',
    name: '先秦韦编竹简',
    dynasty: '战国 · 楚简',
    category: 'ink',
    tag: '简牍绳编',
    route: '/rules',
    quote: '读易韦编三绝。简策重叠，字字考据。',
    source: '《史记·孔子世家》',
    desc: '青竹编联丝绳简牍，可横向卷轴拖拽滑动，支持单根抽简审阅微物理。',
    icon: '🎋',
    size: 'large',
  },
  {
    id: 'weiqi',
    name: '榧木云子围棋台',
    dynasty: '宋 · 李昉《太平御览》',
    category: 'music',
    tag: '手谈对弈',
    route: '/weiqi',
    quote: '有客叩门都不应，满堂风雨坐看棋。略无一语相诘问，落子声如空谷磬。',
    source: '宋 · 黄庭坚',
    desc: '日向榧木古盘与云南白子黑玉云子，真落子气数与死活吃子算法，清脆金石落木音。',
    icon: '⚪',
    size: 'wide',
  },
  {
    id: 'guqin',
    name: '仲尼式五弦古琴',
    dynasty: '先秦 · 伯牙子期',
    category: 'music',
    tag: '五音治性',
    route: '/wuxing',
    quote: '大音希声，大象无形。抚宫商角徵羽，以通造化之节律。',
    source: '《乐记》',
    desc: '琴面五弦正音物理阻尼振动，拨动琴弦触发纯正古琴单音正弦波与余韵长鸣。',
    icon: '🎵',
    size: 'tall',
  },
  {
    id: 'gnomon',
    name: '青铜八尺圭表测影器',
    dynasty: '先秦 · 周髀算经',
    category: 'divine',
    tag: '天时历算',
    route: '/almanac',
    quote: '夏至日景长尺有五寸，冬至日景长丈三尺。昼夜之测，始于圭表。',
    source: '《周髀算经》',
    desc: '八尺铜表与十四尺玉圭，真太阳视运动日光投影投影角计算，二十四节气正午影长。',
    icon: '📐',
    size: 'standard',
  },
  {
    id: 'bianzhong',
    name: '曾侯乙双音青铜编钟',
    dynasty: '战国 · 曾国',
    category: 'music',
    tag: '金声玉振',
    route: '/bianzhong',
    quote: '金声以宣之，和乐以节之。一钟出双音，十二律吕通天地。',
    source: '《国语·周语下》',
    desc: '合瓦形青铜古钟，正鼓音与侧鼓音双音模式，16口青铜钟鸣响32古音，与天象律历五行深度感应。',
    icon: '🔔',
    size: 'large',
  },
  {
    id: 'luban',
    name: '六子联方鲁班锁',
    dynasty: '春秋 · 鲁班',
    category: 'divine',
    tag: '木作营造',
    route: '/sunmao',
    quote: '方圆相错，阴阳互抱。六方虽解，千变不易。',
    source: '《鲁班经匠家镜》',
    desc: '不用一钉一胶，三维空间拓扑自锁六柱木锁。暗榫交错，牵一发而动全锁。',
    icon: '🪵',
    size: 'standard',
  },
  {
    id: 'piying',
    name: '华县牛皮透雕皮影',
    dynasty: '汉唐 · 陕西华州',
    category: 'music',
    tag: '影戏演习',
    route: '/piying',
    quote: '三尺生绢做戏台，全凭十指逞诙谐。一口道尽千古事，双手对舞百万兵。',
    source: '《影戏志》',
    desc: '选用上等秦川牛皮镂雕发汗敷彩，双骨骼 IK 联动解算，三竹签操弄美猴王、关羽威武腾翻。',
    icon: '🎭',
    size: 'tall',
  },
  {
    id: 'didong',
    name: '张衡候风地动仪',
    dynasty: '东汉 · 阳嘉元年',
    category: 'divine',
    tag: '地气神机',
    route: '/didong',
    quote: '如有地动，尊则振龙，机发吐丸，而蟾蜍衔之。振声激扬，伺者因此觉知。',
    source: '《后汉书·张衡传》',
    desc: '圆径八尺青铜尊形酒樽，中有都柱倒摆微物理，傍行八道牙机关发，八龙吐丸与蟾蜍接丸。',
    icon: '🐉',
    size: 'wide',
  },
  {
    id: 'luopan',
    name: '徽州万安老字号罗盘',
    dynasty: '宋明清 · 休宁吴鲁衡',
    category: 'divine',
    tag: '天星理气',
    route: '/luopan',
    quote: '虚危之间针路明，分金透地定龙行。三十六层天地转，八奇天池鬼神惊。',
    source: '《罗经顶门针》',
    desc: '红椿木圆雕托盘，天池精钢磁针与玛瑙顶针微物理，天心十道红线，二十八宿三十六层分金。',
    icon: '🧭',
    size: 'large',
  },
  {
    id: 'yixiang',
    name: '大宋水运仪象台',
    dynasty: '北宋 · 苏颂韩公廉',
    category: 'divine',
    tag: '水力擒纵',
    route: '/yixiang',
    quote: '天衡司其平，关舌制其动。枢轮注水而进，天象与司辰同轨。',
    source: '《新仪象法要》',
    desc: '三层木构天文钟，世界最早机械擒纵器。平水壶注水积重，天衡倾欹脱扣关舌，枢轮步进十五度，司辰木人抱牌击鼓出阁。',
    icon: '⚙️',
    size: 'tall',
  },
  {
    id: 'ceramics',
    name: '大宋官窑天青瓷尊',
    dynasty: '北宋 · 汝州/修内司官窑',
    category: 'ink',
    tag: '柴窑冰裂',
    route: '/ceramics',
    quote: '雨过天晴云破处，这般颜色做将来。蟹爪断纹含玉泽，金丝铁线百圾碎。',
    source: '南宋蒋祁《陶记》',
    desc: '宋瓷巅峰之作。陶车拉坯塑形，玛瑙入釉，1280°C 还原焰玻化，出窑急冷催生千重冰裂断纹，扣之声若清磬。',
    icon: '🏺',
    size: 'tall',
  },
  {
    id: 'huozi',
    name: '北宋毕昇泥活字铁范',
    dynasty: '北宋 · 庆历布衣毕昇',
    category: 'ink',
    tag: '活版印刷',
    route: '/huozi',
    quote: '胶泥刻字，薄如钱唇。药稍镕，以平板按其面，则字平如砥。',
    source: '沈括《梦溪笔谈》',
    desc: '人类首创模块化活字印刷术。胶泥烧制活字，松脂白蜡铁范铺底，炭火烘烤平木按平，马鬃刷墨覆宣拓印，墨透纸背。',
    icon: '🔤',
    size: 'large',
  },
  {
    id: 'touguang',
    name: '西汉透光日光铜鉴',
    dynasty: '西汉 · 见日之光镜',
    category: 'divine',
    tag: '光学焦散',
    route: '/touguang',
    quote: '见日之光，天下大明。长乐未央，长毋相忘。微曲映素壁，千载字影明。',
    source: '沈括《梦溪笔谈》',
    desc: '世界光学史上不可思议之奇迹。高锡青铜冷凝收缩微曲率，镜面宏观平滑如砥，承接日光反射素壁，则镜背汉篆铭文四神毕现。',
    icon: '🪞',
    size: 'tall',
  },
  {
    id: 'zoumadeng',
    name: '大宋花梨木走马影灯',
    dynasty: '宋 · 汴京临安元夕',
    category: 'music',
    tag: '热动机巧',
    route: '/zoumadeng',
    quote: '宝马雕车香满路。凤箫声动，玉壶光转，一夜鱼龙舞。',
    source: '辛弃疾《青玉案·元夕》',
    desc: '人类最早燃气涡轮热机雏形。八角攒边花梨木灯架，红烛生热升腾，推动纸叶风轮飞旋，八骏与鱼龙剪纸在绢窗上流转飞腾。',
    icon: '🏮',
    size: 'tall',
  },
  {
    id: 'lvlu',
    name: '明代朱载堉十二律管架',
    dynasty: '明 · 万历年间',
    category: 'music',
    tag: '新法密率',
    route: '/lvlu',
    quote: '天地自然之妙，皆具于数。新法密率，十二均齐，周而复始。',
    source: '朱载堉《律学新说》',
    desc: '人类首创十二平均律（12-TET）。黄花梨律管案架，开十二次方根精微管长，密室候气葭莩之灰感应而飞，解决两千年三分损益狼音死结。',
    icon: '🎋',
    size: 'large',
  },
  {
    id: 'sinan',
    name: '汉代天然磁石司南',
    dynasty: '西汉 · 阳嘉/论衡',
    category: 'divine',
    tag: '地磁司南',
    route: '/sinan',
    quote: '司南之杓，投之于地，其柢指南。天圆地方二十四向，沈括四法缕悬为最。',
    source: '王充《论衡》/ 沈括《梦溪笔谈》',
    desc: '人类最早指南装置。天然磁石琢磨成勺，青铜地盘外方内圆二十四山，拨之自旋，摩擦减速而杓柄恒指正南；水浮缕悬首见地磁偏角。',
    icon: '🧭',
    size: 'large',
  },
  {
    id: 'rigui',
    name: '大宋汉白玉赤道日晷',
    dynasty: '宋代 · 司天监',
    category: 'divine',
    tag: '日影测时',
    route: '/rigui',
    quote: '以天极立针，以赤道置盘。春分至秋分日影在阳，秋分至冬至日影在阴。',
    source: '《宋史·天文志》',
    desc: '中国古代最高水准天文测时仪器。汉白玉须弥座，青铜晷针指极，春分阳面上盘与秋分阴面下盘交替受光，百刻初正匀速流转。',
    icon: '☀️',
    size: 'tall',
  },
  {
    id: 'staratlas',
    name: '大宋苏州石刻天文图',
    dynasty: '南宋 · 绍熙黄裳王致远',
    category: 'divine',
    tag: '巡天星盘',
    route: '/staratlas',
    quote: '天体圆如弹丸，地处天中。三垣二十八宿，周天一千四百三十四星，岁差推演千古不移。',
    source: '苏州石刻《天文图》碑文',
    desc: '现存世界最古老石刻全天星图。三垣二十八宿，赤道、黄道与银河交织，虞喜两万五千年岁差进动，极星流转。',
    icon: '🌌',
    size: 'tall',
  },
  {
    id: 'longxi',
    name: '大宋绍兴御府双鱼龙洗',
    dynasty: '南宋 · 绍兴御制',
    category: 'divine',
    tag: '四极共鸣',
    route: '/longxi',
    quote: '世有双龙洗，摩其两耳，则水涌射如汤沸，龙吟隐隐，声若钟磬。',
    source: '沈括《梦溪笔谈·乐律》',
    desc: '中国古代声学与流体共鸣至宝。双手搓摩双耳，自激驻波四极共振，激水如沸飞跃数寸，龙吟破空。',
    icon: '🐉',
    size: 'large',
  },
  {
    id: 'touhu',
    name: '大宋兽面纹青铜投壶',
    dynasty: '宋代 · 司马光《投壶新格》',
    category: 'music',
    tag: '宴饮雅戏',
    route: '/touhu',
    quote: '宴酣之乐，非丝非竹，射者中，弈者胜，觥筹交错。中者为贤，贯耳为奇。',
    source: '欧阳修《醉翁亭记》/ 司马光《投壶新格》',
    desc: '大宋士大夫宴席最高礼仪竞技。斑竹箭矢抛物激射，青铜壶颈中口与双耳刚体微碰撞，算筹记功。',
    icon: '🏺',
    size: 'tall',
  },
  {
    id: 'kelou',
    name: '北宋燕肃莲花刻漏',
    dynasty: '北宋 · 天圣八年 (1030)',
    category: 'divine',
    tag: '渴乌水钟',
    route: '/kelou',
    quote: '侧设溢流，使天池注平水壶者常均，平水壶注箭壶者恒平。莲心出箭，百刻不差。',
    source: '《宋史·律历志》燕肃《莲花漏赋》',
    desc: '世界水力机械计时之巅。渴乌铜管虹吸，平水壶侧设漫流口以保恒定水头，浮舟铜箭穿莲心而起，百刻如恒。',
    icon: '⏳',
    size: 'tall',
  },
  {
    id: 'guche',
    name: '大宋指南车与记里鼓车',
    dynasty: '北宋 · 天圣五年 (1027)',
    category: 'divine',
    tag: '齿轮差速',
    route: '/guche',
    quote: '车行一里，木人击鼓；十里，木人击镯。刻木为仙人，车行所向无常，手常指南。',
    source: '《宋史·舆服志》卢道隆、燕肃奏疏',
    desc: '人类机械文明之巅峰重器。卢道隆双层减速轮系将车轮转数变为里数自动击鼓鸣镯；燕肃机械差速齿轮箱实现空间角位移不变性负反馈。',
    icon: '🛒',
    size: 'wide',
  },
  {
    id: 'jiulian',
    name: '大宋案头九连环',
    dynasty: '宋代 · 宣和年间 (1119)',
    category: 'music',
    tag: '拓扑智巧',
    route: '/jiulian',
    quote: '横一钗，竖九环，环环相扣，贯以铜钗。解之一一，上之一一，巧者引机而落。',
    source: '宋代杨万里《九连环序》/ 周邦彦《解连环》',
    desc: '古典拓扑几何与格雷码鼻祖。九环贯以长钗，每步受前环在钗与否之严格自锁约束，解开需三百四十一功，妙趣无穷。',
    icon: '🔗',
    size: 'wide',
  },
  {
    id: 'bazhen',
    name: '诸葛孔明八阵图',
    dynasty: '三国 · 蜀汉建兴年间 (223)',
    category: 'divine',
    tag: '兵机奇门',
    route: '/bazhen',
    quote: '功盖三分国，名成八阵图。江流石不转，遗恨失吞吴。',
    source: '杜甫《八阵图》/《三国志·诸葛亮传》',
    desc: '万古军阵兵机之巅峰。鱼复江滩六十四堆玄武岩怪石森森，天覆地载八大阵式流转，群集斥候微避障动力学，飞沙走石迷障四起。',
    icon: '⚔️',
    size: 'wide',
  },
  {
    id: 'huarong',
    name: '大宋木版华容道',
    dynasty: '宋代 · 司马光《资治通鉴》',
    category: 'music',
    tag: '拓扑滑块',
    route: '/huarong',
    quote: '操从华容道步走，泥泞羸绝，兵不能行。关羽勒马而立，义释孟德。',
    source: '《三国志·魏书》/ 司马光《资治通鉴》',
    desc: '中国古代三大不可思议之益智神机。紫檀实木方块，榫卯滑槽阻尼，四卒五将护曹瞒，图论BFS寻求解题最短步数。',
    icon: '🟫',
    size: 'standard',
  },
  {
    id: 'geyuan',
    name: '魏晋刘徽割圆术',
    dynasty: '魏晋 · 景元四年 (263)',
    category: 'divine',
    tag: '极限勾股',
    route: '/geyuan',
    quote: '割之弥细，所失弥少，割之又割，以至于不可割，则与圆周合体而无所失矣。',
    source: '刘徽《九章算术注》/ 祖冲之《缀术》',
    desc: '世界数学极限思想与微积分先声。自正六边形连环割倍至正三千七十二边形，割圆化方展开，祖冲之密率355/113精密天平平衡。',
    icon: '⭕',
    size: 'standard',
  },
]

const currentCategory = ref<Category>('all')
const activeTreasureId = ref<string>('sphere')
const ambientLight = ref<'morning' | 'candle'>('morning')

const filteredTreasures = computed(() => {
  if (currentCategory.value === 'all') return TREASURES
  return TREASURES.filter((t) => t.category === currentCategory.value)
})

const activeTreasure = computed(() => {
  return TREASURES.find((t) => t.id === activeTreasureId.value) ?? TREASURES[0]!
})

function selectTreasure(t: Treasure): void {
  activeTreasureId.value = t.id
  sfx.woodClack(0.08)
  sfx.haptic(16)
}

function enterWorkshop(t: Treasure): void {
  sfx.ding()
  void router.push(t.route)
}

// 案头微互动状态
// 1. 算盘微互动：5 档微型算珠状态
const abacusBeads = ref([
  { upper: 0, lower: 3 },
  { upper: 1, lower: 2 },
  { upper: 0, lower: 4 },
  { upper: 1, lower: 1 },
  { upper: 0, lower: 5 },
])
function toggleAbacusBead(rod: number, type: 'upper' | 'lower'): void {
  const b = abacusBeads.value[rod]
  if (!b) return
  if (type === 'upper') {
    b.upper = b.upper === 0 ? 1 : 0
  } else {
    b.lower = (b.lower + 1) % 6
  }
  sfx.woodClack(0.06)
}

// 2. 铜钱微互动
const coinRot = ref([0, 0, 0])
const coinFaces = ref<Array<'head' | 'tail'>>(['head', 'tail', 'head'])
function tossCoins(): void {
  sfx.coinClash(0.09)
  sfx.haptic([12, 30, 15])
  for (let i = 0; i < 3; i++) {
    coinRot.value[i] = (coinRot.value[i] ?? 0) + 720 + Math.floor(Math.random() * 360)
    coinFaces.value[i] = Math.random() > 0.5 ? 'head' : 'tail'
  }
}

// 3. 古琴弦微互动
const activeString = ref<number | null>(null)
const notes: Array<'gong' | 'shang' | 'jiao' | 'zhi' | 'yu'> = ['gong', 'shang', 'jiao', 'zhi', 'yu']
function pluckString(i: number): void {
  activeString.value = i
  sfx.pentatonic(notes[i] ?? 'gong', 0.08)
  sfx.haptic(20)
  setTimeout(() => {
    if (activeString.value === i) activeString.value = null
  }, 400)
}

// 4. 围棋微盘互动
const goGrid = ref<Array<'empty' | 'black' | 'white'>>(Array(16).fill('empty'))
const currentTurn = ref<'black' | 'white'>('black')
function placeStone(i: number): void {
  if (goGrid.value[i] !== 'empty') return
  goGrid.value[i] = currentTurn.value
  sfx.stoneClack(0.09)
  sfx.haptic(15)
  currentTurn.value = currentTurn.value === 'black' ? 'white' : 'black'
}
function clearGoGrid(): void {
  goGrid.value = Array(16).fill('empty')
  sfx.woodClack(0.06)
}

// 5. 浑天仪自旋角度
const sphereAngle = ref(0)
function spinSphere(): void {
  sphereAngle.value += 45
  sfx.tick()
}

// 6. 印章试印
const stamped = ref(false)
function stampSeal(): void {
  stamped.value = true
  sfx.sealStamp(0.12)
  sfx.haptic(30)
}

// 7. 编钟微敲击
const miniBellType = ref<'sui' | 'gu' | null>(null)
function strikeMiniBell(type: 'sui' | 'gu'): void {
  miniBellType.value = type
  sfx.bronzeBell(type === 'sui' ? 261.63 : 311.13, type, 1.0)
  window.setTimeout(() => { miniBellType.value = null }, 350)
}

// 8. 鲁班锁微拆解
const miniLubanExplode = ref(0)
function slideMiniLuban(val: number): void {
  miniLubanExplode.value = val
  if (val === 0) sfx.woodSnap(0.08)
  else sfx.woodSlide(0.03)
}

// 9. 皮影微击乐
const miniPiyingPerc = ref<string | null>(null)
function strikeMiniPiying(type: 'drum' | 'gong'): void {
  miniPiyingPerc.value = type
  if (type === 'drum') sfx.tanggu(0.08)
  else sfx.daluo(0.09)
  window.setTimeout(() => { miniPiyingPerc.value = null }, 350)
}

// 10. 地动仪微击发
const miniDidongDir = ref<string | null>(null)
function strikeMiniDidong(dir: string): void {
  miniDidongDir.value = dir
  sfx.dragonTrip()
  window.setTimeout(() => {
    sfx.toadCatchBall(0.08)
  }, 180)
  window.setTimeout(() => { miniDidongDir.value = null }, 600)
}

// 11. 罗盘微拨动
const miniLuopanAngle = ref(0)
function spinMiniLuopan(): void {
  miniLuopanAngle.value = (miniLuopanAngle.value + 45) % 360
  sfx.luopanClick(0.05)
  sfx.needleBuzz(0.03)
}

// 12. 水运仪象台微试机
const miniYixiangSteps = ref(0)
const miniYixiangAngle = ref(0)
const miniYixiangReleased = ref(false)
const miniYixiangShichen = ref('午初')
function stepMiniYixiang(): void {
  miniYixiangReleased.value = true
  sfx.dragonTrip(0.08)
  miniYixiangSteps.value++
  miniYixiangAngle.value += 15
  const shichenNames = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
  const idx = (miniYixiangSteps.value + 6) % 12
  miniYixiangShichen.value = `${shichenNames[idx]}初`
  setTimeout(() => {
    sfx.waterPour(0.06)
    sfx.woodSnap(0.08)
    miniYixiangReleased.value = false
  }, 220)
}
function strikeMiniDrum(): void {
  sfx.tanggu(0.08)
  sfx.haptic(20)
}

// 13. 官窑瓷尊微互动
const miniCeramicsGlaze = ref('汝窑天青')
const miniCeramicsColor = ref('#9bb8af')
const miniCeramicsCracked = ref(false)
function tapMiniCeramics(): void {
  sfx.ceramicTap(1.2, 0.09)
}
function crackMiniCeramics(): void {
  miniCeramicsCracked.value = true
  sfx.glazeCrack(0.08)
  sfx.haptic(16)
  setTimeout(() => {
    sfx.glazeCrack(0.06)
  }, 120)
}

// 14. 毕昇泥活字微互动
const miniHuoziChar = ref('乾元亨利')
const miniHuoziCells = ref(['乾', '元', '亨', '利', '贞', '。'])
const miniHuoziPressed = ref(false)
function pickMiniHuozi(idx: number): void {
  const sample = ['乾', '坤', '坎', '离', '震', '巽', '艮', '兑', '天', '地']
  miniHuoziCells.value[idx] = sample[Math.floor(Math.random() * sample.length)]!
  miniHuoziChar.value = miniHuoziCells.value.join('')
  sfx.stoneClack(0.08)
}
function pressMiniHuozi(): void {
  miniHuoziPressed.value = true
  sfx.woodSnap(0.09)
  sfx.haptic(20)
  setTimeout(() => { miniHuoziPressed.value = false }, 300)
}
function rubMiniHuozi(): void {
  sfx.brush(0.08)
  sfx.flip(0.06)
  sfx.haptic(14)
}

// 15. 西汉透光镜微互动
const miniTouguangPolished = ref(false)
const miniTouguangLight = ref<'sun' | 'candle'>('sun')
function rubMiniTouguang(): void {
  miniTouguangPolished.value = !miniTouguangPolished.value
  sfx.leatherRub(0.06)
  if (miniTouguangPolished.value) {
    setTimeout(() => {
      sfx.opticalFocus(0.08)
    }, 150)
  }
}
function tapMiniTouguang(): void {
  sfx.mirrorChime(0.08)
}
function toggleMiniTouguangLight(): void {
  miniTouguangLight.value = miniTouguangLight.value === 'sun' ? 'candle' : 'sun'
  sfx.toggle()
}

// 16. 宋代走马灯微互动
const miniZoumadengAngle = ref(0)
const miniZoumadengLit = ref(true)
function spinMiniZoumadeng(): void {
  miniZoumadengAngle.value += 90
  sfx.turbineWhir(1.6, 0.05)
}
function toggleMiniZoumadengCandle(): void {
  miniZoumadengLit.value = !miniZoumadengLit.value
  if (miniZoumadengLit.value) {
    sfx.fireCrackle(0.06)
  } else {
    sfx.pop()
  }
}
function snipMiniZoumadengWick(): void {
  sfx.scissorSnip(0.08)
}

// 17. 朱载堉十二律吕微互动
const miniLvluPipeIndex = ref(0)
const miniLvluPipes = ['黄钟', '大吕', '太簇', '夹钟', '姑洗', '仲吕', '蕤宾', '林钟', '夷则', '南吕', '无射', '应钟']
const miniLvluAshBlown = ref(false)
function playMiniLvluPipe(idx: number): void {
  miniLvluPipeIndex.value = idx
  const freqs = [261.63, 277.18, 293.66, 311.13, 329.63, 349.23, 369.99, 392.00, 415.30, 440.00, 466.16, 493.88]
  sfx.pitchPipe(freqs[idx] ?? 261.63, 0.08)
  miniLvluAshBlown.value = true
  setTimeout(() => { miniLvluAshBlown.value = false }, 500)
}
function blowMiniLvluAsh(): void {
  sfx.ashPuff(0.06)
  miniLvluAshBlown.value = true
  playMiniLvluPipe(miniLvluPipeIndex.value)
}

// 18. 汉代磁石司南微互动
const miniSinanAngle = ref(180)
const miniSinanFlicking = ref(false)
function flickMiniSinan(): void {
  miniSinanFlicking.value = true
  sfx.spoonSpin(1.2, 0.06)
  const spins = 360 * 2 + Math.floor(Math.random() * 60) - 30
  miniSinanAngle.value += spins
  setTimeout(() => {
    miniSinanFlicking.value = false
    sfx.ding()
  }, 700)
}
function dropMiniSinanWater(): void {
  sfx.waterRipple(0.06)
}

// 19. 大宋赤道日晷微互动
const miniRiguiHour = ref(12.0)
const miniRiguiFace = ref<'upper' | 'lower'>('upper')
function sweepMiniRiguiHour(): void {
  miniRiguiHour.value = miniRiguiHour.value >= 18.0 ? 6.0 : miniRiguiHour.value + 2.0
  sfx.tick()
  if (Math.abs(miniRiguiHour.value - 12.0) < 0.1) {
    sfx.chime(880, 1.2, 0.06)
  }
}
function flipMiniRiguiFace(): void {
  miniRiguiFace.value = miniRiguiFace.value === 'upper' ? 'lower' : 'upper'
  sfx.toggle()
}

// 20. 苏州石刻天文图微互动
const miniStarAtlasAngle = ref(0)
const miniStarAtlasYear = ref(1193)
const miniStarAtlasConst = ref('天枢 (南宋刻石)')
function rotateMiniStarAtlas(): void {
  miniStarAtlasAngle.value += 30
  sfx.luopanClick(0.05)
}
function shiftMiniStarAtlasEpoch(): void {
  const epochs = [
    { year: -2800, name: '右枢 (古埃及期)' },
    { year: 1193, name: '天枢 (南宋刻石)' },
    { year: 2026, name: '勾陈一 (现代理论)' },
    { year: 14000, name: '织女星 (未来极星)' },
  ]
  const currentIdx = epochs.findIndex(e => e.year === miniStarAtlasYear.value)
  const next = epochs[(currentIdx + 1) % epochs.length]!
  miniStarAtlasYear.value = next.year
  miniStarAtlasConst.value = next.name
  sfx.chime(523.25, 1.0, 0.07)
}

// 21. 青铜龙洗微互动
const miniLongxiRubbing = ref(false)
const miniLongxiEnergy = ref(0)
const miniLongxiHeight = ref(0)
function rubMiniLongxi(): void {
  miniLongxiRubbing.value = true
  miniLongxiEnergy.value = Math.min(1.0, miniLongxiEnergy.value + 0.3)
  miniLongxiHeight.value = parseFloat((miniLongxiEnergy.value * 6.8).toFixed(1))
  sfx.bronzeRub(1.6, 0.05)
  if (miniLongxiEnergy.value > 0.35) {
    sfx.dragonResonance(miniLongxiEnergy.value, 1.0, 0.07)
    sfx.waterDropletSplash(0.04)
  }
  setTimeout(() => {
    miniLongxiRubbing.value = false
    miniLongxiEnergy.value = Math.max(0, miniLongxiEnergy.value - 0.15)
  }, 450)
}
function tapMiniLongxi(): void {
  sfx.ceramicTap(1.0, 0.07)
  sfx.chime(523.25, 1.2, 0.06)
}

// 22. 投壶微互动
const miniTouhuPitching = ref(false)
const miniTouhuResult = ref<string>('待射')
const miniTouhuScore = ref(0)
function pitchMiniTouhu(): void {
  miniTouhuPitching.value = true
  sfx.arrowWhoosh(1.2, 0.06)
  setTimeout(() => {
    const r = Math.random()
    if (r > 0.45) {
      miniTouhuResult.value = '正入中口 (+1筹)'
      miniTouhuScore.value += 1
      sfx.potBottomThud(1.1, 0.08)
      sfx.applauseCheer(1, 0.06)
    } else if (r > 0.2) {
      miniTouhuResult.value = '绝妙贯耳 (+3筹)'
      miniTouhuScore.value += 3
      sfx.potRimClang(1.4, 0.08)
      sfx.applauseCheer(2, 0.08)
    } else {
      miniTouhuResult.value = '触唇弹地'
      sfx.potRimClang(0.7, 0.05)
      sfx.woodClack(0.04)
    }
    miniTouhuPitching.value = false
  }, 320)
}

// 23. 刻漏微互动
const miniKelouWater = ref(25)
const miniKelouDrops = ref(0)
function dropMiniKelou(): void {
  miniKelouWater.value = (miniKelouWater.value + 12) % 100
  miniKelouDrops.value++
  sfx.clepsydraDrop(1.0 + (miniKelouWater.value / 100) * 0.3, 0.05)
  if (miniKelouDrops.value % 4 === 0) {
    sfx.clepsydraHourBell(0.06)
  }
}
function primeMiniKelou(): void {
  sfx.clepsydraSiphonGurgle(0.06)
  sfx.haptic(12)
}

// 24. 指南车与记里鼓车微互动
const miniGucheMode = ref<'guche' | 'zhinan'>('guche')
const miniGucheDist = ref(285)
const miniGucheWheelAngle = ref(0)
const miniZhinanAngle = ref(0)
function pushMiniGuche(): void {
  miniGucheDist.value += 15
  miniGucheWheelAngle.value += 45
  sfx.gearClick(1.0, 0.04)
  if (miniGucheDist.value % 300 === 0) {
    sfx.cartDrumBeat(0.08)
  }
}
function turnMiniZhinan(): void {
  miniZhinanAngle.value = (miniZhinanAngle.value + 45) % 360
  sfx.differentialGearSpin(1.2, 0.04)
  sfx.haptic(14)
}

// 25. 九连环微互动 (3环微型体验：5步解环)
const miniRings = ref<boolean[]>([true, true, true])
const miniRingSteps = ref(0)
function toggleMiniRing(idx: number): void {
  let can = false
  if (idx === 0) can = true
  else if (idx === 1 && miniRings.value[0]) can = true
  else if (idx === 2 && miniRings.value[1] && !miniRings.value[0]) can = true

  if (can) {
    miniRings.value[idx] = !miniRings.value[idx]
    miniRingSteps.value++
    sfx.ringSlide(0.04)
    sfx.ringChime(900 + idx * 200, 0.05)
    if (miniRings.value.every(r => !r)) {
      sfx.puzzleSolveChime(0.08)
    }
  } else {
    sfx.woodClack(0.04)
    sfx.haptic(16)
  }
}
function resetMiniRings(): void {
  miniRings.value = [true, true, true]
  miniRingSteps.value = 0
  sfx.potBottomThud(0.6, 0.05)
}

// 26. 诸葛八阵图微互动 (石阵变幻与飞沙唤起)
const miniBazhenFmt = ref<'tian' | 'di' | 'feng'>('tian')
const miniBazhenStorm = ref(false)
function cycleMiniBazhen(): void {
  const list: Array<'tian' | 'di' | 'feng'> = ['tian', 'di', 'feng']
  const nextIdx = (list.indexOf(miniBazhenFmt.value) + 1) % list.length
  miniBazhenFmt.value = list[nextIdx] ?? 'tian'
  sfx.warDrums(0.07)
}
function blowMiniStorm(): void {
  miniBazhenStorm.value = true
  sfx.sandWindWhoosh(0.06)
  sfx.haptic([16, 24])
  setTimeout(() => {
    miniBazhenStorm.value = false
  }, 1200)
}

// 27. 华容道微互动 (曹操与关羽微滑移)
const miniHuarongCaoY = ref(0)
const miniHuarongSteps = ref(0)
function slideMiniHuarongCao(): void {
  miniHuarongCaoY.value = (miniHuarongCaoY.value + 1) % 4
  miniHuarongSteps.value++
  sfx.woodBlockSlide(0.04)
  sfx.woodBlockThud(0.06)
  if (miniHuarongCaoY.value === 3) {
    sfx.puzzleVictoryChime(0.08)
  }
}
function resetMiniHuarong(): void {
  miniHuarongCaoY.value = 0
  miniHuarongSteps.value = 0
  sfx.woodClack(0.05)
}

// 28. 割圆术微互动 (6->12->24->48 割倍与弦切)
const miniGeyuanSides = ref(6)
function doubleMiniGeyuan(): void {
  miniGeyuanSides.value = miniGeyuanSides.value >= 96 ? 6 : miniGeyuanSides.value * 2
  sfx.chordSliceSound(Math.log2(miniGeyuanSides.value / 3), 0.06)
}
function pingMiniGeyuanBalance(): void {
  sfx.balanceBeamTilt(0.06)
}

onMounted(() => {
  sfx.chime(440, 1.2, 0.05)
})
</script>

<template>
  <div class="duobaoge-page" :class="ambientLight">
    <div class="dbg-container safe-x">
      <!-- 阁首版头 -->
      <header class="dbg-header">
        <div class="dbg-title-row">
          <span class="dbg-seal" aria-hidden="true">多宝</span>
          <div class="dbg-title-block">
            <h1 class="dbg-title">案头多宝阁</h1>
            <p class="dbg-subtitle">宋式花梨木博古架 · 十八文房古典重器实操推演总览</p>
          </div>
          <div class="dbg-controls">
            <button
              class="dbg-mode-btn"
              :class="{ active: ambientLight === 'morning' }"
              title="切换为明窗晨曦自然光"
              @click="ambientLight = 'morning'; sfx.tick()"
            >
              明窗晨曦
            </button>
            <button
              class="dbg-mode-btn"
              :class="{ active: ambientLight === 'candle' }"
              title="切换为红烛夜读暖光"
              @click="ambientLight = 'candle'; sfx.tick()"
            >
              红烛夜读
            </button>
          </div>
        </div>

        <!-- 分类滤签 -->
        <nav class="dbg-nav-filters">
          <button
            class="filter-tag" :class="{ active: currentCategory === 'all' }"
            @click="currentCategory = 'all'; sfx.tick()"
          >
            全部藏珍 ({{ TREASURES.length }})
          </button>
          <button
            class="filter-tag" :class="{ active: currentCategory === 'divine' }"
            @click="currentCategory = 'divine'; sfx.tick()"
          >
            推演神机 (6)
          </button>
          <button
            class="filter-tag" :class="{ active: currentCategory === 'ink' }"
            @click="currentCategory = 'ink'; sfx.tick()"
          >
            金石翰墨 (6)
          </button>
          <button
            class="filter-tag" :class="{ active: currentCategory === 'music' }"
            @click="currentCategory = 'music'; sfx.tick()"
          >
            雅乐清赏 (3)
          </button>
        </nav>
      </header>

      <!-- 双栏主区：左侧错落多宝阁展架，右侧案头特写工坊 -->
      <div class="dbg-workspace">
        <!-- 左侧：古典花梨木错落多宝架 -->
        <div class="dbg-shelf card">
          <div class="shelf-header">
            <span class="shelf-title">花梨木错落博古架</span>
            <small class="shelf-tip">点击任意格位 · 请宝入案把玩</small>
          </div>

          <div class="shelf-grid">
            <div
              v-for="item in filteredTreasures"
              :key="item.id"
              class="shelf-cell"
              :class="[item.size, { active: activeTreasureId === item.id }]"
              @click="selectTreasure(item)"
            >
              <div class="cell-inner">
                <div class="cell-tag">{{ item.tag }}</div>
                <div class="cell-icon-wrap" :style="{ transform: item.id === 'sphere' ? `rotate(${sphereAngle}deg)` : undefined }">
                  <span class="cell-icon">{{ item.icon }}</span>
                </div>
                <div class="cell-meta">
                  <b class="cell-name">{{ item.name }}</b>
                  <span class="cell-dynasty">{{ item.dynasty }}</span>
                </div>
                <div v-if="activeTreasureId === item.id" class="active-bead" aria-hidden="true"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧：请宝入案 · 案头手泽台 -->
        <aside class="dbg-bench card">
          <div class="bench-head">
            <span class="bench-cap">案头特写 · 请宝入案</span>
            <span class="bench-badge">{{ activeTreasure.tag }}</span>
          </div>

          <div class="bench-body">
            <div class="bench-title-block">
              <h2 class="bench-item-name">{{ activeTreasure.name }}</h2>
              <span class="bench-item-dynasty">〔{{ activeTreasure.dynasty }}〕</span>
            </div>

            <blockquote class="bench-quote">
              <p class="bq-text">「{{ activeTreasure.quote }}」</p>
              <cite class="bq-src">—— {{ activeTreasure.source }}</cite>
            </blockquote>

            <p class="bench-desc">{{ activeTreasure.desc }}</p>

            <!-- 案头交互实操试验场 (根据选中的宝物呈现不同微应用) -->
            <div class="mini-workbench">
              <div class="mwb-title">
                <span>手泽试验台</span>
                <small>触控与声学响应</small>
              </div>

              <!-- 浑天仪互动 -->
              <div v-if="activeTreasure.id === 'sphere'" class="mwb-sphere">
                <div class="sphere-rings" :style="{ transform: `rotate(${sphereAngle}deg)` }">
                  <div class="ring r-outer"></div>
                  <div class="ring r-mid"></div>
                  <div class="ring r-inner"></div>
                  <span class="sphere-core">北极星</span>
                </div>
                <button class="mwb-action-btn" @click="spinSphere">
                  拨动黄道环 (自旋 45°)
                </button>
              </div>

              <!-- 算盘互动 -->
              <div v-else-if="activeTreasure.id === 'abacus'" class="mwb-abacus">
                <div class="mini-abacus-frame">
                  <div v-for="(rod, ri) in abacusBeads" :key="ri" class="mini-rod">
                    <div
                      class="mini-bead upper"
                      :class="{ down: rod.upper === 1 }"
                      @click="toggleAbacusBead(ri, 'upper')"
                    ></div>
                    <div class="mini-beam"></div>
                    <div
                      class="mini-bead lower"
                      :style="{ transform: `translateY(${(5 - rod.lower) * 3}px)` }"
                      @click="toggleAbacusBead(ri, 'lower')"
                    ></div>
                  </div>
                </div>
                <span class="mwb-hint">点击珠粒拨动 · 听清脆木核碰撞</span>
              </div>

              <!-- 铜钱互动 -->
              <div v-else-if="activeTreasure.id === 'coins'" class="mwb-coins">
                <div class="coins-toss-box">
                  <div
                    v-for="(face, ci) in coinFaces" :key="ci"
                    class="mini-coin"
                    :class="face"
                    :style="{ transform: `rotateY(${coinRot[ci]}deg)` }"
                  >
                    <span>{{ face === 'head' ? '開元' : '背文' }}</span>
                  </div>
                </div>
                <button class="mwb-action-btn" @click="tossCoins">
                  起手掷钱 (真实碰撞力学)
                </button>
              </div>

              <!-- 古琴互动 -->
              <div v-else-if="activeTreasure.id === 'guqin'" class="mwb-guqin">
                <div class="strings-box">
                  <button
                    v-for="(note, si) in notes" :key="note"
                    class="mini-string"
                    :class="{ vibrating: activeString === si }"
                    @click="pluckString(si)"
                  >
                    <span class="str-line"></span>
                    <span class="str-label">{{ ['一·宫', '二·商', '三·角', '四·徵', '五·羽'][si] }}</span>
                  </button>
                </div>
                <span class="mwb-hint">点击琴弦抚弄 · Web Audio 正弦共鸣长音</span>
              </div>

              <!-- 围棋互动 -->
              <div v-else-if="activeTreasure.id === 'weiqi'" class="mwb-weiqi">
                <div class="mini-go-grid">
                  <button
                    v-for="(cell, gi) in goGrid" :key="gi"
                    class="go-cell"
                    @click="placeStone(gi)"
                  >
                    <span v-if="cell !== 'empty'" class="go-stone" :class="cell"></span>
                  </button>
                </div>
                <div class="mwb-btns-row">
                  <span class="go-turn">当前手：{{ currentTurn === 'black' ? '黑子 (先手)' : '白子 (后手)' }}</span>
                  <button class="mwb-reset-btn" @click="clearGoGrid">清盘</button>
                </div>
              </div>

              <!-- 治印互动 -->
              <div v-else-if="activeTreasure.id === 'seal'" class="mwb-seal">
                <div class="seal-stamp-paper">
                  <div v-if="stamped" class="stamped-mark">
                    <span>天機</span>
                    <span>通玄</span>
                  </div>
                  <div v-else class="seal-placeholder">
                    生宣试钤台
                  </div>
                </div>
                <button class="mwb-action-btn" @click="stampSeal">
                  {{ stamped ? '重钤一次' : '按捺蘸泥 · 宣纸盖印' }}
                </button>
              </div>

              <!-- 编钟双音微互动 -->
              <div v-else-if="activeTreasure.id === 'bianzhong'" class="mwb-bianzhong">
                <div class="mini-bell-visual" :class="miniBellType">
                  <span class="mini-bell-title">战国合瓦形编钟 · 案头双音试声</span>
                  <div class="mini-bell-actions">
                    <button class="mini-bell-btn sui" @click="strikeMiniBell('sui')">
                      <b>正鼓音</b> (C4 黄钟基频)
                    </button>
                    <button class="mini-bell-btn gu" @click="strikeMiniBell('gu')">
                      <b>侧鼓音</b> (Eb4 升小三度)
                    </button>
                  </div>
                </div>
              </div>

              <!-- 鲁班锁微拆解互动 -->
              <div v-else-if="activeTreasure.id === 'luban'" class="mwb-luban">
                <div class="mini-luban-box">
                  <span class="ml-title">六子联方 · 空间拓扑拆解度 {{ miniLubanExplode }}%</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    :value="miniLubanExplode"
                    class="ml-slider"
                    @input="slideMiniLuban(Number(($event.target as HTMLInputElement).value))"
                  />
                  <div class="ml-status">
                    <span>{{ miniLubanExplode === 0 ? '密合自锁 (严丝合缝)' : '各柱外展悬脱' }}</span>
                  </div>
                </div>
              </div>

              <!-- 华县皮影微击乐互动 -->
              <div v-else-if="activeTreasure.id === 'piying'" class="mwb-piying">
                <div class="mini-piying-box" :class="miniPiyingPerc">
                  <span class="mp-title">华县皮影 · 堂鼓大锣试奏急急风</span>
                  <div class="mini-piying-actions">
                    <button class="mini-piying-btn drum" @click="strikeMiniPiying('drum')">
                      <b>堂鼓点</b> (点将催战)
                    </button>
                    <button class="mini-piying-btn gong" @click="strikeMiniPiying('gong')">
                      <b>大锣鸣</b> (亮相回响)
                    </button>
                  </div>
                </div>
              </div>

              <!-- 候风地动仪微击发互动 -->
              <div v-else-if="activeTreasure.id === 'didong'" class="mwb-didong">
                <div class="mini-didong-box" :class="{ triggered: !!miniDidongDir }">
                  <span class="md-title">候风地动仪 · 案头试发 {{ miniDidongDir ? `【${miniDidongDir}龙首发机】` : '都柱静悬' }}</span>
                  <div class="mini-didong-actions">
                    <button class="mini-didong-btn west" @click="strikeMiniDidong('正西')">
                      <b>叩击正西</b> (陇西公案)
                    </button>
                    <button class="mini-didong-btn north" @click="strikeMiniDidong('正北')">
                      <b>叩击正北</b> (朔方地裂)
                    </button>
                  </div>
                </div>
              </div>

              <!-- 徽州万安罗盘微互动 -->
              <div v-else-if="activeTreasure.id === 'luopan'" class="mwb-luopan">
                <div class="mini-luopan-box">
                  <span class="ml-title">万安古罗盘 · 案头试拨分金 (当前角 {{ miniLuopanAngle }}°)</span>
                  <div
                    class="mini-luopan-compass"
                    :style="{ transform: `rotate(${miniLuopanAngle}deg)` }"
                    @click="spinMiniLuopan"
                  >
                    <span class="mini-needle"></span>
                  </div>
                  <button class="mwb-action-btn" @click="spinMiniLuopan">
                    轻拨转盘 · 磁针回正
                  </button>
                </div>
              </div>

              <!-- 大宋水运仪象台微互动 -->
              <div v-else-if="activeTreasure.id === 'yixiang'" class="mwb-yixiang">
                <div class="mini-yixiang-box">
                  <span class="my-title">水运仪象台 · 案头试机 (已转 {{ miniYixiangSteps }} 齿 · {{ miniYixiangShichen }})</span>
                  <div class="mini-wheel-container">
                    <div
                      class="mini-yixiang-wheel"
                      :style="{ transform: `rotate(${miniYixiangAngle}deg)` }"
                      @click="stepMiniYixiang"
                    >
                      <div class="wheel-spoke s1"></div>
                      <div class="wheel-spoke s2"></div>
                      <div class="wheel-spoke s3"></div>
                      <div class="wheel-spoke s4"></div>
                    </div>
                    <div class="mini-tongue-pin" :class="{ tripped: miniYixiangReleased }"></div>
                  </div>
                  <div class="mini-yixiang-actions">
                    <button class="mwb-action-btn primary" @click="stepMiniYixiang">
                      扳动关舌 · 进一齿 (15°)
                    </button>
                    <button class="mwb-action-btn" @click="strikeMiniDrum">
                      司辰击鼓报刻
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋官窑瓷艺微互动 -->
              <div v-else-if="activeTreasure.id === 'ceramics'" class="mwb-ceramics">
                <div class="mini-ceramics-box">
                  <span class="mc-title">官窑瓷尊 · 案头试扣 (当前窑相：{{ miniCeramicsGlaze }})</span>
                  <div class="mini-vase-display" @click="tapMiniCeramics">
                    <div class="mini-vase-shape" :style="{ backgroundColor: miniCeramicsColor }">
                      <div class="mini-vase-neck"></div>
                      <div class="mini-vase-belly"></div>
                      <div v-if="miniCeramicsCracked" class="mini-vase-cracks"></div>
                    </div>
                  </div>
                  <div class="mini-ceramics-actions">
                    <button class="mwb-action-btn primary" @click="tapMiniCeramics">
                      轻扣口沿 · 辨听磬声
                    </button>
                    <button class="mwb-action-btn" @click="crackMiniCeramics">
                      急冷催发冰裂
                    </button>
                  </div>
                </div>
              </div>

              <!-- 北宋毕昇泥活字微互动 -->
              <div v-else-if="activeTreasure.id === 'huozi'" class="mwb-huozi">
                <div class="mini-huozi-box">
                  <span class="mh-title">毕昇泥活字 · 案头试排 (当前字版：{{ miniHuoziChar }})</span>
                  <div class="mini-chase-grid">
                    <div
                      v-for="(c, idx) in miniHuoziCells"
                      :key="idx"
                      class="mini-chase-cell"
                      :class="{ filled: !!c, pressed: miniHuoziPressed }"
                      @click="pickMiniHuozi(idx)"
                    >
                      {{ c || '·' }}
                    </div>
                  </div>
                  <div class="mini-huozi-actions">
                    <button class="mwb-action-btn primary" @click="pressMiniHuozi">
                      平板按平 · 字平如砥
                    </button>
                    <button class="mwb-action-btn" @click="rubMiniHuozi">
                      马鬃刷墨拓印
                    </button>
                  </div>
                </div>
              </div>

              <!-- 西汉透光镜微互动 -->
              <div v-else-if="activeTreasure.id === 'touguang'" class="mwb-touguang">
                <div class="mini-touguang-box">
                  <span class="mt-title">透光古镜 · 案头照壁试映 ({{ miniTouguangPolished ? '澄明照壁 · 铭文已显' : '生坑古锈 · 待鹿皮擦拭' }})</span>
                  <div class="mini-touguang-display" @click="tapMiniTouguang">
                    <div class="mini-mirror-disc" :class="{ polished: miniTouguangPolished }">
                      <span class="mini-mirror-glare"></span>
                    </div>
                    <div class="mini-projection-wall" :class="[miniTouguangLight, { illuminated: miniTouguangPolished }]">
                      <span v-if="miniTouguangPolished" class="mini-wall-caustic">见日之光<br>天下大明</span>
                      <span v-else class="mini-wall-dim">素壁微茫</span>
                    </div>
                  </div>
                  <div class="mini-touguang-actions">
                    <button class="mwb-action-btn primary" @click="rubMiniTouguang">
                      {{ miniTouguangPolished ? '还野生坑古锈' : '熟鹿皮擦拭抛光' }}
                    </button>
                    <button class="mwb-action-btn" @click="tapMiniTouguang">
                      叩镜辨听玉音
                    </button>
                    <button class="mwb-action-btn" @click="toggleMiniTouguangLight">
                      {{ miniTouguangLight === 'sun' ? '换为烛光' : '换为日光' }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- 宋代走马灯微互动 -->
              <div v-else-if="activeTreasure.id === 'zoumadeng'" class="mwb-zoumadeng">
                <div class="mini-zmd-box">
                  <span class="mz-title">走马影灯 · 案头试转 ({{ miniZoumadengLit ? '红烛正旺 · 影轮自转' : '红烛已熄 · 幽然凝寂' }})</span>
                  <div class="mini-zmd-display" @click="spinMiniZoumadeng">
                    <div class="mini-lantern-frame" :class="{ lit: miniZoumadengLit }">
                      <div class="mini-lantern-shadows" :style="{ transform: `rotate(${miniZoumadengAngle}deg)` }">
                        <span class="mz-shadow">🐎</span>
                        <span class="mz-shadow">🐟</span>
                        <span class="mz-shadow">🕊️</span>
                        <span class="mz-shadow">🐉</span>
                      </div>
                      <div v-if="miniZoumadengLit" class="mini-candle-flame"></div>
                    </div>
                  </div>
                  <div class="mini-zmd-actions">
                    <button class="mwb-action-btn primary" @click="spinMiniZoumadeng">
                      拨动风轮 · 飞旋急进
                    </button>
                    <button class="mwb-action-btn" @click="snipMiniZoumadengWick">
                      剪烛芯去炭
                    </button>
                    <button class="mwb-action-btn" @click="toggleMiniZoumadengCandle">
                      {{ miniZoumadengLit ? '吹熄红烛' : '引火点烛' }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- 明代朱载堉十二律吕微互动 -->
              <div v-else-if="activeTreasure.id === 'lvlu'" class="mwb-lvlu">
                <div class="mini-lvlu-box">
                  <span class="mlv-title">律管吹灰 · 案头试奏 (当前律：【{{ miniLvluPipes[miniLvluPipeIndex] }}】)</span>
                  <div class="mini-lvlu-display">
                    <div class="mini-pipes-row">
                      <div
                        v-for="(pName, pIdx) in miniLvluPipes"
                        :key="pIdx"
                        class="mini-pipe-bar"
                        :class="{ active: miniLvluPipeIndex === pIdx, blown: miniLvluAshBlown && miniLvluPipeIndex === pIdx }"
                        :style="{ height: `${46 - pIdx * 2.1}px` }"
                        @click="playMiniLvluPipe(pIdx)"
                      >
                        <span class="mini-ash-cap"></span>
                        <span class="mini-p-label">{{ pName[0] }}</span>
                      </div>
                    </div>
                  </div>
                  <div class="mini-lvlu-actions">
                    <button class="mwb-action-btn primary" @click="blowMiniLvluAsh">
                      吹灰候气 · 芦灰飞扬
                    </button>
                    <button class="mwb-action-btn" @click="playMiniLvluPipe((miniLvluPipeIndex + 1) % 12)">
                      循序进一律 (隔八相生)
                    </button>
                  </div>
                </div>
              </div>

              <!-- 汉代磁石司南微互动 -->
              <div v-else-if="activeTreasure.id === 'sinan'" class="mwb-sinan">
                <div class="mini-sinan-box">
                  <span class="msn-title">磁石司南 · 案头试拨 (杓柢恒指南方)</span>
                  <div class="mini-sinan-plate" @click="flickMiniSinan">
                    <div class="mini-sinan-disk">
                      <div
                        class="mini-sinan-spoon"
                        :class="{ spinning: miniSinanFlicking }"
                        :style="{ transform: `rotate(${miniSinanAngle}deg)` }"
                      >
                        <div class="msn-bowl"></div>
                        <div class="msn-handle"></div>
                      </div>
                    </div>
                  </div>
                  <div class="mini-sinan-actions">
                    <button class="mwb-action-btn primary" @click="flickMiniSinan">
                      拨动磁勺 · 旋转指南
                    </button>
                    <button class="mwb-action-btn" @click="dropMiniSinanWater">
                      青瓷水波微澜
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋赤道日晷微互动 -->
              <div v-else-if="activeTreasure.id === 'rigui'" class="mwb-rigui">
                <div class="mini-rigui-box">
                  <span class="mrg-title">赤道日晷 · 案头测影 (当前时刻：{{ miniRiguiHour.toFixed(1) }} 时 ｜ {{ miniRiguiFace === 'upper' ? '阳面·上盘' : '阴面·下盘' }})</span>
                  <div class="mini-rigui-plate" @click="sweepMiniRiguiHour">
                    <div class="mini-rigui-disk" :class="miniRiguiFace">
                      <div
                        class="mini-rigui-shadow"
                        :style="{ transform: `rotate(${(miniRiguiHour - 12) * 15}deg)` }"
                      ></div>
                      <div class="mini-rigui-pin"></div>
                    </div>
                  </div>
                  <div class="mini-rigui-actions">
                    <button class="mwb-action-btn primary" @click="sweepMiniRiguiHour">
                      移日推进两刻
                    </button>
                    <button class="mwb-action-btn" @click="flipMiniRiguiFace">
                      翻转{{ miniRiguiFace === 'upper' ? '看阴面' : '看阳面' }}
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋苏州石刻天文图微互动 -->
              <div v-else-if="activeTreasure.id === 'staratlas'" class="mwb-staratlas">
                <div class="mini-staratlas-box">
                  <span class="msta-title">石刻天图 · 案头巡星 (岁差纪年：{{ miniStarAtlasYear > 0 ? `公元 ${miniStarAtlasYear} 年` : `公元前 ${Math.abs(miniStarAtlasYear)} 年` }} ｜ 极星：【{{ miniStarAtlasConst }}】)</span>
                  <div class="mini-staratlas-plate" @click="rotateMiniStarAtlas">
                    <div class="mini-staratlas-disk" :style="{ transform: `rotate(${miniStarAtlasAngle}deg)` }">
                      <div class="mini-staratlas-milkyway"></div>
                      <div class="mini-star-ring outer"></div>
                      <div class="mini-star-ring equ"></div>
                      <div class="mini-star-ring polar"></div>
                      <!-- 北斗与亮星点 -->
                      <span class="mini-sp polar-center">✦</span>
                      <span class="mini-sp p1" style="top:32%;left:48%">★</span>
                      <span class="mini-sp p2" style="top:28%;left:56%">★</span>
                      <span class="mini-sp p3" style="top:25%;left:64%">★</span>
                      <span class="mini-sp p4" style="top:28%;left:72%">★</span>
                      <span class="mini-sp p5" style="top:62%;left:35%">★</span>
                      <span class="mini-sp p6" style="top:70%;left:65%">★</span>
                    </div>
                  </div>
                  <div class="mini-staratlas-actions">
                    <button class="mwb-action-btn primary" @click="rotateMiniStarAtlas">
                      转动星盘 · 巡天一周
                    </button>
                    <button class="mwb-action-btn" @click="shiftMiniStarAtlasEpoch">
                      虞喜岁差 · 跃迁纪元
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋青铜龙洗微互动 -->
              <div v-else-if="activeTreasure.id === 'longxi'" class="mwb-longxi">
                <div class="mini-longxi-box">
                  <span class="mlx-title">青铜龙洗 · 案头搓摩 (共振度：{{ (miniLongxiEnergy * 100).toFixed(0) }}% ｜ 喷水高：{{ miniLongxiHeight }} 寸)</span>
                  <div class="mini-longxi-plate" @click="rubMiniLongxi">
                    <div class="mini-lx-handle left" :class="{ rubbing: miniLongxiRubbing }"></div>
                    <div class="mini-lx-basin">
                      <div class="mini-lx-water" :class="{ boiling: miniLongxiEnergy > 0.35 }">
                        <span v-if="miniLongxiEnergy > 0.35" class="mlx-spout sp1">💧</span>
                        <span v-if="miniLongxiEnergy > 0.35" class="mlx-spout sp2">💧</span>
                        <span v-if="miniLongxiEnergy > 0.35" class="mlx-spout sp3">💧</span>
                        <span v-if="miniLongxiEnergy > 0.35" class="mlx-spout sp4">💧</span>
                        <span class="mlx-fish">🐟</span>
                      </div>
                    </div>
                    <div class="mini-lx-handle right" :class="{ rubbing: miniLongxiRubbing }"></div>
                  </div>
                  <div class="mini-longxi-actions">
                    <button class="mwb-action-btn primary" @click="rubMiniLongxi">
                      搓摩双耳 · 自激喷水
                    </button>
                    <button class="mwb-action-btn" @click="tapMiniLongxi">
                      轻叩铜壁辨声
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋投壶微互动 -->
              <div v-else-if="activeTreasure.id === 'touhu'" class="mwb-touhu">
                <div class="mini-touhu-box">
                  <span class="mth-title">士大夫投壶 · 案头试射 (当前累筹：{{ miniTouhuScore }} 筹 ｜ 战果：【{{ miniTouhuResult }}】)</span>
                  <div class="mini-touhu-plate" @click="pitchMiniTouhu">
                    <div class="mini-th-field">
                      <div class="mini-th-arrow" :class="{ flying: miniTouhuPitching }">
                        <span class="mta-shaft"></span>
                        <span class="mta-tip">▲</span>
                      </div>
                      <div class="mini-th-pot">
                        <div class="mth-ear left"></div>
                        <div class="mth-body"></div>
                        <div class="mth-ear right"></div>
                      </div>
                    </div>
                  </div>
                  <div class="mini-touhu-actions">
                    <button class="mwb-action-btn primary" @click="pitchMiniTouhu">
                      发矢投壶 · 试射一箭
                    </button>
                    <button class="mwb-action-btn" @click="miniTouhuScore = 0; miniTouhuResult = '待射'; sfx.woodClack(0.06)">
                      重整算筹
                    </button>
                  </div>
                </div>
              </div>

              <!-- 北宋莲花刻漏微互动 -->
              <div v-else-if="activeTreasure.id === 'kelou'" class="mwb-kelou">
                <div class="mini-kelou-box">
                  <span class="mkl-title">莲花刻漏 · 案头试滴 (当前箭尺：第 {{ miniKelouWater }} 刻 ｜ 渴乌恒压)</span>
                  <div class="mini-kelou-plate" @click="dropMiniKelou">
                    <div class="mini-kl-tower">
                      <div class="mkl-top-tank"></div>
                      <div class="mkl-pipe"></div>
                      <div class="mkl-mid-tank">
                        <span class="mkl-drip">💧</span>
                      </div>
                      <div class="mkl-bot-tank">
                        <div class="mkl-water" :style="{ height: `${miniKelouWater * 0.35 + 8}px` }"></div>
                        <div class="mkl-staff" :style="{ bottom: `${miniKelouWater * 0.35 + 8}px` }"></div>
                        <div class="mkl-lotus"></div>
                      </div>
                    </div>
                  </div>
                  <div class="mini-kelou-actions">
                    <button class="mwb-action-btn primary" @click="dropMiniKelou">
                      渴乌下注 · 水滴升箭
                    </button>
                    <button class="mwb-action-btn" @click="primeMiniKelou">
                      疏通铜管引虹吸
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋指南车与记里鼓车微互动 -->
              <div v-else-if="activeTreasure.id === 'guche'" class="mwb-guche">
                <div class="mini-guche-box">
                  <span class="mgc-title">
                    {{ miniGucheMode === 'guche' ? `记里鼓车 · 已行 ${miniGucheDist} 步 (距一里击鼓剩 ${300 - (miniGucheDist % 300)} 步)` : `燕肃指南车 · 车身偏角 ${miniZhinanAngle}° ｜ 仙人恒指南` }}
                  </span>
                  <div class="mini-guche-plate" @click="miniGucheMode === 'guche' ? pushMiniGuche() : turnMiniZhinan()">
                    <div class="mgc-toggles">
                      <button
                        class="mgc-mode-pill"
                        :class="{ active: miniGucheMode === 'guche' }"
                        @click.stop="miniGucheMode = 'guche'; sfx.toggle()"
                      >
                        记里轮系
                      </button>
                      <button
                        class="mgc-mode-pill"
                        :class="{ active: miniGucheMode === 'zhinan' }"
                        @click.stop="miniGucheMode = 'zhinan'; sfx.toggle()"
                      >
                        燕肃差速
                      </button>
                    </div>

                    <div v-if="miniGucheMode === 'guche'" class="mini-cart-scene">
                      <div class="mini-chariot-body">
                        <div class="mc-box-upper">
                          <span class="mc-man">🪆</span>
                          <span class="mc-bell">🔔</span>
                        </div>
                        <div class="mc-box-lower">
                          <span class="mc-man" :class="{ strike: miniGucheDist % 300 === 0 }">🪆</span>
                          <span class="mc-drum" :class="{ pulse: miniGucheDist % 300 === 0 }">🥁</span>
                        </div>
                        <div class="mc-wheel" :style="{ transform: `rotate(${miniGucheWheelAngle}deg)` }"></div>
                      </div>
                    </div>

                    <div v-else class="mini-zhinan-scene">
                      <div class="mini-zn-chariot" :style="{ transform: `rotate(${miniZhinanAngle}deg)` }">
                        <span class="zn-car-icon">🛒</span>
                        <div class="zn-pointer-wrap" :style="{ transform: `rotate(${-miniZhinanAngle}deg)` }">
                          <span class="zn-pointer-immortal">👉</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="mini-guche-actions">
                    <button v-if="miniGucheMode === 'guche'" class="mwb-action-btn primary" @click="pushMiniGuche">
                      推车十五步 (拨齿轮系)
                    </button>
                    <button v-else class="mwb-action-btn primary" @click="turnMiniZhinan">
                      转动车辕四十五度 (验差动不变)
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋案头九连环微互动 -->
              <div v-else-if="activeTreasure.id === 'jiulian'" class="mwb-jiulian">
                <div class="mini-jiulian-box">
                  <span class="mjl-title">
                    {{ miniRings.every(r => !r) ? '✨ 三环尽解 · 妙手通关！' : `案头试解三环 · 已走 ${miniRingSteps} 步 (点击铜环上下)` }}
                  </span>
                  <div class="mini-jiulian-plate">
                    <div class="mini-jl-rig">
                      <div class="mjl-sword"></div>
                      <div class="mjl-rings-wrap">
                        <div
                          v-for="(on, idx) in miniRings"
                          :key="idx"
                          class="mjl-ring-item"
                          :class="{ on, off: !on }"
                          @click="toggleMiniRing(idx)"
                        >
                          <div class="mjl-ring-metal"></div>
                          <div class="mjl-stem"></div>
                          <span class="mjl-lbl">第{{ idx + 1 }}环</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="mini-jiulian-actions">
                    <button class="mwb-action-btn" @click="resetMiniRings">
                      恢复全套在钗
                    </button>
                    <button class="mwb-action-btn primary" @click="toggleMiniRing(0)">
                      翻转第 1 环 (自由步)
                    </button>
                  </div>
                </div>
              </div>

              <!-- 诸葛孔明八阵图微互动 -->
              <div v-else-if="activeTreasure.id === 'bazhen'" class="mwb-bazhen">
                <div class="mini-bazhen-box">
                  <span class="mbz-title">
                    八阵图 · {{ miniBazhenFmt === 'tian' ? '天覆阵 (圆)' : miniBazhenFmt === 'di' ? '地载阵 (方)' : '风扬阵 (旋)' }} ｜ 鱼复浦石垒
                  </span>
                  <div class="mini-bazhen-plate" :class="{ storm: miniBazhenStorm }" @click="cycleMiniBazhen">
                    <div class="mbz-grid" :class="miniBazhenFmt">
                      <span v-for="i in 16" :key="i" class="mbz-rock">🪨</span>
                    </div>
                    <div v-if="miniBazhenStorm" class="mbz-sand-storm">
                      <span>🌪️</span>
                    </div>
                  </div>
                  <div class="mini-bazhen-actions">
                    <button class="mwb-action-btn" @click="cycleMiniBazhen">
                      流转八大阵式
                    </button>
                    <button class="mwb-action-btn primary" @click="blowMiniStorm">
                      起狂风飞沙走石
                    </button>
                  </div>
                </div>
              </div>

              <!-- 大宋木版华容道微互动 -->
              <div v-else-if="activeTreasure.id === 'huarong'" class="mwb-huarong">
                <div class="mini-huarong-box">
                  <span class="mhr-title">
                    {{ miniHuarongCaoY === 3 ? '✨ 曹公出关 · 绝处逢生！' : `木版华容道 · 曹操下移第 ${miniHuarongSteps} 步 (点击滑动)` }}
                  </span>
                  <div class="mini-huarong-plate" @click="slideMiniHuarongCao">
                    <div class="mhr-board">
                      <!-- 曹操 2x2 方块 -->
                      <div
                        class="mhr-caocao"
                        :style="{ transform: `translateY(${miniHuarongCaoY * 26}px)` }"
                      >
                        <span>曹操</span>
                      </div>
                      <!-- 关羽与小卒 -->
                      <div class="mhr-guanyu">关羽</div>
                      <div class="mhr-soldier s1">卒</div>
                      <div class="mhr-soldier s2">卒</div>
                    </div>
                  </div>
                  <div class="mini-huarong-actions">
                    <button class="mwb-action-btn" @click="resetMiniHuarong">
                      棋盘复位
                    </button>
                    <button class="mwb-action-btn primary" @click="slideMiniHuarongCao">
                      曹公徐徐下挪
                    </button>
                  </div>
                </div>
              </div>

              <!-- 魏晋刘徽割圆术微互动 -->
              <div v-else-if="activeTreasure.id === 'geyuan'" class="mwb-geyuan">
                <div class="mini-geyuan-box">
                  <span class="mgy-title">
                    割圆术 · 正 {{ miniGeyuanSides }} 边形 (π ≈ {{ (miniGeyuanSides * Math.sin(Math.PI / miniGeyuanSides)).toFixed(4) }})
                  </span>
                  <div class="mini-geyuan-plate" @click="doubleMiniGeyuan">
                    <svg viewBox="0 0 100 100" class="mgy-svg">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="#2b261f" stroke-width="1.5" stroke-dasharray="2,2" opacity="0.4" />
                      <polygon
                        :points="Array.from({ length: miniGeyuanSides }, (_, i) => {
                          const a = (i * 2 * Math.PI) / miniGeyuanSides - Math.PI / 2;
                          return `${(50 + 42 * Math.cos(a)).toFixed(1)},${(50 + 42 * Math.sin(a)).toFixed(1)}`;
                        }).join(' ')"
                        fill="rgba(140, 45, 25, 0.12)"
                        stroke="#8c2d19"
                        stroke-width="1.5"
                      />
                      <circle cx="50" cy="50" r="2.5" fill="#8c2d19" />
                    </svg>
                  </div>
                  <div class="mini-geyuan-actions">
                    <button class="mwb-action-btn" @click="doubleMiniGeyuan">
                      倍分边数 ({{ miniGeyuanSides }} → {{ miniGeyuanSides >= 96 ? 6 : miniGeyuanSides * 2 }})
                    </button>
                    <button class="mwb-action-btn primary" @click="pingMiniGeyuanBalance">
                      天平密率微振
                    </button>
                  </div>
                </div>
              </div>

              <!-- 缺省互动：文人手泽把玩 -->
              <div v-else class="mwb-default">
                <span class="mwb-big-icon">{{ activeTreasure.icon }}</span>
                <p class="mwb-play-text">深层微物理模型已在专属工坊就绪</p>
                <button class="mwb-action-btn" @click="sfx.knock(); sfx.haptic(16)">
                  案头手泽鉴赏 (轻叩器物)
                </button>
              </div>
            </div>

            <!-- 进入工坊行动栏 -->
            <div class="bench-actions">
              <button class="enter-btn primary" @click="enterWorkshop(activeTreasure)">
                步入「{{ activeTreasure.name }}」专属工坊 →
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.duobaoge-page {
  min-height: 100vh;
  padding: var(--sp-4) 0 var(--sp-8);
  color: var(--fg, #221c16);
  background: var(--bg, #f4eee2);
  transition: background-color 0.3s ease, color 0.3s ease;
}

/* 晨曦与夜读氛围光 */
.duobaoge-page.morning {
  --shelf-bg: #2a1f18;
  --shelf-cell-bg: #35261d;
  --shelf-cell-hover: #463327;
  --shelf-border: #523b2e;
}
.duobaoge-page.candle {
  --shelf-bg: #221510;
  --shelf-cell-bg: #2d1c15;
  --shelf-cell-hover: #3d261d;
  --shelf-border: #6d3a24;
  filter: sepia(0.08);
}

.dbg-container {
  max-width: 1240px;
  margin: 0 auto;
}

/* 头部 */
.dbg-header {
  margin-bottom: var(--sp-4);
  border-bottom: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.15));
  padding-bottom: var(--sp-3);
}
.dbg-title-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  margin-bottom: var(--sp-3);
  flex-wrap: wrap;
}
.dbg-seal {
  font-family: var(--display, serif);
  background: var(--gold, #b83b26);
  color: #fff;
  font-size: 1.1rem;
  padding: 4px 8px;
  border-radius: 3px;
  box-shadow: inset 0 0 4px rgba(0,0,0,0.3);
}
.dbg-title-block {
  flex: 1;
}
.dbg-title {
  margin: 0;
  font-family: var(--display, serif);
  font-size: var(--fs-display, 1.8rem);
  letter-spacing: 0.08em;
  color: var(--fg, #221c16);
}
.dbg-subtitle {
  margin: 2px 0 0;
  font-size: var(--fs-note, 0.85rem);
  color: var(--dim, #665b4f);
}
.dbg-controls {
  display: flex;
  gap: var(--sp-2);
}
.dbg-mode-btn {
  background: var(--panel, #fff);
  border: 1px solid var(--line, rgba(0,0,0,0.15));
  color: var(--dim, #665b4f);
  font-family: var(--display, serif);
  font-size: 0.82rem;
  padding: 4px 12px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.dbg-mode-btn:hover {
  border-color: var(--gold, #b83b26);
  color: var(--fg, #221c16);
}
.dbg-mode-btn.active {
  background: var(--gold, #b83b26);
  color: #fff;
  border-color: var(--gold, #b83b26);
}

/* 过滤标签 */
.dbg-nav-filters {
  display: flex;
  gap: var(--sp-2);
  flex-wrap: wrap;
}
.filter-tag {
  background: transparent;
  border: 1px solid var(--line, rgba(0,0,0,0.15));
  color: var(--dim, #665b4f);
  padding: 3px 12px;
  font-size: 0.84rem;
  font-family: var(--display, serif);
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.filter-tag:hover {
  border-color: var(--gold, #b83b26);
  color: var(--fg, #221c16);
}
.filter-tag.active {
  background: var(--panel-3, rgba(0,0,0,0.06));
  color: var(--gold, #b83b26);
  border-color: var(--gold, #b83b26);
  font-weight: 700;
}

/* 主工作台双栏 */
.dbg-workspace {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: var(--sp-4);
  align-items: start;
}
@media (max-width: 900px) {
  .dbg-workspace {
    grid-template-columns: 1fr;
  }
}

/* 左侧花梨木博古架 */
.dbg-shelf {
  background: var(--shelf-bg);
  border: 4px solid var(--shelf-border);
  box-shadow: 0 16px 36px rgba(0,0,0,0.25), inset 0 0 20px rgba(0,0,0,0.6);
  padding: var(--sp-3);
  border-radius: 4px;
}
.shelf-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-bottom: 1px solid var(--shelf-border);
  padding-bottom: 8px;
  margin-bottom: var(--sp-3);
  color: #dfc8b3;
}
.shelf-title {
  font-family: var(--display, serif);
  font-size: 1.05rem;
  letter-spacing: 0.1em;
}
.shelf-tip {
  font-size: 0.78rem;
  color: #a89481;
}

.shelf-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
@media (max-width: 600px) {
  .shelf-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.shelf-cell {
  background: var(--shelf-cell-bg);
  border: 2px solid var(--shelf-border);
  box-shadow: inset 0 0 12px rgba(0,0,0,0.4);
  border-radius: 3px;
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
  min-height: 120px;
}
.shelf-cell:hover {
  background: var(--shelf-cell-hover);
  border-color: var(--gold, #b83b26);
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgba(0,0,0,0.3);
}
.shelf-cell.active {
  border-color: var(--gold, #b83b26);
  box-shadow: 0 0 0 2px var(--gold, #b83b26), inset 0 0 15px rgba(184, 59, 38, 0.3);
}

.shelf-cell.large {
  grid-column: span 2;
}
.shelf-cell.tall {
  grid-row: span 2;
  min-height: 250px;
}
.shelf-cell.wide {
  grid-column: span 2;
}

.cell-inner {
  padding: 10px;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  box-sizing: border-box;
}
.cell-tag {
  font-size: 0.72rem;
  color: #bfa38a;
  border-left: 2px solid var(--gold, #b83b26);
  padding-left: 4px;
  line-height: 1;
}
.cell-icon-wrap {
  align-self: center;
  margin: 10px 0;
  transition: transform 0.3s ease;
}
.cell-icon {
  font-size: 2.2rem;
  display: block;
}
.cell-meta {
  border-top: 1px dashed rgba(255,255,255,0.08);
  padding-top: 6px;
}
.cell-name {
  display: block;
  font-family: var(--display, serif);
  font-size: 0.92rem;
  color: #f0e2d4;
  letter-spacing: 0.05em;
}
.cell-dynasty {
  font-size: 0.74rem;
  color: #9f8772;
}
.active-bead {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 7px;
  height: 7px;
  background: var(--gold, #b83b26);
  border-radius: 50%;
  box-shadow: 0 0 6px var(--gold, #b83b26);
}

/* 右侧手泽台 */
.dbg-bench {
  padding: var(--sp-4);
  background: var(--panel, #fff);
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.15));
}
.bench-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: var(--rule-hair, 1px) dashed var(--line, rgba(0,0,0,0.15));
  padding-bottom: var(--sp-2);
  margin-bottom: var(--sp-3);
}
.bench-cap {
  font-family: var(--display, serif);
  font-size: 0.86rem;
  color: var(--dim, #665b4f);
}
.bench-badge {
  font-size: 0.74rem;
  color: var(--gold, #b83b26);
  border: 1px solid var(--gold, #b83b26);
  padding: 1px 6px;
  border-radius: 2px;
}

.bench-title-block {
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
}
.bench-item-name {
  margin: 0;
  font-family: var(--display, serif);
  font-size: 1.4rem;
  color: var(--fg, #221c16);
}
.bench-item-dynasty {
  font-size: 0.85rem;
  color: var(--dim, #665b4f);
}

.bench-quote {
  margin: var(--sp-3) 0;
  padding: var(--sp-2) var(--sp-3);
  background: var(--panel-2, rgba(0,0,0,0.03));
  border-left: var(--rule-head, 3px) solid var(--gold, #b83b26);
}
.bq-text {
  margin: 0 0 4px;
  font-family: var(--display, serif);
  font-size: 0.95rem;
  color: var(--fg, #221c16);
  line-height: 1.5;
}
.bq-src {
  font-size: 0.76rem;
  color: var(--dim, #665b4f);
  font-style: normal;
}
.bench-desc {
  font-size: 0.88rem;
  color: var(--dim, #665b4f);
  line-height: 1.6;
  margin-bottom: var(--sp-4);
}

/* 微互动试验场 */
.mini-workbench {
  background: var(--panel-3, rgba(0,0,0,0.04));
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.12));
  padding: var(--sp-3);
  border-radius: 3px;
  margin-bottom: var(--sp-4);
  text-align: center;
}
.mwb-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--display, serif);
  font-size: 0.84rem;
  color: var(--fg, #221c16);
  margin-bottom: var(--sp-3);
  border-bottom: 1px solid var(--line, rgba(0,0,0,0.1));
  padding-bottom: 4px;
}
.mwb-title small {
  color: var(--dim, #665b4f);
}

/* 浑天仪环 */
.mwb-sphere {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-3);
}
.sphere-rings {
  width: 140px;
  height: 140px;
  border-radius: 50%;
  position: relative;
  display: grid;
  place-items: center;
  transition: transform 0.4s var(--ease-out, ease);
}
.ring {
  position: absolute;
  border-radius: 50%;
  border: 2px solid var(--gold, #b83b26);
}
.r-outer { width: 130px; height: 130px; border-style: solid; }
.r-mid { width: 95px; height: 95px; border-style: dashed; transform: rotate(45deg); }
.r-inner { width: 60px; height: 60px; border-style: dotted; }
.sphere-core {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--gold, #b83b26);
}

/* 算盘微型 */
.mwb-abacus {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
}
.mini-abacus-frame {
  display: flex;
  gap: 12px;
  background: #382417;
  border: 3px solid #20130a;
  padding: 8px 14px;
  border-radius: 4px;
}
.mini-rod {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  position: relative;
}
.mini-rod::before {
  content: '';
  position: absolute;
  width: 2px;
  height: 100%;
  background: #88654b;
  z-index: 0;
}
.mini-bead {
  width: 18px;
  height: 10px;
  background: #c28859;
  border: 1px solid #66391d;
  border-radius: 3px;
  z-index: 1;
  cursor: pointer;
  transition: transform 0.1s ease;
}
.mini-bead.upper.down {
  transform: translateY(12px);
}
.mini-beam {
  width: 24px;
  height: 4px;
  background: #20130a;
  margin: 4px 0;
  z-index: 1;
}

/* 铜钱微型 */
.coins-toss-box {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: var(--sp-3);
}
.mini-coin {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: radial-gradient(circle, #8a734e, #534327);
  border: 2px solid #bba373;
  display: grid;
  place-items: center;
  color: #e5d7b5;
  font-family: var(--display, serif);
  font-size: 0.76rem;
  box-shadow: 0 4px 8px rgba(0,0,0,0.2);
  transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

/* 古琴弦微型 */
.strings-box {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: var(--sp-2);
}
.mini-string {
  display: flex;
  align-items: center;
  gap: 10px;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 4px;
}
.str-line {
  flex: 1;
  height: 2px;
  background: #a98f78;
  transition: transform 0.1s ease;
}
.mini-string.vibrating .str-line {
  animation: stringVibe 0.25s ease-in-out infinite alternate;
  background: var(--gold, #b83b26);
}
@keyframes stringVibe {
  from { transform: translateY(-2px); }
  to { transform: translateY(2px); }
}
.str-label {
  font-size: 0.78rem;
  font-family: var(--display, serif);
  color: var(--fg, #221c16);
  min-width: 48px;
  text-align: left;
}

/* 围棋微型 */
.mini-go-grid {
  display: grid;
  grid-template-columns: repeat(4, 32px);
  grid-template-rows: repeat(4, 32px);
  gap: 2px;
  background: #d8a05c;
  border: 2px solid #6b4317;
  padding: 8px;
  justify-content: center;
  margin-bottom: var(--sp-2);
}
.go-cell {
  background: transparent;
  border: 1px solid rgba(0,0,0,0.15);
  display: grid;
  place-items: center;
  cursor: pointer;
  padding: 0;
}
.go-stone {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  box-shadow: 0 2px 4px rgba(0,0,0,0.3);
}
.go-stone.black {
  background: #1a1a1a;
}
.go-stone.white {
  background: #faf8f5;
  border: 1px solid #d4cebe;
}
.mwb-btns-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.78rem;
}
.mwb-reset-btn {
  background: transparent;
  border: 1px solid var(--line, rgba(0,0,0,0.2));
  font-size: 0.74rem;
  padding: 2px 8px;
  cursor: pointer;
}

/* 印章微型 */
.seal-stamp-paper {
  width: 120px;
  height: 120px;
  background: #fbf8f0;
  border: 1px solid #e0d8c8;
  box-shadow: inset 0 0 8px rgba(0,0,0,0.05);
  margin: 0 auto var(--sp-3);
  display: grid;
  place-items: center;
}
.seal-placeholder {
  font-size: 0.78rem;
  color: #bbb;
}
.stamped-mark {
  border: 2px solid var(--gold, #b83b26);
  padding: 6px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  color: var(--gold, #b83b26);
  font-family: var(--display, serif);
  font-weight: 700;
  font-size: 1.1rem;
  letter-spacing: 2px;
  animation: stampPop 0.2s var(--ease-out, ease);
}
@keyframes stampPop {
  0% { transform: scale(1.4); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

/* 缺省 */
.mwb-big-icon {
  font-size: 3rem;
  display: block;
  margin-bottom: 6px;
}
.mwb-play-text {
  font-size: 0.82rem;
  color: var(--dim, #665b4f);
  margin-bottom: var(--sp-2);
}

.mwb-action-btn {
  background: var(--panel, #fff);
  border: 1px solid var(--gold, #b83b26);
  color: var(--gold, #b83b26);
  font-family: var(--display, serif);
  font-size: 0.85rem;
  padding: 6px 16px;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.mwb-action-btn:hover {
  background: var(--gold, #b83b26);
  color: #fff;
}
.mwb-hint {
  font-size: 0.74rem;
  color: var(--dim, #665b4f);
}

.mwb-bianzhong {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-bell-visual {
  width: 100%;
  padding: 1rem 0.5rem;
  background: linear-gradient(135deg, #2c4a3e, #1a2d26);
  border: 1px solid #4d7a64;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  transition: all 0.2s;
}
.mini-bell-visual.sui {
  box-shadow: 0 0 16px rgba(223, 200, 136, 0.7);
  border-color: #dfc888;
}
.mini-bell-visual.gu {
  box-shadow: 0 0 16px rgba(184, 59, 38, 0.8);
  border-color: #b83b26;
}
.mini-bell-title {
  color: #dfc888;
  font-family: var(--display, serif);
  font-size: 0.88rem;
  letter-spacing: 0.05em;
}
.mini-bell-actions {
  display: flex;
  gap: 0.5rem;
  width: 100%;
}
.mini-bell-btn {
  flex: 1;
  padding: 8px 6px;
  border: 1px solid rgba(223, 200, 136, 0.4);
  background: rgba(0, 0, 0, 0.35);
  color: #f7f4ed;
  font-family: var(--display, serif);
  font-size: 0.8rem;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s;
}
.mini-bell-btn:hover {
  background: rgba(223, 200, 136, 0.25);
  border-color: #dfc888;
}
.mini-bell-btn.gu:hover {
  background: rgba(184, 59, 38, 0.4);
  border-color: #b83b26;
}

.mwb-luban {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-luban-box {
  width: 100%;
  padding: 0.85rem 0.75rem;
  background: linear-gradient(135deg, #3d2b1f, #22160e);
  border: 1px solid #7d5939;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.ml-title {
  color: #dfc888;
  font-family: var(--display, serif);
  font-size: 0.85rem;
}
.ml-slider {
  width: 100%;
  accent-color: #b83b26;
  cursor: pointer;
}
.ml-status {
  font-size: 0.75rem;
  color: #c4b5a2;
}

.mwb-piying {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-piying-box {
  width: 100%;
  padding: 0.85rem 0.75rem;
  background: linear-gradient(135deg, #2a221b, #191410);
  border: 1px solid rgba(184, 59, 38, 0.4);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  transition: all 0.2s ease;
}
.mini-piying-box.drum {
  border-color: #dfc888;
  box-shadow: 0 0 12px rgba(223, 200, 136, 0.2);
}
.mini-piying-box.gong {
  border-color: #b83b26;
  box-shadow: 0 0 12px rgba(184, 59, 38, 0.25);
}
.mp-title {
  color: #dfc888;
  font-family: var(--display, serif);
  font-size: 0.85rem;
}
.mini-piying-actions {
  display: flex;
  gap: 0.5rem;
  width: 100%;
}
.mini-piying-btn {
  flex: 1;
  padding: 8px 6px;
  border: 1px solid rgba(223, 200, 136, 0.4);
  background: rgba(0, 0, 0, 0.35);
  color: #f7f4ed;
  font-family: var(--display, serif);
  font-size: 0.8rem;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s;
}
.mini-piying-btn:hover {
  background: rgba(223, 200, 136, 0.25);
  border-color: #dfc888;
}
.mini-piying-btn.gong:hover {
  background: rgba(184, 59, 38, 0.4);
  border-color: #b83b26;
}

.mwb-didong {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-didong-box {
  width: 100%;
  padding: 0.85rem 0.75rem;
  background: linear-gradient(135deg, #2b2219, #1b1510);
  border: 1px solid rgba(197, 160, 89, 0.4);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  transition: all 0.2s ease;
}
.mini-didong-box.triggered {
  border-color: #b83b26;
  box-shadow: 0 0 14px rgba(184, 59, 38, 0.35);
}
.md-title {
  color: #dfc888;
  font-family: var(--display, serif);
  font-size: 0.85rem;
}
.mini-didong-actions {
  display: flex;
  gap: 0.5rem;
  width: 100%;
}
.mini-didong-btn {
  flex: 1;
  padding: 8px 6px;
  border: 1px solid rgba(223, 200, 136, 0.4);
  background: rgba(0, 0, 0, 0.35);
  color: #f7f4ed;
  font-family: var(--display, serif);
  font-size: 0.8rem;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.15s;
}
.mini-didong-btn:hover {
  background: rgba(223, 200, 136, 0.25);
  border-color: #dfc888;
}
.mini-didong-btn.west:hover {
  background: rgba(184, 59, 38, 0.4);
  border-color: #b83b26;
}

.mwb-luopan {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-luopan-box {
  width: 100%;
  padding: 0.85rem 0.75rem;
  background: linear-gradient(135deg, #2b1f14, #1b130c);
  border: 1px solid rgba(223, 200, 136, 0.4);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}
.mini-luopan-compass {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: radial-gradient(circle, #cbb692 0%, #876f4e 100%);
  border: 2px solid #dfc888;
  position: relative;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
  transition: transform 0.3s ease-out;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-needle {
  width: 3px;
  height: 48px;
  background: linear-gradient(to bottom, #b83b26 50%, #2b2118 50%);
  border-radius: 2px;
}

.mwb-yixiang {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-yixiang-box {
  width: 100%;
  padding: 0.85rem 0.75rem;
  background: linear-gradient(135deg, #2b1f14, #1b130c);
  border: 1px solid rgba(223, 200, 136, 0.4);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}
.my-title {
  font-family: var(--display, serif);
  font-size: 0.82rem;
  color: #dfc888;
  text-align: center;
}
.mini-wheel-container {
  position: relative;
  width: 72px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-yixiang-wheel {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 3px solid #8c7050;
  background: radial-gradient(circle, #3b2c1e 0%, #1f160e 100%);
  position: relative;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
  transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.wheel-spoke {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 2px;
  background: #cfbfa8;
  transform-origin: center;
}
.wheel-spoke.s1 { transform: rotate(0deg); }
.wheel-spoke.s2 { transform: rotate(45deg); }
.wheel-spoke.s3 { transform: rotate(90deg); }
.wheel-spoke.s4 { transform: rotate(135deg); }
.mini-tongue-pin {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 8px;
  height: 14px;
  background: #a62b21;
  border-radius: 2px;
  transform-origin: top right;
  transition: transform 0.15s ease;
}
.mini-tongue-pin.tripped {
  transform: rotate(-35deg);
  background: #dfc888;
}
.mini-yixiang-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-yixiang-actions .mwb-action-btn {
  flex: 1;
}

.mwb-ceramics {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-ceramics-box {
  width: 100%;
  padding: 0.85rem 0.75rem;
  background: linear-gradient(135deg, #2b1f14, #1b130c);
  border: 1px solid rgba(223, 200, 136, 0.4);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}
.mc-title {
  font-family: var(--display, serif);
  font-size: 0.82rem;
  color: #dfc888;
  text-align: center;
}
.mini-vase-display {
  width: 72px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.mini-vase-shape {
  width: 38px;
  height: 60px;
  border-radius: 12px 12px 6px 6px;
  border: 2px solid #5d4734;
  position: relative;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
  transition: all 0.2s ease;
}
.mini-vase-shape:hover {
  transform: scale(1.05);
}
.mini-vase-cracks {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(circle, rgba(43, 33, 24, 0.6) 1px, transparent 1px);
  background-size: 6px 6px;
  border-radius: inherit;
}
.mini-ceramics-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-ceramics-actions .mwb-action-btn {
  flex: 1;
}

.mwb-huozi {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-2);
}
.mini-huozi-box {
  width: 100%;
  padding: 0.85rem 0.75rem;
  background: linear-gradient(135deg, #2b1f14, #1b130c);
  border: 1px solid rgba(223, 200, 136, 0.4);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
}
.mh-title {
  font-family: var(--display, serif);
  font-size: 0.82rem;
  color: #dfc888;
  text-align: center;
}
.mini-chase-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 4px;
  padding: 6px;
  background: #3a322d;
  border: 1px solid #1f1a17;
  border-radius: 3px;
}
.mini-chase-cell {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #574635;
  color: #dfc888;
  font-family: var(--display, serif);
  font-size: 0.76rem;
  font-weight: bold;
  border-radius: 2px;
  cursor: pointer;
  box-shadow: inset 0 0 2px rgba(0, 0, 0, 0.5);
  transition: all 0.15s ease;
}
.mini-chase-cell.filled {
  background: #9c8167;
  color: #2b1f14;
}
.mini-chase-cell.pressed {
  transform: scale(0.92);
  background: #2b1f14;
  color: #dfc888;
}
.mini-huozi-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-huozi-actions .mwb-action-btn {
  flex: 1;
}

/* 西汉透光镜微互动样式 */
.mwb-touguang {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.mini-touguang-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
}
.mt-title {
  font-size: 0.82rem;
  color: #dfc888;
  text-align: center;
}
.mini-touguang-display {
  display: flex;
  align-items: center;
  justify-content: space-around;
  width: 100%;
  padding: 12px;
  background: #2b2520;
  border-radius: 4px;
  border: 1px solid #4a3e35;
  cursor: pointer;
}
.mini-mirror-disc {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: radial-gradient(circle, #384e42 0%, #1c2b23 80%);
  border: 4px solid #5c4a35;
  position: relative;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
  transition: all 0.3s ease;
}
.mini-mirror-disc.polished {
  background: radial-gradient(circle, #ecd07a 0%, #a48132 70%, #473612 100%);
  border-color: #ffd885;
}
.mini-mirror-glare {
  position: absolute;
  top: 15%;
  left: 20%;
  width: 25px;
  height: 25px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.7) 0%, transparent 70%);
  border-radius: 50%;
}
.mini-projection-wall {
  width: 90px;
  height: 90px;
  background: #ede6d8;
  border: 1px solid #b8ab97;
  border-radius: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}
.mini-projection-wall.candle {
  background: #f0dfce;
}
.mini-projection-wall.illuminated {
  box-shadow: 0 0 14px rgba(255, 205, 80, 0.65);
}
.mini-wall-dim {
  font-size: 0.72rem;
  color: #a89d8d;
}
.mini-wall-caustic {
  font-family: var(--display, serif);
  font-size: 0.82rem;
  font-weight: bold;
  color: #633f07;
  line-height: 1.3;
  letter-spacing: 0.1em;
  text-shadow: 0 0 4px #ffe694;
}
.mini-touguang-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-touguang-actions .mwb-action-btn {
  flex: 1;
}

/* 宋代走马灯微互动样式 */
.mwb-zoumadeng {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.mini-zmd-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
}
.mz-title {
  font-size: 0.82rem;
  color: #dfc888;
  text-align: center;
}
.mini-zmd-display {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 12px;
  background: #251d18;
  border-radius: 4px;
  border: 1px solid #4a382b;
  cursor: pointer;
}
.mini-lantern-frame {
  width: 90px;
  height: 90px;
  border: 4px solid #5a3821;
  background: rgba(45, 30, 20, 0.6);
  border-radius: 6px;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
  transition: all 0.3s ease;
}
.mini-lantern-frame.lit {
  box-shadow: 0 0 16px rgba(255, 160, 50, 0.5);
  background: rgba(100, 60, 30, 0.4);
}
.mini-lantern-shadows {
  display: flex;
  gap: 12px;
  position: absolute;
  transition: transform 0.4s ease-out;
}
.mz-shadow {
  font-size: 1.4rem;
  filter: drop-shadow(0 0 4px rgba(0, 0, 0, 0.9));
}
.mini-candle-flame {
  width: 10px;
  height: 16px;
  background: radial-gradient(circle, #ffea78 0%, #ff5511 70%, transparent 100%);
  border-radius: 50% 50% 30% 30%;
  position: absolute;
  bottom: 8px;
  pointer-events: none;
  filter: blur(1px);
}
.mini-zmd-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-zmd-actions .mwb-action-btn {
  flex: 1;
}

/* 明代朱载堉十二律吕微互动样式 */
.mwb-lvlu {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.mini-lvlu-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
}
.mlv-title {
  font-size: 0.82rem;
  color: #dfc888;
  text-align: center;
}
.mini-lvlu-display {
  width: 100%;
  padding: 10px;
  background: #231b15;
  border-radius: 4px;
  border: 1px solid #4a382a;
}
.mini-pipes-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  height: 60px;
  padding: 0 4px;
}
.mini-pipe-bar {
  width: 14px;
  background: #bfa460;
  border-radius: 2px 2px 0 0;
  border: 1px solid #6b5324;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: all 0.2s ease;
}
.mini-pipe-bar:hover,
.mini-pipe-bar.active {
  background: #ffea78;
  box-shadow: 0 0 10px rgba(255, 220, 100, 0.7);
  transform: translateY(-4px);
}
.mini-pipe-bar.blown .mini-ash-cap {
  transform: translateY(-12px);
  opacity: 0;
}
.mini-ash-cap {
  width: 10px;
  height: 3px;
  background: #ffffff;
  border-radius: 1px;
  box-shadow: 0 0 4px #ffffff;
  transition: all 0.3s ease;
}
.mini-p-label {
  font-size: 0.58rem;
  font-family: serif;
  color: #2b1f15;
  font-weight: bold;
}
.mini-lvlu-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-lvlu-actions .mwb-action-btn {
  flex: 1;
}

/* 18. 司南微互动样式 */
.mwb-sinan {
  width: 100%;
}
.mini-sinan-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.msn-title {
  font-size: 0.78rem;
  color: var(--text-sub, #8c7f73);
  font-family: serif;
}
.mini-sinan-plate {
  width: 120px;
  height: 120px;
  background: #1c1714;
  border: 2px solid #5a493a;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.6);
}
.mini-sinan-disk {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: radial-gradient(circle, #383025 0%, #1a1612 100%);
  border: 1px solid #857053;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-sinan-spoon {
  width: 16px;
  height: 60px;
  position: relative;
  transition: transform 0.65s cubic-bezier(0.25, 1, 0.5, 1);
  transform-origin: center 18px;
}
.mini-sinan-spoon.spinning {
  transition: transform 0.7s cubic-bezier(0.1, 0.8, 0.3, 1);
}
.msn-bowl {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #665545, #221c17);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.7);
  position: absolute;
  top: 9px;
  left: -1px;
}
.msn-handle {
  width: 3px;
  height: 38px;
  background: linear-gradient(to bottom, #4a3e33, #221c17);
  position: absolute;
  top: 24px;
  left: 6.5px;
  border-radius: 0 0 2px 2px;
}
.mini-sinan-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-sinan-actions .mwb-action-btn {
  flex: 1;
}

/* 19. 日晷微互动样式 */
.mwb-rigui {
  width: 100%;
}
.mini-rigui-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.mrg-title {
  font-size: 0.78rem;
  color: var(--text-sub, #8c7f73);
  font-family: serif;
}
.mini-rigui-plate {
  width: 120px;
  height: 120px;
  background: #221c17;
  border: 2px solid #5a493a;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.mini-rigui-disk {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  background: radial-gradient(circle, #fcfaf5 0%, #e2d9c8 100%);
  border: 1px solid #9c8360;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.35);
}
.mini-rigui-disk.lower {
  background: radial-gradient(circle, #ede6d8 0%, #c4b9a3 100%);
}
.mini-rigui-shadow {
  position: absolute;
  width: 3px;
  height: 42px;
  background: linear-gradient(to bottom, rgba(20, 15, 10, 0.75), transparent);
  transform-origin: center 48px;
  top: 6px;
  border-radius: 2px;
  transition: transform 0.25s ease;
}
.mini-rigui-pin {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #d4af37;
  border: 1px solid #7c581a;
  z-index: 2;
}
.mini-rigui-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-rigui-actions .mwb-action-btn {
  flex: 1;
}

/* 20. 苏州石刻天文图微互动样式 */
.mwb-staratlas {
  width: 100%;
}
.mini-staratlas-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.msta-title {
  font-size: 0.78rem;
  color: var(--text-sub, #8c7f73);
  font-family: serif;
}
.mini-staratlas-plate {
  width: 120px;
  height: 120px;
  background: #141210;
  border: 2px solid #5a493a;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.mini-staratlas-disk {
  width: 104px;
  height: 104px;
  border-radius: 50%;
  background: radial-gradient(circle, #252a34 0%, #151820 70%, #0d0f14 100%);
  border: 1px solid #7c6848;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
  transition: transform 0.4s ease-out;
}
.mini-staratlas-milkyway {
  position: absolute;
  width: 120px;
  height: 40px;
  background: radial-gradient(ellipse at center, rgba(160, 180, 210, 0.18) 0%, transparent 70%);
  transform: rotate(35deg);
  pointer-events: none;
}
.mini-star-ring {
  position: absolute;
  border-radius: 50%;
  border: 1px dashed rgba(200, 180, 140, 0.35);
  pointer-events: none;
}
.mini-star-ring.outer {
  width: 96px;
  height: 96px;
}
.mini-star-ring.equ {
  width: 66px;
  height: 66px;
  border-color: rgba(184, 59, 38, 0.45);
}
.mini-star-ring.polar {
  width: 32px;
  height: 32px;
  border-color: rgba(212, 175, 55, 0.5);
}
.mini-sp {
  position: absolute;
  color: #eedd99;
  font-size: 0.55rem;
  line-height: 1;
  pointer-events: none;
  filter: drop-shadow(0 0 2px rgba(255, 255, 200, 0.6));
}
.mini-sp.polar-center {
  color: #ff5533;
  font-size: 0.7rem;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
.mini-staratlas-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-staratlas-actions .mwb-action-btn {
  flex: 1;
}

/* 21. 青铜龙洗微互动样式 */
.mwb-longxi {
  width: 100%;
}
.mini-longxi-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.mlx-title {
  font-size: 0.78rem;
  color: var(--text-sub, #8c7f73);
  font-family: serif;
}
.mini-longxi-plate {
  width: 130px;
  height: 110px;
  background: #192019;
  border: 2px solid #3c4c3b;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  cursor: pointer;
}
.mini-lx-handle {
  width: 12px;
  height: 48px;
  background: #4a5c48;
  border: 1px solid #233021;
  border-radius: 3px;
  transition: transform 0.15s ease;
}
.mini-lx-handle.left {
  margin-right: 6px;
}
.mini-lx-handle.right {
  margin-left: 6px;
}
.mini-lx-handle.rubbing {
  background: #7ca878;
  transform: scaleY(1.15);
}
.mini-lx-basin {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: radial-gradient(circle, #2d3b2b 0%, #172418 100%);
  border: 2px solid #5a7056;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.6);
}
.mini-lx-water {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: radial-gradient(circle, #385e50 0%, #1c362c 100%);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}
.mini-lx-water.boiling {
  animation: miniWaterVibrate 0.12s infinite alternate;
  background: radial-gradient(circle, #5ca088 0%, #294c3e 100%);
}
@keyframes miniWaterVibrate {
  0% { transform: scale(0.98); }
  100% { transform: scale(1.02); }
}
.mlx-fish {
  font-size: 1.1rem;
  opacity: 0.65;
  filter: drop-shadow(0 0 2px rgba(0,0,0,0.5));
}
.mlx-spout {
  position: absolute;
  font-size: 0.75rem;
  animation: miniSpoutJump 0.35s infinite alternate;
}
.mlx-spout.sp1 { top: 6px; left: 10px; }
.mlx-spout.sp2 { top: 6px; right: 10px; animation-delay: 0.08s; }
.mlx-spout.sp3 { bottom: 6px; left: 10px; animation-delay: 0.16s; }
.mlx-spout.sp4 { bottom: 6px; right: 10px; animation-delay: 0.24s; }
@keyframes miniSpoutJump {
  0% { transform: translateY(0) scale(0.8); opacity: 0.5; }
  100% { transform: translateY(-8px) scale(1.2); opacity: 1; }
}
.mini-longxi-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-longxi-actions .mwb-action-btn {
  flex: 1;
}

/* 22. 投壶微互动样式 */
.mwb-touhu {
  width: 100%;
}
.mini-touhu-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.mth-title {
  font-size: 0.78rem;
  color: var(--text-sub, #8c7f73);
  font-family: serif;
}
.mini-touhu-plate {
  width: 140px;
  height: 100px;
  background: #171412;
  border: 2px solid #4a3d31;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}
.mini-th-field {
  width: 100%;
  height: 100%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  box-sizing: border-box;
}
.mini-th-arrow {
  position: relative;
  display: flex;
  align-items: center;
  transition: transform 0.28s ease-out;
}
.mini-th-arrow.flying {
  transform: translate(68px, -18px) rotate(-15deg);
}
.mta-shaft {
  width: 28px;
  height: 2px;
  background: #a87948;
}
.mta-tip {
  font-size: 0.65rem;
  color: #c44030;
  transform: rotate(90deg);
  margin-left: -2px;
}
.mini-th-pot {
  display: flex;
  align-items: center;
  position: relative;
}
.mth-body {
  width: 20px;
  height: 44px;
  background: linear-gradient(to right, #384836, #212c1f);
  border: 1.5px solid #5a7056;
  border-radius: 3px;
}
.mth-ear {
  width: 6px;
  height: 20px;
  border: 1.5px solid #6c8868;
  border-radius: 2px;
}
.mth-ear.left { margin-right: 1px; }
.mth-ear.right { margin-left: 1px; }
.mini-touhu-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-touhu-actions .mwb-action-btn {
  flex: 1;
}

/* 23. 燕肃莲花刻漏微互动 */
.mwb-kelou {
  width: 100%;
}
.mini-kelou-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
}
.mkl-title {
  font-size: 0.78rem;
  color: var(--ink-faint, #7a6e5d);
  font-family: var(--display, serif);
  letter-spacing: 0.04em;
}
.mini-kelou-plate {
  width: 100%;
  height: 120px;
  background: rgba(30, 24, 18, 0.04);
  border: 1px dashed rgba(160, 140, 110, 0.3);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}
.mini-kl-tower {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  width: 100px;
  height: 110px;
}
.mkl-top-tank {
  width: 38px;
  height: 14px;
  background: #604a32;
  border: 1.5px solid #2e2417;
  border-radius: 2px;
}
.mkl-pipe {
  width: 3px;
  height: 10px;
  background: #b5894b;
}
.mkl-mid-tank {
  width: 48px;
  height: 20px;
  background: #4a3b29;
  border: 1.5px solid #2e2417;
  border-radius: 2px;
  position: relative;
  display: flex;
  justify-content: center;
}
.mkl-drip {
  position: absolute;
  top: 18px;
  font-size: 10px;
  animation: mkl-drip-anim 1s infinite ease-in;
}
@keyframes mkl-drip-anim {
  0% { transform: translateY(0) scale(0.8); opacity: 0.9; }
  80% { transform: translateY(14px) scale(1); opacity: 1; }
  100% { transform: translateY(18px) scale(0.4); opacity: 0; }
}
.mkl-bot-tank {
  width: 56px;
  height: 48px;
  margin-top: 14px;
  border: 2px solid #2e2417;
  border-radius: 0 0 8px 8px;
  position: relative;
  background: rgba(46, 36, 23, 0.1);
  overflow: hidden;
}
.mkl-water {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(70, 130, 180, 0.5);
  border-top: 1px solid rgba(135, 206, 235, 0.8);
  transition: height 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mkl-staff {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 3px;
  height: 42px;
  background: #c29b38;
  border: 0.5px solid #4a3810;
  transition: bottom 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mkl-lotus {
  position: absolute;
  top: -2px;
  left: 50%;
  transform: translateX(-50%);
  width: 14px;
  height: 5px;
  border-radius: 50% 50% 0 0;
  background: #3e7b50;
}
.mini-kelou-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-kelou-actions .mwb-action-btn {
  flex: 1;
}

/* 24. 指南车与记里鼓车微互动 */
.mwb-guche {
  width: 100%;
}
.mini-guche-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
}
.mgc-title {
  font-size: 0.78rem;
  color: var(--ink-faint, #7a6e5d);
  font-family: var(--display, serif);
  letter-spacing: 0.04em;
  text-align: center;
}
.mini-guche-plate {
  width: 100%;
  height: 124px;
  background: rgba(30, 24, 18, 0.04);
  border: 1px dashed rgba(160, 140, 110, 0.3);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}
.mgc-toggles {
  position: absolute;
  top: 6px;
  right: 6px;
  display: flex;
  gap: 4px;
  z-index: 2;
}
.mgc-mode-pill {
  background: #ede6da;
  border: 1px solid #c8beaf;
  font-size: 0.68rem;
  padding: 2px 6px;
  cursor: pointer;
  border-radius: 2px;
}
.mgc-mode-pill.active {
  background: #b83b26;
  color: #fff;
  border-color: #962817;
}
.mini-cart-scene {
  display: flex;
  align-items: center;
  justify-content: center;
}
.mini-chariot-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}
.mc-box-upper {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #4a3424;
  padding: 2px 6px;
  border-radius: 2px;
  font-size: 11px;
}
.mc-box-lower {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #362519;
  padding: 3px 8px;
  border-radius: 2px;
  font-size: 13px;
  margin-top: 2px;
}
.mc-drum.pulse {
  animation: pulse-drum-mini 0.3s ease-out;
}
@keyframes pulse-drum-mini {
  0% { transform: scale(1.3); filter: drop-shadow(0 0 6px #b83b26); }
  100% { transform: scale(1); filter: none; }
}
.mc-wheel {
  width: 26px;
  height: 26px;
  border: 2px solid #22160f;
  border-radius: 50%;
  position: relative;
  background: radial-gradient(circle, #c29b38 30%, transparent 31%);
  margin-top: -4px;
  transition: transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mini-zhinan-scene {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 80px;
}
.mini-zn-chariot {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.zn-pointer-wrap {
  position: absolute;
  top: -12px;
  left: 6px;
  font-size: 18px;
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mini-guche-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-guche-actions .mwb-action-btn {
  flex: 1;
}

/* 25. 九连环微互动 */
.mwb-jiulian {
  width: 100%;
}
.mini-jiulian-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
}
.mjl-title {
  font-size: 0.78rem;
  color: var(--ink-faint, #7a6e5d);
  font-family: var(--display, serif);
  letter-spacing: 0.04em;
  text-align: center;
}
.mini-jiulian-plate {
  width: 100%;
  height: 124px;
  background: rgba(30, 24, 18, 0.04);
  border: 1px dashed rgba(160, 140, 110, 0.3);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}
.mini-jl-rig {
  position: relative;
  width: 180px;
  height: 90px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mjl-sword {
  position: absolute;
  top: 36px;
  left: 10px;
  right: 10px;
  height: 5px;
  background: #c59f42;
  border: 1px solid #7d6528;
  border-radius: 2px;
}
.mjl-rings-wrap {
  display: flex;
  gap: 28px;
  position: relative;
  z-index: 2;
}
.mjl-ring-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mjl-ring-item.on {
  transform: translateY(16px);
}
.mjl-ring-item.off {
  transform: translateY(44px);
}
.mjl-ring-metal {
  width: 22px;
  height: 28px;
  border: 3.5px solid #d4ad48;
  border-radius: 50%;
  background: rgba(212, 173, 72, 0.1);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}
.mjl-ring-item.off .mjl-ring-metal {
  border-color: #826e49;
  background: none;
}
.mjl-stem {
  width: 2.5px;
  height: 18px;
  background: #99762e;
}
.mjl-lbl {
  font-size: 9px;
  color: #7a6e5d;
  font-family: var(--display, serif);
  margin-top: 2px;
}
.mini-jiulian-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-jiulian-actions .mwb-action-btn {
  flex: 1;
}

/* 26. 八阵图微互动 */
.mwb-bazhen {
  width: 100%;
}
.mini-bazhen-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
}
.mbz-title {
  font-size: 0.78rem;
  color: var(--ink-faint, #7a6e5d);
  font-family: var(--display, serif);
  letter-spacing: 0.04em;
  text-align: center;
}
.mini-bazhen-plate {
  width: 100%;
  height: 124px;
  background: rgba(45, 35, 25, 0.06);
  border: 1px dashed rgba(160, 140, 110, 0.3);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: background 0.3s ease;
}
.mini-bazhen-plate.storm {
  background: rgba(184, 59, 38, 0.12);
}
.mbz-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mbz-grid.tian {
  border-radius: 50%;
  padding: 4px;
}
.mbz-grid.di {
  gap: 4px;
}
.mbz-grid.feng {
  transform: rotate(45deg);
}
.mbz-rock {
  font-size: 13px;
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.3));
  transition: transform 0.3s ease;
}
.mini-bazhen-plate:hover .mbz-rock {
  transform: scale(1.15);
}
.mbz-sand-storm {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  animation: spin-storm 0.8s infinite linear;
}
@keyframes spin-storm {
  0% { transform: rotate(0deg) scale(0.8); opacity: 0.6; }
  50% { transform: rotate(180deg) scale(1.2); opacity: 0.9; }
  100% { transform: rotate(360deg) scale(0.8); opacity: 0.6; }
}
.mini-bazhen-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-bazhen-actions .mwb-action-btn {
  flex: 1;
}

/* 华容道微型 */
.mwb-huarong {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
}
.mini-huarong-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.mhr-title {
  font-family: var(--display, serif);
  font-size: 0.8rem;
  color: var(--dim, #665b4f);
}
.mini-huarong-plate {
  width: 160px;
  height: 140px;
  background: #3c2a1a;
  border: 3px solid #22160d;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: inset 0 2px 6px rgba(0,0,0,0.5);
}
.mhr-board {
  position: relative;
  width: 120px;
  height: 110px;
}
.mhr-caocao {
  position: absolute;
  top: 4px;
  left: 30px;
  width: 60px;
  height: 48px;
  background: linear-gradient(135deg, #8c2d19, #5b190c);
  border: 1.5px solid #ffd700;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff2d6;
  font-family: var(--display, serif);
  font-size: 0.82rem;
  font-weight: bold;
  box-shadow: 0 2px 5px rgba(0,0,0,0.4);
  transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.mhr-guanyu {
  position: absolute;
  bottom: 6px;
  left: 30px;
  width: 60px;
  height: 22px;
  background: #283d31;
  border: 1px solid #5e8c71;
  border-radius: 3px;
  color: #e8f5ec;
  font-family: var(--display, serif);
  font-size: 0.72rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mhr-soldier {
  position: absolute;
  width: 24px;
  height: 22px;
  background: #d4b068;
  border: 1px solid #7d6026;
  border-radius: 3px;
  color: #241a0d;
  font-size: 0.7rem;
  font-family: var(--display, serif);
  display: flex;
  align-items: center;
  justify-content: center;
}
.mhr-soldier.s1 { top: 6px; left: 2px; }
.mhr-soldier.s2 { top: 6px; right: 2px; }
.mini-huarong-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-huarong-actions .mwb-action-btn {
  flex: 1;
}

/* 割圆术微型 */
.mwb-geyuan {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
}
.mini-geyuan-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.mgy-title {
  font-family: var(--display, serif);
  font-size: 0.8rem;
  color: var(--dim, #665b4f);
}
.mini-geyuan-plate {
  width: 130px;
  height: 130px;
  background: #f7f4eb;
  border: 2px solid #2b261f;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(0,0,0,0.1);
  transition: transform 0.2s ease;
}
.mini-geyuan-plate:hover {
  transform: scale(1.05);
}
.mgy-svg {
  width: 110px;
  height: 110px;
}
.mini-geyuan-actions {
  display: flex;
  gap: 6px;
  width: 100%;
}
.mini-geyuan-actions .mwb-action-btn {
  flex: 1;
}

/* 底部行动按钮 */
.bench-actions {
  display: flex;
  gap: var(--sp-2);
}
.enter-btn.primary {
  flex: 1;
  background: var(--gold, #b83b26);
  color: #fff;
  border: none;
  font-family: var(--display, serif);
  font-size: 1rem;
  padding: 10px;
  cursor: pointer;
  letter-spacing: 0.08em;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.enter-btn.primary:hover {
  background: #a02f1c;
  box-shadow: 0 4px 12px rgba(184, 59, 38, 0.3);
}
</style>\n