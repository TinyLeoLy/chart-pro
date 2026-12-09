# ADR-004：引擎与 Vue 解耦，组件层做薄

**决策**：`ChartEngine` 为纯 TS 类（无 Vue 依赖），组件/composable 只负责响应式接线（watch/watchEffect/scope dispose）。

**理由**：同一引擎服务三种入口（组件/hook/原生调用）；测试可脱离组件直接覆盖引擎行为；主题切换 = 重建 option（配色随 option 流入），无需销毁实例。
