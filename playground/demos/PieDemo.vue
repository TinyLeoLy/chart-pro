<!-- 饼图：占比展示；seriesOptions 一行切环形图（radius 注入） -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>饼图 · 占比与环形切换</h3>
			<p>合同只提供扇区集合（name + value）；打开环形后通过 seriesOptions 按名注入 <code>radius: ['40%', '62%']</code>——原生字段直通，不发明配置。</p>
		</header>
		<div class="demo-toolbar">
			<button class="demo-btn" :class="{ active: ring }" @click="ring = !ring">
				{{ ring ? '环形图' : '标准饼图' }}
			</button>
		</div>
		<div class="demo-chart">
			<ChartPro type="pie" :data="pieData" :series-options="seriesOptions" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChartPro } from '../../src/index';
import type { TSeriesOptions } from '../../src/index';
import { PIE_DATA } from '../mock-data';

defineProps<{ theme: string }>();

const ring = ref(false);
const seriesOptions = computed<TSeriesOptions>(() =>
	ring.value ? { 访问来源: { radius: ['40%', '62%'] as const } } : ({} as TSeriesOptions),
);
const pieData = PIE_DATA;
</script>
