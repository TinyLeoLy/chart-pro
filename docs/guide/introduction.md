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

- **数据格式**：每种图表类型对应一种数据形状（`x` + `series`），与后端格式解耦，按名更新序列数据，不依赖数组下标。见[基础概念](/guide/concepts)。
- **配置分层**：样式定制分四个入口（data / series-options / config / raw），全部直接透传原生 echarts 字段，不做二次封装。见[配置分层](/guide/concepts#配置分层)。
- **状态管理**：loading / empty / chart 三种显示状态自动互斥切换，业务只传数据，不写遮罩逻辑。见[状态管理](/guide/concepts#状态管理)。
- **主题系统**：内置 light / dark 两套主题，支持 `registerTheme` 扩展，预设配色统一从主题 token 取色。见[主题与扩展](/guide/theme)。
- **懒初始化**：ResizeObserver 驱动「有尺寸才 init」，弹性布局与隐藏 tab 的容器不需要任何额外处理。
- **增删自动同步**：组件数量收缩自动检测并 replaceMerge，tab 切换、序列增减无残留。

## 两种使用入口

| 入口 | 适用场景 | 文档 |
| --- | --- | --- |
| `ChartPro` 组件 | 常规业务图表，props 单向数据流 | [ChartPro 图表组件](/components/chart-pro) |
| `useChart` 组合式函数 | 需要主动编排取数、与其他命令式逻辑协作 | [useChart](/components/use-chart) |

绝大多数场景使用 `ChartPro` 组件即可；`useChart` 用于需要命令式控制取数与实例方法的场景。选择入口时可以按下面的路径判断：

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

chartPro 以源码目录交付（无 npm 包），将 `chartPro/` 目录拷贝到宿主项目，安装 `vue >= 3.2` 与 `echarts >= 5` 即可使用。安装步骤见[快速上手](/guide/quickstart)。
