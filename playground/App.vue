<!-- chartPro playground：柱状图/折线图实践演示（未接入业务代码） -->
<template>
	<div class="page" :class="`page--${theme}`">
		<header class="page-header">
			<div>
				<h1>chartPro Playground</h1>
				<p>声明式图表实践场：数据合同 + 配置直通 + 三态内置 + 增删组件自愈 + 请求时序控制</p>
			</div>
			<button class="demo-btn" @click="toggleTheme">主题：{{ theme }}</button>
		</header>

		<main class="page-body">
			<BarBasicDemo :theme="theme" />
			<LineDimensionDemo :theme="theme" />
			<BarZoomDemo :theme="theme" />
			<SeriesOptionsDemo :theme="theme" />
			<GradientDemo :theme="theme" />
			<RawModeDemo :theme="theme" />
			<RegisterDemo :theme="theme" />
			<PieDemo :theme="theme" />
			<DonutSummaryDemo :theme="theme" />
			<RadarDemo :theme="theme" />
			<HeatmapDemo :theme="theme" />
			<TreemapDemo :theme="theme" />
			<StateThemeDemo :theme="theme" />
			<UseChartDemo :theme="theme" />
			<RuntimeConfigDemo :theme="theme" />
			<TooltipFormatterDemo :theme="theme" />
			<LegendToggleDemo :theme="theme" />
			<GetInstanceDemo :theme="theme" />
			<LegendIconsDemo :theme="theme" />
			<HiddenTabDemo :theme="theme" />
		</main>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
// demo 单源在 docs/demos/（与文档站共用同一份文件，禁止复制副本），@demos 由 vite.config alias 指向
import BarBasicDemo from '@demos/BarBasic.vue';
import LineDimensionDemo from '@demos/LineDimension.vue';
import BarZoomDemo from '@demos/BarZoom.vue';
import SeriesOptionsDemo from '@demos/SeriesOptionsMixed.vue';
import GradientDemo from '@demos/Gradient.vue';
import RawModeDemo from '@demos/RawMode.vue';
import RegisterDemo from '@demos/RegisterExtend.vue';
import PieDemo from '@demos/PieRingToggle.vue';
import DonutSummaryDemo from '@demos/DonutSummary.vue';
import RadarDemo from '@demos/Radar.vue';
import HeatmapDemo from '@demos/Heatmap.vue';
import TreemapDemo from '@demos/Treemap.vue';
import StateThemeDemo from '@demos/ThreeStates.vue';
import UseChartDemo from '@demos/UseChartRace.vue';
import RuntimeConfigDemo from '@demos/UseChartRuntimeConfig.vue';
import TooltipFormatterDemo from '@demos/TooltipFormatter.vue';
import LegendToggleDemo from '@demos/LegendToggle.vue';
import GetInstanceDemo from '@demos/GetInstance.vue';
import LegendIconsDemo from '@demos/LegendIcons.vue';
import HiddenTabDemo from '@demos/HiddenTab.vue';

const theme = ref<'light' | 'dark'>('light');
const toggleTheme = () => {
	theme.value = theme.value === 'light' ? 'dark' : 'light';
};
</script>

<style>
* {
	box-sizing: border-box;
	margin: 0;
	padding: 0;
}

body {
	font-family: 'HarmonyOS Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.page {
	min-height: 100vh;
	padding: 24px;
	transition: background 0.2s;
}

.page--light {
	background: #f5f7fa;
	color: #1d2129;
}

.page--dark {
	background: #171e29;
	color: #dcdee9;
}

.page-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 20px;
}

.page-header h1 {
	font-size: 22px;
	margin-bottom: 6px;
}

.page-header p {
	font-size: 13px;
	opacity: 0.7;
}

.page-body {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(480px, 1fr));
	gap: 16px;
}

.demo-card {
	display: flex;
	flex-direction: column;
	gap: 12px;
	padding: 16px;
	border-radius: 8px;
	background: var(--card-bg);
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
	min-height: 380px;
}

.page--light .demo-card {
	--card-bg: #fff;
}

.page--dark .demo-card {
	--card-bg: #232a35;
	box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.demo-header h3 {
	font-size: 15px;
	margin-bottom: 4px;
}

.demo-header p {
	font-size: 12px;
	opacity: 0.65;
	line-height: 1.6;
}

.demo-header code {
	padding: 1px 5px;
	border-radius: 3px;
	background: rgba(51, 112, 255, 0.12);
	color: #3370ff;
}

.demo-toolbar {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
}

.demo-btn {
	padding: 5px 14px;
	font-size: 13px;
	border: 1px solid #3370ff;
	border-radius: 4px;
	background: transparent;
	color: #3370ff;
	cursor: pointer;
}

.demo-btn.active {
	background: #3370ff;
	color: #fff;
}

.demo-btn:hover {
	opacity: 0.85;
}

.demo-tag {
	font-size: 12px;
	opacity: 0.7;
}

.demo-chart {
	flex: 1;
	min-height: 240px;
}
</style>
