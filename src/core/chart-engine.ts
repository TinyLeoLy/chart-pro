import type { ECharts } from 'echarts/core'
import type { TChartOption } from '../types/chart-option'
import type { TThemeTokens } from '../types/theme'
import type { TChartState } from '../utils/state-machine'
/**
 * ChartEngine：与框架无关的图表编排引擎（无 Vue 依赖，可被组件/组合式函数/原生调用共用）。
 *
 * 职责（全部公开方法，无私有状态外泄）：
 * - 懒初始化：容器有尺寸才 init（解决弹性布局下宽高为 0 的竞态），init 前的 option/状态/事件自动排队；
 * - applyOption：组件收缩检测 → replaceMerge / 普通合并（解决增删组件残留与 tab 切换脏数据）；
 * - syncState：loading > empty > chart 三态互斥（loading 遮罩 / 空态遮罩）；
 * - 事件订阅排队与透传；
 * - dispose：一次性销毁 echarts 实例、遮罩与监听。
 */
import * as echarts from 'echarts/core'
import emptySvgMarkup from '../assets/empty.svg?raw'
import { getTheme } from '../theme/theme-registry'
import { toSeriesId } from '../utils/build-option'
import { resolveReplaceMerge } from '../utils/update-strategy'
import { ensureEChartsRegistered } from './echarts-setup'

/** 引擎构造参数 */
export interface ChartEngineOptions {
  /** 图表容器（引擎会将其修正为 relative 以承载空态遮罩） */
  el: HTMLElement
  /** 主题名，默认 light */
  theme?: string
  /** 空态文案，默认「暂无数据」 */
  emptyText?: string
  /**
   * 空态图：true（默认）用内置空态图（内联 SVG 渲染），颜色经 currentColor 跟随
   * CSS 变量 --chart-pro-empty-color（未声明时使用主题配置 emptyTextColor，业务声明即换主题色）；
   * string 为业务自定义图片 URL（img.src 直通，支持 http/data URI/相对路径）；
   * false 不显示插图。运行期可用 setEmptyImage 动态更新。
   */
  emptyImage?: boolean | string
  /**
   * loading 遮罩自定义项：字段与 echarts showLoading 配置同名，在主题默认值之上覆盖。
   * 运行期可用 setLoadingOption 动态更新
   */
  loading?: TLoadingOption
  /**
   * 联动分组名：同组图表共享 tooltip / 轴指示器 / 数据缩放 / 图例开关等交互动作（echarts connect）。
   * 运行期可用 setGroup 切换或退出
   */
  group?: string
}

/**
 * loading 遮罩可配置项（未指定的字段沿用主题 token 默认值：文案「加载中」、字号 12、spinner 半径 10、线宽 3）
 */
export interface TLoadingOption {
  /** 文案 */
  text?: string
  /** spinner 颜色 */
  color?: string
  /** 文字颜色 */
  textColor?: string
  /** 遮罩背景色 */
  maskColor?: string
  /** 字号 */
  fontSize?: number
  /** spinner 半径 */
  spinnerRadius?: number
  /** spinner 线宽 */
  lineWidth?: number
  /** 是否显示转圈动画；`false` 时仅保留遮罩与文字（截图 / 导出等需要静态画面的场景） */
  showSpinner?: boolean
}

/** 事件处理器签名（echarts 回调透传） */
export type TChartHandler = (payload: unknown) => void

/** echarts 动作 payload：`type` 必填，其余字段随动作而定（与 echarts `dispatchAction` 入参一致） */
export interface TActionPayload {
  type: string
  [key: string]: unknown
}

/**
 * 动作目标：按数据项寻址。
 * `series` 为合同序列寻址键（`key ?? name`，与 seriesOptions 同一套寻址），
 * 或改用原生 `seriesIndex` / `seriesId`（raw 模式或 `config.series` 整体替换时序列 id 不由合同管理）；
 * 二者都未传时作用于整个序列
 */
export interface TActionTarget {
  series?: string
  seriesIndex?: number
  seriesId?: string
  /** 数据项下标（基于类目轴的原始顺序，不受 dataZoom 影响） */
  dataIndex?: number
}

/** showTip 目标：数据项寻址同 TActionTarget，或用 `x` / `y`（容器内像素坐标）在任意位置弹出 tooltip */
export interface TShowTipTarget extends TActionTarget {
  x?: number
  y?: number
}

/** 空态遮罩的 class 名（样式全部内联，包不依赖外部 CSS 文件） */
const OVERLAY_CLASS = 'chart-pro-empty'
/** 业务自定义空态图（img）的 class 名 */
const OVERLAY_IMAGE_CLASS = 'chart-pro-empty__img'
/** 内置空态图（内联 SVG）的 class 名 */
const OVERLAY_SVG_CLASS = 'chart-pro-empty__svg'
/** 空态文字的 class 名 */
const OVERLAY_TEXT_CLASS = 'chart-pro-empty__text'

/** 依据主题 token + 业务自定义项生成 echarts showLoading 配置（浅覆盖：字段均为扁平值） */
function buildLoadingOption(tokens: TThemeTokens, custom: TLoadingOption): Record<string, unknown> {
  return {
    text: '加载中',
    color: tokens.loadingColor,
    textColor: tokens.loadingTextColor,
    maskColor: tokens.loadingMaskColor,
    fontSize: 12,
    showSpinner: true,
    spinnerRadius: 10,
    lineWidth: 3,
    ...custom,
  }
}

/** 容器是否具备非零尺寸（init 守卫：为 0 说明布局未稳定或容器隐藏，等待 ResizeObserver 下一帧） */
const hasSize = (el: HTMLElement): boolean => el.clientWidth > 0 && el.clientHeight > 0

export class ChartEngine {
  private readonly el: HTMLElement
  private themeName: string
  private emptyText: string
  private emptyImage: boolean | string
  private loadingOption: TLoadingOption = {}
  private group?: string
  private chart: ECharts | null = null
  private prevOption: TChartOption | null = null
  private pendingOption: TChartOption | null = null
  private state: TChartState | null = null
  private overlayEl: HTMLDivElement | null = null
  private readonly handlers = new Map<string, Set<TChartHandler>>()
  private disposed = false

  constructor(options: ChartEngineOptions) {
    this.el = options.el
    this.themeName = options.theme ?? 'light'
    this.emptyText = options.emptyText ?? '暂无数据'
    this.emptyImage = options.emptyImage ?? true
    this.loadingOption = { ...options.loading }
    this.group = options.group
  }

  /**
   * 更新 loading 遮罩配置（整体替换，未传的字段回落主题默认值）；loading 进行中即时生效
   * @param option loading 自定义项
   */
  setLoadingOption(option: TLoadingOption): void {
    this.loadingOption = { ...option }
    if (this.chart && this.state === 'loading') {
      this.chart.showLoading('default', buildLoadingOption(getTheme(this.themeName), this.loadingOption))
    }
  }

  /** echarts 实例是否已创建 */
  get isInited(): boolean {
    return this.chart !== null
  }

  /** 引擎是否已销毁 */
  get isDisposed(): boolean {
    return this.disposed
  }

  /**
   * 获取原生 echarts 实例（未 init 或已销毁时返回 null）
   *
   * 仅用于读取与交互：getDataURL 导图、dispatchAction、getZr、convertToPixel 等。
   * 请勿在外部调用 setOption —— 会绕过引擎的组件收缩检测（replaceMerge），造成旧序列残留；
   * 改数据请走 applyOption
   */
  getChart(): ECharts | null {
    return this.chart
  }

  /**
   * 派发 echarts 动作（payload 与 echarts `dispatchAction` 入参一致）。
   * 未 init 或已销毁时忽略——懒初始化期间调用不会报错，也不会排队补发
   * @param payload 动作 payload，如 `{ type: 'dataZoom', start: 0, end: 50 }`
   * @param options echarts 派发选项（如 `{ silent: true }` 不触发事件）
   */
  dispatchAction(payload: TActionPayload, options?: Parameters<ECharts['dispatchAction']>[1]): void {
    if (this.disposed || !this.chart)
      return
    this.chart.dispatchAction(payload as never, options)
  }

  /**
   * 临时高亮数据项（echarts emphasis 状态）：与鼠标 hover 是同一个状态，
   * hover 移开时会被 downplay 清掉；需要与 hover 解耦的固定高亮用 select
   * @param target 高亮目标
   */
  highlight(target: TActionTarget): void {
    this.dispatchAction({
      type: 'highlight',
      ...this.resolveTarget(target),
    })
  }

  /** 取消 highlight 的临时高亮（不传 target 时取消全部） */
  downplay(target: TActionTarget = {}): void {
    this.dispatchAction({
      type: 'downplay',
      ...this.resolveTarget(target),
    })
  }

  /**
   * 选中数据项（echarts select 状态）：与 hover 解耦，选中后保持到 unselect；
   * 系列需开启 `selectedMode`，选中样式配在 `select.itemStyle`
   * @param target 选中目标
   */
  select(target: TActionTarget): void {
    this.dispatchAction({
      type: 'select',
      ...this.resolveTarget(target),
    })
  }

  /** 取消数据项的选中状态（不传 target 时取消全部） */
  unselect(target: TActionTarget = {}): void {
    this.dispatchAction({
      type: 'unselect',
      ...this.resolveTarget(target),
    })
  }

  /**
   * 程序化弹出 tooltip：按数据项寻址时显示该数据项的 tooltip；
   * 只传 `x` / `y` 时在该像素位置触发（等价于鼠标停在该点）
   * @param target tooltip 目标
   */
  showTip(target: TShowTipTarget): void {
    this.dispatchAction({
      type: 'showTip',
      ...this.resolveTarget(target),
    })
  }

  /** 隐藏 tooltip */
  hideTip(): void {
    this.dispatchAction({ type: 'hideTip' })
  }

  /**
   * 把合同寻址键换算为 echarts 认的序列定位。
   * showTip 按数据项定位只认 seriesIndex，所以优先从上一次应用的 option 里查下标；
   * 查不到（raw 模式等序列 id 不由合同管理）时退回 seriesId 交给 echarts 匹配
   */
  private resolveTarget(target: TShowTipTarget): Omit<TShowTipTarget, 'series'> {
    const { series, ...rest } = target
    if (series === undefined)
      return rest
    const id = toSeriesId(series)
    const seriesList = Array.isArray(this.prevOption?.series)
      ? this.prevOption.series
      : []
    const seriesIndex = (seriesList as Array<{ id?: string }>).findIndex(item => item.id === id)
    return seriesIndex >= 0
      ? { ...rest, seriesIndex }
      : { ...rest, seriesId: id }
  }

  /**
   * 创建 echarts 实例（幂等）：注册模块 → 修正容器定位 → init →
   * 应用排队中的事件、option 与状态
   */
  init(): void {
    if (this.disposed || this.chart)
      return
    ensureEChartsRegistered()
    // el.style 只能读到内联样式，会漏掉 CSS 类里定义的定位，必须用 getComputedStyle 取最终生效值；
    // echarts 要求容器非 static 定位，否则其内部尺寸辅助元素会撑乱外层布局
    const position = getComputedStyle(this.el).position
    if (position === 'static' || position === '') {
      this.el.style.position = 'relative'
    }
    this.chart = echarts.init(this.el)
    if (this.group)
      this.joinGroup(this.group)
    // echarts.init 会清空容器（zrender Painter 构造 root.innerHTML = ''），
    // 懒 init 前已挂载的空态遮罩随之被移除；此处必须清掉悬空引用，
    // 否则下方状态重放时 mountOverlay 会被幂等守卫挡住，空态永久丢失
    this.overlayEl = null
    // 注册事件处理器
    this.handlers.forEach((set, event) => {
      set.forEach(handler => this.chart?.on(event, handler as never))
    })
    //
    if (this.pendingOption) {
      const option = this.pendingOption
      this.pendingOption = null
      this.applyOption(option)
    }
    if (this.state) {
      const state = this.state
      this.state = null
      this.syncState(state)
    }
  }

  /**
   * 应用一份完整 option：组件数组收缩时自动 replaceMerge，否则普通合并
   * @param option buildOption 产出的完整 option
   */
  applyOption(option: TChartOption): void {
    if (this.disposed)
      return
    if (!this.chart) {
      this.pendingOption = option
      return
    }
    // 合并模式决策：echarts 普通合并「只增不删」——series 变少、dataZoom 置 null 等收缩场景
    // 下旧组件会残留（旧序列仍渲染、隐藏的 dataZoom 仍在过滤数据），因此仅在检测到组件收缩时
    // 启用 replaceMerge 让 echarts 移除多余组件；未收缩保持普通合并，保留 legend 选中态等
    // 内部状态并避免重建闪烁（series 已带稳定 id，replaceMerge 下同名序列也只更新不重建）
    const replaceMerge = this.prevOption
      ? resolveReplaceMerge(this.prevOption, option)
      : undefined
    this.chart.setOption(option, replaceMerge
      ? { replaceMerge }
      : undefined)
    this.prevOption = option
  }

  /**
   * 同步图表状态（幂等）：loading 优先，empty 挂遮罩，chart 恢复展示
   * @param state resolveChartState 的判定结果
   */
  syncState(state: TChartState): void {
    if (this.disposed || state === this.state)
      return
    this.state = state
    if (state === 'loading') {
      this.chart?.showLoading('default', buildLoadingOption(getTheme(this.themeName), this.loadingOption))
      return
    }
    this.chart?.hideLoading()
    if (state === 'empty') {
      this.mountOverlay()
    }
    else {
      this.unmountOverlay()
    }
  }

  /**
   * 更新空态文案（空态进行中即时生效；只更新文字节点，不影响插图）
   * @param text 文案
   */
  setEmptyText(text: string): void {
    this.emptyText = text
    const textEl = this.overlayEl?.querySelector(`.${OVERLAY_TEXT_CLASS}`)
    if (textEl)
      textEl.textContent = text
  }

  /**
   * 更新空态图（空态进行中即时生效；同步已挂载遮罩的插图节点，保持「图上文下」顺序）
   * @param image true 内置空态图；string 自定义 URL；false 移除插图
   */
  setEmptyImage(image: boolean | string): void {
    if (image === this.emptyImage)
      return
    this.emptyImage = image
    if (!this.overlayEl)
      return
    const existingImg = this.overlayEl.querySelector(`.${OVERLAY_IMAGE_CLASS}`)
    const existingSvg = this.overlayEl.querySelector(`.${OVERLAY_SVG_CLASS}`)
    if (!image) {
      existingImg?.remove()
      existingSvg?.remove()
      return
    }
    // 内置 ↔ 自定义的渲染形态不同（内联 SVG / img），互切需替换节点；自定义 → 自定义仅换 src
    if (typeof image === 'string' && existingImg) {
      existingImg.setAttribute('src', image)
      return
    }
    if (image === true && existingSvg)
      return
    // 原本无插图（emptyImage: false）或形态互切：移除旧节点，按「图上文下」顺序插回文字之前
    existingImg?.remove()
    existingSvg?.remove()
    this.overlayEl.insertBefore(this.buildOverlayNode(), this.overlayEl.querySelector(`.${OVERLAY_TEXT_CLASS}`))
  }

  /**
   * 切换主题（遮罩/Loading 即时生效；图表配色由下一次 applyOption 带入）
   * @param theme 主题名
   */
  setTheme(theme: string): void {
    if (theme === this.themeName)
      return
    this.themeName = theme
    if (this.overlayEl)
      this.applyOverlayTheme(this.overlayEl)
  }

  /**
   * 切换联动分组：同组图表共享 tooltip / 轴指示器 / 数据缩放 / 图例开关等交互动作；
   * 传空值退出分组。分组按名动态匹配，先加入的图表无需感知后加入的图表。
   * init 前调用只记录分组，init 时自动加入
   * @param group 分组名
   */
  setGroup(group?: string): void {
    if (group === this.group)
      return
    if (this.chart)
      this.chart.group = group ?? ''
    this.group = group
    if (group && this.chart)
      echarts.connect(group)
  }

  /** 创建实例后加入联动分组（echarts 以 chart.group 归组，connect 标记该分组开启联动） */
  private joinGroup(group: string): void {
    this.chart!.group = group
    echarts.connect(group)
  }

  /**
   * 处理容器尺寸变化：未 init 且容器有尺寸 → init；已 init → resize
   * 由 ResizeObserver 回调驱动（见 composables/use-chart-resize.ts）
   */
  handleResize(): void {
    if (this.disposed)
      return
    if (!this.chart) {
      if (hasSize(this.el))
        this.init()
      return
    }
    this.chart.resize()
  }

  /**
   * 订阅 echarts 事件（init 前注册会排队，init 后补绑）
   * @param event 事件名（如 click / legendselectchanged）
   * @param handler 回调
   */
  on(event: string, handler: TChartHandler): void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set())
    }
    this.handlers.get(event)?.add(handler)
    this.chart?.on(event, handler as never)
  }

  /**
   * 取消订阅 echarts 事件
   * @param event 事件名
   * @param handler 已注册的回调
   */
  off(event: string, handler: TChartHandler): void {
    this.handlers.get(event)?.delete(handler)
    this.chart?.off(event, handler as never)
  }

  /**
   * 销毁引擎：移除空态遮罩、销毁 echarts 实例、清空事件注册（幂等）
   */
  dispose(): void {
    if (this.disposed)
      return
    this.disposed = true
    this.unmountOverlay()
    this.chart?.dispose()
    this.chart = null
    this.handlers.clear()
  }

  /**
   * 构建空态图节点（boolean 内置空态图 → 内联 SVG，currentColor 跟随遮罩文字色；
   * string 为业务自定义图片 URL → img），尺寸对齐旧包 .chart-tip-img
   */
  private buildOverlayNode(): HTMLElement {
    if (typeof this.emptyImage === 'string') {
      const img = document.createElement('img')
      img.className = OVERLAY_IMAGE_CLASS
      img.src = this.emptyImage
      img.alt = ''
      // 对齐旧包 .chart-tip-img：宽 50% 上限 220px（原插图 400×244）
      Object.assign(img.style, {
        width: '50%',
        maxWidth: '220px',
        display: 'block',
      } satisfies Partial<CSSStyleDeclaration>)
      return img
    }
    const box = document.createElement('span')
    box.className = OVERLAY_SVG_CLASS
    // 折叠标签间空白并去首尾：SVG 源码的格式化空白会以文本节点混入遮罩 textContent
    box.innerHTML = emptySvgMarkup.replace(/>\s+</g, '><').trim()
    Object.assign(box.style, {
      width: '50%',
      maxWidth: '220px',
      display: 'block',
    } satisfies Partial<CSSStyleDeclaration>)
    return box
  }

  /** 挂载空态遮罩（幂等，内联样式保证包不依赖外部 CSS）：插图 + 文字（视觉对齐旧包） */
  private mountOverlay(): void {
    if (this.overlayEl)
      return
    const overlay = document.createElement('div')
    overlay.className = OVERLAY_CLASS
    this.applyOverlayTheme(overlay)
    if (this.emptyImage)
      overlay.appendChild(this.buildOverlayNode())
    const text = document.createElement('span')
    text.className = OVERLAY_TEXT_CLASS
    text.textContent = this.emptyText
    // 对齐旧包 .chart-tip-text：14px、行高 35px（颜色继承遮罩的主题 token 用色）
    Object.assign(text.style, {
      fontSize: '14px',
      lineHeight: '35px',
    } satisfies Partial<CSSStyleDeclaration>)
    overlay.appendChild(text)
    this.el.appendChild(overlay)
    this.overlayEl = overlay
  }

  /** 移除空态遮罩 */
  private unmountOverlay(): void {
    if (!this.overlayEl)
      return
    this.overlayEl.remove()
    this.overlayEl = null
  }

  /**
   * 按当前主题为遮罩应用内联样式。
   * 文字与空态图颜色走 CSS 变量钩子 --chart-pro-empty-color：业务在任意祖先
   * （如 :root）声明该变量即可换成主题色，未声明时使用主题配置 emptyTextColor。
   * 用变量而非直接写配置值，是为了让业务样式表能覆盖内联样式（内联 color 会赢过类规则）。
   */
  private applyOverlayTheme(overlay: HTMLDivElement): void {
    const tokens = getTheme(this.themeName)
    Object.assign(overlay.style, {
      position: 'absolute',
      inset: '0',
      zIndex: '1',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: tokens.emptyBgColor,
      color: `var(--chart-pro-empty-color, ${tokens.emptyTextColor})`,
      fontSize: '14px',
      pointerEvents: 'none',
    } satisfies Partial<CSSStyleDeclaration>)
  }
}
