# 简介

chartPro 是基于 echarts 5 的 Vue 3 声明式图表组件库。渲染一张图表只需要 `type` 和 `data` 两个 props，加载遮罩、空数据提示、主题切换、容器自适应都由组件内部处理：

```vue
<ChartPro type="bar" :data="chartData" />
```

## 解决什么问题

echarts 是命令式的，Vue 是数据驱动的。在组件里直接用 echarts，等于在响应式框架里手写命令式代码：init 前要自己确认容器有尺寸；setOption 只增不删，序列从 3 条变 2 条时旧配置得自己清理；loading、空态、图表三块 UI 的显隐要自己编排；序列靠 `series[0]` 定位，数据一变下标就错位。

chartPro 里这些都不用管：

1. 数据驱动，图表是 props 的渲染结果：数据变了自动重渲染，序列按 name 寻址、增减自动同步，不需要手动调接口更新图表；
2. loading、空态、图表三种状态由 props 和数据决定，自动互斥，不用自己写显隐逻辑；
3. 不光预设了主题配色、坐标轴、tooltip 这些基础配置，还保留了原生 echarts 的配置入口。

## 核心特性

- 数据进入组件前先整理成数据格式（`x` + `series`，每种图表类型对应一种形状），与后端返回解耦；序列按 name 寻址，不依赖数组下标。见[数据格式](/guide/concepts#数据格式-chartdata)。
- 样式定制分四个入口（data / series-options / config / raw），全部直接使用原生 echarts 字段，chartPro 不做转换。见[配置分层](/guide/concepts#配置分层)。
- loading、空态、图表三种状态自动互斥切换，业务只传数据。见[状态管理](/guide/concepts#状态管理)。
- 内置 light / dark 两套主题，也可以用 `registerTheme` 注册业务主题，预设配色统一从主题 token 取色。见[主题与扩展](/guide/theme)。
- 容器有实际尺寸后才初始化（ResizeObserver 驱动），弹性布局与隐藏 tab 不需要额外处理。
- 序列数量减少时自动检测并 replaceMerge，tab 切换、序列增删没有残留。

## 两种使用入口

| 入口 | 适用场景 | 文档 |
| --- | --- | --- |
| `ChartPro` 组件 | 常规业务图表，props 单向数据流 | [ChartPro 图表组件](/components/chart-pro) |
| `useChart` 组合式函数 | 需要主动编排取数、与其他命令式逻辑协作 | [useChart](/components/use-chart) |

绝大多数场景使用 `ChartPro` 组件即可；需要主动控制取数节奏、直接操作实例时选 `useChart`。选择入口可以按下面的路径判断：

```
需要渲染一张图表？
├─ 常规业务图表 → ChartPro 组件（90% 场景）
│   ├─ 整图样式定制（legend/tooltip/grid…）→ :config
│   ├─ 某条序列怎么画（堆叠/双轴/柱线混合）→ :series-options
│   └─ dataset / encode / transform → mode="raw"
└─ 需要主动编排取数、与其他命令式逻辑深度协作 → useChart
```

定制通道按需使用：`data`（数据）→ `series-options`（序列级）→ `config`（整图）→ `mode="raw"`（接管），详见[配置分层](/guide/concepts#配置分层)。

## 交付形态

chartPro 以 npm 包交付：`npm install chart-pro`，peer 依赖 `vue ^3.2.0` 与 `echarts ^5.2.0`，样式引一行 `chart-pro/style.css`。内置六种图表所需的 echarts 模块由包内按需注册（首次渲染时自动触发），宿主无需手写 `echarts.use`。安装步骤见[快速上手](/guide/quickstart)。附带一个 Skill，可让 AI 编程工具按约定生成业务代码，见[AI 辅助开发](/guide/skill)。

## 接下来

- [快速上手](/guide/quickstart)：安装并渲染第一张图表
- [图表示例](/guide/gallery)：按图表类型浏览可运行的示例
