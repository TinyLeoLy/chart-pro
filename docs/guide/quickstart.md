# 快速上手

从安装到渲染第一张图表只需要三步：安装、引样式、传两个 props。

## 1. 安装

```bash
npm install chart-pro
```

peer 依赖 `vue ^3.2.0` 与 `echarts ^5.2.0` 随安装自动带出。内置六种图表所需的 echarts 模块由包内按需注册（首次渲染时自动触发），宿主无需手写 `echarts.use`；样式引一行：

```ts
import 'chart-pro/style.css'
```

## 2. 渲染图表

`type` 决定图表类型，`data` 提供数据，渲染只需要这两个 props：

```vue
<template>
 <ChartPro type="bar" :data="chartData" />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ChartPro } from 'chart-pro';
import type { CategoryChartData } from 'chart-pro';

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

数据变化时图表自动重渲染，业务代码不接触图表实例：更换 `data` 即更新图表，序列数量增减自动同步、没有残留；取数期间传 `:loading="true"` 显示加载遮罩；数据为空时自动展示空态。

后端返回的格式与数据格式不一致时，写一个项目内的适配函数做转换即可，见[基础概念 · 适配函数模式](/guide/concepts#与后端解耦-适配函数模式)。

::: tip 提示
把 chartPro 的 Skill 装进 AI 编程工具，描述需求就能生成符合上述约定的代码，见[AI 辅助开发](/guide/skill)。
:::

## 下一步

| 我想… | 去哪 |
| --- | --- |
| 看看能画什么图 | [图表示例](/guide/gallery) |
| 理解数据格式 / 配置分层 / 状态管理 | [基础概念](/guide/concepts) |
| 学 tab 切换 / dataZoom / 状态切换 | [交互场景](/guide/scenarios) |
| 序列样式 / tooltip / raw 模式 | [深度定制](/guide/customization) |
| 换配色 / 注册业务主题 | [主题与扩展](/guide/theme) |
| 查 props / 事件参数 | [ChartPro 组件](/components/chart-pro) |
| 命令式编排取数、运行期改配置 | [useChart](/components/use-chart) |
| 按能力浏览全部可运行示例 | [示例总览](/guide/examples) |
| 让 AI 按约定生成图表代码 | [AI 辅助开发](/guide/skill) |
