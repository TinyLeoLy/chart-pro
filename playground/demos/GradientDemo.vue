<!-- 渐变 · 原生渐变配色（linearGradient 工具）：
     柱状图 = linearGradient 纵向渐变（本色 → 半透明，经典柱体渐隐）；
     折线图 = linearGradient 面积渐变（本色 → 透明，经典面积渐隐）；
     产物为 echarts 原生渐变对象，经 seriesOptions 注入序列级字段；
     开关切换「纯色 ↔ 渐变」对照——两种状态都是显式赋值（合并语义：覆盖即生效） -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>渐变 · linearGradient</h3>
			<p>
				<code>linearGradient</code> 工具生成 echarts 原生线性渐变对象，经 <code>seriesOptions</code>
				注入序列级字段：柱体纵向渐变（本色 → 半透明）、折线面积渐隐。颜色取主题调色板派生
				（本色 → 半透明），渐变对象为 echarts 原生结构，不发明配置。
			</p>
		</header>
		<div class="demo-toolbar">
			<button class="demo-btn" :class="{ active: gradient }" @click="gradient = !gradient">
				渐变：{{ gradient ? '开' : '关' }}
			</button>
		</div>
		<div class="demo-chart">
			<ChartPro type="bar" :data="chartData" :series-options="seriesOptions" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChartPro, getTheme, linearGradient } from '../../src/index';
import type { CategoryChartData, TSeriesOptions } from '../../src/index';
import { genCategories, genSeries } from '../mock-data';

const props = defineProps<{ theme: string }>();

const gradient = ref(true);
const chartData: CategoryChartData = {
	x: genCategories(7),
	series: [genSeries('销售额', 7, 200)],
};

// 纯色 ↔ 渐变都是显式赋值（seriesOptions 合并语义：覆盖即生效，不存在「删除后残留」问题）；
// 渐变色取主题调色板首色派生（本色 → 半透明），实际项目可按需扩展色标
const seriesOptions = computed<TSeriesOptions>(() => {
	const color = getTheme(props.theme).palette[0];
	return {
		销售额: {
			itemStyle: {
				color: gradient.value
					? linearGradient([
							{ offset: 0, color },
							{ offset: 1, color: `${color}4D` },
						])
					: color,
			},
		},
	};
});
</script>
