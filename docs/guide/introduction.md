# 简介

chartPro 是基于 echarts 5 的 Vue 3 声明式图表组件库。渲染一张图表只需要 `type` 和 `data` 两个 props，加载遮罩、空数据提示、主题切换、容器自适应都由组件内部处理：

```vue
<ChartPro type="bar" :data="chartData" />
```

## 解决什么问题

chartPro 从设计上解决了图表组件常见的四类问题：初始化竞态、组件增删残留、tab 切换脏数据、series 下标驱动。业务代码从这些细节中解放出来，只负责准备数据。

## 核心特性

- **数据合同**：每种图表类型对应一种数据形状（`x` + `series`），与后端格式解耦，按名更新序列数据，不依赖数组下标。见[基础概念](/guide/concepts)。
- **配置分层**：样式定制分四个入口（data / series-options / config / raw），全部直接透传原生 echarts 字段，不做二次封装。见[配置分层](/guide/concepts#配置分层)。
- **状态管理**：loading / empty / chart 三种显示状态自动互斥切换，业务只传数据，不写遮罩逻辑。见[状态管理](/guide/concepts#状态管理)。
- **主题系统**：内置 light / dark 两套主题，支持 `registerTheme` 扩展，预设配色统一从主题 token 取色。见[主题与扩展](/guide/theme)。
- **懒初始化**：ResizeObserver 驱动「有尺寸才 init」，弹性布局与隐藏 tab 的容器不需要任何额外处理。
- **增删自愈**：组件数量收缩自动检测并 replaceMerge，tab 切换、序列增减无残留。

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

项目内存在旧 `src/chart` 包仅供存量业务使用，新代码禁止引用；从旧包迁移的对照说明见[迁移参考](/guide/migration)。
