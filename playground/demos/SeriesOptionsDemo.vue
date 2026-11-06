<!-- 序列级配置 seriesOptions：柱线混合（按名覆盖 type/yAxisIndex）+ itemStyle 回调高亮峰值柱 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>seriesOptions · 序列级原生配置</h3>
			<p>
				合同只提供数据；「利润率」序列通过 <code>seriesOptions</code> 按名覆盖为折线并挂右轴（原生 echarts 字段直通，
				id 仍由合同管理）；打开高亮后用 <code>itemStyle</code> 回调按 dataIndex 把峰值柱涂金——数据项级样式不需要数据项对象。
			</p>
		</header>
		<div class="demo-toolbar">
			<button class="demo-btn" :class="{ active: highlight }" @click="highlight = !highlight">
				高亮峰值柱：{{ highlight ? '开' : '关' }}
			</button>
			<span class="demo-tag">seriesOptions：{{ highlight ? '利润率折线+右轴 · 销售额峰值回调' : '利润率折线+右轴' }}</span>
		</div>
		<div class="demo-chart">
			<ChartPro type="bar" :data="data" :series-options="seriesOptions" :config="config" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChartPro } from '../../src/index';
import type { CategoryChartData, TSeriesOptions } from '../../src/index';
import { genCategories, genSeries } from '../mock-data';

defineProps<{ theme: string }>();

const highlight = ref(false);
const data: CategoryChartData = {
	x: genCategories(7),
	series: [genSeries('销售额', 7, 200), genSeries('利润率', 7, 30)],
};
const salesValues = data.series[0].values as number[];
const peakIndex = salesValues.indexOf(Math.max(...salesValues));

// 按序列名注入原生 echarts 序列字段：类型覆盖 + 右轴；峰值高亮用 itemStyle 回调（dataIndex 可用）
const seriesOptions = computed<TSeriesOptions>(() => {
	const base: TSeriesOptions = {
		利润率: { type: 'line', yAxisIndex: 1, smooth: true },
	};
	if (highlight.value) {
		// 演示从简：基色写死调色板首色，实际项目建议从主题 token 取
		base.销售额 = {
			itemStyle: {
				color: ({ dataIndex }: { dataIndex: number }) => (dataIndex === peakIndex ? '#F7BA1E' : '#3370FF'),
			},
		};
	}
	return base;
});

	// 双 y 轴：config 顶层直通（yAxis 数组按位置合并进预设，多出的第二轴直接生效）；
	// 次轴惯例隐藏分隔线（左轴虚线为唯一网格线，避免实线叠画）；
	// 图例水平居中；右轴 name '%' 用 align:'left' + 左内边距 8 与刻度数字左对齐
	// （name 默认居中于轴线，会偏左半个刻度宽；padding 8 对齐 axisLabel 的默认 margin）
	const config = {
		legend: { left: 'center' },
		yAxis: [
			{},
			{
				type: 'value',
				name: '%',
				position: 'right',
				splitLine: { show: false },
				nameTextStyle: { align: 'left', padding: [0, 0, 0, 8] },
			},
		],
	};
</script>
