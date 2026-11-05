/** preset 纯函数测试：图表类型预设工厂（bar/line） */
import { describe, it, expect } from 'vitest';
import { getPreset } from './preset';
import light from '../theme/light';
import type { TThemeTokens } from '../types/theme';

const tokens: TThemeTokens = light;

describe('getPreset', () => {
	it('bar 预设：调色板/网格/图例/双轴/tooltip 齐备，seriesTemplate 为柱状模板', () => {
		const preset = getPreset('bar', tokens);
		expect(preset.base.color).toEqual(tokens.palette);
		expect(preset.base.grid).toBeDefined();
		expect(preset.base.legend).toBeDefined();
		expect(preset.base.xAxis).toHaveLength(1);
		expect(preset.base.yAxis).toHaveLength(1);
		expect(preset.base.tooltip).toBeDefined();
		expect(preset.seriesTemplate.type).toBe('bar');
		expect((preset.seriesTemplate as Record<string, unknown>).barMaxWidth).toBeDefined();
	});

	it('line 预设：seriesTemplate 为折线模板（smooth/圆形标记）', () => {
		const preset = getPreset('line', tokens);
		const template = preset.seriesTemplate as Record<string, unknown>;
		expect(template.type).toBe('line');
		expect(template.smooth).toBe(true);
		expect(template.symbol).toBe('circle');
		expect(preset.base.color).toEqual(tokens.palette);
	});

	it('每次调用返回全新对象（预设可被安全合并，无单例污染）', () => {
		const a = getPreset('bar', tokens);
		const b = getPreset('bar', tokens);
		expect(a).not.toBe(b);
		expect(a.base).not.toBe(b.base);
		expect(a.seriesTemplate).not.toBe(b.seriesTemplate);
	});
});
