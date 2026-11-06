/**
 * 预设原子配置工厂：grid / legend / xAxis / yAxis / tooltip 的默认值。
 * 所有用色一律取自主题 token——本包内不出现硬编码色值（「同一配色」目标的落点）。
 */
import type { TChartType } from '../types/chart-option';
import type { TThemeTokens } from '../types/theme';
import { createTooltipFormatter } from './tooltip-formatter';

/**
 * 图例 icon（按图表类型区分，自旧包 line.option/bar.option 原样迁移）：
 * 折线 → 扁长条，柱状 → 圆角方块；形状非用色，不属主题 token 管辖。
 */
export const LEGEND_ICONS: Record<TChartType, string> = {
	line: 'path://M4093.281805 1012.007963a11.992037 11.992037 0 0 1-11.992036 11.992037H11.992037a11.992037 11.992037 0 0 1-11.992037-11.992037V11.992037a11.992037 11.992037 0 0 1 11.992037-11.992037h4069.297732a11.992037 11.992037 0 0 1 11.992036 11.992037z',
	bar: 'path://M85.333333 85.333333m53.333334 0l746.666666 0q53.333333 0 53.333334 53.333334l0 746.666666q0 53.333333-53.333334 53.333334l-746.666666 0q-53.333333 0-53.333334-53.333334l0-746.666666q0-53.333333 53.333334-53.333334Z',
};

/**
 * 网格默认值：containLabel 让类目名/刻度自动计入布局，业务只需关心留白
 */
export const baseGrid = (): Record<string, unknown> => ({
	left: 8,
	right: 16,
	top: 40,
	bottom: 24,
	containLabel: true,
});

/**
 * 图例默认值：icon 与描边按图表类型区分
 * （折线 → 扁条无描边，itemWidth 12；柱状 → 圆角方块更紧凑 itemWidth 9 / 描边 2，
 *  视觉高度与文字字高齐平，避免过冲读成「没对齐」）
 * 文字垂直补偿：canvas 渲染 CJK 字形的视觉中心略高于行盒数学中心（字体下伸部预留），
 * 富文本上内边距 2px 使字形下移 1px，与 icon 的几何中心对齐；
 * rich 内不写 color，未选中置灰继承外层 fill（inactiveColor 语义保留）
 * @param tokens 主题 token
 * @param type 图表类型
 */
export const baseLegend = (tokens: TThemeTokens, type: TChartType): Record<string, unknown> => ({
	top: 8,
	right: 16,
	itemGap: 16,
	itemWidth: type === 'bar' ? 9 : 12,
	icon: LEGEND_ICONS[type],
	itemStyle: {
		borderWidth: type === 'line' ? 0 : 2,
		borderColor: tokens.legendIconBorderColor,
	},
	textStyle: {
		color: tokens.legendTextColor,
		rich: { legendText: { padding: [2, 0, 0, 0] } },
	},
	formatter: (name: string) => `{legendText|${name}}`,
});

/**
 * 类目 x 轴默认值：隐藏刻度线与分隔线
 * @param tokens 主题 token
 */
export const baseXAxis = (tokens: TThemeTokens): Record<string, unknown> => ({
	type: 'category',
	axisLabel: { color: tokens.axisLabelColor },
	axisLine: { lineStyle: { color: tokens.axisLineColor } },
	axisTick: { show: false },
	splitLine: { show: false },
});

/**
 * 数值 y 轴默认值：虚线分隔、隐藏轴线
 * @param tokens 主题 token
 */
export const baseYAxis = (tokens: TThemeTokens): Record<string, unknown> => ({
	type: 'value',
	axisLabel: { color: tokens.axisLabelColor },
	splitLine: { lineStyle: { color: tokens.splitLineColor, type: 'dashed' } },
	axisLine: { show: false },
	axisTick: { show: false },
});

/**
 * axis 触发的 tooltip 默认值
 * @param tokens 主题 token
 * @param pointer 指示器类型：柱状图用 shadow，折线图用 line
 */
export const baseTooltip = (tokens: TThemeTokens, pointer: 'shadow' | 'line'): Record<string, unknown> => ({
	trigger: 'axis',
	axisPointer: { type: pointer },
	// 默认 formatter：marker 按序列类型渲染（与图例 icon 形状呼应），config.tooltip.formatter 可覆盖
	formatter: createTooltipFormatter(tokens),
	backgroundColor: tokens.tooltipBgColor,
	borderColor: tokens.tooltipBorderColor,
	textStyle: { color: tokens.tooltipTextColor },
});
