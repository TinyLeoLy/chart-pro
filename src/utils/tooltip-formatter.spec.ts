/** tooltip-formatter 纯函数测试：marker 按序列类型区分 + 旧包 tooltipFormatterHelper 全部入参语义 */
import { describe, it, expect } from 'vitest';
import { createTooltipFormatter, seriesMarker } from './tooltip-formatter';
import light from '../theme/light';
import type { TThemeTokens } from '../types/theme';
import type { TooltipItem } from './tooltip-formatter';

const tokens: TThemeTokens = light;

const baseItem: TooltipItem = {
	name: '周一',
	seriesName: '接入',
	seriesType: 'bar',
	color: '#3370FF',
	value: 120,
};

const lineItem: TooltipItem = { ...baseItem, seriesName: '发布', seriesType: 'line', color: '#53CDCD', value: 90 };

describe('seriesMarker', () => {
	it('line 序列渲染 10×3 扁条 marker，颜色取序列色', () => {
		const html = seriesMarker('line', '#3370FF');
		expect(html).toContain('width:10px');
		expect(html).toContain('height:3px');
		expect(html).toContain('border-radius:0');
		expect(html).toContain('background-color:#3370FF');
	});

	it('bar 序列渲染 8×8 圆角方块 marker', () => {
		const html = seriesMarker('bar', '#F7BA1E');
		expect(html).toContain('width:8px');
		expect(html).toContain('height:8px');
		expect(html).toContain('border-radius:1px');
		expect(html).toContain('background-color:#F7BA1E');
	});

	it('非字符串色值不注入 style（防呆，不拼出非法 CSS）', () => {
		expect(seriesMarker('bar', undefined)).toContain('background-color:');
		expect(seriesMarker('bar', undefined)).not.toContain('background-color:undefined');
	});

	it('其他序列类型返回空串（由 formatter 回退 echarts 默认 marker）', () => {
		expect(seriesMarker('pie', '#3370FF')).toBe('');
	});
});

describe('createTooltipFormatter · 默认行为（baseTooltip 装配形态）', () => {
	const formatter = createTooltipFormatter(tokens);

	it('数组入参：标题 + 每序列一行，marker 按序列类型渲染、文字色取主题 token', () => {
		const html = formatter([baseItem, lineItem])!;
		expect(html).toContain('周一');
		expect(html).toContain('接入:');
		expect(html).toContain('发布:');
		expect(html).toContain('width:8px'); // bar 序列 marker
		expect(html).toContain('width:10px'); // line 序列 marker
		expect(html).toContain(`color:${tokens.tooltipTextColor}`);
	});

	it('单对象入参（trigger: item 场景）：按单序列渲染', () => {
		const html = formatter(baseItem)!;
		expect(html).toContain('接入:');
		expect(html).toContain('width:8px');
	});

	it('null 值数据项被过滤，不渲染该行', () => {
		const html = formatter([baseItem, { ...lineItem, value: null }])!;
		expect(html).not.toContain('发布:');
		expect(html).toContain('接入:');
	});

	it('全部数据项为空值时不展示 tooltip（返回 undefined）', () => {
		expect(formatter([{ ...baseItem, value: null }])).toBeUndefined();
		expect(formatter([{ ...baseItem, value: undefined }])).toBeUndefined();
	});
});

describe('createTooltipFormatter · cb 逐项定制（旧包 tooltipFormatterHelper 语义）', () => {
	it('cb 覆盖 seriesName 与 unit', () => {
		const formatter = createTooltipFormatter(tokens, {
			cb: (item) => ({
				seriesName: item.seriesName === '接入' ? '接入量' : item.seriesName,
				unit: '万元',
			}),
		});
		const html = formatter([baseItem, lineItem])!;
		expect(html).toContain('接入量:');
		expect(html).not.toContain('接入:');
		expect(html).toContain('90万元'); // line 行值后接单位
		expect(html).toContain('120万元');
		expect(html).not.toContain('90<');
	});

	it('cb 返回 color 且 colorImportant: false 时，该行文字用 cb 色', () => {
		const formatter = createTooltipFormatter(tokens, {
			colorImportant: false,
			cb: (item) => (item.seriesName === '接入' ? { color: '#FF0000' } : {}),
		});
		const html = formatter([baseItem, lineItem])!;
		expect(html).toContain('color:#FF0000'); // 接入行用 cb 色
		expect(html).toContain(`color:${lineItem.color}`); // 发布行回退序列色
	});

	it('cb 单条 hideMarker 只隐藏该行 marker', () => {
		const formatter = createTooltipFormatter(tokens, {
			cb: (item) => (item.seriesName === '接入' ? { hideMarker: true } : {}),
		});
		const html = formatter([baseItem, lineItem])!;
		expect(html).not.toContain('width:8px'); // 接入行（bar）marker 隐藏
		expect(html).toContain('width:10px'); // 发布行（line）marker 保留
		expect(html).toContain('接入:'); // 行本身仍渲染
	});
});

describe('createTooltipFormatter · colorImportant / hideTitle / hideMarker', () => {
	it('colorImportant: false 且无 cb 时，文字跟随序列色', () => {
		const formatter = createTooltipFormatter(tokens, { colorImportant: false });
		const html = formatter([baseItem])!;
		expect(html).toContain('color:#3370FF');
		expect(html).not.toContain(`color:${tokens.tooltipTextColor}`);
	});

	it('hideTitle: true 不渲染标题行', () => {
		const formatter = createTooltipFormatter(tokens, { hideTitle: true });
		const html = formatter([baseItem])!;
		expect(html).not.toContain('周一</div>');
		expect(html).toContain('接入:');
	});

	it('hideMarker: true 隐藏全部 marker（含 echarts 默认 marker 回退）', () => {
		const formatter = createTooltipFormatter(tokens, { hideMarker: true });
		const pieItem: TooltipItem = { ...baseItem, seriesType: 'pie', marker: '<span class="default-marker"></span>' };
		const html = formatter([pieItem])!;
		expect(html).not.toContain('default-marker');
		expect(html).not.toContain('width:8px');
	});

	it('未知序列类型回退 echarts 默认 item.marker', () => {
		const formatter = createTooltipFormatter(tokens);
		const pieItem: TooltipItem = { ...baseItem, seriesType: 'pie', marker: '<span class="default-marker"></span>' };
		const html = formatter([pieItem])!;
		expect(html).toContain('default-marker');
	});

	it('cb 返回 null/undefined 时按无覆盖处理', () => {
		const formatter = createTooltipFormatter(tokens, { cb: () => undefined! });
		const html = formatter([baseItem])!;
		expect(html).toContain('接入:');
		expect(html).toContain(`color:${tokens.tooltipTextColor}`);
	});
});
