/** validate-chart-data 边界校验测试：仅在系统边界（组件 props）做数据形状校验 */
import { describe, it, expect } from 'vitest';
import { validateCategoryChartData } from './validate-chart-data';

describe('validateCategoryChartData', () => {
	it('合法数据通过校验', () => {
		const result = validateCategoryChartData({
			x: ['周一', '周二'],
			series: [{ name: '销量', values: [1, null] }],
		});
		expect(result.valid).toBe(true);
		expect(result.reason).toBe('');
	});

	it('非对象数据不通过', () => {
		expect(validateCategoryChartData(null).reason).toContain('对象');
		expect(validateCategoryChartData('str').valid).toBe(false);
	});

	it('x 不是字符串数组不通过', () => {
		const result = validateCategoryChartData({ x: [1, 2], series: [] });
		expect(result.valid).toBe(false);
		expect(result.reason).toContain('x');
	});

	it('series 不是数组不通过', () => {
		const result = validateCategoryChartData({ x: [], series: {} });
		expect(result.valid).toBe(false);
		expect(result.reason).toContain('series');
	});

	it('序列项不是对象不通过', () => {
		const result = validateCategoryChartData({ x: [], series: ['bad'] });
		expect(result.valid).toBe(false);
		expect(result.reason).toContain('序列');
	});

	it('序列 name 缺失或为空串不通过', () => {
		const missing = validateCategoryChartData({ x: [], series: [{ values: [1] }] });
		expect(missing.valid).toBe(false);
		expect(missing.reason).toContain('name');
		const empty = validateCategoryChartData({ x: [], series: [{ name: '', values: [1] }] });
		expect(empty.valid).toBe(false);
	});

	it('序列 values 不是数组不通过', () => {
		const result = validateCategoryChartData({ x: [], series: [{ name: 'a', values: 'no' }] });
		expect(result.valid).toBe(false);
		expect(result.reason).toContain('values');
	});

	it('values 含非法元素（非 number/null）不通过', () => {
		const result = validateCategoryChartData({ x: [], series: [{ name: 'a', values: [1, 'x'] }] });
		expect(result.valid).toBe(false);
		expect(result.reason).toContain('number');
	});

	it('序列名重复不通过（name 是 series 稳定 id 的依据）', () => {
		const result = validateCategoryChartData({
			x: [],
			series: [
				{ name: 'a', values: [1] },
				{ name: 'a', values: [2] },
			],
		});
		expect(result.valid).toBe(false);
		expect(result.reason).toContain('重复');
	});
});
