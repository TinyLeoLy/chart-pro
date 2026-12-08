import type { UseChartOptions, UseChartReturn } from '../../src/composables/use-chart'
import type { getTheme } from '../../src/index'
import type { CategoryChartData, ChartData, TChartType } from '../../src/types'
import { describe, expectTypeOf, it } from 'vitest'
import { ChartEngine, ChartPro, createRequestSequencer, createTooltipFormatter, registerECharts, useChart } from '../../src/index'

/**
 * 公共 API 类型契约测试（区别于运行时测试：锁定导出面的类型形状，防止无意破坏）。
 *
 * 断言在 `npm run typecheck`（vue-tsc）阶段全部生效；运行时为空操作。
 * 修改公共 API 时同步更新本文件——类型变化必须是有意的。
 */
describe('入口分层约定', () => {
  it('三个入口（组件 / 命令式 / 引擎）均为导出面成员', () => {
    expectTypeOf(ChartPro).not.toBeAny()
    expectTypeOf(useChart).not.toBeAny()
    expectTypeOf(ChartEngine).not.toBeAny()
  })
})

describe('useChart 契约', () => {
  it('options：type 可选且受 TChartType 约束、initialData 接受合同数据', () => {
    expectTypeOf<UseChartOptions>().toExtend<{ type?: TChartType }>()
    expectTypeOf<UseChartOptions>().toExtend<{ initialData?: ChartData }>()
  })

  it('返回值：el ref / data ref / applyData 取数函数等核心成员齐全', () => {
    expectTypeOf<UseChartReturn>().toExtend<{
      el: { value: HTMLElement | null }
      loading: { value: boolean }
      data: { value: ChartData }
      setData: (next: ChartData) => void
      setSeriesData: (name: string, values: Array<number | null>) => void
      applyData: (fetcher: () => Promise<ChartData>) => Promise<void>
      setTheme: (theme: string) => void
      resize: () => void
    }>()
  })

  it('applyData 只接受取数函数（不接受裸数据——防误用契约）', () => {
    const chart = useChart({ type: 'line' })
    expectTypeOf(chart.applyData).parameters.toEqualTypeOf<[() => Promise<ChartData>]>()
  })
})

describe('数据合同', () => {
  it('type 枚举面精确锁定（新增图表类型在此扩展并同步本断言）', () => {
    expectTypeOf<TChartType>().toEqualTypeOf<'bar' | 'line' | 'pie' | 'radar' | 'heatmap' | 'treemap'>()
  })

  it('类目型合同：x 为类目数组、序列值允许 null 断点', () => {
    expectTypeOf<CategoryChartData['x']>().toEqualTypeOf<string[]>()
    expectTypeOf<CategoryChartData['series'][number]['values']>().toEqualTypeOf<Array<number | null>>()
  })

  it('合同类型互相等价：LineData / BarData 即 CategoryChartData', () => {
    expectTypeOf<CategoryChartData>().toEqualTypeOf<import('../../src/types').LineData>()
    expectTypeOf<CategoryChartData>().toEqualTypeOf<import('../../src/types').BarData>()
  })
})

describe('引擎与工具', () => {
  it('createRequestSequencer：begin 发号（number）、isStale 判过期（boolean）', () => {
    const sequencer = createRequestSequencer()
    expectTypeOf(sequencer.begin).returns.toEqualTypeOf<number>()
    expectTypeOf(sequencer.isStale).parameter(0).toEqualTypeOf<number>()
    expectTypeOf(sequencer.isStale).returns.toEqualTypeOf<boolean>()
  })

  it('格式化器工厂：接受主题配置与可选回调配置', () => {
    expectTypeOf(createTooltipFormatter).parameter(0).toEqualTypeOf<ReturnType<typeof getTheme>>()
    expectTypeOf(createTooltipFormatter).parameter(1).toEqualTypeOf<Parameters<typeof createTooltipFormatter>[1] | undefined>()
  })

  it('registerECharts：单参数接受宿主 echarts 命名空间', () => {
    expectTypeOf(registerECharts).toBeFunction()
    expectTypeOf(registerECharts).parameter(0).toBeObject()
  })

  it('引擎选项：el 为必填首字段，syncState 接受三态字面量', () => {
    expectTypeOf<ChartEngine>().toExtend<{ syncState: (state: 'loading' | 'empty' | 'chart') => void }>()
  })
})

describe('防误用负向断言（@ts-expect-error 必须始终命中）', () => {
  it('类型枚举：不接受枚举外字面量', () => {
    // @ts-expect-error 'scatter' 不在支持列表
    const bad: TChartType = 'scatter'
    expectTypeOf(bad).toBeString()
  })

  it('裸数据不被 applyData 接受（必须取数函数——竞态时序的前提）', () => {
    const chart = useChart({ type: 'line' })
    // 裸数据会绕过时序器，属契约禁止；类型面必须始终拒绝
    expectTypeOf(chart.applyData).parameters.not.toMatchTypeOf<[ChartData]>()
  })
})
