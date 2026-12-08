---
"chart-pro": minor
---

新增：Playwright 视觉回归（`npm run test:visual`）——真实 chromium 渲染 light / dark 主题 × 六种图表类型 × loading / empty / chart 三态，共 16 张快照；基线由 CI Linux 生成（`visual-baselines` 工作流手动触发更新），本地运行按容差与 Linux 基线比对，跨平台像素差异不误报；

新增：`loadingOption` 支持 `showSpinner: false` 关闭 loading 转圈动画（此前固定为显示，截图 / 导出等需要静态画面的场景可用）；
