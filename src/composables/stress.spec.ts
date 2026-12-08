import type { CategoryChartData, ChartData } from '../types/chart-data'
import type { UseChartOptions } from './use-chart'
import { mount } from '@vue/test-utils'
/**
 * 压力不变量测试（区别于行为单测：以极端规模验证核心承诺）。
 *
 * 场景与不变量：
 * 1. applyData 竞态风暴——200 连发、仅最后一个响应被应用，其余 199 个过期全部丢弃
 * 2. 乱序竞态——慢 A / 快 B / 慢 C 任意到达顺序，数据始终等于"最后一个完成的请求"
 * 3. mount/unmount 200 轮——每轮引擎恰好 dispose 一次，卸载后遮罩零残留
 * 4. setTheme 风暴——500 次明暗交替不抛错，数据不受影响
 */
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { fireResize, getChartStubs } from '../../tests/helpers'
import ChartPro from '../components/ChartPro.vue'
import { useChart } from './use-chart'

const dataA: CategoryChartData = {
  x: ['1月', '2月'],
  series: [
    {
      name: '接入',
      values: [10, 20],
    },
  ],
}
const dataB: ChartData = {
  x: ['a', 'b'],
  series: [
    {
      name: '营业额',
      values: [1, 2, 3],
    },
  ],
}

/** 手动控制完成时机的取数任务（配合乱序 resolve 构造竞态） */
function deferred(): { promise: Promise<ChartData>, resolve: (v: ChartData) => void } {
  let resolve!: (v: ChartData) => void
  const promise = new Promise<ChartData>((r) => {
    resolve = r
  })
  return { promise, resolve }
}

/** 清空微任务队列 + 组件更新（applyData 内部为纯微任务时序） */
async function flush(): Promise<void> {
  for (let i = 0; i < 20; i++)
    await Promise.resolve()
  await nextTick()
}

/** 宿主组件：expose useChart 返回值，el ref 绑到根节点（引擎懒初始化依赖它） */
function makeHost(options: UseChartOptions) {
  return defineComponent({
    setup(_, { expose }) {
      const chart = useChart(options)
      expose({ chart })
      return () => h('div', { ref: chart.el })
    },
  })
}

/** 挂载宿主并完成引擎初始化（RO 首帧回调） */
async function mountHost(options: UseChartOptions) {
  const wrapper = mount(makeHost(options))
  await nextTick()
  fireResize((wrapper.vm as unknown as { chart: { el: { value: Element | null } } }).chart.el.value!)
  await nextTick()
  return wrapper
}

describe('applyData 竞态风暴', () => {
  it('200 连发乱序完成：最终数据 = 最后一次发起，过期响应全部丢弃', async () => {
    const wrapper = await mountHost({ type: 'line', initialData: dataA, autoFit: false })
    const chart = (wrapper.vm as unknown as { chart: ReturnType<typeof useChart> }).chart

    const last: ChartData = {
      x: ['最终'],
      series: [
        {
          name: '最新',
          values: [9],
        },
      ],
    }
    const stale: ChartData = {
      x: ['过期'],
      series: [
        {
          name: '过期',
          values: [0],
        },
      ],
    }

    const N = 200
    const defs = Array.from({ length: N }, () => deferred())
    for (let i = 0; i < N; i++)
      chart.applyData(() => defs[i].promise)

    // 全部待决：loading 为 true
    expect(chart.loading.value).toBe(true)

    // 仅最后一个响应先到
    defs[N - 1].resolve(last)
    await flush()
    expect(chart.data.value).toEqual(last)

    // 其余 199 个乱序补齐（全部已过期，必须被丢弃）
    for (let i = N - 2; i >= 0; i--) defs[i].resolve(stale)
    await flush()

    expect(chart.data.value).toEqual(last)
    expect(chart.loading.value).toBe(false)
    wrapper.unmount()
  })

  it('乱序竞态精确断言：慢 A 被快 B 顶掉，再慢的 A 到达也不回退', async () => {
    const wrapper = await mountHost({ type: 'line', initialData: dataA, autoFit: false })
    const chart = (wrapper.vm as unknown as { chart: ReturnType<typeof useChart> }).chart

    const a = deferred()
    const b = deferred()
    chart.applyData(() => a.promise) // token 1：慢
    chart.applyData(() => b.promise) // token 2：快

    b.resolve(dataB) // B 先完成并被应用
    await flush()
    expect(chart.data.value).toEqual(dataB)

    a.resolve(dataA) // A 后到（过期 → 丢弃，数据不回退）
    await flush()
    expect(chart.data.value).toEqual(dataB)
    expect(chart.loading.value).toBe(false)
    wrapper.unmount()
  })
})

describe('mount/unmount 压力循环', () => {
  it('200 轮增删：每实例恰好 dispose 一次，卸载后遮罩零残留', async () => {
    const ROUNDS = 200
    const stubsBefore = getChartStubs().length

    for (let i = 0; i < ROUNDS; i++) {
      try {
        const wrapper = mount(ChartPro, {
          props: { type: 'bar', data: dataA },
        })
        await nextTick()
        fireResize(wrapper.element) // 触发 RO 首帧回调 → 懒初始化
        await nextTick()
        wrapper.unmount()
      }
      catch (err) {
        console.error('[诊断] 失败于第', i, '轮:', (err as Error).message)
        throw err
      }
    }

    const stubs = getChartStubs()
    expect(stubs.length).toBe(stubsBefore + ROUNDS)
    // 每个引擎实例恰好 dispose 一次（无重复销毁、无遗漏）
    for (const stub of stubs)
      expect(stub.dispose).toHaveBeenCalledTimes(1)
    // 卸载后页面上不残留空态遮罩
    expect(document.querySelectorAll('.chart-pro-empty').length).toBe(0)
  })
})

describe('setTheme 风暴', () => {
  it('500 次明暗交替：不抛错，数据不受影响', async () => {
    const wrapper = await mountHost({ type: 'line', initialData: dataA, autoFit: false })
    const chart = (wrapper.vm as unknown as { chart: ReturnType<typeof useChart> }).chart
    fireResize(chart.el.value!)

    const storm = () => {
      for (let i = 0; i < 500; i++) {
        chart.setTheme(i % 2
          ? 'dark'
          : 'light')
      }
    }
    expect(storm).not.toThrow()

    // 风暴后数据契约不受影响：applyData 仍正常工作
    const next: ChartData = {
      x: ['x'],
      series: [
        {
          name: 'n',
          values: [7],
        },
      ],
    }
    await chart.applyData(async () => next)
    expect(chart.data.value).toEqual(next)
    wrapper.unmount()
  })
})
