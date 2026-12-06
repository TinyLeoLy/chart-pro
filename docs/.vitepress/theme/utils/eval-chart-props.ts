import type { TChartType } from '../../../../src/types/chart-option'
import { validateChartData } from '../../../../src/utils/validate-chart-data'

/** 演练场允许透传给 ChartPro 的 props 白名单，其余键直接忽略（防止误传未知 props） */
const ALLOWED_PROPS = new Set([
  'type',
  'data',
  'config',
  'seriesOptions',
  'mode',
  'loading',
  'emptyText',
])

export type EvalChartPropsStatus = 'ok' | 'syntax-error' | 'invalid-data'

export interface EvalChartPropsResult {
  status: EvalChartPropsStatus
  /** status 为 ok 时：待传给 ChartPro 的 props 对象（仅白名单键） */
  props?: Record<string, unknown>
  /** status 非 ok 时：给用户看的错误说明 */
  message?: string
}

/**
 * 解析演练场编辑器里的 props 对象字面量：
 * - 语法错（括号/逗号/引号等）→ syntax-error，图表保持上一个有效状态；
 * - 数据不符合数据格式 → invalid-data（复用 validateChartData 的 reason）；
 * - 函数值（如 itemStyle 回调）天然可用；注释允许。
 *
 * 注意：内部使用 new Function（等同 eval），仅用于本站演练场编辑器，
 * 若部署环境启用严格 CSP（禁 unsafe-eval）该入口会失效，需替换为 JSON.parse 方案。
 */
export function evalChartProps(code: string): EvalChartPropsResult {
  let raw: unknown
  try {
    // 外层括号让对象字面量成为表达式；末尾分号容忍用户手滑
    // 动态求值是本入口的职责（见文件头 CSP 说明）
    // eslint-disable-next-line no-new-func
    raw = new Function(`return (${code});`)()
  }
  catch (err) {
    return { status: 'syntax-error', message: (err as Error).message }
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { status: 'syntax-error', message: '需要一个对象字面量，例如 { type: \'bar\', data: { ... } }' }
  }

  const props: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (ALLOWED_PROPS.has(key))
      props[key] = value
  }

  // 数据结构校验（复用系统边界的同款校验）；raw 模式 data 可选，跳过
  if (props.data !== undefined && props.type !== undefined) {
    const check = validateChartData(props.data, props.type as TChartType)
    if (!check.valid) {
      return { status: 'invalid-data', props, message: check.reason }
    }
  }

  return { status: 'ok', props }
}
