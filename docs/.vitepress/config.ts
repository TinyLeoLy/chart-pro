import { defineConfig } from 'vitepress';

/**
 * chartPro 文档站配置（docs-plan.md P1 骨架 + P3 版本化）。
 * 导航：指南 / 组件 / 主题 / 更新日志 + 版本下拉（破坏性版本时按 changelog 页流程启用 rewrites 快照）。
 */
export default defineConfig({
	title: 'chartPro',
	description: '基于 echarts 的 Vue3 声明式图表组件：数据合同 + 配置直通 + 三态管理 + 增删组件自愈',
	lang: 'zh-CN',
	cleanUrls: true,
	themeConfig: {
		nav: [
			{ text: '指南', link: '/guide/quickstart', activeMatch: '/guide/' },
			{ text: '组件', link: '/components/chart-pro', activeMatch: '/components/' },
			{ text: '主题', link: '/theme', activeMatch: '/theme' },
			{ text: '更新日志', link: '/changelog', activeMatch: '/changelog' },
			{ text: 'v0.1', items: [{ text: 'v0.1（当前）', link: '/' }] },
		],
		sidebar: {
			'/guide/': [
				{
					text: '指南',
					items: [
						{ text: '快速上手', link: '/guide/quickstart' },
						{ text: '数据合同', link: '/guide/data-contract' },
						{ text: '常见场景', link: '/guide/scenarios' },
						{ text: '从旧 chart 包迁移', link: '/guide/migration' },
					],
				},
			],
			'/components/': [
				{
					text: '组件',
					items: [
						{ text: 'ChartPro 图表组件', link: '/components/chart-pro' },
						{ text: 'useChart 逃生舱', link: '/components/use-chart' },
					],
				},
			],
			'/theme': [
				{
					text: '主题',
					items: [{ text: '主题与扩展', link: '/theme' }],
				},
			],
		},
		outline: { level: [2, 3] },
		docFooter: { prev: '上一篇', next: '下一篇' },
		returnToTopLabel: '回到顶部',
		outlineTitle: '本页目录',
		darkModeSwitchLabel: '主题',
		lightModeSwitchTitle: '切换到浅色模式',
		darkModeSwitchTitle: '切换到深色模式',
	},
});
