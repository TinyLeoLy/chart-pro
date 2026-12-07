---
"chart-pro": minor
---

新增：husky + lint-staged 提交门禁（pre-commit 对暂存文件执行 eslint）与 commitlint 提交信息门禁（conventional 规范强制）；

新增：`npm run check:pkg` 包定义体检与 `npm run smoke` 冒烟消费测试（tarball 装入临时宿主三层验证）；

修复：10 处存量类型检查错误，typecheck 首次全绿；

变更：移除未使用的 `@vitest/coverage-v8`。

新增：GitHub Actions CI 流水线——push / PR 时在干净环境依次执行 lint → typecheck → test → build → check:pkg → smoke；
