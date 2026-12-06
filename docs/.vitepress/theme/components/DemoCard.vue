<script setup lang="ts">
import { useData } from 'vitepress'
/**
 * 示例总览单卡片：真实 demo 组件懒加载渲染（与落地页 DemoContainer 的渲染区同款交互），
 * 不带源码区；卡片本身不可点，底部来源行链接到示例所在的落地页章节；
 * 纯展示型 demo（命中演练场模板映射）另提供「在演练场编辑」入口，新 tab 打开。
 * demo 名与描述由 examples.md 的 ### 标题与正文提供（进右侧 outline 目录），
 * 来源行由 gen-demos.mjs 生成进 examples.md。
 */
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import { demoTemplateMap } from './playground-templates'

const props = defineProps<{
  /** demo 名（与 docs/demos 文件名一致，按名定位组件） */
  name: string
  /** 示例所在文档页（未被引用时来源行不可点） */
  page: string
  /** 页内章节锚点（无引用章节时为空串） */
  anchor: string
  /** 来源描述（「页面 · 章节」或「页面」，无引用页时为空串） */
  where: string
}>()

// glob 异步组件（渲染用，按需加载），按 demo 名定位 docs/demos/<name>.vue
const demoModules = import.meta.glob('../../../demos/**/*.vue')
const demo = computed(() => {
  const key = Object.keys(demoModules).find(k => k.endsWith(`/${props.name}.vue`))
  return key
    ? defineAsyncComponent(demoModules[key] as any)
    : null
})

// 站点暗色模式 → 图表主题联动（demo 声明 theme prop 即可跟随）
const { isDark } = useData()
const chartTheme = computed(() => (isDark.value ? 'dark' : 'light'))

// 懒加载：进入视口才挂载真实 demo，20 张卡片同页不会一次性拉起全部 echarts
const rootEl = ref<HTMLElement | null>(null)
const visible = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some(e => e.isIntersecting)) {
        visible.value = true
        observer?.disconnect()
      }
    },
    { rootMargin: '240px' },
  )
  if (rootEl.value)
    observer.observe(rootEl.value)
})

onBeforeUnmount(() => observer?.disconnect())

const target = computed(() => (props.page
  ? props.page + props.anchor
  : ''))

// 演练场入口：demo 名命中演练场模板映射（纯展示型 demo）时显示，新 tab 打开独立编辑页
const playgroundHref = computed(() => {
  const tplId = demoTemplateMap[props.name]
  return tplId
    ? `/guide/playground?t=${tplId}`
    : ''
})
</script>

<template>
  <div class="demo-card">
    <div ref="rootEl" class="demo-card__render">
      <component :is="demo" v-if="demo && visible" :theme="chartTheme" />
      <p v-else-if="!demo" class="demo-card__missing">
        未找到示例 <code>{{ name }}.vue</code>（请在 docs/demos/ 下创建对应组件）
      </p>
    </div>
    <div v-if="where || playgroundHref" class="demo-card__where">
      <span v-if="where" class="demo-card__source">
        <a v-if="target" class="demo-card__link" :href="target">{{ where }}</a>
        <span v-else>{{ where }}</span>
      </span>
      <a
        v-if="playgroundHref"
        class="demo-card__playground"
        :href="playgroundHref"
        target="_blank"
        rel="noopener"
      >
        在演练场编辑
      </a>
    </div>
  </div>
</template>

<style scoped>
.demo-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
  overflow: hidden;
  transition: border-color 0.25s, box-shadow 0.25s;
}

.demo-card:hover {
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--vp-shadow-2);
}

/* 渲染区与落地页 DemoContainer 同款：内边距 + 固定高度 */
.demo-card__render {
  padding: 20px 16px;
}

.demo-card__render > :deep(*) {
  height: 340px;
}

.demo-card__missing {
  color: var(--vp-c-danger-1);
  padding: 24px 0;
  text-align: center;
}

.demo-card__where {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 12px;
  color: var(--vp-c-text-3);
}

.demo-card__source {
  min-width: 0;
}

/* 演练场入口（与 DemoContainer 的入口同款 chip）：主题色文字标识可跳转 */
.demo-card__playground {
  flex-shrink: 0;
  padding: 2px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-brand-1);
  text-decoration: none;
  white-space: nowrap;
  transition: border-color 0.2s;
}

.demo-card__playground:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-2);
}

.demo-card__link {
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color 0.2s;
}

.demo-card__link:hover {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
</style>
