/** update-strategy 纯函数测试：组件数组收缩检测 → replaceMerge 决策 */
import { describe, expect, it } from 'vitest'
import { countComponents, resolveReplaceMerge } from './update-strategy'

describe('countComponents', () => {
  it('数组取长度', () => {
    expect(countComponents({
      series: [{}, {}, {}],
    }, 'series')).toBe(3)
  })

  it('单对象按 echarts 归一化规则计为 1', () => {
    expect(countComponents({
      xAxis: { type: 'category' },
    }, 'xAxis')).toBe(1)
  })

  it('null/undefined/缺失 key 均计为 0', () => {
    expect(countComponents({ dataZoom: null }, 'dataZoom')).toBe(0)
    expect(countComponents({ dataZoom: undefined }, 'dataZoom')).toBe(0)
    expect(countComponents({}, 'dataZoom')).toBe(0)
  })
})

describe('resolveReplaceMerge', () => {
  it('无收缩时返回 undefined（走普通合并，保留 legend 选中态等内部状态）', () => {
    const prev = {
      series: [
        { id: 'a' },
      ],
    }
    const next = {
      series: [
        { id: 'a' },
        { id: 'b' },
      ],
    }
    expect(resolveReplaceMerge(prev, next)).toBe(undefined)
  })

  it('series 数量收缩时返回 series（旧 series 残留问题的根治点）', () => {
    const prev = {
      series: [
        { id: 'a' },
        { id: 'b' },
        { id: 'c' },
      ],
    }
    const next = {
      series: [
        { id: 'a' },
      ],
    }
    expect(resolveReplaceMerge(prev, next)).toEqual(['series'])
  })

  it('prev 有而 next 缺失的组件类型也要 replace（组件删除：dataZoom: null 场景）', () => {
    const prev = {
      series: [
        { id: 'a' },
      ],
      dataZoom: [
        { show: true },
      ],
    }
    const next = {
      series: [
        { id: 'a' },
      ],
      dataZoom: null,
    }
    expect(resolveReplaceMerge(prev, next)).toEqual(['dataZoom'])
  })

  it('next 新增 prev 没有的组件类型不触发 replace（普通合并即可创建）', () => {
    const prev = {
      series: [
        { id: 'a' },
      ],
    }
    const next = {
      series: [
        { id: 'a' },
      ],
      visualMap: [{}],
    }
    expect(resolveReplaceMerge(prev, next)).toBe(undefined)
  })

  it('多个类型同时收缩时一并返回', () => {
    const prev = {
      series: [{}, {}],
      yAxis: [{}, {}],
      xAxis: [{}, {}],
    }
    const next = {
      series: [{}],
      yAxis: [{}],
      xAxis: [{}, {}],
    }
    expect(resolveReplaceMerge(prev, next)).toEqual(['series', 'yAxis'])
  })

  it('对象写法与数组写法按归一化数量比较', () => {
    const prev = {
      yAxis: [
        { name: 'a' },
        { name: 'b' },
      ],
    }
    const next = {
      yAxis: { name: 'a' },
    }
    expect(resolveReplaceMerge(prev, next)).toEqual(['yAxis'])
  })
})
