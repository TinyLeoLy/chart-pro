import type { ChartEngine } from '../core/chart-engine'
import type { CategoryChartData } from '../types/chart-data'
import { mount } from '@vue/test-utils'
/**
 * ChartPro 组件行为契约测试（props 输入 → option 输出 / 状态 / 事件透传 / 开发警告）。
 * echarts 已 mock，断言桩实例收到的 setOption 参数与 DOM 状态，不测试 Canvas 渲染。
 */
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { fireResize, getChartStubs } from '../../tests/helpers'
import { CHART_EVENTS } from '../types/chart-option'
import ChartPro from './ChartPro.vue'

const data: CategoryChartData = {
  x: ['1月', '2月', '3月'],
  series: [
    {
      name: '接入',
      values: [10, 20, 30],
    },
    {
      name: '发布',
      values: [5, 8, 12],
    },
  ],
}

/** 挂载组件并模拟 RO 首帧回调，完成懒初始化 */
async function mountChart(props: Record<string, unknown> = {}) {
  const wrapper = mount(ChartPro, {
    props: { type: 'bar', data, ...props },
  })
  await nextTick()
  fireResize(wrapper.element)
  await nextTick()
  return wrapper
}

describe('chartPro 渲染契约', () => {
  it('props → option：数据格式映射为完整 option，注入主题调色板', async () => {
    const wrapper = await mountChart()
    const option = getChartStubs()[0].setOption.mock.calls[0][0]
    expect(option.xAxis[0].data).toEqual(data.x)
    expect(option.series).toHaveLength(2)
    expect(option.series[0]).toMatchObject({
      id: 'cp-接入',
      name: '接入',
      type: 'bar',
      data: [10, 20, 30],
    })
    expect(Array.isArray(option.color)).toBe(true)
    wrapper.unmount()
  })

  it('type 为 line 时序列类型与模板来自折线预设', async () => {
    const wrapper = await mountChart({ type: 'line' })
    const option = getChartStubs()[0].setOption.mock.calls[0][0]
    expect(option.series[0].type).toBe('line')
    expect(option.series[0].smooth).toBe(true)
    wrapper.unmount()
  })

  it('config 直通覆盖默认值（yAxis 对象简写按位置合并进预设，其余组件原样透传）', async () => {
    const wrapper = await mountChart({
      config: {
        legend: { top: 66 },
        yAxis: { name: '（辆）' },
      },
    })
    const option = getChartStubs()[0].setOption.mock.calls[0][0]
    expect(option.legend.top).toBe(66)
    // 轴名生效且预设默认值保留（对象简写 = echarts 单轴归一化写法，不摧毁预设）
    expect(option.yAxis[0].name).toBe('（辆）')
    expect(option.yAxis[0].type).toBe('value')
    expect(option.yAxis[0].splitLine.lineStyle.type).toBe('dashed')
    wrapper.unmount()
  })

  it('data prop 替换后自动重新渲染；series 收缩时自动 replaceMerge', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]
    await wrapper.setProps({
      data: {
        x: ['a'],
        series: [
          {
            name: '营业额',
            values: [9],
          },
        ],
      },
    })
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), {
      replaceMerge: ['series'],
    })
    const option = stub.setOption.mock.calls.at(-1)![0]
    expect(option.series[0].name).toBe('营业额')
    wrapper.unmount()
  })

  it('theme 切换：option 重建为 dark 配色', async () => {
    const wrapper = await mountChart()
    const lightColor = getChartStubs()[0].setOption.mock.calls[0][0].color
    await wrapper.setProps({ theme: 'dark' })
    const darkColor = getChartStubs()[0].setOption.mock.calls.at(-1)![0].color
    expect(darkColor).not.toEqual(lightColor)
    wrapper.unmount()
  })
})

describe('chartPro 三态', () => {
  it('loading prop 驱动 showLoading / hideLoading', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]
    await wrapper.setProps({ loading: true })
    expect(stub.showLoading).toHaveBeenCalled()
    await wrapper.setProps({ loading: false })
    expect(stub.hideLoading).toHaveBeenCalled()
    wrapper.unmount()
  })

  it('数据为空时展示空态遮罩（默认文案），数据恢复后遮罩移除', async () => {
    const wrapper = await mountChart()
    await wrapper.setProps({
      data: { x: [], series: [] },
    })
    expect(wrapper.find('.chart-pro-empty').text()).toBe('暂无数据')
    await wrapper.setProps({ data })
    expect(wrapper.find('.chart-pro-empty').exists()).toBe(false)
    wrapper.unmount()
  })

  it('emptyText 自定义空态文案', async () => {
    const wrapper = await mountChart({ emptyText: '查询无结果' })
    await wrapper.setProps({
      data: { x: [], series: [] },
    })
    expect(wrapper.find('.chart-pro-empty').text()).toBe('查询无结果')
    wrapper.unmount()
  })
})

describe('chartPro 事件与实例', () => {
  it('echarts 事件透传：CHART_EVENTS 全量订阅，click 回调 emit 到业务', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]
    const boundEvents = stub.on.mock.calls.map(call => call[0])
    CHART_EVENTS.forEach(event => expect(boundEvents).toContain(event))
    const clickHandler = stub.on.mock.calls.find(call => call[0] === 'click')?.[1] as (p: unknown) => void
    clickHandler({ seriesName: '接入' })
    expect(wrapper.emitted('click')).toHaveLength(1)
    wrapper.unmount()
  })

  it('ready 事件携带引擎实例；getInstance 暴露引擎', async () => {
    const wrapper = await mountChart()
    const ready = wrapper.emitted('ready') as unknown as Array<Array<ChartEngine>> | undefined
    expect(ready).toHaveLength(1)
    expect(ready![0][0].isInited).toBe(true)
    expect((wrapper.vm as unknown as { getInstance: () => ChartEngine }).getInstance().isInited).toBe(true)
    wrapper.unmount()
  })

  it('resize() 暴露手动尺寸同步', async () => {
    const wrapper = await mountChart();
    (wrapper.vm as unknown as { resize: () => void }).resize()
    expect(getChartStubs()[0].resize).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('动作方法经 ref 暴露：按序列寻址键换算 seriesIndex 后派发', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]
    const vm = wrapper.vm as unknown as {
      select: (t: { series: string, dataIndex: number }) => void
      showTip: (t: { series: string, dataIndex: number }) => void
      hideTip: () => void
      highlight: (t: { seriesIndex: number, dataIndex: number }) => void
      downplay: () => void
      unselect: () => void
      dispatchAction: (p: { type: string, [key: string]: unknown }) => void
    }
    // 数据第二个序列「发布」→ seriesIndex 1
    vm.select({ series: '发布', dataIndex: 1 })
    expect(stub.dispatchAction).toHaveBeenLastCalledWith({ type: 'select', seriesIndex: 1, dataIndex: 1 }, undefined)
    vm.unselect()
    expect(stub.dispatchAction).toHaveBeenLastCalledWith({ type: 'unselect' }, undefined)
    vm.highlight({ seriesIndex: 0, dataIndex: 2 })
    expect(stub.dispatchAction).toHaveBeenLastCalledWith({ type: 'highlight', seriesIndex: 0, dataIndex: 2 }, undefined)
    vm.downplay()
    expect(stub.dispatchAction).toHaveBeenLastCalledWith({ type: 'downplay' }, undefined)
    vm.showTip({ series: '接入', dataIndex: 0 })
    expect(stub.dispatchAction).toHaveBeenLastCalledWith({ type: 'showTip', seriesIndex: 0, dataIndex: 0 }, undefined)
    vm.hideTip()
    expect(stub.dispatchAction).toHaveBeenLastCalledWith({ type: 'hideTip' }, undefined)
    vm.dispatchAction({ type: 'legendToggleSelect', name: '接入' })
    expect(stub.dispatchAction).toHaveBeenLastCalledWith({ type: 'legendToggleSelect', name: '接入' }, undefined)
    wrapper.unmount()
  })

  it('图表未初始化（autoFit 懒 init 尚未触发）时调用动作方法不报错', () => {
    const wrapper = mount(ChartPro, {
      props: { type: 'bar', data },
    })
    const vm = wrapper.vm as unknown as { select: (t: { series: string }) => void }
    expect(() => vm.select({ series: '接入' })).not.toThrow()
    wrapper.unmount()
  })

  it('group prop：创建期加入联动分组，运行期切换 / 置空退出', async () => {
    const wrapper = await mountChart({ group: 'trend' })
    const stub = getChartStubs()[0]
    expect(stub.group).toBe('trend')
    await wrapper.setProps({ group: 'other' })
    expect(stub.group).toBe('other')
    await wrapper.setProps({ group: undefined })
    expect(stub.group).toBe('')
    wrapper.unmount()
  })

  it('卸载时自动 dispose', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]
    wrapper.unmount()
    expect(stub.dispose).toHaveBeenCalledTimes(1)
  })
})

describe('chartPro 边界警告（仅开发期）', () => {
  it('contract 模式缺失 data 时触发边界警告，组件不崩溃也不渲染', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(ChartPro, {
      props: { type: 'bar' },
    })
    expect(warn.mock.calls.some(call => String(call[0]).includes('必须传入 data'))).toBe(true)
    // autoFit 懒初始化：无 RO 回调则无引擎；option/三态链路安全早退
    expect(getChartStubs()).toHaveLength(0)
    wrapper.unmount()
    warn.mockRestore()
  })

  it('data 序列重名时给出可定位的数据格式警告', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(ChartPro, {
      props: {
        type: 'bar',
        data: {
          x: ['a'],
          series: [
            {
              name: 'dup',
              values: [1],
            },
            {
              name: 'dup',
              values: [2],
            },
          ],
        },
      },
    })
    await nextTick()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('重复'))
    warn.mockRestore()
    wrapper.unmount()
  })
})

describe('chartPro 自适应开关', () => {
  it('autoFit: false 时无需 RO 回调，挂载即渲染', async () => {
    const wrapper = mount(ChartPro, {
      props: { type: 'bar', data, autoFit: false },
    })
    await nextTick()
    await nextTick()
    expect(getChartStubs()[0].setOption).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
})

describe('chartPro · seriesOptions（序列级原生配置）', () => {
  it('按名注入到生成的序列：变更触发重渲染', async () => {
    const wrapper = await mountChart()
    const stub = getChartStubs()[0]
    await wrapper.setProps({
      seriesOptions: {
        接入: { stack: 'total', yAxisIndex: 1 },
      },
    })
    const option = stub.setOption.mock.calls.at(-1)![0]
    const target = option.series.find((item: { name: string }) => item.name === '接入')
    expect(target).toMatchObject({ stack: 'total', yAxisIndex: 1, id: 'cp-接入' })
    // 序列数量未变：不触发 replaceMerge（普通合并，保留内部状态）
    expect(stub.setOption).toHaveBeenLastCalledWith(expect.anything(), undefined)
    wrapper.unmount()
  })

  it('数据声明 key 后按 key 注入（name 仅为展示），id 随寻址键生成', async () => {
    const keyedData: CategoryChartData = {
      x: ['1月', '2月'],
      series: [
        {
          key: 'event',
          name: '事件数量',
          values: [10, 20],
        },
      ],
    }
    const wrapper = mount(ChartPro, {
      props: {
        type: 'bar',
        data: keyedData,
        seriesOptions: {
          event: { stack: 'total' },
        },
      },
    })
    await nextTick()
    fireResize(wrapper.element)
    await nextTick()
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)![0]
    expect(option.series[0]).toMatchObject({ id: 'cp-event', name: '事件数量', stack: 'total' })
    wrapper.unmount()
  })

  it('未匹配的序列名开发期警告且不影响渲染', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = await mountChart({
      seriesOptions: {
        不存在: { stack: 'x' },
      },
    })
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('不存在'))
    const option = getChartStubs()[0].setOption.mock.calls.at(-1)![0]
    expect(option.series).toHaveLength(2)
    warn.mockRestore()
    wrapper.unmount()
  })
})

describe('chartPro · raw 模式（专家接管）', () => {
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

  /** 挂载 raw 模式组件（无 data） */
  const mountRaw = async (props: Record<string, unknown> = {}) => {
    const wrapper = mount(ChartPro, {
      props: {
        type: 'bar',
        mode: 'raw',
        config: rawConfig,
        ...props,
      },
    })
    await nextTick()
    fireResize(wrapper.element)
    await nextTick()
    return wrapper
  }

  it('无 data 可正常渲染：config 即 option 本体，预设打底', async () => {
    const wrapper = await mountRaw()
    const option = getChartStubs()[0].setOption.mock.calls[0][0]
    expect(option.dataset).toEqual(rawConfig.dataset)
    expect(option.series).toEqual(rawConfig.series)
    expect(option.grid).toBeDefined()
    wrapper.unmount()
  })

  it('loading 仍生效；卸载仍 dispose', async () => {
    const wrapper = await mountRaw()
    const stub = getChartStubs()[0]
    await wrapper.setProps({ loading: true })
    expect(stub.showLoading).toHaveBeenCalled()
    wrapper.unmount()
    expect(stub.dispose).toHaveBeenCalledTimes(1)
  })

  it('传入空 data 时空态遮罩照常判定', async () => {
    const wrapper = await mountRaw({
      data: { x: [], series: [] },
    })
    expect(wrapper.find('.chart-pro-empty').exists()).toBe(true)
    wrapper.unmount()
  })

  it('contract 模式的数据格式校验在 raw 模式下跳过', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = await mountRaw()
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
    wrapper.unmount()
  })
})
