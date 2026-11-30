<!-- 基础柱状图：type + data 两个 props 即成图（三态/主题/自适应开箱即用），config 注入 y 轴单位 -->
<template>
	<div class="demo">
		<div class="demo__chart">
			<ChartPro
				type="bar"
				:data="chartData"
				:theme="theme"
				:config="{ yAxis: { name: '（万元）' } }"
			/>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ChartPro } from '../../src/index';
import type { CategoryChartData } from '../../src/index';
import { genCategories, genSeries } from '../../playground/mock-data';

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' });

const chartData: CategoryChartData = {
	x: genCategories(7),
	series: [genSeries('销售额', 7, 200)],
};
</script>

<style scoped>
.demo {
	display: flex;
	flex-direction: column;
}

.demo__chart {
	flex: 1;
	min-height: 0;
}
</style>
