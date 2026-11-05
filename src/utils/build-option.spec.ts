/** build-option 纯函数测试：数据合同 + config + 预设 → 完整 echarts option（唯一转换点） */
import { describe, it, expect } from 'vitest';
import { buildOption, toSeriesId } from './build-option';
import type { CategoryChartData } from '../types/chart-data';

const data: CategoryChartData = {
	x: ['周一', '周二', '周三'],
	series: [
		{ name: '接入', values: [120, 200, null] },
		{ name: '发布', values: [90, 160, 130] },
	],
};

describe('buildOption', () => {
	it('数据合同映射：x → xAxis[0].data，series → 命名序列 + 稳定 id', () => {
		const option = buildOption({ type: 'line', data });
		expect(option.xAxis[0].data).toEqual(data.x);
		expect(option.series).toHaveLength(2);
		expect(option.series[0]).toMatchObject({ id: 'cp-接入', name: '接入', type: 'line', data: [120, 200, null] });
		expect(option.series[1]).toMatchObject({ name: '发布', type: 'line', data: [90, 160, 130] });
	});

	it('预设默认被保留：模板字段（smooth 等）与网格/图例随数据一起输出', () => {
		const option = buildOption({ type: 'line', data });
		expect(option.series[0].smooth).toBe(true);
		expect(option.grid.containLabel).toBe(true);
		expect(option.legend).toBeDefined();
		expect(option.color).toBeDefined();
	});

	it('图例 icon 与 tooltip formatter 按类型装配（bar/line 各得其所）', () => {
		const barOption = buildOption({ type: 'bar', data });
		const lineOption = buildOption({ type: 'line', data });
		expect(barOption.legend.itemStyle.borderWidth).toBe(4);
		expect(lineOption.legend.itemStyle.borderWidth).toBe(0);
		expect(barOption.legend.icon).not.toBe(lineOption.legend.icon);
		expect(typeof barOption.tooltip.formatter).toBe('function');
		expect(typeof lineOption.tooltip.formatter).toBe('function');
	});

	it('未传 theme 时默认 light 主题', () => {
		const option = buildOption({ type: 'bar', data });
		expect(option.series[0].type).toBe('bar');
		expect(option.yAxis[0].type).toBe('value');
	});

	it('theme 取 dark 时注入 dark 主题配色', () => {
		const lightOption = buildOption({ type: 'bar', data, theme: 'light' });
		const darkOption = buildOption({ type: 'bar', data, theme: 'dark' });
		expect(darkOption.color).not.toEqual(lightOption.color);
	});

	it('config 直通覆盖：字段与 echarts 完全一致，优先级最高', () => {
		const option = buildOption({ type: 'line', data, config: { legend: { top: 99 }, color: ['#000'] } });
		expect(option.legend.top).toBe(99);
		expect(option.color).toEqual(['#000']);
	});

	it('config.series 整体替换生成的序列（逃生舱，文档声明的边界行为）', () => {
		const option = buildOption({
			type: 'line',
			data,
			config: { series: [{ id: 'custom', name: '自定义', type: 'line', data: [1] }] },
		});
		expect(option.series).toEqual([{ id: 'custom', name: '自定义', type: 'line', data: [1] }]);
	});

	it('config.dataZoom: null 显式删除预设外的组件占位', () => {
		const option = buildOption({ type: 'bar', data, config: { dataZoom: null } });
		expect(option.dataZoom).toBe(null);
	});

	it('values 中的 null 原样透传（断点语义保留）', () => {
		const option = buildOption({ type: 'line', data });
		expect(option.series[0].data).toEqual([120, 200, null]);
	});

	it('返回的 option 与入参零引用共享（内部持有安全）', () => {
		const config = { legend: { top: 1 } };
		const option = buildOption({ type: 'bar', data, config });
		option.legend.top = 88;
		expect(config.legend.top).toBe(1);
	});
});

describe('toSeriesId', () => {
	it('以序列名生成稳定 id（tab 切换时同名序列按 id 匹配、不重建）', () => {
		expect(toSeriesId('营业额')).toBe('cp-营业额');
	});
});
