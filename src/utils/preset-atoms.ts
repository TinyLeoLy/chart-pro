/**
 * 预设原子配置工厂：grid / legend / xAxis / yAxis / tooltip 的默认值。
 * 所有用色一律取自主题 token——本包内不出现硬编码色值（「同一配色」目标的落点）。
 */
import type { TThemeTokens } from '../types/theme';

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
 * 图例默认值
 * @param tokens 主题 token
 */
export const baseLegend = (tokens: TThemeTokens): Record<string, unknown> => ({
	top: 8,
	right: 16,
	itemGap: 16,
	itemWidth: 12,
	textStyle: { color: tokens.legendTextColor },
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
	backgroundColor: tokens.tooltipBgColor,
	borderColor: tokens.tooltipBorderColor,
	textStyle: { color: tokens.tooltipTextColor },
});
