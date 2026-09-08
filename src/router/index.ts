import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

/* 部署更新后，旧标签页里的 index.html 会引用已被替换的 chunk（懒加载 404），
   页面从此白屏。这里兜底：加载失败 5 秒内只整页重载一次，拿最新版本。 */
const CHUNK_RETRY_KEY = 'tp-chunk-retry-at'
function onChunkFail(): void {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RETRY_KEY) || 0)
    if (Date.now() - last < 5000) return
    sessionStorage.setItem(CHUNK_RETRY_KEY, String(Date.now()))
  } catch {
    /* 隐私模式存不了就算了 */
  }
  window.location.reload()
}
function lazyView(load: () => Promise<{ default: unknown }>): () => Promise<{ default: unknown }> {
  return () => load().catch((err) => {
    onChunkFail()
    throw err
  })
}

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/chart', name: 'chart', component: lazyView(() => import('../views/ChartView.vue')) },
    { path: '/ziwei', name: 'ziwei', component: lazyView(() => import('../views/ZiweiView.vue')) },
    { path: '/liuyao', name: 'liuyao', component: lazyView(() => import('../views/LiuyaoView.vue')) },
    { path: '/meihua', name: 'meihua', component: lazyView(() => import('../views/MeihuaView.vue')) },
    { path: '/daily', name: 'daily', component: lazyView(() => import('../views/DailySignView.vue')) },
    { path: '/almanac', name: 'almanac', component: lazyView(() => import('../views/AlmanacView.vue')) },
    { path: '/wuxing', name: 'wuxing', component: lazyView(() => import('../views/WuxingView.vue')) },
    { path: '/classics', name: 'classics', component: lazyView(() => import('../views/ClassicsView.vue')) },
    { path: '/geju', name: 'geju', component: lazyView(() => import('../views/GejuView.vue')) },
    { path: '/rules', name: 'rules', component: lazyView(() => import('../views/RulesView.vue')) },
    { path: '/cases', name: 'cases', component: lazyView(() => import('../views/CasesView.vue')) },
    { path: '/oracle', redirect: '/daily' },
    { path: '/qimen', name: 'qimen', component: lazyView(() => import('../views/QimenView.vue')) },
    { path: '/map', name: 'map', component: lazyView(() => import('../views/MapView.vue')) },
    { path: '/shuzi', name: 'shuzi', component: lazyView(() => import('../views/ShuziView.vue')) },
    { path: '/jiaobei', name: 'jiaobei', component: lazyView(() => import('../views/JiaobeiView.vue')) },
    { path: '/xiaoliuren', name: 'xiaoliuren', component: lazyView(() => import('../views/XiaoLiurenView.vue')) },
    { path: '/sages', name: 'sages', component: lazyView(() => import('../views/SageGallery.vue')) },
    { path: '/memory', name: 'memory', component: lazyView(() => import('../views/MemoryView.vue')) },
    { path: '/story', name: 'story', component: lazyView(() => import('../views/StoryView.vue')) },
    { path: '/shanshui', name: 'shanshui', component: lazyView(() => import('../views/ShanShuiView.vue')) },
    { path: '/weiqi', name: 'weiqi', component: lazyView(() => import('../views/WeiqiView.vue')) },
    { path: '/duobaoge', name: 'duobaoge', component: lazyView(() => import('../views/DuobaogeView.vue')) },
    { path: '/talisman', name: 'talisman', component: lazyView(() => import('../views/TalismanView.vue')) },
    { path: '/tea', name: 'tea', component: lazyView(() => import('../views/TeaCeremonyView.vue')) },
    { path: '/pond', name: 'pond', component: lazyView(() => import('../views/PondView.vue')) },
    { path: '/bianzhong', name: 'bianzhong', component: lazyView(() => import('../views/BianzhongView.vue')) },
    { path: '/sunmao', name: 'sunmao', component: lazyView(() => import('../views/SunmaoView.vue')) },
    { path: '/piying', name: 'piying', component: lazyView(() => import('../views/PiyingView.vue')) },
    { path: '/didong', name: 'didong', component: lazyView(() => import('../views/DidongView.vue')) },
    { path: '/luopan', name: 'luopan', component: lazyView(() => import('../views/LuopanView.vue')) },
    { path: '/yixiang', name: 'yixiang', component: lazyView(() => import('../views/YixiangView.vue')) },
    { path: '/ceramics', name: 'ceramics', component: lazyView(() => import('../views/CeramicsView.vue')) },
    { path: '/huozi', name: 'huozi', component: lazyView(() => import('../views/HuoziView.vue')) },
    { path: '/touguang', name: 'touguang', component: lazyView(() => import('../views/TouguangView.vue')) },
    { path: '/zoumadeng', name: 'zoumadeng', component: lazyView(() => import('../views/ZoumadengView.vue')) },
    { path: '/lvlu', name: 'lvlu', component: lazyView(() => import('../views/LvluView.vue')) },
    { path: '/sinan', name: 'sinan', component: lazyView(() => import('../views/SinanView.vue')) },
    { path: '/rigui', name: 'rigui', component: lazyView(() => import('../views/RiguiView.vue')) },
    { path: '/staratlas', name: 'staratlas', component: lazyView(() => import('../views/StarAtlasView.vue')) },
    { path: '/longxi', name: 'longxi', component: lazyView(() => import('../views/LongxiView.vue')) },
    { path: '/touhu', name: 'touhu', component: lazyView(() => import('../views/TouhuView.vue')) },
    { path: '/kelou', name: 'kelou', component: lazyView(() => import('../views/KelouView.vue')) },
    { path: '/guche', name: 'guche', component: lazyView(() => import('../views/GucheView.vue')) },
    { path: '/jiulian', name: 'jiulian', component: lazyView(() => import('../views/JiulianView.vue')) },
    { path: '/bazhen', name: 'bazhen', component: lazyView(() => import('../views/BazhenView.vue')) },
    { path: '/huarong', name: 'huarong', component: lazyView(() => import('../views/HuarongView.vue')) },
    { path: '/geyuan', name: 'geyuan', component: lazyView(() => import('../views/GeyuanView.vue')) },
    { path: '/yanyi', name: 'yanyi', component: lazyView(() => import('../views/YanYiView.vue')) },
    { path: '/settings', name: 'settings', component: lazyView(() => import('../views/SettingsView.vue')) },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

export default router
