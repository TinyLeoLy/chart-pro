# 示例总览

本页汇总 chartPro 的全部可运行示例，按能力分组。左侧「示例总览」菜单可直达各分组，右侧目录可跳到具体示例；点击卡片底部来源行跳到示例所在的文档章节，源码展开、主题联动等都在该章节内体验。图表类型视角的浏览见[图表示例](/guide/gallery)。

## 数据与序列

### 基础用法

基础柱状图：type + data 两个 props 即成图（三态/主题/自适应开箱即用），config 注入 y 轴单位

<DemoCard name="BarBasic" page="/components/chart-pro" anchor="#基础用法" where="ChartPro 图表组件 · 基础用法" />

### tab 切换不同数据维度

折线图 · tab 切换维度：序列数量 3→1→2 与 x 轴长度同时变化，验证无残留/无脏数据

<DemoCard name="LineDimension" page="/guide/scenarios" anchor="#tab-切换不同数据维度" where="交互场景 · tab 切换不同数据维度" />

### 饼图

饼图 · 占比与环形切换：seriesOptions 按序列名注入原生 radius 字段，一行切环形图

<DemoCard name="PieRingToggle" page="/guide/gallery" anchor="#饼图" where="图表示例 · 饼图" />

### 矩形树图

矩形树图：层级数据直通（合同即 echarts 树结构的最小形态）

<DemoCard name="Treemap" page="/guide/gallery" anchor="#矩形树图" where="图表示例 · 矩形树图" />

### 热力图

热力图：x/y 双类目 + [x 下标, y 下标, 值] 三元组；visualMap 颜色梯度取自主题调色板

<DemoCard name="Heatmap" page="/guide/gallery" anchor="#热力图" where="图表示例 · 热力图" />

### tooltip 内容定制

雷达图：indicators 定义维度，多序列对比；tooltip 按指标展开，cb 定制与其他类型同构

<DemoCard name="Radar" page="/guide/customization" anchor="#tooltip-内容定制" where="深度定制 · tooltip 内容定制" />

### 环形图 · 中心总量与图例清单

环形图 · 中心总量与图例清单（大屏常用形态）： 中心总量 = createCenterTotalLabel 生成圆心 label（echarts 原生定位圆心，随 center/radius 自动跟随）； 右侧清单 = createSummaryLegend 构造器（纵向 + 富文本三列：名称 / 数值 / 占比，定宽对齐）； 联动（hover 高亮、点击显隐）为原生行为。无内容测量、无布局计算

<DemoCard name="DonutSummary" page="/guide/customization" anchor="#环形图-中心总量与图例清单" where="深度定制 · 环形图 · 中心总量与图例清单" />

## 配置分层

### 序列级定制（seriesOptions）

序列级配置 seriesOptions：柱线混合（按寻址键 key 覆盖 type/yAxisIndex）+ itemStyle 回调高亮峰值柱

<DemoCard name="SeriesOptionsMixed" page="/guide/customization" anchor="#序列级定制seriesoptions" where="深度定制 · 序列级定制（seriesOptions）" />

### 渐变配色

渐变 · 原生渐变配色（linearGradient 工具）：柱体纵向渐变（本色 → 半透明）； 产物为 echarts 原生渐变对象，经 seriesOptions 注入序列级字段； 开关切换「纯色 ↔ 渐变」对照——两种状态都是显式赋值（合并语义：覆盖即生效）

<DemoCard name="Gradient" page="/guide/customization" anchor="#渐变配色" where="深度定制 · 渐变配色" />

### 柱线混合图的图例图标

柱线混合图的图例图标：LEGEND_ICONS.line 逐项指定折线项的图例图标

<DemoCard name="LegendIcons" page="/guide/customization" anchor="#柱线混合图的图例图标" where="深度定制 · 柱线混合图的图例图标" />

### tooltip 内容定制

Tooltip formatter 定制工厂：cb 逐项覆盖 / colorImportant / hideTitle / hideMarker（切换组合查看效果）

<DemoCard name="TooltipFormatter" page="/guide/customization" anchor="#tooltip-内容定制" where="深度定制 · tooltip 内容定制" />

### dataset / encode（raw 模式）

raw 模式：dataset + encode —— config 即 option 本体，预设网格/tooltip 与主题配色仍打底

<DemoCard name="RawMode" page="/guide/customization" anchor="#dataset-encoderaw-模式" where="深度定制 · dataset / encode（raw 模式）" />

### 扩展图表（仪表盘、漏斗、桑基等）

扩展图表：registerECharts 注册库未内置的 echarts 模块（须在首次渲染前）， 配合 mode="raw" 传原生 option；预设图例与主题调色板仍然生效

<DemoCard name="RegisterExtend" page="/guide/customization" anchor="#扩展图表仪表盘漏斗桑基等" where="深度定制 · 扩展图表（仪表盘、漏斗、桑基等）" />

## 状态与布局

### 状态切换与自定义 loading 遮罩

三态与容器自适应：loading/空态声明式切换 + 拖动滑杆验证 ResizeObserver 自愈

<DemoCard name="ThreeStates" page="/guide/scenarios" anchor="#状态切换与自定义-loading-遮罩" where="交互场景 · 状态切换与自定义 loading 遮罩" />

### 隐藏 tab 中的图表

隐藏 tab 中的图表：auto-fit 下隐藏容器不初始化，tab 激活后 ResizeObserver 首帧回调自动 init

<DemoCard name="HiddenTab" page="/guide/scenarios" anchor="#隐藏-tab-中的图表" where="交互场景 · 隐藏 tab 中的图表" />

### 数据量决定是否展示 dataZoom

柱状图 · 数据量切换：>12 条自动出现 dataZoom，减少时通过 dataZoom:null 移除（不再过滤数据）

<DemoCard name="BarZoom" page="/guide/scenarios" anchor="#数据量决定是否展示-datazoom" where="交互场景 · 数据量决定是否展示 dataZoom" />

## 入口与运行期

### applyData 竞态控制

useChart 命令式入口：applyData 内置请求时序，慢接口响应自动丢弃

<DemoCard name="UseChartRace" page="/components/use-chart" anchor="#applydata-竞态控制" where="useChart · applyData 竞态控制" />

### config / seriesOptions 快照语义

useChart 运行期配置：config/seriesOptions 快照——增量合并、null 删除、reset 回滚

<DemoCard name="UseChartRuntimeConfig" page="/components/use-chart" anchor="#config-seriesoptions-快照语义" where="useChart · config / seriesOptions 快照语义" />

### 访问原生 echarts 实例

访问原生 echarts 实例：ref.getInstance().getChart() 导出图片 / dispatchAction 高亮

<DemoCard name="GetInstance" page="/guide/customization" anchor="#访问原生-echarts-实例" where="深度定制 · 访问原生 echarts 实例" />

### Events

图例事件透传：@legendselectchanged 拿到图例选择状态，payload 为 echarts 原始事件对象

<DemoCard name="LegendToggle" page="/components/chart-pro" anchor="#events" where="ChartPro 图表组件 · Events" />

playground（`npm run playground`）与文档站复用同一批 demo 文件（单源在 `docs/demos/`），无需在两处重复维护。
