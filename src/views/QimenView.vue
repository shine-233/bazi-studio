<script setup lang="ts">
/** 奇门遁甲 · 入门盘 v3「朱墨刻本」高阶物性版
 *  升级亮点：
 *  - 支持当前时辰起局与自选时辰起局（自由推演古今任意时刻）
 *  - 洛书九宫、八门吉凶与九星克应全景交互剖析
 *  - 物性音效：大钟定盘（sfx.gong）、朱砂钤印（sfx.sealStamp）与九宫敲击脆响
 *  - 联动当值道长（丹霞道长实时广播解盘）
 */
import { computed, ref } from 'vue'
import { Solar } from 'lunar-javascript'
import { xunKong } from '../lib/liuyaoExtra'
import { sfx } from '../lib/sfx'
import SectionCard from '../components/SectionCard.vue'
import QimenDial from '../components/QimenDial.vue'

const GAN = '甲乙丙丁戊己庚辛壬癸'
const ZHI = '子丑寅卯辰巳午未申酉戌亥'

function dayIndex(gz: string): number {
  const gi = GAN.indexOf(gz[0]!)
  let n = ZHI.indexOf(gz[1]!)
  while (n % 10 !== gi) n += 12
  return n % 60
}

/* 二十四节气定局表：[上元, 中元, 下元] */
const JU_TABLE: Record<string, [number, number, number]> = {
  冬至: [1, 7, 4], 惊蛰: [1, 7, 4], 小寒: [2, 8, 5], 大寒: [3, 9, 6], 春分: [3, 9, 6],
  雨水: [9, 6, 3], 立春: [8, 5, 2], 清明: [4, 1, 7], 立夏: [4, 1, 7],
  谷雨: [5, 2, 8], 小满: [5, 2, 8], 芒种: [6, 3, 9],
  夏至: [9, 3, 6], 白露: [9, 3, 6], 小暑: [8, 2, 5], 大暑: [7, 1, 4], 秋分: [7, 1, 4],
  立秋: [2, 5, 8], 处暑: [1, 4, 7], 寒露: [6, 9, 3], 立冬: [6, 9, 3],
  霜降: [5, 8, 2], 小雪: [5, 8, 2], 大雪: [4, 7, 1],
}

interface Pan {
  yangDun: boolean
  ju: number
  yuan: '上元' | '中元' | '下元'
  jieqi: string
  fuTou: string
  diPan: string[]
  kong: string
  ma: string
  timeGZ: string
  dayGZ: string
  zhiFuXing: string
  zhiShiMen: string
  tian: Record<number, { xing: string; men: string; shen: string }>
  geju: string[]
}

const XING: Record<number, string> = {
  1: '天蓬', 8: '天任', 3: '天冲', 4: '天辅', 5: '天禽',
  6: '天心', 7: '天柱', 2: '天芮', 9: '天英',
}
const MEN0: Record<number, string> = {
  1: '休', 8: '生', 3: '伤', 4: '杜', 6: '开', 7: '惊', 2: '死', 9: '景',
}
const RING = [1, 8, 3, 4, 9, 2, 7, 6]
const SHEN_SEQ = ['值符', '螣蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天']
const XUN_YI: Record<string, string> = { 子: '戊', 戌: '己', 申: '庚', 午: '辛', 辰: '壬', 寅: '癸' }

function timeIndex(gz: string): number {
  const gi = GAN.indexOf(gz[0]!)
  let n = ZHI.indexOf(gz[1]!)
  while (n % 10 !== gi) n += 12
  return n % 60
}

function qiMenPan(d: Date): Pan {
  const solar = Solar.fromDate(d)
  const lunar = solar.getLunar()
  const jq = lunar.getPrevJieQi()
  const jieqi = jq.getName()
  const yangDun = ['冬至', '小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种'].includes(jieqi)
  const dayGZ = lunar.getDayInGanZhi()
  const N = dayIndex(dayGZ)
  const off = N % 5
  const ftN = N - off
  const ftGz = GAN[ftN % 10]! + ZHI[ftN % 12]!
  const ftZhi = ftGz[1]!
  const yuan = ('子午卯酉'.includes(ftZhi) ? '上元' : '寅申巳亥'.includes(ftZhi) ? '中元' : '下元') as Pan['yuan']
  const ju = (JU_TABLE[jieqi] ?? [1, 1, 1])[['上元', '中元', '下元'].indexOf(yuan)]!
  const seq = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙']
  const diPan: string[] = new Array(10).fill('')
  for (let k = 0; k < 9; k++) {
    const palace = yangDun ? ((ju - 1 + k) % 9) + 1 : ((ju - 1 - k + 18) % 9) + 1
    diPan[palace] = seq[k]!
  }
  const timeGZ = lunar.getTimeInGanZhi()
  const kong = xunKong(lunar.getDayInGanZhi())
  const grp: Record<string, string> = {
    申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申',
    巳: '亥', 酉: '亥', 丑: '亥', 亥: '巳', 卯: '巳', 未: '巳',
  }
  const ma = grp[lunar.getDayInGanZhi()[1]!] ?? '申'

  /* 天盘运转 */
  const tn = timeIndex(timeGZ)
  const xunStartN = tn - (tn % 10)
  const xunZhi = ZHI[xunStartN % 12]!
  const fuYi = XUN_YI[xunZhi] ?? '戊'
  const fuIdx = diPan.indexOf(fuYi)
  const fuPal = fuIdx === -1 || fuIdx === 5 ? 2 : fuIdx
  const zhiFuXing = XING[fuPal]!
  const zhiShiMen = (MEN0[fuPal] ?? '死') + '门'
  const tGan = timeGZ[0]!
  let p0raw = diPan.indexOf(tGan)
  if (p0raw === -1) p0raw = diPan.indexOf(fuYi)
  let p0 = Math.max(1, p0raw)
  if (p0 === 5) p0 = 2
  const deltaS = ((RING.indexOf(p0) - RING.indexOf(fuPal)) % 8 + 8) % 8

  const tian: Record<number, { xing: string; men: string; shen: string }> = {}
  for (let i = 0; i < 8; i++) {
    const pal = RING[i]!
    const fromI = ((i - deltaS) % 8 + 8) % 8
    const fromPal = RING[fromI]!
    const xing = XING[fromPal]!
    const men = (MEN0[fromPal] ?? '死') + '门'
    const shen = SHEN_SEQ[((i - deltaS) % 8 + 8) % 8]!
    tian[pal] = { xing, men, shen }
  }

  /* 格局自动侦测 */
  const geju: string[] = []
  if (deltaS === 0) geju.push('伏吟格 · 星门伏吟，凡事宜静不宜动')
  if (deltaS === 4) geju.push('反吟格 · 星门对冲，事多反复变易')

  // 门迫
  const MEN_PO: Record<string, number[]> = {
    伤门: [2, 8], 杜门: [2, 8], 景门: [6, 7], 生门: [1], 休门: [9], 开门: [3, 4], 惊门: [3, 4], 死门: [1],
  }
  for (let i = 0; i < 8; i++) {
    const pal = RING[i]!
    const m = tian[pal]?.men ?? ''
    if (MEN_PO[m]?.includes(pal)) geju.push(`门迫 · ${m}落${pal}宫受制`)
  }

  // 六仪击刑
  const JI_XING: Record<string, number> = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 }
  for (let i = 1; i <= 9; i++) {
    const y = diPan[i]
    if (y && JI_XING[y] === i) geju.push(`六仪击刑 · ${y}仪落${i}宫犯刑`)
  }

  // 吉格简测
  for (let i = 1; i <= 9; i++) {
    if (diPan[i] === '戊' && tian[i]?.shen === '值符') geju.push(`青龙返首 · ${i}宫逢值符加戊，大吉`)
    if (diPan[i] === '丙' && tian[i]?.men.startsWith('生')) geju.push(`飞鸟跌穴 · ${i}宫丙奇得生门，谋事亨通`)
  }

  return {
    yangDun, ju, yuan, jieqi, fuTou: ftGz, diPan, kong, ma, timeGZ, dayGZ, zhiFuXing, zhiShiMen, tian, geju,
  }
}

const pan = ref<Pan | null>(null)
const useCurrentTime = ref(true)
const customDate = ref(new Date().toISOString().slice(0, 10))
const customHour = ref(new Date().getHours())

function calc(): void {
  let targetDate = new Date()
  if (!useCurrentTime.value) {
    const [y, m, d] = customDate.value.split('-').map(Number)
    targetDate = new Date(y!, m! - 1, d!, customHour.value, 15)
  }
  pan.value = qiMenPan(targetDate)
  selPal.value = null

  sfx.gong()
  setTimeout(() => sfx.chime(260, 2.2, 0.08), 260)

  window.dispatchEvent(
    new CustomEvent('sage-say', {
      detail: `奇门起局！【${pan.value.yangDun ? '阳' : '阴'}遁${pan.value.ju}局】，直符在${pan.value.zhiFuXing}，直使在${pan.value.zhiShiMen}。`,
    }),
  )
}

const GRID: number[][] = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]

/* 盘面视界切换与点宫细看 */
const viewMode = ref<'dial' | 'grid'>('dial')
const selPal = ref<number | null>(null)
function pickPal(n: number): void {
  selPal.value = selPal.value === n ? null : n
  sfx.sealStamp(0.06)
}

const PALACE_TIP: Record<number, { name: string; gua: string; wuxing: string; desc: string }> = {
  1: { name: '坎一宫', gua: '坎为水', wuxing: '水', desc: '正北玄武位，主隐匿潜伏与财源流动' },
  8: { name: '艮八宫', gua: '艮为山', wuxing: '土', desc: '东北生门方，万物出入之枢纽，厚重安稳' },
  3: { name: '震三宫', gua: '震为雷', wuxing: '木', desc: '正东青龙方，主动发奋进取，亦防争执' },
  4: { name: '巽四宫', gua: '巽为风', wuxing: '木', desc: '东南文昌地，随风潜入，利文书商贾' },
  5: { name: '中五宫', gua: '太极土', wuxing: '土', desc: '中央勾陈中极，无星门，一概寄坤二宫看' },
  6: { name: '乾六宫', gua: '乾为天', wuxing: '金', desc: '西北天门开门位，威严尊贵，官贵亨通' },
  7: { name: '兑七宫', gua: '兑为泽', wuxing: '金', desc: '正西惊门白虎位，口舌喜悦并见，多生虚惊' },
  2: { name: '坤二宫', gua: '坤为地', wuxing: '土', desc: '西南死门方，地道载物，宜静止收纳' },
  9: { name: '离九宫', gua: '离为火', wuxing: '火', desc: '正南景门朱雀位，光明照临，利文试求名' },
}

const MEN_MEANING: Record<string, string> = {
  休门: '求财得禄，谒贵安泰，诸事皆和',
  生门: '万物滋荣，谋财得利，兴造第一吉门',
  伤门: '克伐争讼，讨债捕盗，不利远行',
  杜门: '藏形遁迹，闭关潜修，防隔阂阻滞',
  景门: '文章锦绣，文书显达，利考试虚名',
  死门: '万物肃杀，闭塞不顺，宜吊丧刑戮',
  惊门: '动荡疑虑，声名虚惊，主官非口舌',
  开门: '天门豁然，开市求名，出行赴任大吉',
}

function gjHits(gj: string, pal: number | null): boolean {
  return pal !== null && new RegExp(`${pal}\\s*宫`).test(gj)
}

const YS: Record<string, { men?: string; xing?: string; gan?: string; ma?: boolean; label: string }> = {
  求财: { men: '生', gan: '戊', label: '生门为财源，戊为资本' },
  官事: { men: '开', xing: '值符', label: '开门主官途，值符为权贵' },
  婚姻: { men: '六合作合', gan: '乙', label: '六合主婚媒，乙奇为女方' },
  疾病: { xing: '天芮', gan: '乙', label: '天芮为病星，乙奇为医药' },
  出行: { men: '开', ma: true, label: '开门宜行，驿马主动' },
  考试: { men: '景', gan: '丁', label: '景门主文书，丁奇为文章' },
}
const yscat = ref<keyof typeof YS>('求财')

const ysVerdict = computed(() => {
  if (!pan.value) return ''
  const cfg = YS[yscat.value]!
  const hits: string[] = []
  const findMenPal = (m: string): number | null => {
    for (let i = 0; i < 8; i++) if (pan.value!.tian[RING[i]!]!.men.startsWith(m)) return RING[i]!
    return null
  }
  let pal: number | null = null
  if (cfg.men && !cfg.men.includes('合')) pal = findMenPal(cfg.men)
  if (pal === null && cfg.gan) {
    const gi2 = pan.value.diPan.indexOf(cfg.gan)
    pal = gi2 === -1 ? null : gi2
  }
  if (pal === null && cfg.xing && cfg.xing !== '值符') {
    for (let i = 1; i <= 9; i++) if (pan.value.tian[i]?.xing === cfg.xing) pal = i
  }
  if (pal === null || pal === undefined) return `${cfg.label}——盘面暂未锁定其落宫，细断从略。`
  const info = pan.value.tian[pal]
  const bad = pan.value.geju.filter((gj) => gjHits(gj, pal) || gj.startsWith('伏吟') || gj.startsWith('反吟'))
  if (info?.shen === '值符') hits.push('临值符，得尊贵之气')
  if (bad.length) hits.push(...bad.map((b) => '但' + b.split(' · ')[0]))
  else hits.push('未见击刑门迫等破格')
  hits.push(info?.men ? `落${info.men}、${info.xing}` : '')
  return `${cfg.label}：用神落在 ${pal} 宫（${pan.value.diPan[pal]}）。${hits.filter(Boolean).join('；')}。`
})
</script>

<template>
  <main class="page qimen-page">
    <SectionCard title="奇门遁甲 · 入门盘">
      <p class="sub">
        奇门遁甲为帝王之学。以节气定阴阳二遁与三元九局，布地盘三奇六仪，
        再转动天盘九星八门与八神，标出旬空、驿马与克应格局。
      </p>

      <!-- 时辰模式选择：当前时辰 vs 自选时刻 -->
      <div class="time-control-bar">
        <label class="time-radio">
          <input type="radio" :value="true" v-model="useCurrentTime" @change="sfx.toggle()" />
          <span>以当前时辰即刻起局</span>
        </label>
        <label class="time-radio">
          <input type="radio" :value="false" v-model="useCurrentTime" @change="sfx.toggle()" />
          <span>自选推演时辰</span>
        </label>
      </div>

      <div v-if="!useCurrentTime" class="custom-time-inputs">
        <input type="date" v-model="customDate" class="time-input" />
        <select v-model="customHour" class="hour-select" @change="sfx.tick()">
          <option v-for="h in 24" :key="h - 1" :value="h - 1">
            {{ String(h - 1).padStart(2, '0') }}:00（{{ ZHI[Math.floor(((h) % 24) / 2)] }}时）
          </option>
        </select>
      </div>

      <div class="go-row">
        <button class="primary calc-btn" @click="calc()">☯ 排布奇门局</button>
      </div>
    </SectionCard>

    <SectionCard v-if="!pan" title="起局之后，这里会出现什么" :delay="60" class="empty-hint">
      <ul class="hint-list">
        <li><b class="gold-t">阴阳遁与局数</b> —— 按二十四节气与符头严格推算三元</li>
        <li><b class="gold-t">地盘九宫与天盘星门</b> —— 洛书九宫归位，旬空、驿马一览无遗</li>
        <li><b class="gold-t">用神细断与破格提示</b> —— 点按任意宫位查看八门克应与值符守护</li>
      </ul>
    </SectionCard>

    <template v-if="pan">
      <SectionCard :delay="60">
        <div class="head-row">
          <span class="tag gold">{{ pan.yangDun ? '阳遁' : '阴遁' }}{{ pan.ju }}局</span>
          <span class="tag">{{ pan.yuan }}</span>
          <span class="tag">节气 · {{ pan.jieqi }}</span>
          <span class="tag">符头 {{ pan.fuTou }}</span>
        </div>
        <p class="sub head-note">
          今日 {{ pan.dayGZ }} · 此时 {{ pan.timeGZ }} · 旬空 <b>{{ pan.kong }}</b> · 驿马在 <b>{{ pan.ma }}</b>
        </p>
      </SectionCard>

      <!-- 盘面视界切换 -->
      <div class="pan-view-tabs">
        <button
          class="pan-tab-btn"
          :class="{ active: viewMode === 'dial' }"
          @click="viewMode = 'dial'; sfx.tick()"
        >
          <span class="tab-glyph">☯</span> 奇门同心飞盘 · 璇玑四重推演
        </button>
        <button
          class="pan-tab-btn"
          :class="{ active: viewMode === 'grid' }"
          @click="viewMode = 'grid'; sfx.tick()"
        >
          <span class="tab-glyph">⊞</span> 洛书九宫方阵 · 朱墨木刻印本
        </button>
      </div>

      <!-- 飞盘视界 -->
      <QimenDial
        v-if="viewMode === 'dial'"
        :pan="pan"
        :selected-palace="selPal"
        @select="pickPal"
      />

      <!-- 方阵视界 -->
      <SectionCard v-else title="地盘九宫 · 三奇六仪与天盘星门" :delay="120">
        <div class="palaces">
          <div v-for="row in GRID" :key="row.join()" class="prow">
            <div
              v-for="n in row" :key="n"
              class="pcell" :class="{ on: selPal === n }"
              role="button" tabindex="0"
              @click="pickPal(n)"
              @keydown.enter.prevent="pickPal(n)"
              @keydown.space.prevent="pickPal(n)"
            >
              <span class="no">{{ n }}</span>
              <span class="shen" :class="{ zf: pan.tian[n]?.shen === '值符' }">
                {{ pan.tian[n]?.shen ?? '—' }}
              </span>
              <span class="yi">{{ pan.diPan[n] || '中五' }}</span>
              <span class="xm">
                <template v-if="pan.tian[n]">
                  <b>{{ pan.tian[n]?.xing }}</b>{{ pan.tian[n]?.men }}
                </template>
                <template v-else>寄坤二</template>
              </span>
            </div>
          </div>
        </div>

        <p class="note pal-note">
          {{ pan.yangDun ? '阳遁顺布六仪，阴遁逆布' : '阴遁逆布六仪，阳遁顺布' }}；戊己庚辛壬癸为六仪，乙丙丁为三奇；
          中五宫寄坤二宫。
        </p>
      </SectionCard>

      <!-- 宫位详细折页签条（飞盘与方阵通用） -->
      <transition name="pop">
        <div v-if="selPal !== null" class="pal-detail">
          <div class="pal-head">
            <span class="pal-seal">{{ selPal }}</span>
            <b>{{ PALACE_TIP[selPal]?.name }}（{{ PALACE_TIP[selPal]?.gua }} · 属{{ PALACE_TIP[selPal]?.wuxing }}）</b>
            <small>{{ PALACE_TIP[selPal]?.desc }}</small>
            <button class="pal-close-inline" @click="selPal = null" title="收起签条">✕</button>
          </div>
          <div class="pal-body">
            <p>
              地盘三奇六仪：<b>{{ pan.diPan[selPal] || '寄坤二' }}</b>；
              <template v-if="pan.tian[selPal]">
                天盘飞临：<b>{{ pan.tian[selPal]?.xing }}</b> · <b>{{ pan.tian[selPal]?.men }}</b>（{{ MEN_MEANING[pan.tian[selPal]?.men ?? ''] }}）；
                八神加护：<b>{{ pan.tian[selPal]?.shen }}</b>。
              </template>
              <template v-else>中五宫寄坤二宫看。</template>
            </p>
            <p class="pal-geju-check">
              {{ pan.geju.some((gj) => gjHits(gj, selPal)) ? '⚠ 此宫带击刑/门迫等破格，谋事需慎重。' : '✓ 此宫气象端和，无明显破格。' }}
            </p>
          </div>
        </div>
      </transition>

      <SectionCard title="格局与用神研判" :delay="180">
        <p v-for="(gj, gi) in pan.geju" :key="gi" class="note gj-line">
          <span class="gj-mark">格</span> {{ gj }}
        </p>
        <p v-if="!pan.geju.length" class="note">未见伏吟、反吟、击刑、门迫，全盘气机平和。</p>
        <div class="ys-block">
          <h3 class="ys-h">问事用神精断</h3>
          <select v-model="yscat" class="ys-sel" @change="sfx.blip()">
            <option v-for="(_, k) in YS" :key="k" :value="k">{{ k }}</option>
          </select>
          <div class="ys-card">
            <p class="sub ys-verdict">{{ ysVerdict }}</p>
          </div>
        </div>
        <p class="note ys-foot">
          值符大将：{{ pan.zhiFuXing }} · 值使传令：{{ pan.zhiShiMen }}。奇门一课，全盘经纬尽显于此。
        </p>
      </SectionCard>
    </template>
  </main>
</template>

<style scoped>
.time-control-bar {
  display: flex;
  gap: var(--sp-4);
  margin-top: var(--sp-3);
  flex-wrap: wrap;
}

.time-radio {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-family: var(--display);
  font-size: var(--fs-sub);
  color: var(--fg);
}

.custom-time-inputs {
  display: flex;
  gap: var(--sp-2);
  margin-top: var(--sp-2);
  flex-wrap: wrap;
}

.time-input,
.hour-select {
  padding: 5px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  border-radius: var(--r-sm);
  font-family: var(--display);
  font-size: var(--fs-sub);
}

.go-row {
  margin-top: var(--sp-3);
}

.calc-btn {
  padding: 6px 18px;
  font-family: var(--display);
  font-size: var(--fs-body);
}

.head-row {
  display: flex;
  gap: var(--sp-2);
  flex-wrap: wrap;
}
.head-note {
  margin-top: var(--sp-2);
}

/* 盘面视界切换 */
.pan-view-tabs {
  display: flex;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  margin-bottom: var(--sp-2);
}

.pan-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  padding: 8px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--dim);
  font-family: var(--display);
  font-size: 0.85rem;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease-out);
}

.pan-tab-btn:hover {
  border-color: var(--gold);
  color: var(--fg);
  background: var(--panel-3);
}

.pan-tab-btn.active {
  border-color: var(--gold);
  color: var(--gold);
  background: color-mix(in srgb, var(--gold) 10%, var(--panel));
  box-shadow: inset 0 0 0 1px var(--gold);
}

.tab-glyph {
  font-size: 1rem;
}

.pal-close-inline {
  margin-left: auto;
  background: none;
  border: none;
  color: var(--dim);
  font-size: 0.85rem;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 2px;
  line-height: 1;
}

.pal-close-inline:hover {
  color: var(--gold);
  background: var(--panel-3);
}

.palaces {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  max-width: 440px;
}
.prow {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--sp-2);
}

.pcell {
  position: relative;
  border: var(--rule-hair) solid var(--line);
  border-radius: var(--r-sm);
  padding: var(--sp-4) var(--sp-2) var(--sp-3);
  text-align: center;
  background: var(--panel-2);
  cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.pcell:hover {
  border-color: var(--gold);
  background: var(--panel-3);
}
.pcell:focus-visible {
  outline: var(--rule-mid) solid var(--gold);
  outline-offset: 2px;
}

.pcell.on {
  border-color: var(--gold);
  border-top: var(--rule-head) solid var(--gold);
  outline: var(--rule-hair) solid var(--gold);
  background: color-mix(in srgb, var(--gold) 8%, var(--panel));
}

/* 宫位细读签条 */
.pal-detail {
  margin-top: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  border-radius: var(--r-sm);
  border: var(--rule-hair) dashed var(--gold);
  background: color-mix(in srgb, var(--gold) 6%, var(--panel));
}

.pal-head {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  margin-bottom: 6px;
  border-bottom: var(--rule-hair) dashed var(--line);
  padding-bottom: 4px;
}

.pal-seal {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  background: var(--gold);
  color: var(--on-accent);
  font-family: var(--display);
  font-size: 0.75rem;
  font-weight: 700;
  border-radius: 2px;
}

.pal-head b {
  font-family: var(--display);
  color: var(--gold);
  font-size: 0.95rem;
}
.pal-head small {
  color: var(--dim);
  font-size: 0.78rem;
}

.pal-body p {
  margin: 4px 0;
  font-size: 0.88rem;
  line-height: var(--lh-loose);
  color: var(--fg);
}
.pal-body b {
  color: var(--gold);
}

.pal-geju-check {
  font-family: var(--display);
  font-size: 0.82rem;
  color: var(--dim);
}

.pal-note {
  margin-top: var(--sp-3);
}

.no {
  position: absolute;
  top: 4px;
  left: 7px;
  font-size: var(--fs-note);
  color: var(--dim);
  font-family: var(--mono);
}

.yi {
  font-family: var(--display);
  font-size: var(--fs-glyph);
  color: var(--gold);
  line-height: var(--lh-tight);
}

.shen {
  display: block;
  font-size: var(--fs-note);
  color: var(--dim);
  margin-bottom: 2px;
}
.shen.zf {
  color: var(--gold);
  font-family: var(--display);
  font-weight: 700;
}

.xm {
  display: block;
  margin-top: 3px;
  font-size: var(--fs-note);
  color: var(--fg);
}
.xm b {
  color: var(--gold);
  margin-right: 4px;
  font-weight: 400;
}

.gj-line {
  line-height: var(--lh-loose);
}
.gj-mark {
  display: inline-block;
  padding: 1px 4px;
  background: var(--gold);
  color: var(--on-accent);
  font-size: 0.7rem;
  border-radius: 2px;
  margin-right: 4px;
}

.ys-block {
  margin-top: var(--sp-4);
}
.ys-h {
  margin-bottom: var(--sp-2);
}
.ys-sel {
  max-width: 220px;
  padding: 4px var(--sp-3);
  border: var(--rule-hair) solid var(--line);
  background: var(--panel-2);
  color: var(--fg);
  border-radius: var(--r-sm);
  font-family: var(--display);
}

.ys-card {
  margin-top: var(--sp-2);
  padding: var(--sp-3);
  background: var(--inset);
  border: var(--rule-hair) solid var(--line);
  border-left: var(--rule-mid) solid var(--gold);
  border-radius: var(--r-sm);
}

.ys-verdict {
  margin: 0;
  line-height: var(--lh-loose);
  color: var(--fg);
}

.ys-foot {
  margin-top: var(--sp-2);
}

.pop-enter-active {
  transition: opacity var(--dur-med) var(--ease-out), transform var(--dur-med) var(--ease-out);
}
.pop-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.pop-leave-active {
  display: none;
}
</style>
