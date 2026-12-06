import { connect } from 'echarts/core'
/**
 * ChartEngine 行为契约测试：
 * 懒初始化与排队（option/状态/事件）、replaceMerge 决策、三态应用、空态遮罩、事件透传、销毁。
 * echarts 已在 setup 中 mock，只断言实例方法调用，不断言渲染。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getChartStubs } from '../../tests/helpers'
import { ChartEngine } from './chart-engine'

/** 创建挂载到 document 的引擎与容器 */
function createEngine(theme = 'light'): { engine: ChartEngine, el: HTMLDivElement } {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const engine = new ChartEngine({ el, theme, emptyText: '暂无数据' })
  return { engine, el }
}

/** 三个序列的 option（用于收缩场景） */
const threeSeriesOption = {
  series: [
    { id: 'cp-a' },
    { id: 'cp-b' },
    { id: 'cp-c' },
  ],
}
const oneSeriesOption = {
  series: [
    { id: 'cp-a' },
  ],
}

describe('chartEngine 联动分组', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  const createGroupedEngine = (group?: string) => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const engine = new ChartEngine({ el, group })
    engine.handleResize()
    return { engine, stub: getChartStubs()[0] }
  }

  it('未配置 group 时不参与联动', () => {
    const { stub } = createGroupedEngine()
    expect(stub.group).toBe('')
    expect(connect).not.toHaveBeenCalled()
  })

  it('init 后按 group 加入联动分组（实例归组 + connect 标记分组开启联动）', () => {
    const { stub } = createGroupedEngine('dashboard')
    expect(stub.group).toBe('dashboard')
    expect(connect).toHaveBeenCalledTimes(1)
    expect(connect).toHaveBeenCalledWith('dashboard')
  })

  it('init 前只记录分组，init 时自动加入', () => {
    const el = document.createElement('div')
    const engine = new ChartEngine({ el })
    engine.setGroup('dashboard')
    expect(connect).not.toHaveBeenCalled()
    engine.handleResize()
    expect(getChartStubs()[0].group).toBe('dashboard')
    expect(connect).toHaveBeenCalledWith('dashboard')
  })

  it('setGroup 运行期切换分组；置空退出分组', () => {
    const { engine, stub } = createGroupedEngine('a')
    engine.setGroup('b')
    expect(stub.group).toBe('b')
    expect(connect).toHaveBeenLastCalledWith('b')
    engine.setGroup(undefined)
    expect(stub.group).toBe('')
    expect(connect).toHaveBeenCalledTimes(2)
  })

  it('重复设置同一分组不重复 connect', () => {
    const { engine } = createGroupedEngine('a')
    engine.setGroup('a')
    expect(connect).toHaveBeenCalledTimes(1)
  })
})

describe('chartEngine 动作派发', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  /** 创建引擎、完成 init 并应用一份带合同 id 的 option */
  const createInitedEngine = () => {
    const { engine } = createEngine()
    engine.handleResize()
    engine.applyOption({
      series: [
        { id: 'cp-sales' },
        { id: 'cp-profit' },
      ],
    })
    return engine
  }

  /** 桩实例最近一次收到的 dispatchAction payload */
  const lastPayload = () => getChartStubs()[0].dispatchAction.mock.calls.at(-1)?.[0] as Record<string, unknown>

  it('未 init 时派发被忽略，不抛错也不排队补发', () => {
    const { engine } = createEngine()
    engine.select({ series: 'sales' })
    expect(engine.isInited).toBe(false)
    engine.handleResize()
    expect(getChartStubs()[0].dispatchAction).not.toHaveBeenCalled()
  })

  it('dispose 后派发被忽略', () => {
    const engine = createInitedEngine()
    engine.dispose()
    engine.hideTip()
    expect(getChartStubs()[0].dispatchAction).not.toHaveBeenCalled()
  })

  it('dispatchAction 原样透传 payload 与选项', () => {
    const engine = createInitedEngine()
    engine.dispatchAction({ type: 'dataZoom', start: 0, end: 50 }, { silent: true })
    expect(getChartStubs()[0].dispatchAction).toHaveBeenLastCalledWith(
      { type: 'dataZoom', start: 0, end: 50 },
      { silent: true },
    )
  })

  it('合同寻址键换算为 seriesIndex（showTip 按数据项定位只认下标）', () => {
    const engine = createInitedEngine()
    engine.showTip({ series: 'profit', dataIndex: 2 })
    expect(lastPayload()).toEqual({ type: 'showTip', seriesIndex: 1, dataIndex: 2 })
  })

  it('寻址键不在已应用的 option 中时退回 seriesId 交给 echarts 匹配', () => {
    const engine = createInitedEngine()
    engine.highlight({ series: 'unknown', dataIndex: 0 })
    expect(lastPayload()).toEqual({ type: 'highlight', seriesId: 'cp-unknown', dataIndex: 0 })
  })

  it('原生 seriesIndex / seriesId 寻址原样透传', () => {
    const engine = createInitedEngine()
    engine.highlight({ seriesIndex: 0, dataIndex: 1 })
    expect(lastPayload()).toEqual({ type: 'highlight', seriesIndex: 0, dataIndex: 1 })
    engine.select({ seriesId: 'custom', dataIndex: 1 })
    expect(lastPayload()).toEqual({ type: 'select', seriesId: 'custom', dataIndex: 1 })
  })

  it('各便捷方法派发对应的 echarts 动作类型', () => {
    const engine = createInitedEngine()
    engine.highlight({ series: 'sales' })
    expect(lastPayload()).toEqual({ type: 'highlight', seriesIndex: 0 })
    engine.downplay()
    expect(lastPayload()).toEqual({ type: 'downplay' })
    engine.select({ series: 'sales', dataIndex: 2 })
    expect(lastPayload()).toEqual({ type: 'select', seriesIndex: 0, dataIndex: 2 })
    engine.unselect()
    expect(lastPayload()).toEqual({ type: 'unselect' })
    engine.showTip({ x: 120, y: 40 })
    expect(lastPayload()).toEqual({ type: 'showTip', x: 120, y: 40 })
    engine.hideTip()
    expect(lastPayload()).toEqual({ type: 'hideTip' })
  })
})

describe('chartEngine 初始化', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('构造时不创建 echarts 实例（懒初始化）', () => {
    const { engine } = createEngine()
    expect(getChartStubs()).toHaveLength(0)
    expect(engine.isInited).toBe(false)
  })

  it('容器有尺寸时 handleResize 触发 init，且容器被修正为 relative（空态遮罩定位依赖）', () => {
    const { engine, el } = createEngine()
    engine.handleResize()
    expect(engine.isInited).toBe(true)
    expect(getChartStubs()).toHaveLength(1)
    expect(el.style.position).toBe('relative')
  })

  it('getChart：未 init 返回 null，init 后返回 echarts 实例，dispose 后回到 null', () => {
    const { engine } = createEngine()
    expect(engine.getChart()).toBeNull()
    engine.handleResize()
    expect(engine.getChart()).toBe(getChartStubs()[0])
    engine.dispose()
    expect(engine.getChart()).toBeNull()
  })

  it('init 后再次 handleResize 只 resize 不重建实例', () => {
    const { engine } = createEngine()
    engine.handleResize()
    engine.handleResize()
    expect(getChartStubs()).toHaveLength(1)
    expect(getChartStubs()[0].resize).toHaveBeenCalledTimes(1)
  })
})

describe('chartEngine.applyOption', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('init 前调用的 option 会被排队，init 后自动应用', () => {
    const { engine } = createEngine()
    engine.applyOption(threeSeriesOption)
    expect(getChartStubs()).toHaveLength(0)
    engine.handleResize()
    const stub = getChartStubs()[0]
    expect(stub.setOption).toHaveBeenCalledTimes(1)
    expect(stub.setOption).toHaveBeenCalledWith(threeSeriesOption, undefined)
  })

  it('组件数量未收缩时走普通合并（第二参数为 undefined）', () => {
    const { engine } = createEngine()
    engine.handleResize()
    const stub = getChartStubs()[0]
    engine.applyOption(oneSeriesOption)
    engine.applyOption({
      series: [
        { id: 'cp-a' },
        { id: 'b' },
      ],
    })
    expect(stub.setOption).toHaveBeenLastCalledWith({
      series: [
        { id: 'cp-a' },
        { id: 'b' },
      ],
    }, undefined)
  })

  it('series 收缩时自动启用 replaceMerge（残留根治点）', () => {
    const { engine } = createEngine()
    engine.handleResize()
    const stub = getChartStubs()[0]
    engine.applyOption(threeSeriesOption)
    engine.applyOption(oneSeriesOption)
    expect(stub.setOption).toHaveBeenLastCalledWith(oneSeriesOption, {
      replaceMerge: ['series'],
    })
  })

  it('dispose 后 applyOption 为 no-op', () => {
    const { engine } = createEngine()
    engine.handleResize()
    engine.dispose()
    const callCount = getChartStubs()[0].setOption.mock.calls.length
    engine.applyOption(threeSeriesOption)
    expect(getChartStubs()[0].setOption.mock.calls.length).toBe(callCount)
  })
})

describe('chartEngine.syncState', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('loading 态调用 showLoading 且带主题化 loading 配置', () => {
    const { engine } = createEngine()
    engine.handleResize()
    const stub = getChartStubs()[0]
    engine.syncState('loading')
    expect(stub.showLoading).toHaveBeenCalledTimes(1)
    expect(stub.showLoading.mock.calls[0][1]).toMatchObject({ text: '加载中' })
  })

  it('setLoadingOption：自定义项覆盖主题默认值，未传字段回落默认', () => {
    const { engine } = createEngine()
    engine.handleResize()
    engine.setLoadingOption({ text: '正在拉取…', fontSize: 16, lineWidth: 5 })
    engine.syncState('loading')
    expect(getChartStubs()[0].showLoading.mock.calls[0][1]).toMatchObject({
      text: '正在拉取…',
      fontSize: 16,
      lineWidth: 5,
      spinnerRadius: 10,
      color: '#3370FF',
    })
  })

  it('loading 进行中更新配置即时重绘遮罩', () => {
    const { engine } = createEngine()
    engine.handleResize()
    engine.syncState('loading')
    engine.setLoadingOption({ text: '稍后' })
    const stub = getChartStubs()[0]
    expect(stub.showLoading).toHaveBeenCalledTimes(2)
    expect(stub.showLoading.mock.calls[1][1]).toMatchObject({ text: '稍后' })
  })

  it('相同状态重复同步被忽略（幂等，不闪烁）', () => {
    const { engine } = createEngine()
    engine.handleResize()
    engine.syncState('loading')
    engine.syncState('loading')
    expect(getChartStubs()[0].showLoading).toHaveBeenCalledTimes(1)
  })

  it('empty 态挂载空态遮罩，回到 chart 态移除', () => {
    const { engine, el } = createEngine()
    engine.handleResize()
    engine.syncState('empty')
    const overlay = el.querySelector('.chart-pro-empty')
    expect(overlay).not.toBeNull()
    expect(overlay?.textContent).toBe('暂无数据')
    engine.syncState('chart')
    expect(el.querySelector('.chart-pro-empty')).toBeNull()
    expect(getChartStubs()[0].hideLoading).toHaveBeenCalled()
  })

  it('init 前同步的状态被排队，init 后生效', () => {
    const { engine, el } = createEngine()
    engine.syncState('empty')
    engine.handleResize()
    expect(el.querySelector('.chart-pro-empty')).not.toBeNull()
  })

  it('回归：懒 init 前已处于 empty 态时，echarts.init 清空容器后遮罩自动重挂（useChart 初始空数据场景）', () => {
    const { engine, el } = createEngine()
    engine.syncState('empty')
    // init 前遮罩已挂载（useChart 的 watchEffect 先于 RO 触发的懒 init 执行）
    expect(el.querySelector('.chart-pro-empty')).not.toBeNull()
    // mock 的 echarts.init 会清空容器（对齐 zrender 真实行为），遮罩节点被移除
    engine.handleResize()
    // 引擎须重放状态并重新挂载遮罩，而不是被 overlayEl 悬空引用挡住
    expect(el.querySelector('.chart-pro-empty')).not.toBeNull()
    expect(el.querySelector('.chart-pro-empty')?.textContent).toBe('暂无数据')
  })

  it('空态遮罩默认包含内置空态图（内联 SVG），且插图在文字之前', () => {
    const { el } = createEngine()
    const engine = new ChartEngine({ el, emptyText: '暂无数据' })
    engine.syncState('empty')
    const overlay = el.querySelector('.chart-pro-empty') as HTMLElement
    const svgBox = overlay.querySelector('span.chart-pro-empty__svg') as HTMLElement
    expect(svgBox).not.toBeNull()
    expect(svgBox.style.maxWidth).toBe('220px')
    expect(svgBox.style.width).toBe('50%')
    // 内置空态图为内联 SVG（颜色经 currentColor 跟随遮罩文字色）
    expect(svgBox.querySelector('svg')).not.toBeNull()
    // 插图在文字之前（纵向 flex 布局：图上文下）
    expect(overlay.firstElementChild).toBe(svgBox)
  })

  it('emptyImage: false 时空态遮罩不渲染插图', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const engine = new ChartEngine({ el, emptyImage: false })
    engine.syncState('empty')
    expect(el.querySelector('.chart-pro-empty__img, .chart-pro-empty__svg')).toBeNull()
    expect(el.querySelector('.chart-pro-empty__text')?.textContent).toBe('暂无数据')
  })

  it('emptyImage 为字符串时使用业务自定义图片 URL', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const engine = new ChartEngine({ el, emptyImage: '/assets/my-empty.svg' })
    engine.syncState('empty')
    const img = el.querySelector('img.chart-pro-empty__img') as HTMLImageElement
    expect(img).not.toBeNull()
    expect(img.src).toContain('/assets/my-empty.svg')
    expect(img.style.maxWidth).toBe('220px') // 尺寸约束与内置图一致
  })

  it('setEmptyImage 动态切换：换图即换 src；false 移除；再恢复时插回文字之前', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    const engine = new ChartEngine({ el })
    engine.syncState('empty')
    const overlay = () => el.querySelector('.chart-pro-empty') as HTMLElement
    // 换自定义图：节点复用，src 更新
    engine.setEmptyImage('/assets/next.svg')
    expect((overlay().querySelector('img') as HTMLImageElement).src).toContain('/assets/next.svg')
    // false：移除插图，文字保留
    engine.setEmptyImage(false)
    expect(overlay().querySelector('img')).toBeNull()
    // true：恢复内置空态图（内联 SVG），且位于文字之前（图上文下）
    engine.setEmptyImage(true)
    const restored = overlay().querySelector('span.chart-pro-empty__svg') as HTMLElement
    expect(restored).not.toBeNull()
    expect(overlay().firstElementChild).toBe(restored)
  })

  it('setEmptyText 只更新文字节点，插图保留', () => {
    const { engine, el } = createEngine()
    engine.handleResize()
    engine.syncState('empty')
    engine.setEmptyText('查询无结果')
    expect(el.querySelector('.chart-pro-empty__svg')).not.toBeNull()
    expect(el.querySelector('.chart-pro-empty__text')?.textContent).toBe('查询无结果')
  })

  it('setEmptyText 在空态下即时更新遮罩文案', () => {
    const { engine, el } = createEngine()
    engine.handleResize()
    engine.syncState('empty')
    engine.setEmptyText('查询无结果')
    expect(el.querySelector('.chart-pro-empty')?.textContent).toBe('查询无结果')
  })

  it('setTheme 切换空态遮罩配色（dark 背景）', () => {
    const { engine, el } = createEngine('light')
    engine.handleResize()
    engine.syncState('empty')
    const before = (el.querySelector('.chart-pro-empty') as HTMLDivElement).style.background
    engine.setTheme('dark')
    const after = (el.querySelector('.chart-pro-empty') as HTMLDivElement).style.background
    expect(after).not.toBe(before)
    expect(after).toContain('rgb(23, 30, 41)')
  })
})

describe('chartEngine 事件', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('init 前注册的事件在 init 后绑定到 echarts 实例，且回调可达', () => {
    const { engine } = createEngine()
    const handler = vi.fn()
    engine.on('click', handler)
    engine.handleResize()
    const stub = getChartStubs()[0]
    expect(stub.on).toHaveBeenCalledWith('click', handler)
    // 模拟 echarts 派发：取绑定的 handler 直调
    const bound = stub.on.mock.calls.find(call => call[0] === 'click')?.[1] as () => void
    bound()
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('off 注销后不再绑定', () => {
    const { engine } = createEngine()
    const handler = vi.fn()
    engine.on('click', handler)
    engine.off('click', handler)
    engine.handleResize()
    expect(getChartStubs()[0].on).not.toHaveBeenCalled()
  })
})

describe('chartEngine.dispose', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('dispose 销毁 echarts 实例并移除空态遮罩，重复 dispose 幂等', () => {
    const { engine, el } = createEngine()
    engine.handleResize()
    engine.syncState('empty')
    const stub = getChartStubs()[0]
    engine.dispose()
    engine.dispose()
    expect(stub.dispose).toHaveBeenCalledTimes(1)
    expect(el.querySelector('.chart-pro-empty')).toBeNull()
    expect(engine.isDisposed).toBe(true)
  })
})
