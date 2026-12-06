/** summary-legend 清单式图例构造器测试：纵向图例 + 富文本三列（名称 / 数值 / 占比） */
import { describe, expect, it } from 'vitest'
import light from '../theme/light'
import { createSummaryLegend } from './summary-legend'

const tokens = light
const slices = [
  { name: '直接访问', value: 310 },
  { name: '邮件营销', value: 274 },
  { name: '搜索引擎', value: 420 },
]

describe('createSummaryLegend', () => {
  it('产出纵向图例配置块（默认右侧垂直居中 / 圆点图标 / 三列 rich）', () => {
    const legend = createSummaryLegend(tokens, slices)
    expect(legend.orient).toBe('vertical')
    expect(legend.right).toBe(16)
    expect(legend.top).toBe('middle')
    expect(legend.icon).toBe('circle')
    expect(legend.textStyle.rich).toHaveProperty('name')
    expect(legend.textStyle.rich).toHaveProperty('value')
    expect(legend.textStyle.rich).toHaveProperty('percent')
  })

  it('formatter 按名称查行：千分位数值 + 两位占比', () => {
    const legend = createSummaryLegend(tokens, slices)
    const markup = legend.formatter('直接访问')
    expect(markup).toContain('{name|直接访问}')
    expect(markup).toContain('{value|310}')
    // 310 / (310+274+420) = 30.88%
    expect(markup).toContain('{percent|30.88 %}')
  })

  it('未知名称原样返回（不抛错）', () => {
    const legend = createSummaryLegend(tokens, slices)
    expect(legend.formatter('不存在')).toBe('不存在')
  })

  it('null 值按 0 展示，占比按 0 计算', () => {
    const legend = createSummaryLegend(tokens, [
      { name: 'a', value: null },
    ])
    const markup = legend.formatter('a')
    expect(markup).toContain('{value|0}')
    expect(markup).toContain('0.00 %')
  })

  it('rich 列宽与颜色透传主题 token（三列各自独立）', () => {
    const legend = createSummaryLegend(tokens, slices, {
      columns: { name: 96, value: 64, percent: 60 },
    })
    expect(legend.textStyle.color).toBe(tokens.legendTextColor)
    expect(legend.textStyle.rich.name.width).toBe(96)
    expect(legend.textStyle.rich.value.width).toBe(64)
    expect(legend.textStyle.rich.percent.width).toBe(60)
  })

  it('自定义位置（right / top）透传', () => {
    const legend = createSummaryLegend(tokens, slices, { right: 24, top: 'top' })
    expect(legend.right).toBe(24)
    expect(legend.top).toBe('top')
  })
})
