# 架构与决策记录（ADR）

chartPro 的架构决策记录：一个决策一个文件，正文是决策时的原始记录，不做事后改写；新增决策按编号递增加文件。

## 分层总览

```
业务（90% 场景）   ChartPro.vue          props 单向：data/config/theme/loading → option → 引擎
业务（10% 场景）   useChart              命令式入口：el ref + setData/setSeriesData/applyData
编排              core/ChartEngine      懒 init / applyOption(replaceMerge 决策) / 三态 / 事件 / dispose
支撑              utils（纯函数）        buildOption / deepAssign / state-machine / update-strategy / sequencer / validate
支撑              theme / types         主题 token schema / 数据格式与配置类型
```

数据流（单向，无回流）：

```
后端格式（各项目不同） --业务侧适配函数--> ChartData 数据格式
    --> buildOption（预设补全 → 数据映射(稳定 id) → config 覆盖）
    --> ChartEngine.applyOption（收缩检测 → merge / replaceMerge）
    --> echarts
事件反向：echarts --引擎订阅--> 组件 emit --> 业务
```

## 决策索引

| 编号 | 决策 |
| --- | --- |
| [ADR-001](./001-data-and-config-separation.md) | 数据与配置分离，配置层直通 echarts |
| [ADR-002](./002-replace-merge-for-add-remove.md) | 增删语义交还 echarts（replaceMerge 自动决策） |
| [ADR-003](./003-minimal-merge-semantics.md) | 合并器瘦身：数组永远整体替换 |
| [ADR-004](./004-engine-decoupled-from-vue.md) | 引擎与 Vue 解耦，组件层做薄 |
| [ADR-005](./005-lazy-init-with-resize-observer.md) | 懒初始化 + ResizeObserver，删掉 window resize 与全屏 hack |
| [ADR-006](./006-defensive-code-boundary.md) | 防御性代码边界约定 |
| [ADR-007](./007-testing-strategy.md) | 测试策略 |
| [ADR-008](./008-config-tiers.md) | 配置分层（seriesOptions 与 raw 的定位） |

## 已知边界

- 图表类型：bar / line / pie / radar / heatmap / treemap。扩展路径已注册表化：`types/chart-data.ts` 合同形状 + `preset.ts` 预设工厂 + `build-option.ts` DATA_MAPPERS 数据映射 + `validate-chart-data.ts` 校验分发，机械层（合并/收缩/三态/seriesOptions/raw）零改动；
- **柱线混合无独立类型**：bar/line + seriesOptions 按名覆盖序列 `type` 即可（架构吸收了旧包的 complex）；
- `setSeriesData` 仅支持类目/雷达型（数据载体为 values）；pie / treemap / heatmap 的载体是 data，请整体 `setData`（误用有开发期警告）；
- 雷达 tooltip 按指标展开为「指标名: 数值」多行：指标名经 series.dimensions 随数据透传至 params.dimensionNames，统一 formatter（createTooltipFormatter）无感知读取并展开——无雷达专用工厂；行名缺失回退「维度 N」，业务经 config.tooltip.formatter 可整体覆盖；
- 热力图 visualMap 预设 0-100 区间，数据范围不同的业务经 config 覆盖 min/max；
- 容器假定随组件生命周期稳定（v-if 重建容器请重建组件）；
- series 名重复仅开发期警告（稳定 id 依赖唯一名）。
