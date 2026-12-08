---
"chart-pro": minor
---

新增：竞态与泄漏压力不变量测试——applyData 竞态风暴（200 连发、乱序完成仅最后一次生效）、mount/unmount 200 轮循环（每实例恰好 dispose 一次、遮罩零残留）、setTheme 500 次明暗风暴不抛错；

新增：公共 API 类型契约测试（expectTypeOf）——入口分层、useChart 选项与返回值、type 枚举面、数据合同（含 null 断点）、两类防误用负向断言。
