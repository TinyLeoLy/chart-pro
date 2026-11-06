/**
 * echarts 按需注册清单契约测试。
 * raw 模式（mode="raw"）开放了 dataset/encode 渲染路径，注册清单必须覆盖其组件依赖；
 * 此用例是对「注册清单完整性」的护栏——新增渲染能力时在此同步扩充断言。
 *
 * 注意：setup.ts 的 beforeEach 会 vi.clearAllMocks()，而注册有模块级幂等标记，
 * 因此全部断言收敛在单个用例内（首次注册后的 calls 快照上）。
 */
import { describe, it, expect, vi } from 'vitest';
import * as echartsCore from 'echarts/core';
import { DatasetComponent, VisualMapComponent } from 'echarts/components';
import { ensureEChartsRegistered } from './echarts-setup';

describe('ensureEChartsRegistered 注册清单', () => {
	it('包含 DatasetComponent 与 VisualMapComponent（raw 模式 dataset/encode 与 visualMap 配置的渲染依赖）', () => {
		ensureEChartsRegistered();
		// use 以单数组参数调用：calls = [[components]]，取 calls[0][0] 即组件清单
		const registered = vi.mocked(echartsCore.use).mock.calls[0]?.[0] ?? [];
		expect(registered).toContain(DatasetComponent);
		expect(registered).toContain(VisualMapComponent);
	});
});
