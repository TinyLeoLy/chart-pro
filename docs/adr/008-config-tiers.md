# ADR-008：配置分层（seriesOptions 与 raw 的定位）

**决策**：配置通道固定为四层——`data`（数据格式）/ `seriesOptions`（按序列标识 key ?? name 寻址、逐序列合并的原生 echarts 序列字段）/ `config`（整图原生字段直通）/ `mode='raw'`（跳过数据生成，config 即 option 本体）。**数据格式之上全部是原生 echarts 字段、零翻译；永不新增第五层语义配置**——这是反 DSL 的架构承诺，今后任何新需求（含数据项级样式）都回到这四层安放。

**动机**：per-series / per-item 定制（stack、双轴、柱线混合、数据项高亮）是 echarts 原生能力，塞进数据格式会把数据格式撑成第二语言；而 config 的数组整体替换语义堵死了"修改生成结果"的路，原生能力被迫挤到全量接管一层。`seriesOptions` 用「按标识寻址（key ?? name，key 为业务声明的稳定标识，缺省回退展示名） + 对象级合并」补上中间层——寻址键与稳定 id 同源，心智与 `setSeriesData` 一致；`raw` 给 dataset / transform / 自定义 encode 一个不与生成器打架的入口。

**合并语义**：seriesOptions 逐序列 `deepAssign`（对象递归、数组整体替换），**不触碰组件数组的合并语义**（不重返双层合并器）；`id` / `name` 由合同管理，注入值中的同名字段被剥离（防破坏 replaceMerge 匹配）；未匹配键开发期警告并忽略、不改变序列数量（收缩检测不受影响）；`config.series` 整体替换优先于 seriesOptions 注入（同时出现为误用，开发期警告；空对象视为未配置，不误告警）。

**raw 语义**：`buildOption` 跳过数据部件生成，`deepAssign(preset.base, config)`——预设与主题仍打底（统一配色/grid/tooltip 不失效）；`data` 可选，传入仅用于组件层空态判定；hook 侧 `applyData` 无效并开发期警告（数据不经过数据格式链路）。

**机制与图表类型解耦**：四层中只有合同与预设按类型扩展（注册「合同形状 + 预设工厂」对），seriesOptions/config/raw 的合并机械对任何图表类型通用；heatmap/treemap 等数据形状不适合类目合同的类型，raw 即正解。
