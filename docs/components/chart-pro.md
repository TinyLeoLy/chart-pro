# ChartPro 图表组件

ChartPro 组件是声明式入口，适合大多数常见图表场景（约 90%）：通过 props 单向传入数据与配置，数据或配置变化时自动重渲染，组件增删由框架自动同步。快速上手见[快速上手](/guide/quickstart)。

<script setup>
import chartProApi from '../api/chart-pro.json';
</script>

## 基础用法

传入 `type` 和 `data` 渲染基础图表；细节定制通过 `config` 注入原生 echarts 字段，预设仍然生效：

<DemoContainer src="./demos/BarBasic.vue" />

## Props

由源码 JSDoc 自动生成（`npm run docs:api`），生成内容跟随源码更新，与代码保持一致：

<ApiTable :items="chartProApi.props" />

## Events

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| ready | `(engine: ChartEngine)` | 引擎就绪（命令式入口，一般不需要） |
| click / dblclick / mousedown / mouseup / mouseover / mouseout / contextmenu | echarts 回调参数 | echarts 事件原样透传 |
| legendselectchanged / legendunselected | echarts 回调参数 | 图例交互事件透传 |
| datazoom | echarts 回调参数 | 数据缩放事件透传 |

事件透传示例：点击图例项切换显隐，`@legendselectchanged` 收到 echarts 原始 payload（`{ type, name, selected }`）：

<DemoContainer src="./demos/LegendToggle.vue" />

## 暴露实例方法（ref）

| 方法 | 说明 |
| --- | --- |
| `getInstance()` | 获取底层 `ChartEngine`（极端定制时使用）；再调 `getChart()` 可拿原生 echarts 实例（见[深度定制 · 访问原生实例](/guide/customization#访问原生-echarts-实例)） |
| `resize()` | 手动同步尺寸（`auto-fit=false` 或容器被动变化时使用） |
| `highlight(target)` / `downplay(target?)` | 临时高亮 / 取消临时高亮（与 hover 同状态） |
| `select(target)` / `unselect(target?)` | 选中 / 取消选中（与 hover 解耦的固定高亮，系列需开 `selectedMode`） |
| `showTip(target)` / `hideTip()` | 程序化弹出 / 隐藏 tooltip |
| `dispatchAction(payload)` | 派发任意 echarts 动作，`payload` 与 echarts `dispatchAction` 入参一致 |

`target` 按序列寻址键定位数据项，如 `{ series: 'sales', dataIndex: 2 }`，完整说明与可运行示例见[深度定制 · 程序化交互](/guide/customization#程序化交互-动作派发)。图表未初始化或已销毁时这些方法直接忽略。

## config 约定（重要）

- **样式与行为的定制只写原生 echarts 字段**，例如 `config: { legend: { top: 66 }, yAxis: { name: '（辆）' } }`；
- `config.xAxis` / `config.yAxis` 按位置与预设合并：对象简写如 `yAxis: { name: '（万）' }`，或使用数组。只覆盖给出的字段，其余预设默认值保留，多出的轴直接生效。`yAxis: null` 仍是显式删除组件；
- 图例 icon 与 tooltip marker 按图表类型自动区分（组件内置约定，无需配置）：折线图图例为扁长条 icon，柱状图为圆角方块 icon，tooltip 默认 formatter 的 marker 形状与图例一致。需要覆盖时使用 `config: { legend: { icon: 'circle' } }`；
- 需要显式删除组件时传 `null`：`config: { dataZoom: null }` 会以 `replaceMerge` 移除该组件，而 `show: false` 只是隐藏 UI，组件仍在工作；
- **`config.series` 会整体替换生成的序列**（高级用法，数据映射责任自负）；与 `series-options` 同时出现属于误用，此时整体替换生效，并伴随开发期警告；
- 组件数组数量减少时（series 3→1、yAxis 2→1 等）框架自动 `replaceMerge`，无需任何额外处理。

配置分层的概念（data → seriesOptions → config → raw）见[基础概念 · 配置分层](/guide/concepts#配置分层)；序列级定制、tooltip 内容定制、raw 模式、扩展图表等深度用法与可运行示例见[深度定制](/guide/customization)。
