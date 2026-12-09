<!--
文档站可运行示例容器（docs-plan.md P2「demo 即文档」）。

用法（md 内）：<DemoContainer src="./demos/BarBasic.vue" />
- src 按文件名在 docs/demos/ 下定位 demo 组件（相对写法随意，取 basename 匹配）；
- 渲染态自动跟随站点暗色模式（demo 声明 theme?: string prop 即可接收 light/dark 切换）；
- 源码区默认折叠，展开后与渲染同屏（element-plus 同款交互）；
- 源码区 UI：文件名 chip + 复制按钮 + shiki 语法高亮（首次展开动态加载，双主题跟随站点暗色）；
- demo 一律自包含：数据写死在文件里，库导入走 `chart-pro`（构建期 alias 到仓库源码），源码可整段拷进业务项目。
-->
<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, defineAsyncComponent, ref } from 'vue'
import { demoTemplateMap } from './playground-templates'

const props = defineProps<{ src: string }>()
// glob 双通道：异步组件（渲染用，按需加载）+ raw 文本（源码展示，构建期内联）。
// 相对路径：本组件位于 docs/.vitepress/theme/components/，向上 3 级到 docs/，
// 即 ../../../demos = docs/demos/
const demoModules = import.meta.glob('../../../demos/**/*.vue')
const demoSources = import.meta.glob('../../../demos/**/*.vue', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

// src 只按文件名定位，md 中 ./demos/BarBasic.vue、../demos/BarBasic.vue 等写法均可
const fileName = computed(() => props.src.split('/').pop() ?? props.src)

// 演练场入口：demo 名命中演练场模板映射时，跳转 /guide/playground?t=<模板id>（新 tab 打开独立编辑页）
const playgroundHref = computed(() => {
  const tplId = demoTemplateMap[fileName.value.replace(/\.vue$/, '')]
  return tplId
    ? `/guide/playground?t=${tplId}`
    : ''
})
function findKey(keys: string[]): string | undefined {
  return keys.find(key => key.endsWith(`/${fileName.value}`))
}

const demo = computed(() => {
  const key = findKey(Object.keys(demoModules))
  return key
    ? defineAsyncComponent(demoModules[key] as any)
    : null
})
const source = computed(() => {
  const key = findKey(Object.keys(demoSources))
  return key ? demoSources[key] : ''
})

// 站点暗色模式 → 图表主题联动（demo 声明 theme prop 即可跟随）
const { isDark } = useData()
const chartTheme = computed(() => (isDark.value ? 'dark' : 'light'))

// ===== 源码区：shiki 双主题懒高亮 =====
// 细粒度加载（shiki/core + JS 引擎 + 仅 vue 语言与两个 github 主题），
// 避免完整版 shiki 把全部语言 grammar 打进构建产物。
// 双主题输出 CSS 变量，html.dark 下自动切换（见样式区全局段）。
// highlighter 单例缓存：所有 demo 共享一次加载。
let highlighterPromise: Promise<{
  codeToHtml: (code: string, options: any) => string
}> | null = null

function getHighlighter() {
  highlighterPromise ??= Promise.all([
    import('shiki/core'),
    import('shiki/engine/javascript'),
    import('@shikijs/themes/github-light'),
    import('@shikijs/themes/github-dark'),
    import('@shikijs/langs/vue'),
  ]).then(
    ([
      { createHighlighterCore },
      { createJavaScriptRegexEngine },
      { default: light },
      { default: dark },
      { default: vue },
    ]) =>
      createHighlighterCore({
        themes: [light, dark],
        langs: [vue],
        engine: createJavaScriptRegexEngine(),
      }),
  )
  return highlighterPromise
}

const expanded = ref(false)
const codeHtml = ref('')
const highlighted = ref(false)

async function highlight() {
  if (highlighted.value || !source.value)
    return
  highlighted.value = true
  try {
    const { codeToHtml } = await getHighlighter()
    codeHtml.value = codeToHtml(source.value, {
      lang: 'vue',
      themes: { light: 'github-light', dark: 'github-dark' },
    })
  }
  catch (err) {
    // 加载失败时保持明文 fallback，并输出原因便于排查
    console.warn('[DemoContainer] shiki 高亮加载失败，源码以明文展示：', err)
  }
}

function toggle() {
  expanded.value = !expanded.value
  if (expanded.value)
    highlight()
}

// ===== 复制 =====
const copied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function copySource() {
  if (!source.value)
    return
  try {
    await navigator.clipboard.writeText(source.value)
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = false), 2000)
  }
  catch {
    // 剪贴板不可用（非安全上下文等）时静默失败
  }
}
</script>

<template>
  <div class="demo-block">
    <div class="demo-block__render">
      <component :is="demo" v-if="demo" :theme="chartTheme" />
      <p v-else class="demo-block__missing">
        未找到示例 <code>{{ src }}</code>（请在 docs/demos/ 下创建对应组件）
      </p>
    </div>
    <div class="demo-block__source">
      <div class="demo-block__head">
        <button
          class="demo-block__toggle"
          type="button"
          :aria-expanded="expanded"
          @click="toggle"
        >
          <span class="demo-block__arrow" :class="{ 'is-open': expanded }" />
          <span class="demo-block__file">{{ fileName }}</span>
          <span class="demo-block__toggle-text">{{ expanded ? '收起源码' : '查看源码' }}</span>
        </button>
        <!-- 演练场入口：仅纯展示型 demo（有对应演练场模板）显示，新 tab 打开独立编辑页 -->
        <a
          v-if="playgroundHref"
          class="demo-block__playground"
          :href="playgroundHref"
          target="_blank"
          rel="noopener"
        >
          在演练场编辑
        </a>
      </div>
      <div class="demo-block__panel" :class="{ 'is-open': expanded }">
        <div class="demo-block__panel-inner">
          <div class="demo-block__toolbar">
            <button class="demo-block__copy" type="button" @click="copySource">
              {{ copied ? '已复制' : '复制源码' }}
            </button>
          </div>
          <!-- 高亮就绪前先展示明文，避免闪空 -->
          <div v-if="codeHtml" class="demo-block__code" v-html="codeHtml" />
          <pre v-else class="demo-block__code"><code>{{ source }}</code></pre>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.demo-block {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  margin: 16px 0;
  overflow: hidden;
  transition: border-color 0.25s, box-shadow 0.25s;
}

.demo-block:hover {
  border-color: var(--vp-c-brand-soft);
  box-shadow: 0 4px 16px rgba(91, 95, 232, 0.08);
}

.dark .demo-block:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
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
  border-top: 1px solid var(--vp-c-divider);
}

/* 操作行：toggle 按钮占满剩余宽度，演练场入口固定在右 */
.demo-block__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 16px;
}

.demo-block__toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  padding: 10px 16px;
  border: none;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 13px;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.demo-block__toggle:hover {
  color: var(--vp-c-brand-1);
  background: var(--vp-c-default-soft);
}

/* chevron：CSS 绘制，展开时右向转下向 */
.demo-block__arrow {
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: rotate(-45deg);
  transition: transform 0.2s;
  margin-right: 2px;
}

.demo-block__arrow.is-open {
  transform: rotate(45deg);
}

/* 文件名 chip */
.demo-block__file {
  padding: 1px 8px;
  border-radius: 5px;
  background: var(--vp-c-default-soft);
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--vp-c-text-1);
}

.demo-block__toggle-text {
  margin-left: auto;
}

/* 演练场编辑入口（链接）：与复制按钮同款底子，文字用主题色标识可跳转 */
.demo-block__playground {
  flex-shrink: 0;
  padding: 3px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-brand-1);
  font-size: 12px;
  text-decoration: none;
  white-space: nowrap;
  transition: border-color 0.2s, background-color 0.2s;
}

.demo-block__playground:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-2);
}

/* 展开动画：grid 0fr → 1fr */
.demo-block__panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.25s ease-out;
}

.demo-block__panel.is-open {
  grid-template-rows: 1fr;
}

.demo-block__panel-inner {
  overflow: hidden;
  min-height: 0;
}

.demo-block__toolbar {
  display: flex;
  justify-content: flex-end;
  padding: 8px 16px 0;
  background: var(--vp-c-bg-soft);
}

.demo-block__copy {
  padding: 2px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
}

.demo-block__copy:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.demo-block__code {
  margin: 0;
  padding: 12px 16px 16px;
  max-height: 480px;
  overflow: auto;
  font-size: 13px;
  line-height: 1.6;
  background: var(--vp-c-bg-soft);
  /* demo 源码为 tab 缩进，收紧显示宽度（默认 8 过大） */
  tab-size: 2;
}

/* shiki 输出的 pre 内边距对齐（覆盖 shiki 默认 padding） */
.demo-block__code :deep(pre),
.demo-block__code:deep(pre) {
  margin: 0;
  padding: 0;
  background: transparent !important;
}
</style>

<style>
/* shiki 双主题：暗色模式下切换到 dark 主题 CSS 变量（shiki dual-theme 官方用法） */
.dark .shiki,
.dark .shiki span {
  color: var(--shiki-dark) !important;
  background-color: transparent !important;
  font-style: var(--shiki-dark-font-style) !important;
  font-weight: var(--shiki-dark-font-weight) !important;
  text-decoration: var(--shiki-dark-text-decoration) !important;
}
</style>
