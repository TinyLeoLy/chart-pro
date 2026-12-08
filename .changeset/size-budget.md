---
"chart-pro": minor
---

新增：`npm run size` 体积预算门禁（size-limit，量的是打包压缩后的 gzip 体积）——完整入口与 `ChartPro` / `useChart` / `ChartEngine` 单独引入各卡一条预算，CI 在 build 之后执行，超限即失败；
