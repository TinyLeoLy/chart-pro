/**
 * 数据格式校验：仅在系统边界（组件 props / 对外注册 API）调用。
 * 内部函数间不重复校验——信任 TS 类型系统（见 docs/architecture.md 的防御性代码约定）。
 */
import type { TChartType } from '../types/chart-option'

/** 校验结果：valid 为 false 时 reason 说明首个不合法原因 */
export interface DataValidationResult {
  valid: boolean
  reason: string
}

/** values 元素合法类型：number 或 null（null 表示断点/缺数） */
const isNumberOrNull = (value: unknown): boolean => value === null || typeof value === 'number'

/**
 * 命名序列通用前置校验：name 非空、key（可选）非空字符串、寻址键（key ?? name）查重；
 * 不合法直接返回结果，合法返回 null。
 * name 允许重名的前提是各序列用 key 消歧——寻址键才是 seriesOptions / 稳定 id 的依据，必须唯一。
 */
function checkSeriesNames(series: Array<{ name?: unknown, key?: unknown }>): DataValidationResult | null {
  const addrs = new Set<string>()
  for (const [index, item] of series.entries()) {
    if (typeof item !== 'object' || item === null) {
      return { valid: false, reason: `序列第 ${index} 项必须是对象` }
    }
    const name = (item as { name?: unknown }).name
    if (typeof name !== 'string' || name === '') {
      return { valid: false, reason: `序列第 ${index} 项的 name 必须为非空字符串` }
    }
    const key = (item as { key?: unknown }).key
    if (key !== undefined && (typeof key !== 'string' || key === '')) {
      return { valid: false, reason: `序列第 ${index} 项的 key 必须为非空字符串（寻址标识，建议英文）` }
    }
    const addr = (key as string | undefined) ?? name
    if (addrs.has(addr)) {
      return {
        valid: false,
        reason: `序列标识重复：${addr}（seriesOptions 与稳定 id 依据 key ?? name 寻址，必须唯一；name 重名需用 key 消歧）`,
      }
    }
    addrs.add(addr)
  }
  return null
}

/** 校验基础对象形状并取出 series 数组；不合法直接返回结果 */
function takeSeries(data: unknown, shapeHint: string): { series: Array<Record<string, unknown>>, error?: DataValidationResult } {
  if (typeof data !== 'object' || data === null) {
    return {
      series: [],
      error: { valid: false, reason: `data 必须是对象 ${shapeHint}` },
    }
  }
  const { series } = data as { series?: unknown }
  if (!Array.isArray(series)) {
    return {
      series: [],
      error: { valid: false, reason: 'data.series 必须为数组' },
    }
  }
  return { series: series as Array<Record<string, unknown>> }
}

/**
 * 校验类目型数据格式的形状
 * @param data 任意输入（通常来自组件 props）
 * @returns 校验结果；不合法时 reason 指向第一个错误
 */
export function validateCategoryChartData(data: unknown): DataValidationResult {
  if (typeof data !== 'object' || data === null) {
    return { valid: false, reason: 'data 必须是对象 { x: string[]; series: ChartSeriesItem[] }' }
  }
  const { x, series } = data as { x?: unknown, series?: unknown }

  if (!Array.isArray(x) || x.some(item => typeof item !== 'string')) {
    return { valid: false, reason: 'data.x 必须为 string[]（x 轴类目）' }
  }
  if (!Array.isArray(series)) {
    return { valid: false, reason: 'data.series 必须为数组' }
  }

  const nameError = checkSeriesNames(series as Array<{ name?: unknown, key?: unknown }>)
  if (nameError)
    return nameError
  for (const [index, item] of (series as Array<Record<string, unknown>>).entries()) {
    const { values } = item as { values?: unknown }
    if (!Array.isArray(values)) {
      return { valid: false, reason: `序列第 ${index} 项的 values 必须为数组` }
    }
    if (values.some(value => !isNumberOrNull(value))) {
      return { valid: false, reason: `序列第 ${index} 项的 values 元素必须为 number 或 null` }
    }
  }

  return { valid: true, reason: '' }
}

/** 饼图合同校验：扇区必须有非空 name 且 value 为 number/null */
function validatePieData(data: unknown): DataValidationResult {
  const { series, error } = takeSeries(data, '{ series: [{ name, data: PieSlice[] }] }')
  if (error)
    return error
  const nameError = checkSeriesNames(series)
  if (nameError)
    return nameError
  for (const [index, item] of series.entries()) {
    const { data: slices } = item as { data?: unknown }
    if (!Array.isArray(slices)) {
      return { valid: false, reason: `序列第 ${index} 项的 data 必须为扇区数组 [{ name, value }]` }
    }
    const sliceError = slices.findIndex(
      slice =>
        typeof slice !== 'object'
        || slice === null
        || typeof (slice as { name?: unknown }).name !== 'string'
        || (slice as { name?: unknown }).name === '',
    )
    if (sliceError > -1) {
      return { valid: false, reason: `序列第 ${index} 项的扇区 ${sliceError} 必须有非空 name` }
    }
    const badValue = slices.findIndex(
      slice => typeof slice === 'object' && slice !== null && !isNumberOrNull((slice as { value?: unknown }).value),
    )
    if (badValue > -1) {
      return { valid: false, reason: `序列第 ${index} 项的扇区 ${badValue} 的 value 必须为 number 或 null` }
    }
  }
  return { valid: true, reason: '' }
}

/** 雷达合同校验：indicator 必须有非空 name；序列 values 为 number/null 数组 */
function validateRadarData(data: unknown): DataValidationResult {
  if (typeof data !== 'object' || data === null) {
    return { valid: false, reason: 'data 必须是对象 { indicators: RadarIndicator[]; series: [{ name, values }] }' }
  }
  const { indicators, series } = data as { indicators?: unknown, series?: unknown }
  const indicatorsInvalid
    = !Array.isArray(indicators)
      || indicators.some(
        item =>
          typeof item !== 'object'
          || item === null
          || typeof (item as { name?: unknown }).name !== 'string'
          || (item as { name?: unknown }).name === '',
      )
  if (indicatorsInvalid) {
    return { valid: false, reason: 'data.indicators 必须为 { name, max? } 数组（name 非空）' }
  }
  if (!Array.isArray(series)) {
    return { valid: false, reason: 'data.series 必须为数组' }
  }
  const nameError = checkSeriesNames(series as Array<{ name?: unknown, key?: unknown }>)
  if (nameError)
    return nameError
  for (const [index, item] of series.entries()) {
    const { values } = item as { values?: unknown }
    if (!Array.isArray(values) || values.some(value => !isNumberOrNull(value))) {
      return { valid: false, reason: `序列第 ${index} 项的 values 必须为 (number | null)[] 且与指标一一对应` }
    }
  }
  return { valid: true, reason: '' }
}

/** 热力图合同校验：x/y 类目 + [x 下标, y 下标, 值] 三元组 */
function validateHeatmapData(data: unknown): DataValidationResult {
  if (typeof data !== 'object' || data === null) {
    return { valid: false, reason: 'data 必须是对象 { x: string[]; y: string[]; series: [{ name, data: 三元组[] }] }' }
  }
  const { x, y, series } = data as { x?: unknown, y?: unknown, series?: unknown }
  if (!Array.isArray(x) || x.some(item => typeof item !== 'string')) {
    return { valid: false, reason: 'data.x 必须为 string[]（x 轴类目）' }
  }
  if (!Array.isArray(y) || y.some(item => typeof item !== 'string')) {
    return { valid: false, reason: 'data.y 必须为 string[]（y 轴类目）' }
  }
  if (!Array.isArray(series)) {
    return { valid: false, reason: 'data.series 必须为数组' }
  }
  const nameError = checkSeriesNames(series as Array<{ name?: unknown, key?: unknown }>)
  if (nameError)
    return nameError
  for (const [index, item] of series.entries()) {
    const { data: triples } = item as { data?: unknown }
    if (!Array.isArray(triples)) {
      return { valid: false, reason: `序列第 ${index} 项的 data 必须为 [x 下标, y 下标, 值] 三元组数组` }
    }
    const bad = triples.findIndex(
      triple => !Array.isArray(triple) || triple.length !== 3 || triple.some(cell => typeof cell !== 'number'),
    )
    if (bad > -1) {
      return { valid: false, reason: `序列第 ${index} 项的 data 第 ${bad} 项必须是 [number, number, number] 三元组` }
    }
  }
  return { valid: true, reason: '' }
}

/** 矩形树图合同校验：节点必须有非空 name（value/children 可选，children 递归校验） */
function validateTreemapNode(node: unknown, path: string): DataValidationResult | null {
  if (typeof node !== 'object' || node === null) {
    return { valid: false, reason: `${path} 必须是对象 { name, value?, children? }` }
  }
  const { name, value, children } = node as { name?: unknown, value?: unknown, children?: unknown }
  if (typeof name !== 'string' || name === '') {
    return { valid: false, reason: `${path} 的 name 必须为非空字符串` }
  }
  if (value !== undefined && typeof value !== 'number') {
    return { valid: false, reason: `${path} 的 value 必须为 number` }
  }
  if (children !== undefined) {
    if (!Array.isArray(children)) {
      return { valid: false, reason: `${path} 的 children 必须为数组` }
    }
    for (const [index, child] of children.entries()) {
      const childError = validateTreemapNode(child, `${path}.${index}`)
      if (childError)
        return childError
    }
  }
  return null
}

function validateTreemapData(data: unknown): DataValidationResult {
  const { series, error } = takeSeries(data, '{ series: [{ name, data: TreemapNode[] }] }')
  if (error)
    return error
  const nameError = checkSeriesNames(series)
  if (nameError)
    return nameError
  for (const [index, item] of series.entries()) {
    const { data: nodes } = item as { data?: unknown }
    if (!Array.isArray(nodes)) {
      return { valid: false, reason: `序列第 ${index} 项的 data 必须为节点数组` }
    }
    for (const [nodeIndex, node] of nodes.entries()) {
      const nodeError = validateTreemapNode(node, `序列第 ${index} 项 data[${nodeIndex}]`)
      if (nodeError)
        return nodeError
    }
  }
  return { valid: true, reason: '' }
}

/**
 * 按图表类型分发数据格式校验（系统边界入口）
 * @param data 任意输入（通常来自组件 props）
 * @param type 图表类型
 */
export function validateChartData(data: unknown, type: TChartType): DataValidationResult {
  switch (type) {
    case 'pie':
      return validatePieData(data)
    case 'radar':
      return validateRadarData(data)
    case 'heatmap':
      return validateHeatmapData(data)
    case 'treemap':
      return validateTreemapData(data)
    default:
      return validateCategoryChartData(data)
  }
}
