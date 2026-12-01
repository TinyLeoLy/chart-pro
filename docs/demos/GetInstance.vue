<!-- 访问原生 echarts 实例：ref.getInstance().getChart() 导出图片 / dispatchAction 高亮 -->
<template>
	<div class="demo">
		<div class="demo__toolbar">
			<button class="demo__btn" @click="exportPng">导出 PNG</button>
			<button class="demo__btn" :class="{ active: highlighted }" @click="toggleSelect">
				dispatchAction 选中第 3 根柱：{{ highlighted ? '开' : '关' }}
			</button>
			<span class="demo__tag">select 状态与 hover 解耦：hover 只控制临时高亮，不影响选中；点击柱子也可切换选中</span>
		</div>
		<div class="demo__chart">
			<ChartPro ref="chartRef" type="bar" :data="data" :series-options="seriesOptions" :theme="theme" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ChartPro } from '../../src/index';
import type { CategoryChartData } from '../../src/index';
import { genCategories, genSeries } from '../../playground/mock-data';

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' });

const chartRef = ref<InstanceType<typeof ChartPro> | null>(null);
const highlighted = ref(false);

const data: CategoryChartData = {
	x: genCategories(6),
	series: [genSeries('销售额', 6, 200, 'sales')],
};

// 与 hover 解耦的固定高亮用 select 状态（echarts 5）：
// highlight / emphasis 与鼠标 hover 是同一个状态，hover 移开时的 downplay
// 会把程序化设置的 emphasis 一起清掉；select 状态独立于 hover，选中后不受鼠标影响。
// 系列需开 selectedMode，样式配在 select.itemStyle（都是原生序列字段）。
// 注意：点击柱子也会切换选中，这是 echarts 原生行为
const seriesOptions = {
	sales: {
		selectedMode: 'single',
		// 注意：echarts 给 bar 的 select 状态内置了默认描边 borderColor: '#212121'（近黑），
		// 只改 color 仍会有黑边，需显式覆盖掉
		select: { itemStyle: { color: '#F7BA1E', borderWidth: 0, borderColor: 'transparent' } },
	},
};

const getChart = () => chartRef.value?.getInstance()?.getChart() ?? null;

// 导出图片：getDataURL 只读，不触碰 option
const exportPng = () => {
	const chart = getChart();
	if (!chart) return;
	const url = chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: props.theme === 'dark' ? '#1e1e1e' : '#fff' });
	const a = document.createElement('a');
	a.href = url;
	a.download = 'chart.png';
	a.click();
};

// 派发动作：select / unselect 是原生选中动作，不走 setOption
const toggleSelect = () => {
	const chart = getChart();
	if (!chart) return;
	chart.dispatchAction({ type: highlighted.value ? 'unselect' : 'select', seriesIndex: 0, dataIndex: 2 });
	highlighted.value = !highlighted.value;
};
</script>

<style scoped>
.demo {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.demo__toolbar {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
}

.demo__btn {
	padding: 4px 14px;
	border: 1px solid var(--vp-c-border);
	border-radius: 4px;
	background: var(--vp-c-bg);
	color: var(--vp-c-text-2);
	font-size: 13px;
	cursor: pointer;
}

.demo__btn:hover {
	color: var(--vp-c-brand-1);
	border-color: var(--vp-c-brand-1);
}

.demo__btn.active {
	color: var(--vp-c-brand-1);
	border-color: var(--vp-c-brand-1);
	background: var(--vp-c-brand-soft);
}

.demo__tag {
	font-size: 12px;
	color: var(--vp-c-text-2);
}

.demo__chart {
	flex: 1;
	min-height: 0;
}
</style>
