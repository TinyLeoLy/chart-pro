# 快速上手

本页介绍安装、渲染图表与基础定制三个步骤，深度定制、主题扩展等进阶内容见文末指引。

## 1. 安装

chartPro 以源码目录交付（无 npm 包），拷贝 `chartPro/` 到宿主项目，安装 peer 依赖即可：

```bash
npm install vue@^3.2 echarts@^5
```

包内只使用相对导入，不依赖宿主别名；样式全部内联，无外部 CSS 依赖。

## 2. 渲染图表

只需传 `type` 和 `data` 两个 props，loading、空态、主题切换、容器自适应都已内置：

```vue
<template>
	<ChartPro type="bar" :data="chartData" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ChartPro } from '@/chartPro/src';
import type { CategoryChartData } from '@/chartPro/src';

const chartData = ref<CategoryChartData>({
	x: ['1月', '2月', '3月', '4月'],
	series: [{ name: '销售额', values: [120, 200, 150, 180] }],
});
</script>
```

<DemoContainer src="./demos/BarBasic.vue" />

chartPro 用「数据格式」约定数据的形状（`x` + `series`）：每种图表类型对应一种形状，与后端格式解耦。完整定义见[基础概念](/guide/concepts)。

## 3. 基础定制

整图样式写在 `config` 中（原生 echarts 字段直通，预设打底），传入即生效：

```vue
<ChartPro
	type="bar"
	:data="chartData"
	:config="{ yAxis: { name: '（万元）' }, legend: { top: 10 } }"
/>
```

数据变化时图表自动重渲染，业务侧不需要操作图表实例：

- 更换 `data` 后图表自动更新，序列数量增减自动同步、无残留；
- 取数期间传 `:loading="true"`，显示加载遮罩；
- 数据为空时自动展示空态遮罩。

如果后端数据格式与合同不一致，可以写一个项目私有的适配函数，将其转换为合同形状（见[基础概念 · 适配函数模式](/guide/concepts#与后端解耦-适配函数模式)）。

## 下一步

| 我想… | 去哪 |
| --- | --- |
| 看看能画什么图 | [图表示例](/guide/gallery) |
| 理解数据格式 / 配置分层 / 状态管理 | [基础概念](/guide/concepts) |
| 查 props / 事件参数 | [ChartPro 组件](/components/chart-pro) |
| 学 tab 切换 / dataZoom / 状态切换 | [交互场景](/guide/scenarios) |
| 序列样式 / tooltip / raw 模式 | [深度定制](/guide/customization) |
| 命令式编排取数、运行期改配置 | [useChart](/components/use-chart) |
