import type { MockInstance } from 'vitest'
/**
 * Vitest 全局测试环境初始化。
 *
 * Mock 策略（测试只验证公开行为契约，不验证 echarts 渲染细节）：
 * 1. echarts/core 模块级 mock：init 返回记录调用的桩实例，断言 setOption/showLoading 等调用参数即可；
 * 2. ResizeObserver 替换为可手动触发的 stub：真实浏览器 observe 后必有首帧回调，
 *    测试中通过 tests/helpers.ts 的 fireResize 手动模拟该回调；
 * 3. jsdom 中元素尺寸恒为 0，会击穿 ChartEngine「容器有尺寸才 init」的守卫，
 *    因此统一 stub clientWidth/clientHeight/getBoundingClientRect 返回固定非零尺寸。
 */
import { beforeEach, vi } from 'vitest'

/** echarts 桩实例：全部实例方法均为 vi.fn，测试通过 mock.calls 断言行为 */
export interface EChartsStub {
  /** init 时传入的容器 DOM */
  dom: HTMLElement
  /** 联动分组名（引擎 joinGroup / setGroup 赋值） */
  group: string
  setOption: MockInstance
  resize: MockInstance
  dispose: MockInstance
  showLoading: MockInstance
  hideLoading: MockInstance
  on: MockInstance
  off: MockInstance
  dispatchAction: MockInstance
  getDataURL: MockInstance
}

/** ResizeObserver stub 的内部记录：fireResize 依据它定位回调 */
interface ResizeObserverRecord {
  targets: Set<Element>
  callback: ResizeObserverCallback
  disconnected: boolean
}

const chartStubs: EChartsStub[] = []
const roRecords: ResizeObserverRecord[] = []

/** 渐变对象桩：记录构造参数（x/y/x2/y2 或 x/y/r + 色标），供渐变工具测试断言 */
class LinearGradientStub {
  type = 'linear'
  constructor(
    public x: number,
    public y: number,
    public x2: number,
    public y2: number,
    public colorStops: Array<{ offset: number, color: string }>,
  ) {}
}

class RadialGradientStub {
  type = 'radial'
  constructor(
    public x: number,
    public y: number,
    public r: number,
    public colorStops: Array<{ offset: number, color: string }>,
  ) {}
}

// ---- echarts/core 模块级 mock ----
vi.mock('echarts/core', () => ({
  use: vi.fn(),
  connect: vi.fn(),
  init: vi.fn((dom: HTMLElement) => {
    // 对齐真实 zrender 行为：Painter 构造会清空容器（root.innerHTML = ''），
    // 懒 init 前挂载的空态遮罩会被移除——引擎必须在该时序下自动恢复（见 chart-engine init）
    dom.innerHTML = ''
    const stub: EChartsStub = {
      dom,
      group: '',
      setOption: vi.fn(),
      resize: vi.fn(),
      dispose: vi.fn(),
      showLoading: vi.fn(),
      hideLoading: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      dispatchAction: vi.fn(),
      getDataURL: vi.fn(),
    }
    chartStubs.push(stub)
    return stub
  }),
  graphic: {
    LinearGradient: LinearGradientStub,
    RadialGradient: RadialGradientStub,
  },
}))

/** 可手动触发的 ResizeObserver stub：仅记录 observe 目标，不自动回调 */
class ResizeObserverStub {
  private record: ResizeObserverRecord
  constructor(callback: ResizeObserverCallback) {
    this.record = {
      targets: new Set(),
      callback,
      disconnected: false,
    }
    roRecords.push(this.record)
  }

  observe(target: Element): void {
    this.record.targets.add(target)
  }

  unobserve(target: Element): void {
    this.record.targets.delete(target)
  }

  disconnect(): void {
    this.record.disconnected = true
    this.record.targets.clear()
  }
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub)

// ---- jsdom 尺寸 stub：让「容器有尺寸才 init」的守卫在测试中可通过 ----
Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
  configurable: true,
  get: () => 300,
})
Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
  configurable: true,
  get: () => 200,
})
HTMLElement.prototype.getBoundingClientRect = () =>
  ({
    width: 300,
    height: 200,
    left: 0,
    top: 0,
    right: 300,
    bottom: 200,
    x: 0,
    y: 0,
  }) as DOMRect;

// 桩实例注册表挂到 globalThis，供 tests/helpers.ts 在各测试文件中读取
(globalThis as Record<string, unknown>).__chartStubs__ = chartStubs;
(globalThis as Record<string, unknown>).__roRecords__ = roRecords

// 每个用例前清空桩注册表与调用记录，保证用例隔离
beforeEach(() => {
  chartStubs.length = 0
  roRecords.length = 0
  vi.clearAllMocks()
})
