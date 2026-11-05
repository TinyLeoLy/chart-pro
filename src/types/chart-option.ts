/**
 * 图表配置相关类型。
 *
 * 设计原则：配置层不发明自有语言——TChartConfig 即原生 echarts option 片段，
 * 由 buildOption 与预设做一次性合并后原样交给 echarts（配置直通，不翻译）。
 */

/** 当前支持的图表类型；后续新增类型在此扩展 */
export type TChartType = 'bar' | 'line';

/** 原生 echarts option 片段：业务定制样式的唯一入口，字段与 echarts 完全一致 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TChartConfig = Record<string, any>;

/** buildOption 的产物：一份完整、合法的 echarts option */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TChartOption = Record<string, any>;

/**
 * 组件向业务透传的 echarts 事件清单。
 * 组件在实例创建时统一订阅并原样 emit，业务无需接触裸实例。
 */
export const CHART_EVENTS = [
	'click',
	'dblclick',
	'mousedown',
	'mouseup',
	'mouseover',
	'mouseout',
	'contextmenu',
	'legendselectchanged',
	'legendunselected',
	'datazoom',
] as const;

/** 可透传的 echarts 事件名 */
export type TChartEventName = (typeof CHART_EVENTS)[number];
