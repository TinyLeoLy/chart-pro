<!-- useChart 运行期配置：config/seriesOptions 快照——增量合并、null 删除、reset 回滚 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>useChart · 运行期配置快照</h3>
			<p>
				<code>setConfig</code> / <code>setSeriesOptions</code> 传增量：未提及的字段保留（先改轴名再开关缩放条，轴名始终不丢）；
				字段显式传 <code>null</code> = 从快照删除（组件随 replaceMerge 移除、样式回落预设）；
				<code>resetConfig</code> / <code>resetSeriesOptions</code> 整体替换，不传 = 回滚创建期。
			</p>
		</header>
		<div class="demo-toolbar">
			<button class="demo-btn" @click="renameAxis">setConfig 改轴名</button>
			<button class="demo-btn" @click="toggleZoom">{{ zoomOn ? 'setConfig dataZoom:null' : 'setConfig 开缩放条' }}</button>
			<button class="demo-btn" @click="toggleLine">{{ lineOn ? 'setSeriesOptions null 还原柱' : 'setSeriesOptions 柱→线' }}</button>
			<button class="demo-btn" @click="resetAll">reset 回滚创建期</button>
			<span class="demo-tag">当前：{{ stateLabel }}</span>
		</div>
		<div class="demo-chart">
			<div :ref="chart.el" style="width: 100%; height: 100%"></div>
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useChart } from '../../src/index';
import { genCategories, genSeries } from '../mock-data';

const props = defineProps<{ theme: string }>();

/** 数据量较大（缩放条有意义的场景）；key 为稳定寻址标识，name 仅为展示 */
const data = {
	x: genCategories(14),
	series: [genSeries('事件数量', 14, 60, 'eventCount'), genSeries('办结数量', 14, 40, 'doneCount')],
};

// 创建期入参即初始快照：轴名（万）、「事件数量」按 key 注入柱宽 24
const chart = useChart({
	type: 'bar',
	config: { yAxis: { name: '（万）' } },
	seriesOptions: { eventCount: { barMaxWidth: 24 } },
	initialData: data,
	theme: props.theme,
});

// 主题切换联动：遮罩即时变色，图表配色随 option 重建带入
watch(
	() => props.theme,
	(theme) => chart.setTheme(theme),
);

const zoomOn = ref(false);
const lineOn = ref(false);
const axisRenamed = ref(false);

const stateLabel = computed(
	() => `轴名${axisRenamed.value ? '（个）' : '（万）'} · ${zoomOn.value ? '有缩放' : '无缩放'} · ${lineOn.value ? '折线' : '柱状'}`,
);

/** 增量合并：只写轴名，快照里已设的其他字段（缩放条/grid）原样保留 */
const renameAxis = () => {
	axisRenamed.value = !axisRenamed.value;
	chart.setConfig({ yAxis: { name: axisRenamed.value ? '（个）' : '（万）' } });
};

/** 开：增量加缩放条并给 grid 让位；关：null 显式删除——缩放条随 replaceMerge 移除，grid 覆盖同步删除回落预设 */
const toggleZoom = () => {
	zoomOn.value = !zoomOn.value;
	if (zoomOn.value) {
		chart.setConfig({ dataZoom: [{ type: 'slider', height: 18, bottom: 10 }], grid: { bottom: 50 } });
	} else {
		chart.setConfig({ dataZoom: null, grid: null });
	}
};

/** 序列类型切换：目标类型预设打底（折线自带 smooth/symbol）；null 删除该序列注入，回落柱状模板 */
const toggleLine = () => {
	lineOn.value = !lineOn.value;
	chart.setSeriesOptions(lineOn.value ? { eventCount: { type: 'line' } } : { eventCount: null });
};

/** 整体替换快照；不传 = 回滚创建期 config / seriesOptions */
const resetAll = () => {
	chart.resetConfig();
	chart.resetSeriesOptions();
	axisRenamed.value = false;
	zoomOn.value = false;
	lineOn.value = false;
};
</script>
