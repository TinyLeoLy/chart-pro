import type { TThemeTokens } from '../types/theme'
/** preset 纯函数测试：图表类型预设工厂（bar/line） */
import { describe, expect, it } from 'vitest'
import light from '../theme/light'
import { getPreset } from './preset'
import { LEGEND_ICONS } from './preset-atoms'

const tokens: TThemeTokens = light

describe('getPreset', () => {
  it('bar 预设：调色板/网格/图例/双轴/tooltip 齐备，seriesTemplate 为柱状模板', () => {
    const preset = getPreset('bar', tokens)
    expect(preset.base.color).toEqual(tokens.palette)
    expect(preset.base.grid).toBeDefined()
    expect(preset.base.legend).toBeDefined()
    expect(preset.base.xAxis).toHaveLength(1)
    expect(preset.base.yAxis).toHaveLength(1)
    expect(preset.base.tooltip).toBeDefined()
    expect(preset.seriesTemplate.type).toBe('bar')
    expect((preset.seriesTemplate as Record<string, unknown>).barMaxWidth).toBeDefined()
  })

  it('line 预设：seriesTemplate 为折线模板（smooth/圆形标记）', () => {
    const preset = getPreset('line', tokens)
    const template = preset.seriesTemplate as Record<string, unknown>
    expect(template.type).toBe('line')
    expect(template.smooth).toBe(true)
    expect(template.symbol).toBe('circle')
    expect(preset.base.color).toEqual(tokens.palette)
  })

  it('图例 icon 按类型区分：bar → 圆角方块带描边，line → 扁条无描边', () => {
    const barLegend = getPreset('bar', tokens).base.legend as {
      icon: string
      itemStyle: { borderWidth: number }
    }
    const lineLegend = getPreset('line', tokens).base.legend as {
      icon: string
      itemStyle: { borderWidth: number }
    }
    expect(barLegend.icon).toBe(LEGEND_ICONS.bar)
    expect(lineLegend.icon).toBe(LEGEND_ICONS.line)
    expect(barLegend.itemStyle.borderWidth).toBe(0)
    expect(lineLegend.itemStyle.borderWidth).toBe(0)
  })

  it('tooltip 均携带默认 formatter（marker 按序列类型渲染）', () => {
    const barTooltip = getPreset('bar', tokens).base.tooltip as { formatter?: unknown }
    const lineTooltip = getPreset('line', tokens).base.tooltip as { formatter?: unknown }
    expect(typeof barTooltip.formatter).toBe('function')
    expect(typeof lineTooltip.formatter).toBe('function')
  })

  it('每次调用返回全新对象（预设可被安全合并，无单例污染）', () => {
    const a = getPreset('bar', tokens)
    const b = getPreset('bar', tokens)
    expect(a).not.toBe(b)
    expect(a.base).not.toBe(b.base)
    expect(a.seriesTemplate).not.toBe(b.seriesTemplate)
  })
})
