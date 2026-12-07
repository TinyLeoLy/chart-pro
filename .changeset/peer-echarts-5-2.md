---
"chart-pro": minor
---

⚠ 破坏性：peerDependencies echarts 范围 ^5.0.0 收窄为 ^5.2.0。兼容性矩阵实测：5.1 及以下缺少 `echarts/features` 子路径入口（`UniversalTransition` 依赖无法解析），5.2.0 起全量测试通过。
