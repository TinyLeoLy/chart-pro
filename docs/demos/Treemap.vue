<!-- 矩形树图：层级数据直通（合同即 echarts 树结构的最小形态） -->
<template>
	<div class="demo">
		<div class="demo__chart">
			<ChartPro type="treemap" :data="treemapData" :theme="theme" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { ChartPro } from '../../src/index';
import { TREEMAP_DATA } from '../../playground/mock-data';

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' });

const treemapData = TREEMAP_DATA;
</script>

<style scoped>
.demo {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.demo__chart {
	flex: 1;
	min-height: 0;
}
</style>
