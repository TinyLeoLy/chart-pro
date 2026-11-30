# 快速上手

> 本文档与组件能力同步迭代：新增 props / 事件 / 图表类型时，同步更新对应表格与示例。

chartPro 的核心用法：**数据合同 + 配置直通**。业务只负责把后端数据转成合同形状，样式定制写原生 echarts 字段。

```vue
<template>
	<ChartPro
		type="bar"
		:data="chartData"
		:loading="loading"
		:config="{ yAxis: { name: '（次）' } }"
		@legendselectchanged="onLegendChange"
	/>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ChartPro } from '@/chartPro/src';
import type { CategoryChartData } from '@/chartPro/src';

const loading = ref(false);
const chartData = ref<CategoryChartData>({ x: [], series: [] });

// ① 适配函数：把「本项目」的后端返回转换为数据合同（项目私有，库不感知后端格式）
const toChartData = (resp: { labels?: string[]; names?: string[]; values?: number[][] }): CategoryChartData => ({
	x: resp.labels ?? [],
	series: (resp.names ?? []).map((name, i) => ({ name, values: resp.values?.[i] ?? [] })),
});

// ② 取数：loading 声明式驱动，改 data 即重渲染（tab/筛选场景请配合时序控制，见「常见场景」）
const fetch = async () => {
	loading.value = true;
	try {
		chartData.value = toChartData(await api());
	} finally {
		loading.value = false;
	}
};
</script>
```

## 下一步

- [数据合同](/guide/data-contract)——各图表类型的数据形状与空态规则
- [ChartPro 组件](/components/chart-pro)——Props / Events / config 约定
- [常见场景](/guide/scenarios)——tab 切换、dataZoom、序列定制、raw 模式等
