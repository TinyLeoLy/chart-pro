# ADR-005：懒初始化 + ResizeObserver，删掉 window resize 与全屏 hack

**决策**：容器有非零尺寸才 `echarts.init`；由 RO 驱动 init/resize，节流 200ms（leading + trailing）。

**理由**：`echarts.init` 只在调用瞬间读尺寸，为 0 时静默定格为兜底尺寸——旧包「弹性布局竞态」根因。RO 首帧回调天然规避该竞态；监听容器本身后全屏、侧边栏、tab 显隐全部覆盖，`fullscreenchange` hack 与其监听泄漏一并消失。init 前的 option/状态/事件在引擎内排队，时序无关。
