## [未发布]

（合入改动时在此补一行：新增/修复/变更 + 一句话说明；发布时归档为版本段。约定见文档站「更新日志 · 版本与发布流程」。）

## [0.1.0] - 2026-11-30

首个版本：基于 echarts 的 Vue3 声明式图表组件库，针对旧 `src/chart` 包四大顽疾（初始化竞态、组件增删残留、tab 切换脏数据、series 下标驱动）从设计上重构。

### 新增

- **声明式入口 ChartPro**：props 单向驱动（type/data/config/seriesOptions/theme/loading/…），数据或配置变化自动重渲染，组件增删自愈（series/yAxis/dataZoom 收缩自动 `replaceMerge`，显式删除用 `null`）；
- **数据合同**：每类型一个形状（`CategoryChartData` / `PieData` / `RadarData` / `HeatmapData` / `TreemapData`），序列按 `name`（或可选 `key`）稳定寻址，杜绝下标驱动；
- **配置通道四档封顶**：`data`（数据）→ `seriesOptions`（按序列名注入原生字段）→ `config`（整图原生字段直通）→ `mode="raw"`（专家接管，dataset/encode/transform 场景），合同之上零翻译；
- **三态自动化**：`loading > empty > chart` 声明式驱动；loading 遮罩（文案/字号/spinner 配色）、空态文案与插图（内置/自定义 URL/关闭）均可配置；
- **主题体系**：内置 light/dark，`registerTheme` 扩展；配色全部 token 化（调色板/组件色，含轴名色、序列 label 色、tooltip 阴影等），图例 icon 与 tooltip marker 按图表类型自动区分；
- **useChart 逃生舱**：`applyData` 取数编排（loading + 竞态丢弃一步完成）+ 运行期 `setConfig` / `setSeriesOptions`（增量合并、`null` 删除字段、`reset*` 回滚创建期配置）；
- **工具与扩展**：`createRequestSequencer` 请求时序器、`linearGradient` 渐变工具、`createTooltipFormatter` tooltip 定制工厂、`registerECharts` 全局注册入口、`getChart()` 原生实例访问、`LEGEND_ICONS` 图例图标常量；
- **测试与工具链**：283 条单测（覆盖率阈值 utils 95 / composables 90 / components 75）、vue-tsc 类型检查、playground 演示页；
- **VitePress 文档站**：指南/组件/主题页面，可运行示例（`<DemoContainer>` 源码与渲染同屏、跟随站点暗色模式）+ Props 表格自动生成（JSDoc → `npm run docs:api` → api.json）+ 同步校验测试（漏更新即 `npm test` 失败）。
