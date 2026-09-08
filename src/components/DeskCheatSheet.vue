<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { sfx } from '../lib/sfx'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const router = useRouter()
const activeTab = ref<'shortcuts' | 'matrix'>('shortcuts')

const SHORTCUTS = [
  { key: 'Ctrl / ⌘ + K', desc: '天机索引', note: '全站页面、神机与术语极速检索', tag: '检索' },
  { key: 'B', desc: '案头朱批', note: '开启毛笔随手圈点，压感绘制与压印朱砂', tag: '翰墨' },
  { key: 'S', desc: '案头治印', note: '唤起金石治印印床，四种名石操刀与试钤', tag: '金石' },
  { key: 'A', desc: '空谷听音', note: '文人雅集自然音疗，松风夜雨泉声茶鸣', tag: '雅乐' },
  { key: 'C', desc: '毫端生烟', note: '磁吸笔意光标与徽州松烟消散微粒', tag: '笔意' },
  { key: 'W', desc: '案头风物', note: '四季流转粒子气象，春樱夏萤秋枫冬雪', tag: '气象' },
  { key: 'G', desc: '案头雅玩', note: '刚体物理重力散落，通宝云子算珠碰撞与颠簸', tag: '雅玩' },
  { key: '?', desc: '案头秘笈', note: '开启本卷轴，随时查阅按键与神机', tag: '指引' },
  { key: 'Esc', desc: '隐匿归真', note: '收起全站所有打开的浮层与案台', tag: '隐匿' },
]

const INSTRUMENTS = [
  { cat: '推演神机', items: [
    { name: '浑天黄道仪', to: '/', tip: '三辰六合四游 3D 浑仪与恒星运行' },
    { name: '红木算盘', to: '/shuzi', tip: '传统 2:5 档算珠滑动微物理与梅花互通' },
    { name: '青铜通宝抛掷', to: '/liuyao', tip: '真 3D 铜钱抛起、受重力翻滚弹跳' },
    { name: '称骨物理戥秤', to: '/chart', tip: '力矩平衡杠杆，象牙刻度与星点' },
    { name: '观梅数雀落花', to: '/meihua', tip: '振枝落瓣、鸟鸣啼转与卦象起算' },
    { name: '大衍筮法四十九策', to: '/liuyao', tip: '严谨分二挂一揲四归奇推演' },
    { name: '奇门同心旋转盘', to: '/qimen', tip: '九宫旋转惯性力学与时空对应' },
    { name: '张衡候风地动仪', to: '/didong', tip: '东汉八龙吐丸、都柱倒摆微物理、牙机脱扣与九州地震波' },
    { name: '徽州万安罗盘', to: '/luopan', tip: '天池磁针微物理阻尼、玄铁吸石磁吸、天心十道与二十八宿分金' },
    { name: '大宋水运仪象台', to: '/yixiang', tip: '北宋苏颂水力擒纵钟、天衡关舌脱扣、24齿受水枢轮与司辰报时木人' },
    { name: '西汉透光铜鉴', to: '/touguang', tip: '高锡青铜冷凝微曲率、3D 翻转、熟鹿皮擦拭除锈与素壁焦散显影' },
    { name: '汉代磁石司南', to: '/sinan', tip: '东汉磁石勺与青铜二十四向地盘、沈括梦溪四法水浮缕悬与地磁偏角' },
    { name: '大宋赤道日晷', to: '/rigui', tip: '汉白玉须弥座晷盘、光线示踪日影、春分阳面上盘与秋分阴面下盘翻转' },
    { name: '大宋青铜龙洗', to: '/longxi', tip: '南宋绍兴双耳青铜洗、双手摩擦自激振动、四极克拉尼驻波与四龙喷水' },
    { name: '北宋燕肃莲花刻漏', to: '/kelou', tip: '平水壶漫流恒水头、渴乌虹吸金针匀滴、浮舟箭尺与沈括秤漏' },
    { name: '大宋指南车与记里鼓车', to: '/guche', tip: '燕肃机械差速器仙人恒指南、卢道隆双层减速轮系车行一里击鼓十里击镯' },
    { name: '诸葛孔明八阵图', to: '/bazhen', tip: '鱼复浦六十四石垒沙盘、八大阵式天覆地载流转、群集微避障与飞沙走石' },
    { name: '魏晋刘徽割圆术', to: '/geyuan', tip: '割之弥细所失弥少、正三千七十二边形逼近、割圆化方展开与祖冲之密率天平' },
  ]},
  { cat: '金石翰墨', items: [
    { name: '案头多宝阁', to: '/duobaoge', tip: '宋代花梨木博古架，十二文房古典器物总览' },
    { name: '道门灵符工坊', to: '/talisman', tip: '黄裱纸朱砂手绘、敕符印章与焚香化符' },
    { name: '金石治印印床', to: '/seal', tip: '寿山石操刀治印、飞溅石屑与宣纸试钤' },
    { name: '宣纸木刻拓印', to: '/daily', tip: '梨木雕版、丝绸拓包涂朱与起纸装裱' },
    { name: '徽墨端砚调墨', to: '/settings', tip: '水滴润砚、圆转研墨浓度调理与试笔' },
    { name: '案头洗砚池', to: '/pond', tip: '龙泉青瓷石池，碧水红鲤游弋与松烟入水微晕染' },
    { name: '案头榫卯营造', to: '/sunmao', tip: '六子联方孔明锁、3D 爆破拆解、暗榫透视与营造法式图牒' },
    { name: '韦编竹简抽策', to: '/rules', tip: '先秦绳编简牍，横向拖拽与抽简细勘' },
    { name: '大宋官窑瓷艺', to: '/ceramics', tip: '陶车拉坯塑形、五大名窑秘釉、柴窑控温升温、冰裂开片与叩瓷辨声' },
    { name: '北宋毕昇活字', to: '/huozi', tip: '胶泥刻字、松脂蜡药加热平砥、鬃刷涂墨、覆纸擦印与揭纸宋版' },
    { name: '宋代走马影灯', to: '/zoumadeng', tip: '八角罗绢灯罩、热气流升腾风轮自转、剪纸皮影与剪烛引风' },
  ]},
  { cat: '雅乐清赏', items: [
    { name: '曾侯乙双音编钟', to: '/bianzhong', tip: '战国合瓦形一钟双音、单摆阻尼、克拉尼声学驻波与工尺谱' },
    { name: '明代十二平均律', to: '/lvlu', tip: '朱载堉新法密率、九寸黄钟律管、吹灰候气微物理与隔八相生琴瑟互证' },
    { name: '华县皮影戏台', to: '/piying', tip: '秦川透雕牛皮、双骨骼逆向运动学 IK、竹签操弄与戏曲锣鼓' },
    { name: '案头煮茶品茗', to: '/tea', tip: '文人雅集茶道，注水出汤、茶叶舒展、焚香品茗' },
    { name: '千里江山水墨画卷', to: '/shanshui', tip: '郭熙三远法算法水墨山水与青绿设色工坊' },
    { name: '手谈黑白围棋', to: '/weiqi', tip: '宋代榧木云子落子微物理与玄玄棋经死活推演' },
    { name: '大宋宴饮投壶', to: '/touhu', tip: '士大夫宴饮雅戏、司马光投壶新格、刚体微物理中口与贯耳算筹' },
    { name: '大宋案头九连环', to: '/jiulian', tip: '杨万里九连环序、拓扑学与格雷码鼻祖、铜钗金石自锁与递归推演' },
    { name: '大宋木版华容道', to: '/huarong', tip: '曹瞒兵败华容道、紫檀雕花木块、榫卯滑槽阻尼与BFS图论自动推演' },
    { name: '案头五音古琴', to: '/wuxing', tip: '五弦正音物理振动阻尼与五声音阶' },
    { name: '空谷自然听音台', to: '/wuxing', tip: '纯 Web Audio 松风、夜雨、流泉、晚钟、幽禽合成' },
    { name: '宋刻筒子页翻书', to: '/classics', tip: '鱼尾版心、双页卷边与线装书页仿真' },
  ]},
  { cat: '天象星野', items: [
    { name: '大宋石刻天文图', to: '/staratlas', tip: '苏州石刻全天星图、三垣二十八宿、极星流转与虞喜两万五千年岁差进动' },
    { name: '宋式界画十二时辰', to: '/map', tip: '舆图巡天、昼夜晨昏光影流转与提灯漫游' },
    { name: '格局引力星图', to: '/geju', tip: '49 格局质点弹簧与电荷斥力星图引力仿真' },
    { name: '先贤命案实勘台', to: '/cases', tip: '三千古籍命例盲断与朱砂钤印裁决' },
    { name: '古法圭表测影', to: '/almanac', tip: '八尺铜表、十四尺玉圭与二十四节气影长' },
    { name: '紫微三方四正', to: '/ziwei', tip: '十二宫引力谐振连线与主星辉映' },
  ]}
]

function jumpTo(to: string): void {
  sfx.ding()
  emit('close')
  void router.push(to)
}

function handleKey(e: KeyboardEvent): void {
  if (e.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  sfx.flip()
  window.addEventListener('keydown', handleKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKey)
})
</script>

<template>
  <div class="cs-mask" @click.self="emit('close')">
    <div class="cs-scroll" role="dialog" aria-label="案头秘笈">
      <!-- 仿宋刻版心与鱼尾 -->
      <div class="cs-border-outer">
        <div class="cs-border-inner">
          <header class="cs-head">
            <div class="cs-fishtail" aria-hidden="true">
              <span class="ft-line"></span>
              <span class="ft-mark">【 天 机 案 头 秘 笈 】</span>
              <span class="ft-line"></span>
            </div>
            <p class="cs-intro">朱墨刻本 · 物理微推演系统与文人快捷键全景图录</p>
            <button class="cs-close" title="收起秘笈 (Esc)" @click="emit('close'); sfx.pop()">
              <span>✕</span>
            </button>
          </header>

          <nav class="cs-tabs">
            <button
              class="cs-tab" :class="{ active: activeTab === 'shortcuts' }"
              @click="activeTab = 'shortcuts'; sfx.tick()"
            >
              案头全局捷径 (快捷键)
            </button>
            <button
              class="cs-tab" :class="{ active: activeTab === 'matrix' }"
              @click="activeTab = 'matrix'; sfx.tick()"
            >
              三十神机物理矩阵 (直达)
            </button>
          </nav>

          <main class="cs-body">
            <!-- 快捷键一览 -->
            <div v-if="activeTab === 'shortcuts'" class="cs-view-shortcuts">
              <div class="sc-table">
                <div v-for="sc in SHORTCUTS" :key="sc.key" class="sc-row">
                  <div class="sc-key-box">
                    <kbd class="sc-kbd">{{ sc.key }}</kbd>
                    <span class="sc-tag">{{ sc.tag }}</span>
                  </div>
                  <div class="sc-info">
                    <b class="sc-name">{{ sc.desc }}</b>
                    <span class="sc-note">{{ sc.note }}</span>
                  </div>
                </div>
              </div>

              <div class="sc-lore-box">
                <span class="sc-lore-badge">墨客案头指要</span>
                <p class="sc-lore-text">
                  本卷诸神机皆秉承《考工记》与宋代营造之法，凡按键操作皆触发 Web Audio 纯算力微物理音效。
                  按 <b>B</b> 可随时在任意卷页上提笔圈点朱批；按 <b>S</b> 可请出石料刻刀，治印钤印；
                  按 <b>A</b> 可唤起空谷听音五行声学生成，伴读静心。
                </p>
              </div>
            </div>

            <!-- 三十神机物理矩阵 -->
            <div v-else class="cs-view-matrix">
              <div class="matrix-grid">
                <section v-for="cat in INSTRUMENTS" :key="cat.cat" class="matrix-section">
                  <h3 class="mat-cat-title">{{ cat.cat }}</h3>
                  <div class="mat-items">
                    <button
                      v-for="item in cat.items" :key="item.name"
                      class="mat-item-btn"
                      :title="item.tip"
                      @click="jumpTo(item.to)"
                    >
                      <span class="mat-name">{{ item.name }}</span>
                      <span class="mat-tip">{{ item.tip }}</span>
                      <span class="mat-go">进入 →</span>
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </main>

          <footer class="cs-foot">
            <span class="cs-foot-seal">天机阁制</span>
            <span class="cs-foot-tip">按 <b>Esc</b> 或点击外侧随时闭卷</span>
          </footer>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cs-mask {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(18, 14, 10, 0.72);
  backdrop-filter: blur(4px);
  display: grid;
  place-items: center;
  padding: var(--sp-4);
  animation: csFadeIn 0.22s var(--ease-out);
}
@keyframes csFadeIn {
  from { opacity: 0; transform: scale(0.98); }
  to { opacity: 1; transform: scale(1); }
}

.cs-scroll {
  width: 100%;
  max-width: 860px;
  max-height: 90vh;
  overflow-y: auto;
  background: var(--panel, #f4eee2);
  color: var(--fg, #221c16);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.35);
  border-radius: var(--r-sm, 3px);
  font-family: var(--serif, serif);
}

.cs-border-outer {
  border: var(--rule-mid, 2px) solid var(--fg, #221c16);
  padding: 4px;
  margin: 8px;
}
.cs-border-inner {
  border: var(--rule-hair, 1px) solid var(--gold, #b83b26);
  padding: var(--sp-4);
  position: relative;
}

.cs-head {
  text-align: center;
  position: relative;
  border-bottom: var(--rule-hair, 1px) dashed var(--line, rgba(0,0,0,0.15));
  padding-bottom: var(--sp-3);
  margin-bottom: var(--sp-3);
}
.cs-fishtail {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-3);
}
.ft-line {
  flex: 1;
  height: 1px;
  background: var(--gold, #b83b26);
  max-width: 80px;
}
.ft-mark {
  font-family: var(--display, serif);
  font-size: var(--fs-h2, 1.35rem);
  font-weight: 700;
  letter-spacing: 0.16em;
  color: var(--gold, #b83b26);
}
.cs-intro {
  margin: var(--sp-1) 0 0;
  font-size: var(--fs-note, 0.82rem);
  color: var(--dim, #665b4f);
  letter-spacing: 0.08em;
}
.cs-close {
  position: absolute;
  right: 0;
  top: 0;
  background: transparent;
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.2));
  color: var(--dim, #665b4f);
  cursor: pointer;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 2px;
  transition: all var(--dur-fast, 0.15s) ease;
}
.cs-close:hover {
  background: var(--gold, #b83b26);
  color: #fff;
  border-color: var(--gold, #b83b26);
}

.cs-tabs {
  display: flex;
  gap: var(--sp-2);
  justify-content: center;
  margin-bottom: var(--sp-4);
}
.cs-tab {
  background: var(--panel-2, rgba(0,0,0,0.03));
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.15));
  color: var(--dim, #665b4f);
  padding: 6px 18px;
  font-family: var(--display, serif);
  font-size: var(--fs-sub, 0.95rem);
  cursor: pointer;
  letter-spacing: 0.06em;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.cs-tab:hover {
  color: var(--fg, #221c16);
  border-color: var(--gold, #b83b26);
}
.cs-tab.active {
  background: var(--gold, #b83b26);
  color: #fff;
  font-weight: 700;
  border-color: var(--gold, #b83b26);
}

/* 快捷键列表 */
.sc-table {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: var(--sp-3);
  margin-bottom: var(--sp-4);
}
.sc-row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  background: var(--panel-2, rgba(0,0,0,0.02));
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.12));
  padding: var(--sp-2) var(--sp-3);
  border-radius: 2px;
}
.sc-key-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  min-width: 96px;
}
.sc-kbd {
  font-family: monospace;
  font-weight: 700;
  font-size: 0.88rem;
  background: var(--panel, #fff);
  border: 1px solid var(--fg, #333);
  box-shadow: 0 1px 2px rgba(0,0,0,0.1);
  padding: 3px 8px;
  border-radius: 3px;
  color: var(--fg, #111);
  display: inline-block;
  text-align: center;
}
.sc-tag {
  font-size: 0.72rem;
  color: var(--gold, #b83b26);
  border: 1px solid var(--gold, #b83b26);
  padding: 1px 4px;
  border-radius: 2px;
  line-height: 1;
}
.sc-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.sc-name {
  font-family: var(--display, serif);
  font-size: 0.96rem;
  color: var(--fg, #111);
}
.sc-note {
  font-size: 0.8rem;
  color: var(--dim, #665b4f);
  line-height: 1.3;
}

.sc-lore-box {
  background: var(--panel-3, rgba(0,0,0,0.04));
  border-left: var(--rule-head, 3px) solid var(--gold, #b83b26);
  padding: var(--sp-3);
  margin-top: var(--sp-2);
}
.sc-lore-badge {
  font-family: var(--display, serif);
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--gold, #b83b26);
  display: inline-block;
  margin-bottom: 4px;
}
.sc-lore-text {
  font-size: 0.85rem;
  color: var(--dim, #665b4f);
  line-height: 1.6;
  margin: 0;
}

/* 矩阵网格 */
.matrix-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: var(--sp-4);
}
.matrix-section {
  background: var(--panel-2, rgba(0,0,0,0.02));
  border: var(--rule-hair, 1px) solid var(--line, rgba(0,0,0,0.12));
  padding: var(--sp-3);
  border-radius: 2px;
}
.mat-cat-title {
  font-family: var(--display, serif);
  font-size: 1rem;
  color: var(--gold, #b83b26);
  margin: 0 0 var(--sp-2);
  padding-bottom: 4px;
  border-bottom: 1px solid var(--line, rgba(0,0,0,0.12));
}
.mat-items {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.mat-item-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  background: var(--panel, #fff);
  border: 1px solid var(--line, rgba(0,0,0,0.1));
  padding: 6px 10px;
  text-align: left;
  cursor: pointer;
  border-radius: 2px;
  transition: all 0.15s ease;
}
.mat-item-btn:hover {
  border-color: var(--gold, #b83b26);
  background: var(--panel-3, rgba(0,0,0,0.05));
  transform: translateX(2px);
}
.mat-name {
  font-family: var(--display, serif);
  font-weight: 700;
  font-size: 0.88rem;
  color: var(--fg, #111);
  min-width: 90px;
}
.mat-tip {
  font-size: 0.78rem;
  color: var(--dim, #665b4f);
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mat-go {
  font-size: 0.76rem;
  color: var(--gold, #b83b26);
  font-weight: 700;
}

.cs-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: var(--rule-hair, 1px) dashed var(--line, rgba(0,0,0,0.15));
  margin-top: var(--sp-4);
  padding-top: var(--sp-2);
  font-size: 0.78rem;
  color: var(--dim, #665b4f);
}
.cs-foot-seal {
  font-family: var(--display, serif);
  color: var(--gold, #b83b26);
  border: 1px solid var(--gold, #b83b26);
  padding: 1px 6px;
  border-radius: 2px;
}
</style>\n