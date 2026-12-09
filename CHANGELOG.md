## [0.4.0] - 2026-12-03

## 0.5.0

### Minor Changes

- 7359564: 新增：内置空态图重绘为原创 SVG，以内联方式渲染；颜色走 `currentColor`，可用 CSS 变量 `--chart-pro-empty-color` 覆盖，默认使用主题配置的 `emptyTextColor`；

  变更：内置空态图不再使用位图资产；`emptyImage` 自定义图片 URL 行为不变。

- 7359564: 新增：husky + lint-staged 提交门禁（pre-commit 对暂存文件执行 eslint）与 commitlint 提交信息门禁（conventional 规范强制）；

  新增：`npm run check:pkg` 包定义体检与 `npm run smoke` 冒烟消费测试（tarball 装入临时宿主三层验证）；

  修复：10 处存量类型检查错误，typecheck 首次全绿；

  变更：移除未使用的 `@vitest/coverage-v8`。

  新增：GitHub Actions CI 流水线——push / PR 时在干净环境依次执行 lint → typecheck → test → build → check:pkg → smoke；

- 7359564: ⚠ 破坏性：peerDependencies echarts 范围 ^5.0.0 收窄为 ^5.2.0。兼容性矩阵实测：5.1 及以下缺少 `echarts/features` 子路径入口（`UniversalTransition` 依赖无法解析），5.2.0 起全量测试通过。
- e29d825: 新增：`npm run size` 体积预算门禁（size-limit，量的是打包压缩后的 gzip 体积）——完整入口与 `ChartPro` / `useChart` / `ChartEngine` 单独引入各卡一条预算，CI 在 build 之后执行，超限即失败；
- a92ad8b: 新增：竞态与泄漏压力不变量测试——applyData 竞态风暴（200 连发、乱序完成仅最后一次生效）、mount/unmount 200 轮循环（每实例恰好 dispose 一次、遮罩零残留）、setTheme 500 次明暗风暴不抛错；

  新增：公共 API 类型契约测试（expectTypeOf）——入口分层、useChart 选项与返回值、type 枚举面、数据合同（含 null 断点）、两类防误用负向断言。

  新增：`npm run bench` 性能基准（tinybench + echarts 模块钩子桩）——合同构建伸缩性（1k / 10k / 100k 点）、引擎端到端更新成本、applyOption 载荷直通对照；

- 19907db: 新增：Playwright 视觉回归（`npm run test:visual`）——真实 chromium 渲染 light / dark 主题 × 六种图表类型 × loading / empty / chart 三态，共 16 张快照；基线由 CI Linux 生成（`visual-baselines` 工作流手动触发更新），本地运行按容差与 Linux 基线比对，跨平台像素差异不误报；

  新增：`loadingOption` 支持 `showSpinner: false` 关闭 loading 转圈动画（此前固定为显示，截图 / 导出等需要静态画面的场景可用）；

交互能力版本：新增组件 ref 动作方法与多图联动 group，Skill 面向工具使用者重写并提供文档站下载，无破坏性变更。

### 新增

- **组件 ref 动作方法**：`highlight` / `downplay` / `select` / `unselect` / `showTip` / `hideTip` / `dispatchAction`，按序列寻址键（`key ?? name`）定位数据项，无需获取原生实例；配套新增程序化交互示例（DispatchAction）；
- **多图联动 group**：ChartPro prop / useChart 选项，同组图表共享 tooltip / 轴指示器 / 数据缩放等交互动作，运行期可切换；配套新增多图联动示例（ChartLink）；
- **文档站「AI 辅助开发」页**：提供 Skill 下载（zip 解压即得 `chartpro-chart/SKILL.md`，内容在构建时从仓库 `skill/SKILL.md` 内联，与源文件同源）；快速上手与简介页补充 Skill 使用提示；

### 变更

- **Skill 重写为面向工具使用者**：供业务项目集成 chartPro 后交给 AI 生成业务图表代码——新增工作流程、数据格式与 props 速查、父容器高度约定、事件命名规则、完整示例、排错与自检清单，frontmatter 按 Agent Skills 规范收敛；移除库开发专属内容（新增图表类型清单、仓库文件地图与内部流程）；
- **GetInstance 示例收敛**：访问原生实例示例只演示导出 PNG，选中/高亮/tooltip 派发迁入 DispatchAction；
- **演练场整页留白对齐**：标题/段落/工作台左右留白统一与导航栏内容对齐（同款 `--vp-layout-max-width` 容器公式；原工作台近通栏限宽 1760px、页面文字贴视口边缘），并补足页面底部留白；
- **404 页中文化**：默认英文文案改为中文，链接按钮改为「回到首页」；
- **开发服务器监听全部网卡**：文档站开发服务器（`npm run docs:dev`）默认监听全部网卡，局域网内可直接访问预览；

### 修复

- **演练场「返回文档」链接**：指向的 `/guide/` 无对应页面导致 404，改为指向简介页。

## [0.3.0] - 2026-12-02

文档站易用性版本：新增在线演练场，全站文档按阅读递进重组并统一文风，无破坏性变更。

### 新增

- **在线图表演练场**：新增「演练场」页（侧边栏快速接入组），左侧编辑的就是 `ChartPro` 的 props（type / data / config / seriesOptions），右侧图表即时刷新，「拷贝这段配置」可带回项目直接使用；语法错误、数据格式不符、开发期警告提示在图表下方，出错时图表保持上一有效状态；纯展示型 demo 在示例总览卡片与 DemoContainer 源码区提供「在演练场编辑」入口（`playground-templates.ts` 模板映射，新 tab 打开），props 求值工具 `eval-chart-props.ts` 附单测校验；
- **基础折线图示例**：补齐 `docs/demos/` 缺失的 `LineBasic.vue`。

### 变更

- **文档信息架构单链化**：全站侧边栏合并为一条递进链路——快速接入（简介 / 快速上手 / 图表示例）→ 进阶（基础概念 / 交互场景 / 深度定制 / 主题与扩展）→ API 参考（chart-pro / use-chart）→ 示例总览；基础概念从入门组移入进阶组，nav 的「指南 / 组件」只是这条链路的落地入口；
- **文风与页间路标**：逐页清理模板化表述，统一为直白陈述语气；快速上手页尾新增完整任务索引表，其余各页页尾补承接跳转，关键概念页互链；
- **锚点算法对齐**：`gen-demos.mjs` 的 slugify 复刻 VitePress 1.6 实际算法（NFKD 归一化、空白与 ASCII 标点连块替换为单个 -），修复示例总览分组锚点跳转失效；
- **内部文档隔离**：`srcExclude` 将内部架构说明 architecture.md 排除出站点构建与搜索索引；
- **表述修正**：全站与源码注释统一「数据合同」为「数据格式」；简介页补充 chartPro 所解决问题与核心特性的说明；
- **旧包清理**：删除 reference/ 目录遗留的 17 个旧包参考文件。

### 修复

- **playground 双主题样式**：demo 单源改造后 playground 缺失站点主题变量导致样式失效，映射缺失变量到本地配色，卡片壳样式迁移到统一的 `.demo` 根类。

## [0.2.0] - 2026-12-01

文档站体验版本：信息架构三层改版、示例总览页与 demo 单源机制，无破坏性变更。

### 新增

- **文档站信息架构三层改版**：入门（简介 / 快速上手渐进路径 / 图表示例画廊 / 基础概念）→ 组件（chart-pro / use-chart API 参考）→ 深入（交互场景 / 深度定制 / 主题）；原 usage、数据格式独立页删除，内容并入 concepts；
- **示例总览页**：全部示例以真实渲染的迷你图表卡片预览（IntersectionObserver 进入视口才初始化，避免首屏卡顿），卡片底部来源行跳转对应章节；
- **demo 单源机制**：`docs/demos/` 为唯一 demo 源，playground 经 `@demos` 别名复用同一批文件；`scripts/gen-demos.mjs` 扫描 demo 首行注释自动生成示例元数据，`tests/unit/docs-demos.spec.ts` 校验 JSON 同步与 md 引用完整；
- **新增交互示例**：访问原生 echarts 实例（GetInstance）、隐藏 tab 中的图表自动初始化（HiddenTab）、柱线混合图的图例图标（LegendIcons）、图例事件透传（LegendToggle）；
- **首页视觉**：蓝紫渐变光斑 hero 背景、标题渐变与流光、logo 3D 按压动效、tab 栏图标与统一风格的六张功能配图，深浅色双模式适配；
- **本地搜索**：启用 VitePress 内置 local search，搜索弹窗关闭后自动清空关键词。

### 修复

- DemoContainer 源码高亮：修正 shiki 引擎导入（`createJavaScriptRegexEngine`），并设置 `tab-size: 2` 修正缩进展示过宽。

### 变更

- 对外术语统一：「配置分层」「状态管理」「命令式入口」替换自造与口语化命名；主题 token 说明改为逐行一一对应表述；公开文档移除旧包相关表述；
- 删除 `reference/` 旧 chart 包参考代码与迁移对照页 migration.md；内部工作文档移出 docs 目录，避免进入发布产物与搜索索引。

## [0.1.0] - 2026-11-30

首个版本：基于 echarts 的 Vue3 声明式图表组件库，针对旧 `src/chart` 包四大顽疾（初始化竞态、组件增删残留、tab 切换脏数据、series 下标驱动）从设计上重构。

### 新增

- **声明式入口 ChartPro**：props 单向驱动（type/data/config/seriesOptions/theme/loading/…），数据或配置变化自动重渲染，组件增删自动同步（series/yAxis/dataZoom 收缩自动 `replaceMerge`，显式删除用 `null`）；
- **数据格式**：每类型一个形状（`CategoryChartData` / `PieData` / `RadarData` / `HeatmapData` / `TreemapData`），序列按 `name`（或可选 `key`）稳定寻址，杜绝下标驱动；
- **配置分层**：`data`（数据）→ `seriesOptions`（按序列名注入原生字段）→ `config`（整图原生字段直通）→ `mode="raw"`（专家接管，dataset/encode/transform 场景），数据格式之上零翻译；
- **状态管理**：`loading > empty > chart` 声明式驱动；loading 遮罩（文案/字号/spinner 配色）、空态文案与插图（内置/自定义 URL/关闭）均可配置；
- **主题体系**：内置 light/dark，`registerTheme` 扩展；配色全部 token 化（调色板/组件色，含轴名色、序列 label 色、tooltip 阴影等），图例 icon 与 tooltip marker 按图表类型自动区分；
- **useChart 命令式入口**：`applyData` 取数编排（loading + 竞态丢弃一步完成）+ 运行期 `setConfig` / `setSeriesOptions`（增量合并、`null` 删除字段、`reset*` 回滚创建期配置）；
- **工具与扩展**：`createRequestSequencer` 请求时序器、`linearGradient` 渐变工具、`createTooltipFormatter` tooltip 定制工厂、`registerECharts` 全局注册入口、`getChart()` 原生实例访问、`LEGEND_ICONS` 图例图标常量；
- **测试与工具链**：283 条单测（覆盖率阈值 utils 95 / composables 90 / components 75）、vue-tsc 类型检查、playground 演示页；
- **VitePress 文档站**：指南/组件/主题页面，可运行示例（`<DemoContainer>` 源码与渲染同屏、跟随站点暗色模式）+ Props 表格自动生成（JSDoc → `npm run docs:api` → api.json）+ 同步校验测试（漏更新即 `npm test` 失败）。
