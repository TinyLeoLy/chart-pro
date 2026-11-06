/**
 * option 构建器：数据合同 + config + 预设 → 一份完整、合法的 echarts option。
 * 这是全包唯一的数据→配置转换点（单向：业务数据永远不会再从 option 流出）。
 *
 * 配置通道四档封顶（见 docs/architecture.md D8）：
 * - 数据合同（data）：管"数据是什么"；
 * - seriesOptions：管"每条序列怎么画"——按序列名寻址、逐序列合并的原生 echarts 字段；
 * - config：管"整图怎么配"——原生 option 片段直通；
 * - mode='raw'：管"完全接管"——跳过数据生成，config 即 option 本体（预设/主题仍打底）。
 */
import type { CategoryChartData } from '../types/chart-data';
import type {
	TChartConfig,
	TChartMode,
	TChartOption,
	TChartType,
	TSeriesOptions,
} from '../types/chart-option';
import { getTheme } from '../theme/theme-registry';
import { deepAssign, deepClone } from './deep-assign';
import { getPreset } from './preset';

/** buildOption 入参 */
export interface BuildOptionParams {
	/** 图表类型 */
	type: TChartType;
	/** 数据合同；raw 模式忽略（组件/组合式层仅将其用于空态判定） */
	data?: CategoryChartData;
	/** 原生 echarts 配置片段，直通合并，优先级最高 */
	config?: TChartConfig;
	/** 主题名，默认 light */
	theme?: string;
	/** 运行模式，默认 contract */
	mode?: TChartMode;
	/** 按序列名注入的原生序列配置（仅 contract 模式生效） */
	seriesOptions?: TSeriesOptions;
}

/** 开发环境告警（生产静默） */
const warnDev = (message: string): void => {
	if (import.meta.env.DEV) {
		console.warn(`[chartPro] ${message}`);
	}
};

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
 * 将 seriesOptions 按序列名合并进已生成的序列。
 * - 逐序列对象级覆盖（deepAssign 语义：对象递归、数组仍整体替换）；
 * - id/name 由合同生成，注入值中的同名字段被剥离，防止破坏稳定 id 与 replaceMerge 匹配；
 * - 未匹配的键开发期警告并忽略，不改变序列数量（收缩检测不受影响）。
 */
const mergeSeriesOptions = (
	generatedSeries: Array<Record<string, unknown>>,
	seriesOptions?: TSeriesOptions,
): Array<Record<string, unknown>> => {
	if (!seriesOptions) return generatedSeries;
	for (const [name, nativeConf] of Object.entries(seriesOptions)) {
		const target = generatedSeries.find((item) => item.name === name);
		if (!target) {
			warnDev(`seriesOptions 中的 "${name}" 未匹配到任何序列名，已忽略。`);
			continue;
		}
		// id/name 是合同与 replaceMerge 匹配的根基，剥离注入值中的同名字段
		const { id: _ignoredId, name: _ignoredName, ...rest } = nativeConf;
		Object.assign(target, deepAssign(target, rest));
	}
	return generatedSeries;
};

/**
 * 构建完整 option：预设补全 → 数据映射 → seriesOptions 注入 → config 覆盖（xAxis/yAxis 按位置合并）
 * @param params 构建参数
 * @returns 完整 echarts option（与入参零引用共享）
 */
export const buildOption = (params: BuildOptionParams): TChartOption => {
	const { type, data, config, theme, mode = 'contract', seriesOptions } = params;
	const tokens = getTheme(theme ?? 'light');
	const preset = getPreset(type, tokens);

	// raw 模式：跳过数据合同生成（dataset/encode/transform 场景），config 即 option 本体；
	// 预设与主题仍打底，grid/tooltip/配色等默认体验不失效；xAxis/yAxis 对象简写与 contract
	// 模式同语义（按位置合并进预设）——空简写/局部覆盖不应摧毁轴的虚线分隔线等默认值
	if (mode === 'raw') {
		return deepAssign<TChartOption>(deepClone(preset.base), mergeComponentArrays(preset.base, config ?? {}));
	}

	// contract 模式下 config.series（整体替换）与 seriesOptions（按名合并）互斥，同时出现属误用
	// （空对象视为未配置——组件层 props 默认值为 {}，不应误告警）
	const hasSeriesOptions = !!seriesOptions && Object.keys(seriesOptions).length > 0;
	if (hasSeriesOptions && config?.series) {
		warnDev(
			'检测到 config.series 与 seriesOptions 同时配置：config.series 会整体替换生成的序列，seriesOptions 的注入将被覆盖，请二选一。',
		);
	}

	// 数据合同 → echarts 数据部件：模板字段打底，id/name/data 由数据决定（contract 模式必填，
	// 组件/组合式层已按模式守卫，此处信任内部类型）
	const dataPart = {
		xAxis: [{ data: data!.x }],
		series: mergeSeriesOptions(
			data!.series.map((item) => ({
				...preset.seriesTemplate,
				id: toSeriesId(item.name),
				name: item.name,
				data: [...item.values],
			})),
			seriesOptions,
		),
	};

	return deepAssign<TChartOption>(deepClone(preset.base), dataPart, mergeComponentArrays(preset.base, config ?? {}));
};
