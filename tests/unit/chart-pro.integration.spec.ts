import type { CategoryChartData } from '../../src/index'
import { mount } from '@vue/test-utils'
/**
 * 集成测试：ChartPro 组件 → ChartEngine → echarts 桩 的完整公开行为流。
 * 覆盖四大典型场景：RO 首帧懒初始化、tab 切换数据（replaceMerge）、
 * dataZoom 增删、三态切换、卸载回收。
 */
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { ChartPro } from '../../src/index'
import { fireResize, getChartStubs } from '../helpers'

const trendData: CategoryChartData = {
  x: ['1月', '2月', '3月', '4月'],
  series: [
    {
      name: '单价',
      values: [10, 12, 9, 14],
    },
    {
      name: '营业额',
      values: [100, 130, 90, 160],
    },
    {
      name: '客流',
      values: [50, 60, 45, 70],
    },
  ],
}
const singleData: CategoryChartData = {
  x: ['Q1', 'Q2'],
  series: [
    {
      name: '营业额',
      values: [200, 260],
    },
  ],
}

async function mountChart(props: Record<string, unknown> = {}) {
  const wrapper = mount(ChartPro, {
    props: { type: 'line', data: trendData, ...props },
  })
  await nextTick()
  fireResize(wrapper.element)
  await nextTick()
  return wrapper
}

describe('chartPro 集成流', () => {
  it('完整生命周期：懒 init → 渲染 → 数据切换(replaceMerge) → 组件增删 → 三态 → 卸载', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]

    // 1. RO 首帧回调触发懒 init，option 完整渲染
    expect(stub.setOption).toHaveBeenCalledTimes(1)
    expect(stub.setOption.mock.calls[0][1]).toBe(undefined)
    expect(stub.setOption.mock.calls[0][0].series).toHaveLength(3)

    // 2. tab 切换：3 序列 → 1 序列，series 收缩自动 replaceMerge
    await wrapper.setProps({ data: singleData })
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), {
      replaceMerge: ['series'],
    })

    // 3. dataZoom 从无到有（普通合并创建），再置 null（replaceMerge 移除，不再过滤数据）
    await wrapper.setProps({
      config: {
        dataZoom: [
          { type: 'slider', height: 16 },
        ],
      },
    })
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), undefined)
    await wrapper.setProps({
      config: { dataZoom: null },
    })
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), {
      replaceMerge: ['dataZoom'],
    })

    // 4. 三态：loading → empty → chart
    await wrapper.setProps({ loading: true })
    expect(stub.showLoading).toHaveBeenCalled()
    await wrapper.setProps({
      loading: false,
      data: { x: [], series: [] },
    })
    expect(wrapper.find('.chart-pro-empty').exists()).toBe(true)
    await wrapper.setProps({ data: singleData })
    expect(wrapper.find('.chart-pro-empty').exists()).toBe(false)

    // 5. 容器再次 resize → 节流 trailing 到期后引擎 resize（自动恢复）
    vi.useFakeTimers()
    fireResize(wrapper.element)
    await vi.advanceTimersByTimeAsync(200)
    expect(stub.resize).toHaveBeenCalledTimes(1)
    vi.useRealTimers()

    // 6. 卸载 → 引擎销毁
    wrapper.unmount()
    expect(stub.dispose).toHaveBeenCalledTimes(1)
  })

  it('柱状图 + 折线图切换 type：预设模板随之切换', async () => {
    const wrapper = await mountChart({ type: 'bar' })
    const stub = getChartStubs()[0]
    expect(stub.setOption.mock.calls[0][0].series[0].type).toBe('bar')
    expect(stub.setOption.mock.calls[0][0].series[0].barMaxWidth).toBeDefined()
    await wrapper.setProps({ type: 'line' })
    const option = stub.setOption.mock.calls.at(-1)?.[0]
    expect(option.series[0].type).toBe('line')
    expect(option.series[0].smooth).toBe(true)
    expect(option.series[0].barMaxWidth).toBeUndefined()
    wrapper.unmount()
  })

  it('seriesOptions 注入走完整链路：按名合并且不触发 replaceMerge', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]
    await wrapper.setProps({
      seriesOptions: {
        单价: { yAxisIndex: 1 },
      },
    })
    const option = stub.setOption.mock.calls.at(-1)?.[0]
    const target = option.series.find((item: { name: string }) => item.name === '单价')
    expect(target).toMatchObject({ yAxisIndex: 1, id: 'cp-单价' })
    // 序列数量未变：普通合并（保留 legend 选中态等内部状态）
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), undefined)
    // 数据切换时 seriesOptions 仍然生效（与数据链路正交）
    await wrapper.setProps({ data: singleData })
    const nextOption = stub.setOption.mock.calls.at(-1)?.[0]
    expect(nextOption.series[0].name).toBe('营业额') // '单价' 已不在数据中
    wrapper.unmount()
  })

  it('raw 模式集成：dataset/encode 接管渲染，卸载回收不变', async () => {
    const rawConfig = {
      dataset: {
        source: [
          ['月份', '销量'],
          ['1月', 120],
          ['2月', 200],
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
    const wrapper = await mountChart({ mode: 'raw', data: undefined, config: rawConfig } as Record<string, unknown>)
    const stub = getChartStubs()[0]
    const option = stub.setOption.mock.calls[0][0]
    expect(option.dataset).toEqual(rawConfig.dataset)
    expect(option.series).toEqual(rawConfig.series)
    wrapper.unmount()
    expect(stub.dispose).toHaveBeenCalledTimes(1)
  })
})
