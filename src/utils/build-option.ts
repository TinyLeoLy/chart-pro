/**
 * option 构建器：数据合同 + config + 预设 → 一份完整、合法的 echarts option。
 * 这是全包唯一的数据→配置转换点（单向：业务数据永远不会再从 option 流出）。
 */
import type { CategoryChartData } from '../types/chart-data';
import type { TChartConfig, TChartOption, TChartType } from '../types/chart-option';
import { getTheme } from '../theme/theme-registry';
import { deepAssign, deepClone } from './deep-assign';
import { getPreset } from './preset';

/** buildOption 入参 */
export interface BuildOptionParams {
	/** 图表类型 */
	type: TChartType;
	/** 数据合同 */
	data: CategoryChartData;
	/** 原生 echarts 配置片段，直通合并，优先级最高 */
	config?: TChartConfig;
	/** 主题名，默认 light */
	theme?: string;
}

/**
 * 依据序列名生成稳定 id：tab 切换/数据更新时同名序列按 id 匹配，
 * echarts 只更新数据而不销毁重建（避免闪烁与状态丢失）
 * @param name 序列名（合同约定唯一）
 */
export const toSeriesId = (name: string): string => `cp-${name}`;

/**
 * 构建完整 option：预设补全 → 数据映射 → config 覆盖
 * @param params 构建参数
 * @returns 完整 echarts option（与入参零引用共享）
 */
export const buildOption = (params: BuildOptionParams): TChartOption => {
	const { type, data, config, theme } = params;
	const tokens = getTheme(theme ?? 'light');
	const preset = getPreset(type, tokens);

	// 数据合同 → echarts 数据部件：模板字段打底，id/name/data 由数据决定
	const dataPart = {
		xAxis: [{ data: data.x }],
		series: data.series.map((item) => ({
			...preset.seriesTemplate,
			id: toSeriesId(item.name),
			name: item.name,
			data: [...item.values],
		})),
	};

	return deepAssign<TChartOption>(deepClone(preset.base), dataPart, config ?? {});
};
