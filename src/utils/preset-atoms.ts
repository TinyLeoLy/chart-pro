/**
 * 预设原子配置工厂：grid / legend / xAxis / yAxis / tooltip 的默认值。
 * 所有用色一律取自主题 token——本包内不出现硬编码色值（「同一配色」目标的落点）。
 */
import type { TChartType } from '../types/chart-option'
import type { TThemeTokens } from '../types/theme'
import { createTooltipFormatter } from './tooltip-formatter'

/**
 * 图例 icon（按图表类型区分）：折线 → 扁长条，柱状 → 圆角方块，饼图/雷达 → 圆点，热力图/矩形树图 → 圆角方块。
 * 形状非用色，不属主题 token 管辖。
 *
 * path 类 icon 使用归一化小坐标（尺寸与 itemWidth 等比，宽高比 4:1 / 1:1），
 * 且依赖 legend.symbolKeepAspect 默认 true 的等比居中布局（center：适配 itemHeight 后垂直居中）。
 * 不迁移旧包的大坐标 path（4093×1024）：大坐标 arc 段经非等比缩放烘培后，
 * canvas 重建路径时圆弧坍缩（实测 icon 高度塌缩为 0.035px，不可见；SVG 渲染器正常，属跨渲染器不一致）。
 */
export const LEGEND_ICONS: Record<TChartType, string> = {
  // 12×3 圆角扁条（itemWidth 12 时等比布局恰为 12×3，垂直居中）
  line: 'path://M1 0H11Q12 0 12 1V2Q12 3 11 3H1Q0 3 0 2V1Q0 0 1 0Z',
  // 9×9 圆角方块（itemWidth 9 时恰为 9×9）
  bar: 'path://M1 0H8Q9 0 9 1V8Q9 9 8 9H1Q0 9 0 8V1Q0 0 1 0Z',
  pie: 'circle',
  radar: 'circle',
  heatmap: 'roundRect',
  treemap: 'roundRect',
}

/**
 * 网格默认值：containLabel 让类目名/刻度自动计入布局，业务只需关心留白
 */
export function baseGrid(): Record<string, unknown> {
  return {
    left: 8,
    right: 16,
    top: 40,
    bottom: 24,
    containLabel: true,
  }
}

/**
 * 图例默认值：icon 形状按图表类型区分（折线 → 扁条 itemWidth 12；柱状 → 圆角方块 itemWidth 9；
 * 饼图/雷达 → 圆点 itemWidth 8，与 createSummaryLegend 的汇总图例圆点同尺寸）。
 * 柱状不描边：light 的白圈在白底卡片不可见而 dark 无圈，带圈会让视觉尺寸随主题在 11px/9px 间跳变。
 * 文字垂直补偿：canvas 渲染 CJK 字形的视觉中心略高于行盒数学中心（字体下伸部预留），
 * 富文本上内边距 2px 使字形下移 1px，与 icon 的几何中心对齐；
 * rich 内不写 color，未选中置灰继承外层 fill（inactiveColor 语义保留）
 * @param tokens 主题 token
 * @param type 图表类型
 */
export function baseLegend(tokens: TThemeTokens, type: TChartType): Record<string, unknown> {
  return {
    top: 8,
    right: 16,
    itemGap: 16,
    itemWidth: type === 'bar'
      ? 9
      : type === 'pie' || type === 'radar'
        ? 8
        : 12,
    icon: LEGEND_ICONS[type],
    itemStyle: {
      borderWidth: 0,
      borderColor: tokens.legendIconBorderColor,
    },
    textStyle: {
      color: tokens.legendTextColor,
      rich: {
        legendText: {
          padding: [2, 0, 0, 0],
        },
      },
    },
    formatter: (name: string) => `{legendText|${name}}`,
  }
}

/**
 * 类目 x 轴默认值：隐藏刻度线与分隔线
 * @param tokens 主题 token
 */
export function baseXAxis(tokens: TThemeTokens): Record<string, unknown> {
  return {
    type: 'category',
    axisLabel: { color: tokens.axisLabelColor },
    // 轴名颜色走主题 token（echarts 默认 #6E7079，不随主题切换）
    nameTextStyle: { color: tokens.axisNameColor },
    axisLine: {
      lineStyle: { color: tokens.axisLineColor },
    },
    axisTick: { show: false },
    splitLine: { show: false },
  }
}

/**
 * 数值 y 轴默认值：虚线分隔、隐藏轴线
 * 轴线默认隐藏，但颜色仍取主题 token：业务经 config 打开 axisLine.show 时即为主题色（与 x 轴同色）
 * @param tokens 主题 token
 */
export function baseYAxis(tokens: TThemeTokens): Record<string, unknown> {
  return {
    type: 'value',
    axisLabel: { color: tokens.axisLabelColor },
    nameTextStyle: { color: tokens.axisNameColor },
    splitLine: {
      lineStyle: { color: tokens.splitLineColor, type: 'dashed' },
    },
    axisLine: {
      show: false,
      lineStyle: { color: tokens.axisLineColor },
    },
    axisTick: { show: false },
  }
}

/**
 * tooltip 浮层的 class 名：与旧包保持一致，业务针对 `.charpro-tooltip` 写的样式覆盖（如 scss）继续生效
 */
export const TOOLTIP_CLASS_NAME = 'charpro-tooltip'

/**
 * axis 触发的 tooltip 默认值
 * @param tokens 主题 token
 * @param pointer 指示器类型：柱状图用 shadow，折线图用 line
 */
export function baseTooltip(tokens: TThemeTokens, pointer: 'shadow' | 'line'): Record<string, unknown> {
  return {
    trigger: 'axis',
    axisPointer: { type: pointer },
    // 默认 formatter：marker 按序列类型渲染（与图例 icon 形状呼应），config.tooltip.formatter 可覆盖
    formatter: createTooltipFormatter(tokens),
    backgroundColor: tokens.tooltipBgColor,
    borderColor: tokens.tooltipBorderColor,
    textStyle: { color: tokens.tooltipTextColor },
    extraCssText: tokens.tooltipExtraCssText,
    className: TOOLTIP_CLASS_NAME,
  }
}

/**
 * item 触发的 tooltip 默认值（饼图/雷达等无轴场景，无指示器）
 * @param tokens 主题 token
 */
export function baseItemTooltip(tokens: TThemeTokens): Record<string, unknown> {
  return {
    trigger: 'item',
    // formatter 与 axis 版共用：marker 按序列类型渲染，dataset/encode 整行值自动解析维度
    formatter: createTooltipFormatter(tokens),
    backgroundColor: tokens.tooltipBgColor,
    borderColor: tokens.tooltipBorderColor,
    textStyle: { color: tokens.tooltipTextColor },
    extraCssText: tokens.tooltipExtraCssText,
    className: TOOLTIP_CLASS_NAME,
  }
}
