# chartPro 文档站实施计划

> 目标：「开发即文档」——新增/修改组件能力时，以最小成本产出与代码同步的使用文档，
> 形态对齐 element-plus（左侧组件导航 + 右侧 API 表格 + 可运行示例）。
> 本文件是实施计划（当前阶段为 P0 手写 markdown，已交付 usage.md）。

## 现状与差距

| 能力 | 现状 | 目标 |
| --- | --- | --- |
| 文档载体 | `docs/usage.md` 手写 markdown | VitePress 站点，组件页路由化 |
| 示例 | 代码块（静态） | 页面内可运行 demo（与 playground 共享源码） |
| API 表格 | 手写 | 由 props 类型 + JSDoc 注释自动生成，CI 校验同步 |
| 版本化 | 无 | changelog + 版本切换 |

## 阶段计划

### P0（已完成）：手写 markdown 规范化
- `docs/usage.md` 按 element-plus 组件页信息架构组织：快速上手 → 数据合同 → Props/Events/Methods 表格 → 常见场景 → 迁移对照；
- 约定：**每次新增 props/事件/图表类型，PR 必须同步更新 usage.md 对应表格与示例**（写入 skill/SKILL.md 的检查清单）。

### P1：VitePress 站点骨架（约 1 天）
```
chartPro/
  docs/
    .vitepress/config.ts      # 导航：指南 / 组件 / 主题 / changelog
    guide/quickstart.md       # 拆分自 usage.md
    components/chart-pro.md   # 每组件一页
    components/use-chart.md
    theme.md
```
- 选型 **VitePress**：Vue 官方、md 内直接嵌 Vue 组件、构建即静态站；
- 迁移：usage.md 内容按上述结构拆分，原文保留软链跳转；
- 本地 `npm run docs:dev`，构建 `docs:build` 产物可部署任意静态托管。

### P2（已完成）：可运行示例与 API 表格自动化
- **demo 即文档**：`docs/demos/` 下的演示组件直接 import 进 md（`<DemoContainer src="./demos/BarBasic.vue" />`），源码与渲染同屏展示（element-plus 同款交互）；与 `playground/demos` 共用 mock 数据与容器样式；
  - 落地：`docs/.vitepress/theme/components/DemoContainer.vue`（glob 按 demo 文件名定位组件，渲染态跟随站点暗色模式切换图表主题）；
- **props 表格自动生成**：以 `vue-docgen-api`（或手写轻量解析 `withDefaults(defineProps<Props>())` + JSDoc）生成 `api.json`，md 中 `<ApiTable :data="api" />` 渲染；JSDoc 即文档来源，写注释即写文档；
  - 落地：`scripts/gen-api.mjs`（TypeScript Compiler API 解析，`npm run docs:api` 生成 `docs/api/chart-pro.json`）+ `ApiTable.vue`（参数列 kebab-case、必填徽标、行内 code 渲染）；
- **CI 同步校验**：脚本比对 `api.json` 与代码（props/事件增删），未更新文档则 fail，防止表格漂移；
  - 落地：`tests/unit/docs-api.spec.ts`（复用 gen-api 的解析函数做实时比对，`npm test` 即校验——本仓库无私有 CI，测试即门槛）；
- **示例全量迁移（已完成）**：`playground/demos` 15 个 demo 中 14 个迁入 `docs/demos/`（PieDemo 与 PieRingToggle 实现重复，不重复迁移）；scenarios / chart-pro / use-chart / data-contract 四页的静态代码块升级为可运行示例（playground 保留作为本地调试场）。

### P3（已完成）：版本化与协作流程
- `CHANGELOG.md` + changesets（或 simple-git-hooks + conventional commits 生成）；
  - 落地：仓库根 `CHANGELOG.md`（Keep a Changelog 格式，含「未发布」段，合入即补）+ 约定式提交约定；私有库无发布流水线，不引入 changesets（流程见 docs/changelog.md「版本与发布流程」）；
- 组件页顶部版本切换（VitePress rewrites 多版本目录）；
  - 落地：导航版本下拉 scaffold（当前 v0.1）+ 快照流程文档（rewrites 配置片段，出现破坏性版本时启用）；
- 定稿「新增图表类型七步清单」（types → preset → 注册 → 测试 → demo → 文档页 → skill 更新），沉淀进 SKILL.md 供 AI/新人执行。
  - 落地：SKILL.md「修改库本身时」七步清单；SKILL.md 文件地图中指向 usage.md 的旧约定已更新为文档站结构。

### 信息架构改版（已完成）

用户反馈「新手吃力、分区混乱」后重组为三层：**入门**（快速上手重写为渐进路径 / 新增图表示例画廊 gallery / 新增基础概念 concepts，吸收合并 data-contract）/ **组件**（chart-pro API 参考化瘦身，深度用法移出）/ **深入**（scenarios 重定位为交互场景 / 新增深度定制 customization 收拢散落内容 / theme 并入 guide / 迁移）；usage.md 索引页退役删除（首页 + 导航即入口），README / SKILL.md 指向同步更新。

## 组件文档页模板（P1 起生效）

```md
---
title: ChartPro 柱状/折线图
---

# ChartPro

一句话定位。

## 基础用法
<DemoContainer src="./demos/BarBasic.vue" />

## Props
<ApiTable :data="barProps" />

## Events / Methods / 数据合同 / 常见场景
（同 usage.md 结构）
```

## 验收口径

- 新增一个图表类型（如饼图）时：**只写代码 + demo 组件 + 一页 md**，导航/表格/校验全部自动或半自动；
- 文档站构建进 CI，`docs:build` 失败即阻断合入。
