<!--
ChartPro：声明式图表组件（推荐入口，覆盖绝大多数业务场景）。

设计要点（与 docs/architecture.md 对应）：
- 单向数据流：props(data/config/theme/loading) → buildOption → engine，业务永远不需要接触 option 内部；
- 配置直通：config 即原生 echarts option 片段，无自有配置语言；
- 三态自动化：loading > empty > chart 由 resolveChartState 判定，业务不做互斥编排；
- 自适应：autoFit 时由 ResizeObserver 驱动懒 init 与 resize（弹性布局竞态自愈）；
- 事件透传：CHART_EVENTS 统一订阅并原样 emit；ready 事件暴露引擎作为逃生舱；
- 资源回收：组件卸载自动 dispose（作用域托管，业务无需手动清理）。
-->
<template>
	<div ref="rootEl" class="chart-pro" :class="`chart-pro--${theme}`"></div>
</template>

<script setup lang="ts">
import { onScopeDispose, ref, shallowRef, watch, watchEffect } from 'vue';
import type { CategoryChartData } from '../types/chart-data';
import type { TChartConfig, TChartEventName, TChartType } from '../types/chart-option';
import { CHART_EVENTS } from '../types/chart-option';
import { buildOption } from '../utils/build-option';
import { resolveChartState } from '../utils/state-machine';
import { validateCategoryChartData } from '../utils/validate-chart-data';
import { ChartEngine } from '../core/chart-engine';
import { useChartResize } from '../composables/use-chart-resize';

/** 组件 props 定义（data/type 必填，其余均有默认值） */
interface Props {
	/** 图表类型 */
	type: TChartType;
	/** 数据合同（必填；序列 name 需唯一） */
	data: CategoryChartData;
	/** 原生 echarts 配置片段，直通合并 */
	config?: TChartConfig;
	/** 主题名 */
	theme?: string;
	/** 取数进行中标记（驱动 loading 遮罩） */
	loading?: boolean;
	/** 空态文案 */
	emptyText?: string;
	/** 空态插图：true 内置插画（默认）；string 为自定义图片 URL；false 不显示。响应式更新（setEmptyImage） */
	emptyImage?: boolean | string;
	/** 是否随容器自适应尺寸；false 时挂载即渲染且不监听容器变化 */
	autoFit?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
	config: () => ({}),
	theme: 'light',
	loading: false,
	emptyText: '暂无数据',
	emptyImage: true,
	autoFit: true,
});

const emit = defineEmits<{
	(e: 'ready', engine: ChartEngine): void;
	(e: TChartEventName, payload: unknown): void;
}>();

const rootEl = ref<HTMLElement | null>(null);
const engine = shallowRef<ChartEngine | null>(null);

// 系统边界校验（仅开发期）：数据合同不合法时给出可定位的警告，而不是静默渲染错误图表
watchEffect(() => {
	if (!import.meta.env.DEV) return;
	const result = validateCategoryChartData(props.data);
	if (!result.valid) {
		console.warn(`[chartPro] data props 校验失败：${result.reason}`);
	}
});

// 容器就绪 → 创建引擎、订阅透传事件（容器约定稳定，随组件生命周期创建一次）
watch(
	rootEl,
	(el) => {
		if (!el || engine.value) return;
		const instance = new ChartEngine({
			el,
			theme: props.theme,
			emptyText: props.emptyText,
			emptyImage: props.emptyImage,
		});
		CHART_EVENTS.forEach((event) => instance.on(event, (payload) => emit(event, payload)));
		if (!props.autoFit) instance.init();
		engine.value = instance;
		emit('ready', instance);
	},
	{ flush: 'post', immediate: true },
);

// autoFit：RO 首帧回调（容器有尺寸）触发懒 init，后续容器变化自动 resize
if (props.autoFit) {
	useChartResize(rootEl, () => engine.value?.handleResize());
}

// 数据/配置/主题 → 完整 option → 应用（theme 切换无需重建实例：配色随 option 更新）
watchEffect(() => {
	const instance = engine.value;
	// 边界：必填 data 缺失时 Vue 已发出必填警告，跳过渲染避免崩溃应用整树
	if (!instance || !props.data) return;
	instance.setTheme(props.theme);
	instance.applyOption(
		buildOption({ type: props.type, data: props.data, config: props.config, theme: props.theme }),
	);
});

// loading + 数据 → 三态同步（互斥逻辑收敛在引擎内）
watchEffect(() => {
	const instance = engine.value;
	if (!instance || !props.data) return;
	instance.setEmptyText(props.emptyText);
	instance.setEmptyImage(props.emptyImage);
	instance.syncState(resolveChartState({ loading: props.loading, data: props.data }));
});

// 卸载自动回收（引擎销毁 echarts 实例、遮罩与事件；RO 由其自身的作用域清理托管）
onScopeDispose(() => engine.value?.dispose());

/** 逃生舱：获取底层引擎（极端定制场景使用，日常业务不应依赖） */
const getInstance = (): ChartEngine | null => engine.value;

/** 手动同步尺寸（autoFit 关闭或容器尺寸被动变化时使用） */
const resize = (): void => engine.value?.handleResize();

defineExpose({ getInstance, resize });
</script>

<style scoped>
.chart-pro {
	width: 100%;
	height: 100%;
	min-width: 0;
	min-height: 0;
}
</style>
