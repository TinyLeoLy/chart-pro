---
name: chartpro-chart
description: 在本项目中使用 chartPro 渲染图表（柱状图/折线图/数据可视化）。凡是提到画图表、图表组件、echarts、数据趋势/占比/分布展示、tab 切换图表数据、图表 loading 或空态时必须使用本技能；为 chartPro 库本身新增图表类型或修改行为时也必须使用。
---

# chartPro 图表开发

本项目的图表统一使用 `src/chartPro`（声明式、数据格式驱动）。

## 第一步：选择入口与配置通道（决策树）

```
需要渲染一张图表？
├─ 常规业务图表 → ChartPro 组件（props 单向，90% 场景，始终优先）
│   ├─ 整图样式定制（legend/tooltip/grid…）→ :config（原生 echarts 顶层字段直通）
│   ├─ 某条序列怎么画（堆叠/双轴/柱线混合/数据项样式回调）→ :series-options（按序列名注入原生字段）
│   └─ dataset / encode / transform / renderItem → mode="raw"（config 即 option 本体，预设与主题仍打底）
└─ 需要主动编排取数/与其他命令式逻辑深度协作 → useChart（命令式入口）
   └─ 仍不满足（极端定制）→ ChartEngine 直接使用（罕见，先想清楚）
```

- 禁止：为了「拿实例 setOption」放弃组件入口——config 直通 + `getInstance()`（命令式入口）已覆盖定制需求。
- 程序化交互（高亮 / 选中 / tooltip / 其他动作）用组件 ref 上的 `highlight` / `select` / `showTip` / `dispatchAction`，按序列寻址键定位数据项（`{ series: 'sales', dataIndex: 2 }`）；不要为此拿原生实例手写 `dispatchAction`。
- 多图联动（共享 tooltip / 轴指示器 / 缩放）给各图传相同的 `group`，不要手写事件转发或调用 `echarts.connect`。
- 配置通道按需升级、撞到哪层学哪层：`data`（数据）→ `series-options`（序列级）→ `config`（整图）→ `mode="raw"`（接管）；**配置分层，数据格式之上全是原生 echarts 字段零翻译，禁止发明第五层语义配置**。

## ChartPro 标准用法

```vue
<ChartPro
	type="bar"
	:data="chartData"
	:loading="loading"
	:config="{ yAxis: { name: '（次）' } }"
	empty-text="该维度暂无数据"
	:theme="isDark ? 'dark' : 'light'"
	@legendselectchanged="onLegend"
/>
```

后端数据先经**项目私有适配函数**转换为数据格式（后端格式各异且会变，库不感知后端）：

```ts
import type { CategoryChartData } from '@/chartPro/src';

// 本项目的适配函数（示例：labels + 多序列 values）
const toChartData = (resp: IChartResp): CategoryChartData => ({
	x: resp.labels ?? [],
	series: (resp.series ?? []).map((s) => ({ name: s.name ?? '', values: s.values ?? [] })),
});
```

## 必须遵守的规则（附原因）

1. **数据整体替换，不碰 option 内部**：`chartData.value = toChartData(res)`。序列更新用 `setSeriesData(name, values)`，禁止 `series[0].data = x` 下标驱动——序列数量变化后下标会错位（旧包脏数据问题的根因）。
2. **序列 name 必须唯一**：它是 series 稳定 id 的依据；重名开发期会警告。
3. **样式定制只写原生 echarts 字段**（config 直通，无自有配置语言）；**删除组件用 `null`**（如 `config: { dataZoom: null }`），`show: false` 只是隐藏 UI、组件仍在过滤数据。
4. **不做 loading/空态互斥编排**：`loading` props + 数据空态自动判定已内置三态机；组件数量减少（series/yAxis/dataZoom 变少）框架自动 replaceMerge，无需清空重建。
5. **不手动 dispose、不监听 window resize**：作用域托管 + ResizeObserver 已内置；隐藏容器（未激活 tab）无需任何处理，激活后自动初始化。
6. **取数带时序控制**：tab/筛选项快速切换会竞态，用 `createRequestSequencer()` 或 `useChart().applyData()` 丢弃过期响应。
7. **per-series 用 series-options，dataset 用 raw**：序列级定制 `:series-options="{ 名字: { stack, yAxisIndex, type, itemStyle… } }"`（原生字段按序列名注入，数据项样式用 `itemStyle` 回调按 `dataIndex` 定位）；dataset/encode/transform/renderItem 一律 `mode="raw"`（config 即 option 本体）。`config.series` 与 `series-options` 同时出现属误用（整体替换获胜，开发期警告）；raw 模式下 `applyData` 无效。

## 典型模式

### tab 切换维度（序列数量与 x 轴长度都在变）

```ts
const sequencer = createRequestSequencer();
const switchTab = async (key: string) => {
	const token = sequencer.begin();
	loading.value = true;
	const next = await fetchDimension(key);
	if (sequencer.isStale(token)) return; // 慢的旧响应丢弃
	chartData.value = next;
	loading.value = false;
};
```

### 数据量决定 dataZoom 显隐

```ts
const config = computed(() =>
	count.value > 12 ? { dataZoom: [{ type: 'slider', height: 16, bottom: 2 }] } : { dataZoom: null },
);
```

### 柱线混合 + 序列级定制（seriesOptions）

```ts
// 合同提供数据；「利润率」覆盖为折线并挂右轴——全是原生 echarts 字段，按序列名寻址
const seriesOptions = {
	利润率: { type: 'line', yAxisIndex: 1 },
	// 数据项级：第 3 根柱子红色（itemStyle 回调，dataIndex 可用），无需把数据改成对象
	销量: { itemStyle: { color: ({ dataIndex }) => (dataIndex === 2 ? 'red' : undefined) } },
};
```

```vue
<ChartPro type="bar" :data="chartData" :series-options="seriesOptions" :config="{ yAxis: [{}, { type: 'value', name: '%' }] }" />
```

### dataset / encode（raw 模式）

```vue
<ChartPro
	type="line"
	mode="raw"
	:config="{
		dataset: { source: [['月份', '收入'], ['1月', 120]] },
		xAxis: { type: 'category' },
		series: [{ type: 'line', encode: { x: 0, y: 1 } }],
	}"
/>
```

### useChart 命令式入口

```ts
const chart = useChart({ type: 'line', config: { yAxis: { name: '（万）' } } });
// 模板：<div :ref="chart.el" style="width:100%;height:100%"></div>
await chart.applyData(() => fetchApi()); // 取数 + loading + 竞态控制一步完成
```

## 修改库本身时（新增图表类型 / 行为调整）

「新增图表类型七步清单」（全程 TDD，先写测试再写实现）：

1. **类型**：`src/types/chart-data.ts` 新增数据格式（若形状不同）+ `TChartType` 扩展；
2. **预设**：`src/utils/preset.ts` 新增预设工厂并注册进 `PRESET_FACTORIES`（配色一律取主题 token，不写死色值）；
3. **注册**：`src/core/echarts-setup.ts` 按需注册 echarts 组件（如 FunnelChart）；
4. **测试**：同目录 `*.spec.ts`（合同校验/预设/构建/组件），`npm test` 全绿；防御性代码只校验系统边界（props/registerTheme），模块间信任 TS 类型；
5. **demo**：`playground/demos/` 演示 + `docs/demos/` 文档示例（复用 `playground/mock-data.ts`）；
6. **文档页**：`docs/guide/concepts.md` 补合同形状、`docs/guide/gallery.md` 补类型示例；组件页 `<DemoContainer src="./demos/Xxx.vue" />` 接入示例；新增 props 时充实 `ChartPro.vue` 的 JSDoc 并跑 `npm run docs:api`（漏更新会被 `tests/unit/docs-api.spec.ts` 同步校验拦截）；
7. **skill 更新与回归**：更新本文件的相关类型/能力列举；`npm run coverage`（阈值 utils 95 / composables 90(分支 85) / components 75）+ `npm run typecheck` + `npm run docs:build`；`CHANGELOG.md`「未发布」段补一行。

## 文件地图

```
src/
├── components/ChartPro.vue     推荐入口（props 单向）
├── composables/use-chart.ts    命令式入口（el ref + applyData）
├── core/chart-engine.ts        编排引擎（懒init/replaceMerge/三态/事件）
├── utils/                      build-option / state-machine / update-strategy / sequencer / tooltip-formatter
├── theme/                      light / dark / registerTheme
└── types/                      数据格式 / config 类型
docs/（VitePress 文档站，npm run docs:dev）
├── guide/                       入门（快速上手/图表示例/基础概念）+ 深入（交互场景/深度定制/主题/迁移对照）
├── components/                  ChartPro 与 useChart 组件页（Props 表由 JSDoc 自动生成）
├── demos/                       文档站可运行示例（DemoContainer 按 demo 文件名接入）
├── changelog.md                 更新日志页（单源为仓库根 CHANGELOG.md）
└── .vitepress/                  站点配置 + DemoContainer / ApiTable 组件
docs/architecture.md            分层与决策记录（改库前必读，D8 = 配置分层）
CHANGELOG.md                    仓库根版本记录（合入改动时「未发布」段补一行）
```
