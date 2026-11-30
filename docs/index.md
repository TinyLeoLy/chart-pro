---
layout: home

hero:
  name: chartPro
  text: 基于 echarts 的 Vue3 声明式图表组件
  tagline: 数据合同 + 配置直通 + 三态管理 + 增删组件自愈
  actions:
    - theme: brand
      text: 快速上手
      link: /guide/quickstart
    - theme: alt
      text: ChartPro 组件
      link: /components/chart-pro
    - theme: alt
      text: useChart 逃生舱
      link: /components/use-chart

features:
  - icon: 📊
    title: 数据合同
    details: 每种图表类型一个数据形状（bar / line / pie / radar / heatmap / treemap），与后端格式解耦，序列名唯一、id 稳定。
  - icon: 🎛️
    title: 配置四档封顶
    details: data → seriesOptions → config → mode="raw"，按需升级；合同之上全是原生 echarts 字段，零翻译、反 DSL。
  - icon: 🔄
    title: 增删自愈
    details: 组件数量收缩自动 replaceMerge，tab 切换、序列增删不残留、不脏渲染，无需手动清理。
  - icon: 🚀
    title: 懒初始化
    details: ResizeObserver 驱动「有尺寸才 init」，弹性布局与隐藏 tab 的竞态天然自愈。
  - icon: 💡
    title: 三态管理
    details: loading / empty / chart 声明式互斥，业务不编排遮罩逻辑。
  - icon: 🎨
    title: 主题系统
    details: light / dark 内置，registerTheme 可扩展；切换主题不重建实例。
---
