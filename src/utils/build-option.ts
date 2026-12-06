/**
 * option 构建器：数据格式 + config + 预设 → 一份完整、合法的 echarts option。
 * 这是全包唯一的数据→配置转换点（单向：业务数据永远不会再从 option 流出）。
 *
 * 配置分层（见 docs/architecture.md D8）：
 * - 数据格式（data）：管"数据是什么"；
 * - seriesOptions：管"每条序列怎么画"——按序列标识（key ?? name）寻址、逐序列合并的原生 echarts 字段；
 * - config：管"整图怎么配"——原生 option 片段直通；
 * - mode='raw'：管"完全接管"——跳过数据生成，config 即 option 本体（预设/主题仍打底）。
 */
import type {
  CategoryChartData,
  ChartData,
  HeatmapData,
  PieData,
  RadarData,
  TreemapData,
} from '../types/chart-data'
import type {
  TChartConfig,
  TChartMode,
  TChartOption,
  TChartType,
  TSeriesOptions,
} from '../types/chart-option'
import type { TThemeTokens } from '../types/theme'
import type { ChartPreset } from './preset'
import { getTheme } from '../theme/theme-registry'
import { deepAssign, deepClone } from './deep-assign'
import { getPreset, isChartType } from './preset'
import { createTooltipFormatter } from './tooltip-formatter'

/** buildOption 入参 */
export interface BuildOptionParams {
  /** 图表类型 */
  type: TChartType
  /** 数据格式；raw 模式忽略（组件/组合式层仅将其用于空态判定） */
  data?: ChartData
  /** 原生 echarts 配置片段，直通合并，优先级最高 */
  config?: TChartConfig
  /** 主题名，默认 light */
  theme?: string
  /** 运行模式，默认 contract */
  mode?: TChartMode
  /** 按序列名注入的原生序列配置（仅 contract 模式生效） */
  seriesOptions?: TSeriesOptions
}

/** 开发环境告警（生产静默） */
function warnDev(message: string): void {
  if (import.meta.env.DEV) {
    console.warn(`[chartPro] ${message}`)
  }
}

/**
 * 依据序列寻址键生成稳定 id：tab 切换/数据更新时同键序列按 id 匹配，
 * echarts 只更新数据而不销毁重建（避免闪烁与状态丢失）
 * @param addr 序列寻址键（key ?? name，见 resolveSeriesKey）
 */
export const toSeriesId = (addr: string): string => `cp-${addr}`

/**
 * 序列寻址键解析：key 优先（展示文案与标识解耦，name 可随手改而配置不受影响），缺省回退 name。
 * seriesOptions / setSeriesData 寻址与 id 生成统一走此口径。
 * @param item 合同序列项
 * @param item.key 稳定寻址标识（可选，缺省回退 name）
 * @param item.name 展示文案（图例 / tooltip）
 */
export const resolveSeriesKey = (item: { key?: string, name: string }): string => item.key ?? item.name

/** 参与「按位置合并」的组件数组字段（config 直通的例外，见 mergeComponentArrays） */
const COMPONENT_ARRAY_KEYS = ['xAxis', 'yAxis'] as const

/** 判断是否为纯对象（与 deep-assign 判定一致：排除数组/函数/null） */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * 组件数组按位置合并：预设项打底、config 项覆盖，config 多出的项直接生效
 * （echarts 单轴简写 yAxis: { name } 与多轴数组 yAxis: [{...}, {...}] 统一走此语义）
 * @param presetItems 预设数组（或上一层归并结果）
 * @param override 覆盖项（对象简写按位置 0 处理）
 * @param inheritSource 预设之外的位置以此为打底（旧包语义：yAxis 的右轴继承首轴预设，
 * 否则右轴无分隔线/标签色，回落 echarts 默认样式）；不传则 config 多出的项原样生效
 */
function mergeComponentArray(presetItems: Array<unknown>, override: unknown, inheritSource?: unknown): Array<unknown> {
  const overrides = Array.isArray(override)
    ? override
    : [override]
  const length = Math.max(presetItems.length, overrides.length)
  const result: Array<unknown> = []
  for (let i = 0; i < length; i++) {
    let base = presetItems[i]
    const patch = overrides[i]
    if (patch === null || patch === undefined) {
      // 该位置无覆盖：保留预设项
      if (base !== undefined)
        result.push(base)
      continue
    }
    if (base === undefined && isPlainObject(inheritSource))
      base = inheritSource
    result.push(isPlainObject(base) && isPlainObject(patch)
      ? deepAssign(base, patch)
      : deepClone(patch ?? base))
  }
  return result
}

/**
 * 组件数组的按位置归并：xAxis/yAxis 以对象（或数组）给出时，各覆盖层（数据部件 → config）
 * 依次在预设同名数组上按位置深合并，而不是整体替换——只改单字段（如加个轴名）不应摧毁预设的
 * axisLabel/splitLine 等默认值，数据部件注入的 x 类目也不应冲掉预设轴样式（回落 echarts 默认主题）。
 * series 除外：它是数据格式的产物，config.series 数组仍为整体替换（文档声明的整体替换语义）。
 * @param presetBase 预设（数组打底）
 * @param layers 覆盖层，按优先级从低到高
 * @returns 归并后的组件数组（未涉及的键不出现；显式置 null 的键为 null，保持「删除组件」语义）
 */
function mergeComponentArrays(presetBase: Record<string, unknown>, layers: TChartConfig[]): TChartConfig {
  const result: TChartConfig = {}
  for (const key of COMPONENT_ARRAY_KEYS) {
    const presetItems = presetBase[key]
    if (!Array.isArray(presetItems))
      continue
    // 继承源始终取未被数据层污染的预设首项（如热力图 y 轴带类目 data，不应带入右轴）
    const inheritSource = key === 'yAxis'
      ? presetItems[0]
      : undefined
    let items: Array<unknown> | null = presetItems
    let merged = false
    for (const layer of layers) {
      const override = layer[key]
      if (override === undefined)
        continue
      // null 是「显式删除组件」语义（replaceMerge），不再参与合并
      if (override === null) {
        merged = true
        items = null
        break
      }
      items = mergeComponentArray(items, override, inheritSource)
      merged = true
    }
    if (merged)
      result[key] = items
  }
  return result
}

/**
 * 将 seriesOptions 按序列寻址键合并进已生成的序列。
 * - 逐序列对象级覆盖（deepAssign 语义：对象递归、数组仍整体替换）；
 * - 寻址键为 data.series[].key ?? name，与生成序列的稳定 id 同源；
 * - id/name/key 由合同生成，注入值中的同名字段被剥离，防止破坏稳定 id 与 replaceMerge 匹配；
 * - 未匹配的键开发期警告并忽略，不改变序列数量（收缩检测不受影响）；
 * - 注入 type 把序列切到另一已注册图表类型时，套用目标类型的序列预设（符号/平滑等），
 *   避免沿用原类型模板、落到 echarts 默认值（如折线默认的空心 emptyCircle）；注入的其他字段仍在预设之上覆盖。
 */
function mergeSeriesOptions(generatedSeries: Array<Record<string, unknown>>, seriesOptions: TSeriesOptions | undefined, tokens: TThemeTokens): Array<Record<string, unknown>> {
  if (!seriesOptions)
    return generatedSeries
  for (const [addr, nativeConf] of Object.entries(seriesOptions)) {
    // 生成序列的 id 即寻址键的同源产物，按 id 命中即「寻址键 === key ?? name」
    const target = generatedSeries.find(item => item.id === toSeriesId(addr))
    if (!target) {
      warnDev(`seriesOptions 中的 "${addr}" 未匹配到任何序列（按 key ?? name 寻址），已忽略。`)
      continue
    }
    // id/name/key 是合同与 replaceMerge 匹配的根基，剥离注入值中的同名字段
    const { id: _ignoredId, name: _ignoredName, key: _ignoredKey, ...rest } = nativeConf
    // 类型切换：目标类型预设打底，合同生成的 id/name/data 原样保留
    if (typeof rest.type === 'string' && rest.type !== target.type && isChartType(rest.type)) {
      const { id, name: seriesName, data } = target
      const switched = {
        ...deepClone(getPreset(rest.type, tokens).seriesTemplate),
        id,
        name: seriesName,
        data,
      }
      Object.keys(target).forEach(key => delete target[key])
      Object.assign(target, switched)
    }
    Object.assign(target, deepAssign(target, rest))
  }
  return generatedSeries
}

/** 数据部件：series 必有，另含类型专属组件字段（xAxis/radar 等） */
type DataPart = { series: Array<Record<string, unknown>> } & Record<string, unknown>

/**
 * 数据部件映射注册表：各类型合同 → echarts 数据部件（series + 类型专属组件字段）。
 * 新增图表类型 = 在 types 注册合同形状 + preset 注册预设 + 此处注册映射，机械层零改动。
 */
const DATA_MAPPERS: Record<
  TChartType,
  (
    data: ChartData,
    preset: ChartPreset,
    tokens: TThemeTokens,
    seriesOptions?: TSeriesOptions,
  ) => DataPart
> = {
  /** 类目型（柱/折线）：x 类目 + values 序列 */
  bar: (data, preset) => {
    const d = data as CategoryChartData
    return {
      xAxis: [
        { data: d.x },
      ],
      series: categorySeries(d.series, preset.seriesTemplate),
    }
  },
  line: (data, preset) => {
    const d = data as CategoryChartData
    return {
      xAxis: [
        { data: d.x },
      ],
      series: categorySeries(d.series, preset.seriesTemplate),
    }
  },
  /** 饼图：扇区集合直通 */
  pie: (data, preset) => {
    const d = data as PieData
    return {
      series: namedDataSeries(d.series, preset.seriesTemplate),
    }
  },
  /**
   * 雷达：indicator 注入 radar 组件；合同序列合并为「单序列 + 多命名数据项」——
   * echarts 雷达的规范形态：逐数据项分配调色板颜色、进图例；多序列各一数据项会让全部多边形同色。
   * tooltip 注入统一工厂 + indicators 行名上下文（雷达的 params.dimensionNames 不透传维度名，
   * 无法走 params 劫持路线），按指标展开为「指标名: 数值」多行；业务自定义 formatter 经 config
   * 合并在后、优先级更高。
   * seriesOptions 按数据项寻址键（key ?? name）注入数据项级字段（如 itemStyle）。
   */
  radar: (data, preset, tokens, seriesOptions) => {
    const d = data as RadarData
    const indicators = deepClone(d.indicators) as Array<{ name: string }>
    const dataItems = d.series.map((item) => {
      const base: Record<string, unknown> = {
        value: [...item.values],
        name: item.name,
      }
      const patch = seriesOptions?.[resolveSeriesKey(item)]
      if (patch) {
        // 数据项的 value/name/key 由合同决定，剥离注入值中的同名字段
        const { id: _i, name: _n, key: _k, ...rest } = patch
        Object.assign(base, deepAssign(base, rest))
      }
      return base
    })
    return {
      radar: { indicator: indicators },
      series: [
        { ...preset.seriesTemplate, data: dataItems },
      ],
      tooltip: {
        formatter: createTooltipFormatter(tokens, { indicators: d.indicators }),
      },
    }
  },
  /** 热力图：x/y 双类目 + 三元组序列（y 轴显式声明类目型，不落到预设的数值轴上） */
  heatmap: (data, preset) => {
    const d = data as HeatmapData
    return {
      xAxis: [
        { data: d.x },
      ],
      yAxis: [
        { type: 'category', data: d.y },
      ],
      series: namedDataSeries(d.series, preset.seriesTemplate),
    }
  },
  /** 矩形树图：层级数据直通 */
  treemap: (data, preset) => {
    const d = data as TreemapData
    return {
      series: namedDataSeries(d.series, preset.seriesTemplate),
    }
  },
}

/** 类目/雷达型序列装配：模板打底 + id/name/data 由数据决定（id 按寻址键 key ?? name 生成） */
function categorySeries(series: Array<{ name: string, key?: string, values: Array<number | null> }>, template: Record<string, unknown>): Array<Record<string, unknown>> {
  return series.map(item => ({
    ...template,
    id: toSeriesId(resolveSeriesKey(item)),
    name: item.name,
    data: [...item.values],
  }))
}

/** 命名数据型序列装配（pie 扇区 / treemap 树 / heatmap 三元组）：data 整体拷贝直通（id 按寻址键生成） */
function namedDataSeries(series: Array<{ name: string, key?: string, data: Array<unknown> }>, template: Record<string, unknown>): Array<Record<string, unknown>> {
  return series.map(item => ({
    ...template,
    id: toSeriesId(resolveSeriesKey(item)),
    name: item.name,
    data: deepClone(item.data),
  }))
}

/**
 * 构建完整 option：预设补全 → 数据映射 → seriesOptions 注入 → config 覆盖（xAxis/yAxis 按位置合并）
 * @param params 构建参数
 * @returns 完整 echarts option（与入参零引用共享）
 */
export function buildOption(params: BuildOptionParams): TChartOption {
  const { type, data, config, theme, mode = 'contract', seriesOptions } = params
  const tokens = getTheme(theme ?? 'light')
  const preset = getPreset(type, tokens)

  // raw 模式：跳过数据格式生成（dataset/encode/transform 场景），config 即 option 本体；
  // 预设与主题仍打底，grid/tooltip/配色等默认体验不失效；xAxis/yAxis 对象简写与 contract
  // 模式同语义（按位置合并进预设）——空简写/局部覆盖不应摧毁轴的虚线分隔线等默认值
  if (mode === 'raw') {
    return deepAssign<TChartOption>(
      deepClone(preset.base),
      config ?? {},
      mergeComponentArrays(preset.base, [config ?? {}]),
    )
  }

  // contract 模式下 config.series（整体替换）与 seriesOptions（按名合并）互斥，同时出现属误用
  // （空对象视为未配置——组件层 props 默认值为 {}，不应误告警）
  const hasSeriesOptions = !!seriesOptions && Object.keys(seriesOptions).length > 0
  if (hasSeriesOptions && config?.series) {
    warnDev(
      '检测到 config.series 与 seriesOptions 同时配置：config.series 会整体替换生成的序列，seriesOptions 的注入将被覆盖，请二选一。',
    )
  }

  // 数据格式 → echarts 数据部件：模板字段打底，id/name/data 由数据决定（contract 模式必填，
  // 组件/组合式层已按模式守卫，此处信任内部类型与类型分发）
  const dataPart = DATA_MAPPERS[type](data as ChartData, preset, tokens, seriesOptions)
  const withSeriesOptions = {
    ...dataPart,
    series: mergeSeriesOptions(dataPart.series, seriesOptions, tokens),
  }

  // 数据部件的组件数组（xAxis/yAxis）与 config 作为两个覆盖层依次在预设上按位置归并：
  // 数组整体替换语义会把预设的轴样式（标签色/轴线色/刻度）冲掉、回落 echarts 默认主题
  return deepAssign<TChartOption>(
    deepClone(preset.base),
    withSeriesOptions,
    config ?? {},
    mergeComponentArrays(preset.base, [withSeriesOptions, config ?? {}]),
  )
}
