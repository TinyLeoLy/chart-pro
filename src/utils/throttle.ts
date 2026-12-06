/**
 * 节流函数：leading 立即执行 + trailing 合并最后一次调用。
 * 用于 ResizeObserver 回调 → chart.resize() 的降频，trailing 保证最终尺寸必然被应用。
 */

/**
 * 创建节流后的函数
 * @param fn 需要节流的函数
 * @param wait 节流等待窗口（毫秒）
 * @returns 节流后的函数（等待期内的调用合并为一次 trailing 执行，参数取最后一次）
 */
export function throttle<T extends (...args: any[]) => void>(fn: T, wait: number): T {
  let lastInvokeTime = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let pendingArgs: Parameters<T> | null = null

  /** 执行挂起的调用并重置窗口 */
  const invoke = (): void => {
    lastInvokeTime = Date.now()
    timer = null
    // timer 仅在 pendingArgs 就绪后登记、invoke 消费后即清空，此处必非空（信任内部时序）
    const args = pendingArgs!
    pendingArgs = null
    fn(...args)
  }

  const throttled = (...args: Parameters<T>): void => {
    pendingArgs = args
    const remaining = wait - (Date.now() - lastInvokeTime)
    if (remaining <= 0) {
      // 窗口之外：立即执行（即使存在因时钟误差残留的 trailing 定时器，
      // 其触发时 pendingArgs 已清空，invoke 为 no-op，无需额外清理）
      invoke()
    }
    else if (!timer) {
      // 窗口之内：登记 trailing 执行
      timer = setTimeout(invoke, remaining)
    }
  }
  return throttled as T
}
