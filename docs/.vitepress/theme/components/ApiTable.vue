<!--
API 表格组件（docs-plan.md P2）：渲染 scripts/gen-api.mjs 生成的 api.json 数据。
数据来源是源码 JSDoc，本组件只负责展示：
- 参数列转 kebab-case 并标记必填；类型/默认值/说明列支持反引号行内 code；
- 表格基础样式继承 VitePress 的 .vp-doc table，此处只补充包裹层滚动与必填徽标。
-->
<script setup lang="ts">
interface ApiItem {
  name: string
  type: string
  default: string | null
  required: boolean
  description: string
}

defineProps<{ items: ApiItem[] }>()

/** camelCase → kebab-case（seriesOptions → series-options，与模板用法一致） */
function kebabCase(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

/**
 * 说明文本 → 安全行内 HTML：先整体转义，再把 `xxx` 转为 <code>、换行转为 <br>。
 * 内容产出自源码 JSDoc（自家可控），无注入面。
 */
function renderInline(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>')
}
</script>

<template>
  <div class="api-table">
    <table>
      <thead>
        <tr>
          <th>参数</th>
          <th>类型</th>
          <th>默认值</th>
          <th>说明</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in items" :key="item.name">
          <td>
            <code>{{ kebabCase(item.name) }}</code>
            <span v-if="item.required" class="api-table__required">必填</span>
          </td>
          <td><span v-html="renderInline(item.type)" /></td>
          <td>
            <span v-if="item.default !== null" v-html="renderInline(item.default)" />
            <span v-else class="api-table__none">—</span>
          </td>
          <td><span v-html="renderInline(item.description)" /></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.api-table {
  overflow-x: auto;
}

.api-table__required {
  display: inline-block;
  margin-left: 6px;
  padding: 0 6px;
  border-radius: 3px;
  background: var(--vp-c-danger-soft);
  color: var(--vp-c-danger-1);
  font-size: 12px;
  line-height: 20px;
  vertical-align: 1px;
}

.api-table__none {
  color: var(--vp-c-text-3);
}
</style>
