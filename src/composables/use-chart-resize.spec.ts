import { mount } from '@vue/test-utils'
/** useChartResize 行为契约测试：RO 订阅/退订、节流回调、作用域销毁自动清理 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { fireResize, getActiveResizeObservers } from '../../tests/helpers'
import { useChartResize } from './use-chart-resize'

/** 宿主组件：把 el ref 绑到根节点，onResize 由测试注入；tag 可切换以测试元素变化 */
const Host = defineComponent({
  props: {
    onResize: { type: Function, required: true },
    tag: { type: String, default: 'div' },
  },
  setup(props) {
    const el = ref<HTMLElement | null>(null)
    useChartResize(el, props.onResize as () => void, { wait: 100 })
    return () => h(props.tag, { ref: el })
  },
})

describe('useChartResize', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('el 就绪后自动 observe 目标元素', async () => {
    const wrapper = mount(Host, {
      props: {
        onResize: vi.fn(),
      },
    })
    await nextTick() // post-flush watcher 在微任务中执行
    const records = getActiveResizeObservers()
    expect(records.some(record => record.targets.has(wrapper.element))).toBe(true)
    wrapper.unmount()
  })

  it('首帧回调立即执行（leading），窗口内多次变化合并为一次 trailing', async () => {
    const onResize = vi.fn()
    const wrapper = mount(Host, {
      props: { onResize },
    })
    await nextTick()
    fireResize(wrapper.element)
    expect(onResize).toHaveBeenCalledTimes(1)
    fireResize(wrapper.element)
    fireResize(wrapper.element)
    expect(onResize).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(100)
    expect(onResize).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('卸载时自动 disconnect，不再响应回调', async () => {
    const onResize = vi.fn()
    const wrapper = mount(Host, {
      props: { onResize },
    })
    await nextTick()
    wrapper.unmount()
    expect(getActiveResizeObservers()).toHaveLength(0)
    // 卸载后即使残留触发也不应回调
    fireResize(wrapper.element)
    expect(onResize).not.toHaveBeenCalled()
  })

  it('目标元素变化时退订旧元素、复用同一个 observer 订阅新元素', async () => {
    const wrapper = mount(Host, {
      props: {
        onResize: vi.fn(),
        tag: 'div',
      },
    })
    await nextTick()
    expect(getActiveResizeObservers()).toHaveLength(1)
    const oldEl = wrapper.element

    await wrapper.setProps({ tag: 'section' }) // 元素切换：el ref 指向新节点
    const records = getActiveResizeObservers()
    expect(records).toHaveLength(1) // 复用同一 observer，不新建
    expect(records[0].targets.has(oldEl)).toBe(false) // 旧元素已退订
    expect(records[0].targets.has(wrapper.element)).toBe(true) // 新元素已订阅
    wrapper.unmount()
  })
})
