/**
 * 图表类型预设工厂：每种类型一份「完整默认 option + series 模板」。
 * 新增图表类型时：新增工厂函数并注册进 PRESET_FACTORIES 即可，其余链路（构建/更新/组件）无需改动。
 */
import type { TChartOption, TChartType } from '../types/chart-option';
import type { TThemeTokens } from '../types/theme';
import { baseGrid, baseLegend, baseTooltip, baseXAxis, baseYAxis } from './preset-atoms';

/** 预设产物：base 为除 series 数据外的完整默认 option；seriesTemplate 为每条序列的默认模板 */
export interface ChartPreset {
	base: TChartOption;
	seriesTemplate: Record<string, unknown>;
}

/**
 * 柱状图预设
 * @param tokens 主题 token
 */
const barPreset = (tokens: TThemeTokens): ChartPreset => ({
	base: {
		color: [...tokens.palette],
		grid: baseGrid(),
		legend: baseLegend(tokens, 'bar'),
		tooltip: baseTooltip(tokens, 'shadow'),
		xAxis: [baseXAxis(tokens)],
		yAxis: [baseYAxis(tokens)],
	},
	seriesTemplate: { type: 'bar', barMaxWidth: 32 },
});

/**
 * 折线图预设
 * @param tokens 主题 token
 */
const linePreset = (tokens: TThemeTokens): ChartPreset => ({
	base: {
		color: [...tokens.palette],
		grid: baseGrid(),
		legend: baseLegend(tokens, 'line'),
		tooltip: baseTooltip(tokens, 'line'),
		xAxis: [baseXAxis(tokens)],
		yAxis: [baseYAxis(tokens)],
	},
	seriesTemplate: { type: 'line', smooth: true, symbol: 'circle', symbolSize: 6, showSymbol: true },
});

/** 类型 → 预设工厂映射；新增图表类型在此注册 */
const PRESET_FACTORIES: Record<TChartType, (tokens: TThemeTokens) => ChartPreset> = {
	bar: barPreset,
	line: linePreset,
};

/**
 * 获取指定类型的预设（每次调用产出全新对象，预设无单例、可被安全合并）
 * @param type 图表类型
 * @param tokens 主题 token
 */
export const getPreset = (type: TChartType, tokens: TThemeTokens): ChartPreset => PRESET_FACTORIES[type](tokens);
