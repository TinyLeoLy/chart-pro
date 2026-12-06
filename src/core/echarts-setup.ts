import { BarChart, HeatmapChart, LineChart, PieChart, RadarChart, TreemapChart } from 'echarts/charts'
import {
  DatasetComponent,
  DataZoomComponent,
  GraphicComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  RadarComponent,
  TitleComponent,
  TooltipComponent,
  TransformComponent,
  VisualMapComponent,
} from 'echarts/components'
/**
 * echarts 按需注册：本包用到的图表/组件/能力一次性注册，幂等。
 * 与旧 chart 包的 core.ts 职责相同，但改为惰性调用（首次 init 时执行），
 * 避免包 import 即产生副作用，方便宿主项目自行控制注册范围。
 */
import * as echarts from 'echarts/core'
import { LabelLayout, UniversalTransition } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'

/** 是否已完成注册（模块级标记，保证幂等） */
let registered = false

/**
 * 确保 echarts 所需模块已注册（首次调用生效，后续调用直接返回）
 */
export function ensureEChartsRegistered(): void {
  if (registered)
    return
  echarts.use([
    // 图表
    BarChart,
    LineChart,
    PieChart,
    RadarChart,
    HeatmapChart,
    TreemapChart,
    // 组件
    GridComponent,
    TooltipComponent,
    LegendComponent,
    DataZoomComponent,
    TitleComponent,
    MarkPointComponent,
    MarkLineComponent,
    RadarComponent,
    // raw 模式开放了 dataset/encode 渲染路径，visualMap 亦是合法的接管配置项；
    // transform / graphic 用于 dataset.transform 与自定义图形（对齐旧包注册范围）
    DatasetComponent,
    VisualMapComponent,
    TransformComponent,
    GraphicComponent,
    // 能力与渲染器
    LabelLayout,
    UniversalTransition,
    CanvasRenderer,
  ])
  registered = true
}

/**
 * 注册包内未包含的 echarts 模块（如 GaugeChart、FunnelChart、SVGRenderer 等扩展图表/组件）。
 * 内部先完成包内注册再注册业务模块；请在图表首次渲染前调用，之后用 mode="raw" 传原生 option。
 * @param modules echarts 扩展模块数组（echarts.use 的入参）
 */
export function registerECharts(modules: unknown[]): void {
  ensureEChartsRegistered()
  echarts.use(modules as never)
}
