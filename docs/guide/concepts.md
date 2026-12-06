# 基础概念

这一页解释 chartPro 的三个基础设计：数据怎么进入组件（数据格式）、样式怎么配置（配置分层）、状态怎么切换（loading / 空态 / 图表）。查具体 props 与事件参数见 [ChartPro 组件](/components/chart-pro)。

## 数据格式（ChartData）

数据格式是业务与图表库之间唯一的数据接口，与后端格式解耦。每种图表类型对应一种形状：

| type | 数据形状 | 说明 |
| --- | --- | --- |
| bar / line | `CategoryChartData { x, series: [{ name, key?, values }] }` | 类目型；柱线混合无需独立类型，用 seriesOptions 按序列 key 覆盖序列 `type` |
| pie | `PieData { series: [{ name, key?, data: [{ name, value }] }] }` | 扇区集合即一条序列的 data；多条序列可做嵌套环 |
| radar | `RadarData { indicators: [{ name, max? }], series: [{ name, key?, values }] }` | indicators 定义维度，values 与指标一一对应 |
| heatmap | `HeatmapData { x, y, series: [{ name, key?, data: [[x 下标, y 下标, 值]] }] }` | x/y 双类目 + 三元组；visualMap 梯度取自主题调色板（min/max 默认 0-100，可经 config 覆盖） |
| treemap | `TreemapData { series: [{ name, key?, data: 层级节点 }] }` | 层级数据本身即最小形态，直通 echarts 树结构 |

各类型的可运行示例见[图表示例](/guide/gallery)。

### 类目型数据格式完整定义

```ts
interface CategoryChartData {
 x: string[];                          // x 轴类目
 series: Array<{
  name: string;                     // 序列名（图例/tooltip 展示文案），可随手改
  key?: string;                     // 可选稳定标识（建议英文）：seriesOptions/setSeriesData 寻址与稳定 id 依据，缺省回退 name
  values: Array<number | null>;     // 与 x 一一对应；null 表示断点/缺数
 }>;
}
```

### 空态规则

- `series` 为空、辅助维度（x/y/indicators）为空、或所有序列的数据数组长度为 0 时，自动进入空态；`values` 全为 null 不算空，因为断点是合法值；
- 空态展示「插图 + 文案」遮罩，配色取主题 token（`emptyBgColor` 底色、`emptyTextColor` 文案色）；插图可通过 `empty-image` 传自定义 URL 替换，或传 `false` 不显示；`useChart` 对应 `emptyImage` 选项。

### 寻址键

每条序列有一个唯一标识，取 `key ?? name`：声明了 `key` 就用 `key`，否则用 `name`。seriesOptions 注入配置、setSeriesData 更新数据，都是通过它找到对应序列的，不按数组下标，因为序列增删后下标会变，标识不会。

寻址键重复会在开发期收到警告或校验拒绝，因为重复标识会破坏 series 稳定 id 的匹配。声明 key 后 name 可以重名，图例中各自展示各自的文案，但 key 必须唯一。

推荐业务数据声明英文 `key`：配置（seriesOptions）与单序列更新（setSeriesData）跟着 key 走，不依赖中文展示文案。

```ts
const chartData: CategoryChartData = {
 x: ['一月', '二月', '三月'],
 series: [
  { key: 'revenue', name: '营业额', values: [56, 78, 64] }, // 声明 key，寻址标识稳定
  { name: '利润率', values: [12, 18, 15] }, // 未声明 key，以 name 寻址
 ],
};

// 序列配置按寻址键注入
const seriesOptions = {
 revenue: { type: 'line', yAxisIndex: 1 },
};

// 单序列更新同样按寻址键，不依赖下标
chart.setSeriesData('revenue', [60, 82, 70]);
```

## 配置分层

定制图表样式有四个入口：改数据用 `data`，改某条序列的画法用 `series-options`，改整图用 `config`，dataset / encode 等 echarts 高级能力用 `mode="raw"`。常见需求用前两层就能覆盖，后两层按业务需求配置。所有层级都只收原生 echarts 字段，直接透传，不做转换：

| 层级 | 管什么 | 寻址方式 | 对应 echarts 概念 |
| --- | --- | --- | --- |
| `data` | 数据是什么 | 数据格式 | series[].data / xAxis.data |
| `series-options` | 每条序列怎么画 | 按序列寻址键（key ?? name） | `series[i]`（i 会变，名字/key 不会） |
| `config` | 整图怎么配 | 顶层字段 | option 顶层 |
| `mode="raw"` | 完全接管 | — | 就是在写 echarts |

```vue
<!-- 前三层是普通 props，各管一层 -->
<ChartPro
 type="bar"
 :data="chartData"
 :series-options="{ 销量: { stack: 'total' } }"
 :config="{ yAxis: { name: '（万）' } }"
/>

<!-- raw 模式：config 直接写 echarts option 本体 -->
<ChartPro
 type="line"
 mode="raw"
 :config="{
  dataset: { source: [['月份', '收入'], ['1月', 120]] },
  xAxis: { type: 'category' },
  series: [{ type: 'line', encode: { x: 0, y: 1 } }],
 }"
/>
```

序列级定制、渐变、tooltip 工厂、raw 模式等各层级的可运行示例见[深度定制](/guide/customization)。

删除组件要显式传 `null`：`config: { dataZoom: null }` 会以 `replaceMerge` 移除该组件；`show: false` 只是隐藏 UI，组件仍在工作（隐藏的 dataZoom 还会继续过滤数据）。增删自动同步处理的是数量减少的场景，删除单个组件则由 `null` 显式声明。

## 状态管理

图表有三种显示状态：加载中、空数据、正常图表。chartPro 自动处理三者的互斥切换，业务只传数据，不写遮罩显示逻辑：`loading` 为 true 显示加载遮罩；数据为空（判定规则见上方空态规则）自动展示空态；其余时间渲染图表。

```vue
<ChartPro type="bar" :data="chartData" :loading="loading" empty-text="该维度暂无数据" />
```

状态切换演示与 loading 遮罩自定义项（文案 / 字号 / spinner）见[交互场景 · 状态切换](/guide/scenarios#状态切换与自定义-loading-遮罩)。

## 与后端解耦：适配函数模式

后端返回的形态各不相同，chartPro 不感知后端格式。每个项目写一个适配函数，把本项目的后端返回转换为数据格式，图表侧只处理数据格式：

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

// ① 适配函数：把「本项目」的后端返回转换为数据格式（项目私有，库不感知后端格式）
const toChartData = (resp: { labels?: string[]; names?: string[]; values?: number[][] }): CategoryChartData => ({
 x: resp.labels ?? [],
 series: (resp.names ?? []).map((name, i) => ({ name, values: resp.values?.[i] ?? [] })),
});

// ② 取数：loading 声明式驱动，改 data 即重渲染（tab/筛选场景请配合时序控制，见「交互场景」）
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

- 适配函数写在业务项目里，后端改字段时只改这一个函数，图表代码不用动；
- `loading` 声明式驱动，改 `data` 即重渲染；tab / 筛选连点场景配合时序控制（见[交互场景 · 取数与竞态控制](/guide/scenarios#取数与竞态控制)）；
- 后端返回已经是数据格式的形状时，直接传给 `data`，不用写适配函数。

## 接下来

- [交互场景](/guide/scenarios)：tab 切换、dataZoom、隐藏 tab、取数竞态的处理方式
- [深度定制](/guide/customization)：序列级定制、tooltip、raw 模式与扩展图表
