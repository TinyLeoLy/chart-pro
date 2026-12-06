<!--
Skill 下载卡片（guide/skill.md 使用）：把仓库 skill/SKILL.md 打成 zip 供下载。
- 单源：构建时内联 SKILL.md 原文（?raw），页面下载到的始终是仓库里的当前版本；
- 解压得到 <name>/SKILL.md，目录名取自 frontmatter 的 name，可直接放进 AI 工具的 skills 目录；
- 打包逻辑在 utils/skill-zip.ts（纯函数、有单测），本组件只负责展示与触发下载。
-->
<script setup lang="ts">
import skillSource from '../../../../skill/SKILL.md?raw'
import { buildSkillZip, readSkillName } from '../utils/skill-zip'

const folder = readSkillName(skillSource)
const sizeKb = (new TextEncoder().encode(skillSource).length / 1024).toFixed(1)

function download(): void {
  const blob = new Blob([
    buildSkillZip(folder, skillSource),
  ], { type: 'application/zip' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${folder}.zip`
  // 先挂到文档再点击：兼容只对文档内元素响应点击的浏览器
  document.body.appendChild(link)
  link.click()
  link.remove()
  // 点击已同步触发下载，下一帧再释放
  setTimeout(() => URL.revokeObjectURL(url))
}
</script>

<template>
  <div class="skill-download">
    <div class="skill-download__info">
      <div class="skill-download__name">
        chartPro Skill
      </div>
      <div class="skill-download__meta">
        下载 <code>{{ folder }}.zip</code>，解压得到 <code>{{ folder }}/SKILL.md</code>（{{ sizeKb }} KB）
      </div>
    </div>
    <button class="skill-download__btn" type="button" @click="download">
      下载 Skill
    </button>
  </div>
</template>

<style scoped>
.skill-download {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin: 24px 0;
  padding: 20px 24px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.skill-download__name {
  font-size: 16px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.skill-download__meta {
  margin-top: 6px;
  font-size: 14px;
  line-height: 22px;
  color: var(--vp-c-text-2);
}

/* 与默认主题 brand 按钮同款配色 */
.skill-download__btn {
  flex-shrink: 0;
  height: 40px;
  padding: 0 20px;
  border: 1px solid var(--vp-button-brand-border);
  border-radius: 20px;
  background: var(--vp-button-brand-bg);
  color: var(--vp-button-brand-text);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.25s, background-color 0.25s, border-color 0.25s;
}

.skill-download__btn:hover {
  border-color: var(--vp-button-brand-hover-border);
  background: var(--vp-button-brand-hover-bg);
  color: var(--vp-button-brand-hover-text);
}
</style>
