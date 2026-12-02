# chartPro 架构与决策记录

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

## 关键决策记录（ADR 摘要）

### D1 数据与配置分离，配置层直通 echarts
- **决策**：自有格式只覆盖数据（`CategoryChartData`）；config 即原生 echarts option 片段，不发明配置语言。
- **理由**：避免「第二语言」陷阱（映射表维护成本、抽象泄漏、用户学两套概念）。数据格式描述「画图所需最小信息」，与后端格式无关；后端适配函数住在业务侧，换项目库零改动。

### D2 增删语义交还 echarts（replaceMerge 自动决策）
- **决策**：`applyOption` 前对比前后 option 的组件数量（series/xAxis/yAxis/dataZoom/visualMap），收缩即对该类型 `replaceMerge`；未收缩走普通合并。
- **理由**：echarts 默认合并「只增不删」是旧包「dataZoom 删不掉、tab 切换残留旧 series」的根因；v5 的 `replaceMerge` 即官方解法。普通合并保留 legend 选中态等内部状态，只在收缩时付出重建成本。series 使用 `cp-${name}` 稳定 id，同名序列更新数据不重建。

### D3 合并器瘦身：数组永远整体替换
- **决策**：`deepAssign` 只做「对象递归、数组/函数/null 整体覆盖、undefined 跳过」，不做按索引合并、不做类型特判。
- **理由**：旧包 `optionMerge` 的数组截断/双 Y 轴克隆/函数名推断（`target.name === 'series'`）都是在用自己的合并器追赶 echarts 合并语义——双层合并器必然漂移。把增删语义交还 echarts 后，合并器只需最简语义；产物与入参零引用共享，引擎可安全持有。

### D4 引擎与 Vue 解耦，组件层做薄
- **决策**：`ChartEngine` 为纯 TS 类（无 Vue 依赖），组件/composable 只负责响应式接线（watch/watchEffect/scope dispose）。
- **理由**：同一引擎服务三种入口（组件/hook/原生调用）；测试可脱离组件直接覆盖引擎行为；主题切换 = 重建 option（配色随 option 流入），无需销毁实例。

### D5 懒初始化 + ResizeObserver，删掉 window resize 与全屏 hack
- **决策**：容器有非零尺寸才 `echarts.init`；由 RO 驱动 init/resize，节流 200ms（leading + trailing）。
- **理由**：`echarts.init` 只在调用瞬间读尺寸，为 0 时静默定格为兜底尺寸——旧包「弹性布局竞态」根因。RO 首帧回调天然规避该竞态；监听容器本身后全屏、侧边栏、tab 显隐全部覆盖，`fullscreenchange` hack 与其监听泄漏一并消失。init 前的 option/状态/事件在引擎内排队，时序无关。

### D6 防御性代码边界约定
- **只在系统边界校验**：组件 props（数据格式形状、必填缺失）、`registerTheme`（token 形状）。
- **信任内部类型**：模块间调用不做 null 兜底、不为「不可能为空」的数组写空数组兜底；`throttle` 中理论不可达的「清理挂起定时器」分支按此原则删除（最坏情形是 no-op 的 trailing 触发）。
- **注**：组件内 `if (!props.data) return` 不属于防御性冗余——必填 prop 在运行时仍可能缺失，watchEffect 内抛错会崩溃整棵组件树，这是边界守卫。

### D7 测试策略
- echarts `init` 模块级 mock（桩实例记录调用），RO 手动触发 stub，jsdom 尺寸 stub（守卫可通过）；
- 只测公开行为契约：props→option、事件透传、三态 DOM、生命周期调用；不测私有状态与 Canvas 渲染；
- 覆盖率阈值：utils ≥95%、composables ≥90%（分支 ≥85%）、components ≥75%，排除 index 导出与类型文件；
- 实际结果：statements 100% / branches ≥95% / functions 100%（见 `npm run coverage`）。

### D8 配置分层（seriesOptions 与 raw 的定位）
- **决策**：配置通道固定为四层——`data`（数据格式）/ `seriesOptions`（按序列标识 key ?? name 寻址、逐序列合并的原生 echarts 序列字段）/ `config`（整图原生字段直通）/ `mode='raw'`（跳过数据生成，config 即 option 本体）。**数据格式之上全部是原生 echarts 字段、零翻译；永不新增第五层语义配置**——这是反 DSL 的架构承诺，今后任何新需求（含数据项级样式）都回到这四层安放。
- **动机**：per-series / per-item 定制（stack、双轴、柱线混合、数据项高亮）是 echarts 原生能力，塞进数据格式会把数据格式撑成第二语言；而 config 的数组整体替换语义堵死了"修改生成结果"的路，原生能力被迫挤到全量接管一层。`seriesOptions` 用「按标识寻址（key ?? name，key 为业务声明的稳定标识，缺省回退展示名） + 对象级合并」补上中间层——寻址键与稳定 id 同源，心智与 `setSeriesData` 一致；`raw` 给 dataset / transform / 自定义 encode 一个不与生成器打架的入口。
- **合并语义**：seriesOptions 逐序列 `deepAssign`（对象递归、数组整体替换），**不触碰组件数组的合并语义**（不重返双层合并器）；`id` / `name` 由合同管理，注入值中的同名字段被剥离（防破坏 replaceMerge 匹配）；未匹配键开发期警告并忽略、不改变序列数量（收缩检测不受影响）；`config.series` 整体替换优先于 seriesOptions 注入（同时出现为误用，开发期警告；空对象视为未配置，不误告警）。
- **raw 语义**：`buildOption` 跳过数据部件生成，`deepAssign(preset.base, config)`——预设与主题仍打底（统一配色/grid/tooltip 不失效）；`data` 可选，传入仅用于组件层空态判定；hook 侧 `applyData` 无效并开发期警告（数据不经过数据格式链路）。
- **机制与图表类型解耦**：四层中只有合同与预设按类型扩展（注册「合同形状 + 预设工厂」对），seriesOptions/config/raw 的合并机械对任何图表类型通用；heatmap/treemap 等数据形状不适合类目合同的类型，raw 即正解。

## 已知边界

- 图表类型：bar / line / pie / radar / heatmap / treemap。扩展路径已注册表化：`types/chart-data.ts` 合同形状 + `preset.ts` 预设工厂 + `build-option.ts` DATA_MAPPERS 数据映射 + `validate-chart-data.ts` 校验分发，机械层（合并/收缩/三态/seriesOptions/raw）零改动；
- **柱线混合无独立类型**：bar/line + seriesOptions 按名覆盖序列 `type` 即可（架构吸收了旧包的 complex）；
- `setSeriesData` 仅支持类目/雷达型（数据载体为 values）；pie / treemap / heatmap 的载体是 data，请整体 `setData`（误用有开发期警告）；
- 雷达 tooltip 按指标展开为「指标名: 数值」多行：指标名经 series.dimensions 随数据透传至 params.dimensionNames，统一 formatter（createTooltipFormatter）无感知读取并展开——无雷达专用工厂；行名缺失回退「维度 N」，业务经 config.tooltip.formatter 可整体覆盖；
- 热力图 visualMap 预设 0-100 区间，数据范围不同的业务经 config 覆盖 min/max；
- 容器假定随组件生命周期稳定（v-if 重建容器请重建组件）；
- series 名重复仅开发期警告（稳定 id 依赖唯一名）。
