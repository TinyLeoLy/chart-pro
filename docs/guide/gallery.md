# 图表示例

本页按图表类型组织，回答「chartPro 能画哪些图」：六种内置类型与扩展图表都只需要 `type` 和 `data`，每类附一个可运行的示例，源码可展开。按能力（序列定制、tooltip、raw 模式等）浏览示例见[示例总览](/guide/examples)。

## 柱状图 / 折线图

柱状图和折线图共用类目型数据（`x` + `series`），换个 `type` 就是另一种形态：

<DemoContainer src="./demos/BarBasic.vue" />

<DemoContainer src="./demos/LineBasic.vue" />

柱线混合不需要单独的图表类型：用 `seriesOptions` 把某条序列覆盖成折线即可，写法见[深度定制 · 序列级定制](/guide/customization#序列级定制-seriesoptions)。

## 饼图

饼图的数据是扇区集合，对应一条序列的 `data`；环形效果通过 `seriesOptions` 注入原生 `radius` 字段实现：

<DemoContainer src="./demos/PieRingToggle.vue" />

## 雷达图

`indicators` 定义维度，`values` 与指标一一对应；tooltip 自动按指标展开为「指标名: 数值」多行：

<DemoContainer src="./demos/Radar.vue" />

## 热力图

数据由 x/y 双类目和 `[x 下标, y 下标, 值]` 三元组构成；visualMap 颜色梯度由主题调色板派生：

<DemoContainer src="./demos/Heatmap.vue" />

## 矩形树图

层级数据直接透传给 echarts 树结构（数据格式本身就是它的最小形态），面积按 `value` 映射：

<DemoContainer src="./demos/Treemap.vue" />

## 扩展图表（仪表盘、漏斗、桑基等）

内置类型不够用时，先用 `registerECharts` 注册需要的 echarts 模块，再用 `mode="raw"` 传原生 option；预设与主题仍然生效。详见[深度定制 · 扩展图表](/guide/customization#扩展图表-仪表盘、漏斗-桑基等)：

<DemoContainer src="./demos/RegisterExtend.vue" />

## 接下来

- [基础概念](/guide/concepts)：数据格式、配置分层、状态管理的完整定义
- [交互场景](/guide/scenarios)：tab 切换、dataZoom、隐藏 tab 等实际交互的处理方式
