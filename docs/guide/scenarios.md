# 常见场景

## tab 切换不同数据维度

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

三个维度的序列数量与 x 轴长度均不同（序列 3→1→2、x 轴 8→4→6）：切到「营业额」时旧序列与旧 x 轴自动清除，快速连点由请求时序控制兜底——

<DemoContainer src="./demos/LineDimension.vue" />

## 数据量决定是否展示 dataZoom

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

超过 12 条自动展示底部缩放条；切回少量数据时以 `dataZoom: null` 显式删除组件——隐藏的 dataZoom 仍会过滤数据，必须移除：

<DemoContainer src="./demos/BarZoom.vue" />

## 序列级定制（seriesOptions）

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
- **序列色建议显式声明**：显式设置 `itemStyle.color` 的序列**不消耗调色板槽位**，会让后续继承色的序列错位取 `palette[0]` 而撞色——混用「显式色 + 继承色」时，建议全部显式声明（颜色可从 `getTheme(theme).palette` 取，保持主题一致）；
- `useChart` 对应 `seriesOptions` 选项（创建期注入 + 运行期 `setSeriesOptions` / `resetSeriesOptions`，见[快照语义](/components/use-chart#config-seriesoptions-快照语义)）。

柱线混合 + 双 y 轴 + 数据项级高亮（`key` 寻址覆盖序列类型、`itemStyle` 回调按 dataIndex 定位峰值柱）：

<DemoContainer src="./demos/SeriesOptionsMixed.vue" />

## 渐变配色

`linearGradient` / `radialGradient` 工具生成 echarts 原生渐变对象，可赋给任意颜色字段（`itemStyle.color`、`areaStyle.color`、`config.color` 等），经 `seriesOptions` 注入序列级字段；渐变色取主题调色板派生（本色 → 半透明）。「纯色 ↔ 渐变」切换是两种显式赋值的对照（合并语义：覆盖即生效）：

<DemoContainer src="./demos/Gradient.vue" />

## 环形图 · 中心总量与图例清单

大屏常用形态：环形 + 中心总量 + 右侧纵向清单图例，全部由构造器生成、无内容测量：

- **环形中心总量**：`label: createCenterTotalLabel({ total, labelName: '接入总量(条)', color })` 生成居中于圆心的两行文案（说明 + 千分位总量），echarts 原生定位圆心、随 center / radius 自动跟随；数据项无需冗余携带总量；
- **清单式图例**：`legend: createSummaryLegend(tokens, slices, { itemGap: 14 })` 生成右侧纵向图例（富文本三列：名称 / 数值 / 占比，列宽固定对齐、数字右对齐），hover 高亮、点击显隐联动为原生行为；占比小数位可用 `percentDigits` 覆盖；

<DemoContainer src="./demos/DonutSummary.vue" />

## dataset / encode（raw 模式）

需要 dataset、transform 管道或自定义维度映射时切到专家档——config 即 option 本体，预设与主题仍打底：

<DemoContainer src="./demos/RawMode.vue" />

- raw 模式下 `data` 可选：传入（如 `{ x: [], series: [] }`）仍可驱动空态判定；未传时空态由业务自理；
- 预设 tooltip formatter 对 dataset 模式天然兼容：`params.value` 为整行数据时按 `encode.y` 解析出该序列的标量值展示（业务侧自定义 formatter 同理，需自行按 encode 取维度）；
- raw 模式下 `config.xAxis` / `config.yAxis` 的对象简写与 contract 模式同语义（按位置合并进预设）——`yAxis: {}` 这类空简写不会摧毁预设的虚线分隔线等默认值，`yAxis: null` 仍为显式删除；
- `useChart` 对应 `mode: 'raw'` 选项；此模式下 `applyData` 无效（数据不经过合同），开发期警告。

## 隐藏 tab 中的图表

`auto-fit`（默认开）下无需处理：容器隐藏时尺寸为 0 不初始化，tab 激活后 ResizeObserver 首帧回调自动完成初始化。

## 三态切换与自定义 loading 遮罩

loading / 空态由 props 声明式驱动（互斥逻辑内置），容器尺寸变化由 ResizeObserver 自愈——

<DemoContainer src="./demos/ThreeStates.vue" />

loading 遮罩字段与 echarts `showLoading` 同名，只传需要改的，其余沿用主题默认值：

```vue
<ChartPro type="line" :data="data" :loading="loading" :loading-option="{ text: '正在拉取数据…', fontSize: 16 }" />
```

`useChart` 用 `setLoadingOption` 运行期更新；空态文案 / 插图对应 `empty-text` / `empty-image` props（见[数据合同 · 空态规则](/guide/data-contract#空态规则)）。

## 需要库未内置的图表（仪表盘、漏斗、桑基等）

内置 6 种类型不满足时，分两步：

1. `registerECharts` 注册需要的 echarts 模块（在图表首次渲染前调用）；
2. 用 `mode="raw"` 传原生 option。

```ts
import { registerECharts } from '@/chartPro/src';
import { GaugeChart, FunnelChart } from 'echarts/charts';

registerECharts([GaugeChart, FunnelChart]);
```

<DemoContainer src="./demos/RegisterExtend.vue" />

`dataset.transform` 与 `graphic` 自定义图形的组件已默认注册，raw 模式可直接使用。

## 访问原生 echarts 实例

导出图片、派发动作等需要原生实例时，通过引擎的 `getChart()` 获取：

```ts
// ChartPro：ref.getInstance().getChart()；useChart：chart.instance.value?.getChart()
const png = engine.getChart()?.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' });
engine.getChart()?.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 2 });
```

`getChart()` 在图表初始化前和销毁后返回 `null`。**只用于读取和交互，不要在外部调用 `setOption`**：外部 `setOption` 会绕过引擎的组件收缩检测，造成旧序列残留；改数据请走 `data` 或 `applyOption`。

## 柱线混合图的图例图标

折线画在柱状图里时，图例图标默认跟随图表类型（柱状的圆角方块）。想让折线项显示为线条，用导出的 `LEGEND_ICONS` 逐项指定：

```ts
import { LEGEND_ICONS } from '@/chartPro/src';
// config: { legend: { data: [{ name: '营业额' }, { name: '利润率', icon: LEGEND_ICONS.line }] } }
```
