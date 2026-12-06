/** center-label 中心总量构造器测试：产出饼图中心 label 配置块 */
import { describe, expect, it } from 'vitest'
import { createCenterTotalLabel } from './center-label'

describe('createCenterTotalLabel', () => {
  it('产出饼图中心 label 配置块（show / position: center）', () => {
    const label = createCenterTotalLabel({ total: 1239, labelName: '接入总量(条)' })
    expect(label.show).toBe(true)
    expect(label.position).toBe('center')
    expect(typeof label.formatter).toBe('function')
  })

  it('formatter 输出两行富文本：说明行 + 千分位总量行', () => {
    const label = createCenterTotalLabel({ total: 1239, labelName: '接入总量(条)' })
    const markup = label.formatter()
    expect(markup).toContain('{label|接入总量(条)}')
    expect(markup).toContain('{total|1,239}')
  })

  it('rich 样式透传颜色与字号（主标题 / 说明各自独立）', () => {
    const label = createCenterTotalLabel({
      total: 1,
      color: '#4E5969',
      totalFontSize: 24,
      labelFontSize: 14,
    })
    expect(label.rich.total.fontSize).toBe(24)
    expect(label.rich.total.fontWeight).toBe(600)
    expect(label.rich.total.color).toBe('#4E5969')
    expect(label.rich.label.fontSize).toBe(14)
    expect(label.rich.label.color).toBe('#4E5969')
  })

  it('自定义总量格式化（formatTotal 逃生口）', () => {
    const label = createCenterTotalLabel({
      total: 1239,
      formatTotal: value => `${value.toLocaleString()} 条`,
    })
    expect(label.formatter()).toContain('{total|1,239 条}')
  })

  it('labelName 缺省为空串：说明行保留占位（维持两行结构不塌陷）', () => {
    const label = createCenterTotalLabel({ total: 5 })
    expect(label.formatter()).toContain('{label|}')
  })
})
