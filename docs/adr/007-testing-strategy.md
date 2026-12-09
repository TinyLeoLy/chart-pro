# ADR-007：测试策略

**决策**：echarts `init` 模块级 mock（桩实例记录调用），RO 手动触发 stub，jsdom 尺寸 stub（守卫可通过）；只测公开行为契约：props→option、事件透传、三态 DOM、生命周期调用；不测私有状态与 Canvas 渲染；覆盖率阈值：utils ≥95%、composables ≥90%（分支 ≥85%）、components ≥75%，排除 index 导出与类型文件。

**结果**：statements 100% / branches ≥95% / functions 100%（见 `npm run coverage`）。
