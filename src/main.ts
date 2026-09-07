import { createApp } from 'vue'
/* 字体三角色（v3）：
   题＝系统楷体优先（KaiTi/STKaiti，零下载），无楷体时落到下面的 Noto Serif SC 700；
   文＝Noto Serif SC，@fontsource 按 unicode-range 分包，实际只下用到的十几 KB；
   数＝IBM Plex Mono，干支/分数/百分位/表格全部走它。
   只引 2+2 个字重，避免把八个字重的分包表全塞进首屏。
   ZCOOL KuaiLe（卡通体）已退场——它原本是全站唯一真正加载的网络字体，
   正文反而落到系统 SimSun，这是旧版"难看"最机械的一条原因。 */
import '@fontsource/noto-serif-sc/400.css'
import '@fontsource/noto-serif-sc/700.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/600.css'
import './styles/global.css'
import './styles/tokens.css'
import App from './App.vue'
import router from './router'
import { vReveal } from './lib/reveal'
import { vMagnetic, vCountup } from './lib/motion'
import { vTilt } from './directives/tilt'
import { initTheme } from './data/themes'

/* Lenis 惯性滚动已移除：刻本按原生滚动读，
   而且它的 rAF 循环在后台标签/隐藏窗口里会停，把滚动一起冻住。
   顶部进度条本来就同时监听原生 scroll（motion.ts:41），不受影响。 */
initTheme()
createApp(App)
  .use(router)
  .directive('reveal', vReveal)
  .directive('magnetic', vMagnetic)
  .directive('countup', vCountup)
  .directive('tilt', vTilt)
  .mount('#app')
