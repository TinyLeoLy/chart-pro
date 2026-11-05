<!-- useChart 逃生舱：applyData 内置请求时序，慢接口响应自动丢弃 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>useChart · 请求竞态演示</h3>
			<p>先点「慢请求(1.5s)」再立刻点「快请求(0.3s)」：慢的旧响应到达后被自动丢弃，图表始终呈现最后一次点击的数据。</p>
		</header>
		<div class="demo-toolbar">
			<button class="demo-btn" @click="run('slow')">慢请求(1.5s) · 客流</button>
			<button class="demo-btn" @click="run('fast')">快请求(0.3s) · 单价</button>
			<span class="demo-tag">当前数据：{{ appliedLabel }}</span>
		</div>
		<div class="demo-chart">
			<div :ref="chart.el" style="width: 100%; height: 100%"></div>
		</div>
	</section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useChart } from '../../src/index';
import { fetchDimension } from '../mock-data';

const props = defineProps<{ theme: string }>();

const appliedLabel = ref('（空）');
const chart = useChart({ type: 'line', config: { yAxis: { name: '（万）' } }, theme: props.theme });

// 主题切换联动：遮罩即时变色，图表配色随 option 重建带入
watch(
	() => props.theme,
	(theme) => chart.setTheme(theme),
);

/** 发起一次取数：applyData 内部完成时序控制与 loading 驱动 */
const run = async (speed: 'slow' | 'fast') => {
	appliedLabel.value = `${speed === 'slow' ? '客流' : '单价'} 请求中…`;
	await chart.applyData(() => fetchDimension(speed === 'slow' ? '客流' : '单价', speed === 'slow' ? 1500 : 300));
	appliedLabel.value = chart.data.value.series.map((item) => item.name).join(' / ') || '（空）';
};
</script>
