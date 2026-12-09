import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'

/**
 * chartPro 文档站配置。
 * 侧边栏按学习顺序递进：快速接入（装好能用）→ 进阶（概念/场景/定制/主题）→ API 参考 → 示例总览；
 * 全站共用一条侧边栏，nav 的「指南 / 组件」只是不同落地入口；
 * 版本下拉（破坏性版本时按 changelog 页流程启用 rewrites 快照）。
 */
export default defineConfig({
  title: 'ChartPro',
  description: '基于 echarts 的 Vue3 声明式图表组件：传入 type 和 data 渲染图表，loading、空态、主题切换、容器自适应都由组件处理',
  lang: 'zh-CN',
  cleanUrls: true,
  // GitHub Pages 子路径部署（tinyleoly.github.io/chart-pro/）；注意 head 里的绝对路径不会被 VitePress 自动补 base
  base: '/chart-pro/',
  // 开发期允许局域网同事访问：通过 vite.server 透传到底层 Vite（VitePress 不识别顶层 server 字段）
  // demo 源码对访客展示 `from 'chart-pro'`（与 npm 安装口径一致）；站点内构建时经 alias 解析到仓库源码
  vite: {
    server: { host: true },
    resolve: {
      alias: {
        'chart-pro': fileURLToPath(new URL('../../src/index.ts', import.meta.url)),
      },
    },
  },
  // 架构决策记录（docs/adr/）不参与站点构建（不发布、不进搜索索引），仅在仓库内维护
  srcExclude: ['adr/**'],
  head: [
    [
      'link',
      { rel: 'icon', type: 'image/png', href: '/chart-pro/images/logo.png' },
    ],
  ],
  themeConfig: {
    search: {
      provider: 'local',
      options: {
        // 关闭后关键词不写入 sessionStorage，弹窗关闭即清空（默认会跨次打开保留）
        disableQueryPersistence: true,
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '没有找到相关结果',
            resetButtonTitle: '清空关键词',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },
    logo: '/images/logo.png',
    nav: [
      { text: '指南', link: '/guide/introduction', activeMatch: '/guide/' },
      { text: '组件', link: '/components/chart-pro', activeMatch: '/components/' },
      { text: '更新日志', link: '/changelog', activeMatch: '/changelog' },
      {
        text: 'v0.5',
        items: [
          { text: 'v0.5（当前）', link: '/' },
        ],
      },
    ],
    sidebar: {
      '/': [
        {
          text: '快速接入',
          items: [
            { text: '简介', link: '/guide/introduction' },
            { text: '快速上手', link: '/guide/quickstart' },
            { text: '图表示例', link: '/guide/gallery' },
            { text: '演练场', link: '/guide/playground' },
            { text: 'AI 辅助开发', link: '/guide/skill' },
          ],
        },
        {
          text: '进阶',
          items: [
            { text: '基础概念', link: '/guide/concepts' },
            { text: '交互场景', link: '/guide/scenarios' },
            { text: '深度定制', link: '/guide/customization' },
            { text: '主题与扩展', link: '/guide/theme' },
          ],
        },
        {
          text: 'API 参考',
          items: [
            { text: 'ChartPro 图表组件', link: '/components/chart-pro' },
            { text: 'useChart', link: '/components/use-chart' },
          ],
        },
        {
          // 示例索引：分组为二级菜单（锚点直达），demo 名在页面右侧 outline
          text: '示例总览',
          link: '/guide/examples',
          items: [
            { text: '数据与序列', link: '/guide/examples#数据与序列' },
            { text: '配置分层', link: '/guide/examples#配置分层' },
            { text: '状态与布局', link: '/guide/examples#状态与布局' },
            { text: '入口与运行期', link: '/guide/examples#入口与运行期' },
          ],
        },
      ],
    },
    outline: {
      level: [2, 3],
    },
    docFooter: { prev: '上一篇', next: '下一篇' },
    returnToTopLabel: '回到顶部',
    outlineTitle: '本页目录',
    darkModeSwitchLabel: '主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    // 404 页文案（VitePress 默认主题为英文）
    notFound: {
      title: '页面不存在',
      quote: '地址可能有误，或者页面已被移动。',
      linkText: '回到首页',
      linkLabel: '回到首页',
    },
  },
})
