# useChart

useChart 是命令式入口，约占全部场景的 10%，适合需要主动编排取数节奏、或与其他命令式逻辑深度协作的情况：

```ts
const chart = useChart({ type: 'bar', config: { yAxis: { name: '（万）' } } });
// template: <div :ref="chart.el" style="width:100%;height:100%"></div>

chart.setData(nextData);                     // 整体替换数据
chart.setSeriesData('营业额', [1, 2, 3]);      // 按寻址键（key ?? name）更新单序列（不用下标）
await chart.applyData(() => fetchApi(...));   // 取数 + 内置竞态控制（过期响应自动丢弃）
chart.setTheme('dark');                       // 切换主题（遮罩即时生效，配色随 option 重建）
chart.setEmptyImage('/img/my-empty.svg');     // 换空态图（true 内置 / string 自定义 / false 隐藏）
chart.setLoadingOption({ text: '正在拉取数据…' }); // 自定义 loading 遮罩（loading 进行中即时生效）
chart.resize();                               // 手动同步尺寸
// 原生实例：chart.instance.value?.getChart()（未 init 时为 undefined/null）
// 卸载自动 dispose；loading 状态由 chart.loading 驱动（applyData 自动维护）
```

## applyData 竞态控制

`applyData` 内置请求时序控制：先点「慢请求(1.5s)」再立刻点「快请求(0.3s)」，慢的旧响应到达后会被自动丢弃，图表最终呈现最后一次点击对应的数据：

<DemoContainer src="./demos/UseChartRace.vue" />

## config / seriesOptions 快照语义

创建期入参作为初始快照（与入参对象隔离引用）；运行期通过 setter 更新，组件会自动重建 option：

```ts
chart.setConfig({ yAxis: { name: '（个）' } });   // 增量合并：只改轴名，grid 等已设字段保留
chart.setConfig({ dataZoom: null });              // 字段显式传 null = 从快照删除（组件随 replaceMerge 移除）
chart.setSeriesOptions({ turnover: { smooth: true } }); // 按寻址键（key ?? name）增量注入，已有注入保留
chart.setSeriesOptions({ turnover: null });           // null = 删除该序列的全部注入（回落预设模板）
chart.resetConfig();                              // 不传 = 回滚到创建期 config
chart.resetConfig({ tooltip: { trigger: 'item' } }); // 传参 = 整体替换快照
chart.resetSeriesOptions();                       // 同上，对应序列注入快照
```

- `setXxx` 接收增量，未提及的字段保留；`resetXxx` 接收全量，不传参数则回滚到创建期快照。需要换掉一部分、保留其余时，先增量更新，再按需调用 reset。
- 删除只能显式传 `null`：增量中未提及的字段按保留处理，框架不做隐式清除；
- seriesOptions 的键按数据格式的 `key ?? name` 解析：数据声明了 `key` 就用 key 寻址（推荐英文标识，业务代码不出现中文键），未声明回退 name（向后兼容）；
- 注入切换序列类型（如 `{ type: 'line' }`）时，原类型专属字段（如 barMaxWidth）会随快照残留（无害但脏），要干净切换先 `setSeriesOptions({ 该序列键: null })` 再重注。

下方示例演示了上述快照语义：修改轴名后开关缩放条（轴名不会丢失）、用 `null` 显式删除、序列在柱状图与折线图之间互切、reset 回滚到创建期配置：

<DemoContainer src="./demos/UseChartRuntimeConfig.vue" />

## 选项（UseChartOptions）

| 选项 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| type | `TChartType` | `'line'` | 图表类型 |
| config | `TChartConfig` | `{}` | 原生 echarts 配置片段；同时作为运行期 setConfig/resetConfig 的初始快照 |
| mode | `'contract' \| 'raw'` | `'contract'` | raw 模式下 config 即 option 本体；此模式下 `applyData` 无效（开发期警告） |
| seriesOptions | `TSeriesOptions` | `{}` | 按序列寻址键注入；同时作为运行期 setSeriesOptions/resetSeriesOptions 的初始快照 |
| theme | `string` | `'light'` | 主题名 |
| emptyText | `string` | `'暂无数据'` | 空态文案 |
| emptyImage | `boolean \| string` | `true` | 空态图：`true` 内置空态图，配色可用 CSS 变量 `--chart-pro-empty-color` 覆盖（见[深度定制 · 空态图与配色](/guide/customization#空态图与配色)）；字符串为自定义图片 URL；`false` 不显示 |
| autoFit | `boolean` | `true` | 是否随容器自适应；`false` 时挂载即 init 且不监听尺寸 |
| loading | `TLoadingOption` | — | loading 遮罩自定义项（文案/字号/spinner 尺寸与配色） |
| initialData | `ChartData` | 空数据 | 初始数据（图表先呈空态） |
| group | `string` | — | 联动分组名，同组图表共享 tooltip / 轴指示器 / 数据缩放等交互动作（见[交互场景 · 多图联动](/guide/scenarios#多图联动)） |
