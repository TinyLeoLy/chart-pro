<div align="center">

# chartPro

A declarative charting library for Vue 3, on top of [Apache ECharts](https://echarts.apache.org/)

Render a chart with `type` and `data` — loading, empty states, theming and container resizing are handled by the component

[![npm version](https://img.shields.io/npm/v/chart-pro)](https://www.npmjs.com/package/chart-pro)
[![npm downloads](https://img.shields.io/npm/dm/chart-pro)](https://www.npmjs.com/package/chart-pro)
[![CI](https://github.com/TinyLeoLy/chart-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/TinyLeoLy/chart-pro/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
![Vue](https://img.shields.io/badge/vue-%5E3.2.0-42b883)
![echarts](https://img.shields.io/badge/echarts-%5E5.2.0-AA344D)
![entry size](https://img.shields.io/badge/entry%20size-8.3%20kB%20gzip-blue)

<sub>lint · typecheck · 328 tests · echarts 5.2–5.6 compat matrix · size budget · visual regression · tarball smoke — all enforced in CI</sub>

[简体中文](./README.md) | English

</div>

## Core features

| | |
| --- | --- |
| **Data contract** | One data shape per chart type (bar / line / pie / radar / heatmap / treemap), decoupled from backend payloads; series are addressed by name, never by array index |
| **Config tiers** | `data` → `seriesOptions` → `config` → `mode="raw"`, used as needed; everything above the data contract is native ECharts — no translation, no custom DSL |
| **Auto add/remove sync** | Shrinking series / axes automatically trigger `replaceMerge`; no leftovers on tab switches or series removal |
| **Lazy init** | Charts initialize only when the container has a real size (ResizeObserver driven); no init races in flexible layouts or hidden tabs |
| **State management** | `loading` / `empty` / `chart` states are declaratively exclusive; masks are handled inside the component — you only pass data |
| **Theme system** | `light` / `dark` built in, extensible via `registerTheme`; theme switches never rebuild the instance |

## Install

```bash
npm install chart-pro
```

Peer dependencies: `vue ^3.2.0`, `echarts ^5.2.0`. One line of CSS:

```ts
import 'chart-pro/style.css'
```

Modules for the six built-in chart types are registered on demand inside the library (lazily, on first render) — no manual `echarts.use` needed.

## Quick start

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ChartPro } from 'chart-pro'
import type { CategoryChartData } from 'chart-pro'

const data = ref<CategoryChartData>({
  x: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  series: [
    { name: 'Sales', values: [120, 200, 150, 80, 170] },
    { name: 'Returns', values: [20, 40, 30, 10, 24] },
  ],
})
</script>

<template>
  <div style="height: 320px">
    <ChartPro type="line" :data="data" />
  </div>
</template>
```

## Three entry points

| Entry | Use case |
| --- | --- |
| `<ChartPro>` component | Declarative props (`data` / `config` / `theme` / `loading`), covers most scenarios |
| `useChart()` composable | Imperative control: attach an `el` ref yourself, `applyData(fetcher)` with race protection |
| `ChartEngine` | Low-level orchestration engine; rarely used directly |

Chart types: `bar` / `line` / `pie` / `radar` / `heatmap` / `treemap` — plus `mode="raw"` for anything else native ECharts supports.

## Documentation

Full documentation is written in Chinese:

- Guides (quick start, examples, concepts, customization, theming): [docs/guide/](./docs/guide/)
- Component API: [ChartPro](./docs/components/chart-pro.md) · [useChart](./docs/components/use-chart.md)
- Architecture and decision records: [docs/architecture.md](./docs/architecture.md)

## License

[MIT](./LICENSE)
