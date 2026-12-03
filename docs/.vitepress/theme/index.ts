import type { EnhanceAppContext } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import './custom.css';
import ApiTable from './components/ApiTable.vue';
import ChartPlayground from './components/ChartPlayground.vue';
import DemoCard from './components/DemoCard.vue';
import DemoContainer from './components/DemoContainer.vue';
import SkillDownload from './components/SkillDownload.vue';

/**
 * 文档站主题：扩展 VitePress 默认主题，全局注册文档组件。
 * - DemoContainer：可运行示例容器（渲染 + 源码同屏，docs/demos/ 下按文件名定位）；
 * - ApiTable：API 表格（数据来自 scripts/gen-api.mjs 生成的 api.json）；
 * - DemoCard：示例总览单卡片（gen-demos.mjs 生成的 examples.md 中使用）；
 * - ChartPlayground：演练场（编辑 ChartPro props 实时渲染，guide/playground.md 使用）；
 * - SkillDownload：Skill 下载卡片（内联仓库 skill/SKILL.md 打成 zip，guide/skill.md 使用）。
 * md 中可直接使用 <DemoContainer src="..." /> / <ApiTable :items="..." /> / <DemoCard ... /> / <ChartPlayground /> / <SkillDownload />。
 */
export default {
	extends: DefaultTheme,
	enhanceApp({ app }: EnhanceAppContext) {
		app.component('DemoContainer', DemoContainer);
		app.component('ApiTable', ApiTable);
		app.component('DemoCard', DemoCard);
		app.component('ChartPlayground', ChartPlayground);
		app.component('SkillDownload', SkillDownload);
	},
};
