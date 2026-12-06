/**
 * 图表三态机：loading > empty > chart 的纯函数判定。
 * 组件/组合式函数层据此驱动引擎的 loading 遮罩与空态遮罩，业务无需手工编排互斥逻辑。
 */
import type { CategoryChartData, ChartData } from '../types/chart-data'

/** 图表互斥三态 */
export type TChartState = 'loading' | 'empty' | 'chart'

/**
 * 判断类目型数据是否应视为「无数据」
 * 约定：x / series 为空，或所有序列的 values 长度为 0 即为空；
 * values 全为 null 不算空——断点是合法业务值，交给 tooltip/断点渲染处理。
 * @param data 类目型数据格式
 */
export function isEmptyCategoryData(data: CategoryChartData): boolean {
  return data.x.length === 0 || data.series.length === 0 || data.series.every(item => item.values.length === 0)
}

/**
 * 各类型通用的空数据判定。
 * 通用规则：series 为空，或每条序列的数据数组（values / data）均为空；
 * 辅助维度（类目 x / y、雷达 indicators）任一为空也算空。
 * @param data 任意类型的数据格式
 */
export function isEmptyChartData(data: ChartData): boolean {
  if (data.series.length === 0)
    return true
  const rowsEmpty = data.series.every((item) => {
    const rows = 'values' in item
      ? item.values
      : item.data
    return rows.length === 0
  })
  if (rowsEmpty)
    return true
  if ('x' in data && data.x.length === 0)
    return true
  if ('y' in data && data.y.length === 0)
    return true
  if ('indicators' in data && data.indicators.length === 0)
    return true
  return false
}

/**
 * 解析图表当前应处的状态
 * @param input 图表当前输入（loading 标记 + 数据）
 * @param input.loading 为 true 时无条件优先（loading 期间不闪空态）
 * @param input.data 数据（决定 empty / chart 判定）
 * @returns 'loading' | 'empty' | 'chart'
 */
export function resolveChartState(input: { loading: boolean, data: ChartData }): TChartState {
  if (input.loading)
    return 'loading'
  return isEmptyChartData(input.data)
    ? 'empty'
    : 'chart'
}
