<!-- 柱状图 · 数据量切换：>12 条自动出现 dataZoom，减少时通过 dataZoom:null 移除（不再过滤数据） -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>柱状图 · 数据量切换与 dataZoom 增删</h3>
			<p>超过 12 条自动展示底部缩放条；切回少量数据时以 <code>dataZoom: null</code> 显式删除组件（隐藏的 dataZoom 仍会过滤数据，必须移除）。</p>
		</header>
		<div class="demo-toolbar">
			<button
				v-for="size in sizes"
				:key="size"
				:class="['demo-btn', { active: count === size }]"
				@click="count = size"
			>
				{{ size }} 条
			</button>
			<span class="demo-tag">dataZoom：{{ hasZoom ? 'slider' : 'null（已移除）' }}</span>
		</div>
		<div class="demo-chart">
			<ChartPro type="bar" :data="data" :config="config" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChartPro } from '../../src/index';
import { genCategories, genSeries } from '../mock-data';

defineProps<{ theme: string }>();

const sizes = [5, 12, 25];
const count = ref(12);
const hasZoom = computed(() => count.value > 12);
const data = computed(() => ({
	x: genCategories(count.value),
	series: [genSeries('事件数量', count.value, 40)],
}));
const config = computed(() =>
	hasZoom.value ? { dataZoom: [{ type: 'slider', height: 16, bottom: 2 }] } : { dataZoom: null },
);
</script>
