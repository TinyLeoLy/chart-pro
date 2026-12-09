<div align="center">

# chartPro

基于 [Apache ECharts](https://echarts.apache.org/) 的 Vue 3 声明式图表组件库

传入 `type` 和 `data` 渲染图表，loading、空态、主题切换、容器自适应都由组件处理

[![npm version](https://img.shields.io/npm/v/chart-pro)](https://www.npmjs.com/package/chart-pro)
[![npm downloads](https://img.shields.io/npm/dm/chart-pro)](https://www.npmjs.com/package/chart-pro)
[![CI](https://github.com/TinyLeoLy/chart-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/TinyLeoLy/chart-pro/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
![Vue](https://img.shields.io/badge/vue-%5E3.2.0-42b883)
![echarts](https://img.shields.io/badge/echarts-%5E5.2.0-AA344D)
![entry size](https://img.shields.io/badge/entry%20size-8.3%20kB%20gzip-blue)

<sub>lint · typecheck · 328 项测试 · echarts 5.2–5.6 兼容矩阵 · 体积预算 · 视觉回归 · 冒烟，全部跑在 CI 门禁里</sub>

简体中文 | [English](./README.en-US.md)

</div>

## 核心特性

| 特性 | 说明 |
| --- | --- |
| **数据格式** | 每种图表类型一个数据形状（bar / line / pie / radar / heatmap / treemap），与后端格式解耦；序列按 name 寻址，不依赖数组下标 |
| **配置分层** | `data` → `seriesOptions` → `config` → `mode="raw"` 按需逐级选用；数据格式之上全是原生 echarts 字段，不做配置翻译、没有自有 DSL |
| **增删自动同步** | 序列或轴的数量减少时自动 `replaceMerge`，tab 切换、序列增删不残留旧组件 |
| **懒初始化** | 容器有实际尺寸后才初始化（ResizeObserver 驱动），弹性布局、隐藏 tab 没有初始化竞态 |
| **状态管理** | `loading` / `empty` / `chart` 三态声明式互斥，遮罩显隐由组件内部处理，业务只传数据 |
| **主题系统** | `light` / `dark` 内置，`registerTheme` 可扩展，切换主题不重建实例 |

## 安装

```bash
npm install chart-pro
```

peer 依赖 `vue ^3.2.0`、`echarts ^5.2.0`。样式引一行：

```ts
import 'chart-pro/style.css'
```

内置 6 种图表所需的 echarts 模块由包内按需注册（首次渲染时自动触发），宿主无需手写 `echarts.use`。

## 快速开始

```ts
// main.ts
import { createApp } from 'vue'
import App from './App.vue'
import 'chart-pro/style.css'

createApp(App).mount('#app')
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { ChartPro } from 'chart-pro'
import type { CategoryChartData } from 'chart-pro'

const data = ref<CategoryChartData>({
  x: ['周一', '周二', '周三', '周四', '周五'],
  series: [
    { name: '销量', values: [120, 200, 150, 80, 170] },
    { name: '退货', values: [20, 40, 30, 10, 24] },
  ],
})
</script>

<template>
  <div style="height: 320px">
    <ChartPro type="line" :data="data" />
  </div>
</template>
```

改数据直接整体替换 `data.value`；按序列名增量更新用 `useChart` 的 `setSeriesData(name, values)`（类目 / 雷达型支持；饼图、热力、树图的数据载体是 `data` 数组，整体替换即可）。

## 三种入口

| 入口 | 适用场景 |
| --- | --- |
| `<ChartPro>` 组件 | 声明式 props（data / config / theme / loading），覆盖绝大多数业务 |
| `useChart()` 组合式函数 | 命令式编排：拿 `el` ref 自行挂载，异步取数 `applyData(fetcher)`，竞态由时序器兜底 |
| `ChartEngine` 引擎 | 底层编排：懒 init、`applyOption` 的 merge / replaceMerge 决策、三态、事件透传；一般不直接使用 |

## 图表类型

`bar` / `line` / `pie` / `radar` / `heatmap` / `treemap`。柱线混合无独立类型：`bar` + `seriesOptions` 覆盖序列 `type` 即可；其余原生类型（仪表盘、漏斗等）经 `registerECharts([...])` 注册扩展模块后用 `mode="raw"` 传原生 option。

## 文档

- 快速上手 / 图表示例 / 基础概念 / 交互场景 / 深度定制 / 主题：[docs/guide/](./docs/guide/)（`npm run docs:dev` 本地预览）
- 组件 API：[ChartPro](./docs/components/chart-pro.md) · [useChart](./docs/components/use-chart.md)
- 架构分层与决策记录：[docs/adr/](./docs/adr/)（ADR-001~008，含分层总览与已知边界）
- 更新日志：[CHANGELOG.md](./CHANGELOG.md)（Changesets 管理）
- 贡献与计划：[CONTRIBUTING.md](./CONTRIBUTING.md) · [ROADMAP.md](./ROADMAP.md)
- AI 辅助使用技能：[skill/SKILL.md](./skill/SKILL.md)

## 本地开发

Node 22+。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 单测 + 集成（含覆盖率阈值门禁） |
| `npm run typecheck` / `npm run lint` | 类型检查 / ESLint |
| `npm run size` | 构建并跑体积预算 |
| `npm run test:visual` | 视觉回归（与 CI Linux 基线容差比对） |
| `npm run bench` | 性能基准 |
| `npm run smoke` | tarball 冒烟消费测试 |
| `npm run playground` | 演示页（http://localhost:5188） |
| `npm run docs:dev` | 文档站本地预览 |

## License

[MIT](./LICENSE)
