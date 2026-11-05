<!-- Tooltip formatter 定制工厂：cb 逐项覆盖 / colorImportant / hideTitle / hideMarker（切换组合查看效果） -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>Tooltip · formatter 定制工厂</h3>
			<p>
				createTooltipFormatter 产出 formatter 后经 config.tooltip.formatter 注入（函数直通）；预设默认形态已自动装配
				（marker 与图例同形状），需要定制内容时才使用工厂。
			</p>
		</header>
		<div class="demo-toolbar">
			<button
				v-for="mode in MODES"
				:key="mode.key"
				:class="['demo-btn', { active: active === mode.key }]"
				@click="active = mode.key"
			>
				{{ mode.label }}
			</button>
			<span class="demo-tag">悬停图表查看 tooltip 效果</span>
		</div>
		<div class="demo-chart">
			<ChartPro type="line" :data="data" :config="config" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChartPro, createTooltipFormatter, getTheme } from '../../src/index';
import type { TChartConfig } from '../../src/index';
import { DIMENSIONS } from '../mock-data';

/** 演示组合：默认（预设装配）/ cb 逐项定制 / 文字跟随序列色 / 隐藏标题与 marker */
const MODES = [
	{ key: 'default', label: '默认' },
	{ key: 'customize', label: 'cb 逐项定制' },
	{ key: 'seriesColor', label: '跟随序列色' },
	{ key: 'plain', label: '无标题无 marker' },
] as const;
type ModeKey = (typeof MODES)[number]['key'];

const props = defineProps<{ theme: string }>();

const active = ref<ModeKey>('default');
const data = structuredClone(DIMENSIONS['单价']);

/** 当前模式对应的 config 片段（config 直通，formatter 为工厂产出的函数；token 随主题联动） */
const config = computed<TChartConfig>(() => {
	switch (active.value) {
		case 'customize':
			return {
				tooltip: {
					formatter: createTooltipFormatter(getTheme(props.theme), {
						// 逐项定制：重命名 / 追加单位 / 单条隐藏 marker
						cb: (item) => ({
							seriesName: item.seriesName === '批发价' ? '出厂批发价' : item.seriesName,
							unit: ' 元/kg',
							hideMarker: item.seriesName === '均价',
						}),
					}),
				},
			};
		case 'seriesColor':
			return {
				tooltip: {
					formatter: createTooltipFormatter(getTheme(props.theme), { colorImportant: false }),
				},
			};
		case 'plain':
			return {
				tooltip: {
					formatter: createTooltipFormatter(getTheme(props.theme), { hideTitle: true, hideMarker: true }),
				},
			};
		default:
			return {};
	}
});
</script>
