import type { Directive } from 'vue'

/**
 * v-tilt: 纸本微物理 3D 悬停视差倾斜
 * - 仅在精密指针（鼠标/手写笔）设备生效，自动跳过粗触控（移动端）
 * - 倾角克制（默认 4.5°），呈现经折装厚宣纸/宋刻木版在手中翻动时的物理厚重感
 * - 系统「减少动态效果」时自动静止
 */
export const vTilt: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(pointer: coarse)').matches) return

    const maxDeg = binding.value ?? 4.5
    el.style.transition = 'transform 0.24s cubic-bezier(0.2, 0, 0, 1)'
    el.style.willChange = 'transform'

    const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

    function onMouseMove(e: MouseEvent): void {
      if (reduced()) {
        el.style.transform = ''
        return
      }
      const rect = el.getBoundingClientRect()
      const px = (e.clientX - rect.left) / rect.width - 0.5
      const py = (e.clientY - rect.top) / rect.height - 0.5

      const rotX = (-py * maxDeg).toFixed(2)
      const rotY = (px * maxDeg).toFixed(2)
      el.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-2px)`
    }

    function onMouseLeave(): void {
      el.style.transform = ''
    }

    el.addEventListener('mousemove', onMouseMove, { passive: true })
    el.addEventListener('mouseleave', onMouseLeave, { passive: true })

    ;(el as any)._cleanupTilt = () => {
      el.removeEventListener('mousemove', onMouseMove)
      el.removeEventListener('mouseleave', onMouseLeave)
    }
  },
  unmounted(el) {
    if ((el as any)._cleanupTilt) {
      (el as any)._cleanupTilt()
    }
  },
}
