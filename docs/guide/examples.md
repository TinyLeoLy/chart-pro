# 示例总览

本页按能力分组汇总全部可运行示例，每个卡片都是真实渲染的图表，可以直接交互。点击卡片底部的来源行可以跳到该示例所在的文档章节，源码展开与主题切换都在章节页内。按图表类型浏览见[图表示例](/guide/gallery)。

## 数据与序列

### 基础柱状图

基础柱状图：只传 type 和 data 两个 props；y 轴单位经 config 注入

<DemoCard name="BarBasic" page="/components/chart-pro" anchor="#基础用法" where="ChartPro 图表组件 · 基础用法" />

### 基础折线图

基础折线图：type="line" 与柱状图共用同一种数据格式，多条序列自动分配调色板配色

<DemoCard name="LineBasic" page="/guide/gallery" anchor="#柱状图-折线图" where="图表示例 · 柱状图 / 折线图" />

### tab 切换不同数据维度

折线图 · tab 切换数据维度：序列数量 3→1→2、x 轴长度同时变化，旧序列与旧类目自动清除

<DemoCard name="LineDimension" page="/guide/scenarios" anchor="#tab-切换不同数据维度" where="交互场景 · tab 切换不同数据维度" />

### 饼图

饼图 · 占比与环形切换：seriesOptions 按寻址键 key 注入原生 radius 字段，一行切环形图

<DemoCard name="PieRingToggle" page="/guide/gallery" anchor="#饼图" where="图表示例 · 饼图" />

### 矩形树图

矩形树图：层级数据直接作为序列 data 使用，节点面积按 value 映射

<DemoCard name="Treemap" page="/guide/gallery" anchor="#矩形树图" where="图表示例 · 矩形树图" />

### 热力图

热力图：x/y 双类目 + [x 下标, y 下标, 值] 三元组；visualMap 颜色梯度取自主题调色板

<DemoCard name="Heatmap" page="/guide/gallery" anchor="#热力图" where="图表示例 · 热力图" />

### 雷达图

雷达图：indicators 定义维度，多序列对比；tooltip 按指标逐行展开，formatter 定制写法与其他类型一致

<DemoCard name="Radar" page="/guide/customization" anchor="#tooltip-内容定制" where="深度定制 · tooltip 内容定制" />

### 环形图 · 中心总量与图例清单

环形图 · 中心总量与图例清单（大屏常用形态）：createCenterTotalLabel 生成圆心总量文案， createSummaryLegend 生成右侧清单图例（名称 / 数值 / 占比三列对齐）

<DemoCard name="DonutSummary" page="/guide/customization" anchor="#环形图-·-中心总量与图例清单" where="深度定制 · 环形图 · 中心总量与图例清单" />

## 配置分层

### 序列级定制（seriesOptions）

序列级配置 seriesOptions：按寻址键 key 覆盖 type / yAxisIndex 实现柱线混合，itemStyle 回调高亮峰值柱

<DemoCard name="SeriesOptionsMixed" page="/guide/customization" anchor="#序列级定制-seriesoptions" where="深度定制 · 序列级定制（seriesOptions）" />

### 渐变配色

渐变配色：linearGradient 生成 echarts 原生渐变对象，经 seriesOptions 注入柱体颜色； 开关对照纯色与渐变两种赋值

<DemoCard name="Gradient" page="/guide/customization" anchor="#渐变配色" where="深度定制 · 渐变配色" />

### 柱线混合图的图例图标

柱线混合图的图例图标：LEGEND_ICONS.line 逐项指定折线项的图例图标

<DemoCard name="LegendIcons" page="/guide/customization" anchor="#柱线混合图的图例图标" where="深度定制 · 柱线混合图的图例图标" />

### tooltip 内容定制

tooltip 内容定制：createTooltipFormatter 逐项覆盖显示名 / 用色 / 单位 / marker，切换示例按钮查看各选项效果

<DemoCard name="TooltipFormatter" page="/guide/customization" anchor="#tooltip-内容定制" where="深度定制 · tooltip 内容定制" />

### dataset / encode（raw 模式）

raw 模式：dataset + encode，config 即 option 本体，预设网格 / tooltip 与主题配色仍然生效

<DemoCard name="RawMode" page="/guide/customization" anchor="#dataset-encode-raw-模式" where="深度定制 · dataset / encode（raw 模式）" />

### 扩展图表（仪表盘、漏斗、桑基等）

扩展图表：registerECharts 注册库未内置的 echarts 模块（须在首次渲染前）， 配合 mode="raw" 传原生 option；预设图例与主题调色板仍然生效

<DemoCard name="RegisterExtend" page="/guide/customization" anchor="#扩展图表-仪表盘、漏斗、桑基等" where="深度定制 · 扩展图表（仪表盘、漏斗、桑基等）" />

## 状态与布局

### 状态切换与自定义 loading 遮罩

状态切换与容器自适应：loading / 空态由 props 声明式驱动，拖动滑杆改变尺寸验证自动恢复

<DemoCard name="ThreeStates" page="/guide/scenarios" anchor="#状态切换与自定义-loading-遮罩" where="交互场景 · 状态切换与自定义 loading 遮罩" />

### 隐藏 tab 中的图表

隐藏 tab 中的图表：auto-fit 下隐藏容器不初始化，tab 激活后 ResizeObserver 首帧回调自动 init

<DemoCard name="HiddenTab" page="/guide/scenarios" anchor="#隐藏-tab-中的图表" where="交互场景 · 隐藏 tab 中的图表" />

### 数据量决定是否展示 dataZoom

柱状图 · 数据量切换：超过 12 条出现 dataZoom，切回少量数据时传 dataZoom: null 移除

<DemoCard name="BarZoom" page="/guide/scenarios" anchor="#数据量决定是否展示-datazoom" where="交互场景 · 数据量决定是否展示 dataZoom" />

### 多图联动

多图联动：group 相同的图表共享轴指示器 / tooltip / dataZoom，悬停与缩放同步

<DemoCard name="ChartLink" page="/guide/scenarios" anchor="#多图联动" where="交互场景 · 多图联动" />

## 入口与运行期

### applyData 竞态控制

useChart 命令式入口：applyData 内置请求时序，慢接口响应自动丢弃

<DemoCard name="UseChartRace" page="/components/use-chart" anchor="#applydata-竞态控制" where="useChart · applyData 竞态控制" />

### config / seriesOptions 快照语义

useChart 运行期配置：config / seriesOptions 为快照，支持增量合并、null 删除、reset 回滚

<DemoCard name="UseChartRuntimeConfig" page="/components/use-chart" anchor="#config-seriesoptions-快照语义" where="useChart · config / seriesOptions 快照语义" />

### 访问原生 echarts 实例

访问原生 echarts 实例：ref.getInstance().getChart() 导出 PNG 图片

<DemoCard name="GetInstance" page="/guide/customization" anchor="#访问原生-echarts-实例" where="深度定制 · 访问原生 echarts 实例" />

### 程序化交互：动作派发

程序化交互：ref 上的 highlight / select / showTip 方法按序列名定位数据项并派发动作

<DemoCard name="DispatchAction" page="/guide/customization" anchor="#程序化交互-动作派发" where="深度定制 · 程序化交互：动作派发" />

### 图例事件透传

图例事件透传：@legendselectchanged 拿到图例选择状态，payload 为 echarts 原始事件对象

<DemoCard name="LegendToggle" page="/components/chart-pro" anchor="#events" where="ChartPro 图表组件 · Events" />

以上示例都是可运行的 demo：文档页与演练场里的代码可以直接复制到业务项目修改使用。
