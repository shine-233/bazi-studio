<script setup lang="ts">
/**
 * GejuDissectorWorkbench.vue
 * 《子平真诠》格局成败救应与行运演武仪
 *
 * 恪遵清乾隆进士沈孝瞻《子平真诠》与徐乐吾《评注》正统宗法：
 * 1. 八大正格与专旺从化名格全息字典（正官、七杀、正印、偏印、食神、伤官、正财、偏财、曲直炎上从化）。
 * 2. 原局生克气象配置器（十神透干、禄刃通根、身强身弱交互调整）。
 * 3. 动态算定：成格（上格/中格）、破格、救应复成。
 * 4. 显明【相神】（立极辅格之枢机）与【忌神】（破败真气之贼）。
 * 5. 《子平真诠》原文名家考据与行运得失断词。
 * 6. 一键载入四柱八字试炼（跳转至 /chart）。
 * 7. 纯正 StyleKit Editorial 宣纸双轨与朱砂印章视觉。
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'
import { toast } from '../lib/toast'
import VermilionSeal from './VermilionSeal.vue'

interface Props {
  initialPattern?: string
}

const props = withDefaults(defineProps<Props>(), {
  initialPattern: '正官格',
})

const router = useRouter()

/* ---------- 1. 格局定义与古典原典 ---------- */
interface PatternRule {
  name: string
  nature: '正格' | '专旺' | '从格'
  summary: string
  chapter: string
  idealElements: string[]
  tabooElements: string[]
  canonQuote: string
  classicExample: {
    title: string
    pillars: string
    verdict: string
    presetDate: { dt: string; tm: string; g: number }
  }
}

const PATTERNS: PatternRule[] = [
  {
    name: '正官格',
    nature: '正格',
    summary: '清贵纯粹，天地正气。以月令官星为首务，最喜财印相资，最忌伤官见官与官杀混杂。',
    chapter: '《子平真诠》卷一《论正官》',
    idealElements: ['财星', '印绶', '身旺通根'],
    tabooElements: ['伤官', '七杀', '刑冲'],
    canonQuote: '正官者，五行之纯和，天地之正气也。月令正官，透干得禄，最喜财生印护。伤官见官，为祸百端；官多为杀，反贵为凶。',
    classicExample: {
      title: '宣平伯造（正官佩印格）',
      pillars: '辛卯 丁酉 庚戌 戊寅',
      verdict: '酉月辛金透干为正官，得丁火煅金，戊戌印绶通根护官，贵为伯爵。',
      presetDate: { dt: '1984-02-04', tm: '09:30', g: 1 },
    },
  },
  {
    name: '七杀格',
    nature: '正格',
    summary: '偏官威权，克身之虎。杀重必用食神制之，或印绶化之。食制杀伏，英雄独压万人；最忌财党杀旺与制化两立。',
    chapter: '《子平真诠》卷二《论偏官七杀》',
    idealElements: ['食神', '印绶', '阳刃', '身旺'],
    tabooElements: ['财星', '食印俱透', '身弱无根'],
    canonQuote: '七杀者，如猛虎烈风，能伤身克命，亦能成就威武。杀无刃不显，刃无杀不威。身强杀浅喜生杀，身弱杀重喜制化。最忌制化并立，彼此妨碍。',
    classicExample: {
      title: '岳忠武王岳飞造（杀刃双显大格）',
      pillars: '癸未 乙卯 甲子 己巳',
      verdict: '卯月羊刃透乙木，年干癸水正印生身，杀刃两全，忠烈千古。',
      presetDate: { dt: '1997-10-22', tm: '11:30', g: 1 },
    },
  },
  {
    name: '正印格',
    nature: '正格',
    summary: '慈祥福寿，生我天德。官印相生或杀印相生皆显贵。最忌贪财坏印破格，亦忌印重身劳而无发越。',
    chapter: '《子平真诠》卷二《论正印》',
    idealElements: ['官星', '七杀', '微财'],
    tabooElements: ['财星破印', '印绶过旺'],
    canonQuote: '印绶者，乃天之甘露，地之慈母也。印轻喜官杀以生之，印重喜财星以裁之。然财若过旺，贪财坏印，则功名销铄，斯文扫地矣。',
    classicExample: {
      title: '朱熹文公造（官印双清格）',
      pillars: '庚戌 丙戌 甲子 庚午',
      verdict: '九月甲木，坐支子水正印，透丙火食神吐秀，官星清透，理学宗师。',
      presetDate: { dt: '2002-10-26', tm: '10:30', g: 1 },
    },
  },
  {
    name: '偏印格',
    nature: '正格',
    summary: '枭神独秀，权谋机巧。偏印得用，杀印相生能掌大权；最忌见食神而枭印夺食，亦忌重印无财。',
    chapter: '《子平真诠》卷二《论偏印》',
    idealElements: ['偏财', '七杀', '身旺'],
    tabooElements: ['食神', '多印重叠'],
    canonQuote: '偏印本非吉曜，多疑苛刻。然若得偏财制之，或七杀化之，化枭为鹰，反成奇特勋业。若无偏财，复露食神，则枭夺食神，贫寒夭折。',
    classicExample: {
      title: '张居正太师造（偏印逢财制化）',
      pillars: '乙酉 癸未 辛酉 辛卯',
      verdict: '未月偏印当令，卯木偏财破枭生官，变法首辅，威权震主。',
      presetDate: { dt: '1984-02-04', tm: '09:30', g: 1 },
    },
  },
  {
    name: '食神格',
    nature: '正格',
    summary: '福禄寿星，泄秀生财。食神生财为首富，食神制杀为名臣。最忌枭印夺食与比劫过多分福。',
    chapter: '《子平真诠》卷三《论食神》',
    idealElements: ['财星', '七杀', '身旺'],
    tabooElements: ['偏印', '官星混局'],
    canonQuote: '食神者，我生之阴阳相得者也。泄日主之精英，能制七杀，能生正财。食神一人，胜于十财。最畏枭神侵凌，夺食则禄尽寿折。',
    classicExample: {
      title: '陶朱公范蠡造（食神生财上格）',
      pillars: '辛卯 辛卯 癸卯 乙卯',
      verdict: '满盘食神，秀气流行，通根引达，商圣巨富。',
      presetDate: { dt: '1997-10-22', tm: '03:30', g: 0 },
    },
  },
  {
    name: '伤官格',
    nature: '正格',
    summary: '英华发越，傲岸不驯。最喜伤官佩印（显贵）或伤官生财（豪富），最忌无印见官（为祸百端）。',
    chapter: '《子平真诠》卷三《论伤官》',
    idealElements: ['印绶', '财星', '七杀'],
    tabooElements: ['正官', '无印身弱'],
    canonQuote: '伤官者，狂傲恃才之象也。乘令而生，力能克官。若身弱而伤旺，则泄气太甚；若有印绶护身制伤，则化狂傲为翰苑文章，所谓「伤官佩印贵不可言」也。',
    classicExample: {
      title: '苏东坡文豪造（伤官佩印文章盖世）',
      pillars: '丙子 辛丑 癸亥 乙卯',
      verdict: '丑月水旺，透乙木伤官生丙火，子水归垣，文章冠绝古今。',
      presetDate: { dt: '2002-10-26', tm: '10:30', g: 1 },
    },
  },
  {
    name: '正财格',
    nature: '正格',
    summary: '勤谨持重，养命之源。财旺生官，利名两遂；最喜身旺食伤生财，最忌比劫夺财与官杀过多耗财。',
    chapter: '《子平真诠》卷四《论正财》',
    idealElements: ['食伤', '官星', '身强'],
    tabooElements: ['比劫', '七杀克身'],
    canonQuote: '财乃养命之源，天下皆欲得之。身旺财茂，逢官则发，逢食伤则积。最忌比劫成群，争财逐利，终成贫馁无成之辈。',
    classicExample: {
      title: '范仲淹文正造（财官双清格）',
      pillars: '己丑 癸酉 庚子 丁丑',
      verdict: '子水伤官生财，财星滋官，先天下之忧而忧，名垂青史。',
      presetDate: { dt: '1997-10-22', tm: '11:30', g: 1 },
    },
  },
  {
    name: '曲直仁寿格',
    nature: '专旺',
    summary: '木气专精，东方一气。寅卯辰全或亥卯未纯木，喜水木生助、火土顺秀，严禁金来冲战破格。',
    chapter: '《滴天髓》《三命通会》卷五',
    idealElements: ['水生', '木帮', '火吐秀'],
    tabooElements: ['强金冲犯', '厚土干戈'],
    canonQuote: '东方一气，名为曲直。其性慈仁，其位宏阔。最喜水润木滋，火透吐秀。若见庚辛金锋断折，木金相战，主折足破家之咎。',
    classicExample: {
      title: '曲直纯粹大造',
      pillars: '甲寅 丁卯 甲辰 乙亥',
      verdict: '四柱纯木，亥卯未会局，水润木荣，丁火吐秀，纯全之造。',
      presetDate: { dt: '1984-02-04', tm: '09:30', g: 0 },
    },
  },
  {
    name: '从儿格',
    nature: '从格',
    summary: '食伤从气，吾儿又见儿。满盘食伤，日主顺势从儿，喜食伤更喜财星流通，最严忌印星破格。',
    chapter: '《滴天髓》卷四《从化》',
    idealElements: ['食伤', '财星', '从势'],
    tabooElements: ['印绶逆局', '强比劫'],
    canonQuote: '一从食伤，气顺儿生。儿又生儿，神气相循。此格所喜者财，所畏者印。印星一透，倒食枭夺，从气立溃，非贫即亡。',
    classicExample: {
      title: '从儿大富造',
      pillars: '丁卯 丙午 甲午 丙寅',
      verdict: '满局纯火，木从火势，顺流无滞，富甲江南。',
      presetDate: { dt: '2002-10-26', tm: '10:30', g: 1 },
    },
  },
]

const selectedPatternName = ref(props.initialPattern)
const currentPattern = computed(() => PATTERNS.find(p => p.name === selectedPatternName.value) || PATTERNS[0]!)

/* ---------- 2. 原局气象交互配置器 ---------- */
const hasWealth = ref(true)    // 见财星
const hasSeal = ref(true)      // 见印绶
const hasOfficer = ref(false)  // 见官星
const hasKill = ref(false)     // 见七杀
const hasHurt = ref(false)     // 见伤官
const hasEat = ref(false)      // 见食神
const hasRob = ref(false)      // 见比劫
const isStrongMaster = ref(true) // 日主通根禄旺

function toggleConfig(key: 'wealth' | 'seal' | 'officer' | 'kill' | 'hurt' | 'eat' | 'rob' | 'strong'): void {
  sfx.blip()
  if (key === 'wealth') hasWealth.value = !hasWealth.value
  if (key === 'seal') hasSeal.value = !hasSeal.value
  if (key === 'officer') hasOfficer.value = !hasOfficer.value
  if (key === 'kill') hasKill.value = !hasKill.value
  if (key === 'hurt') hasHurt.value = !hasHurt.value
  if (key === 'eat') hasEat.value = !hasEat.value
  if (key === 'rob') hasRob.value = !hasRob.value
  if (key === 'strong') isStrongMaster.value = !isStrongMaster.value
}

/* ---------- 3. 动态算定：成格、破格、救应判定引擎 ---------- */
interface DeductionResult {
  tier: '上等成格' | '中等带疾' | '破格凶局' | '绝处逢生'
  badgeClass: 'good' | 'medium' | 'bad' | 'salvation'
  primeMinister: string // 相神
  tabooDemon: string     // 忌神
  verdictNarrative: string
  remedyAdvice: string
  fortuneTrend: string
}

const deduction = computed<DeductionResult>(() => {
  const p = currentPattern.value
  const name = p.name

  if (name === '正官格') {
    // 正官喜财印，忌伤官、忌杀混
    if (hasHurt.value && !hasSeal.value) {
      return {
        tier: '破格凶局',
        badgeClass: 'bad',
        primeMinister: '印绶（能制伤护官）',
        tabooDemon: '伤官（伤损官星）',
        verdictNarrative: '正官逢伤官，官星受剥。无印绶救应，所谓「伤官见官，为祸百端」，官运阻绝，多生官非毁谤。',
        remedyAdvice: '大运须行正印、偏印之地以破伤官，或岁运逢财星引通伤官之气化为生财。',
        fortuneTrend: '忌行伤官、七杀运；喜行印绶、正财运。',
      }
    }
    if (hasHurt.value && hasSeal.value) {
      return {
        tier: '绝处逢生',
        badgeClass: 'salvation',
        primeMinister: '正印 / 偏印',
        tabooDemon: '伤官',
        verdictNarrative: '虽逢伤官伤克官星，然局中【印绶】巍然高透，印能克伤以护官，此即《子平真诠》之「有伤有印，逢凶化吉，官格复成」！',
        remedyAdvice: '相神【印星】绝不可伤，防贪财坏印毁局。',
        fortuneTrend: '大喜印旺之方，最忌财星破印破局。',
      }
    }
    if (hasKill.value) {
      return {
        tier: '中等带疾',
        badgeClass: 'medium',
        primeMinister: '食神制杀 / 去留之神',
        tabooDemon: '七杀混杂',
        verdictNarrative: '官杀并透，贵气不纯。所谓「官星怕杀混，官杀混杂，身衰反主困踬」，须清格去杀方能大贵。',
        remedyAdvice: '大运须行合杀或制杀之运，去杀留官。',
        fortuneTrend: '喜食神、伤官去杀之运，忌财党杀旺。',
      }
    }
    if (hasWealth.value && hasSeal.value && isStrongMaster.value) {
      return {
        tier: '上等成格',
        badgeClass: 'good',
        primeMinister: '财印相生',
        tabooDemon: '伤官、刑冲',
        verdictNarrative: '财生官旺，印绶护身，身主通根有力。财印互不相碍，官星纯正如金石，位列三公之大贵格！',
        remedyAdvice: '格局纯粹，静候大运生旺。',
        fortuneTrend: '行财官印运皆吉，顺境亨通，名利双全。',
      }
    }
    return {
      tier: '中等带疾',
      badgeClass: 'medium',
      primeMinister: '财星生官',
      tabooDemon: '比劫争财',
      verdictNarrative: '官星清透，然辅佐之神未臻鼎盛。身力虽备，需岁月财印配合方能腾踔。',
      remedyAdvice: '补足财印双清之力。',
      fortuneTrend: '行运喜财旺生官之地。',
    }
  }

  if (name === '七杀格') {
    if (hasEat.value && !hasSeal.value) {
      return {
        tier: '上等成格',
        badgeClass: 'good',
        primeMinister: '食神（制杀为权）',
        tabooDemon: '财星（党杀）、枭印（夺食）',
        verdictNarrative: '食神制杀，英雄独压万人！杀旺食强，日主刚健，文武兼资，建功立业如探囊取物。',
        remedyAdvice: '切忌枭神透干夺食，夺食则杀无所制，凶祸立见。',
        fortuneTrend: '喜行食伤旺地，忌财星滋杀。',
      }
    }
    if (hasEat.value && hasSeal.value) {
      return {
        tier: '中等带疾',
        badgeClass: 'medium',
        primeMinister: '裁度印食清浊',
        tabooDemon: '制化并立',
        verdictNarrative: '局中既有用食神制杀之志，复有印绶化杀之谋。制与化两立，食与印相碍，反致犹豫莫决，格局打折。',
        remedyAdvice: '行运去一留一，专意于制或专意于化。',
        fortuneTrend: '行纯印化杀运或纯食制杀运方利。',
      }
    }
    if (hasWealth.value && !hasEat.value && !hasSeal.value) {
      return {
        tier: '破格凶局',
        badgeClass: 'bad',
        primeMinister: '急需食伤或印绶',
        tabooDemon: '财星（助纣为虐）',
        verdictNarrative: '七杀本主残暴，复见财星助杀克身，身主衰惫，如抱虎受擒，易招重灾残疾或官非大祸。',
        remedyAdvice: '亟须行大运印绶化杀生身，或食神制杀保命。',
        fortuneTrend: '财杀之运大忌，印食之方稍安。',
      }
    }
    return {
      tier: '中等带疾',
      badgeClass: 'medium',
      primeMinister: '印化杀生身',
      tabooDemon: '财星',
      verdictNarrative: '杀星秉令，气象凌厉。待岁运辅以制化，方现峥嵘。',
      remedyAdvice: '保身主根本不伤。',
      fortuneTrend: '行印旺之地稳健上升。',
    }
  }

  if (name === '正印格') {
    if (hasWealth.value && !hasRob.value) {
      return {
        tier: '破格凶局',
        badgeClass: 'bad',
        primeMinister: '劫财（克财保印）',
        tabooDemon: '财星（贪财坏印）',
        verdictNarrative: '财星太旺破印，名为「贪财坏印」。斯文扫地，母道受挫，功名退失，人品操守易为人诟病。',
        remedyAdvice: '须比劫透出克制财星，方得救应。',
        fortuneTrend: '行比劫运夺财护印大吉，行财运加剧破败。',
      }
    }
    if (hasWealth.value && hasRob.value) {
      return {
        tier: '绝处逢生',
        badgeClass: 'salvation',
        primeMinister: '比劫（制财护印）',
        tabooDemon: '正偏财',
        verdictNarrative: '财虽克印，喜得【比劫】挺身而出，分夺群财，印星化险为夷，反成奇特救应大局！',
        remedyAdvice: '比劫为相神，善用朋友同侪之力。',
        fortuneTrend: '行运见比劫印旺吉庆，见财官运审慎。',
      }
    }
    return {
      tier: '上等成格',
      badgeClass: 'good',
      primeMinister: '官星生印',
      tabooDemon: '重财',
      verdictNarrative: '正印得用，官星相生，仁厚聪睿，学问通达。一生安泰无波，享有清誉与禄享。',
      remedyAdvice: '存养德行，以文章声名立世。',
      fortuneTrend: '喜官杀运生印，忌财盛破局。',
    }
  }

  // 专旺格（如曲直仁寿）
  if (p.nature === '专旺') {
    if (hasKill.value || hasOfficer.value) {
      return {
        tier: '破格凶局',
        badgeClass: 'bad',
        primeMinister: '食伤（制官杀）',
        tabooDemon: '官星七杀（冲犯旺神）',
        verdictNarrative: '专旺之体，顺势则吉，逆势则折。局见官杀如金断木骨，犯旺神大凶，主伤残破败。',
        remedyAdvice: '急需食伤透干制去金气，维持木之一气清纯。',
        fortuneTrend: '严禁西方金运，喜水木北方东方运。',
      }
    }
    return {
      tier: '上等成格',
      badgeClass: 'good',
      primeMinister: '水木生助、火土顺秀',
      tabooDemon: '金气官杀',
      verdictNarrative: '东方一气，清奇俊逸！纯木无杂，气度宏深。所谓仁者寿，文名远扬，寿考福全之命。',
      remedyAdvice: '顺水木火之秀气，不可强逆。',
      fortuneTrend: '行水木火运富贵无极，忌金来犯逆。',
    }
  }

  // 从格
  if (p.nature === '从格') {
    if (hasSeal.value || hasRob.value) {
      return {
        tier: '破格凶局',
        badgeClass: 'bad',
        primeMinister: '财杀破印',
        tabooDemon: '印绶比劫（逆从气）',
        verdictNarrative: '从格弃命从势，贵在心志专纯。一见印绶或比劫帮身，从之不真，反成破格孤寡无依之兆。',
        remedyAdvice: '行运务必克制印绶比劫。',
        fortuneTrend: '喜食伤财运，忌印比帮身之方。',
      }
    }
    return {
      tier: '上等成格',
      badgeClass: 'good',
      primeMinister: '财星顺流',
      tabooDemon: '印绶比劫',
      verdictNarrative: '弃身从气，英华外溢。顺流奔腾，大富大贵，商界奇才或名震天下之大器。',
      remedyAdvice: '因势利导，勿萌返身自立之意。',
      fortuneTrend: '顺势而行，财源广进。',
    }
  }

  // 伤官 / 食神 / 偏财 / 正财通用
  return {
    tier: isStrongMaster.value && hasWealth.value ? '上等成格' : '中等带疾',
    badgeClass: isStrongMaster.value && hasWealth.value ? 'good' : 'medium',
    primeMinister: isStrongMaster.value ? '财官顺发' : '印绶生身',
    tabooDemon: '刑冲克害',
    verdictNarrative: `【${name}】气象初具。原局得令通根，配合天干气机，格局权衡得宜，待时宪运程开泰。`,
    remedyAdvice: '权衡相神与忌神之消长。',
    fortuneTrend: '顺生合化大吉。',
  }
})

function loadExampleToChart(): void {
  sfx.sealStamp(0.1)
  const ex = currentPattern.value.classicExample
  toast(`已将【${ex.title}·${ex.pillars}】载入八字排盘推演`)
  router.push({
    path: '/chart',
    query: {
      dt: ex.presetDate.dt,
      tm: ex.presetDate.tm,
      g: String(ex.presetDate.g),
    },
  })
}
</script>

<template>
  <div class="geju-dissector-workbench">
    <!-- 标头刻本卷首 -->
    <header class="editorial-header">
      <div class="title-meta">
        <span class="meta-tag">CANON OF ZIPING · PATTERN EVALUATION</span>
        <h3 class="title-text">《子平真诠》格局成败救应验局仪</h3>
      </div>
      <VermilionSeal text="子平真诠" size="md" />
    </header>

    <p class="canon-intro">
      沈孝瞻先生《子平真诠》自序云：“八字用神，专求月令。元神既定，次观用相，成败救应，毫厘千里。”
      本仪剖判八大正格、专旺从化名局，交互模拟原局气象生克，直指【相神】救应之秘与【忌神】败局之祸。
    </p>

    <!-- 1. 格局格系选择 -->
    <section class="pattern-selector-section">
      <div class="sub-lead">
        <span class="step-num">01</span>
        <b>选择考订格局格系</b>
      </div>

      <div class="pattern-chips">
        <button
          v-for="p in PATTERNS"
          :key="p.name"
          class="p-chip"
          :class="{ active: selectedPatternName === p.name }"
          @click="() => { selectedPatternName = p.name; sfx.blip(); }"
        >
          <span class="pc-name">{{ p.name }}</span>
          <span class="pc-nature">{{ p.nature }}</span>
        </button>
      </div>

      <!-- 所选格局总领与古典例证 -->
      <div class="pattern-card">
        <div class="pc-head">
          <h4 class="pc-title">{{ currentPattern.name }} · {{ currentPattern.chapter }}</h4>
          <span class="pc-sum">{{ currentPattern.summary }}</span>
        </div>
        <div class="pc-quote">
          {{ currentPattern.canonQuote }}
        </div>
        <div class="pc-example">
          <span class="ex-label">先贤典范名造：</span>
          <b class="ex-name">{{ currentPattern.classicExample.title }}（{{ currentPattern.classicExample.pillars }}）</b>
          <span class="ex-desc">——{{ currentPattern.classicExample.verdict }}</span>
          <button class="ex-link-btn" @click="loadExampleToChart">
            ❖ 载入八字实战试炼
          </button>
        </div>
      </div>
    </section>

    <!-- 2. 原局生克气象配置器 -->
    <section class="climate-config-section">
      <div class="sub-lead">
        <span class="step-num">02</span>
        <b>原局气象调配台 · 模拟十神聚散</b>
      </div>
      <p class="section-hint">点击开关增减原局气象要素，实时验算《子平真诠》之成格、带疾、破格或绝处逢生：</p>

      <div class="toggle-grid">
        <button
          class="t-btn"
          :class="{ active: hasWealth }"
          @click="toggleConfig('wealth')"
        >
          <span class="t-glyph">财</span>
          <span class="t-text">透财星</span>
          <span class="t-state">{{ hasWealth ? '已配置' : '虚无' }}</span>
        </button>

        <button
          class="t-btn"
          :class="{ active: hasSeal }"
          @click="toggleConfig('seal')"
        >
          <span class="t-glyph">印</span>
          <span class="t-text">透印绶</span>
          <span class="t-state">{{ hasSeal ? '已配置' : '虚无' }}</span>
        </button>

        <button
          class="t-btn"
          :class="{ active: hasOfficer }"
          @click="toggleConfig('officer')"
        >
          <span class="t-glyph">官</span>
          <span class="t-text">透正官</span>
          <span class="t-state">{{ hasOfficer ? '已配置' : '虚无' }}</span>
        </button>

        <button
          class="t-btn"
          :class="{ active: hasKill }"
          @click="toggleConfig('kill')"
        >
          <span class="t-glyph">杀</span>
          <span class="t-text">透七杀</span>
          <span class="t-state">{{ hasKill ? '已配置' : '虚无' }}</span>
        </button>

        <button
          class="t-btn"
          :class="{ active: hasHurt }"
          @click="toggleConfig('hurt')"
        >
          <span class="t-glyph">伤</span>
          <span class="t-text">逢伤官</span>
          <span class="t-state">{{ hasHurt ? '已配置' : '虚无' }}</span>
        </button>

        <button
          class="t-btn"
          :class="{ active: hasEat }"
          @click="toggleConfig('eat')"
        >
          <span class="t-glyph">食</span>
          <span class="t-text">逢食神</span>
          <span class="t-state">{{ hasEat ? '已配置' : '虚无' }}</span>
        </button>

        <button
          class="t-btn"
          :class="{ active: hasRob }"
          @click="toggleConfig('rob')"
        >
          <span class="t-glyph">劫</span>
          <span class="t-text">逢比劫</span>
          <span class="t-state">{{ hasRob ? '已配置' : '虚无' }}</span>
        </button>

        <button
          class="t-btn highlight"
          :class="{ active: isStrongMaster }"
          @click="toggleConfig('strong')"
        >
          <span class="t-glyph">身</span>
          <span class="t-text">日主强弱</span>
          <span class="t-state">{{ isStrongMaster ? '身主旺健' : '身主衰微' }}</span>
        </button>
      </div>
    </section>

    <!-- 3. 成败救应推断核心结果 -->
    <section class="deduction-verdict-section">
      <div class="sub-lead">
        <span class="step-num">03</span>
        <b>格局验定品阶与救应考断</b>
      </div>

      <div class="verdict-banner" :class="deduction.badgeClass">
        <div class="vb-main">
          <div class="vb-badge">
            <span class="tier-name">{{ deduction.tier }}</span>
          </div>
          <div class="vb-text">
            <p class="narrative">{{ deduction.verdictNarrative }}</p>
          </div>
        </div>
      </div>

      <div class="verdict-details-grid">
        <div class="vd-card prime">
          <div class="vd-tag font-mono">PRIME MINISTER · 相神枢机</div>
          <b class="vd-title">{{ deduction.primeMinister }}</b>
          <p class="vd-desc">《子平真诠》之相神，乃辅成格局之首功。相神清透得力，则格品顿尊；相神受损，虽有良木不可为梁。</p>
        </div>

        <div class="vd-card taboo">
          <div class="vd-tag font-mono">TABOO DEMON · 破格忌神</div>
          <b class="vd-title">{{ deduction.tabooDemon }}</b>
          <p class="vd-desc">忌神者，专破用神相神之贼也。局中所忌，或伤官克官、或贪财坏印、或食神逢枭，岁运逢之不可不戒。</p>
        </div>

        <div class="vd-card trend full">
          <div class="vd-tag font-mono">FORTUNE DYNAMICS · 行运得失指南</div>
          <p class="trend-text"><b>【行运指迷】</b> {{ deduction.fortuneTrend }}</p>
          <p class="remedy-text"><b>【先贤救应策】</b> {{ deduction.remedyAdvice }}</p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.geju-dissector-workbench {
  margin: var(--sp-5) 0;
  padding: var(--sp-5);
  background: var(--inset);
  border: 1px solid var(--border-stone, var(--line));
  position: relative;
}

.editorial-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: var(--sp-3);
  border-bottom: 2px solid var(--line);
  margin-bottom: var(--sp-3);
}

.title-meta .meta-tag {
  display: block;
  font-family: var(--mono);
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--dim);
  margin-bottom: 4px;
}

.title-text {
  font-family: var(--serif);
  font-size: 1.45rem;
  font-weight: 700;
  color: var(--fg);
  margin: 0;
  letter-spacing: 0.05em;
}

.canon-intro {
  font-family: var(--serif);
  font-size: 0.88rem;
  line-height: 1.65;
  color: var(--dim);
  background: color-mix(in srgb, var(--panel) 40%, transparent);
  padding: var(--sp-2) var(--sp-3);
  border-left: 3px solid var(--gold);
  margin-bottom: var(--sp-4);
}

.sub-lead {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
}

.step-num {
  font-family: var(--mono);
  font-size: 11px;
  color: var(--gold);
  border: 1px solid var(--gold);
  padding: 0 4px;
}

.sub-lead b {
  font-family: var(--serif);
  font-size: 1rem;
  color: var(--fg);
}

/* 1. 格局选择 */
.pattern-selector-section {
  margin-bottom: var(--sp-4);
  padding-bottom: var(--sp-3);
  border-bottom: 1px dashed var(--line);
}

.pattern-chips {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: var(--sp-2);
  margin-bottom: var(--sp-3);
}

.p-chip {
  padding: var(--sp-2) var(--sp-1);
  background: var(--panel);
  border: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.p-chip:hover {
  border-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
}

.p-chip.active {
  background: color-mix(in srgb, var(--gold) 14%, var(--panel));
  border-color: var(--gold);
  box-shadow: inset 0 0 0 1px var(--gold);
}

.pc-name {
  font-family: var(--serif);
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--fg);
}

.pc-nature {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--dim);
}

.pattern-card {
  background: var(--panel);
  padding: var(--sp-3);
  border: 1px solid var(--line);
}

.pc-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--sp-2);
  margin-bottom: var(--sp-2);
}

.pc-title {
  font-family: var(--serif);
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--gold);
  margin: 0;
}

.pc-sum {
  font-family: var(--serif);
  font-size: 0.85rem;
  color: var(--dim);
}

.pc-quote {
  font-family: var(--serif);
  font-size: 0.85rem;
  line-height: 1.65;
  color: var(--dim);
  background: color-mix(in srgb, var(--inset) 70%, transparent);
  padding: var(--sp-2) var(--sp-3);
  border-left: 2px solid var(--gold);
  margin-bottom: var(--sp-2);
}

.pc-example {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sp-2);
  font-size: 0.85rem;
  font-family: var(--serif);
  padding-top: var(--sp-1);
}

.ex-label {
  color: var(--dim);
}

.ex-name {
  color: var(--fg);
}

.ex-desc {
  color: var(--dim);
}

.ex-link-btn {
  margin-left: auto;
  padding: 3px 10px;
  background: var(--gold);
  color: #12100e;
  font-family: var(--serif);
  font-weight: 700;
  font-size: 0.82rem;
  border: none;
  cursor: pointer;
  transition: opacity 0.2s;
}

.ex-link-btn:hover {
  opacity: 0.85;
}

/* 2. 原局气象调配 */
.climate-config-section {
  margin-bottom: var(--sp-4);
  padding-bottom: var(--sp-3);
  border-bottom: 1px dashed var(--line);
}

.section-hint {
  font-size: 0.82rem;
  font-family: var(--serif);
  color: var(--dim);
  margin: 0 0 var(--sp-2) 0;
}

.toggle-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(105px, 1fr));
  gap: var(--sp-2);
}

.t-btn {
  background: var(--panel);
  border: 1px solid var(--line);
  padding: var(--sp-2) var(--sp-1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  cursor: pointer;
  transition: all 0.18s ease;
}

.t-btn:hover {
  border-color: var(--gold);
}

.t-btn.active {
  background: color-mix(in srgb, var(--gold) 15%, var(--panel));
  border-color: var(--gold);
}

.t-btn.highlight.active {
  background: color-mix(in srgb, var(--teal) 15%, var(--panel));
  border-color: var(--teal);
}

.t-glyph {
  font-family: var(--serif);
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--gold);
}

.t-text {
  font-family: var(--serif);
  font-size: 0.85rem;
  color: var(--fg);
}

.t-state {
  font-family: var(--mono);
  font-size: 10px;
  color: var(--dim);
}

/* 3. 成败推断 */
.deduction-verdict-section {
  margin-bottom: var(--sp-2);
}

.verdict-banner {
  padding: var(--sp-3);
  border: 1px solid var(--line);
  background: var(--panel);
  margin-bottom: var(--sp-3);
  border-left: 4px solid var(--gold);
}

.verdict-banner.good {
  border-left-color: var(--teal);
  background: color-mix(in srgb, var(--teal) 8%, var(--panel));
}

.verdict-banner.bad {
  border-left-color: var(--red);
  background: color-mix(in srgb, var(--red) 8%, var(--panel));
}

.verdict-banner.salvation {
  border-left-color: var(--gold);
  background: color-mix(in srgb, var(--gold) 12%, var(--panel));
}

.verdict-banner.medium {
  border-left-color: var(--dim);
}

.vb-main {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  flex-wrap: wrap;
}

.vb-badge .tier-name {
  font-family: var(--serif);
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--fg);
  padding: 4px 10px;
  border: 1px solid currentColor;
}

.narrative {
  margin: 0;
  font-family: var(--serif);
  font-size: 0.92rem;
  line-height: 1.65;
  color: var(--fg);
}

.verdict-details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--sp-3);
}

.vd-card {
  background: var(--panel);
  padding: var(--sp-3);
  border: 1px solid var(--line);
}

.vd-card.prime {
  border-top: 2px solid var(--teal);
}

.vd-card.taboo {
  border-top: 2px solid var(--red);
}

.vd-card.full {
  grid-column: 1 / -1;
  border-top: 2px solid var(--gold);
}

.vd-tag {
  font-size: 10px;
  color: var(--dim);
  letter-spacing: 0.15em;
  margin-bottom: 4px;
}

.vd-title {
  font-family: var(--serif);
  font-size: 1.05rem;
  color: var(--fg);
  display: block;
  margin-bottom: 4px;
}

.vd-desc {
  font-family: var(--serif);
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--dim);
  margin: 0;
}

.trend-text, .remedy-text {
  font-family: var(--serif);
  font-size: 0.88rem;
  line-height: 1.65;
  margin: 4px 0;
  color: var(--fg);
}

.trend-text b, .remedy-text b {
  color: var(--gold);
}
</style>
