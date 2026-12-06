/**
 * 清单式图例构造器：生成右侧纵向图例配置块（富文本三列：名称 / 数值 / 占比，列宽固定对齐，
 * 数字右对齐）。与 createCenterTotalLabel 同层——都是「生成原生配置片段的构造器」；
 * hover 高亮、点击显隐等与图形的联动为 echarts 原生行为（这正是图例不走 HTML 的原因）。
 */
import type { TThemeTokens } from '../types/theme'

/** 清单式图例的数据行（名称 + 数值；null 按 0 展示） */
export interface SummaryLegendSlice {
  name: string
  value: number | null
}

/** 清单式图例构造器的选项 */
export interface SummaryLegendOptions {
  /** 图例右缘距容器右边的距离，默认 16；支持数字（px）或百分比字符串 */
  right?: number | string
  /** 垂直对齐，默认 'middle' */
  top?: 'top' | 'middle' | 'bottom'
  /** 图例项垂直间距，默认 14 */
  itemGap?: number
  /** 三列宽度覆盖（默认 name 80 / value 56 / percent 56） */
  columns?: { name?: number, value?: number, percent?: number }
  /** 占比小数位，默认 2 */
  percentDigits?: number
}

/** 产出直接赋给 config.legend 的配置块 */
export interface SummaryLegendBlock {
  orient: 'vertical'
  right: number | string
  top: string
  icon: string
  itemWidth: number
  itemHeight: number
  itemGap: number
  formatter: (name: string) => string
  textStyle: {
    color: string
    rich: Record<string, Record<string, unknown>>
  }
}

/**
 * 构造清单式图例配置块
 * @param tokens 主题 token（文字/列用色）
 * @param slices 数据行（name + value）
 * @param options 位置与列宽覆盖
 * @returns 直接赋给 config.legend 的配置块
 */
export function createSummaryLegend(tokens: TThemeTokens, slices: SummaryLegendSlice[], options: SummaryLegendOptions = {}): SummaryLegendBlock {
  const right = options.right ?? 16
  const top = options.top ?? 'middle'
  const itemGap = options.itemGap ?? 14
  const columns = {
    name: 80,
    value: 56,
    percent: 56,
    ...options.columns,
  }
  const total = slices.reduce((sum, slice) => sum + (slice.value ?? 0), 0)

  return {
    orient: 'vertical',
    right,
    top,
    icon: 'circle',
    itemWidth: 8,
    itemHeight: 8,
    itemGap,
    formatter: (name: string): string => {
      const slice = slices.find(item => item.name === name)
      if (!slice)
        return name
      const value = slice.value ?? 0
      const percent = total
        ? ((value / total) * 100).toFixed(options.percentDigits ?? 2)
        : '0.00'
      return `{name|${name}}{value|${value.toLocaleString()}}{percent|${percent} %}`
    },
    textStyle: {
      color: tokens.legendTextColor,
      rich: {
        name: { color: tokens.legendTextColor, width: columns.name, align: 'left' },
        value: { color: tokens.legendTextColor, width: columns.value, align: 'right' },
        percent: { color: tokens.legendTextColor, width: columns.percent, align: 'right' },
      },
    },
  }
}
