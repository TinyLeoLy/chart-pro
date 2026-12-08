/**
 * echarts 桩模块（性能基准专用）：
 * 只提供「库侧处理成本」所需的计数行为，echarts 渲染完全短路。
 * 导出面覆盖 echarts-setup 的全部具名导入（缺失会让 ESM 实例化直接报错）。
 * globalThis.__benchSetOptionCalls 记录 setOption 次数，供基准报告引用。
 */
const chart = {
  setOption() {
    globalThis.__benchSetOptionCalls = (globalThis.__benchSetOptionCalls ?? 0) + 1
  },
  showLoading() {},
  hideLoading() {},
  resize() {},
  dispose() {},
  on() {},
  off() {},
  dispatchAction() {},
  getZr() {
    return {}
  },
  getOption() {
    return {}
  },
}

export function init() {
  return chart
}
export function use() {}

export const BarChart = {}
export const HeatmapChart = {}
export const LineChart = {}
export const PieChart = {}
export const RadarChart = {}
export const TreemapChart = {}
export const DatasetComponent = {}
export const DataZoomComponent = {}
export const GraphicComponent = {}
export const GridComponent = {}
export const LegendComponent = {}
export const MarkLineComponent = {}
export const MarkPointComponent = {}
export const RadarComponent = {}
export const TitleComponent = {}
export const TooltipComponent = {}
export const TransformComponent = {}
export const VisualMapComponent = {}
export const LabelLayout = {}
export const UniversalTransition = {}
export const CanvasRenderer = {}
export const SVGRenderer = {}

/** 渐变工厂桩：可构造（buildOption 预设的渐变色会用） */
export const graphic = {
  LinearGradient: class LinearGradient {
    constructor(x, y, x2, y2, colorStops) {
      this.type = 'linear'
      this.x = x
      this.y = y
      this.x2 = x2
      this.y2 = y2
      this.colorStops = colorStops
    }
  },
  RadialGradient: class RadialGradient {
    constructor(x, y, r, colorStops) {
      this.type = 'radial'
      this.x = x
      this.y = y
      this.r = r
      this.colorStops = colorStops
    }
  },
  extendShape: () => ({}),
  registerShape: () => {},
}

export default chart
