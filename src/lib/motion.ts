/**
 * 站级动效层 · v3
 * - v-magnetic 磁吸按钮
 * - v-countup 数字滚动
 *
 * 删掉的两件：
 *   Lenis 惯性滚动——刻本按原生滚动读，且它的 rAF 循环在后台标签/隐藏窗口里
 *   会被节流停掉，把整页滚动一起冻住；依赖已从 package.json 移除。
 *   watchScrollProgress——唯一的消费者是顶部进度条 ScrollProgress.vue，
 *   那条一直在动的细线是 v2 环境特效之一，已随组件一起删除。
 */
import type { Directive } from 'vue'

/** v-magnetic：指针靠近时元素轻微吸附（触屏自动禁用） */
export const vMagnetic: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    if (window.matchMedia('(pointer: coarse)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const strength = binding.value ?? 0.28
    const maxShift = 10
    let raf = 0
    const onMove = (e: MouseEvent): void => {
      const rect = el.getBoundingClientRect()
      const dx = e.clientX - (rect.left + rect.width / 2)
      const dy = e.clientY - (rect.top + rect.height / 2)
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        el.style.transform = `translate(${Math.max(-maxShift, Math.min(maxShift, dx * strength))}px, ${Math.max(-maxShift, Math.min(maxShift, dy * strength))}px)`
      })
    }
    const onLeave = (): void => {
      cancelAnimationFrame(raf)
      el.style.transform = ''
    }
    el.addEventListener('mousemove', onMove)
    el.addEventListener('mouseleave', onLeave)
    el.style.transition = 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)'
    ;(el as HTMLElement & { __magneticCleanup?: () => void }).__magneticCleanup = () => {
      el.removeEventListener('mousemove', onMove)
      el.removeEventListener('mouseleave', onLeave)
    }
  },
  unmounted(el) {
    ;(el as HTMLElement & { __magneticCleanup?: () => void }).__magneticCleanup?.()
  },
}

/** v-countup：进入视口时数字从 0 滚到目标值；支持小数与千分位 */
export const vCountup: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    const target = binding.value
    if (typeof target !== 'number' || !Number.isFinite(target)) return
    const decimals = parseFloat(el.dataset.decimals ?? '0')
    const thousands = el.dataset.thousands !== 'off'
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const fmt = (v: number): string => {
      const s = decimals > 0 ? v.toFixed(decimals) : String(Math.round(v))
      return thousands ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s
    }
    if (reduced || !('IntersectionObserver' in window)) {
      el.textContent = fmt(target)
      return
    }
    el.textContent = fmt(0)
    let started = false
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || started) continue
        started = true
        io.disconnect()
        const t0 = performance.now()
        const dur = 1100
        const tick = (now: number): void => {
          const p = Math.min(1, (now - t0) / dur)
          const eased = 1 - Math.pow(1 - p, 3)
          el.textContent = fmt(target * eased)
          if (p < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }
    }, { threshold: 0.4 })
    io.observe(el)
  },
}
