# 数据合同（ChartData）

业务与图表库之间唯一的数据接口，与后端格式解耦。**每种图表类型一个形状**：

| type | 合同形状 | 说明 |
| --- | --- | --- |
| bar / line | `CategoryChartData { x, series: [{ name, key?, values }] }` | 类目型；**柱线混合无需独立类型**——用 seriesOptions 按序列 key 覆盖序列 `type` |
| pie | `PieData { series: [{ name, key?, data: [{ name, value }] }] }` | 扇区集合即一条序列的 data；多条序列可做嵌套环 |
| radar | `RadarData { indicators: [{ name, max? }], series: [{ name, key?, values }] }` | indicators 定义维度，values 与指标一一对应 |
| heatmap | `HeatmapData { x, y, series: [{ name, key?, data: [[x 下标, y 下标, 值]] }] }` | x/y 双类目 + 三元组；visualMap 梯度取自主题调色板（min/max 默认 0-100，可经 config 覆盖） |
| treemap | `TreemapData { series: [{ name, key?, data: 层级节点 }] }` | 层级数据本身即最小形态，直通 echarts 树结构 |

## 类目型合同完整定义

```ts
interface CategoryChartData {
	x: string[];                          // x 轴类目
	series: Array<{
		name: string;                     // 序列名（图例/tooltip 展示文案），可随手改
		key?: string;                     // 可选稳定标识（建议英文）：seriesOptions/setSeriesData 寻址与稳定 id 依据，缺省回退 name
		values: Array<number | null>;     // 与 x 一一对应；null 表示断点/缺数
	}>;
}
```

## 空态规则

- 空（`series` 为空、辅助维度（x/y/indicators）为空、或所有序列数据数组长度为 0）→ 自动进入空态，`values` 全 null 不算空（断点是合法值）；
- 空态展示「插图 + 文案」遮罩（视觉对齐旧包 `chart-area-empty`），配色取主题 token `emptyBgColor` / `emptyTextColor`；插图可换（`empty-image` 传自定义 URL）或不显示（传 `false`），`useChart` 对应 `emptyImage` 选项。

## 寻址键（key ?? name）

**寻址键重复**会在开发期收到警告/校验拒绝（重复标识会破坏 series 稳定 id 匹配）；声明 key 后 name 可重名（图例各显各的），但 key 必须唯一。

推荐业务数据声明英文 `key`：配置（seriesOptions）与单序列更新（setSeriesData）跟着 key 走，不依赖中文展示文案。

## 类型示例

柱状 / 饼图的基础示例见 [ChartPro 组件](/components/chart-pro)，雷达与 tooltip 定制见 [ChartPro · config 约定](/components/chart-pro#config-约定-重要)。热力图与矩形树图的合同即最小形态：热力图 x/y 双类目 + 三元组（颜色梯度由预设 visualMap 从主题调色板派生），矩形树图层级数据直通 echarts 树结构（面积映射 value）：

<DemoContainer src="./demos/Heatmap.vue" />

<DemoContainer src="./demos/Treemap.vue" />
