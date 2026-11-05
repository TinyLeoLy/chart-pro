/**
 * 数据合同校验：仅在系统边界（组件 props / 对外注册 API）调用。
 * 内部函数间不重复校验——信任 TS 类型系统（见 docs/architecture.md 的防御性代码约定）。
 */

/** 校验结果：valid 为 false 时 reason 说明首个不合法原因 */
export interface DataValidationResult {
	valid: boolean;
	reason: string;
}

/** values 元素合法类型：number 或 null（null 表示断点/缺数） */
const isNumberOrNull = (value: unknown): boolean => value === null || typeof value === 'number';

/**
 * 校验类目型数据合同的形状
 * @param data 任意输入（通常来自组件 props）
 * @returns 校验结果；不合法时 reason 指向第一个错误
 */
export const validateCategoryChartData = (data: unknown): DataValidationResult => {
	if (typeof data !== 'object' || data === null) {
		return { valid: false, reason: 'data 必须是对象 { x: string[]; series: ChartSeriesItem[] }' };
	}
	const { x, series } = data as { x?: unknown; series?: unknown };

	if (!Array.isArray(x) || x.some((item) => typeof item !== 'string')) {
		return { valid: false, reason: 'data.x 必须为 string[]（x 轴类目）' };
	}
	if (!Array.isArray(series)) {
		return { valid: false, reason: 'data.series 必须为数组' };
	}

	const names = new Set<string>();
	for (const [index, item] of series.entries()) {
		if (typeof item !== 'object' || item === null) {
			return { valid: false, reason: `序列第 ${index} 项必须是对象（含 name / values）` };
		}
		const { name, values } = item as { name?: unknown; values?: unknown };
		if (typeof name !== 'string' || name === '') {
			return { valid: false, reason: `序列第 ${index} 项的 name 必须为非空字符串` };
		}
		if (!Array.isArray(values)) {
			return { valid: false, reason: `序列第 ${index} 项的 values 必须为数组` };
		}
		if (values.some((value) => !isNumberOrNull(value))) {
			return { valid: false, reason: `序列第 ${index} 项的 values 元素必须为 number 或 null` };
		}
		if (names.has(name)) {
			return { valid: false, reason: `序列名称重复：${name}（name 是 series 稳定 id 的依据，必须唯一）` };
		}
		names.add(name);
	}

	return { valid: true, reason: '' };
};
