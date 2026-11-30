---
title: 更新日志
---

# 更新日志

本页内容在构建时由仓库根 `CHANGELOG.md` 单源内联（`@include`），日常只在根文件维护：

<!--@include: ../CHANGELOG.md-->

## 版本与发布流程

- **版本号**：跟随 `package.json` 的 `version`（语义化版本）。0.x 阶段 `minor` 为常规迭代、`patch` 为修复；出现破坏性变更时升 `minor` 并在条目标注「⚠ 破坏性」；
- **变更记录**（私有库不引入 changesets）：合入改动时在 `CHANGELOG.md`「未发布」段补一行（`新增/修复/变更：一句话说明`），commit 遵循约定式提交（`feat:` / `fix:` / `docs:` / `refactor:` / `test:` / `chore:`）；文档 API 表与 demo 的同步由测试兜底（`tests/unit/docs-api.spec.ts`，漏跑 `npm run docs:api` 即失败）；
- **文档版本快照**：出现破坏性版本时，将当前 `docs/`（`versioned/` 除外）快照拷贝至 `docs/versioned/vX.Y/`，并在 `.vitepress/config.ts` 启用 rewrites 与版本下拉：

```ts
// config.ts（快照后启用）
rewrites: {
	// docs/versioned/v0.1/guide/quickstart.md → 输出 /v0.1/guide/quickstart
	'versioned/:version/:rest*': ':version/:rest*',
},
// nav 版本下拉加入历史版本入口（sidebar 同步配 /v0.1/ 前缀）：
// { text: 'v0.1', items: [{ text: 'v0.1（当前）', link: '/' }, { text: 'v0.0（历史）', link: '/v0.1/guide/quickstart' }] }
```

日常只维护最新文档，历史版本快照只读不更新。
