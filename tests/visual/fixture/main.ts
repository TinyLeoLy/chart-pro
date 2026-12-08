import type { ChartData, TChartType } from '../../../src'
/**
 * 视觉回归夹具：按 URL 参数（state / type / theme）渲染单一图表，输出确定性画面。
 *
 * 确定性约定（与 playwright.config.ts / visual.spec.ts 配合）：
 * - 容器固定 600×400，autoFit 关闭（挂载即 init，不等 ResizeObserver）；
 * - config.animation=false 关闭全部入场动画（config 直通，优先级最高）；
 * - loading 态经 showSpinner=false 关闭转圈动画（spinner 由 rAF 驱动，截图参数冻结不了）；
 * - 全部文案 ASCII（图例 / 类目 / 空态 / loading），规避中文字体的跨平台字形差异；
 * - document.fonts.ready + 双 rAF 后置 window.__cpReady=true，Playwright 据此等待渲染完成。
 */
import { createApp, defineComponent, h } from 'vue'
import { ChartPro } from '../../../src'

const WIDTH = 600
const HEIGHT = 400

/** 各图表类型的确定性夹具数据（小体量、固定值、ASCII 名称） */
function fixtureData(type: TChartType): ChartData {
  const x = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
  ]
  if (type === 'pie') {
    return {
      series: [
        {
          name: 'Share',
          data: [
            { name: 'Alpha', value: 120 },
            { name: 'Beta', value: 90 },
            { name: 'Gamma', value: 66 },
            { name: 'Delta', value: 24 },
          ],
        },
      ],
    }
  }
  if (type === 'radar') {
    return {
      indicators: [
        { name: 'D1', max: 100 },
        { name: 'D2', max: 100 },
        { name: 'D3', max: 100 },
        { name: 'D4', max: 100 },
        { name: 'D5', max: 100 },
      ],
      series: [
        {
          name: 'S1',
          values: [88, 66, 74, 92, 58],
        },
        {
          name: 'S2',
          values: [44, 82, 61, 70, 79],
        },
      ],
    }
  }
  if (type === 'heatmap') {
    return {
      x: ['A', 'B', 'C', 'D'],
      y: ['R1', 'R2', 'R3'],
      series: [
        {
          name: 'Hits',
          data: [
            [0, 0, 12],
            [1, 0, 45],
            [2, 0, 78],
            [3, 0, 30],
            [0, 1, 66],
            [1, 1, 25],
            [2, 1, 90],
            [3, 1, 54],
            [0, 2, 38],
            [1, 2, 72],
            [2, 2, 18],
            [3, 2, 84],
          ],
        },
      ],
    }
  }
  if (type === 'treemap') {
    return {
      series: [
        {
          name: 'Tree',
          data: [
            {
              name: 'Alpha',
              value: 60,
              children: [
                { name: 'A1', value: 40 },
                { name: 'A2', value: 20 },
              ],
            },
            { name: 'Beta', value: 35 },
            { name: 'Gamma', value: 25 },
          ],
        },
      ],
    }
  }
  // bar / line 共用类目合同
  return {
    x,
    series: [
      {
        name: 'S1',
        values: [120, 200, 150, 80, 170, 110],
      },
      {
        name: 'S2',
        values: [90, 110, 130, 95, 140, 60],
      },
    ],
  }
}

const params = new URLSearchParams(window.location.search)
const type = (params.get('type') ?? 'line') as TChartType
const theme = params.get('theme') ?? 'light'
const state = params.get('state') ?? 'chart'
// 空态：series 为空即判定为空（形状仍合法，不触发开发期校验警告）
const data: ChartData = state === 'empty'
  ? { x: [], series: [] }
  : fixtureData(type)

const App = defineComponent({
  setup() {
    return () => h('div', { class: 'fixture' }, [
      h('div', {
        'data-testid': 'chart-box',
        'style': { width: `${WIDTH}px`, height: `${HEIGHT}px` },
      }, [
        h(ChartPro, {
          type,
          data,
          theme,
          autoFit: false,
          loading: state === 'loading',
          emptyText: 'No data',
          loadingOption: state === 'loading'
            ? { text: 'Loading', showSpinner: false }
            : {},
          config: {
            animation: false,
            textStyle: { fontFamily: 'Arial, sans-serif' },
          },
        }),
      ]),
    ])
  },
})

createApp(App).mount('#app')

document.fonts.ready.then(() => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const w = window as unknown as { __cpReady: boolean }
      w.__cpReady = true
    })
  })
})
