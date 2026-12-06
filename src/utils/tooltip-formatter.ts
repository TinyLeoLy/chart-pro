/**
 * tooltip 默认 formatter 工厂：按序列类型渲染 marker（折线 → 扁条、柱状 → 圆角方块），
 * 并支持旧包 tooltipFormatterHelper 的全部定制入参（cb 逐项覆盖 / colorImportant / hideTitle / hideMarker）。
 *
 * - 预设装配：baseTooltip 内以默认参数调用（与旧 base.tooltip 行为对齐）；
 * - 业务定制：createTooltipFormatter(getTheme(theme), { cb, ... }) 产出 formatter 后，
 *   经 config.tooltip.formatter 注入（函数直通，与旧包用法一致）。
 * 沿用包约定：样式全部内联，无外部 CSS 依赖；文字用色一律取主题 token。
 */
import type { TThemeTokens } from '../types/theme'

/** echarts formatter 回调的单条数据项（最小结构约定，避免耦合 echarts 类型） */
export interface TooltipItem {
  /** 类目名 / 数据名 */
  name: string
  /** 序列名 */
  seriesName: string
  /** 序列类型（决定 marker 形状） */
  seriesType: string
  /** 序列色（决定 marker 用色） */
  color: string
  /**
   * 当前项数值。两种形态：
   * - series.data 模式（contract）：标量；
   * - dataset + encode 模式（raw）：echarts 给的是整行数据，由 encode.y 解析出标量。
   */
  value: number | string | null | undefined | Array<number | string | null>
  /** 序列的 encode 维度映射（dataset 模式下用于从整行数据中解析数值维度） */
  encode?: { y?: Array<number> }
  /** echarts 默认 marker（item 触发或未来新增序列类型时回退使用） */
  marker?: string
}

/** cb 回调允许逐项覆盖的字段（未返回的字段取默认行为） */
export interface TooltipItemOverride {
  /** 该行显示名（默认 seriesName） */
  seriesName?: string
  /** 该行文字用色（colorImportant: false 时的最高优先级来源） */
  color?: string
  /** 该行值的后缀单位 */
  unit?: string
  /** 隐藏该行 marker（与全局 hideMarker 任一命中即隐藏） */
  hideMarker?: boolean
}

/** formatter 工厂的可选定制项（语义与旧包 tooltipFormatterHelper 入参一致） */
export interface TooltipFormatterOptions {
  /** 逐项定制回调：每条数据项渲染前调用，返回字段覆盖该行展示 */
  cb?: (item: TooltipItem) => TooltipItemOverride
  /** 文字用色是否固定取主题 token；默认 true。false 时跟随 cb 返回的 color，其次序列色 */
  colorImportant?: boolean
  /** 隐藏标题（类目名）行；默认 false */
  hideTitle?: boolean
  /** 隐藏全部行的 marker；默认 false */
  hideMarker?: boolean
  /**
   * 数组值形态的行名上下文（雷达：指标名）。
   * value 为数组时按其展开为「行名: 数值」多行（行缺失回退「维度 N」）；
   * 标量值类型（柱/折线等）不触发展开——inert，行名保持序列名。
   */
  indicators?: Array<{ name: string }>
}

/** 颜色注入 span 的防呆处理：非字符串色值回退为不注入，避免拼出非法 style */
function safeColor(color: unknown): string {
  return typeof color === 'string'
    ? color
    : ''
}

/**
 * 按序列类型生成 marker HTML（内联样式）；业务自定义内容时可独立复用
 * @param seriesType 序列类型：line → 10×3 扁条；bar → 8×8 圆角方块；radar → 8×8 圆点（与图例 circle 约定一致）；其余返回空串
 * @param color 序列色
 */
export function seriesMarker(seriesType: string, color: unknown): string {
  const backgroundColor = safeColor(color)
  if (seriesType === 'line') {
    return `<div style="display:inline-block;width:10px;height:3px;border-radius:0;background-color:${backgroundColor}"></div>`
  }
  if (seriesType === 'bar') {
    return `<div style="display:inline-block;width:8px;height:8px;border-radius:1px;background-color:${backgroundColor}"></div>`
  }
  if (seriesType === 'radar') {
    return `<div style="display:inline-block;width:8px;height:8px;border-radius:50%;background-color:${backgroundColor}"></div>`
  }
  return ''
}

/**
 * 按数据项解析最终 marker：line/bar 走自定义形状，其余序列类型回退 echarts 默认 marker
 * @param item 数据项
 */
function resolveMarker(item: TooltipItem): string {
  const custom = seriesMarker(item.seriesType, item.color)
  return custom || item.marker || ''
}

/**
 * tooltip formatter 工厂（唯一 tooltip 定制入口，所有图表类型共用）
 * @param tokens 主题 token（标题/文字用色）
 * @param options 可选定制项：cb 逐项覆盖 / colorImportant / hideTitle / hideMarker / indicators 行名上下文
 * @returns echarts tooltip.formatter 回调
 */
export function createTooltipFormatter(tokens: TThemeTokens, options: TooltipFormatterOptions = {}) {
  return (params: unknown): string | undefined => {
    const { cb, colorImportant = true, hideTitle = false, hideMarker = false, indicators } = options
    const rawItems = Array.isArray(params)
      ? (params as TooltipItem[])
      : [params as TooltipItem]
    const items = rawItems.flatMap((raw) => {
      const value = raw.value
      if (!Array.isArray(value)) {
        return [
          { ...raw },
        ]
      }
      // 行名上下文（雷达：indicators 即指标名）→ 按行名展开为「指标名: 数值」多行，行缺失回退「维度 N」
      if (indicators && indicators.length > 0) {
        return value.map((cell, index) => ({
          ...raw,
          name: indicators[index]?.name ?? `维度 ${index + 1}`,
          seriesName: indicators[index]?.name ?? `维度 ${index + 1}`,
          value: cell ?? null,
        }))
      }
      // 热力图：[x 下标, y 下标, 值] 三元组，末位为值
      if (raw.seriesType === 'heatmap') {
        return [
          { ...raw, value: value[value.length - 1] ?? null },
        ]
      }
      // dataset/encode：encode.y 维度标量
      const yIndex = raw.encode?.y?.[0]
      if (typeof yIndex === 'number') {
        return [
          { ...raw, value: value[yIndex] ?? null },
        ]
      }
      // 无解析规则：join 兜底（不误伤自定义多值）
      return [
        {
          ...raw,
          value: value.join(','),
        },
      ]
    })
    // 全部数据项为空值（null/undefined）时不展示 tooltip（对齐旧包语义）
    if (items.every(item => item.value === null || item.value === undefined))
      return undefined
    // 标题取首个原始数据项的 name（雷达展开后 items[0].name 已是首个指标名，不能用作标题）
    const titleName = rawItems[0].name

    const rows = items
      .filter(item => item.value !== null && item.value !== undefined)
      .map((item) => {
        const { seriesName, color, unit, hideMarker: itemHideMarker } = cb
          ? (cb(item) ?? {})
          : {}
        // 文字用色：固定主题色（默认）→ cb 指定色 → 序列色（对齐旧包 fontColor || item.color 兜底链）
        const fontColor = colorImportant
          ? tokens.tooltipTextColor
          : (safeColor(color) || safeColor(item.color) || tokens.tooltipTextColor)
        const icon = hideMarker || itemHideMarker
          ? ''
          : resolveMarker(item)
        return (
          `<div style="display:flex;align-items:center;gap:6px;line-height:22px;">${
            icon
              ? `<div style="display:inline-flex;align-items:center;flex:none;">${icon}</div>`
              : ''
          }<span style="color:${fontColor};">${seriesName || item.seriesName}:</span>`
          + `<span style="color:${fontColor};font-weight:600;">${item.value}${unit || ''}</span>`
          + `</div>`
        )
      })
    const title = hideTitle
      ? ''
      : `<div style="font-size:12px;">${titleName}</div>`
    return `${title}${rows.join('')}`
  }
}
