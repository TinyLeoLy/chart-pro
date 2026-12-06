import { describe, expect, it } from 'vitest'
import { evalChartProps } from '../../docs/.vitepress/theme/utils/eval-chart-props'

/** 演练场 props 解析：语法错 / 数据校验错 / 白名单过滤（ChartPlayground 的核心纯逻辑） */
describe('evalChartProps', () => {
  it('合法对象：返回 ok 且透传白名单 props', () => {
    const result = evalChartProps(`{
   type: 'bar',
   data: { x: ['1月'], series: [{ name: '销售额', values: [120] }] },
   config: { yAxis: { name: '（万元）' } },
  }`)
    expect(result.status).toBe('ok')
    expect(result.props).toEqual({
      type: 'bar',
      data: {
        x: ['1月'],
        series: [
          {
            name: '销售额',
            values: [120],
          },
        ],
      },
      config: {
        yAxis: { name: '（万元）' },
      },
    })
  })

  it('语法错误：返回 syntax-error 与错误信息', () => {
    const result = evalChartProps(`{ type: 'bar', data: {`)
    expect(result.status).toBe('syntax-error')
    expect(result.message).toBeTruthy()
  })

  it('非对象结果：返回 syntax-error', () => {
    expect(evalChartProps('123').status).toBe('syntax-error')
    expect(evalChartProps(`['array']`).status).toBe('syntax-error')
  })

  it('数据不符合数据格式：返回 invalid-data 与 reason', () => {
    const result = evalChartProps(`{
   type: 'bar',
   data: { x: '不是数组', series: [] },
  }`)
    expect(result.status).toBe('invalid-data')
    expect(result.message).toContain('data.x')
  })

  it('函数值可用、白名单外的键被忽略', () => {
    const result = evalChartProps(`{
   type: 'bar',
   data: { x: ['1月'], series: [{ name: '销售额', key: 'sales', values: [1] }] },
   seriesOptions: { sales: { itemStyle: { color: ({ dataIndex }) => (dataIndex === 0 ? 'red' : undefined) } } },
   evilKey: '不应透传',
  }`) as { status: string, props: Record<string, unknown> }
    expect(result.status).toBe('ok')
    expect(result.props.evilKey).toBeUndefined()
    expect(result.props.seriesOptions).toBeTruthy()
    // 函数值原样保留（itemStyle 回调）
    const so = result.props.seriesOptions as { sales: { itemStyle: { color: unknown } } }
    expect(typeof so.sales.itemStyle.color).toBe('function')
  })
})
