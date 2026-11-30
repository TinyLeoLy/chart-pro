# ChartPro 图表组件

声明式入口，覆盖 90% 场景：props 单向驱动，数据/配置变化自动重渲染，组件增删自愈。

<script setup>
import chartProApi from '../api/chart-pro.json';
</script>

## 基础用法

`type` + `data` 两个 props 即成图（三态/主题/自适应开箱即用），`config` 注入原生字段定制细节：

<DemoContainer src="./demos/BarBasic.vue" />

## Props

由源码 JSDoc 自动生成（`npm run docs:api`），与代码永远同步：

<ApiTable :items="chartProApi.props" />

## Events

| 事件 | 回调参数 | 说明 |
| --- | --- | --- |
| ready | `(engine: ChartEngine)` | 引擎就绪（逃生舱入口，一般不需要） |
| click / dblclick / mousedown / mouseup / mouseover / mouseout / contextmenu | echarts 回调参数 | echarts 事件原样透传 |
| legendselectchanged / legendunselected | echarts 回调参数 | 图例交互事件透传 |
| datazoom | echarts 回调参数 | 数据缩放事件透传 |

## 暴露实例方法（ref）

| 方法 | 说明 |
| --- | --- |
| `getInstance()` | 获取底层 `ChartEngine`（极端定制逃生舱）；再调 `getChart()` 可拿原生 echarts 实例（见「常见场景 · 访问原生 echarts 实例」） |
| `resize()` | 手动同步尺寸（`auto-fit=false` 或容器被动变化时使用） |

## config 约定（重要）

- **样式/行为定制只写原生 echarts 字段**：`config: { legend: { top: 66 }, yAxis: { name: '（辆）' } }`；
- **`config.xAxis` / `config.yAxis` 按位置与预设合并**：对象简写（`yAxis: { name: '（万）' }`）或数组均可，只覆盖给出的字段、其余预设默认值保留，多出的轴直接生效；`yAxis: null` 仍为显式删除组件；
- **图例 icon 与 tooltip marker 按类型自动区分**（自旧包迁移的视觉约定，无需配置）：
  - 折线图图例为扁长条 icon，柱状图为圆角方块 icon（均不描边——柱状原白描边会使视觉尺寸随主题跳变，已移除；`legendIconBorderColor` token 保留但暂不参与渲染）；
  - tooltip 默认 formatter 中 marker 与图例形状呼应：折线序列 → 10×3 扁条、柱状序列 → 8×8 圆角方块，全部内联样式、无外部 CSS；
  - 覆盖入口：`config: { legend: { icon: 'circle' } }` 换图例形状，`config: { tooltip: { formatter: myFormatter } }` 换 tooltip 内容（函数直通）。
- **tooltip 内容定制**（对齐旧包 `tooltipFormatterHelper` 的全部入参）：用工厂产出 formatter 后经 config 注入：

```ts
import { createTooltipFormatter, getTheme } from 'chart-pro';

const formatter = createTooltipFormatter(getTheme(theme), {
	// 逐项定制：该行显示名 / 用色 / 单位 / 是否隐藏 marker
	cb: (item) => ({
		seriesName: item.seriesName === '接入' ? '接入量' : item.seriesName,
		unit: '万元',
		hideMarker: item.seriesName === '成本',
	}),
	// 文字用色：默认 true 固定取主题 token；false 时跟随 cb.color，其次序列色
	colorImportant: false,
	// 隐藏标题（类目名）行；默认 false
	hideTitle: true,
	// 隐藏全部行 marker；默认 false
	hideMarker: false,
});
// <ChartPro :config="{ tooltip: { formatter } }" ... />
```

未知序列类型的 marker 回退 echarts 默认 `item.marker`；全空值数据不展示 tooltip，空值行自动过滤。切换下方示例的组合按钮并悬停图表，查看各定制项效果（默认形态无需任何配置）：

<DemoContainer src="./demos/TooltipFormatter.vue" />

- **雷达（数组值形态）**：默认 tooltip 自动按指标展开为「指标名: 数值」多行。自定义雷达 tooltip 时 `createTooltipFormatter` 必须传 `indicators`（行名上下文，取自数据合同的 indicators），缺失时维度数组会退化为逗号拼接展示：

```ts
createTooltipFormatter(getTheme(theme), {
	indicators: radarData.indicators,   // ★ 行名上下文，必传
	cb: (item) => (item.name === '客服' ? { hideMarker: true } : { unit: ' 分' }),
});
```

<DemoContainer src="./demos/Radar.vue" />

- **显式删除组件用 `null`**：`config: { dataZoom: null }` 会以 `replaceMerge` 移除该组件（`show: false` 只是隐藏 UI、组件仍在工作）；
- **`config.series` 会整体替换生成的序列**（逃生舱，自担数据映射责任）；与 `series-options` 同时出现属误用，整体替换获胜并伴随开发期警告；
- 组件数组数量减少时（series 3→1、yAxis 2→1 等）框架自动 `replaceMerge`，无需任何额外处理。

## 配置通道一览（四档封顶）

按需升级、撞到哪层学哪层；合同之上全是原生 echarts 字段，零翻译：

| 通道 | 管什么 | 寻址方式 | 对应 echarts 概念 |
| --- | --- | --- | --- |
| `data` | 数据是什么 | 数据合同 | series[].data / xAxis.data |
| `series-options` | 每条序列怎么画 | 按序列寻址键（key ?? name） | `series[i]`（i 会变，名字/key 不会） |
| `config` | 整图怎么配 | 顶层字段 | option 顶层 |
| `mode="raw"` | 完全接管 | — | 就是在写 echarts |

## seriesOptions 示例：饼图 · 占比与环形切换

合同只提供扇区集合（name + value）；环形通过 `seriesOptions` 按序列名注入原生 `radius` 字段——原生字段直通，不发明配置：

<DemoContainer src="./demos/PieRingToggle.vue" />
