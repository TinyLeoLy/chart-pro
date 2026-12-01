# 从旧 chart 包迁移

chartPro 重构了旧包在初始化竞态、组件残留、tab 切换脏数据、下标驱动等方面的核心机制，API 对照如下：

| 旧包 | chartPro |
| --- | --- |
| `useChart().options.value.series[0].data = x`（下标驱动） | `data` props 整体替换，或 `setSeriesData(name, values)` 按名更新 |
| 手动 `showLoading/hideLoading/setEmptyChart` 互斥编排 | `loading` props + 数据空态自动判定 |
| 组件删除需 dispose 重建 | `config` 置 `null` 或自动 replaceMerge |
| `optionMerge` 自定义深合并（数组索引合并等特例） | 简化语义：对象递归、数组整体替换；增删语义交还 echarts |
| window resize + fullscreenchange hack | ResizeObserver（容器级，全屏/布局变化天然覆盖） |
| 手动 `dispose()`（遗漏即泄漏） | 作用域托管，卸载自动回收 |
| `type="complex"` 柱线混合 | bar/line + `seriesOptions` 覆盖序列 `type` |
| 直传完整 option | `mode="raw"` |
| `useAsyncChart` | `@ready` 事件，或 `useChart` 的 `applyData` |

## 默认样式差异（有意的设计变更）

- tooltip：dark 模式改为深色底（旧包为白底半透明）；light 模式默认带阴影，与旧包一致
- legend 图标不再描边：旧包的 6px 白描边在跨主题切换时会产生视觉跳变，已移除
- y 轴默认隐藏轴线（旧包默认显示）；显式打开时颜色与旧包一致
- 未注册的主题名回退 light（旧包回退 dark）；`default` 别名已取消
