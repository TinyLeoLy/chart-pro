/**
 * chartPro 统一出口。
 *
 * 分层约定（见 docs/architecture.md）：
 * - 日常业务：ChartPro 组件（props 单向，覆盖 90% 场景）；
 * - 命令式/复杂编排：useChart（命令式入口）；
 * - 极端定制：ChartEngine（底层引擎，通常不直接使用）。
 */
export { default as ChartPro } from './components/ChartPro.vue';
export { useChart } from './composables/use-chart';
export type { UseChartOptions, UseChartReturn } from './composables/use-chart';
export { useChartResize } from './composables/use-chart-resize';
export type { UseChartResizeOptions } from './composables/use-chart-resize';
export { ChartEngine } from './core/chart-engine';
export type {
	ChartEngineOptions,
	TLoadingOption,
	TActionPayload,
	TActionTarget,
	TShowTipTarget,
} from './core/chart-engine';
export { registerECharts } from './core/echarts-setup';
export { LEGEND_ICONS } from './utils/preset-atoms';
export { getTheme, registerTheme } from './theme';
export { createRequestSequencer } from './utils/request-sequencer';
export type { RequestSequencer } from './utils/request-sequencer';
export { createTooltipFormatter, seriesMarker } from './utils/tooltip-formatter';
export type {
	TooltipItem,
	TooltipItemOverride,
	TooltipFormatterOptions,
} from './utils/tooltip-formatter';
export { linearGradient, radialGradient } from './utils/gradients';
export { createCenterTotalLabel } from './utils/center-label';
export type { CenterTotalLabelOptions, CenterTotalLabelBlock } from './utils/center-label';
export { createSummaryLegend } from './utils/summary-legend';
export type { SummaryLegendSlice, SummaryLegendOptions, SummaryLegendBlock } from './utils/summary-legend';
export { CHART_EVENTS } from './types/chart-option';
export type {
	ChartData,
	CategoryChartData,
	ChartSeriesItem,
	LineData,
	BarData,
	PieData,
	PieSlice,
	RadarData,
	RadarIndicator,
	HeatmapData,
	TreemapData,
	TreemapNode,
	TChartType,
	TChartConfig,
	TChartOption,
	TChartEventName,
	TChartMode,
	TSeriesOptions,
	GradientColorStop,
	TThemeName,
	TThemeTokens,
} from './types';
