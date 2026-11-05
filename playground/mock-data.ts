/**
 * 演示用 mock 数据：模拟各项目形态各异的后端返回，
 * 统一由适配函数转换为 chartPro 的数据合同（库不感知后端格式）。
 */
import type { CategoryChartData, ChartSeriesItem } from '../src/index';

/** 生成 n 个日期类目 */
export const genCategories = (n: number): string[] =>
	Array.from({ length: n }, (_, index) => `${index + 1}日`);

/** 生成一条有波动的命名序列 */
export const genSeries = (name: string, n: number, base: number): ChartSeriesItem => ({
	name,
	values: Array.from(
		{ length: n },
		(_, index) => Math.round(base + Math.sin(index / 2) * base * 0.35 + (index % 3) * 3),
	),
});

/** 三个业务维度：序列数量与 x 轴长度各不相同（用于演示收缩与 x 轴残留修复） */
export const DIMENSIONS: Record<string, CategoryChartData> = {
	单价: {
		x: genCategories(8),
		series: [genSeries('批发价', 8, 20), genSeries('零售价', 8, 26), genSeries('均价', 8, 23)],
	},
	营业额: {
		x: genCategories(4),
		series: [genSeries('门店营业额', 4, 300)],
	},
	客流: {
		x: genCategories(6),
		series: [genSeries('购物人数', 6, 120), genSeries('会员人数', 6, 60)],
	},
};

/** 模拟后端接口：延迟后返回指定维度数据（慢接口用于演示竞态丢弃） */
export const fetchDimension = (key: string, delay = 600): Promise<CategoryChartData> =>
	new Promise((resolve) => {
		setTimeout(() => resolve(structuredClone(DIMENSIONS[key])), delay);
	});
