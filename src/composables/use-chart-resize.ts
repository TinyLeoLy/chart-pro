import type { Ref } from 'vue'
/**
 * useChartResize：基于 ResizeObserver 的容器尺寸订阅。
 *
 * 对比旧 chart 包（window resize + fullscreenchange hack）的关键差异：
 * - 监听容器本身：flex/grid 布局变化、侧边栏收起、tab 显隐都能触发，且全屏场景天然覆盖；
 * - observe 后浏览器必有首帧回调：配合引擎的「有尺寸才 init」守卫，
 *   弹性布局初始化竞态（init 时宽高为 0）会被下一帧自动纠正；
 * - 作用域销毁时自动 disconnect，无监听泄漏。
 */
import { onScopeDispose, watch } from 'vue'
import { throttle } from '../utils/throttle'

/** useChartResize 选项 */
export interface UseChartResizeOptions {
  /** 节流窗口（毫秒），默认 200 */
  wait?: number
}

/**
 * 订阅目标元素的尺寸变化（节流），并在当前作用域销毁时自动清理
 * @param target 目标元素 ref（可先绑定为 null，就绪后自动 observe）
 * @param onResize 尺寸变化回调（通常为 engine.handleResize）
 * @param options 节流等选项
 */
export function useChartResize(target: Ref<HTMLElement | null>, onResize: () => void, options: UseChartResizeOptions = {}): void {
  const { wait = 200 } = options
  const throttled = throttle(onResize, wait)
  let observer: ResizeObserver | null = null
  let current: HTMLElement | null = null

  watch(
    target,
    (el) => {
      // 目标变化：先退订旧元素
      if (current) {
        observer?.unobserve(current)
      }
      current = el
      if (el) {
        observer ??= new ResizeObserver(() => throttled())
        observer.observe(el)
      }
    },
    { flush: 'post', immediate: true },
  )

  onScopeDispose(() => {
    if (current) {
      observer?.unobserve(current)
    }
    current = null
    observer?.disconnect()
    observer = null
  })
}
