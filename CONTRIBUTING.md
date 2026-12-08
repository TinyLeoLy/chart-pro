# 贡献指南

## 环境要求

- Node 22+（eslint-plugin-unicorn 用了 ES2025 的 Set 方法；size-limit 要求 22.19+）
- npm 10+

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm test` | 单测 + 集成（含覆盖率阈值门禁） |
| `npm run coverage` | 覆盖率报告 |
| `npm run lint` / `npm run lint:fix` | ESLint 检查 / 自动修复 |
| `npm run typecheck` | vue-tsc 类型检查 |
| `npm run size` | 构建并跑 gzip 体积预算 |
| `npm run test:visual` | Playwright 视觉回归（与 CI Linux 基线容差比对） |
| `npm run bench` | tinybench 性能基准（需先 `npm run build`） |
| `npm run smoke` | tarball 冒烟消费测试 |
| `npm run playground` | 演示页（http://localhost:5188） |
| `npm run docs:dev` / `docs:build` | 文档站本地预览 / 构建 |
| `npm run docs:api` | 从 ChartPro.vue 的 props JSDoc 重新生成 `docs/api/chart-pro.json` |

## 提交规矩

- 提交信息走 conventional commits（`feat:` / `fix:` / `docs:` / `build:` / `test:` / `ci:` / `chore:`），subject 用中文开头——commitlint 的 subject-case 规则会拒绝大写英文开头的 subject。
- husky 钩子在提交时自动跑 lint-staged（对暂存的 ts / vue / mjs 执行 eslint --fix）和 typecheck。
- 用户可见的行为或样式变化需要配 changeset 片段（`.changeset/*.md`，标注 patch / minor / major），发版时生成 CHANGELOG；纯措辞修正、测试补强可以不配。

## 代码约定

- 防御性校验只写在系统边界（组件 props 的数据格式校验、`registerTheme` 的 token 形状校验）；模块内部信任类型，不做冗余兜底。
- 公共 API 的 JSDoc 注释是文档站 API 表格的唯一来源：改了 props 注释后执行 `npm run docs:api` 重新生成 `docs/api/chart-pro.json`，有测试盯着两边的同步。
- 涉及渲染样式的改动：视觉基线由 CI Linux 生成、提交入库，本地不产出基线；预期内的视觉变化（改预设配色、空态图等）由维护者触发 `visual-baselines` 工作流重新生成。
- 新增图表类型走已注册表化的扩展路径：`types/chart-data.ts` 定义合同形状 + `utils/preset.ts` 预设工厂 + `utils/build-option.ts` 数据映射 + `utils/validate-chart-data.ts` 校验分发；机械层（合并 / 收缩检测 / 三态 / seriesOptions / raw）不需要动。
- 新增演示：在 `docs/demos/` 建 SFC，会被文档站、playground（`@demos` 别名）和集成测试三处共用，不要复制示例代码。

## 提 PR 之前

```bash
npm run lint
npm run typecheck
npm test
```

行为或样式变化另跑 `npm run size`；涉及视觉的改动说明预期差异（基线由维护者按 PR 结论更新）。
