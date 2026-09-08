/** 全站冒烟测试：逐路由挂载 App（内存路由规避 happy-dom hash 导航限制） */
import { describe, expect, it } from 'vitest'
import { createApp, defineComponent, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../App.vue'
import HomeView from '../views/HomeView.vue'
import { vReveal } from '../lib/reveal'
import { vMagnetic, vCountup } from '../lib/motion'
import { vTilt } from '../directives/tilt'

const ROUTES = [
  { path: '/', component: HomeView },
  { path: '/chart', component: () => import('../views/ChartView.vue') },
  { path: '/ziwei', component: () => import('../views/ZiweiView.vue') },
  { path: '/liuyao', component: () => import('../views/LiuyaoView.vue') },
  { path: '/meihua', component: () => import('../views/MeihuaView.vue') },
  { path: '/daily', component: () => import('../views/DailySignView.vue') },
  { path: '/almanac', component: () => import('../views/AlmanacView.vue') },
  { path: '/oracle', redirect: '/daily' },
  { path: '/wuxing', component: () => import('../views/WuxingView.vue') },
  { path: '/classics', component: () => import('../views/ClassicsView.vue') },
  { path: '/geju', component: () => import('../views/GejuView.vue') },
  { path: '/rules', component: () => import('../views/RulesView.vue') },
  { path: '/cases', component: () => import('../views/CasesView.vue') },
  { path: '/sages', component: () => import('../views/SageGallery.vue') },
  { path: '/yanyi', component: () => import('../views/YanYiView.vue') },
  { path: '/settings', component: () => import('../views/SettingsView.vue') },
  { path: '/qimen', component: () => import('../views/QimenView.vue') },
  { path: '/map', component: () => import('../views/MapView.vue') },
  { path: '/shuzi', component: () => import('../views/ShuziView.vue') },
  { path: '/jiaobei', component: () => import('../views/JiaobeiView.vue') },
  { path: '/xiaoliuren', component: () => import('../views/XiaoLiurenView.vue') },
  { path: '/memory', component: () => import('../views/MemoryView.vue') },
  { path: '/ceramics', component: () => import('../views/CeramicsView.vue') },
  { path: '/huozi', component: () => import('../views/HuoziView.vue') },
  { path: '/touguang', component: () => import('../views/TouguangView.vue') },
  { path: '/zoumadeng', component: () => import('../views/ZoumadengView.vue') },
  { path: '/lvlu', component: () => import('../views/LvluView.vue') },
  { path: '/sinan', component: () => import('../views/SinanView.vue') },
  { path: '/rigui', component: () => import('../views/RiguiView.vue') },
  { path: '/staratlas', component: () => import('../views/StarAtlasView.vue') },
  { path: '/longxi', component: () => import('../views/LongxiView.vue') },
  { path: '/touhu', component: () => import('../views/TouhuView.vue') },
  { path: '/kelou', component: () => import('../views/KelouView.vue') },
  { path: '/guche', component: () => import('../views/GucheView.vue') },
  { path: '/jiulian', component: () => import('../views/JiulianView.vue') },
  { path: '/bazhen', component: () => import('../views/BazhenView.vue') },
  { path: '/huarong', component: () => import('../views/HuarongView.vue') },
  { path: '/geyuan', component: () => import('../views/GeyuanView.vue') },
]

const SAFE_ROUTES: Array<[string, string]> = [
  ['/', '命理天工'],
  ['/liuyao', '六爻'],
  ['/oracle', '签'],
  ['/daily', '签'],
  ['/almanac', '历'],
  ['/meihua', '梅花'],
  ['/ziwei', '紫微'],
  ['/qimen', '奇门'],
  ['/map', '地图'],
  ['/shuzi', '数字'],
  ['/jiaobei', '筊'],
  ['/xiaoliuren', '小六壬'],
  ['/memory', '卦象'],
]

function makeRouter(): ReturnType<typeof createRouter> {
  return createRouter({ history: createMemoryHistory(), routes: ROUTES })
}

describe('smoke: app mounts on every lightweight route', () => {
  it('router table covers all nav destinations', () => {
    const r = makeRouter()
    const paths = r.getRoutes().map((x) => x.path)
    expect(paths).toContain('/chart')
    expect(paths).toContain('/wuxing')
    expect(paths).toContain('/sages')
    expect(paths).toContain('/classics')
    expect(paths).toContain('/yanyi')
    expect(paths).toContain('/settings')
  })

  for (const [path, marker] of SAFE_ROUTES) {
    it(`mounts ${path}`, async () => {
      const errors: unknown[] = []
      const router = makeRouter()
      const app = createApp(defineComponent({ render: () => h(App) }))
      app.use(router)
      app.directive('reveal', vReveal)
      app.directive('magnetic', vMagnetic)
      app.directive('countup', vCountup)
      app.directive('tilt', vTilt)
      app.config.errorHandler = (err) => errors.push(err)
      router.push(path)
      await router.isReady()
      const root = document.createElement('div')
      document.body.appendChild(root)
      app.mount(root)
      await nextTick()
      await new Promise((r) => setTimeout(r, 40))
      const html = root.innerHTML
      app.unmount()
      root.remove()
      expect(errors, `runtime errors on ${path}: ${errors.map(String).join(' | ')}`).toEqual([])
      expect(html.length).toBeGreaterThan(200)
      expect(html).toContain(marker)
    })
  }

  it('data-heavy views are importable (module scope executes)', async () => {
    const mods = await Promise.all([
      import('../views/ChartView.vue'),
      import('../views/ClassicsView.vue'),
      import('../views/GejuView.vue'),
      import('../views/RulesView.vue'),
      import('../views/CasesView.vue'),
      import('../views/WuxingView.vue'),
      import('../views/SageGallery.vue'),
      import('../views/StoryView.vue'),
      import('../views/ShanShuiView.vue'),
      import('../views/WeiqiView.vue'),
      import('../views/DuobaogeView.vue'),
      import('../views/TalismanView.vue'),
      import('../views/TeaCeremonyView.vue'),
      import('../views/PondView.vue'),
      import('../views/BianzhongView.vue'),
      import('../views/SunmaoView.vue'),
      import('../views/PiyingView.vue'),
      import('../views/DidongView.vue'),
      import('../views/LuopanView.vue'),
      import('../views/YixiangView.vue'),
      import('../views/CeramicsView.vue'),
      import('../views/HuoziView.vue'),
      import('../views/TouguangView.vue'),
      import('../views/ZoumadengView.vue'),
      import('../views/LvluView.vue'),
      import('../views/SinanView.vue'),
      import('../views/RiguiView.vue'),
      import('../views/StarAtlasView.vue'),
      import('../views/LongxiView.vue'),
      import('../views/TouhuView.vue'),
      import('../views/KelouView.vue'),
      import('../views/GucheView.vue'),
      import('../views/JiulianView.vue'),
      import('../views/BazhenView.vue'),
    ])
    expect(mods).toHaveLength(34)
    for (const m of mods) expect(m.default).toBeTruthy()
  })

  it('mounts interactive components (InkFluid, TransitionVeil, ScrollProgress, VermilionBrush, SeasonalAtmosphere, DeskPhysicsPlayground, DeskQuickDock)', async () => {
    const InkFluid = (await import('../components/InkFluid.vue')).default
    const TransitionVeil = (await import('../components/TransitionVeil.vue')).default
    const ScrollProgress = (await import('../components/ScrollProgress.vue')).default
    const VermilionBrush = (await import('../components/VermilionBrush.vue')).default
    const SeasonalAtmosphere = (await import('../components/SeasonalAtmosphere.vue')).default
    const DeskPhysicsPlayground = (await import('../components/DeskPhysicsPlayground.vue')).default
    const DeskQuickDock = (await import('../components/DeskQuickDock.vue')).default

    const comp = defineComponent({
      components: { InkFluid, TransitionVeil, ScrollProgress, VermilionBrush, SeasonalAtmosphere, DeskPhysicsPlayground, DeskQuickDock },
      template: `
        <div>
          <InkFluid />
          <TransitionVeil />
          <ScrollProgress />
          <VermilionBrush />
          <SeasonalAtmosphere />
          <DeskPhysicsPlayground />
          <DeskQuickDock />
        </div>
      `,
    })

    const router = makeRouter()
    const app = createApp(comp)
    app.use(router)
    const root = document.createElement('div')
    document.body.appendChild(root)
    app.mount(root)
    await nextTick()
    expect(root.innerHTML).toContain('ink-fluid')
    expect(root.innerHTML).toContain('vermilion-brush')
    expect(root.innerHTML).toContain('seasonal-trigger')
    expect(root.innerHTML).toContain('desk-physics-overlay')
    app.unmount()
    root.remove()
  })

  it('mounts DeskCheatSheet and verifies sfx fireCrackle, incantation, waterPour, teaSip, waterDrop, fishSplash, bronzeBell, woodSlide, woodSnap, opera percussion, seismoscope, and luopan', async () => {
    const DeskCheatSheet = (await import('../components/DeskCheatSheet.vue')).default
    const { sfx } = await import('../lib/sfx')
    expect(typeof sfx.fireCrackle).toBe('function')
    expect(typeof sfx.incantation).toBe('function')
    expect(typeof sfx.waterPour).toBe('function')
    expect(typeof sfx.teaSip).toBe('function')
    expect(typeof sfx.waterDrop).toBe('function')
    expect(typeof sfx.fishSplash).toBe('function')
    expect(typeof sfx.bronzeBell).toBe('function')
    expect(typeof sfx.woodSlide).toBe('function')
    expect(typeof sfx.woodSnap).toBe('function')
    expect(typeof sfx.tanggu).toBe('function')
    expect(typeof sfx.daluo).toBe('function')
    expect(typeof sfx.xiaoluo).toBe('function')
    expect(typeof sfx.bangzi).toBe('function')
    expect(typeof sfx.cymbals).toBe('function')
    expect(typeof sfx.earthquakeRumble).toBe('function')
    expect(typeof sfx.dragonTrip).toBe('function')
    expect(typeof sfx.toadCatchBall).toBe('function')
    expect(typeof sfx.needleBuzz).toBe('function')
    expect(typeof sfx.luopanClick).toBe('function')
    expect(typeof sfx.silkCordSnap).toBe('function')
    expect(typeof sfx.glazeCrack).toBe('function')
    expect(typeof sfx.ceramicTap).toBe('function')
    sfx.fireCrackle(0.01)
    sfx.incantation(0.01)
    sfx.waterPour(0.01)
    sfx.teaSip(0.01)
    sfx.waterDrop(0.01)
    sfx.fishSplash(0.01)
    sfx.bronzeBell(261.63, 'sui', 0.5)
    sfx.bronzeBell(311.13, 'gu', 0.5)
    sfx.woodSlide(0.01)
    sfx.woodSnap(0.01)
    sfx.tanggu(0.01)
    sfx.daluo(0.01)
    sfx.xiaoluo(0.01)
    sfx.bangzi(0.01)
    sfx.cymbals(0.01)
    sfx.earthquakeRumble(0.01, 0.1)
    sfx.dragonTrip(0.01)
    sfx.toadCatchBall(0.01)
    sfx.needleBuzz(0.01)
    sfx.luopanClick(0.01)
    sfx.silkCordSnap(0.01)
    sfx.glazeCrack(0.01)
    sfx.ceramicTap(1.0, 0.01)

    const router = makeRouter()
    const app = createApp(DeskCheatSheet)
    app.use(router)
    const root = document.createElement('div')
    document.body.appendChild(root)
    app.mount(root)
    await nextTick()
    expect(root.innerHTML).toContain('天 机 案 头 秘 笈')
    app.unmount()
    root.remove()
  })

  it('mounts YixiangView and verifies water escapement controls', async () => {
    const YixiangView = (await import('../views/YixiangView.vue')).default
    const router = makeRouter()
    const app = createApp(YixiangView)
    app.use(router)
    const root = document.createElement('div')
    document.body.appendChild(root)
    app.mount(root)
    await nextTick()
    expect(root.innerHTML).toContain('大宋水运仪象台')
    expect(root.innerHTML).toContain('机械擒纵透视')
    expect(root.innerHTML).toContain('平水壶漏水')
    app.unmount()
    root.remove()
  })

  it('mounts CeramicsView and verifies pottery wheel and glaze selection', async () => {
    const CeramicsView = (await import('../views/CeramicsView.vue')).default
    const router = makeRouter()
    const app = createApp(CeramicsView)
    app.use(router)
    const root = document.createElement('div')
    document.body.appendChild(root)
    app.mount(root)
    await nextTick()
    expect(root.innerHTML).toContain('大宋官窑瓷艺工坊')
    expect(root.innerHTML).toContain('陶车拉坯')
    expect(root.innerHTML).toContain('宋代梅瓶')
    expect(root.innerHTML).toContain('汝窑 · 天青')
    app.unmount()
    root.remove()
  })

  it('mounts HuoziView and verifies movable type typesetting controls', async () => {
    const HuoziView = (await import('../views/HuoziView.vue')).default
    const router = makeRouter()
    const app = createApp(HuoziView)
    app.use(router)
    const root = document.createElement('div')
    document.body.appendChild(root)
    app.mount(root)
    await nextTick()
    expect(root.innerHTML).toContain('北宋毕昇活字印刷')
    expect(root.innerHTML).toContain('检字排版')
    expect(root.innerHTML).toContain('案头胶泥活字盘')
    app.unmount()
    root.remove()
  })
})

