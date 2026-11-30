# chartPro 使用文档

> 本文档与组件能力同步迭代：新增 props / 事件 / 图表类型时，同步更新对应表格与示例。
> 文档结构对齐 element-plus 组件页（快速上手 → API 表格 → 常见场景），便于后续迁移到文档站（见 docs-plan.md）。

## 快速上手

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

// ② 取数：loading 声明式驱动，改 data 即重渲染（tab/筛选场景请配合时序控制，见下文）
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

## 数据合同（ChartData）

业务与图表库之间唯一的数据接口，与后端格式解耦。**每种图表类型一个形状**：

| type | 合同形状 | 说明 |
| --- | --- | --- |
| bar / line | `CategoryChartData { x, series: [{ name, key?, values }] }` | 类目型；**柱线混合无需独立类型**——用 seriesOptions 按序列 key 覆盖序列 `type` |
| pie | `PieData { series: [{ name, key?, data: [{ name, value }] }] }` | 扇区集合即一条序列的 data；多条序列可做嵌套环 |
| radar | `RadarData { indicators: [{ name, max? }], series: [{ name, key?, values }] }` | indicators 定义维度，values 与指标一一对应 |
| heatmap | `HeatmapData { x, y, series: [{ name, key?, data: [[x 下标, y 下标, 值]] }] }` | x/y 双类目 + 三元组；visualMap 梯度取自主题调色板（min/max 默认 0-100，可经 config 覆盖） |
| treemap | `TreemapData { series: [{ name, key?, data: 层级节点 }] }` | 层级数据本身即最小形态，直通 echarts 树结构 |

类目型合同的完整定义：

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

- 空（`series` 为空、辅助维度（x/y/indicators）为空、或所有序列数据数组长度为 0）→ 自动进入空态，`values` 全 null 不算空（断点是合法值）；
- 空态展示「插图 + 文案」遮罩（视觉对齐旧包 `chart-area-empty`），配色取主题 token `emptyBgColor` / `emptyTextColor`；插图可换（`empty-image` 传自定义 URL）或不显示（传 `false`），`useChart` 对应 `emptyImage` 选项；
- **寻址键（key ?? name）重复**会在开发期收到警告/校验拒绝（重复标识会破坏 series 稳定 id 匹配）；声明 key 后 name 可重名（图例各显各的），但 key 必须唯一。

## ChartPro API

### Props

| 参数 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| type | `'bar' \| 'line' \| 'pie' \| 'radar' \| 'heatmap' \| 'treemap'` | 必填 | 图表类型；柱线混合用 bar/line + seriesOptions |
| data | `CategoryChartData` | contract 模式必填 | 数据合同；整体替换赋值即可触发重渲染；raw 模式可选（传入仅用于空态判定） |
| config | `TChartConfig` | `{}` | **原生 echarts option 片段，直通合并、不翻译**；字段与 echarts 完全一致，优先级最高 |
| mode | `'contract' \| 'raw'` | `'contract'` | `contract`=数据合同驱动（默认）；`raw`=专家接管：跳过数据生成，config 即 option 本体（dataset / encode / transform 场景），预设与主题仍打底 |
| series-options | `TSeriesOptions` | `{}` | **按序列寻址键（key ?? name）注入原生 echarts 序列字段**，逐序列合并进生成的序列：`{ sales: { stack: 'total', yAxisIndex: 1 } }`；id/name 仍由合同管理；数据项级样式可用 `itemStyle` 回调（`dataIndex` 可用）。`config.series` 整体替换时其注入被覆盖（同时出现为误用，开发期警告） |
| theme | `string` | `'light'` | 主题名，内置 `light` / `dark`，可 `registerTheme` 扩展；切换无需重建实例 |
| loading | `boolean` | `false` | 取数中标记；`true` 时优先展示 loading 遮罩 |
| loading-option | `TLoadingOption` | `{}` | loading 遮罩自定义项，字段与 echarts `showLoading` 同名：`text`、`color`、`textColor`、`maskColor`、`fontSize`、`spinnerRadius`、`lineWidth`；未传字段沿用主题默认值（文案「加载中」、字号 12、spinner 半径 10、线宽 3）。响应式更新 |
| empty-text | `string` | `'暂无数据'` | 空态文案 |
| empty-image | `boolean \| string` | `true` | 空态插图：`true` 用内置插画（视觉对齐旧包）；`string` 为自定义图片 URL（`img.src` 直通，支持 http / data URI / 相对路径）；`false` 不显示。响应式更新（引擎 `setEmptyImage`） |
| auto-fit | `boolean` | `true` | 是否随容器自适应（ResizeObserver）；`false` 时挂载即渲染且不监听容器变化 |

### Events

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| ready | `(engine: ChartEngine)` | 引擎就绪（逃生舱入口，一般不需要） |
| click / dblclick / mousedown / mouseup / mouseover / mouseout / contextmenu | echarts 回调参数 | echarts 事件原样透传 |
| legendselectchanged / legendunselected | echarts 回调参数 | 图例交互事件透传 |
| datazoom | echarts 回调参数 | 数据缩放事件透传 |

### 暴露实例方法（ref）

| 方法 | 说明 |
| --- | --- |
| `getInstance()` | 获取底层 `ChartEngine`（极端定制逃生舱）；再调 `getChart()` 可拿原生 echarts 实例（见「扩展图表」） |
| `resize()` | 手动同步尺寸（`auto-fit=false` 或容器被动变化时使用） |

### config 约定（重要）

- **样式/行为定制只写原生 echarts 字段**：`config: { legend: { top: 66 }, yAxis: { name: '（辆）' } }`；
- **`config.xAxis` / `config.yAxis` 按位置与预设合并**：对象简写（`yAxis: { name: '（万）' }`）或数组均可，只覆盖给出的字段、其余预设默认值保留，多出的轴直接生效；`yAxis: null` 仍为显式删除组件；
- **图例 icon 与 tooltip marker 按类型自动区分**（自旧包迁移的视觉约定，无需配置）：
  - 折线图图例为扁长条 icon，柱状图为圆角方块 icon（均不描边——柱状原白描边会使视觉尺寸随主题跳变，已移除；`legendIconBorderColor` token 保留但暂不参与渲染）；
  - tooltip 默认 formatter 中 marker 与图例形状呼应：折线序列 → 10×3 扁条、柱状序列 → 8×8 圆角方块，全部内联样式、无外部 CSS；
  - 覆盖入口：`config: { legend: { icon: 'circle' } }` 换图例形状，`config: { tooltip: { formatter: myFormatter } }` 换 tooltip 内容（函数直通）。
- **tooltip 内容定制**（对齐旧包 `tooltipFormatterHelper` 的全部入参）：用工厂产出 formatter 后经 config 注入：

```ts
import { createTooltipFormatter, getTheme } from 'chart-pro';

const formatter = createTooltipFormatter(getTheme(theme), {
	// 逐项定制：该行显示名 / 用色 / 单位 / 是否隐藏 marker
	cb: (item) => ({
		seriesName: item.seriesName === '接入' ? '接入量' : item.seriesName,
		unit: '万元',
		hideMarker: item.seriesName === '成本',
	}),
	// 文字用色：默认 true 固定取主题 token；false 时跟随 cb.color，其次序列色
	colorImportant: false,
	// 隐藏标题（类目名）行；默认 false
	hideTitle: true,
	// 隐藏全部行 marker；默认 false
	hideMarker: false,
});
// <ChartPro :config="{ tooltip: { formatter } }" ... />
```

未知序列类型的 marker 回退 echarts 默认 `item.marker`；全空值数据不展示 tooltip，空值行自动过滤。
- **雷达（数组值形态）**：默认 tooltip 自动按指标展开为「指标名: 数值」多行。自定义雷达 tooltip 时 `createTooltipFormatter` 必须传 `indicators`（行名上下文，取自数据合同的 indicators），缺失时维度数组会退化为逗号拼接展示：

```ts
createTooltipFormatter(getTheme(theme), {
	indicators: radarData.indicators,   // ★ 行名上下文，必传
	cb: (item) => (item.name === '客服' ? { hideMarker: true } : { unit: ' 分' }),
});
```
- **显式删除组件用 `null`**：`config: { dataZoom: null }` 会以 `replaceMerge` 移除该组件（`show: false` 只是隐藏 UI、组件仍在工作）；
- **`config.series` 会整体替换生成的序列**（逃生舱，自担数据映射责任）；与 `series-options` 同时出现属误用，整体替换获胜并伴随开发期警告；
- 组件数组数量减少时（series 3→1、yAxis 2→1 等）框架自动 `replaceMerge`，无需任何额外处理。

### 配置通道一览（四档封顶）

按需升级、撞到哪层学哪层；合同之上全是原生 echarts 字段，零翻译：

| 通道 | 管什么 | 寻址方式 | 对应 echarts 概念 |
| --- | --- | --- | --- |
| `data` | 数据是什么 | 数据合同 | series[].data / xAxis.data |
| `series-options` | 每条序列怎么画 | 按序列寻址键（key ?? name） | `series[i]`（i 会变，名字/key 不会） |
| `config` | 整图怎么配 | 顶层字段 | option 顶层 |
| `mode="raw"` | 完全接管 | — | 就是在写 echarts |

## useChart（逃生舱）

适合需要主动编排取数节奏、与其他命令式逻辑深度协作的场景：

```ts
const chart = useChart({ type: 'bar', config: { yAxis: { name: '（万）' } } });
// template: <div :ref="chart.el" style="width:100%;height:100%"></div>

chart.setData(nextData);                     // 整体替换数据
chart.setSeriesData('营业额', [1, 2, 3]);      // 按寻址键（key ?? name）更新单序列（不用下标）
await chart.applyData(() => fetchApi(...));   // 取数 + 内置竞态控制（过期响应自动丢弃）
chart.setTheme('dark');                       // 切换主题（遮罩即时生效，配色随 option 重建）
chart.setEmptyImage('/img/my-empty.svg');     // 换空态插图（true 内置 / string 自定义 / false 隐藏）
chart.setLoadingOption({ text: '正在拉取数据…' }); // 自定义 loading 遮罩（loading 进行中即时生效）
chart.resize();                               // 手动同步尺寸
// 原生实例：chart.instance.value?.getChart()（未 init 时为 undefined/null）
// 卸载自动 dispose；loading 状态由 chart.loading 驱动（applyData 自动维护）
```

**config / seriesOptions 快照语义**：创建期入参作为初始快照（与入参对象隔离引用），运行期通过 setter 更新并自动重建 option——

```ts
chart.setConfig({ yAxis: { name: '（个）' } });   // 增量合并：只改轴名，grid 等已设字段保留
chart.setConfig({ dataZoom: null });              // 字段显式传 null = 从快照删除（组件随 replaceMerge 移除）
chart.setSeriesOptions({ turnover: { smooth: true } }); // 按寻址键（key ?? name）增量注入，已有注入保留
chart.setSeriesOptions({ turnover: null });           // null = 删除该序列的全部注入（回落预设模板）
chart.resetConfig();                              // 不传 = 回滚到创建期 config
chart.resetConfig({ tooltip: { trigger: 'item' } }); // 传参 = 整体替换快照
chart.resetSeriesOptions();                       // 同上，对应序列注入快照
```

- `setXxx` 传增量（未提及 = 保留），`resetXxx` 传全量（不传 = 回创建期）；要「换掉一部分、保留其余」时先增量后按需 reset；
- 删除只能显式传 `null`——增量里「没提」永远表示保留，不存在隐式清除；
- seriesOptions 的键按数据合同的 `key ?? name` 解析：数据声明了 `key` 就用 key 寻址（推荐英文标识，业务代码不出现中文键），未声明回退 name（向后兼容）；
- 注入切换序列类型（如 `{ type: 'line' }`）时，原类型专属字段（如 barMaxWidth）会随快照残留（无害但脏），要干净切换先 `setSeriesOptions({ 该序列键: null })` 再重注。

## 主题

```ts
import { registerTheme } from '@/chartPro/src';

registerTheme('brand', {
	palette: ['#3370FF', /* ... */],          // 调色板：业务不传 color 时自动注入
	legendTextColor: '#4E5969',
	legendIconBorderColor: '#FFFFFF',         // 图例 icon 描边色（当前预设未启用描边，token 保留以维持 schema 稳定）
	axisLabelColor: '#595962',
	axisNameColor: '#595962',                  // 坐标轴轴名颜色（默认与轴标签色一致）
	axisLineColor: '#D9D9D9',
	seriesLabelColor: '#595962',              // 数据标签（label）与引导线颜色（当前用于饼图）
	splitLineColor: '#E5E6EB',
	tooltipBgColor: '#FFFFFF',
	tooltipExtraCssText: 'box-shadow: 0px 2px 8px 0px rgba(0,0,0,0.15);', // 浮层额外 CSS：light 默认阴影，dark 默认空串
	tooltipTextColor: '#303133',
	tooltipBorderColor: '#E5E6EB',
	emptyBgColor: '#FFFFFF',
	emptyTextColor: '#8E9095',
	loadingColor: '#3370FF',
	loadingTextColor: '#303133',
	loadingMaskColor: 'rgba(255,255,255,0.8)',
}); // 字段缺失或 palette 非法时拒绝注册并警告
```

`<ChartPro :theme="isDark ? 'dark' : 'light'" ... />` 运行时切换，不重建实例。

## 常见场景

### tab 切换不同数据维度

```ts
const data = ref<CategoryChartData>({ x: [], series: [] });
const sequencer = createRequestSequencer();
const switchTab = async (key: string) => {
	const token = sequencer.begin();
	loading.value = true;
	const next = await fetchDimension(key);
	if (sequencer.isStale(token)) return;   // 快速切换：过期响应丢弃
	data.value = next;                       // 序列数量变化由框架 replaceMerge 处理
	loading.value = false;
};
```

### 数据量决定是否展示 dataZoom

```ts
const config = computed(() =>
	count.value > 12
		? {
				// 显示滑块时同步给网格让位（grid.bottom = 刻度文字区 + 滑块区），
				// 否则滑块会压在 x 轴文字上并被容器底边裁切
				grid: { bottom: 50 },
				dataZoom: [{ type: 'slider', height: 18, bottom: 10 }],
			}
		: { dataZoom: null },
);
```

### 序列级定制（seriesOptions）

堆叠、双 y 轴、柱线混合、数据项级高亮——按序列寻址键（key ?? name）注入原生字段，逐序列合并进生成的序列。

数据侧声明稳定标识（推荐，业务代码不再依赖中文展示文案做键）：

```ts
const data: CategoryChartData = {
	x: ['1月', '2月', '3月'],
	series: [
		{ key: 'turnover', name: '营业额', values: [/* … */] },   // name 是图例/tooltip 展示文案，可随手改
		{ key: 'sales', name: '销量', values: [/* … */] },        // key 是寻址标识，配置跟着 key 走
		{ key: 'cost', name: '成本', values: [/* … */] },
	],
};

const seriesOptions = {
	turnover: { stack: 'total', yAxisIndex: 1 },   // 堆叠 + 上右轴
	sales: { type: 'line' },                        // 覆盖模板类型（柱线混合）
	// 数据项级样式：itemStyle 回调按 dataIndex 定位，无需把数据改成对象
	cost: { itemStyle: { color: ({ dataIndex }) => (dataIndex === 3 ? 'red' : undefined) } },
};
```

未声明 `key` 的数据回退用 `name` 寻址（`{ 营业额: { … } }`，向后兼容）：

```vue
<ChartPro type="bar" :data="data" :series-options="seriesOptions" />
```

- 注入字段叠加在模板默认之上（对象递归合并）；`id` / `name` / `key` 仍由合同管理，注入值中的同名字段被剥离；
- 未匹配的寻址键开发期警告并忽略，不影响其他序列、不改变序列数量（收缩检测不受影响）；
- **合并语义——「撤回定制」必须显式覆盖**：echarts 合并不删除已注入字段，开关型定制（如高亮开/关）关闭时应把字段**显式恢复为基线值**（如 `itemStyle: { color: 基色 }`），而不是删掉 patch——删掉 patch 等于「本轮没提」，旧样式原样保留；
- **环形中心总量**：`label: createCenterTotalLabel({ total, labelName: '接入总量(条)', color })` 生成居中于圆心的两行文案（说明 + 千分位总量），echarts 原生定位圆心、随 center / radius 自动跟随；数据项无需冗余携带总量；
- **清单式图例**：`legend: createSummaryLegend(tokens, slices, { itemGap: 14 })` 生成右侧纵向图例（富文本三列：名称 / 数值 / 占比，列宽固定对齐、数字右对齐），hover 高亮、点击显隐联动为原生行为；占比小数位可用 `percentDigits` 覆盖；
- **序列色建议显式声明**：显式设置 `itemStyle.color` 的序列**不消耗调色板槽位**，会让后续继承色的序列错位取 `palette[0]` 而撞色——混用「显式色 + 继承色」时，建议全部显式声明（颜色可从 `getTheme(theme).palette` 取，保持主题一致）；
- **渐变**：`linearGradient` / `radialGradient` 工具生成 echarts 原生渐变对象，可赋给任意颜色字段（`itemStyle.color`、`areaStyle.color`、`config.color` 等）；
- `useChart` 对应 `seriesOptions` 选项（创建期注入 + 运行期 `setSeriesOptions` / `resetSeriesOptions`，见上方快照语义）。

### dataset / encode（raw 模式）

需要 dataset、transform 管道或自定义维度映射时切到专家档——config 即 option 本体，预设与主题仍打底：

```vue
<ChartPro
	type="line"
	mode="raw"
	:config="{
		dataset: { source: [['月份', '收入'], ['1月', 120], ['2月', 200]] },
		xAxis: { type: 'category' },
		series: [{ type: 'line', encode: { x: 0, y: 1 } }],
	}"
/>
```

- raw 模式下 `data` 可选：传入（如 `{ x: [], series: [] }`）仍可驱动空态判定；未传时空态由业务自理；
- 预设 tooltip formatter 对 dataset 模式天然兼容：`params.value` 为整行数据时按 `encode.y` 解析出该序列的标量值展示（业务侧自定义 formatter 同理，需自行按 encode 取维度）；
- raw 模式下 `config.xAxis` / `config.yAxis` 的对象简写与 contract 模式同语义（按位置合并进预设）——`yAxis: {}` 这类空简写不会摧毁预设的虚线分隔线等默认值，`yAxis: null` 仍为显式删除；
- raw 模式下 `config.xAxis` / `config.yAxis` 的对象简写与 contract 模式同语义（按位置合并进预设）——`yAxis: {}` 这类空简写不会摧毁预设的虚线分隔线等默认值，`yAxis: null` 仍为显式删除；
- `useChart` 对应 `mode: 'raw'` 选项；此模式下 `applyData` 无效（数据不经过合同），开发期警告。

### 隐藏 tab 中的图表

`auto-fit`（默认开）下无需处理：容器隐藏时尺寸为 0 不初始化，tab 激活后 ResizeObserver 首帧回调自动完成初始化。

### 自定义 loading 遮罩

```vue
<ChartPro type="line" :data="data" :loading="loading" :loading-option="{ text: '正在拉取数据…', fontSize: 16 }" />
```

字段与 echarts `showLoading` 同名，只传需要改的，其余沿用主题默认值；`useChart` 用 `setLoadingOption` 运行期更新。

### 需要库未内置的图表（仪表盘、漏斗、桑基等）

内置 6 种类型不满足时，分两步：

1. `registerECharts` 注册需要的 echarts 模块（在图表首次渲染前调用）；
2. 用 `mode="raw"` 传原生 option。

```ts
import { registerECharts } from '@/chartPro/src';
import { GaugeChart, FunnelChart } from 'echarts/charts';

registerECharts([GaugeChart, FunnelChart]);
```

```vue
<ChartPro mode="raw" :config="{ series: [{ type: 'gauge', data: [{ value: 72, name: '完成率' }] }] }" />
```

`dataset.transform` 与 `graphic` 自定义图形的组件已默认注册，raw 模式可直接使用。

### 访问原生 echarts 实例

导出图片、派发动作等需要原生实例时，通过引擎的 `getChart()` 获取：

```ts
// ChartPro：ref.getInstance().getChart()；useChart：chart.instance.value?.getChart()
const png = engine.getChart()?.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' });
engine.getChart()?.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 2 });
```

`getChart()` 在图表初始化前和销毁后返回 `null`。**只用于读取和交互，不要在外部调用 `setOption`**：外部 `setOption` 会绕过引擎的组件收缩检测，造成旧序列残留；改数据请走 `data` 或 `applyOption`。

### 柱线混合图的图例图标

折线画在柱状图里时，图例图标默认跟随图表类型（柱状的圆角方块）。想让折线项显示为线条，用导出的 `LEGEND_ICONS` 逐项指定：

```ts
import { LEGEND_ICONS } from '@/chartPro/src';
// config: { legend: { data: [{ name: '营业额' }, { name: '利润率', icon: LEGEND_ICONS.line }] } }
```

## 与旧 chart 包的差异（迁移参考）

| 旧包 | chartPro |
| --- | --- |
| `useChart().options.value.series[0].data = x`（下标驱动） | `data` props 整体替换 / `setSeriesData(name, values)` |
| 手动 `showLoading/hideLoading/setEmptyChart` 互斥编排 | `loading` props + 数据空态自动判定 |
| 组件删除需 dispose 重建 | `config` 置 `null` 或自动 replaceMerge |
| `optionMerge` 自定义深合并（数组索引合并等特例） | 简化语义：对象递归、数组整体替换；增删语义交还 echarts |
| window resize + fullscreenchange hack | ResizeObserver（容器级，全屏/布局变化天然覆盖） |
| 手动 `dispose()`（遗漏即泄漏） | 作用域托管，卸载自动回收 |
