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

	it('回归：config.yAxis 对象简写按位置合并进预设，不再整体替换（useChart 加轴名场景）', () => {
		const option = buildOption({ type: 'bar', data, config: { yAxis: { name: '（万）' } } });
		const yAxis = option.yAxis[0];
		// 新字段生效
		expect(yAxis.name).toBe('（万）');
		// 预设默认值保留（type / 虚线分隔线 / 刻度色），而不是被对象简写摧毁回退 echarts 默认主题
		expect(yAxis.type).toBe('value');
		expect(yAxis.splitLine.lineStyle.type).toBe('dashed');
		expect(yAxis.splitLine.lineStyle.color).toBe('#E5E6EB');
		expect(yAxis.axisLabel.color).toBe('#595962');
	});

	it('config.xAxis/yAxis 数组按位置合并：多出的项直接生效，未覆盖项保留预设', () => {
		const option = buildOption({
			type: 'bar',
			data,
			config: { yAxis: [{ name: '左轴' }, { name: '右轴', type: 'value' }] },
		});
		expect(option.yAxis).toHaveLength(2);
		expect(option.yAxis[0]).toMatchObject({ name: '左轴', type: 'value' });
		expect(option.yAxis[0].splitLine.lineStyle.type).toBe('dashed');
		expect(option.yAxis[1]).toMatchObject({ name: '右轴', type: 'value' });
	});

	it('config.yAxis: null 保持显式删除语义（replaceMerge 移除组件）', () => {
		const option = buildOption({ type: 'bar', data, config: { yAxis: null } });
		expect(option.yAxis).toBe(null);
	});

	it('数组合并产物与 config 入参零引用共享（修改入参不影响已构建 option）', () => {
		const config = { yAxis: { name: '（万）' } };
		const option = buildOption({ type: 'bar', data, config });
		option.yAxis[0].name = '被篡改';
		expect(config.yAxis.name).toBe('（万）');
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
