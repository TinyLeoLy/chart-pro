<!-- 折线图 · tab 切换维度：序列数量 3→1→2 与 x 轴长度同时变化，验证无残留/无脏数据 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>折线图 · tab 切换数据维度</h3>
			<p>
				三个维度序列数量与 x 轴长度均不同；切到「营业额」（1 序列/短 x 轴）时旧序列与旧 x
				轴自动清除（replaceMerge）。
			</p>
		</header>
		<div class="demo-toolbar">
			<button
				v-for="key in dimensionKeys"
				:key="key"
				:class="['demo-btn', { active: active === key }]"
				@click="select(key)"
			>
				{{ key }}
			</button>
			<span class="demo-tag">当前：{{ currentLabel }}</span>
		</div>
		<div class="demo-chart">
			<ChartPro type="line" :data="data" :loading="loading" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ChartPro, createRequestSequencer } from '../../src/index';
import type { CategoryChartData } from '../../src/index';
import { DIMENSIONS, fetchDimension } from '../mock-data';

defineProps<{ theme: string }>();

const dimensionKeys = Object.keys(DIMENSIONS);
const active = ref(dimensionKeys[0]);
const loading = ref(false);
const data = ref<CategoryChartData>(structuredClone(DIMENSIONS[dimensionKeys[0]]));
const currentLabel = ref(dimensionKeys[0]);
const sequencer = createRequestSequencer();

/** 切换维度：取数带时序控制，快速连点只应用最后一次响应 */
const select = async (key: string) => {
	active.value = key;
	const token = sequencer.begin();
	console.log(token);
	// debugger;
	loading.value = true;
	const next = await fetchDimension(key);
	if (sequencer.isStale(token)) return;
	data.value = next;
	currentLabel.value = key;
	loading.value = false;
};
</script>

