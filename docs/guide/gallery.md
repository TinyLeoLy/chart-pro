# 图表示例

本页列出 chartPro 支持的图表类型：六种内置类型与扩展图表，均通过 `type` 和 `data` 两个 props 使用，状态切换、主题、容器自适应已内置；每类示例均可展开查看源码。

## 柱状图 / 折线图

类目型数据（`x` + `series`）。柱线混合无需独立类型，用 `seriesOptions` 按序列覆盖 `type` 即可（见[深度定制](/guide/customization#序列级定制-seriesoptions)）：

<DemoContainer src="./demos/BarBasic.vue" />

## 饼图

饼图数据为扇区集合，对应一条序列的 `data`；环形效果通过 `seriesOptions` 注入原生 `radius` 字段实现：

<DemoContainer src="./demos/PieRingToggle.vue" />

## 雷达图

`indicators` 定义维度，`values` 与指标一一对应；tooltip 自动按指标展开为「指标名: 数值」多行：

<DemoContainer src="./demos/Radar.vue" />

## 热力图

数据由 x/y 双类目和 `[x 下标, y 下标, 值]` 三元组构成；visualMap 颜色梯度由主题调色板派生：

<DemoContainer src="./demos/Heatmap.vue" />

## 矩形树图

层级数据直接透传给 echarts 树结构（数据合同本身就是它的最小形态），面积按 `value` 映射：

<DemoContainer src="./demos/Treemap.vue" />

## 扩展图表（仪表盘、漏斗、桑基等）

内置类型不满足时，先用 `registerECharts` 注册需要的 echarts 模块，再用 `mode="raw"` 传原生 option；预设与主题仍然生效。详见[深度定制 · 扩展图表](/guide/customization#扩展图表-仪表盘-漏斗-桑基等)：

<DemoContainer src="./demos/RegisterExtend.vue" />
