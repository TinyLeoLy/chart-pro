# chartPro

基于 echarts 的 Vue3 声明式图表组件库。针对旧 `src/chart` 包的四大顽疾（初始化竞态、组件增删残留、tab 切换脏数据、series 下标驱动）从设计上重构，未动业务代码，与旧包并存。

## 核心设计

| 旧包痛点 | 本包解法 | 落点 |
| --- | --- | --- |
| 容器弹性布局下 init 宽高为 0 | ResizeObserver + 「有尺寸才 init」懒初始化，首帧自愈 | `use-chart-resize.ts` / `chart-engine.ts` |
| dataZoom 从显示到隐藏需强制清空 | 组件数组收缩自动检测 → `replaceMerge`；显式删除用 `config: { dataZoom: null }` | `update-strategy.ts` |
| tab 切换新旧数据错乱 | 同上（残留根除）+ 请求时序器丢弃过期响应 + 稳定 series id | `request-sequencer.ts` / `build-option.ts` |
| `series[0].data` 下标驱动 | 数据合同 `{ x, series: [{ name, values }] }`，按名更新 `setSeriesData` | `types/chart-data.ts` / `use-chart.ts` |
| 序列级/数据项级定制与 dataset 等原生能力无注入通道 | 配置通道四档封顶：`data` → `series-options`（按序列名注入原生字段）→ `config` → `mode="raw"`（专家接管）；合同之上全是原生 echarts 字段，零翻译（D8） | `build-option.ts` |
| loading/空态各写各的 | 三态机 `loading > empty > chart` 声明式驱动 | `state-machine.ts` |
| 配色散落、dark 主题失效 | 主题 schema（调色板 + 组件色），预设全部从 token 取色 | `theme/` |
| watcher / 监听泄漏 | 作用域托管，卸载自动 dispose | 组件与 composables |

另保留旧包的视觉约定（自 `src/chart` 迁移，有修订）：**图例 icon 与 tooltip marker 按图表类型区分**——折线为扁长条、柱状为圆角方块（均不描边：柱状原白描边在白底卡片不可见而深色主题无圈，会使视觉尺寸随主题跳变 11px/9px，故移除）；tooltip 默认 formatter 按序列类型渲染同形状 marker，样式全部内联，覆盖入口为 `config.tooltip.formatter`（见 `preset-atoms.ts` / `tooltip-formatter.ts`）。

## 目录结构

```
chartPro/
├── src/
│   ├── components/     # ChartPro.vue（推荐入口）+ 组件测试
│   ├── composables/    # useChart（逃生舱）/ useChartResize + 测试
│   ├── core/           # ChartEngine 编排引擎 / echarts 按需注册 + 测试
│   ├── utils/          # 纯函数（构建/合并/三态/更新策略/时序/校验）+ 测试
│   ├── theme/          # light / dark / 注册表 + 测试
│   ├── types/          # 数据合同 / 配置类型 / 主题 schema
│   └── index.ts        # 统一出口
├── tests/              # setup（echarts 模块级 mock / RO stub）+ 集成测试
├── playground/         # 演示页（demo 单源复用 docs/demos/，经 @demos 别名引用）
├── docs/               # 使用文档 / docs/demos demo 单源 / 架构决策 / 文档站计划
├── reference/chart/    # 旧版 src/chart 包快照，仅供实现参考（不参与构建/测试/类型检查）
└── skill/              # AI 使用技能（SKILL.md）
```

> `reference/chart/` 是 dgs-portal 旧图表包（`src/chart`）的只读快照，即本库 README 所述「四大顽疾」的出处。它不满足本仓库的工程约定，不被 tsconfig / vitest / 构建包含，请勿在其中开发或从本库引用它。

## 快速开始

```bash
# 测试（覆盖率阈值：utils ≥95% / composables ≥90%(分支85) / components ≥75%）
npm test
npm run coverage

# 类型检查 / 演示页（http://localhost:5188）
npm run typecheck
npm run playground
```

```vue
<ChartPro type="line" :data="chartData" :loading="loading" :config="{ yAxis: { name: '（条）' } }" />
```

## 移植到其他项目

1. 拷贝整个 `chartPro/` 目录；
2. 宿主安装 peer 依赖：`vue >= 3.2`、`echarts >= 5`（本仓库已具备）；
3. 若需独立跑测试/演示，安装 devDependencies（见 package.json）后执行上述脚本。
包内只使用相对导入，不依赖宿主别名；样式全部内联，无外部 CSS 依赖。

## 更多文档

- 文档站（VitePress）：`npm run docs:dev` 本地预览，信息架构三层：**入门**（快速上手 / 图表示例 / 基础概念）→ **组件**（API 参考）→ **深入**（交互场景 / 深度定制 / 主题 / 迁移）
- [docs/guide/](./docs/guide) — 快速上手 / 图表示例 / 基础概念 / 交互场景 / 深度定制 / 主题 / 迁移参考
- [docs/components/](./docs/components) — ChartPro 与 useChart 组件页
- [docs/architecture.md](./docs/architecture.md) — 架构分层与关键决策记录
- [docs/docs-plan.md](./docs/docs-plan.md) — element-plus 风格文档站实施计划
- [CHANGELOG.md](./CHANGELOG.md) — 版本记录（发布流程见文档站「更新日志」页）
- [skill/SKILL.md](./skill/SKILL.md) — AI 辅助开发技能
