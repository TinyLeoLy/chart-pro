---
layout: page
sidebar: false
---

# 演练场

在左侧编辑参数，右侧图表即时刷新。编辑的内容就是 `ChartPro` 的 props（type / data / config / seriesOptions），与业务代码里的写法一致，改出满意的效果后用「拷贝这段配置」带回项目直接使用。

语法错误、数据不符合数据格式、开发期警告（如 seriesOptions 寻址键未匹配）都会提示在图表下方，出错时图表保持上一次的有效状态。

<ChartPlayground />

各字段的完整定义见[基础概念](/guide/concepts)；config / seriesOptions 直通原生 echarts 字段的规则见[深度定制](/guide/customization)。
