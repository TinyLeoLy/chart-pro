/**
 * echarts 按需注册：本包用到的图表/组件/能力一次性注册，幂等。
 * 与旧 chart 包的 core.ts 职责相同，但改为惰性调用（首次 init 时执行），
 * 避免包 import 即产生副作用，方便宿主项目自行控制注册范围。
 */
import * as echarts from 'echarts/core';
import { BarChart, LineChart } from 'echarts/charts';
import {
	DataZoomComponent,
	GridComponent,
	LegendComponent,
	MarkLineComponent,
	MarkPointComponent,
	TitleComponent,
	TooltipComponent,
} from 'echarts/components';
import { LabelLayout, UniversalTransition } from 'echarts/features';
import { CanvasRenderer } from 'echarts/renderers';

/** 是否已完成注册（模块级标记，保证幂等） */
let registered = false;

/**
 * 确保 echarts 所需模块已注册（首次调用生效，后续调用直接返回）
 */
export const ensureEChartsRegistered = (): void => {
	if (registered) return;
	echarts.use([
		// 图表
		BarChart,
		LineChart,
		// 组件
		GridComponent,
		TooltipComponent,
		LegendComponent,
		DataZoomComponent,
		TitleComponent,
		MarkPointComponent,
		MarkLineComponent,
		// 能力与渲染器
		LabelLayout,
		UniversalTransition,
		CanvasRenderer,
	]);
	registered = true;
};
