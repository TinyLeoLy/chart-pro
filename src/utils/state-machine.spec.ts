/** state-machine 纯函数测试：loading > empty > chart 三态判定 */
import { describe, it, expect } from 'vitest';
import { resolveChartState, isEmptyCategoryData } from './state-machine';
import type { CategoryChartData } from '../types/chart-data';

const data = (x: string[], series: Array<{ name: string; values: Array<number | null> }>): CategoryChartData => ({
	x,
	series,
});

describe('isEmptyCategoryData', () => {
	it('x 为空视为空', () => {
		expect(isEmptyCategoryData(data([], [{ name: 'a', values: [1] }]))).toBe(true);
	});

	it('series 为空视为空', () => {
		expect(isEmptyCategoryData(data(['周一'], []))).toBe(true);
	});

	it('所有序列的 values 长度为 0 视为空', () => {
		expect(isEmptyCategoryData(data(['周一'], [{ name: 'a', values: [] }]))).toBe(true);
	});

	it('values 全为 null 但长度非 0 不视为空（断点是合法业务值）', () => {
		expect(isEmptyCategoryData(data(['周一'], [{ name: 'a', values: [null, null] }]))).toBe(false);
	});

	it('存在任意非空序列即不为空', () => {
		expect(
			isEmptyCategoryData(
				data(['周一'], [
					{ name: 'a', values: [] },
					{ name: 'b', values: [1] },
				]),
			),
		).toBe(false);
	});
});

describe('resolveChartState', () => {
	it('loading 具有最高优先级，即使数据为空也展示 loading', () => {
		expect(resolveChartState({ loading: true, data: data([], []) })).toBe('loading');
	});

	it('非 loading 且数据为空时进入空态', () => {
		expect(resolveChartState({ loading: false, data: data([], []) })).toBe('empty');
	});

	it('数据正常时进入图表态', () => {
		expect(resolveChartState({ loading: false, data: data(['x'], [{ name: 'a', values: [1] }]) })).toBe('chart');
	});
});
