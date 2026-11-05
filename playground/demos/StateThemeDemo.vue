<!-- 三态与容器自适应：loading/空态声明式切换 + 拖动滑杆验证 ResizeObserver 自愈 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>三态切换与容器自适应</h3>
			<p>loading / 空态由 props 声明，互斥逻辑内置；拖动宽度滑杆，图表随容器（flex 布局）实时自适应。</p>
		</header>
		<div class="demo-toolbar">
			<button class="demo-btn" :class="{ active: loading }" @click="loading = !loading">
				loading：{{ loading ? '开' : '关' }}
			</button>
			<button class="demo-btn" :class="{ active: empty }" @click="empty = !empty">
				空数据：{{ empty ? '开' : '关' }}
			</button>
			<label class="demo-tag">
				容器宽度
				<input v-model.number="width" type="range" min="30" max="100" />
				{{ width }}%
			</label>
		</div>
		<div class="demo-chart demo-flex">
			<div class="flex-child" :style="{ width: `${width}%` }">
				<ChartPro
					type="bar"
					:data="empty ? emptyData : normalData"
					:loading="loading"
					empty-text="该维度暂无数据"
					:theme="theme"
				/>
			</div>
		</div>
	</section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ChartPro } from '../../src/index';
import type { CategoryChartData } from '../../src/index';
import { genCategories, genSeries } from '../mock-data';

defineProps<{ theme: string }>();

const loading = ref(false);
const empty = ref(false);
const width = ref(100);
const normalData: CategoryChartData = {
	x: genCategories(7),
	series: [genSeries('接入量', 7, 50), genSeries('发布量', 7, 30)],
};
const emptyData: CategoryChartData = { x: [], series: [] };
</script>

<style scoped>
.demo-flex {
	display: flex;
}

.flex-child {
	height: 100%;
	transition: width 0.2s ease-out;
}
</style>
