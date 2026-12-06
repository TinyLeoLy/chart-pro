import type { Ref, ShallowRef } from 'vue'
import type { TLoadingOption } from '../core/chart-engine'
import type { ChartData } from '../types/chart-data'
import type {
  TChartConfig,
  TChartMode,
  TChartType,
  TSeriesOptions,
  TSeriesOptionsPatch,
} from '../types/chart-option'
/**
 * useChart：命令式/复杂场景的入口。
 *
 * 与 ChartPro 组件（props 单向）互补：适合需要主动控制取数节奏、
 * 与其他命令式逻辑深度编排的场景。内部同样是单向数据流——
 * data ref / config·seriesOptions 快照 → buildOption → engine.applyOption，业务不接触 option 细节。
 * config/seriesOptions 以快照形式托管：setter 传增量（null = 删除字段），reset 传全量（不传 = 回创建期），
 *
 * 资源回收由作用域托管：组件卸载自动 dispose 引擎与 RO 监听。
 */
import { onScopeDispose, ref, shallowRef, watch, watchEffect } from 'vue'
import { ChartEngine } from '../core/chart-engine'
import { buildOption, resolveSeriesKey } from '../utils/build-option'
import { deepClone, deepPatch } from '../utils/deep-assign'
import { createRequestSequencer } from '../utils/request-sequencer'
import { resolveChartState } from '../utils/state-machine'
import { useChartResize } from './use-chart-resize'

/** useChart 选项 */
export interface UseChartOptions {
  /** 图表类型，默认 line */
  type?: TChartType
  /** 原生 echarts 配置片段（直通合并）；同时作为运行期 setConfig/resetConfig 的初始快照 */
  config?: TChartConfig
  /** 运行模式：contract=数据格式驱动（默认）；raw=专家接管，config 即 option 本体（dataset/encode 场景） */
  mode?: TChartMode
  /** 按序列名注入的原生序列配置（仅 contract 模式生效；键为 initialData/setData 中序列的寻址键 key ?? name）；同时作为运行期 setSeriesOptions/resetSeriesOptions 的初始快照 */
  seriesOptions?: TSeriesOptions
  /** 主题名，默认 light */
  theme?: string
  /** 空态文案，默认「暂无数据」 */
  emptyText?: string
  /** 空态图：true 内置空态图（默认）；string 为自定义图片 URL；false 不显示。运行期可用 setEmptyImage 动态更新 */
  emptyImage?: boolean | string
  /** 是否随容器尺寸自适应（ResizeObserver），默认 true；false 时挂载即 init 且不监听尺寸 */
  autoFit?: boolean
  /** loading 遮罩自定义项（文案/字号/spinner 尺寸与配色），在主题默认值之上覆盖；运行期可用 setLoadingOption 动态更新 */
  loading?: TLoadingOption
  /** 初始数据，默认空数据（图表先呈空态） */
  initialData?: ChartData
  /** 联动分组名：同组图表共享 tooltip / 轴指示器 / 数据缩放 / 图例开关等交互动作；创建期指定 */
  group?: string
}

/** useChart 返回值 */
export interface UseChartReturn {
  /** 绑定到图表容器的 ref */
  el: Ref<HTMLElement | null>
  /** 图表引擎（容器就绪后非空） */
  instance: ShallowRef<ChartEngine | null>
  /** 取数进行中标记（驱动 loading 态） */
  loading: Ref<boolean>
  /** 当前数据（只读语义；更新请使用 setData / setSeriesData / applyData） */
  data: Ref<ChartData>
  /** 整体替换数据（数据格式） */
  setData: (next: ChartData) => void
  /** 按序列寻址键（key ?? name）更新单条序列的 values（类目/雷达型；其他类型请整体 setData） */
  setSeriesData: (name: string, values: Array<number | null>) => void
  /** 取数并应用：内置时序控制，过期响应自动丢弃 */
  applyData: (fetcher: () => Promise<ChartData>) => Promise<void>
  /** 运行期更新 config：增量深合并进快照（未提及的字段保留）；字段显式传 null = 从快照删除（如 dataZoom: null 移除缩放条） */
  setConfig: (patch: TChartConfig) => void
  /** 运行期整体替换 config 快照（传参为完整 config）；不传 = 回滚到创建期 config */
  resetConfig: (config?: TChartConfig) => void
  /** 运行期更新 seriesOptions：按序列寻址键（key ?? name）增量深合并进快照（未提及的序列/字段保留）；键显式传 null = 删除该序列的注入 */
  setSeriesOptions: (patch: TSeriesOptionsPatch) => void
  /** 运行期整体替换 seriesOptions 快照；不传 = 回滚到创建期 seriesOptions */
  resetSeriesOptions: (seriesOptions?: TSeriesOptions) => void
  /** 切换主题：遮罩/Loading 即时生效，图表配色随 option 重建带入（对齐 ChartPro 的 theme props 联动） */
  setTheme: (name: string) => void
  /** 更新空态图：true 内置空态图；string 自定义 URL；false 不显示（空态进行中即时生效） */
  setEmptyImage: (image: boolean | string) => void
  /** 更新 loading 遮罩配置（文案/字号/spinner），loading 进行中即时生效 */
  setLoadingOption: (option: TLoadingOption) => void
  /** 手动同步尺寸（容器尺寸变化但 RO 不可感知的场景，如打印前重排） */
  resize: () => void
}

/**
 * 创建图表（容器 ref 就绪后自动初始化引擎）
 * @param options 图表选项
 * @returns 图表控制句柄
 */
export function useChart(options: UseChartOptions = {}): UseChartReturn {
  const el = ref<HTMLElement | null>(null)
  const instance = shallowRef<ChartEngine | null>(null)
  const loading = ref(false)
  const data = ref<ChartData>(options.initialData ?? { x: [], series: [] })
  // 主题名保存在 ref 中：setTheme 更新它以触发下方 applyOption 副作用重建（配色随 option 带入）
  const themeName = ref(options.theme ?? 'light')
  // config/seriesOptions 快照：创建期入参为初始快照（deepClone 隔离外部引用，业务随手改入参对象不影响快照）。
  // setConfig/setSeriesOptions 按增量合并进快照（null = 删除），resetConfig/resetSeriesOptions 整体替换
  const configSnapshot = ref(deepClone(options.config ?? {}))
  const seriesOptionsSnapshot = ref(deepClone(options.seriesOptions ?? {}))
  const sequencer = createRequestSequencer()

  // 容器就绪 → 创建引擎（容器约定稳定，重建场景由作用域销毁兜底）
  watch(
    el,
    (dom) => {
      if (!dom || instance.value)
        return
      const engine = new ChartEngine({
        el: dom,
        theme: options.theme,
        emptyText: options.emptyText,
        emptyImage: options.emptyImage,
        loading: options.loading,
        group: options.group,
      })
      instance.value = engine
      if (options.autoFit === false)
        engine.init()
    },
    { flush: 'post', immediate: true },
  )

  // autoFit：RO 首帧回调（容器有尺寸）触发懒 init，后续变化触发 resize
  if (options.autoFit !== false) {
    useChartResize(el, () => instance.value?.handleResize())
  }

  // 数据/配置快照/主题 → 完整 option → 应用（单向，任何来源的变化都走同一条链路；
  // mode 为创建期静态注入非响应式；config/seriesOptions 为内部快照，setter 增量合并驱动重建）
  watchEffect(() => {
    const engine = instance.value
    if (!engine)
      return
    engine.applyOption(
      buildOption({
        type: options.type ?? 'line',
        data: data.value,
        config: configSnapshot.value,
        theme: themeName.value,
        mode: options.mode,
        seriesOptions: seriesOptionsSnapshot.value,
      }),
    )
  })

  // loading + 数据 → 三态同步（业务不编排互斥逻辑）
  // raw 模式且未显式传 initialData 时：合同数据（内部空默认值）不作为空态判定依据，
  // loading 之外固定 chart 态，空态由业务自理
  watchEffect(() => {
    const engine = instance.value
    if (!engine)
      return
    if (options.mode === 'raw' && options.initialData === undefined) {
      engine.syncState(loading.value ? 'loading' : 'chart')
      return
    }
    engine.syncState(resolveChartState({ loading: loading.value, data: data.value }))
  })

  // 作用域销毁（组件卸载）自动回收
  onScopeDispose(() => instance.value?.dispose())

  /** 整体替换数据 */
  const setData = (next: ChartData): void => {
    data.value = next
  }

  /** 按序列寻址键（key ?? name）更新单条序列的 values（仅类目/雷达型；其他类型数据载体为 data，请整体 setData） */
  const setSeriesData = (name: string, values: Array<number | null>): void => {
    const target = data.value.series.find(item => resolveSeriesKey(item) === name)
    if (!target) {
      if (import.meta.env.DEV) {
        console.warn(`[chartPro] setSeriesData 未找到标识为 "${name}" 的序列（按 key ?? name 寻址），请检查数据中的序列 key/name。`)
      }
      return
    }
    if (!('values' in target)) {
      if (import.meta.env.DEV) {
        console.warn(
          `[chartPro] 序列 "${name}" 的数据载体为 data（非 values），setSeriesData 不适用，请使用 setData 整体更新。`,
        )
      }
      return
    }
    // 守卫已确认命中序列带 values 字段（类目/雷达型）；联合展开回写 TS 无法按成员归位，此处断言安全
    data.value = {
      ...data.value,
      series: data.value.series.map(item =>
        resolveSeriesKey(item) === name && 'values' in item
          ? { ...item, values }
          : item,
      ),
    } as ChartData
  }

  /** 取数并应用（时序控制：仅最新请求的结果会被应用） */
  const applyData = async (fetcher: () => Promise<ChartData>): Promise<void> => {
    if (options.mode === 'raw') {
      // raw 模式下数据不经过合同（config 即 option 本体），取数与 option 由业务自理
      if (import.meta.env.DEV) {
        console.warn('[chartPro] raw 模式下 applyData 无效：数据不经过合同，请自行管理取数与 option 更新。')
      }
      return
    }
    const token = sequencer.begin()
    loading.value = true
    try {
      const next = await fetcher()
      if (sequencer.isStale(token))
        return
      data.value = next
    }
    finally {
      if (!sequencer.isStale(token)) {
        loading.value = false
      }
    }
  }

  /** 增量合并 config 快照（null = 删除字段；整体替换请用 resetConfig） */
  const setConfig = (patch: TChartConfig): void => {
    configSnapshot.value = deepPatch(configSnapshot.value, patch)
  }

  /** 整体替换 config 快照（不传 = 回滚到创建期 config） */
  const resetConfig = (config?: TChartConfig): void => {
    configSnapshot.value = deepClone(config ?? options.config ?? {})
  }

  /** 增量合并 seriesOptions 快照（按序列名；null = 删除该序列的注入；整体替换请用 resetSeriesOptions） */
  const setSeriesOptions = (patch: TSeriesOptionsPatch): void => {
    seriesOptionsSnapshot.value = deepPatch(seriesOptionsSnapshot.value, patch)
  }

  /** 整体替换 seriesOptions 快照（不传 = 回滚到创建期 seriesOptions） */
  const resetSeriesOptions = (seriesOptions?: TSeriesOptions): void => {
    seriesOptionsSnapshot.value = deepClone(seriesOptions ?? options.seriesOptions ?? {})
  }

  /** 手动同步尺寸 */
  const resize = (): void => {
    instance.value?.handleResize()
  }

  /**
   * 切换主题（遮罩/Loading 即时生效；主题 ref 变化触发 option 重建，图表配色随之更新）
   * @param name 主题名
   */
  const setTheme = (name: string): void => {
    if (name === themeName.value)
      return
    themeName.value = name
    instance.value?.setTheme(name)
  }

  /** 更新空态图（转调引擎，空态进行中即时生效） */
  const setEmptyImage = (image: boolean | string): void => {
    instance.value?.setEmptyImage(image)
  }

  /** 更新 loading 遮罩配置（转调引擎，loading 进行中即时生效） */
  const setLoadingOption = (option: TLoadingOption): void => {
    instance.value?.setLoadingOption(option)
  }

  return {
    el,
    instance,
    loading,
    data,
    setData,
    setSeriesData,
    applyData,
    setConfig,
    resetConfig,
    setSeriesOptions,
    resetSeriesOptions,
    setTheme,
    setEmptyImage,
    setLoadingOption,
    resize,
  }
}
