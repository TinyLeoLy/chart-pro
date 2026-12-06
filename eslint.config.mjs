import antfu from '@antfu/eslint-config'

export default antfu({
  // 构建产物与生成文件不参与 lint
  ignores: [
    'dist',
    'coverage',
    'docs/api',
    'docs/.vitepress/dist',
    'docs/.vitepress/cache',
    'playground/dist',
  ],
  // 文档站的 md 代码块含大量片段示例（非完整可运行代码），不作为 lint 对象
  markdown: false,
})
