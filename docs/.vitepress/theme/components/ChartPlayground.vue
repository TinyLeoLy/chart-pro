<!--
演练场：左侧编辑 ChartPro props 对象，右侧实时渲染（docs/guide/playground.md 使用）。
- 编辑内容即 <ChartPro> 的 props（type / data / config / seriesOptions / mode），与业务代码写法一致；
- 三段错误提示：语法错（红条，图表保持上一有效状态）、数据不符合数据格式（黄条，复用 validateChartData 的
  reason）、渲染期错误（红条，errorCaptured 捕获）；chartPro 开发期警告（如寻址键未匹配）在应用参数期间
  拦截 console.warn 收集展示；
- CodeMirror 6 全量懒加载（首屏零成本），配色用 VitePress CSS 变量自绘，自动跟随站点明暗双主题；
- 初始模板可由 URL 指定：/guide/playground?t=bar-basic（DemoContainer / DemoCard「在演练场编辑」入口新 tab 打开）；
- 页面配 layout: page 脱离默认文档布局（无侧边栏/outline，全宽页面），标题/段落/工作台的
  左右留白统一与导航栏内容对齐（同款容器公式），见 playground.md 与组件内全局样式；
- 模板切换/重置时 renderKey 递增，整实例重建 ChartPro（echarts setOption 是增量合并，
  跨模板切换时旧模板的 seriesOptions 定制会残留叠加到新图上）。
-->
<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, nextTick, onErrorCaptured, onMounted, ref, watch } from 'vue'
import { ChartPro } from '../../../../src/index'
import { evalChartProps } from '../utils/eval-chart-props'
import { playgroundTemplates } from './playground-templates'

const { isDark } = useData()
const chartTheme = computed(() => (isDark.value ? 'dark' : 'light'))

const mounted = ref(false)
const activeId = ref(playgroundTemplates[0].id)
// 模板切换/重置时递增：销毁旧 ChartPro、整实例重建（详见 loadTemplate 注释）
const renderKey = ref(0)
const chartProps = ref<Record<string, unknown>>({})
// eval 校验通过后 props 必含必填项（含 type），断言使模板 v-bind 通过 ChartPro 的 props 检查
const boundChartProps = computed(() => chartProps.value as Record<string, unknown> & { type: 'bar' | 'line' | 'pie' | 'radar' | 'heatmap' | 'treemap' })
const syntaxError = ref('')
const dataWarning = ref('')
const runtimeWarnings = ref<string[]>([])
const runtimeError = ref('')
const copied = ref(false)

function currentTemplate() {
  return playgroundTemplates.find(tpl => tpl.id === activeId.value) ?? playgroundTemplates[0]
}

// ===== CodeMirror 6 懒加载（模块级缓存：多实例共享一次加载） =====
// 主题用 VitePress CSS 变量自绘（不引 one-dark），自动跟随站点明暗主题切换。
// @codemirror/language 与 @lezer/highlight 为 codemirror 的传递依赖（npm 扁平化可直接解析）。
let editorBundlePromise: Promise<{
  EditorView: typeof import('codemirror').EditorView
  basicSetup: typeof import('codemirror').basicSetup
  javascript: typeof import('@codemirror/lang-javascript').javascript
  editorTheme: import('@codemirror/state').Extension
  highlightExtension: import('@codemirror/state').Extension
}> | null = null

function loadEditorBundle() {
  editorBundlePromise ??= Promise.all([
    import('codemirror'),
    import('@codemirror/lang-javascript'),
    import('@codemirror/language'),
    import('@lezer/highlight'),
  ]).then(([cm, js, lang, lezer]) => {
    const { EditorView, basicSetup } = cm
    const { javascript } = js
    const { HighlightStyle, syntaxHighlighting } = lang

    const editorTheme = EditorView.theme({
      '&': {
        backgroundColor: 'var(--vp-c-bg-soft)',
        color: 'var(--vp-c-text-1)',
        fontSize: '13px',
        height: '100%',
      },
      '.cm-scroller': { fontFamily: 'var(--vp-font-family-mono)', lineHeight: '1.6' },
      '.cm-content': { padding: '12px 0', caretColor: 'var(--vp-c-brand-1)' },
      '.cm-gutters': {
        backgroundColor: 'var(--vp-c-bg-soft)',
        color: 'var(--vp-c-text-3)',
        border: 'none',
      },
      '.cm-activeLine': { backgroundColor: 'var(--vp-c-default-soft)' },
      '.cm-activeLineGutter': { backgroundColor: 'var(--vp-c-default-soft)' },
      '&.cm-focused': { outline: 'none' },
      '.cm-selectionBackground': { backgroundColor: 'var(--vp-c-brand-soft)' },
      '&.cm-focused .cm-selectionBackground': { backgroundColor: 'var(--vp-c-brand-soft)' },
      '.cm-cursor': { borderLeftColor: 'var(--vp-c-brand-1)' },
    })
    const highlightStyle = HighlightStyle.define([
      { tag: lezer.tags.comment, color: 'var(--vp-c-text-3)', fontStyle: 'italic' },
      {
        tag: [lezer.tags.keyword, lezer.tags.null, lezer.tags.bool],
        color: 'var(--vp-c-brand-1)',
      },
      { tag: lezer.tags.number, color: 'var(--vp-c-orange-1)' },
      { tag: lezer.tags.string, color: 'var(--vp-c-green-1)' },
      { tag: lezer.tags.propertyName, color: 'var(--vp-c-text-1)' },
    ])

    return {
      EditorView,
      basicSetup,
      javascript,
      editorTheme,
      highlightExtension: syntaxHighlighting(highlightStyle),
    }
  })
  return editorBundlePromise
}

const editorEl = ref<HTMLElement | null>(null)
let editorView: import('@codemirror/view').EditorView | null = null

function getEditorCode() {
  return editorView
    ? editorView.state.doc.toString()
    : currentTemplate().code
}

function setEditorCode(code: string) {
  if (!editorView)
    return
  editorView.dispatch({
    changes: { from: 0, to: editorView.state.doc.length, insert: code },
  })
}

// ===== 应用循环：编辑 → 400ms 防抖 → 解析/校验 → 更新 props =====
let applyTimer: ReturnType<typeof setTimeout> | undefined

function scheduleApply() {
  clearTimeout(applyTimer)
  applyTimer = setTimeout(() => applyCode(getEditorCode()), 400)
}

function applyNow() {
  clearTimeout(applyTimer)
  applyCode(getEditorCode())
}

let applySeq = 0
async function applyCode(code: string) {
  const seq = ++applySeq
  const result = evalChartProps(code)

  if (result.status === 'syntax-error') {
    syntaxError.value = result.message ?? '语法错误'
    return // 图表保持上一个有效状态（chartProps 不动）
  }
  syntaxError.value = ''
  if (result.status === 'invalid-data') {
    dataWarning.value = result.message ?? '数据不符合数据格式'
    return
  }
  dataWarning.value = ''
  runtimeError.value = ''

  // 应用参数期间拦截 chartPro 开发期 console.warn（如 seriesOptions 寻址键未匹配），
  // 等 Vue 渲染与 echarts 同步任务跑完（nextTick + setTimeout 0）再恢复并展示。
  const originWarn = console.warn
  const collected: string[] = []
  console.warn = (...args: unknown[]) => {
    collected.push(args.map(String).join(' '))
    originWarn(...(args as Parameters<typeof console.warn>))
  }
  try {
    chartProps.value = { ...(result.props as Record<string, unknown>) }
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
  }
  finally {
    console.warn = originWarn
  }
  if (seq === applySeq)
    runtimeWarnings.value = collected
}

// 载入模板（切换/重置共用）：编辑器写入模板 code 并立即应用。
// renderKey 递增销毁旧实例——echarts setOption 按增量合并，跨模板切换时旧模板的
// seriesOptions 定制（如饼图 radius）会残留并叠加到新图上。「撤回定制需显式覆盖」
// 是面向业务受控状态的合并语义（customization.md），演练场跨上下文切换直接整实例
// 重建最干净；同模板内的编辑仍走增量合并（不重建）。
function loadTemplate() {
  const tpl = currentTemplate()
  renderKey.value++
  setEditorCode(tpl.code)
  applyCode(tpl.code)
}

watch(activeId, loadTemplate)

const resetCode = loadTemplate

// ===== 拷贝当前配置 =====
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function copyConfig() {
  try {
    await navigator.clipboard.writeText(getEditorCode())
    copied.value = true
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => (copied.value = false), 2000)
  }
  catch {
    // 剪贴板不可用（非安全上下文等）时静默失败
  }
}

onMounted(async () => {
  mounted.value = true

  // URL 初始模板：/guide/playground?t=<模板id>（DemoContainer「在演练场编辑」入口跳转）
  const t = new URLSearchParams(window.location.search).get('t')
  const initial = playgroundTemplates.find(tpl => tpl.id === t)
  if (initial)
    activeId.value = initial.id

  const { EditorView, basicSetup, javascript, editorTheme, highlightExtension }
    = await loadEditorBundle()
  const tpl = currentTemplate()
  editorView = new EditorView({
    doc: tpl.code,
    parent: editorEl.value as HTMLElement,
    extensions: [
      basicSetup,
      javascript(),
      editorTheme,
      highlightExtension,
      EditorView.updateListener.of((update) => {
        if (update.docChanged)
          scheduleApply()
      }),
    ],
  })
  applyCode(tpl.code)
})

// 渲染期错误捕获：显示错误占位（预览区 v-if 切换），下一次成功应用自动恢复
onErrorCaptured((err) => {
  runtimeError.value = err instanceof Error
    ? err.message
    : String(err)
  return false
})
</script>

<template>
  <div class="playground">
    <div class="playground__toolbar">
      <a class="playground__back" href="/guide/introduction">← 返回文档</a>
      <span class="playground__divider" aria-hidden="true" />
      <label class="playground__label" for="playground-template">模板</label>
      <select id="playground-template" v-model="activeId" class="playground__select">
        <option v-for="tpl in playgroundTemplates" :key="tpl.id" :value="tpl.id">
          {{ tpl.title }}
        </option>
      </select>
      <div class="playground__actions">
        <button class="playground__btn" type="button" @click="resetCode">
          重置
        </button>
        <button class="playground__btn" type="button" @click="copyConfig">
          {{ copied ? '已拷贝' : '拷贝这段配置' }}
        </button>
      </div>
    </div>

    <div class="playground__body">
      <div
        ref="editorEl"
        class="playground__editor"
        @keydown.ctrl.enter.prevent.stop="applyNow"
        @keydown.meta.enter.prevent.stop="applyNow"
      />
      <div class="playground__preview">
        <ChartPro
          v-if="mounted && !runtimeError"
          :key="renderKey"
          v-bind="boundChartProps"
          :theme="chartTheme"
        />
        <div v-else-if="runtimeError" class="playground__crash">
          <p>渲染出错：{{ runtimeError }}</p>
          <p>修正左侧参数或点击「重置」后自动恢复。</p>
        </div>
        <p v-else class="playground__placeholder">
          编辑器加载中…
        </p>
      </div>
    </div>

    <div class="playground__status">
      <p v-if="syntaxError" class="playground__error">
        语法错误：{{ syntaxError }}（图表保持上一次有效状态）
      </p>
      <p v-if="dataWarning" class="playground__warn">
        数据不符合数据格式：{{ dataWarning }}
      </p>
      <p v-for="(warn, i) in runtimeWarnings" :key="i" class="playground__warn">
        {{ warn }}
      </p>
      <p
        v-if="!syntaxError && !dataWarning && !runtimeWarnings.length && !runtimeError"
        class="playground__ok"
      >
        参数已应用 · Ctrl / ⌘ + Enter 立即应用
      </p>
    </div>
  </div>
</template>

<style scoped>
/* 全宽页面内的工作台（layout: page 页面，无侧边栏/outline）：高度按视口扣除导航与正文说明区；
   左右留白与导航栏内容对齐——容器宽度同款上限（--vp-layout-max-width - 64px）+ 两侧 32px 留白
   （对应 VPNavBar .wrapper 的桌面内边距），超宽屏随导航栏内容一起居中收缩 */
.playground {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - var(--vp-nav-height, 64px) - 220px);
  min-height: 480px;
  width: calc(100% - 64px);
  max-width: calc(var(--vp-layout-max-width, 1440px) - 64px);
  margin: 24px auto 32px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
}

.playground__toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  flex-wrap: wrap;
}

/* 返回文档链接（演练场入口多为新 tab 打开，此处固定指回文档首页） */
.playground__back {
  color: var(--vp-c-brand-1);
  font-size: 13px;
  text-decoration: none;
  white-space: nowrap;
}

.playground__back:hover {
  color: var(--vp-c-brand-2);
  text-decoration: underline;
}

.playground__divider {
  width: 1px;
  height: 16px;
  background: var(--vp-c-divider);
}

.playground__label {
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.playground__select {
  padding: 4px 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 13px;
  cursor: pointer;
}

.playground__actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.playground__btn {
  padding: 4px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;
}

.playground__btn:hover {
  color: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.playground__body {
  flex: 1;
  display: grid;
  grid-template-columns: minmax(340px, 2fr) 3fr;
  min-height: 0;
}

.playground__editor {
  border-right: 1px solid var(--vp-c-divider);
  overflow: auto;
  min-height: 0;
}

.playground__preview {
  display: flex;
  padding: 16px;
  min-height: 0;
  min-width: 0;
  overflow: auto;
}

.playground__preview > :deep(*) {
  flex: 1;
}

.playground__placeholder {
  margin: auto;
  color: var(--vp-c-text-3);
  font-size: 13px;
}

.playground__crash {
  margin: auto;
  color: var(--vp-c-danger-1);
  font-size: 13px;
  text-align: center;
}

.playground__crash p {
  margin: 4px 0;
}

.playground__status {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border-top: 1px solid var(--vp-c-divider);
  padding: 10px 16px;
  font-size: 13px;
}

.playground__status p {
  margin: 0;
}

.playground__error {
  color: var(--vp-c-danger-1);
}

.playground__warn {
  color: var(--vp-c-yellow-1);
}

.playground__ok {
  color: var(--vp-c-text-3);
}

@media (max-width: 900px) {
  /* 单列自然高度：不锁视口高度，编辑/预览各自保底高度 */
  .playground {
    height: auto;
    min-height: 0;
  }

  .playground__body {
    grid-template-columns: 1fr;
  }

  .playground__editor {
    border-right: none;
    border-bottom: 1px solid var(--vp-c-divider);
    max-height: 340px;
  }

  /* 堆叠布局下预览区保底高度，避免图表绘图区被压缩 */
  .playground__preview {
    min-height: 320px;
  }
}
</style>

<style>
/* 演练场页面级布局（配合 playground.md 的 layout: page）：
   - 标题/段落/工作台共用一套容器公式（两侧各留 32px，上限 --vp-layout-max-width - 64px），
     左右边缘互相及导航栏内容对齐；
   - 上下间距一律用 margin longhand：margin 简写会把左右 auto 居中归零（曾导致文字贴视口左缘）；
   - 页面底部补 64px 留白：末段 margin-bottom 仅 16px，直接收尾太贴底；
   - 小屏(<960px) VPContent 没有 padding-top，这里给页面让出固定导航高度。 */
.VPPage:has(.playground) {
  padding-bottom: 64px;
}

.VPPage:has(.playground) :is(h1, p) {
  width: calc(100% - 64px);
  max-width: calc(var(--vp-layout-max-width, 1440px) - 64px);
  margin-left: auto;
  margin-right: auto;
}

.VPPage:has(.playground) h1 {
  margin-top: 0;
  margin-bottom: 8px;
  padding-top: 24px;
  font-size: 24px;
  line-height: 32px;
  font-weight: 600;
}

.VPPage:has(.playground) p {
  margin-top: 8px;
  margin-bottom: 16px;
}

.VPPage:has(.playground) a {
  color: var(--vp-c-brand-1);
}

@media (max-width: 959.98px) {
  .VPPage:has(.playground) {
    padding-top: var(--vp-nav-height);
    padding-bottom: 32px;
  }
}
</style>
