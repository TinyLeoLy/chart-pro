/**
 * 图表类型预设工厂：每种类型一份「完整默认 option + series 模板」。
 * 新增图表类型时：新增工厂函数并注册进 PRESET_FACTORIES 即可，其余链路（构建/更新/组件）无需改动。
 * （柱线混合无需独立类型：bar/line + seriesOptions 按名覆盖序列类型。）
 */
import type { TChartOption, TChartType } from '../types/chart-option'
import type { TThemeTokens } from '../types/theme'
import { baseGrid, baseItemTooltip, baseLegend, baseTooltip, baseXAxis, baseYAxis } from './preset-atoms'

/** 预设产物：base 为除 series 数据外的完整默认 option；seriesTemplate 为每条序列的默认模板 */
export interface ChartPreset {
  base: TChartOption
  seriesTemplate: Record<string, unknown>
}

/**
 * 柱状图预设
 * @param tokens 主题 token
 */
function barPreset(tokens: TThemeTokens): ChartPreset {
  return {
    base: {
      color: [...tokens.palette],
      grid: baseGrid(),
      legend: baseLegend(tokens, 'bar'),
      tooltip: baseTooltip(tokens, 'shadow'),
      xAxis: [
        baseXAxis(tokens),
      ],
      yAxis: [
        baseYAxis(tokens),
      ],
    },
    seriesTemplate: { type: 'bar', barMaxWidth: 32 },
  }
}

/**
 * 折线图预设
 * @param tokens 主题 token
 */
function linePreset(tokens: TThemeTokens): ChartPreset {
  return {
    base: {
      color: [...tokens.palette],
      grid: baseGrid(),
      legend: baseLegend(tokens, 'line'),
      tooltip: baseTooltip(tokens, 'line'),
      xAxis: [
        baseXAxis(tokens),
      ],
      yAxis: [
        baseYAxis(tokens),
      ],
    },
    seriesTemplate: {
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: true,
    },
  }
}

/**
 * 饼图扩展色板：主题 palette 只有 10 色，扇区超过 10 个时会循环重色。
 * 旧包饼图使用 18 色（前 10 色与 palette 相同），此处补齐其后 8 色；与主题无关（明暗主题下均可辨识）。
 */
const PIE_EXT_PALETTE = [
  '#74E5BF',
  '#54E2E2',
  '#6BDA89',
  '#645FED',
  '#EA93F5',
  '#6AD5F2',
  '#F6BD79',
  '#FA8381',
]

/**
 * 饼图预设：无轴无网格，item 触发 tooltip；radius 留出 legend 与标题空间
 * 标签与引导线颜色取主题 token：echarts 默认继承扇区色，深色主题下会与坐标轴标签色不一致
 * @param tokens 主题 token
 */
function piePreset(tokens: TThemeTokens): ChartPreset {
  return {
    base: {
      // palette + 扩展色板：扇区多于 palette 长度时不再循环重色
      color: [
        ...tokens.palette,
        ...PIE_EXT_PALETTE,
      ],
      legend: baseLegend(tokens, 'pie'),
      tooltip: baseItemTooltip(tokens),
    },
    seriesTemplate: {
      type: 'pie',
      radius: '62%',
      center: ['50%', '52%'],
      label: { color: tokens.seriesLabelColor },
      labelLine: {
        lineStyle: { color: tokens.seriesLabelColor },
      },
    },
  }
}

/**
 * 雷达图预设：radar 组件的 indicator 由数据格式注入
 * @param tokens 主题 token
 */
function radarPreset(tokens: TThemeTokens): ChartPreset {
  return {
    base: {
      color: [...tokens.palette],
      legend: baseLegend(tokens, 'radar'),
      tooltip: baseItemTooltip(tokens),
      radar: {},
    },
    seriesTemplate: { type: 'radar' },
  }
}

/**
 * 热力图预设：visualMap 连续映射提供颜色梯度（min/max 业务可经 config 覆盖）
 * @param tokens 主题 token
 */
function heatmapPreset(tokens: TThemeTokens): ChartPreset {
  return {
    base: {
      color: [...tokens.palette],
      grid: baseGrid(),
      tooltip: baseItemTooltip(tokens),
      xAxis: [
        baseXAxis(tokens),
      ],
      yAxis: [
        baseYAxis(tokens),
      ],
      visualMap: {
        show: false,
        min: 0,
        max: 100,
        type: 'continuous',
        inRange: {
          color: [tokens.palette[1], tokens.palette[0]],
        },
      },
    },
    seriesTemplate: { type: 'heatmap' },
  }
}

/**
 * 矩形树图预设：层级数据直通，留出面包屑与边距
 * @param tokens 主题 token
 */
function treemapPreset(tokens: TThemeTokens): ChartPreset {
  return {
    base: {
      color: [...tokens.palette],
      tooltip: baseItemTooltip(tokens),
    },
    seriesTemplate: {
      type: 'treemap',
      top: 8,
      left: 8,
      right: 8,
      bottom: 8,
    },
  }
}

/** 类型 → 预设工厂映射；新增图表类型在此注册 */
const PRESET_FACTORIES: Record<TChartType, (tokens: TThemeTokens) => ChartPreset> = {
  bar: barPreset,
  line: linePreset,
  pie: piePreset,
  radar: radarPreset,
  heatmap: heatmapPreset,
  treemap: treemapPreset,
}

/**
 * 获取指定类型的预设（每次调用产出全新对象，预设无单例、可被安全合并）
 * @param type 图表类型
 * @param tokens 主题 token
 */
export const getPreset = (type: TChartType, tokens: TThemeTokens): ChartPreset => PRESET_FACTORIES[type](tokens)

/** 是否为本库注册的图表类型（seriesOptions 切换序列类型时据此决定是否套用目标类型预设） */
export function isChartType(type: unknown): type is TChartType {
  return typeof type === 'string' && Object.hasOwn(PRESET_FACTORIES, type)
}
