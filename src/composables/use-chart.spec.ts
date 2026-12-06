import type { CategoryChartData } from '../types/chart-data'
import type { TChartConfig } from '../types/chart-option'
import type { UseChartOptions, UseChartReturn } from './use-chart'
import { mount } from '@vue/test-utils'
/**
 * useChart 行为契约测试（命令式入口）：
 * 引擎懒初始化、setData/setSeriesData/applyData（竞态丢弃）、config/seriesOptions 快照（增量合并/null 删除/reset）、
 * 状态同步、卸载清理。
 */
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { fireResize, getChartStubs } from '../../tests/helpers'
import { useChart } from './use-chart'

const dataA: CategoryChartData = {
  x: ['1月', '2月'],
  series: [
    {
      name: '接入',
      values: [10, 20],
    },
    {
      name: '发布',
      values: [5, 8],
    },
  ],
}
const dataB: CategoryChartData = {
  x: ['a', 'b', 'c'],
  series: [
    {
      name: '营业额',
      values: [1, 2, 3],
    },
  ],
}

/** 宿主组件：暴露 useChart 返回值，el 绑到根节点 */
function makeHost(options: UseChartOptions) {
  return defineComponent({
    setup(_, { expose }) {
      const chart = useChart(options)
      expose({ chart })
      return () => h('div', { ref: chart.el })
    },
  })
}

/** 挂载并触发首帧 resize（模拟浏览器 RO 首帧回调），完成引擎初始化 */
async function mountChart(options: UseChartOptions = {}) {
  const wrapper = mount(makeHost(options))
  await nextTick() // 引擎在 post-flush watcher 中创建
  fireResize(wrapper.element) // 模拟浏览器 RO 首帧回调 → 懒 init
  await nextTick() // applyOption / syncState 副作用刷新
  return { wrapper, chart: (wrapper.vm as unknown as { chart: UseChartReturn }).chart }
}

describe('useChart 初始化', () => {
  it('autoFit 下由 RO 首帧触发 init，setOption 收到初始空数据的完整 option', async () => {
    const { wrapper, chart } = await mountChart({ type: 'bar' })
    const stub = getChartStubs()[0]
    expect(chart.instance.value?.isInited).toBe(true)
    expect(stub.setOption).toHaveBeenCalledTimes(1)
    const option = stub.setOption.mock.calls[0][0]
    expect(option.series).toEqual([])
    expect(option.xAxis[0].data).toEqual([])
    wrapper.unmount()
  })

  it('autoFit: false 时挂载即 init，无需 RO 回调', async () => {
    const wrapper = mount(makeHost({ type: 'line', autoFit: false }))
    await nextTick()
    expect(getChartStubs()[0].setOption).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('config 与 theme 透传到首次 option', async () => {
    const { wrapper } = await mountChart({
      type: 'bar',
      config: {
        legend: { top: 5 },
      },
      theme: 'dark',
    })
    const option = getChartStubs()[0].setOption.mock.calls[0][0]
    expect(option.legend.top).toBe(5)
    expect(option.yAxis[0].splitLine.lineStyle.color).toBe('#465664')
    wrapper.unmount()
  })
})

describe('useChart.setTheme', () => {
  it('切换主题：遮罩即时生效，且 option 以新主题重建（图表配色更新）', async () => {
    const { wrapper, chart } = await mountChart({ type: 'bar', theme: 'light' })
    const stub = getChartStubs()[0]
    const callsBefore = stub.setOption.mock.calls.length

    chart.setTheme('dark')
    await nextTick()

    const option = stub.setOption.mock.calls.at(-1)?.[0]
    // dark 调色板首色（区别于 light 的 #3370FF），证明 option 按新主题重建
    expect(option.color[0]).toBe('#4E83FF')
    expect(stub.setOption.mock.calls.length).toBe(callsBefore + 1)
    wrapper.unmount()
  })

  it('重复设置同名主题不触发 option 重建', async () => {
    const { wrapper, chart } = await mountChart({ type: 'bar', theme: 'light' })
    const stub = getChartStubs()[0]
    const callsBefore = stub.setOption.mock.calls.length

    chart.setTheme('light')
    await nextTick()

    expect(stub.setOption.mock.calls.length).toBe(callsBefore)
    wrapper.unmount()
  })
})

describe('useChart 数据更新', () => {
  it('setData 整体替换数据并按数据格式重建 option', async () => {
    const { wrapper, chart } = await mountChart({ type: 'line' })
    chart.setData(dataA)
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.series).toHaveLength(2)
    expect(option.series[0]).toMatchObject({
      name: '接入',
      data: [10, 20],
    })
    expect(option.xAxis[0].data).toEqual(['1月', '2月'])
    wrapper.unmount()
  })

  it('series 数量收缩时自动 replaceMerge（tab 切换场景）', async () => {
    const { wrapper, chart } = await mountChart({ type: 'line' })
    chart.setData(dataA)
    await nextTick()
    chart.setData(dataB)
    await nextTick()
    const stub = getChartStubs()[0]
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), {
      replaceMerge: ['series'],
    })
    wrapper.unmount()
  })

  it('setSeriesData 按序列名定位更新，其余序列不受影响', async () => {
    const { wrapper, chart } = await mountChart({ type: 'bar' })
    chart.setData(dataA)
    await nextTick()
    chart.setSeriesData('接入', [99, 100])
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.series[0].data).toEqual([99, 100])
    expect(option.series[1].data).toEqual([5, 8])
    wrapper.unmount()
  })

  it('setSeriesData / setSeriesOptions 按寻址键（key ?? name）定位', async () => {
    const keyedData: CategoryChartData = {
      x: ['1月', '2月'],
      series: [
        {
          key: 'event',
          name: '事件数量',
          values: [10, 20],
        },
        {
          name: '办结数量',
          values: [5, 8],
        }, // 无 key 回退 name
      ],
    }
    const { wrapper, chart } = await mountChart({ type: 'bar' })
    chart.setData(keyedData)
    await nextTick()
    chart.setSeriesData('event', [99, 100]) // 有 key 按 key 定位
    await nextTick()
    chart.setSeriesOptions({
      办结数量: { stack: 'total' },
    }) // 无 key 按 name 定位
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    const target = option.series.find((item: { name: string }) => item.name === '事件数量')
    expect(target).toMatchObject({
      id: 'cp-event',
      data: [99, 100],
    })
    expect(option.series.find((item: { name: string }) => item.name === '办结数量')).toMatchObject({
      stack: 'total',
    })
    wrapper.unmount()
  })

  it('setSeriesData 未找到序列时开发警告且不触发更新', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper, chart } = await mountChart({ type: 'bar' })
    chart.setData(dataA)
    await nextTick()
    const callsBefore = getChartStubs()[0].setOption.mock.calls.length
    chart.setSeriesData('不存在', [1])
    await nextTick()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('不存在'))
    expect(getChartStubs()[0].setOption.mock.calls.length).toBe(callsBefore)
    warn.mockRestore()
    wrapper.unmount()
  })
})

describe('useChart.applyData 竞态控制', () => {
  it('慢的旧响应被丢弃，最终数据为最后一次请求的结果', async () => {
    const { wrapper, chart } = await mountChart({ type: 'line' })
    let resolveSlow: (value: CategoryChartData) => void = () => {}
    let resolveFast: (value: CategoryChartData) => void = () => {}
    const slow = chart.applyData(
      () => new Promise<CategoryChartData>(resolve => (resolveSlow = resolve)),
    )
    const fast = chart.applyData(
      () => new Promise<CategoryChartData>(resolve => (resolveFast = resolve)),
    )
    resolveFast(dataB)
    await nextTick()
    await fast
    resolveSlow(dataA)
    await nextTick()
    await slow
    expect(chart.data.value).toEqual(dataB)
    expect(chart.loading.value).toBe(false)
    wrapper.unmount()
  })

  it('请求期间 loading 为 true 并驱动引擎状态', async () => {
    const { wrapper, chart } = await mountChart({ type: 'line' })
    let resolve: (value: CategoryChartData) => void = () => {}
    const pending = chart.applyData(() => new Promise<CategoryChartData>(r => (resolve = r)))
    await nextTick()
    expect(chart.loading.value).toBe(true)
    expect(getChartStubs()[0].showLoading).toHaveBeenCalled()
    resolve(dataA)
    await pending
    expect(chart.loading.value).toBe(false)
    expect(chart.data.value).toEqual(dataA)
    wrapper.unmount()
  })
})

describe('useChart 生命周期', () => {
  it('卸载时自动 dispose 引擎', async () => {
    const { wrapper } = await mountChart({ type: 'bar' })
    const stub = getChartStubs()[0]
    wrapper.unmount()
    expect(stub.dispose).toHaveBeenCalledTimes(1)
  })

  it('resize() 手动触发尺寸同步', async () => {
    const { wrapper, chart } = await mountChart({ type: 'bar' })
    chart.resize()
    expect(getChartStubs()[0].resize).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})

describe('useChart · seriesOptions（序列级原生配置）', () => {
  it('按名注入序列级字段，setData 重建时保持生效', async () => {
    const { wrapper, chart } = await mountChart({
      type: 'line',
      seriesOptions: {
        接入: { yAxisIndex: 1 },
      },
    })
    chart.setData(dataA)
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    const target = option.series.find((item: { name: string }) => item.name === '接入')
    expect(target).toMatchObject({ yAxisIndex: 1, id: 'cp-接入' })
    // 未注入的序列不受影响
    expect(option.series.find((item: { name: string }) => item.name === '发布').yAxisIndex).toBeUndefined()
    wrapper.unmount()
  })

  it('未匹配的序列名开发期警告且不改变序列数量', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper, chart } = await mountChart({
      type: 'bar',
      seriesOptions: {
        不存在: { stack: 'x' },
      },
    })
    chart.setData(dataA)
    await nextTick()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('不存在'))
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.series).toHaveLength(2)
    warn.mockRestore()
    wrapper.unmount()
  })
})

describe('useChart · setConfig/resetConfig（config 快照）', () => {
  it('setConfig 增量合并：未提及的字段保留，预设样式不被冲掉', async () => {
    const { wrapper, chart } = await mountChart({
      type: 'bar',
      config: {
        yAxis: { name: '（万）' },
        grid: { bottom: 50 },
      },
    })
    chart.setConfig({
      yAxis: { name: '（个）' },
    })
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.yAxis[0].name).toBe('（个）')
    expect(option.grid.bottom).toBe(50) // 增量合并：上一轮 config 的 grid 保留
    expect(option.yAxis[0].splitLine.lineStyle.color).toBe('#E5E6EB') // 预设轴样式保留
    wrapper.unmount()
  })

  it('setConfig 传 null 从快照删除组件，收缩检测自动 replaceMerge', async () => {
    const { wrapper, chart } = await mountChart({ type: 'bar' })
    chart.setConfig({
      dataZoom: [
        { type: 'slider', height: 18 },
      ],
    })
    await nextTick()
    let option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.dataZoom).toHaveLength(1)

    chart.setConfig({ dataZoom: null }) // 显式删除：快照中移除该键
    await nextTick()
    const stub = getChartStubs()[0]
    option = stub.setOption.mock.calls.at(-1)?.[0]
    expect(option.dataZoom).toBeUndefined()
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), {
      replaceMerge: ['dataZoom'],
    })
    wrapper.unmount()
  })

  it('创建期 config 入参被快照隔离：外部随后修改入参对象不影响图表', async () => {
    const config: TChartConfig = {
      yAxis: { name: '（万）' },
    }
    const { wrapper, chart } = await mountChart({ type: 'bar', config })
    config.yAxis.name = '外部改动'
    chart.setData(dataA) // 触发 option 重建
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.yAxis[0].name).toBe('（万）')
    wrapper.unmount()
  })

  it('resetConfig() 回滚到创建期 config，resetConfig(config) 整体替换', async () => {
    const { wrapper, chart } = await mountChart({
      type: 'bar',
      config: {
        yAxis: { name: '（万）' },
        grid: { bottom: 50 },
      },
    })
    chart.setConfig({
      yAxis: { name: '（个）' },
      grid: { bottom: 60 },
    })
    await nextTick()

    chart.resetConfig() // 不传 = 回滚创建期
    await nextTick()
    let option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.yAxis[0].name).toBe('（万）')
    expect(option.grid.bottom).not.toBe(60)

    chart.resetConfig({
      tooltip: { trigger: 'item' },
    }) // 传参 = 整体替换
    await nextTick()
    option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.tooltip.trigger).toBe('item')
    expect(option.yAxis[0].name).not.toBe('（万）')
    expect(option.grid.bottom).not.toBe(50)
    wrapper.unmount()
  })
})

describe('useChart · setSeriesOptions/resetSeriesOptions（运行期序列注入）', () => {
  it('setSeriesOptions 增量合并：新注入与创建期注入并存', async () => {
    const { wrapper, chart } = await mountChart({
      type: 'bar',
      seriesOptions: {
        接入: { barMaxWidth: 24 },
      },
    })
    chart.setData(dataA)
    await nextTick()
    chart.setSeriesOptions({
      发布: { stack: 'total' },
    })
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.series.find((item: { name: string }) => item.name === '接入')).toMatchObject({
      barMaxWidth: 24, // 创建期注入保留
    })
    expect(option.series.find((item: { name: string }) => item.name === '发布')).toMatchObject({
      stack: 'total', // 运行期注入生效
    })
    wrapper.unmount()
  })

  it('setSeriesOptions 传 null 删除该序列注入，resetSeriesOptions() 回滚到创建期', async () => {
    const { wrapper, chart } = await mountChart({
      type: 'bar',
      seriesOptions: {
        接入: { barMaxWidth: 24 },
      },
    })
    chart.setData(dataA)
    await nextTick()
    const stub = getChartStubs()[0]
    const seriesOf = () =>
      stub.setOption.mock.calls.at(-1)?.[0].series.find((item: { name: string }) => item.name === '接入')

    chart.setSeriesOptions({
      接入: { stack: 'total' },
    })
    await nextTick()
    expect(seriesOf()).toMatchObject({ stack: 'total', barMaxWidth: 24 })

    chart.setSeriesOptions({ 接入: null }) // 删除该序列全部注入
    await nextTick()
    expect(seriesOf().stack).toBeUndefined()
    expect(seriesOf().barMaxWidth).toBe(32) // 注入删除后回落 bar 预设模板默认值（barMaxWidth: 32）

    chart.resetSeriesOptions() // 回滚创建期：只剩 barMaxWidth
    await nextTick()
    expect(seriesOf().stack).toBeUndefined()
    expect(seriesOf().barMaxWidth).toBe(24)
    wrapper.unmount()
  })

  it('resetSeriesOptions(options) 整体替换注入', async () => {
    const { wrapper, chart } = await mountChart({
      type: 'bar',
      seriesOptions: {
        接入: { barMaxWidth: 24 },
      },
    })
    chart.setData(dataA)
    await nextTick()
    chart.resetSeriesOptions({
      发布: { barWidth: 30 },
    })
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)?.[0]
    expect(option.series.find((item: { name: string }) => item.name === '接入').barMaxWidth).toBe(32) // 注入被替换，回落预设默认
    expect(option.series.find((item: { name: string }) => item.name === '发布').barWidth).toBe(30)
    wrapper.unmount()
  })
})

describe('useChart · raw 模式（专家接管）', () => {
  const rawConfig = {
    dataset: {
      source: [
        ['月份', '销量'],
        ['1月', 120],
      ],
    },
    series: [
      {
        type: 'bar',
        encode: { x: 0, y: 1 },
      },
    ],
    xAxis: { type: 'category' },
  }

  it('config 即 option 本体：dataset/encode 原样进入，无合同生成的 id', async () => {
    const { wrapper } = await mountChart({ type: 'bar', mode: 'raw', config: rawConfig })
    const option = getChartStubs()[0].setOption.mock.calls[0][0]
    expect(option.dataset).toEqual(rawConfig.dataset)
    expect(option.series).toEqual(rawConfig.series)
    expect(option.series[0].id).toBeUndefined() // 非合同生成
    expect(option.grid).toBeDefined() // 预设打底
    wrapper.unmount()
  })

  it('未传 initialData 时空合同数据不作空态判定（loading 之外固定 chart 态）', async () => {
    const { wrapper } = await mountChart({ type: 'bar', mode: 'raw', config: rawConfig })
    expect(getChartStubs()[0].setOption).toHaveBeenCalledTimes(1)
    // 内部 data 为空默认值，但 raw 模式不触发空态遮罩
    expect(document.querySelector('.chart-pro-empty')).toBeNull()
    wrapper.unmount()
  })

  it('applyData 在 raw 模式下开发警告并直接返回', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper, chart } = await mountChart({ type: 'bar', mode: 'raw', config: rawConfig })
    const callsBefore = getChartStubs()[0].setOption.mock.calls.length
    await chart.applyData(async () => dataA)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('raw 模式'))
    expect(chart.data.value).toEqual({ x: [], series: [] }) // 数据未被写入
    expect(getChartStubs()[0].setOption.mock.calls.length).toBe(callsBefore)
    warn.mockRestore()
    wrapper.unmount()
  })
})

describe('useChart · setSeriesData 边界与 setEmptyImage', () => {
  it('数据载体非 values（pie 型）时开发警告并整体保持不变', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper, chart } = await mountChart({ type: 'pie' })
    const pieData: CategoryChartData = {
      series: [
        {
          name: '访问来源',
          data: [
            { name: '直接访问', value: 310 },
          ],
        },
      ],
    } as unknown as CategoryChartData
    chart.setData(pieData)
    await nextTick()
    const callsBefore = getChartStubs()[0].setOption.mock.calls.length
    chart.setSeriesData('访问来源', [1, 2])
    await nextTick()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('请使用 setData'))
    expect(getChartStubs()[0].setOption.mock.calls.length).toBe(callsBefore)
    warn.mockRestore()
    wrapper.unmount()
  })

  it('setEmptyImage 转调引擎（透传 true/string/false）', async () => {
    const { wrapper, chart } = await mountChart({ type: 'bar' })
    const engine = chart.instance.value!
    const spy = vi.spyOn(engine, 'setEmptyImage')
    chart.setEmptyImage('/img/x.png')
    expect(spy).toHaveBeenCalledWith('/img/x.png')
    wrapper.unmount()
  })
})
