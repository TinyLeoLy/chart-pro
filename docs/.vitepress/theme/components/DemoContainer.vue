<!--
文档站可运行示例容器（docs-plan.md P2「demo 即文档」）。

用法（md 内）：<DemoContainer src="./demos/BarBasic.vue" />
- src 按文件名在 docs/demos/ 下定位 demo 组件（相对写法随意，取 basename 匹配）；
- 渲染态自动跟随站点暗色模式（demo 声明 theme?: string prop 即可接收 light/dark 切换）；
- 源码区默认折叠，展开后与渲染同屏（element-plus 同款交互）；
- demo 与 playground/demos 共用 mock 数据（相对导入 playground/mock-data）。
-->
<template>
	<div class="demo-block">
		<div class="demo-block__render">
			<component :is="demo" v-if="demo" :theme="chartTheme" />
			<p v-else class="demo-block__missing">
				未找到示例 <code>{{ src }}</code>（请在 docs/demos/ 下创建对应组件）
			</p>
		</div>
		<div class="demo-block__source">
			<button class="demo-block__toggle" type="button" @click="expanded = !expanded">
				<span class="demo-block__arrow" :class="{ 'is-open': expanded }">▸</span>
				{{ expanded ? '收起源码' : '查看源码' }}
			</button>
			<pre v-show="expanded" class="demo-block__code"><code>{{ source }}</code></pre>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue';
import { useData } from 'vitepress';

// glob 双通道：异步组件（渲染用，按需加载）+ raw 文本（源码展示，构建期内联）。
// 相对路径：本组件位于 docs/.vitepress/theme/components/，向上 3 级到 docs/，
// 即 ../../../demos = docs/demos/
const demoModules = import.meta.glob('../../../demos/**/*.vue');
const demoSources = import.meta.glob('../../../demos/**/*.vue', {
	query: '?raw',
	import: 'default',
	eager: true,
}) as Record<string, string>;

const props = defineProps<{ src: string }>();

// src 只按文件名定位，md 中 ./demos/BarBasic.vue、../demos/BarBasic.vue 等写法均可
const fileName = computed(() => props.src.split('/').pop() ?? props.src);
const findKey = (keys: string[]): string | undefined =>
	keys.find((key) => key.endsWith(`/${fileName.value}`));

const demo = computed(() => {
	const key = findKey(Object.keys(demoModules));
	return key ? defineAsyncComponent(demoModules[key] as any) : null;
});
const source = computed(() => {
	const key = findKey(Object.keys(demoSources));
	return key ? demoSources[key] : '';
});

// 站点暗色模式 → 图表主题联动（demo 声明 theme prop 即可跟随）
const { isDark } = useData();
const chartTheme = computed(() => (isDark.value ? 'dark' : 'light'));

const expanded = ref(false);
</script>

<style scoped>
.demo-block {
	border: 1px solid var(--vp-c-border);
	border-radius: 8px;
	margin: 16px 0;
	overflow: hidden;
}

.demo-block__render {
	padding: 20px 16px;
}

.demo-block__render > :deep(*) {
	height: 340px;
}

.demo-block__missing {
	color: var(--vp-c-danger-1);
	padding: 24px 0;
	text-align: center;
}

.demo-block__source {
	border-top: 1px solid var(--vp-c-border);
}

.demo-block__toggle {
	display: flex;
	align-items: center;
	gap: 6px;
	width: 100%;
	padding: 8px 16px;
	border: none;
	background: transparent;
	color: var(--vp-c-text-2);
	font-size: 13px;
	cursor: pointer;
}

.demo-block__toggle:hover {
	color: var(--vp-c-brand-1);
	background: var(--vp-c-default-soft);
}

.demo-block__arrow {
	display: inline-block;
	transition: transform 0.2s;
	font-size: 12px;
}

.demo-block__arrow.is-open {
	transform: rotate(90deg);
}

.demo-block__code {
	margin: 0;
	padding: 16px;
	max-height: 480px;
	overflow: auto;
	font-size: 13px;
	line-height: 1.6;
	background: var(--vp-c-bg-soft);
	border-top: 1px solid var(--vp-c-border);
}
</style>
