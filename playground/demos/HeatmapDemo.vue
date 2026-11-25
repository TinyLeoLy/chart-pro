<!-- 热力图：x/y 双类目 + [x 下标, y 下标, 值] 三元组；visualMap 颜色梯度取自主题调色板 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>热力图 · 时段客流密度</h3>
			<p>x / y 双类目 + [x 下标, y 下标, 值] 三元组；颜色梯度由预设 visualMap 从主题调色板派生（0-100，业务可经 config 覆盖 min/max）。</p>
		</header>
		<div class="demo-chart">
			<ChartPro type="heatmap" :data="heatmapData" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { ChartPro } from '../../src/index';
import { HEATMAP_DATA } from '../mock-data';

defineProps<{ theme: string }>();

const heatmapData = HEATMAP_DATA;
</script>
