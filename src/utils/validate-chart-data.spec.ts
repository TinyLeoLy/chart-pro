/** validate-chart-data 边界校验测试：仅在系统边界（组件 props）做数据形状校验 */
import { describe, expect, it } from 'vitest'
import { validateCategoryChartData, validateChartData } from './validate-chart-data'

describe('validateCategoryChartData', () => {
  it('合法数据通过校验', () => {
    const result = validateCategoryChartData({
      x: ['周一', '周二'],
      series: [
        {
          name: '销量',
          values: [1, null],
        },
      ],
    })
    expect(result.valid).toBe(true)
    expect(result.reason).toBe('')
  })

  it('非对象数据不通过', () => {
    expect(validateCategoryChartData(null).reason).toContain('对象')
    expect(validateCategoryChartData('str').valid).toBe(false)
  })

  it('x 不是字符串数组不通过', () => {
    const result = validateCategoryChartData({
      x: [1, 2],
      series: [],
    })
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('x')
  })

  it('series 不是数组不通过', () => {
    const result = validateCategoryChartData({ x: [], series: {} })
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('series')
  })

  it('序列项不是对象不通过', () => {
    const result = validateCategoryChartData({
      x: [],
      series: ['bad'],
    })
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('序列')
  })

  it('序列 name 缺失或为空串不通过', () => {
    const missing = validateCategoryChartData({
      x: [],
      series: [
        {
          values: [1],
        },
      ],
    })
    expect(missing.valid).toBe(false)
    expect(missing.reason).toContain('name')
    const empty = validateCategoryChartData({
      x: [],
      series: [
        {
          name: '',
          values: [1],
        },
      ],
    })
    expect(empty.valid).toBe(false)
  })

  it('序列 values 不是数组不通过', () => {
    const result = validateCategoryChartData({
      x: [],
      series: [
        { name: 'a', values: 'no' },
      ],
    })
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('values')
  })

  it('values 含非法元素（非 number/null）不通过', () => {
    const result = validateCategoryChartData({
      x: [],
      series: [
        {
          name: 'a',
          values: [1, 'x'],
        },
      ],
    })
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('number')
  })

  it('序列名重复不通过（name 是 series 稳定 id 的依据）', () => {
    const result = validateCategoryChartData({
      x: [],
      series: [
        {
          name: 'a',
          values: [1],
        },
        {
          name: 'a',
          values: [2],
        },
      ],
    })
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('重复')
  })

  it('key 非字符串或空串不通过', () => {
    expect(
      validateCategoryChartData({
        x: [],
        series: [
          {
            name: 'a',
            key: '',
            values: [1],
          },
        ],
      }).reason,
    ).toContain('key')
    expect(
      validateCategoryChartData({
        x: [],
        series: [
          {
            name: 'a',
            key: 42,
            values: [1],
          },
        ],
      }).valid,
    ).toBe(false)
  })

  it('寻址键（key ?? name）重复不通过：key 与另一序列的 name 撞车也拒绝', () => {
    const result = validateCategoryChartData({
      x: [],
      series: [
        {
          name: 'x',
          key: 'a',
          values: [1],
        },
        {
          name: 'a',
          values: [2],
        },
      ],
    })
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('重复')
  })

  it('key 消歧后 name 允许重名（key 唯一即可）', () => {
    const result = validateCategoryChartData({
      x: [],
      series: [
        {
          name: '同名',
          key: 'first',
          values: [1],
        },
        {
          name: '同名',
          key: 'second',
          values: [2],
        },
      ],
    })
    expect(result.valid).toBe(true)
  })
})

describe('validateChartData（按类型分发）', () => {
  it('pie：扇区形状校验', () => {
    expect(validateChartData({
      series: [
        {
          name: '来源',
          data: [
            { name: 'x', value: 1 },
          ],
        },
      ],
    }, 'pie').valid).toBe(true)
    const bad = validateChartData({
      series: [
        {
          name: '来源',
          data: [
            { name: '', value: 1 },
          ],
        },
      ],
    }, 'pie')
    expect(bad.valid).toBe(false)
    expect(bad.reason).toContain('name')
  })

  it('radar：indicator 与序列 values 校验', () => {
    expect(
      validateChartData({
        indicators: [
          { name: '销售', max: 100 },
        ],
        series: [
          {
            name: 'a',
            values: [1],
          },
        ],
      }, 'radar').valid,
    ).toBe(true)
    const bad = validateChartData({
      indicators: [{}],
      series: [
        {
          name: 'a',
          values: [1],
        },
      ],
    }, 'radar')
    expect(bad.valid).toBe(false)
  })

  it('heatmap：类目与三元组校验', () => {
    expect(validateChartData({
      x: ['1日'],
      y: ['上午'],
      series: [
        {
          name: 'a',
          data: [
            [0, 0, 1],
          ],
        },
      ],
    }, 'heatmap').valid).toBe(true)
    const bad = validateChartData({
      x: ['1日'],
      y: ['上午'],
      series: [
        {
          name: 'a',
          data: [
            [0, 0],
          ],
        },
      ],
    }, 'heatmap')
    expect(bad.valid).toBe(false)
    expect(bad.reason).toContain('三元组')
  })

  it('treemap：节点递归校验', () => {
    expect(
      validateChartData(
        {
          series: [
            {
              name: '库存',
              data: [
                {
                  name: 'A',
                  value: 10,
                  children: [
                    { name: 'A1', value: 6 },
                  ],
                },
              ],
            },
          ],
        },
        'treemap',
      ).valid,
    ).toBe(true)
    const bad = validateChartData({
      series: [
        {
          name: '库存',
          data: [
            {
              children: [
                { name: 'A1' },
              ],
            },
          ],
        },
      ],
    }, 'treemap')
    expect(bad.valid).toBe(false)
  })

  it('类目型走既有校验（bar/line）', () => {
    expect(validateChartData({
      x: ['a'],
      series: [
        {
          name: 'a',
          values: [1],
        },
      ],
    }, 'bar').valid).toBe(true)
    expect(validateChartData({ x: [], series: [] }, 'line').valid).toBe(true)
  })
})

describe('validateChartData · 负路径补全（各校验器的非法分支）', () => {
  it('pie：data 非数组 / 扇区非对象 / 扇区 value 非数值', () => {
    expect(validateChartData({
      series: [
        { name: 'a', data: 'no' },
      ],
    }, 'pie').valid).toBe(false)
    expect(validateChartData({
      series: [
        {
          name: 'a',
          data: ['bad'],
        },
      ],
    }, 'pie').valid).toBe(false)
    expect(
      validateChartData({
        series: [
          {
            name: 'a',
            data: [
              { name: 'x', value: 'no' },
            ],
          },
        ],
      }, 'pie').valid,
    ).toBe(false)
  })

  it('pie：data 非对象直接拒绝', () => {
    expect(validateChartData('no', 'pie').valid).toBe(false)
    expect(validateChartData({ series: 'no' }, 'pie').valid).toBe(false)
  })

  it('radar：data 非对象 / series 非数组 / values 非数组', () => {
    expect(validateChartData('no', 'radar').valid).toBe(false)
    expect(validateChartData({
      indicators: [
        { name: 'a' },
      ],
      series: 'no',
    }, 'radar').valid).toBe(false)
    expect(
      validateChartData(
        {
          indicators: [
            { name: 'a' },
          ],
          series: [
            { name: 'a', values: 'no' },
          ],
        },
        'radar',
      ).valid,
    ).toBe(false)
  })

  it('heatmap：data 非对象 / x、y 非字符串数组 / data 非数组', () => {
    expect(validateChartData('no', 'heatmap').valid).toBe(false)
    expect(validateChartData({
      x: [1],
      y: ['a'],
      series: [],
    }, 'heatmap').valid).toBe(false)
    expect(validateChartData({
      x: ['a'],
      y: [1],
      series: [],
    }, 'heatmap').valid).toBe(false)
    expect(validateChartData({
      x: ['a'],
      y: ['b'],
      series: 'no',
    }, 'heatmap').valid).toBe(false)
  })

  it('treemap：data 非对象 / series 非数组 / 节点 value 非数值 / children 非数组 / 节点非对象', () => {
    expect(validateChartData('no', 'treemap').valid).toBe(false)
    expect(validateChartData({ series: 'no' }, 'treemap').valid).toBe(false)
    expect(
      validateChartData({
        series: [
          {
            name: 'a',
            data: [
              { name: 'x', value: 'no' },
            ],
          },
        ],
      }, 'treemap').valid,
    ).toBe(false)
    expect(
      validateChartData(
        {
          series: [
            {
              name: 'a',
              data: [
                { name: 'x', children: 'no' },
              ],
            },
          ],
        },
        'treemap',
      ).valid,
    ).toBe(false)
    expect(validateChartData({
      series: [
        {
          name: 'a',
          data: ['bad'],
        },
      ],
    }, 'treemap').valid).toBe(false)
  })
})
