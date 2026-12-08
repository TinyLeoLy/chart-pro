<!--
ChartPro：声明式图表组件（推荐入口，覆盖绝大多数业务场景）。

设计要点（与 docs/architecture.md 对应）：
- 单向数据流：props(data/seriesOptions/config/theme/loading) → buildOption → engine，业务永远不需要接触 option 内部；
- 配置分层（D8）：数据格式管数据、seriesOptions 管序列级原生字段、config 管整图原生字段、
  mode='raw' 管完全接管（dataset/encode/transform 场景）——数据格式之上全是原生 echarts 字段，零翻译；
- 状态管理：loading > empty > chart 由 resolveChartState 判定，业务不做互斥编排；
- 自适应：autoFit 时由 ResizeObserver 驱动懒 init 与 resize（弹性布局竞态自动修复）；
- 事件透传：CHART_EVENTS 统一订阅并原样 emit；ready 事件暴露引擎作为命令式入口；
- 资源回收：组件卸载自动 dispose（作用域托管，业务无需手动清理）。
-->
<script setup lang="ts">
import type { TActionPayload, TActionTarget, TLoadingOption, TShowTipTarget } from '../core/chart-engine'
import type { ChartData } from '../types/chart-data'
import type {
  TChartConfig,
  TChartEventName,
  TChartMode,
  TChartType,
  TSeriesOptions,
} from '../types/chart-option'
import { onScopeDispose, ref, shallowRef, watch, watchEffect } from 'vue'
import { useChartResize } from '../composables/use-chart-resize'
import { ChartEngine } from '../core/chart-engine'
import { CHART_EVENTS } from '../types/chart-option'
import { buildOption } from '../utils/build-option'
import { resolveChartState } from '../utils/state-machine'
import { validateChartData } from '../utils/validate-chart-data'

/**
 * 组件 props 定义（type 必填；contract 模式下 data 必填，其余均有默认值）。
 * 本段 JSDoc 是文档站 Props 表格的唯一来源（scripts/gen-api.mjs 解析生成 api.json），写注释即写文档。
 */
interface Props {
  /**
  * 图表类型（`'bar' | 'line' | 'pie' | 'radar' | 'heatmap' | 'treemap'`）；
  * 柱线混合用 bar/line + `seriesOptions` 切换序列类型
  */
  type: TChartType
  /**
  * 数据格式（形状随 type 而异）；contract 模式必填（序列 name 需唯一），整体替换赋值即触发重渲染；
  * raw 模式可选（传入仅用于空态判定）
  */
  data?: ChartData
  /**
  * 原生 echarts 配置片段，直通合并、不翻译；字段与 echarts 完全一致，优先级最高；
  * `xAxis`/`yAxis` 按位置与预设合并，显式删除组件用 `null`（如 `dataZoom: null`）
  */
  config?: TChartConfig
  /**
  * 运行模式：`contract`=数据格式驱动（默认）；`raw`=专家接管：跳过数据生成，
  * config 即 option 本体（dataset/encode/transform 场景），预设与主题仍打底
  */
  mode?: TChartMode
  /**
  * 按序列寻址键（key ?? name）注入原生 echarts 序列配置（仅 contract 模式生效），
  * 逐序列合并进生成的序列，如 `{ sales: { stack: 'total', yAxisIndex: 1 } }`；
  * id/name 仍由合同管理；数据项级样式可用 `itemStyle` 回调（`dataIndex` 可用）；
  * `config.series` 整体替换时其注入被覆盖（同时出现为误用，开发期警告）
  */
  seriesOptions?: TSeriesOptions
  /** 主题名：内置 `light`/`dark`，可 `registerTheme` 扩展；切换无需重建实例 */
  theme?: string
  /** 取数进行中标记；`true` 时优先展示 loading 遮罩（三态：loading > empty > chart） */
  loading?: boolean
  /**
  * loading 遮罩自定义项，在主题默认值之上覆盖；字段与 echarts `showLoading` 同名：
  * `text`、`color`、`textColor`、`maskColor`、`fontSize`、`spinnerRadius`、`lineWidth`、
  * `showSpinner`（默认文案「加载中」、字号 12、spinner 半径 10、线宽 3）；响应式更新
  */
  loadingOption?: TLoadingOption
  /** 空态文案 */
  emptyText?: string
  /**
  * 空态图：`true` 内置空态图（默认，内联 SVG 渲染），配色可用 CSS 变量
  * `--chart-pro-empty-color` 覆盖（默认取主题配置的 `emptyTextColor`）；
  * `string` 为自定义图片 URL（`img.src` 直通，支持 http/data URI/相对路径）；`false` 不显示；响应式更新
  */
  emptyImage?: boolean | string
  /** 是否随容器自适应尺寸（ResizeObserver 懒 init）；`false` 时挂载即渲染且不监听容器变化 */
  autoFit?: boolean
  /**
  * 联动分组名：同组图表共享 tooltip / 轴指示器 / 数据缩放 / 图例开关等交互动作
  * （如上下排布的两张时间轴图，悬停任一张另一张同步出现指示线）；运行期切换，置空即退出分组
  */
  group?: string
}

const props = withDefaults(defineProps<Props>(), {
  config: () => ({}),
  mode: 'contract',
  seriesOptions: () => ({}),
  theme: 'light',
  loading: false,
  loadingOption: () => ({}),
  emptyText: '暂无数据',
  emptyImage: true,
  autoFit: true,
})

const emit = defineEmits<{
  (e: 'ready', engine: ChartEngine): void
  (e: TChartEventName, payload: unknown): void
}>()

const rootEl = ref<HTMLElement | null>(null)
const engine = shallowRef<ChartEngine | null>(null)

// 系统边界校验（仅开发期）：contract 模式按图表类型校验数据格式，给出可定位的警告；
// raw 模式下 data 可选且不经合同，跳过校验
watchEffect(() => {
  if (!import.meta.env.DEV || props.mode === 'raw')
    return
  if (!props.data) {
    console.warn('[chartPro] contract 模式必须传入 data props（对应类型的数据格式）。')
    return
  }
  const result = validateChartData(props.data, props.type)
  if (!result.valid) {
    console.warn(`[chartPro] data props 校验失败：${result.reason}`)
  }
})

// 容器就绪 → 创建引擎、订阅透传事件（容器约定稳定，随组件生命周期创建一次）
watch(
  rootEl,
  (el) => {
    if (!el || engine.value)
      return
    const instance = new ChartEngine({
      el,
      theme: props.theme,
      emptyText: props.emptyText,
      emptyImage: props.emptyImage,
      loading: props.loadingOption,
      group: props.group,
    })
    CHART_EVENTS.forEach(event => instance.on(event, payload => emit(event, payload)))
    if (!props.autoFit)
      instance.init()
    engine.value = instance
    emit('ready', instance)
  },
  { flush: 'post', immediate: true },
)

// autoFit：RO 首帧回调（容器有尺寸）触发懒 init，后续容器变化自动 resize
if (props.autoFit) {
  useChartResize(rootEl, () => engine.value?.handleResize())
}

// group → 运行期加入 / 退出联动分组（无需重建实例）
watch(
  () => props.group,
  group => engine.value?.setGroup(group),
)

// 数据/序列配置/配置/主题 → 完整 option → 应用（theme 切换无需重建实例：配色随 option 更新）
watchEffect(() => {
  const instance = engine.value
  // 边界：contract 模式缺 data 时上方校验已警告，跳过渲染避免崩溃应用整树
  if (!instance || (props.mode === 'contract' && !props.data))
    return
  instance.setTheme(props.theme)
  instance.applyOption(
    buildOption({
      type: props.type,
      data: props.data,
      config: props.config,
      theme: props.theme,
      mode: props.mode,
      seriesOptions: props.seriesOptions,
    }),
  )
})

// loading + 数据 → 三态同步（互斥逻辑收敛在引擎内）
watchEffect(() => {
  const instance = engine.value
  if (!instance)
    return
  instance.setEmptyText(props.emptyText)
  instance.setEmptyImage(props.emptyImage)
  // loading 配置变化时同步给引擎（loading 进行中引擎内即时重绘遮罩）
  instance.setLoadingOption(props.loadingOption)
  // raw 模式 data 可选：未传时无空态判定依据，loading 之外固定 chart 态（空态由业务自理）
  if (props.mode === 'raw' && !props.data) {
    instance.syncState(props.loading ? 'loading' : 'chart')
    return
  }
  // contract 模式缺 data：无判定依据（上方校验已警告），保持当前态等待 data
  if (!props.data)
    return
  instance.syncState(resolveChartState({ loading: props.loading, data: props.data }))
})

// 卸载自动回收（引擎销毁 echarts 实例、遮罩与事件；RO 由其自身的作用域清理托管）
onScopeDispose(() => engine.value?.dispose())

/** 获取底层引擎（极端定制场景使用，日常业务不应依赖） */
const getInstance = (): ChartEngine | null => engine.value

/** 手动同步尺寸（autoFit 关闭或容器尺寸被动变化时使用） */
const resize = (): void => engine.value?.handleResize()

/**
 * 派发 echarts 动作（payload 与 echarts dispatchAction 入参一致；图表未初始化时忽略）。
 * 高亮 / 选中 / tooltip 有对应的便捷方法，其余动作（dataZoom、图例切换等）走这里
 */
const dispatchAction = (payload: TActionPayload): void => engine.value?.dispatchAction(payload)

/** 临时高亮数据项：`series` 为序列寻址键（key ?? name），与 hover 同状态，移开后清除 */
const highlight = (target: TActionTarget): void => engine.value?.highlight(target)

/** 取消临时高亮（不传 target 取消全部） */
const downplay = (target: TActionTarget = {}): void => engine.value?.downplay(target)

/** 选中数据项（与 hover 解耦的固定高亮，系列需开 selectedMode） */
const select = (target: TActionTarget): void => engine.value?.select(target)

/** 取消选中（不传 target 取消全部） */
const unselect = (target: TActionTarget = {}): void => engine.value?.unselect(target)

/** 程序化弹出 tooltip（按数据项或容器内像素坐标） */
const showTip = (target: TShowTipTarget): void => engine.value?.showTip(target)

/** 隐藏 tooltip */
const hideTip = (): void => engine.value?.hideTip()

defineExpose({
  getInstance,
  resize,
  dispatchAction,
  highlight,
  downplay,
  select,
  unselect,
  showTip,
  hideTip,
})
</script>

<template>
  <div ref="rootEl" class="chart-pro" :class="`chart-pro--${theme}`" />
</template>

<style scoped>
.chart-pro {
 width: 100%;
 height: 100%;
 min-width: 0;
 min-height: 0;
}
</style>
