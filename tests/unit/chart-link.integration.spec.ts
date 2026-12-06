/**
 * 多图联动集成校验（真实 echarts）。
 *
 * 引擎侧「实例归组 + connect」在 chart-engine.spec 中以桩断言；本文件用真实 echarts 确认
 * 分组后动作广播确实生效（数据缩放 / 图例开关），联动的核心承诺不只在文档里成立。
 * echarts 以 SSR 模式初始化（指定宽高、不依赖 canvas），jsdom 下可运行。
 * setup.ts 对 'echarts/core' 做了模块级 mock，这里按需取真实模块。
 */
import type { ECharts } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { DataZoomComponent, GridComponent, LegendComponent } from 'echarts/components'
import { SVGRenderer } from 'echarts/renderers'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

/** 断言所需的 option 切面（联动测试只关心 dataZoom / legend.selected） */
interface LinkedOption {
  dataZoom?: Array<{ start: number, end: number }>
  legend?: Array<{ selected?: Record<string, boolean> }>
}
const getOption = (chart: ECharts) => chart.getOption() as unknown as LinkedOption

// zrender 测量文字宽度时借用 canvas 2d 上下文（SVG 模式下也会用到），jsdom 未实现 getContext，
// 给一个只含 measureText 的最小桩即可（宽度按 0 处理，本文件不断言布局）
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    font: '',
    measureText: () => ({ width: 0 }),
  } as never)
})

afterAll(() => {
  vi.restoreAllMocks()
})

describe('多图联动（真实 echarts connect）', () => {
  it('同组实例：一张图缩放 / 切换图例，另一张同步；分组外的图表不受影响', async () => {
    const echarts = await vi.importActual<typeof import('echarts/core')>('echarts/core')
    echarts.use([
      SVGRenderer,
      GridComponent,
      LegendComponent,
      DataZoomComponent,
      LineChart,
    ])

    const create = (): ECharts => {
      const dom = document.createElement('div')
      document.body.appendChild(dom)
      const chart = echarts.init(dom, undefined, {
        renderer: 'svg',
        ssr: true,
        width: 400,
        height: 300,
      })
      chart.setOption({
        xAxis: {
          type: 'category',
          data: ['a', 'b', 'c', 'd'],
        },
        yAxis: { type: 'value' },
        legend: {},
        dataZoom: [
          { type: 'slider' },
        ],
        series: [
          {
            id: 's',
            name: '销量',
            type: 'line',
            data: [1, 2, 3, 4],
          },
        ],
      })
      return chart
    }

    const linked = create()
    const peer = create()
    const outsider = create()
    linked.group = peer.group = 'trend'
    echarts.connect('trend')

    linked.dispatchAction({
      type: 'dataZoom',
      dataZoomIndex: 0,
      start: 20,
      end: 60,
    })
    expect(getOption(peer).dataZoom?.[0]).toMatchObject({ start: 20, end: 60 })
    expect(getOption(outsider).dataZoom?.[0]).toMatchObject({ start: 0, end: 100 })

    linked.dispatchAction({ type: 'legendToggleSelect', name: '销量' })
    expect(getOption(peer).legend?.[0]?.selected?.['销量']).toBe(false)
    expect(getOption(outsider).legend?.[0]?.selected?.['销量']).toBeUndefined()

    // 后加入分组的图表同样参与（分组按名动态匹配）
    const latecomer = create()
    latecomer.group = 'trend'
    linked.dispatchAction({
      type: 'dataZoom',
      dataZoomIndex: 0,
      start: 40,
      end: 80,
    })
    expect(getOption(latecomer).dataZoom?.[0]).toMatchObject({ start: 40, end: 80 })

    // 退出分组后不再接收广播
    peer.group = ''
    linked.dispatchAction({
      type: 'dataZoom',
      dataZoomIndex: 0,
      start: 10,
      end: 30,
    })
    expect(getOption(peer).dataZoom?.[0]).toMatchObject({ start: 40, end: 80 });

    [linked, peer, outsider, latecomer].forEach(chart => chart.dispose())
    document.body.innerHTML = ''
  })
})
