/**
 * 主题类型：主题是一份带 schema 约束的 token 集合（调色板 + 组件用色 + 状态用色）。
 * 相比旧 chart 包的扁平 key-value，这里是强类型契约，注册自定义主题时按此校验。
 */

/** 主题名：内置 light/dark，允许通过 registerTheme 扩展任意字符串 */
export type TThemeName = 'light' | 'dark' | (string & Record<never, never>)

/** 主题 token 集合（schema） */
export interface TThemeTokens {
  /** 系列调色板：业务未显式传 color 时注入，保证全站同一配色 */
  palette: string[]
  /** legend 文字颜色 */
  legendTextColor: string
  /** legend icon 描边色（与图表背景融合，柱状 icon 的白边效果由此而来） */
  legendIconBorderColor: string
  /** 坐标轴刻度标签颜色 */
  axisLabelColor: string
  /** 坐标轴轴名颜色（默认与轴标签色一致） */
  axisNameColor: string
  /** 坐标轴轴线颜色 */
  axisLineColor: string
  /** 数据标签（label）与引导线颜色 */
  seriesLabelColor: string
  /** y 轴分隔线颜色 */
  splitLineColor: string
  /** tooltip 背景色 */
  tooltipBgColor: string
  /** tooltip 文字颜色 */
  tooltipTextColor: string
  /** tooltip 边框颜色 */
  tooltipBorderColor: string
  /** tooltip 浮层额外 CSS（追加到浮层行内样式，如 box-shadow / border-radius；空串为不追加） */
  tooltipExtraCssText: string
  /** 空态遮罩背景色 */
  emptyBgColor: string
  /** 空态文字颜色 */
  emptyTextColor: string
  /** loading 主色（spinner） */
  loadingColor: string
  /** loading 文字颜色 */
  loadingTextColor: string
  /** loading 遮罩背景色 */
  loadingMaskColor: string
}
