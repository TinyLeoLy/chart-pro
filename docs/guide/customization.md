# 深度定制

本页按定制层级组织：序列级定制（seriesOptions）、整图配置（config）、raw 模式。四个入口的概念与寻址方式见[基础概念 · 配置分层](/guide/concepts#配置分层)。

## 序列级定制（seriesOptions）

seriesOptions 按序列寻址键注入原生 echarts 字段，堆叠、双 y 轴、柱线混合、数据项级高亮这类序列级定制都走这里：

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
- **合并语义：「撤回定制」必须显式覆盖**。echarts 合并不删除已注入字段，开关型定制（如高亮开/关）关闭时，应把字段显式恢复为基线值（如 `itemStyle: { color: 基色 }`），而不是删掉 patch；删掉 patch 等于本轮没有提及该字段，旧样式会原样保留；
- **序列色建议显式声明**。显式设置 `itemStyle.color` 的序列不消耗调色板槽位，会使后续使用继承色的序列错位取到 `palette[0]` 而撞色；混用显式色与继承色时，建议全部显式声明（颜色可从 `getTheme(theme).palette` 取，保持主题一致）；
- `useChart` 对应 `seriesOptions` 选项，创建期注入；运行期用 `setSeriesOptions` 更新、`resetSeriesOptions` 重置（见[快照语义](/components/use-chart#config-seriesoptions-快照语义)）。

柱线混合 + 双 y 轴 + 数据项级高亮（`key` 寻址覆盖序列类型、`itemStyle` 回调按 dataIndex 定位峰值柱）：

<DemoContainer src="./demos/SeriesOptionsMixed.vue" />

## 渐变配色

`linearGradient` / `radialGradient` 工具生成 echarts 原生渐变对象，可赋给任意颜色字段（`itemStyle.color`、`areaStyle.color`、`config.color` 等），经 `seriesOptions` 注入序列级字段；渐变色取主题调色板派生（本色 → 半透明）。纯色与渐变之间的切换就是两种显式赋值（合并语义：覆盖即生效）：

<DemoContainer src="./demos/Gradient.vue" />

## 环形图 · 中心总量与图例清单

大屏上常见的组合形态：环形图中心显示总量，右侧配一份清单式图例，分别由两个构造器生成：

- 环形中心总量：`label: createCenterTotalLabel({ total, labelName: '接入总量(条)', color })` 生成居中于圆心的两行文案（说明 + 千分位总量），echarts 原生定位圆心、随 center / radius 自动跟随，数据里不用重复带总量字段；
- 清单式图例：`legend: createSummaryLegend(tokens, slices, { itemGap: 14 })` 生成右侧纵向图例（富文本三列：名称 / 数值 / 占比，列宽固定对齐、数字右对齐），hover 高亮、点击显隐联动为原生行为；占比小数位可用 `percentDigits` 覆盖；

<DemoContainer src="./demos/DonutSummary.vue" />

## tooltip 内容定制

`createTooltipFormatter` 工厂覆盖默认 formatter 的全部场景，产出后经 config 注入：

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

未知序列类型的 marker 回退 echarts 默认 `item.marker`；全空值数据不展示 tooltip，空值行自动过滤。tooltip 浮层的底色、文字色、边框色由主题 token 控制（`tooltipBgColor` / `tooltipTextColor` / `tooltipBorderColor`），调整配色见[主题与扩展](/guide/theme)。切换下方示例的组合按钮并悬停图表，查看各定制项效果（默认形态不需要任何配置）：

<DemoContainer src="./demos/TooltipFormatter.vue" />

雷达（数组值形态）默认 tooltip 自动按指标展开为「指标名: 数值」多行。自定义雷达 tooltip 时 `createTooltipFormatter` 必须传 `indicators`（行名上下文，取自数据格式的 indicators），缺失时维度数组会退化为逗号拼接展示：

```ts
createTooltipFormatter(getTheme(theme), {
	indicators: radarData.indicators,   // ★ 行名上下文，必传
	cb: (item) => (item.name === '客服' ? { hideMarker: true } : { unit: ' 分' }),
});
```

<DemoContainer src="./demos/Radar.vue" />

## dataset / encode（raw 模式）

需要 dataset、transform 管道或自定义维度映射时，切换到 raw 模式。此时 `config` 就是 option 本体，预设与主题仍打底：

<DemoContainer src="./demos/RawMode.vue" />

- raw 模式下 `data` 可选：传入（如 `{ x: [], series: [] }`）仍可驱动空态判定；未传时空态由业务自理；
- 预设 tooltip formatter 同样适用于 dataset 模式：`params.value` 为整行数据时按 `encode.y` 解析出该序列的标量值展示（业务侧自定义 formatter 同理，需自行按 encode 取维度）；
- raw 模式下 `config.xAxis` / `config.yAxis` 的对象简写与 contract 模式同语义（按位置合并进预设），因此 `yAxis: {}` 这类空简写不会清掉预设的虚线分隔线等默认值；`yAxis: null` 仍为显式删除；
- `useChart` 对应 `mode: 'raw'` 选项；此模式下 `applyData` 无效（数据不经过合同），开发期警告。

## 扩展图表（仪表盘、漏斗、桑基等）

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

## 程序化交互：动作派发

鼠标之外的图表交互（按钮触发高亮、定位 tooltip、切换 dataZoom 等）通过 ref 上的动作方法完成，无需拿原生实例：

```vue
<ChartPro ref="chartRef" type="bar" :data="data" />

const chartRef = ref<InstanceType<typeof ChartPro>>();
chartRef.value?.highlight({ series: 'sales', dataIndex: 2 }); // 临时高亮
chartRef.value?.select({ series: 'sales', dataIndex: 2 });    // 选中（固定高亮）
chartRef.value?.showTip({ series: 'sales', dataIndex: 2 });   // 弹出 tooltip
chartRef.value?.hideTip();
chartRef.value?.dispatchAction({ type: 'dataZoom', start: 0, end: 50 }); // 其余 echarts 动作
```

| 方法 | 说明 |
| --- | --- |
| `highlight(target)` | 临时高亮数据项，与鼠标 hover 同状态，鼠标划过后被清除 |
| `downplay(target?)` | 取消临时高亮，不传 `target` 取消全部 |
| `select(target)` | 选中数据项，与 hover 解耦，保持到 `unselect`；系列需开启 `selectedMode` |
| `unselect(target?)` | 取消选中，不传 `target` 取消全部 |
| `showTip(target)` | 弹出 tooltip：按数据项寻址，或只传 `x` / `y`（容器内像素坐标）在指定位置触发 |
| `hideTip()` | 隐藏 tooltip |
| `dispatchAction(payload)` | 派发任意 echarts 动作，`payload` 与 echarts `dispatchAction` 入参一致 |

`target` 的寻址字段：

```ts
interface TActionTarget {
	series?: string;      // 序列寻址键（key ?? name），与 seriesOptions 同一套寻址
	seriesIndex?: number; // 原生下标
	seriesId?: string;    // 原生 id
	dataIndex?: number;   // 数据项下标（类目轴原始顺序，不受 dataZoom 影响）
}
```

`series` 传合同里的序列寻址键即可，组件按数据顺序换算成 echarts 认的序列下标。raw 模式或 `config.series` 整体替换时序列不经过数据格式，改用 `seriesIndex` / `seriesId`。不传 `dataIndex` 时作用于整条序列。

图表未初始化（容器尚无尺寸）或已销毁时，动作方法直接忽略，不报错。

下方示例对比两种高亮：`highlight` 触发的临时高亮在鼠标划过图表再移开后消失；`select` 触发的选中不受鼠标影响，直到 `unselect`：

<DemoContainer src="./demos/DispatchAction.vue" />

## 访问原生 echarts 实例

导出图片等需要原生实例的能力，通过引擎的 `getChart()` 获取：

```ts
// ChartPro：ref.getInstance().getChart()；useChart：chart.instance.value?.getChart()
const png = engine.getChart()?.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' });
```

下方示例点击「导出 PNG」下载当前图表：

<DemoContainer src="./demos/GetInstance.vue" />

`getChart()` 在图表初始化前和销毁后返回 `null`。**获取到的实例只用于读取和交互，不要在外部调用 `setOption`**：外部 `setOption` 会绕过引擎的组件收缩检测，造成旧序列残留。需要改数据时，请走 `data` 或 `applyOption`。

`useChart` 的动作方法挂在引擎上：`chart.instance.value?.highlight(...)`，入参同上。

## 柱线混合图的图例图标

折线画在柱状图里时，图例图标默认跟随图表类型（柱状的圆角方块）。想让折线项显示为线条，用导出的 `LEGEND_ICONS` 逐项指定：

```ts
import { LEGEND_ICONS } from '@/chartPro/src';
// config: { legend: { data: [{ name: '营业额' }, { name: '利润率', icon: LEGEND_ICONS.line }] } }
```

下方示例中「利润率」已被 seriesOptions 覆盖为折线，图例图标通过 `LEGEND_ICONS.line` 显示为线条：

<DemoContainer src="./demos/LegendIcons.vue" />

## 空态图与配色

数据为空时组件自动挂载空态遮罩，默认渲染内置空态图和「暂无数据」文案。

### 开关与自定义图片

`emptyImage` 支持 `boolean | string`，组件 props、useChart 选项与运行期 `setEmptyImage` 三处等价：

```ts
emptyImage: false                     // 不显示插图
emptyImage: '/img/my-empty.svg'       // 自定义图片，img.src 直通
setEmptyImage('/img/other.png')       // 运行期切换
```

自定义图片的配色由图片文件自身决定，组件不做处理。

### 主题色

内置空态图（内联 SVG）的配色跟随 CSS 变量 `--chart-pro-empty-color`；未声明时使用主题配置的 `emptyTextColor`（即「暂无数据」文字的颜色，随 light / dark 切换），灰色部分固定不参与。

对齐项目主题色：

```css
:root {
	--chart-pro-empty-color: #ff6b35;
}
```

只在某个容器生效，或跟随宿主已有变量：

```css
.my-widget .chart-pro-empty {
	--chart-pro-empty-color: var(--my-brand);
}
```

::: tip
「暂无数据」文字与插图继承同一个颜色。文字想保持灰色时单独指定：

```css
.chart-pro-empty__text { color: #8e9095; }
```
:::

### 遮罩 class

自定义样式用这几个类名：`.chart-pro-empty`（遮罩容器）、`.chart-pro-empty__svg`（内置空态图）、`.chart-pro-empty__img`（自定义图片）、`.chart-pro-empty__text`（文案）。

## 接下来

- [主题与扩展](/guide/theme)：注册业务主题、配色 token 说明
- [ChartPro 组件](/components/chart-pro)：完整 props / events / 实例方法
