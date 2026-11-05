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

/** 参与「按位置合并」的组件数组字段（config 直通的例外，见 mergeComponentArrays） */
const COMPONENT_ARRAY_KEYS = ['xAxis', 'yAxis'] as const;

/** 判断是否为纯对象（与 deep-assign 判定一致：排除数组/函数/null） */
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * 组件数组按位置合并：预设项打底、config 项覆盖，config 多出的项直接生效
 * （echarts 单轴简写 yAxis: { name } 与多轴数组 yAxis: [{...}, {...}] 统一走此语义）
 */
const mergeComponentArray = (presetItems: Array<unknown>, override: unknown): Array<unknown> => {
	const overrides = Array.isArray(override) ? override : [override];
	const length = Math.max(presetItems.length, overrides.length);
	const result: Array<unknown> = [];
	for (let i = 0; i < length; i++) {
		const base = presetItems[i];
		const patch = overrides[i];
		if (patch === null || patch === undefined) {
			// 该位置无覆盖：保留预设项
			if (base !== undefined) result.push(base);
			continue;
		}
		result.push(isPlainObject(base) && isPlainObject(patch) ? deepAssign(base, patch) : deepClone(patch ?? base));
	}
	return result;
};

/**
 * config 直通的数组简写归一化：xAxis/yAxis 以对象（或数组）给出时，
 * 与预设同名数组按位置深合并，而不是整体替换——业务只改单字段（如加个轴名）
 * 不应摧毁预设的 axisLabel/splitLine 等默认值。
 * series 除外：它是数据合同的产物，config.series 数组仍为整体替换（文档声明的逃生舱语义）。
 */
const mergeComponentArrays = (presetBase: Record<string, unknown>, config: TChartConfig): TChartConfig => {
	let result: TChartConfig | null = null;
	for (const key of COMPONENT_ARRAY_KEYS) {
		const override = config[key];
		const presetItems = presetBase[key];
		// null 是「显式删除组件」语义（replaceMerge），保持直通不参与合并
		if (override === null || override === undefined || !Array.isArray(presetItems)) continue;
		const merged = mergeComponentArray(presetItems, override);
		result = result ?? { ...config };
		result[key] = merged;
	}
	return result ?? config;
};

/**
 * 构建完整 option：预设补全 → 数据映射 → config 覆盖（xAxis/yAxis 按位置合并）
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

	return deepAssign<TChartOption>(deepClone(preset.base), dataPart, mergeComponentArrays(preset.base, config ?? {}));
};
