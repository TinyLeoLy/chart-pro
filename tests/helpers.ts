/**
 * 测试辅助函数：读取 setup.ts 中注册的 echarts 桩实例 / ResizeObserver 记录。
 * 仅在测试代码中使用，不属于包的公开 API。
 */
import type { EChartsStub } from './setup'

/** ResizeObserver stub 的记录结构（与 setup.ts 内部结构一致） */
interface ResizeObserverRecord {
  targets: Set<Element>
  callback: ResizeObserverCallback
  disconnected: boolean
}

/** 获取当前测试文件内所有 echarts 桩实例（按创建顺序） */
export function getChartStubs(): EChartsStub[] {
  return (globalThis as Record<string, unknown>).__chartStubs__ as EChartsStub[]
}

/** 获取最近创建的 echarts 桩实例 */
export const getLatestChartStub = (): EChartsStub | undefined => getChartStubs().at(-1)

/**
 * 模拟浏览器中 ResizeObserver 对目标元素的一次回调。
 * 真实浏览器 observe 后必有首帧回调，组件/组合式函数依赖它完成首帧 init。
 * @param target 触发回调的目标元素
 */
export function fireResize(target: Element): void {
  const records = (globalThis as Record<string, unknown>).__roRecords__ as ResizeObserverRecord[]
  records.forEach((record) => {
    if (!record.disconnected && record.targets.has(target)) {
      record.callback([], undefined as unknown as ResizeObserver)
    }
  })
}

/** 获取仍在生效（未 disconnect）的 ResizeObserver 记录，用于断言生命周期 */
export function getActiveResizeObservers(): ResizeObserverRecord[] {
  const records = (globalThis as Record<string, unknown>).__roRecords__ as ResizeObserverRecord[]
  return records.filter(record => !record.disconnected)
}
