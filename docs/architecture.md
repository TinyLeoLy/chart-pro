# chartPro 架构与决策记录

## 分层总览

```
业务（90% 场景）   ChartPro.vue          props 单向：data/config/theme/loading → option → 引擎
业务（10% 场景）   useChart              逃生舱：el ref + setData/setSeriesData/applyData
编排              core/ChartEngine      懒 init / applyOption(replaceMerge 决策) / 三态 / 事件 / dispose
支撑              utils（纯函数）        buildOption / deepAssign / state-machine / update-strategy / sequencer / validate
支撑              theme / types         主题 token schema / 数据合同与配置类型
```

数据流（单向，无回流）：

```
后端格式（各项目不同） --业务侧适配函数--> ChartData 合同
    --> buildOption（预设补全 → 数据映射(稳定 id) → config 覆盖）
    --> ChartEngine.applyOption（收缩检测 → merge / replaceMerge）
    --> echarts
事件反向：echarts --引擎订阅--> 组件 emit --> 业务
```

## 关键决策记录（ADR 摘要）

### D1 数据与配置分离，配置层直通 echarts
- **决策**：自有格式只覆盖数据（`CategoryChartData`）；config 即原生 echarts option 片段，不发明配置语言。
- **理由**：避免「第二语言」陷阱（映射表维护成本、抽象泄漏、用户学两套概念）。数据合同描述「画图所需最小信息」，与后端格式无关；后端适配函数住在业务侧，换项目库零改动。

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
- **理由**：`echarts.init` 只在调用瞬间读尺寸，为 0 时静默定格为兜底尺寸——旧包「弹性布局竞态」根因。RO 首帧回调天然自愈该竞态；监听容器本身后全屏、侧边栏、tab 显隐全部覆盖，`fullscreenchange` hack 与其监听泄漏一并消失。init 前的 option/状态/事件在引擎内排队，时序无关。

### D6 防御性代码边界约定
- **只在系统边界校验**：组件 props（数据合同形状、必填缺失）、`registerTheme`（token 形状）。
- **信任内部类型**：模块间调用不做 null 兜底、不为「不可能为空」的数组写空数组兜底；`throttle` 中理论不可达的「清理挂起定时器」分支按此原则删除（最坏情形是 no-op 的 trailing 触发）。
- **注**：组件内 `if (!props.data) return` 不属于防御性冗余——必填 prop 在运行时仍可能缺失，watchEffect 内抛错会崩溃整棵组件树，这是边界守卫。

### D7 测试策略
- echarts `init` 模块级 mock（桩实例记录调用），RO 手动触发 stub，jsdom 尺寸 stub（守卫可通过）；
- 只测公开行为契约：props→option、事件透传、三态 DOM、生命周期调用；不测私有状态与 Canvas 渲染；
- 覆盖率阈值：utils ≥95%、composables ≥90%（分支 ≥85%）、components ≥75%，排除 index 导出与类型文件；
- 实际结果：statements 100% / branches ≥95% / functions 100%（见 `npm run coverage`）。

## 已知边界

- 图表类型当前为 `bar` / `line`；扩展路径：`preset.ts` 加工厂 + `PRESET_FACTORIES` 注册 + `TChartType` 扩展，其余链路不动；
- 数据合同当前为类目型；饼图/热力图等需在 `types/chart-data.ts` 扩展新合同并让 buildOption 分流；
- 容器假定随组件生命周期稳定（v-if 重建容器请重建组件）；
- series 名重复仅开发期警告（稳定 id 依赖唯一名）。
