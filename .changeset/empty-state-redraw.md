---
"chart-pro": minor
---

新增：内置空态图重绘为原创 SVG，以内联方式渲染；颜色走 `currentColor`，可用 CSS 变量 `--chart-pro-empty-color` 覆盖，默认使用主题配置的 `emptyTextColor`；

变更：内置空态图不再使用位图资产；`emptyImage` 自定义图片 URL 行为不变。
