/**
 * 更新策略：检测组件数组「收缩」，自动决策 replaceMerge。
 *
 * 背景：echarts 默认合并模式只增不删——series 从 3 条变 1 条、dataZoom 从有到无时，
 * 旧组件会残留（旧 series 仍渲染、隐藏的 dataZoom 仍在过滤数据）。
 * 本模块在每次 setOption 前对比新旧 option 的组件数量，发现收缩即对相应组件类型
 * 启用 replaceMerge，让 echarts 移除多余组件；未收缩则保持普通合并（保留 legend 选中态等内部状态）。
 */
import type { TChartOption } from '../types/chart-option'

/** 需要参与收缩检测的组件类型（其余组件类型数量变化可由普通合并正确处理） */
export const REPLACE_MERGE_TYPES = [
  'series',
  'xAxis',
  'yAxis',
  'dataZoom',
  'visualMap',
] as const

/** 参与收缩检测的组件类型名 */
export type TReplaceMergeType = (typeof REPLACE_MERGE_TYPES)[number]

/**
 * 统计 option 中某组件类型的数量（echarts 会将单对象归一化为 [obj]）
 * @param option 完整 option
 * @param type 组件类型名
 */
export function countComponents(option: TChartOption, type: string): number {
  const value = option[type]
  if (Array.isArray(value))
    return value.length
  return value != null
    ? 1
    : 0
}

/**
 * 对比前后两份 option，返回需要 replaceMerge 的组件类型
 * @param prev 上一次应用的 option
 * @param next 本次待应用的 option
 * @returns 收缩的组件类型数组；无收缩时返回 undefined（走普通合并）
 */
export function resolveReplaceMerge(prev: TChartOption, next: TChartOption): TReplaceMergeType[] | undefined {
  const shrunk = REPLACE_MERGE_TYPES.filter(
    type => countComponents(prev, type) > countComponents(next, type),
  )
  return shrunk.length > 0
    ? ([...shrunk] as TReplaceMergeType[])
    : undefined
}
