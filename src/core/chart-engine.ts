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
import * as echarts from 'echarts/core';
import type { ECharts } from 'echarts/core';
import type { TChartOption } from '../types/chart-option';
import type { TThemeTokens } from '../types/theme';
import { getTheme } from '../theme/theme-registry';
import type { TChartState } from '../utils/state-machine';
import { resolveReplaceMerge } from '../utils/update-strategy';
import { ensureEChartsRegistered } from './echarts-setup';
import emptyImage from '../assets/empty.png';

/** 引擎构造参数 */
export interface ChartEngineOptions {
	/** 图表容器（引擎会将其修正为 relative 以承载空态遮罩） */
	el: HTMLElement;
	/** 主题名，默认 light */
	theme?: string;
	/** 空态文案，默认「暂无数据」 */
	emptyText?: string;
	/**
	 * 空态插图：true（默认）用内置插画；string 为业务自定义图片 URL（img.src 直通，支持 http/data URI/相对路径）；
	 * false 不显示插图。运行期可用 setEmptyImage 动态更新。
	 */
	emptyImage?: boolean | string;
	/**
	 * loading 遮罩自定义项：字段与 echarts showLoading 配置同名，在主题默认值之上覆盖。
	 * 运行期可用 setLoadingOption 动态更新
	 */
	loading?: TLoadingOption;
}

/**
 * loading 遮罩可配置项（未指定的字段沿用主题 token 默认值：文案「加载中」、字号 12、spinner 半径 10、线宽 3）
 */
export interface TLoadingOption {
	/** 文案 */
	text?: string;
	/** spinner 颜色 */
	color?: string;
	/** 文字颜色 */
	textColor?: string;
	/** 遮罩背景色 */
	maskColor?: string;
	/** 字号 */
	fontSize?: number;
	/** spinner 半径 */
	spinnerRadius?: number;
	/** spinner 线宽 */
	lineWidth?: number;
}

/** 事件处理器签名（echarts 回调透传） */
export type TChartHandler = (payload: unknown) => void;

/** 空态遮罩的 class 名（样式全部内联，包不依赖外部 CSS 文件） */
const OVERLAY_CLASS = 'chart-pro-empty';
/** 空态插图的 class 名 */
const OVERLAY_IMAGE_CLASS = 'chart-pro-empty__img';
/** 空态文字的 class 名 */
const OVERLAY_TEXT_CLASS = 'chart-pro-empty__text';

/** 依据主题 token + 业务自定义项生成 echarts showLoading 配置（浅覆盖：字段均为扁平值） */
const buildLoadingOption = (tokens: TThemeTokens, custom: TLoadingOption): Record<string, unknown> => ({
	text: '加载中',
	color: tokens.loadingColor,
	textColor: tokens.loadingTextColor,
	maskColor: tokens.loadingMaskColor,
	fontSize: 12,
	showSpinner: true,
	spinnerRadius: 10,
	lineWidth: 3,
	...custom,
});

/** 容器是否具备非零尺寸（init 守卫：为 0 说明布局未稳定或容器隐藏，等待 ResizeObserver 下一帧） */
const hasSize = (el: HTMLElement): boolean => el.clientWidth > 0 && el.clientHeight > 0;

export class ChartEngine {
	private readonly el: HTMLElement;
	private themeName: string;
	private emptyText: string;
	private emptyImage: boolean | string;
	private loadingOption: TLoadingOption = {};
	private chart: ECharts | null = null;
	private prevOption: TChartOption | null = null;
	private pendingOption: TChartOption | null = null;
	private state: TChartState | null = null;
	private overlayEl: HTMLDivElement | null = null;
	private readonly handlers = new Map<string, Set<TChartHandler>>();
	private disposed = false;

	constructor(options: ChartEngineOptions) {
		this.el = options.el;
		this.themeName = options.theme ?? 'light';
		this.emptyText = options.emptyText ?? '暂无数据';
		this.emptyImage = options.emptyImage ?? true;
		this.loadingOption = { ...options.loading };
	}

	/**
	 * 更新 loading 遮罩配置（整体替换，未传的字段回落主题默认值）；loading 进行中即时生效
	 * @param option loading 自定义项
	 */
	setLoadingOption(option: TLoadingOption): void {
		this.loadingOption = { ...option };
		if (this.chart && this.state === 'loading') {
			this.chart.showLoading('default', buildLoadingOption(getTheme(this.themeName), this.loadingOption));
		}
	}

	/** echarts 实例是否已创建 */
	get isInited(): boolean {
		return this.chart !== null;
	}

	/** 引擎是否已销毁 */
	get isDisposed(): boolean {
		return this.disposed;
	}

	/**
	 * 获取原生 echarts 实例（未 init 或已销毁时返回 null）
	 *
	 * 仅用于读取与交互：getDataURL 导图、dispatchAction、getZr、convertToPixel 等。
	 * 请勿在外部调用 setOption —— 会绕过引擎的组件收缩检测（replaceMerge），造成旧序列残留；
	 * 改数据请走 applyOption
	 */
	getChart(): ECharts | null {
		return this.chart;
	}

	/**
	 * 创建 echarts 实例（幂等）：注册模块 → 修正容器定位 → init →
	 * 应用排队中的事件、option 与状态
	 */
	init(): void {
		if (this.disposed || this.chart) return;
		ensureEChartsRegistered();
		// el.style 只能读到内联样式，会漏掉 CSS 类里定义的定位，必须用 getComputedStyle 取最终生效值；
		// echarts 要求容器非 static 定位，否则其内部尺寸辅助元素会撑乱外层布局
		const position = getComputedStyle(this.el).position;
		if (position === 'static' || position === '') {
			this.el.style.position = 'relative';
		}
		this.chart = echarts.init(this.el);
		// echarts.init 会清空容器（zrender Painter 构造 root.innerHTML = ''），
		// 懒 init 前已挂载的空态遮罩随之被移除；此处必须清掉悬空引用，
		// 否则下方状态重放时 mountOverlay 会被幂等守卫挡住，空态永久丢失
		this.overlayEl = null;
		// 注册事件处理器
		this.handlers.forEach((set, event) => {
			set.forEach((handler) => this.chart?.on(event, handler as never));
		});
		//
		if (this.pendingOption) {
			const option = this.pendingOption;
			this.pendingOption = null;
			this.applyOption(option);
		}
		if (this.state) {
			const state = this.state;
			this.state = null;
			this.syncState(state);
		}
	}

	/**
	 * 应用一份完整 option：组件数组收缩时自动 replaceMerge，否则普通合并
	 * @param option buildOption 产出的完整 option
	 */
	applyOption(option: TChartOption): void {
		if (this.disposed) return;
		if (!this.chart) {
			this.pendingOption = option;
			return;
		}
		// 合并模式决策：echarts 普通合并「只增不删」——series 变少、dataZoom 置 null 等收缩场景
		// 下旧组件会残留（旧序列仍渲染、隐藏的 dataZoom 仍在过滤数据），因此仅在检测到组件收缩时
		// 启用 replaceMerge 让 echarts 移除多余组件；未收缩保持普通合并，保留 legend 选中态等
		// 内部状态并避免重建闪烁（series 已带稳定 id，replaceMerge 下同名序列也只更新不重建）
		const replaceMerge = this.prevOption ? resolveReplaceMerge(this.prevOption, option) : undefined;
		this.chart.setOption(option, replaceMerge ? { replaceMerge } : undefined);
		this.prevOption = option;
	}

	/**
	 * 同步图表状态（幂等）：loading 优先，empty 挂遮罩，chart 恢复展示
	 * @param state resolveChartState 的判定结果
	 */
	syncState(state: TChartState): void {
		if (this.disposed || state === this.state) return;
		this.state = state;
		if (state === 'loading') {
			this.chart?.showLoading('default', buildLoadingOption(getTheme(this.themeName), this.loadingOption));
			return;
		}
		this.chart?.hideLoading();
		if (state === 'empty') {
			this.mountOverlay();
		} else {
			this.unmountOverlay();
		}
	}

	/**
	 * 更新空态文案（空态进行中即时生效；只更新文字节点，不影响插图）
	 * @param text 文案
	 */
	setEmptyText(text: string): void {
		this.emptyText = text;
		const textEl = this.overlayEl?.querySelector(`.${OVERLAY_TEXT_CLASS}`);
		if (textEl) textEl.textContent = text;
	}

	/**
	 * 更新空态插图（空态进行中即时生效；同步已挂载遮罩的图片节点，保持「图上文下」顺序）
	 * @param image true 内置插画；string 自定义 URL；false 移除插图
	 */
	setEmptyImage(image: boolean | string): void {
		if (image === this.emptyImage) return;
		this.emptyImage = image;
		if (!this.overlayEl) return;
		const existing = this.overlayEl.querySelector(`.${OVERLAY_IMAGE_CLASS}`);
		if (!image) {
			existing?.remove();
			return;
		}
		const src = typeof image === 'string' ? image : emptyImage;
		if (existing) {
			(existing as HTMLImageElement).src = src;
			return;
		}
		// 原本无插图（emptyImage: false）：按「图上文下」顺序把插图插回文字之前
		this.overlayEl.insertBefore(this.buildOverlayImage(), this.overlayEl.querySelector(`.${OVERLAY_TEXT_CLASS}`));
	}

	/**
	 * 切换主题（遮罩/Loading 即时生效；图表配色由下一次 applyOption 带入）
	 * @param theme 主题名
	 */
	setTheme(theme: string): void {
		if (theme === this.themeName) return;
		this.themeName = theme;
		if (this.overlayEl) this.applyOverlayTheme(this.overlayEl);
	}

	/**
	 * 处理容器尺寸变化：未 init 且容器有尺寸 → init；已 init → resize
	 * 由 ResizeObserver 回调驱动（见 composables/use-chart-resize.ts）
	 */
	handleResize(): void {
		if (this.disposed) return;
		if (!this.chart) {
			if (hasSize(this.el)) this.init();
			return;
		}
		this.chart.resize();
	}

	/**
	 * 订阅 echarts 事件（init 前注册会排队，init 后补绑）
	 * @param event 事件名（如 click / legendselectchanged）
	 * @param handler 回调
	 */
	on(event: string, handler: TChartHandler): void {
		if (!this.handlers.has(event)) {
			this.handlers.set(event, new Set());
		}
		this.handlers.get(event)?.add(handler);
		this.chart?.on(event, handler as never);
	}

	/**
	 * 取消订阅 echarts 事件
	 * @param event 事件名
	 * @param handler 已注册的回调
	 */
	off(event: string, handler: TChartHandler): void {
		this.handlers.get(event)?.delete(handler);
		this.chart?.off(event, handler as never);
	}

	/**
	 * 销毁引擎：移除空态遮罩、销毁 echarts 实例、清空事件注册（幂等）
	 */
	dispose(): void {
		if (this.disposed) return;
		this.disposed = true;
		this.unmountOverlay();
		this.chart?.dispose();
		this.chart = null;
		this.handlers.clear();
	}

	/** 构建空态插图节点（string 为业务自定义图片 URL；boolean 为内置插画），尺寸对齐旧包 .chart-tip-img */
	private buildOverlayImage(): HTMLImageElement {
		const img = document.createElement('img');
		img.className = OVERLAY_IMAGE_CLASS;
		img.src = typeof this.emptyImage === 'string' ? this.emptyImage : emptyImage;
		img.alt = '';
		// 对齐旧包 .chart-tip-img：宽 50% 上限 220px（原插画 400×244）
		Object.assign(img.style, {
			width: '50%',
			maxWidth: '220px',
			display: 'block',
		} satisfies Partial<CSSStyleDeclaration>);
		return img;
	}

	/** 挂载空态遮罩（幂等，内联样式保证包不依赖外部 CSS）：插图 + 文字（视觉对齐旧包） */
	private mountOverlay(): void {
		if (this.overlayEl) return;
		const overlay = document.createElement('div');
		overlay.className = OVERLAY_CLASS;
		this.applyOverlayTheme(overlay);
		if (this.emptyImage) overlay.appendChild(this.buildOverlayImage());
		const text = document.createElement('span');
		text.className = OVERLAY_TEXT_CLASS;
		text.textContent = this.emptyText;
		// 对齐旧包 .chart-tip-text：14px、行高 35px（颜色继承遮罩的主题 token 用色）
		Object.assign(text.style, {
			fontSize: '14px',
			lineHeight: '35px',
		} satisfies Partial<CSSStyleDeclaration>);
		overlay.appendChild(text);
		this.el.appendChild(overlay);
		this.overlayEl = overlay;
	}

	/** 移除空态遮罩 */
	private unmountOverlay(): void {
		if (!this.overlayEl) return;
		this.overlayEl.remove();
		this.overlayEl = null;
	}

	/** 按当前主题为遮罩应用内联样式 */
	private applyOverlayTheme(overlay: HTMLDivElement): void {
		const tokens = getTheme(this.themeName);
		Object.assign(overlay.style, {
			position: 'absolute',
			inset: '0',
			zIndex: '1',
			display: 'flex',
			flexDirection: 'column',
			alignItems: 'center',
			justifyContent: 'center',
			background: tokens.emptyBgColor,
			color: tokens.emptyTextColor,
			fontSize: '14px',
			pointerEvents: 'none',
		} satisfies Partial<CSSStyleDeclaration>);
	}
}

