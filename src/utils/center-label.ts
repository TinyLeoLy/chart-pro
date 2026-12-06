/**
 * 饼图中心总量 label 构造器：生成 position: 'center' 的序列 label 配置块，
 * 文案两行（说明 + 千分位总量），由 echarts 原生定位在饼图圆心（随 center / radius 自动跟随）。
 * 迁移自生产组件 OverallCategoryProportionChart 的中心文案做法——替代 title / graphic / HTML 浮层的
 * 各种手工居中方案。与 linearGradient 同层：都是「生成原生配置片段的构造器」，不发明新配置。
 */

/** 中心总量构造器的选项 */
export interface CenterTotalLabelOptions {
  /** 中心总量数值 */
  total: number
  /** 总量下方的说明文案，默认空串（仅展示总量） */
  labelName?: string
  /** 文字颜色（主标题与说明共用），建议传主题 token 的 legendTextColor */
  color?: string
  /** 总量数字字号，默认 22 */
  totalFontSize?: number
  /** 说明文字字号，默认 12 */
  labelFontSize?: number
  /** 总量数值格式化，默认 toLocaleString() 千分位 */
  formatTotal?: (total: number) => string
}

/** 中心 label 配置块：整体赋给 seriesOptions.序列名.label */
export interface CenterTotalLabelBlock {
  show: boolean
  position: 'center'
  formatter: () => string
  rich: {
    label: Record<string, unknown>
    total: Record<string, unknown>
  }
}

/**
 * 构造饼图中心总量 label 配置块
 * @param options total 必填；labelName / 颜色 / 字号可选
 * @returns 直接赋给 seriesOptions.序列名.label 的配置块
 */
export function createCenterTotalLabel(options: CenterTotalLabelOptions): CenterTotalLabelBlock {
  const labelName = options.labelName ?? ''
  const format = options.formatTotal ?? ((value: number) => value.toLocaleString())
  const color = options.color
  return {
    show: true,
    position: 'center',
    // 文案只依赖 options（数据项无需冗余携带 total/labelName），data 变化时由业务重传 options
    formatter: (): string => `{label|${labelName}}\n{total|${format(options.total)}}`,
    rich: {
      label: { fontSize: options.labelFontSize ?? 12, lineHeight: 20, color },
      total: {
        fontSize: options.totalFontSize ?? 22,
        lineHeight: 28,
        fontWeight: 600,
        color,
      },
    },
  }
}
