/**
 * 渐变工具：生成 echarts 原生渐变对象（linearGradient / radialGradient）。
 * 产物可直接赋给任何接受颜色的原生字段——seriesOptions.序列.itemStyle.color、
 * areaStyle.color、config.color 等，经配置直通注入，不发明新配置。
 * 迁移自旧包 tools.ts 的 linearGradient / radialGradient（签名与行为保持一致）。
 */
import { graphic } from 'echarts/core';
import type { GradientColorStop } from '../types/chart-option';

/** 线性渐变默认方向：上 → 下 */
const DEFAULT_LINEAR_OFFSET: [number, number, number, number] = [0, 0, 0, 1];
/** 径向渐变默认：圆心 (0, 0)，半径 1 */
const DEFAULT_RADIAL_OFFSET: [number, number, number] = [0, 0, 1];

/**
 * 线性渐变
 * @param colors 色标（offset 0~1 + 颜色）
 * @param offset 渐变方向 [x, y, x2, y2]，默认上 → 下
 * @returns echarts 渐变对象，可直接赋给 itemStyle.color / areaStyle.color / config.color 等
 */
export const linearGradient = (
	colors: GradientColorStop[] = [],
	offset: [number, number, number, number] = DEFAULT_LINEAR_OFFSET,
): InstanceType<(typeof graphic)['LinearGradient']> => {
	const [x, y, x2, y2] = offset;
	return new graphic.LinearGradient(x, y, x2, y2, colors);
};

/**
 * 径向渐变
 * @param colors 色标（offset 0~1 + 颜色）
 * @param offset 圆心与半径 [x, y, r]，默认 (0, 0, 1)
 * @returns echarts 渐变对象，可直接赋给 itemStyle.color / areaStyle.color / config.color 等
 */
export const radialGradient = (
	colors: GradientColorStop[] = [],
	offset: [number, number, number] = DEFAULT_RADIAL_OFFSET,
): InstanceType<(typeof graphic)['RadialGradient']> => {
	const [x, y, r] = offset;
	return new graphic.RadialGradient(x, y, r, colors);
};
