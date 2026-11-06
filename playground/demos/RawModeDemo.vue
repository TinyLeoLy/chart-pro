<!-- raw 模式：dataset + encode —— config 即 option 本体，预设网格/tooltip 与主题配色仍打底 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>raw 模式 · dataset + encode</h3>
			<p>
				专家接管档：<code>mode="raw"</code> 跳过数据合同生成，config 里直接写原生 echarts
				（dataset 表 + encode 维度映射，transform 管道同理）；预设网格/tooltip 与主题调色板仍然生效——
				不用合同，但不失去包装层的基础体验。
			</p>
		</header>
		<div class="demo-chart">
			<ChartPro type="line" mode="raw" :config="rawOption" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { ChartPro } from '../../src/index';

defineProps<{ theme: string }>();

// 原生 echarts 写法：dataset 表 + encode 维度映射；xAxis 无需 data（类目由 encode 维度提供）
const rawOption = {
	dataset: {
		source: [
			['月份', '收入', '支出'],
			['1月', 120, 80],
			['2月', 200, 140],
			['3月', 150, 90],
			['4月', 180, 120],
		],
	},
	xAxis: { type: 'category' },
	yAxis: {},
	series: [
		{ type: 'line', name: '收入', encode: { x: 0, y: 1 }, smooth: true },
		{ type: 'line', name: '支出', encode: { x: 0, y: 2 }, smooth: true },
	],
};
</script>
