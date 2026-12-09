# ADR-002：增删语义交还 echarts（replaceMerge 自动决策）

**决策**：`applyOption` 前对比前后 option 的组件数量（series/xAxis/yAxis/dataZoom/visualMap），收缩即对该类型 `replaceMerge`；未收缩走普通合并。

**理由**：echarts 默认合并「只增不删」是旧包「dataZoom 删不掉、tab 切换残留旧 series」的根因；v5 的 `replaceMerge` 即官方解法。普通合并保留 legend 选中态等内部状态，只在收缩时付出重建成本。series 使用 `cp-${name}` 稳定 id，同名序列更新数据不重建。
