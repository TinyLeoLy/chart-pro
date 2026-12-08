#!/usr/bin/env node
import { existsSync } from 'node:fs'
import process from 'node:process'
import { JSDOM } from 'jsdom'
/**
 * 性能基准（tinybench）——量化「库侧处理成本」。
 *
 * 范围界定：测的是合同校验、深拷贝、option 构建、setOption 载荷准备这些
 * chart-pro 自己的代码路径；echarts 内部的 setOption 渲染 diff 不在此列
 * （两条更新路径在 echarts 侧成本同级，由 echarts 自身决定）。
 *
 * 运行方式：npm run bench
 * （通过 node --import 注册模块钩子，echarts 全部子路径映射到计数桩；
 *   需要先 npm run build 产出 dist。）
 */
import { Bench } from 'tinybench'

const distEntry = new URL('../dist/index.js', import.meta.url)
if (!existsSync(distEntry)) {
  console.error('[bench] 缺少 dist 产物，请先 npm run build')
  process.exit(1)
}

// jsdom 环境：引擎需要 document / HTMLElement / 容器尺寸守卫
const dom = new JSDOM('<div id="host"></div>')
globalThis.window = dom.window
globalThis.document = dom.window.document
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
globalThis.HTMLElement = dom.window.HTMLElement
globalThis.getComputedStyle = dom.window.getComputedStyle
globalThis.requestAnimationFrame ??= cb => setTimeout(() => cb(Date.now()), 0)
globalThis.cancelAnimationFrame ??= id => clearTimeout(id)
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.defineProperty(dom.window.HTMLElement.prototype, 'clientWidth', {
  get: () => 400,
  configurable: true,
})
Object.defineProperty(dom.window.HTMLElement.prototype, 'clientHeight', {
  get: () => 300,
  configurable: true,
})
// 画布上下文兜底（echarts 桩短路了真实渲染，此兜底只为通过初始化路径）
dom.window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, {
  get: () => () => {},
  set: () => true,
})

// 环境就位后再动态导入库（echarts 子路径已由模块钩子映射为计数桩）
const { ChartEngine } = await import(distEntry.href)
const { buildOption } = await import(new URL('../dist/utils/build-option.js', import.meta.url).href)

/** 构造合同数据：seriesCount 条序列 × points 个点 */
function makeData(seriesCount, points) {
  return {
    x: Array.from({ length: points }, (_, i) => `t${i}`),
    series: Array.from({ length: seriesCount }, (_, s) => ({
      name: `s${s}`,
      values: Array.from({ length: points }, (_, i) => i + s),
    })),
  }
}

const engineEl = document.getElementById('host')
const engine = new ChartEngine({ el: engineEl, theme: 'light' })
engine.init()
engine.syncState('chart')

const data1k = makeData(10, 1000)
const data10k = makeData(10, 10000)
const data100k = makeData(10, 100000)
function buildParams(data) {
  return {
    type: 'line',
    data,
    theme: 'light',
    mode: 'contract',
  }
}
const option10k = buildOption(buildParams(data10k))

const bench = new Bench({ warmupTime: 100, time: 400 })
bench
  .add('buildOption 合同构建 · 1k 点', () => buildOption(buildParams(data1k)))
  .add('buildOption 合同构建 · 10k 点', () => buildOption(buildParams(data10k)))
  .add('buildOption 合同构建 · 100k 点', () => buildOption(buildParams(data100k)))
  .add('引擎端到端更新 · 10k 点（合同构建 + applyOption）', () => engine.applyOption(buildOption(buildParams(data10k))))
  .add('applyOption 载荷直通 · 10k 点（option 预构建）', () => engine.applyOption(option10k))

await bench.run()
console.table(bench.table())
console.log(`\n[bench] 引擎 setOption 调用总数: ${globalThis.__benchSetOptionCalls ?? 0}（echarts 渲染成本不在本基准范围）`)
