import type { TThemeTokens } from '../types/theme'
/** preset-atoms 纯函数测试：原子配置工厂的主题 token 接线 */
import { describe, expect, it } from 'vitest'
import dark from '../theme/dark'
import light from '../theme/light'
import { baseGrid, baseItemTooltip, baseLegend, baseTooltip, baseXAxis, baseYAxis, LEGEND_ICONS } from './preset-atoms'

const tokens: TThemeTokens = light

describe('baseGrid', () => {
  it('返回 containLabel 网格默认值', () => {
    const grid = baseGrid() as Record<string, unknown>
    expect(grid.containLabel).toBe(true)
    expect(grid.left).toBeDefined()
    expect(grid.top).toBeDefined()
  })
})

describe('baseLegend', () => {
  it('文字颜色取自主题 token', () => {
    const legend = baseLegend(tokens, 'bar') as { textStyle: { color: string }, top: number }
    expect(legend.textStyle.color).toBe(tokens.legendTextColor)
    expect(legend.top).toBeGreaterThan(0)
  })

  it('折线图：icon 为扁条形状且无描边（borderWidth 0）', () => {
    const legend = baseLegend(tokens, 'line') as {
      icon: string
      itemWidth: number
      itemStyle: { borderWidth: number, borderColor: string }
    }
    expect(legend.icon).toBe(LEGEND_ICONS.line)
    expect(legend.itemWidth).toBe(12)
    expect(legend.itemStyle.borderWidth).toBe(0)
    expect(legend.itemStyle.borderColor).toBe(tokens.legendIconBorderColor)
  })

  it('柱状图：icon 为圆角方块且不描边（尺寸跨主题一致），两种类型 icon 不同', () => {
    const legend = baseLegend(tokens, 'bar') as {
      icon: string
      itemWidth: number
      itemStyle: { borderWidth: number, borderColor: string }
    }
    expect(legend.icon).toBe(LEGEND_ICONS.bar)
    expect(legend.itemWidth).toBe(9)
    // 描边为 0：light 的白圈在白底不可见、dark 无圈，带圈渲染会让视觉尺寸随主题在 11px/9px 间跳变
    expect(legend.itemStyle.borderWidth).toBe(0)
    expect(LEGEND_ICONS.bar).not.toBe(LEGEND_ICONS.line)
    // 主题不变性：任意主题下 icon 盒子尺寸一致
    const darkLegend = baseLegend(dark, 'bar') as { itemWidth: number }
    expect(darkLegend.itemWidth).toBe(legend.itemWidth)
  })

  it('饼图/雷达图：圆形 icon，itemWidth 8，与 createSummaryLegend 的汇总图例圆点同尺寸', () => {
    for (const type of ['pie', 'radar'] as const) {
      const legend = baseLegend(tokens, type) as { icon: string, itemWidth: number }
      expect(legend.icon).toBe('circle')
      expect(legend.itemWidth).toBe(8)
    }
  })

  it('文字垂直补偿：formatter + rich 上内边距使字形与 icon 几何中心对齐，颜色继承外层（保留未选中置灰）', () => {
    const legend = baseLegend(tokens, 'bar') as {
      formatter: (name: string) => string
      textStyle: { color: string, rich: { legendText: { padding: Array<number>, color?: string } } }
    }
    expect(legend.formatter('销量')).toBe('{legendText|销量}')
    expect(legend.textStyle.rich.legendText.padding).toEqual([2, 0, 0, 0])
    expect(legend.textStyle.rich.legendText.color).toBeUndefined() // 未选中置灰依赖外层 fill 继承
  })
})

describe('baseXAxis', () => {
  it('类目轴：标签/轴线颜色取自主题 token，刻度线隐藏', () => {
    const axis = baseXAxis(tokens) as Record<string, Record<string, Record<string, unknown>>>
    expect(axis.type).toBe('category')
    expect(axis.axisLabel.color).toBe(tokens.axisLabelColor)
    expect(axis.axisLine.lineStyle.color).toBe(tokens.axisLineColor)
    expect(axis.nameTextStyle.color).toBe(tokens.axisNameColor)
    expect(axis.axisTick.show).toBe(false)
  })
})

describe('baseYAxis', () => {
  it('数值轴：分隔线为虚线且颜色取自主题 token，轴线隐藏但保留主题轴线色（打开即生效）', () => {
    const axis = baseYAxis(tokens) as Record<string, Record<string, Record<string, unknown>>>
    expect(axis.type).toBe('value')
    expect(axis.splitLine.lineStyle.color).toBe(tokens.splitLineColor)
    expect(axis.splitLine.lineStyle.type).toBe('dashed')
    expect(axis.axisLine.show).toBe(false)
    expect(axis.axisLine.lineStyle.color).toBe(tokens.axisLineColor)
    expect(axis.axisLabel.color).toBe(tokens.axisLabelColor)
    expect(axis.nameTextStyle.color).toBe(tokens.axisNameColor)
  })
})

describe('baseTooltip', () => {
  it('柱状图使用 shadow 指示器，背景/文字色取自主题 token', () => {
    const tooltip = baseTooltip(tokens, 'shadow') as Record<string, Record<string, unknown>>
    expect(tooltip.trigger).toBe('axis')
    expect(tooltip.axisPointer.type).toBe('shadow')
    expect(tooltip.backgroundColor).toBe(tokens.tooltipBgColor)
    expect(tooltip.textStyle.color).toBe(tokens.tooltipTextColor)
  })

  it('折线图使用 line 指示器', () => {
    const tooltip = baseTooltip(tokens, 'line') as Record<string, Record<string, unknown>>
    expect(tooltip.axisPointer.type).toBe('line')
  })

  it('extraCssText 走主题 token：light 带阴影（对齐旧包），dark 为空（新设计不加）', () => {
    expect((baseTooltip(light, 'shadow') as Record<string, unknown>).extraCssText).toBe(light.tooltipExtraCssText)
    expect((baseTooltip(dark, 'shadow') as Record<string, unknown>).extraCssText).toBe('')
    expect((baseItemTooltip(light) as Record<string, unknown>).extraCssText).toBe(light.tooltipExtraCssText)
    expect((baseItemTooltip(dark) as Record<string, unknown>).extraCssText).toBe('')
  })

  it('默认携带按序列类型渲染 marker 的 formatter（业务可经 config 覆盖）', () => {
    const tooltip = baseTooltip(tokens, 'shadow') as { formatter: (params: unknown) => string }
    expect(typeof tooltip.formatter).toBe('function')
    const html = tooltip.formatter([
      {
        name: '周一',
        seriesName: '接入',
        seriesType: 'bar',
        color: '#3370FF',
        value: 1,
      },
    ])!
    expect(html).toContain('接入:')
    expect(html).toContain('width:8px')
  })
})
