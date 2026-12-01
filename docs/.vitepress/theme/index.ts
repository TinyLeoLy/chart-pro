import DefaultTheme from 'vitepress/theme';
import './custom.css';
import ApiTable from './components/ApiTable.vue';
import DemoContainer from './components/DemoContainer.vue';

/**
 * 文档站主题：扩展 VitePress 默认主题，全局注册文档组件。
 * - DemoContainer：可运行示例容器（渲染 + 源码同屏，docs/demos/ 下按文件名定位）；
 * - ApiTable：API 表格（数据来自 scripts/gen-api.mjs 生成的 api.json）。
 * md 中可直接使用 <DemoContainer src="..." /> / <ApiTable :items="..." />。
 */
export default {
	extends: DefaultTheme,
	enhanceApp({ app }) {
		app.component('DemoContainer', DemoContainer);
		app.component('ApiTable', ApiTable);
	},
};
