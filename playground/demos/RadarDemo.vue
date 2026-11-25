<!-- 雷达图：indicators 定义维度，多序列对比；tooltip 按指标展开，cb 定制与其他类型同构 -->
<template>
	<section class="demo-card">
		<header class="demo-header">
			<h3>雷达图 · 维度对比与 tooltip 展开</h3>
			<p>
				indicators 定义五个能力维度（可带 max），每条序列的 values 与指标一一对应；多序列自动取主题调色板区分。
				hover tooltip 自动按指标展开为「指标名: 数值」多行（指标名经 series.dimensions 随数据透传，formatter 无需感知雷达形态）；
				打开单位定制：cb 对雷达行与其他类型的行同构生效。
			</p>
		</header>
		<div class="demo-toolbar">
			<button class="demo-btn" :class="{ active: withUnit }" @click="withUnit = !withUnit">
				数值加单位：{{ withUnit ? '开' : '关' }}
			</button>
			<span class="demo-tag">tooltip cb：unit = ' 分'</span>
		</div>
		<div class="demo-chart">
			<ChartPro type="radar" :data="radarData" :config="config" :theme="theme" />
		</div>
	</section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ChartPro, createTooltipFormatter, getTheme } from '../../src/index';
import { RADAR_DATA } from '../mock-data';

const props = defineProps<{ theme: string }>();

const withUnit = ref(false);
const radarData = RADAR_DATA;

// tooltip 定制与柱状/折线同构：同一工厂、同一 cb 语义（行名 = 指标名），主题随切换重建。
// ★ 雷达必须传 indicators（行名上下文）：缺失时维度数组会退化为 join 展示
const config = computed(() => ({
	tooltip: {
		formatter: createTooltipFormatter(getTheme(props.theme), {
			indicators: radarData.indicators,
			cb: withUnit.value ? () => ({ unit: ' 分' }) : undefined,
		}),
	},
}));
</script>
