/**
 * 图表数据格式：业务与图表库之间唯一的数据接口。
 *
 * 设计原则：合同描述「画一张图所需的最小信息」，与任何后端接口格式无关；
 * 后端数据由业务侧适配函数转换为该合同（见 docs/usage.md）。
 * 每种图表类型一个形状；机械层（合并/收缩检测/三态/seriesOptions/raw）与类型无关。
 */

/**
 * 序列寻址标识 mixin：key 是业务侧声明的稳定标识（建议英文），与展示文案解耦——
 * name（图例/tooltip 展示）可随手改，配置寻址不受影响；未声明 key 时回退 name（向后兼容）。
 * seriesOptions / setSeriesData 寻址与稳定 id 生成统一按 key ?? name 解析。
 */
export interface SeriesKeyMixin {
  /** 可选稳定标识：寻址与 id 生成优先用它，缺省回退 name */
  key?: string
}

/** 单条命名序列；寻址键（key ?? name）在同一图表内需唯一（作为 series 稳定 id 的生成依据） */
export interface ChartSeriesItem extends SeriesKeyMixin {
  name: string
  /** 与 x 轴类目一一对应；null 表示该点缺数/断点 */
  values: Array<number | null>
}

/** 类目型图表（柱状图/折线图）的数据格式 */
export interface CategoryChartData {
  /** x 轴类目 */
  x: string[]
  /** 命名序列集合 */
  series: ChartSeriesItem[]
}

/** 折线图数据（与类目型合同一致；柱线混合 = bar/line + seriesOptions 覆盖序列类型） */
export type LineData = CategoryChartData

/** 柱状图数据（与类目型合同一致） */
export type BarData = CategoryChartData

/** 饼图扇区 */
export interface PieSlice {
  /** 扇区名 */
  name: string
  /** 扇区值；null 按空值处理（tooltip 过滤） */
  value: number | null
}

/** 饼图数据：扇区集合即一条序列的 data（多条序列可做嵌套环） */
export interface PieData {
  series: Array<
    SeriesKeyMixin & {
      name: string
      data: PieSlice[]
    }
  >
}

/** 雷达指标（radar 组件的 indicator） */
export interface RadarIndicator {
  name: string
  /** 该维度最大值（不传由 echarts 按数据自适应） */
  max?: number
}

/** 雷达图数据：indicator 定义维度，每条序列的 values 与指标一一对应 */
export interface RadarData {
  indicators: RadarIndicator[]
  series: Array<
    SeriesKeyMixin & {
      name: string
      values: Array<number | null>
    }
  >
}

/** 热力图数据：x/y 类目 + [x 下标, y 下标, 值] 三元组 */
export interface HeatmapData {
  x: string[]
  y: string[]
  series: Array<
    SeriesKeyMixin & {
      name: string
      data: Array<[number, number, number]>
    }
  >
}

/** 矩形树图节点（层级数据本身即最小形态，直通 echarts） */
export interface TreemapNode {
  name: string
  value?: number
  children?: TreemapNode[]
}

/** 矩形树图数据 */
export interface TreemapData {
  series: Array<
    SeriesKeyMixin & {
      name: string
      data: TreemapNode[]
    }
  >
}

/** 所有图表类型数据格式的联合 */
export type ChartData = CategoryChartData | PieData | RadarData | HeatmapData | TreemapData
