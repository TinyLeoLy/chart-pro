/** preset-atoms 纯函数测试：原子配置工厂的主题 token 接线 */
import { describe, it, expect } from 'vitest';
import { baseGrid, baseLegend, baseXAxis, baseYAxis, baseTooltip } from './preset-atoms';
import light from '../theme/light';
import type { TThemeTokens } from '../types/theme';

const tokens: TThemeTokens = light;

describe('baseGrid', () => {
	it('返回 containLabel 网格默认值', () => {
		const grid = baseGrid() as Record<string, unknown>;
		expect(grid.containLabel).toBe(true);
		expect(grid.left).toBeDefined();
		expect(grid.top).toBeDefined();
	});
});

describe('baseLegend', () => {
	it('文字颜色取自主题 token', () => {
		const legend = baseLegend(tokens) as { textStyle: { color: string }; top: number };
		expect(legend.textStyle.color).toBe(tokens.legendTextColor);
		expect(legend.top).toBeGreaterThan(0);
	});
});

describe('baseXAxis', () => {
	it('类目轴：标签/轴线颜色取自主题 token，刻度线隐藏', () => {
		const axis = baseXAxis(tokens) as Record<string, Record<string, Record<string, unknown>>>;
		expect(axis.type).toBe('category');
		expect(axis.axisLabel.color).toBe(tokens.axisLabelColor);
		expect(axis.axisLine.lineStyle.color).toBe(tokens.axisLineColor);
		expect(axis.axisTick.show).toBe(false);
	});
});

describe('baseYAxis', () => {
	it('数值轴：分隔线为虚线且颜色取自主题 token，轴线隐藏', () => {
		const axis = baseYAxis(tokens) as Record<string, Record<string, Record<string, unknown>>>;
		expect(axis.type).toBe('value');
		expect(axis.splitLine.lineStyle.color).toBe(tokens.splitLineColor);
		expect(axis.splitLine.lineStyle.type).toBe('dashed');
		expect(axis.axisLine.show).toBe(false);
		expect(axis.axisLabel.color).toBe(tokens.axisLabelColor);
	});
});

describe('baseTooltip', () => {
	it('柱状图使用 shadow 指示器，背景/文字色取自主题 token', () => {
		const tooltip = baseTooltip(tokens, 'shadow') as Record<string, Record<string, unknown>>;
		expect(tooltip.trigger).toBe('axis');
		expect(tooltip.axisPointer.type).toBe('shadow');
		expect(tooltip.backgroundColor).toBe(tokens.tooltipBgColor);
		expect(tooltip.textStyle.color).toBe(tokens.tooltipTextColor);
	});

	it('折线图使用 line 指示器', () => {
		const tooltip = baseTooltip(tokens, 'line') as Record<string, Record<string, unknown>>;
		expect(tooltip.axisPointer.type).toBe('line');
	});
});
