import type {
  CategoryChartData,
  HeatmapData,
  PieData,
  RadarData,
  TreemapData,
} from '../types/chart-data'
/** state-machine 纯函数测试：loading > empty > chart 三态判定 */
import { describe, expect, it } from 'vitest'
import { isEmptyCategoryData, isEmptyChartData, resolveChartState } from './state-machine'

function data(x: string[], series: Array<{ name: string, values: Array<number | null> }>): CategoryChartData {
  return {
    x,
    series,
  }
}

describe('isEmptyChartData（各类型通用）', () => {
  it('pie：series 为空或所有扇区集合为空视为空', () => {
    expect(isEmptyChartData({ series: [] } as PieData)).toBe(true)
    expect(isEmptyChartData({
      series: [
        { name: 'a', data: [] },
      ],
    } as PieData)).toBe(true)
    expect(isEmptyChartData({
      series: [
        {
          name: 'a',
          data: [
            { name: 'x', value: 1 },
          ],
        },
      ],
    } as PieData)).toBe(false)
  })

  it('radar：indicators 为空视为空，存在则非空', () => {
    expect(isEmptyChartData({
      indicators: [],
      series: [
        {
          name: 'a',
          values: [1],
        },
      ],
    } as RadarData)).toBe(true)
    expect(
      isEmptyChartData({
        indicators: [
          { name: '销售' },
        ],
        series: [
          {
            name: 'a',
            values: [1],
          },
        ],
      } as RadarData),
    ).toBe(false)
  })

  it('heatmap：x/y 为空或三元组为空视为空', () => {
    expect(isEmptyChartData({
      x: [],
      y: ['上午'],
      series: [
        {
          name: 'a',
          data: [
            [0, 0, 1],
          ],
        },
      ],
    } as HeatmapData)).toBe(true)
    expect(isEmptyChartData({
      x: ['1日'],
      y: ['上午'],
      series: [
        { name: 'a', data: [] },
      ],
    } as HeatmapData)).toBe(true)
    expect(
      isEmptyChartData({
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
      } as HeatmapData),
    ).toBe(false)
  })

  it('treemap：节点集合为空视为空', () => {
    expect(isEmptyChartData({
      series: [
        { name: 'a', data: [] },
      ],
    } as TreemapData)).toBe(true)
    expect(isEmptyChartData({
      series: [
        {
          name: 'a',
          data: [
            { name: 'x', value: 1 },
          ],
        },
      ],
    } as TreemapData)).toBe(false)
  })
})

describe('resolveChartState（各类型通用分发）', () => {
  it('pie 空数据进入空态，正常数据进入图表态', () => {
    expect(resolveChartState({
      loading: false,
      data: { series: [] } as PieData,
    })).toBe('empty')
    expect(
      resolveChartState({
        loading: false,
        data: {
          series: [
            {
              name: 'a',
              data: [
                { name: 'x', value: 1 },
              ],
            },
          ],
        } as PieData,
      }),
    ).toBe('chart')
  })
})

describe('isEmptyCategoryData', () => {
  it('x 为空视为空', () => {
    expect(isEmptyCategoryData(data([], [
      {
        name: 'a',
        values: [1],
      },
    ]))).toBe(true)
  })

  it('series 为空视为空', () => {
    expect(isEmptyCategoryData(data(['周一'], []))).toBe(true)
  })

  it('所有序列的 values 长度为 0 视为空', () => {
    expect(isEmptyCategoryData(data(['周一'], [
      { name: 'a', values: [] },
    ]))).toBe(true)
  })

  it('values 全为 null 但长度非 0 不视为空（断点是合法业务值）', () => {
    expect(isEmptyCategoryData(data(['周一'], [
      {
        name: 'a',
        values: [null, null],
      },
    ]))).toBe(false)
  })

  it('存在任意非空序列即不为空', () => {
    expect(
      isEmptyCategoryData(
        data(['周一'], [
          { name: 'a', values: [] },
          {
            name: 'b',
            values: [1],
          },
        ]),
      ),
    ).toBe(false)
  })
})

describe('resolveChartState', () => {
  it('loading 具有最高优先级，即使数据为空也展示 loading', () => {
    expect(resolveChartState({
      loading: true,
      data: data([], []),
    })).toBe('loading')
  })

  it('非 loading 且数据为空时进入空态', () => {
    expect(resolveChartState({
      loading: false,
      data: data([], []),
    })).toBe('empty')
  })

  it('数据正常时进入图表态', () => {
    expect(resolveChartState({
      loading: false,
      data: data(['x'], [
        {
          name: 'a',
          values: [1],
        },
      ]),
    })).toBe('chart')
  })
})

describe('isEmptyChartData · 辅助维度分支补全', () => {
  it('heatmap：y 为空视为空（x 非空）', () => {
    expect(
      isEmptyChartData({
        x: ['1日'],
        y: [],
        series: [
          {
            name: 'a',
            data: [
              [0, 0, 1],
            ],
          },
        ],
      } as HeatmapData),
    ).toBe(true)
  })

  it('radar：indicators 非空且序列含数据 → 非空（不误判）', () => {
    expect(
      isEmptyChartData({
        indicators: [
          { name: '销售' },
        ],
        series: [
          {
            name: 'a',
            values: [1, 2],
          },
        ],
      } as RadarData),
    ).toBe(false)
  })

  it('radar：序列数据为空且 indicators 非空 → 空（辅助维度不救数据空）', () => {
    expect(
      isEmptyChartData({
        indicators: [
          { name: '销售' },
        ],
        series: [
          { name: 'a', values: [] },
        ],
      } as RadarData),
    ).toBe(true)
  })
})
