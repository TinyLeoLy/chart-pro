<!-- 环形图 · 中心总量与图例清单（大屏常用形态，对齐生产组件 OverallCategoryProportionChart 的做法）：
     中心总量 = 饼图序列 label.position: 'center'（echarts 原生定位圆心，随 center/radius 自动跟随，
     数据项携带 total/labelName 展示字段供 formatter 从 params.data 读取）；
     右侧清单 = echarts 纵向图例 + 富文本三列（定宽对齐：名称 / 数值 / 占比）；
     联动（hover 高亮、点击显隐）为原生行为。无内容测量、无布局计算 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>环形图 · 中心总量与图例清单</h3>
			<p>
				大屏常用形态：环形 + 中心总量 + 右侧纵向图例。中心总量用序列
				<code>label.position: 'center'</code>（echarts 原生定位圆心，随 center / radius 自动跟随）；
				数据项携带 <code>total</code> / <code>labelName</code> 展示字段供 formatter 读取；
				图例为唯一清单（富文本三列定宽对齐：名称 / 数值 / 占比），hover / 点击联动均为原生行为。
				圆环中心左移（23%），与右侧图例构成视觉上居中的整体。
			</p>
		</header>
		<div class="demo-chart">
			<ChartPro type="pie" :data="chartData" :series-options="seriesOptions" :config="config" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { ChartPro, getTheme } from '../../src/index';
import type { PieData, TSeriesOptions } from '../../src/index';
import { PIE_DATA } from '../mock-data';

const props = defineProps<{ theme: string }>();

const total = computed(() => PIE_DATA.series[0].data.reduce((sum, slice) => sum + (slice.value ?? 0), 0));

// 业务侧适配：扇区携带 total / labelName 展示字段（合同校验只查 name / value，
// 附加字段原样透传到 echarts，中心 label 的 formatter 从 params.data 读取）
const chartData = computed<PieData>(() => ({
	series: [
		{
			name: PIE_DATA.series[0].name,
			data: PIE_DATA.series[0].data.map((slice) => ({
				...slice,
				total: total.value,
				labelName: '接入总量(条)',
			})),
		},
	],
}));

// 定长图例列（对齐生产组件做法）：三列宽度固定，换数据时按最长名称微调即可
const COLUMNS = { name: 56, value: 56, percent: 56 };
// 圆环中心左移：给右侧图例让出视觉重量，使「环 + 图例」整体居中（百分比值来自生产组件验证）
const RING_CENTER = ['33%', '50%'] as const;

// 序列形态：环形 + 中心 label（rich 用色取主题 token，随主题联动）
const seriesOptions = computed<TSeriesOptions>(() => {
	const t = getTheme(props.theme);
	return {
		[PIE_DATA.series[0].name]: {
			radius: ['62%', '80%'],
			center: RING_CENTER,
			avoidLabelOverlap: true,
			label: {
				show: true,
				position: 'center',
				formatter: (params: { data: { labelName: string; total: number } }) =>
					`{name|${params.data.labelName}}\n{total|${params.data.total.toLocaleString()}}`,
				rich: {
					name: { fontSize: 12, lineHeight: 20, color: t.legendTextColor },
					total: { fontSize: 22, lineHeight: 28, fontWeight: 600, color: t.legendTextColor },
				},
			},
			labelLine: { show: false },
		},
	};
});

// 图例：纵向靠右 + 富文本三列定宽（formatter 按名称查数值与占比）
const config = computed(() => {
	const t = getTheme(props.theme);
	return {
		legend: {
			orient: 'vertical',
			right: '15%',
			top: 'middle',
			icon: 'circle',
			itemWidth: 8,
			itemHeight: 8,
			itemGap: 14,
			formatter: (name: string) => {
				const slice = chartData.value.series[0].data.find((item) => item.name === name);
				if (!slice) return name;
				const percent = total.value ? (((slice.value ?? 0) / total.value) * 100).toFixed(2) : '0.00';
				return `{name|${name}}{value|${(slice.value ?? 0).toLocaleString()}}{percent|${percent} %}`;
			},
			textStyle: {
				color: t.legendTextColor,
				rich: {
					name: { color: t.legendTextColor, width: COLUMNS.name, align: 'left', fontSize: 12 },
					value: { color: t.legendTextColor, width: COLUMNS.value, align: 'right', fontSize: 12, fontWeight: 600 },
					percent: { color: t.legendTextColor, width: COLUMNS.percent, align: 'right', fontSize: 12 },
				},
			},
		},
	};
});
</script>

<style scoped>
.demo-chart {
	width: 100%;
	height: 100%;
	min-height: 240px;
}
</style>
