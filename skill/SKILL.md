---
name: chartpro-chart
description: 使用 chartPro（Vue 3 声明式图表组件库，基于 echarts，源码交付）生成业务图表代码，包括柱状图、折线图、饼图、雷达图、热力图、矩形树图与扩展图表、后端数据适配、loading 与空态、tab 切换取数、样式与主题定制。当用户要求画图表、写图表组件、做数据可视化、看板或大屏，或排查 ChartPro 图表不显示与 chartPro 开发期警告时使用。不用于开发 chartPro 库本身。
---

# chartPro 业务图表代码生成

chartPro 是源码交付的 Vue 3 声明式图表组件库（基于 echarts 5）。业务代码只传 props，不操作 echarts 实例；所有定制都写原生 echarts 字段，没有自定义配置语言。公共 API 统一从库出口导入，文档里的写法是 `@/chartPro/src`（`@` 为宿主项目的路径别名）。

props、事件、数据类型的权威定义在宿主项目中的库源码里：`components/ChartPro.vue` 的 props 注释、`types/chart-data.ts`、`types/chart-option.ts`。本文件与源码不一致时以源码为准。

## 工作流程

按顺序执行：

1. **确认接入**。在宿主项目里搜索已有的 chartPro 导入（如 `from '…/chartPro/src'`），沿用找到的路径。找不到时不要生成业务代码，先提示用户按文档「快速上手」拷贝 `chartPro/` 目录，并安装 `vue >= 3.2`、`echarts >= 5`。
2. **选类型和入口**。按「选入口与配置通道」确定 `type` 与入口。
3. **写数据适配函数**。把后端响应转换成「数据格式速查」里对应 type 的形状。后端字段未知时按合理假设编写，并在注释里标注需按实际接口调整。
4. **生成完整组件**。输出可直接运行的 SFC（`<script setup lang="ts">`），包含有高度的父容器、`loading`、取数竞态控制。参照「完整示例」。
5. **按需定制**。定制按 `data` → `seriesOptions` → `config` → `mode="raw"` 的顺序升级，低阶通道能满足就不上高阶。
6. **自检**。输出前逐条核对「输出前自检」。

不要修改 `chartPro/` 目录里的源码。需求超出库的能力时，说明原因并给出最接近的可行方案。

## 选入口与配置通道

```
需要渲染一张图表？
├─ 常规业务图表 → ChartPro 组件（props 单向）
│   ├─ 整图样式（legend / tooltip / grid / 坐标轴…）→ :config
│   ├─ 某条序列怎么画（堆叠 / 双轴 / 柱线混合 / 数据项样式）→ :series-options
│   ├─ dataset / encode / transform / renderItem → mode="raw"
│   └─ 仪表盘、漏斗等非内置类型 → registerECharts + mode="raw"
└─ 需要主动编排取数，或与其他命令式逻辑深度配合 → useChart
```

- 默认用 ChartPro。不要为了「拿实例调 setOption」绕开它，`config` 直通能覆盖绝大多数定制。
- 数据格式之上的配置全是原生 echarts 字段，不要发明新的配置层。

## 数据格式速查

`type` 决定 `data` 的形状。业务代码与图表之间只有这一层数据约定，与后端格式解耦。

| type | data 形状 | 说明 |
| --- | --- | --- |
| bar / line | `{ x: ['1月', '2月'], series: [{ name: '销售额', values: [120, 200] }] }` | `values` 与 `x` 一一对应 |
| pie | `{ series: [{ name: '销量', data: [{ name: '华东', value: 120 }] }] }` | 多条序列为嵌套环 |
| radar | `{ indicators: [{ name: '销量', max: 100 }], series: [{ name: 'Q1', values: [80, 90] }] }` | `values` 与 `indicators` 一一对应，`max` 可省略 |
| heatmap | `{ x: ['周一'], y: ['上午'], series: [{ name: '访问量', data: [[0, 0, 30]] }] }` | 三元组为 `[x 下标, y 下标, 值]` |
| treemap | `{ series: [{ name: '资产', data: [{ name: '华东', value: 120, children: [] }] }] }` | 层级节点 |

- 数值只允许 `number` 或 `null`；`null` 表示该点缺数（折线在此断开）。
- 每条序列的 `name` 必须是非空字符串，用作图例和 tooltip 的展示文案。
- 可选的 `key` 是稳定寻址标识（建议英文）。`seriesOptions` 和序列更新都按 `key ?? name` 寻址，寻址键在同一图表内必须唯一；`name` 重名时用 `key` 区分。
- 空态由库自动判定：`series` 为空、所有序列的数据数组为空、或 `x` / `y` / `indicators` 为空时显示空态。全为 `null` 或全为 `0` 不算空。

## ChartPro props

| prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `type` | `'bar' \| 'line' \| 'pie' \| 'radar' \| 'heatmap' \| 'treemap'` | 必填 | 图表类型 |
| `data` | `ChartData` | — | 数据格式，形状随 `type`；默认模式下必填，整体替换即更新 |
| `config` | `object` | `{}` | 原生 echarts option 片段，直通合并，优先级最高 |
| `seriesOptions` | `Record<string, object>` | `{}` | 按序列寻址键注入原生序列字段，仅默认模式生效 |
| `mode` | `'contract' \| 'raw'` | `'contract'` | `raw` 为完全接管，`config` 即 option 本体 |
| `theme` | `string` | `'light'` | 内置 `light` / `dark`，可 `registerTheme` 扩展；切换不重建实例 |
| `loading` | `boolean` | `false` | 取数中标记，`true` 时显示 loading 遮罩 |
| `loadingOption` | `object` | `{}` | 遮罩自定义项：`text`、`color`、`textColor`、`maskColor`、`fontSize`、`spinnerRadius`、`lineWidth`、`showSpinner` |
| `emptyText` | `string` | `'暂无数据'` | 空态文案 |
| `emptyImage` | `boolean \| string` | `true` | `true` 内置空态图（配色可用 CSS 变量 `--chart-pro-empty-color` 覆盖，见「主题」节）；字符串为图片 URL；`false` 不显示 |
| `autoFit` | `boolean` | `true` | 随容器自适应；`false` 时挂载即渲染且不监听容器变化 |
| `group` | `string` | — | 联动分组名，同组图表共享 tooltip、轴指示器、数据缩放、图例开关 |

### 父容器必须有高度

ChartPro 铺满父容器（宽高 100%），并且只在容器尺寸非零时才初始化。父容器没有确定高度时图表一片空白，也不会报错。给父元素固定高度，或在 flex 布局里用 `flex: 1; min-height: 0`：

```vue
<div class="chart-box"><!-- .chart-box { height: 320px } -->
 <ChartPro type="bar" :data="chartData" />
</div>
```

## 事件与 ref 方法

在组件上直接监听 echarts 事件，事件名全小写连写，不要拆成短横线或驼峰（`@datazoom` 正确，`@data-zoom` 收不到）：

`click`、`dblclick`、`mousedown`、`mouseup`、`mouseover`、`mouseout`、`contextmenu`、`legendselectchanged`、`legendunselected`、`datazoom`，以及 `ready`（参数为图表引擎实例）。

通过 ref 调用动作方法，`target` 用 `{ series: 寻址键, dataIndex: 下标 }` 定位数据项：

```ts
const chartRef = ref<InstanceType<typeof ChartPro>>();

chartRef.value?.highlight({ series: 'sales', dataIndex: 2 }); // 临时高亮
chartRef.value?.select({ series: 'sales', dataIndex: 2 }); // 选中（序列需开启 selectedMode）
chartRef.value?.showTip({ series: 'sales', dataIndex: 2 }); // 弹出 tooltip
chartRef.value?.hideTip();
chartRef.value?.downplay(); // 取消高亮，不传 target 取消全部
chartRef.value?.unselect();
chartRef.value?.dispatchAction({ type: 'dataZoom', start: 0, end: 50 }); // 其余 echarts 动作
```

- 图表未初始化或已销毁时，动作方法直接忽略，不报错。
- raw 模式或 `config.series` 整体替换时序列不经过数据格式，`target.series` 改用 `seriesIndex` / `seriesId`。
- 需要原生实例的能力（如导出图片）用 `chartRef.value?.getInstance()?.getChart()`。拿到的实例只用于读取和交互，不要在外部调用 `setOption`，否则旧序列会残留。
- 多图联动给各图传相同的 `group`，不要手写事件转发或调用 `echarts.connect`。

## 完整示例

取数、loading、竞态控制、数据适配的完整写法：

```vue
<template>
 <div class="sales-chart">
  <ChartPro
   type="bar"
   :data="chartData"
   :loading="loading"
   :config="{ yAxis: { name: '（万元）' } }"
   @legendselectchanged="onLegendChange"
  />
 </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ChartPro, createRequestSequencer } from '@/chartPro/src';
import type { CategoryChartData } from '@/chartPro/src';

// 后端响应 → 数据格式（按实际接口字段调整）
interface SalesResp {
 labels: string[];
 series: Array<{ name: string; values: Array<number | null> }>;
}
const toChartData = (resp: SalesResp): CategoryChartData => ({
 x: resp.labels ?? [],
 series: (resp.series ?? []).map((item) => ({ name: item.name, values: item.values ?? [] })),
});

const chartData = ref<CategoryChartData>({ x: [], series: [] });
const loading = ref(false);
const sequencer = createRequestSequencer();

const load = async (dimension: string) => {
 const token = sequencer.begin();
 loading.value = true;
 const next = await fetchSales(dimension).then(toChartData); // fetchSales：替换为项目实际的请求函数
 if (sequencer.isStale(token)) return; // 已被更新的请求取代，丢弃；loading 由最新请求收尾
 chartData.value = next;
 loading.value = false;
};

// payload 为 echarts 该事件的原生参数
const onLegendChange = (payload: unknown) => {
 console.log(payload);
};

onMounted(() => load('month'));
</script>

<style scoped>
.sales-chart {
 height: 320px;
}
</style>
```

## 定制模式

### seriesOptions（序列级）

键为序列的寻址键（`key ?? name`），值为原生 echarts 序列字段，逐序列合并进预设。未匹配的键在开发期警告并忽略。

```ts
const chartData = {
 x: ['1月', '2月', '3月'],
 series: [
  { key: 'sales', name: '销量', values: [120, 200, 150] },
  { key: 'profit', name: '利润率', values: [12, 20, 15] },
 ],
};
const seriesOptions = {
 sales: { stack: 'total' },
 profit: { type: 'line', yAxisIndex: 1 }, // 柱线混合 + 右轴
};
// 第 3 根柱子标红：itemStyle 回调按 dataIndex 定位
const highlightPeak = {
 sales: { itemStyle: { color: ({ dataIndex }) => (dataIndex === 2 ? 'red' : undefined) } },
};
```

```vue
<ChartPro type="bar" :data="chartData" :series-options="seriesOptions" :config="{ yAxis: [{}, { type: 'value', name: '%' }] }" />
```

- `id` / `name` / `key` 由库管理，不要在 seriesOptions 里写。
- 不要同时写 `config.series` 和 `seriesOptions`：整体替换获胜，开发期警告。
- 撤销某项定制要显式写回基线值。合并不会删除已注入的字段，删掉字段不生效。
- 显式设置了 `itemStyle.color` 的序列不占调色板槽位，会让后面继承配色的序列错位撞色。混用显式色和继承色时全部显式声明，颜色可从 `getTheme(theme).palette` 取。

### config（整图）

写原生 echarts option 的顶层字段，与预设合并。删除预设里的组件传 `null`；`show: false` 只是隐藏界面，组件仍在工作（如 dataZoom 仍在过滤数据）。

```ts
// 数据量大时显示缩放条，否则移除
const config = computed(() =>
 chartData.value.x.length > 12 ? { dataZoom: [{ type: 'slider', height: 16 }] } : { dataZoom: null },
);
```

### 常用定制入口

| 需求 | 写法 |
| --- | --- |
| 单图换配色 | `:config="{ color: ['#3370FF', '#00D6B9'] }"` |
| 折线平滑 / 面积 | `seriesOptions` 里给该序列写 `{ smooth: true, areaStyle: {} }` |
| 柱状图渐变 | `itemStyle: { color: linearGradient([{ offset: 0, color: '#3370FF' }, { offset: 1, color: 'rgba(51,112,255,0.2)' }]) }` |
| tooltip 加单位 / 改文案 | `createTooltipFormatter(getTheme(theme), { cb: (item) => ({ unit: '万元' }) })`，结果赋给 `config.tooltip.formatter` |
| 雷达图自定义 tooltip | 同上，且必须传 `indicators`（取自数据的 indicators） |
| 环形图中心显示总量 | 饼图序列的 seriesOptions 里写 `label: createCenterTotalLabel({ total, labelName: '总量' })` |
| 右侧清单式图例 | `config.legend` 用 `createSummaryLegend(getTheme(theme), slices)` |
| 柱线混合的折线图例显示为线条 | `config.legend.data` 中给该序列写 `{ name: '利润率', icon: LEGEND_ICONS.line }` |

### 扩展图表（仪表盘、漏斗、桑基等）

内置 6 种类型之外，先注册 echarts 模块（模块作用域执行，保证在首次渲染前），再用 raw 模式传原生 option：

```ts
import { registerECharts } from '@/chartPro/src';
import { GaugeChart } from 'echarts/charts';

registerECharts([GaugeChart]);
```

```vue
<ChartPro type="pie" mode="raw" :config="gaugeOption" />
```

- `type` 仍必填，决定打底的预设（图例、tooltip、调色板），文档示例用 `pie`。
- raw 模式下序列 `name` 不会自动生成，每条序列显式写 `name`，否则 tooltip 显示 `series[0]`。
- raw 模式下 echarts 默认配色不随主题切换，颜色从 `getTheme(theme)` 取。

### raw 模式（dataset / encode / transform）

`config` 即 option 本体，预设与主题仍打底：

```vue
<ChartPro
 type="line"
 mode="raw"
 :config="{
  dataset: { source: [['月份', '收入'], ['1月', 120]] },
  xAxis: { type: 'category' },
  series: [{ type: 'line', name: '收入', encode: { x: 0, y: 1 } }],
 }"
/>
```

`data` 可选：传入 `{ x: [], series: [] }` 这类数据可驱动空态判定，不传则空态自理。`useChart().applyData()` 在此模式下无效。

### 主题

- 切换内置主题：`:theme="isDark ? 'dark' : 'light'"`。
- 注册业务主题：`registerTheme(name, tokens)`。字段必须完整（以内置主题的字段为基准），`palette` 为非空数组，名称不能重复，在应用初始化处调用一次。

```ts
import { getTheme, registerTheme } from '@/chartPro/src';

registerTheme('brand', {
 ...getTheme('light'), // 以内置主题为基准，只覆盖需要改的字段
 palette: ['#3370FF', '#00D6B9', '#FF8800'],
 loadingColor: '#3370FF',
});
```

完整字段见源码 `theme/light.ts`。注册失败或主题未注册时开发期警告，图表回退 `light`。

- 空态图颜色默认取 `emptyTextColor`，要对齐项目主题色就覆盖 CSS 变量 `--chart-pro-empty-color`（全局或任意容器级）：

```css
:root { --chart-pro-empty-color: #你的主题色; }
```

- 自定义图片 URL（`emptyImage: string`）不受该变量影响。

### useChart（命令式入口）

需要主动控制取数节奏，或在非组件场景编排时使用。

```ts
const chart = useChart({ type: 'line', config: { yAxis: { name: '（万）' } } });
// 模板：<div :ref="chart.el" style="width: 100%; height: 320px"></div>
await chart.applyData(() => fetchApi().then(toChartData)); // 取数 + loading + 竞态控制
chart.setConfig({ dataZoom: null }); // 增量合并，null 表示删除字段
chart.resetConfig(); // 回到创建期的 config
chart.setSeriesOptions({ sales: { type: 'line' } });
chart.setTheme('dark');
```

选项字段：`type`（默认 `'line'`）、`config`、`seriesOptions`、`mode`、`theme`、`emptyText`、`emptyImage`、`autoFit`、`loading`（遮罩自定义项）、`initialData`、`group`。返回值还包括 `loading`、`data`、`setData`、`resetSeriesOptions`、`resize`。

- `setSeriesData(name, values)` 按寻址键更新单条序列，只适用于 bar / line / radar；其他类型用 `setData` 整体替换。
- 动作方法挂在引擎上：`chart.instance.value?.highlight(...)`，入参同 ChartPro 的 ref 方法。

## 排错速查

开发期警告都以 `[chartPro]` 开头，生产环境静默。

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 图表空白，无报错 | 父容器高度为 0，未通过初始化守卫 | 给父容器设定高度 |
| `contract 模式必须传入 data props` | 默认模式下没传 `data` | 传入与 `type` 匹配的数据格式 |
| `data props 校验失败：…` | `data` 形状与 `type` 不匹配 | 按提示字段修正适配函数 |
| `序列标识重复：…` | `key ?? name` 重复 | 给序列加唯一的 `key` |
| `setSeriesData 未找到标识为 "…" 的序列` | 寻址键与数据对不上 | 用数据里的 `key ?? name` 寻址 |
| seriesOptions 的键未匹配 | 键名与数据里的寻址键不一致 | 核对键名；未匹配的键被忽略 |
| `config.series` 与 `seriesOptions` 同时出现的警告 | 误用 | 删掉 `config.series`，改用 seriesOptions |
| `主题 … 未注册` / `已存在，重复注册被拒绝` / `注册失败：缺少必填主题字段` | 未注册、重复注册或字段缺失 | 用 `getTheme('light')` 展开补全，初始化处注册一次 |
| `raw 模式下 applyData 无效` | raw 模式下用了 `applyData` | 自行管理取数与 `config` |
| 去掉某项定制后样式还在 | 合并不删除已注入字段 | 显式写回基线值 |
| 其余序列颜色错位撞色 | 显式 `itemStyle.color` 不占调色板槽位 | 混用时全部显式声明颜色 |
| 空态图颜色和项目主题不一致 | 颜色默认取 `emptyTextColor` | 覆盖 CSS 变量 `--chart-pro-empty-color` |

## 输出前自检

- 导入路径与宿主项目一致，且只从库出口导入。
- ChartPro 的父容器有确定高度。
- `data` 形状与 `type` 匹配，`values` 与 `x` 一一对应，寻址键唯一。
- `seriesOptions` 的键与数据里的 `key ?? name` 对得上，没有同时写 `config.series`。
- 事件名全小写连写。
- 数据整体替换，不按下标改 option；取数带 `loading` 与竞态控制。
- 没有手动 dispose、监听 window resize，或对原生实例调用 `setOption`。
- 自定义主题在首次渲染前注册，字段完整。

## 公共 API

均从库出口导入：

| 导入 | 用途 |
| --- | --- |
| `ChartPro` | 组件入口 |
| `useChart` | 命令式入口 |
| `registerTheme` / `getTheme` | 注册 / 读取主题 |
| `registerECharts` | 注册 echarts 扩展模块 |
| `createRequestSequencer` | 请求竞态控制：`begin()` 取号，`isStale(token)` 判断是否过期 |
| `createTooltipFormatter` / `seriesMarker` | tooltip 格式化 / 按序列类型生成 marker |
| `linearGradient` / `radialGradient` | 渐变对象，可直接赋给颜色字段；线性默认自上而下，径向默认圆心 (0, 0)、半径 1 |
| `createCenterTotalLabel` / `createSummaryLegend` | 环形图中心总量标签 / 清单式图例 |
| `LEGEND_ICONS` | 图例图标 |
| 类型 | `ChartData`、`CategoryChartData`、`PieData`、`RadarData`、`HeatmapData`、`TreemapData`、`TSeriesOptions`、`TChartConfig` |

`ChartEngine` 是底层引擎，业务代码不直接使用。
