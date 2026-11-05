/**
 * 图表数据合同：业务与图表库之间唯一的数据接口。
 *
 * 设计原则：合同描述「画一张图所需的最小信息」，与任何后端接口格式无关；
 * 后端数据由业务侧适配函数转换为该合同（见 docs/usage.md）。
 */

/** 单条命名序列；name 在同一图表内需唯一（作为 series 稳定 id 的生成依据） */
export interface ChartSeriesItem {
	name: string;
	/** 与 x 轴类目一一对应；null 表示该点缺数/断点 */
	values: Array<number | null>;
}

/** 类目型图表（柱状图/折线图）的数据合同 */
export interface CategoryChartData {
	/** x 轴类目 */
	x: string[];
	/** 命名序列集合 */
	series: ChartSeriesItem[];
}

/** 折线图数据（当前与类目型合同一致） */
export type LineData = CategoryChartData;

/** 柱状图数据（当前与类目型合同一致） */
export type BarData = CategoryChartData;

/** 所有图表类型数据合同的联合；后续饼图/热力图在此扩展 */
export type ChartData = CategoryChartData;
