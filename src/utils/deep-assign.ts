/**
 * 深拷贝与深合并：仅服务于「option 树」这一种数据形状（纯对象/数组/基元/函数）。
 *
 * 合并语义（与旧 chart 包 optionMerge 的关键差异）：
 * - 纯对象递归合并；
 * - 数组【整体替换】而不按索引合并——增删语义完全交给 echarts 的 merge/replaceMerge 处理，
 *   杜绝「自己的合并器追赶 echarts 合并语义」的双层合并器问题；
 * - 函数/null/基元直接覆盖（函数按引用保留，option 中的 formatter 无需也无法克隆）；
 * - source 中值为 undefined 的键跳过；
 * - 永不修改任何入参，产物与入参零引用共享（引擎可安全持有）。
 */

/** 判断是否为纯对象（排除数组/函数/null） */
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * 深拷贝 option 树：纯对象/数组递归拷贝，基元与函数按原值/引用返回
 * @param value 待拷贝的 option 树
 * @returns 与入参零引用共享的拷贝
 */
export const deepClone = <T>(value: T): T => {
	if (Array.isArray(value)) {
		return value.map((item) => deepClone(item)) as unknown as T;
	}
	if (isPlainObject(value)) {
		const result: Record<string, unknown> = {};
		for (const [key, val] of Object.entries(value)) {
			result[key] = deepClone(val);
		}
		return result as unknown as T;
	}
	return value;
};

/** 将 source 合并进 target（直接修改 target；调用方需保证两者均为受控拷贝） */
const mergeInto = (target: Record<string, unknown>, source: Record<string, unknown>): void => {
	for (const [key, value] of Object.entries(source)) {
		if (value === undefined) continue;
		if (isPlainObject(value) && isPlainObject(target[key])) {
			mergeInto(target[key] as Record<string, unknown>, value);
		} else {
			target[key] = value;
		}
	}
};

/**
 * 深合并：多个 source 依序覆盖到 target 的拷贝上，后者优先级更高
 * @param target 基础配置（通常为预设）
 * @param sources 依次覆盖的配置片段（通常为数据映射与用户 config）
 * @returns 全新的合并结果，不修改任何入参
 */
export const deepAssign = <T>(target: object, ...sources: object[]): T => {
	const result = deepClone(target) as Record<string, unknown>;
	for (const source of sources) {
		mergeInto(result, deepClone(source) as Record<string, unknown>);
	}
	return result as T;
};
