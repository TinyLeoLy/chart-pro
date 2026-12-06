# 交互场景

本页收集图表与用户交互、与页面布局协作的常见场景。序列样式 / tooltip / raw 模式等样式定制见[深度定制](/guide/customization)。

## tab 切换不同数据维度

```ts
const data = ref<CategoryChartData>({ x: [], series: [] });
const sequencer = createRequestSequencer();
const switchTab = async (key: string) => {
 const token = sequencer.begin();
 loading.value = true;
 const next = await fetchDimension(key);
 if (sequencer.isStale(token)) return;   // 快速切换：过期响应丢弃
 data.value = next;                       // 序列数量变化由框架 replaceMerge 处理
 loading.value = false;
};
```

三个维度的序列数量与 x 轴长度均不同（序列数量依次为 3、1、2，x 轴长度依次为 8、4、6）。切到「营业额」时，旧序列与旧 x 轴自动清除，快速连点由请求时序控制兜底：

<DemoContainer src="./demos/LineDimension.vue" />

## 数据量决定是否展示 dataZoom

```ts
const config = computed(() =>
 count.value > 12
  ? {
    // 显示滑块时同步给网格让位（grid.bottom = 刻度文字区 + 滑块区），
    // 否则滑块会压在 x 轴文字上并被容器底边裁切
    grid: { bottom: 50 },
    dataZoom: [{ type: 'slider', height: 18, bottom: 10 }],
   }
  : { dataZoom: null },
);
```

超过 12 条时自动展示底部缩放条；切回少量数据时，需要以 `dataZoom: null` 显式删除组件，因为隐藏的 dataZoom 仍会过滤数据：

<DemoContainer src="./demos/BarZoom.vue" />

## 多图联动

上下排布的多张图描述同一段范围（同一批日期、同一批类目）时，给它们传相同的 `group`，交互动作在组内自动同步：悬停任意一张，其他图在同一位置出现轴指示线和 tooltip；拖动任意一张的缩放条，其他图缩放到同一范围。

```vue
<ChartPro type="bar" :data="flow" group="trend" />
<ChartPro type="line" :data="speed" group="trend" />
```

下方示例点击「联动」开关对比前后的差别。悬停或拖动缩放条时观察另一张图：

<DemoContainer src="./demos/ChartLink.vue" />

- 联动的是交互动作，不是数据：各图的数据、序列名、图表类型互不相关；
- 缩放同步要求各图都配置了 `dataZoom`，按下标对应；轴指示线对齐依赖各图的类目一致；
- `group` 运行期可切换，置空即退出分组；`useChart` 通过创建期的 `group` 选项指定。

## 状态切换与自定义 loading 遮罩

loading 与空态由 props 声明式驱动（互斥逻辑已内置），容器尺寸变化由 ResizeObserver 自动恢复：

<DemoContainer src="./demos/ThreeStates.vue" />

loading 遮罩字段与 echarts `showLoading` 同名，只传需要改的，其余沿用主题默认值：

```vue
<ChartPro type="line" :data="data" :loading="loading" :loading-option="{ text: '正在拉取数据…', fontSize: 16 }" />
```

`useChart` 用 `setLoadingOption` 运行期更新；空态文案对应 `empty-text` props，插图对应 `empty-image` props（见[基础概念 · 空态规则](/guide/concepts#空态规则)）。

## 隐藏 tab 中的图表

使用默认开启的 `auto-fit` 时无需额外处理：容器隐藏时尺寸为 0，不会初始化；tab 激活后，ResizeObserver 的首帧回调会自动完成初始化。

下方示例初始停在「明细 tab」，图表面板处于隐藏状态（状态标签显示未初始化）；切到「图表 tab」后自动完成初始化，切回明细再回来也只初始化一次：

<DemoContainer src="./demos/HiddenTab.vue" />

## 取数与竞态控制

tab / 筛选连点时，先发出的慢响应可能后到达，把新数据覆盖成旧数据。两种处理：

- 声明式：业务侧用 `createRequestSequencer()` 做时序控制，写法见上方 [tab 切换不同数据维度](#tab-切换不同数据维度) 示例；
- 命令式：`useChart` 的 `applyData` 内置时序控制与 loading 驱动，过期响应自动丢弃，可运行示例见 [useChart](/components/use-chart) 的慢 / 快请求竞态示例。

## 接下来

- [深度定制](/guide/customization)：序列级定制、tooltip、raw 模式与扩展图表
- [主题与扩展](/guide/theme)：注册业务主题、配色 token 说明
