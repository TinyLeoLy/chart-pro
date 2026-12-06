import { GaugeChart, HeatmapChart, PieChart, RadarChart, TreemapChart } from 'echarts/charts'
import { DatasetComponent, GraphicComponent, RadarComponent, TransformComponent, VisualMapComponent } from 'echarts/components'
import * as echartsCore from 'echarts/core'
/**
 * echarts 按需注册清单契约测试。
 * raw 模式（mode="raw"）开放了 dataset/encode 渲染路径，注册清单必须覆盖其组件依赖；
 * 新增图表类型时在此同步扩充断言（对「注册清单完整性」的护栏）。
 *
 * 注意：setup.ts 的 beforeEach 会 vi.clearAllMocks()，而注册有模块级幂等标记，
 * 因此全部断言收敛在单个用例内（首次注册后的 calls 快照上）。
 */
import { describe, expect, it, vi } from 'vitest'
import { ensureEChartsRegistered, registerECharts } from './echarts-setup'

describe('ensureEChartsRegistered 注册清单', () => {
  it('包含各图表类型与 raw 模式（dataset/visualMap/transform/graphic）的渲染依赖', () => {
    ensureEChartsRegistered()
    // use 以单数组参数调用：calls = [[components]]，取 calls[0][0] 即组件清单
    const registered = vi.mocked(echartsCore.use).mock.calls[0]?.[0] ?? []
    expect(registered).toContain(DatasetComponent)
    expect(registered).toContain(VisualMapComponent)
    expect(registered).toContain(TransformComponent)
    expect(registered).toContain(GraphicComponent)
    expect(registered).toContain(PieChart)
    expect(registered).toContain(RadarChart)
    expect(registered).toContain(HeatmapChart)
    expect(registered).toContain(TreemapChart)
    expect(registered).toContain(RadarComponent)

    // registerECharts：包内清单（calls[0]）在前，业务模块单独注册（calls[1]），不与包内清单混在一起
    registerECharts([GaugeChart])
    const calls = vi.mocked(echartsCore.use).mock.calls
    expect(calls[0]?.[0]).toContain(PieChart)
    expect(calls[1]?.[0]).toEqual([GaugeChart])
  })
})
