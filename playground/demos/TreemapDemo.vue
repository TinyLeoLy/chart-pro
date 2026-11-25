<!-- 矩形树图：层级数据直通（合同即 echarts 树结构的最小形态） -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>矩形树图 · 库存层级</h3>
			<p>层级数据本身就是最小形态——合同直通 echarts 树结构，不做二次转换；面积映射 value，下钻由面包屑承载。</p>
		</header>
		<div class="demo-chart">
			<ChartPro type="treemap" :data="treemapData" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { ChartPro } from '../../src/index';
import { TREEMAP_DATA } from '../mock-data';

defineProps<{ theme: string }>();

const treemapData = TREEMAP_DATA;
</script>
