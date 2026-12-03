# AI 辅助开发

chartPro 提供一个 Skill（`SKILL.md`），装进 AI 编程工具后，AI 按其中的约定生成 chartPro 业务代码：选对图表类型、写好数据适配函数、按配置分层做定制，并避开父容器没有高度、按下标改数据这类常见错误。

<SkillDownload />

## 安装

解压得到 `chartpro-chart/` 目录，把它放进 AI 工具的 skills 目录：

| 工具 | 项目级目录 |
| --- | --- |
| TRAE | `<项目根目录>/.trae/skills/` |
| Claude Code | `<项目根目录>/.claude/skills/` |
| 其他支持 Agent Skills 规范的工具 | 以各工具文档指定的目录为准 |

各工具也有用户级的 skills 目录，放进去后所有项目共用。部分工具只在会话开始时加载 Skill，放好后新开一个会话。

## 使用

提到图表相关的需求时，工具会自动加载这个 Skill，直接描述需求即可：

- 用 chartPro 画一个近 12 个月的销售额与利润的柱线混合图，利润走右轴
- 这个页面的图表切换 tab 时数据会闪，改成 chartPro
- 控制台提示 `data props 校验失败`，看看是哪里的问题

AI 会先在项目里搜索已有的 chartPro 导入来确认路径。项目还没接入时，它会提示先完成[快速上手](/guide/quickstart)里的安装步骤。

## Skill 里有什么

- 工作流程和输出前的自检清单
- 6 种内置图表的数据格式、`ChartPro` 的全部 props、事件与 ref 方法
- 定制写法：seriesOptions、config、raw 模式、主题、useChart
- 开发期警告与常见现象的排查对照

## 接下来

- [快速上手](/guide/quickstart)：安装并渲染第一张图表
- [演练场](/guide/playground)：在线调整 `ChartPro` 的 props，调好后拷贝配置
- [ChartPro 图表组件](/components/chart-pro)：完整的 props、事件与方法
