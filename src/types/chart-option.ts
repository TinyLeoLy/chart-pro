/**
 * 图表配置相关类型。
 *
 * 设计原则：配置层不发明自有语言——TChartConfig 即原生 echarts option 片段，
 * 由 buildOption 与预设做一次性合并后原样交给 echarts（配置直通，不翻译）。
 */

/** 当前支持的图表类型；后续新增类型在此扩展（柱线混合无需独立类型：bar/line + seriesOptions 覆盖序列类型） */
export type TChartType = 'bar' | 'line' | 'pie' | 'radar' | 'heatmap' | 'treemap';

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

/**
 * 图表运行模式（配置通道四档封顶，见 docs/architecture.md D8）：
 * - 'contract'（默认）：数据合同驱动，seriesOptions/config 提供原生定制；
 * - 'raw'：专家接管——跳过数据合同生成，config 即 option 本体
 *   （dataset / encode / transform / renderItem 场景），预设与主题仍打底。
 */
export type TChartMode = 'contract' | 'raw';

/** 渐变色标：渐变位置（0~1）与该处颜色 */
export interface GradientColorStop {
	offset: number;
	color: string;
}

/**
 * 按序列寻址键索引的原生序列配置：键为 data.series[].key ?? name（与 series 稳定 id 同源），
 * 值为 echarts 序列级原生字段（stack / yAxisIndex / type / itemStyle 回调…），
 * 逐序列对象级合并进生成的序列；id/name/key 由合同管理，注入值中的同名字段被剥离。
 */
export type TSeriesOptions = Record<string, TChartConfig>;

/** setSeriesOptions 的运行期增量片段：在 TSeriesOptions 之上放宽值为 null——显式传 null = 从快照删除该序列的注入 */
export type TSeriesOptionsPatch = Record<string, TChartConfig | null>;
