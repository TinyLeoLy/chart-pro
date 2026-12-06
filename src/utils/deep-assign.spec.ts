/** deep-assign 纯函数测试：合并语义（对象递归/数组整体替换/函数按引用/undefined 跳过） */
import { describe, expect, it } from 'vitest'
import { deepAssign, deepClone, deepPatch } from './deep-assign'

describe('deepClone', () => {
  it('嵌套对象与数组均为深拷贝，修改副本不影响原对象', () => {
    const source = {
      a: {
        b: [
          1,
          2,
          { c: 3 },
        ],
      },
    }
    const copy = deepClone(source);
    (copy.a.b as number[]).push(4);
    (copy.a.b[2] as { c: number }).c = 99
    expect(source).toEqual({
      a: {
        b: [
          1,
          2,
          { c: 3 },
        ],
      },
    })
    expect(copy).toEqual({
      a: {
        b: [
          1,
          2,
          { c: 99 },
          4,
        ],
      },
    })
  })

  it('函数按引用保留（option 中的 formatter 无法也不需要克隆）', () => {
    const fn = () => 'tooltip'
    const copy = deepClone({ formatter: fn })
    expect(copy.formatter).toBe(fn)
  })

  it('基元与 null 直接返回同值', () => {
    expect(deepClone(42)).toBe(42)
    expect(deepClone(null)).toBe(null)
    expect(deepClone('text')).toBe('text')
  })
})

describe('deepAssign', () => {
  it('嵌套纯对象递归合并，返回全新对象且不修改任何入参', () => {
    const target = {
      legend: { top: 8, right: 16 },
      grid: { top: 40 },
    }
    const source = {
      legend: { top: 20 },
    }
    const result = deepAssign<{ legend: { top: number, right: number }, grid: { top: number } }>(
      target,
      source,
    )
    expect(result.legend).toEqual({ top: 20, right: 16 })
    expect(result.grid).toEqual({ top: 40 })
    expect(target.legend.top).toBe(8)
    expect(source.legend.top).toBe(20)
  })

  it('数组整体替换且为拷贝（绝不按索引合并，避免旧包 optionMerge 的数组语义分叉）', () => {
    const target = {
      series: [
        {
          id: 'a',
          data: [1],
        },
        {
          id: 'b',
          data: [2],
        },
      ],
    }
    const source = {
      series: [
        {
          id: 'c',
          data: [3],
        },
      ],
    }
    const result = deepAssign<{ series: Array<{ id: string }> }>(target, source)
    expect(result.series).toEqual([
      {
        id: 'c',
        data: [3],
      },
    ]);
    (source.series[0] as { id: string }).id = 'mutated'
    expect((result.series[0] as { id: string }).id).toBe('c')
  })

  it('函数值按引用替换（config 中携带 formatter 的场景）', () => {
    const fn = () => 'x'
    const result = deepAssign<{ formatter: () => string }>({
      formatter: () => 'old',
    }, { formatter: fn })
    expect(result.formatter).toBe(fn)
  })

  it('null 值正常覆盖（用于显式删除组件：dataZoom: null）', () => {
    const result = deepAssign<{ dataZoom: unknown }>({
      dataZoom: [
        { show: true },
      ],
    }, { dataZoom: null })
    expect(result.dataZoom).toBe(null)
  })

  it('source 中值为 undefined 的键跳过，不覆盖 target 已有值', () => {
    const result = deepAssign<{ grid: { top: number }, legend: { top: number } }>(
      {
        grid: { top: 40 },
        legend: { top: 8 },
      },
      {
        grid: { top: undefined },
        legend: undefined,
      },
    )
    expect(result.grid.top).toBe(40)
    expect(result.legend).toEqual({ top: 8 })
  })

  it('多个 source 依序覆盖，后者优先级更高', () => {
    const result = deepAssign<{ color: string[], top: number }>(
      {
        color: ['#000'],
        top: 1,
      },
      {
        color: ['#111'],
        top: 2,
      },
      { top: 3 },
    )
    expect(result.color).toEqual(['#111'])
    expect(result.top).toBe(3)
  })
})

describe('deepPatch', () => {
  it('增量深合并：未提及的字段保留，嵌套对象逐层合并', () => {
    const snapshot = {
      yAxis: { name: '（万）' },
      grid: { bottom: 50 },
      legend: { top: 8 },
    }
    const result = deepPatch(snapshot, {
      yAxis: { name: '（个）' },
    })
    expect(result.yAxis).toEqual({ name: '（个）' })
    expect(result.grid).toEqual({ bottom: 50 })
    expect(result.legend).toEqual({ top: 8 })
  })

  it('patch 值为 null 时从快照删除该键（顶层与嵌套层级一致）', () => {
    const result = deepPatch(
      {
        dataZoom: [
          { show: true },
        ],
        tooltip: { trigger: 'axis', confine: true },
      },
      {
        dataZoom: null,
        tooltip: { trigger: null },
      },
    )
    expect('dataZoom' in result).toBe(false)
    expect(result.tooltip).toEqual({ confine: true })
  })

  it('patch 子树落到快照缺失/非对象的位置时逐层落地，null 子键不落入结果', () => {
    // 快照缺失该分支：null 子键无物可删，整个子树不应以 null 值落地
    expect(deepPatch<Record<string, unknown>>({}, {
      tooltip: { trigger: null, axis: 'x' },
    })).toEqual({
      tooltip: { axis: 'x' },
    })
    // 快照该位置为基元：替换为 patch 子树
    expect(deepPatch<Record<string, unknown>>({ legend: 'broken' }, {
      legend: { top: 8 },
    })).toEqual({
      legend: { top: 8 },
    })
  })

  it('数组整体替换且为拷贝，快照与 patch 均不被修改', () => {
    const snapshot = {
      dataZoom: [
        { height: 18 },
      ],
    }
    const patch = {
      dataZoom: [
        { height: 24 },
      ],
    }
    const result = deepPatch<typeof snapshot>(snapshot, patch)
    expect(result.dataZoom).toEqual([
      { height: 24 },
    ]);
    (result.dataZoom[0] as { height: number }).height = 99
    expect(snapshot.dataZoom[0].height).toBe(18)
    expect(patch.dataZoom[0].height).toBe(24)
  })

  it('undefined 键跳过，函数值按引用替换', () => {
    const fn = () => 'y'
    const result = deepPatch<{ formatter: unknown, top: number }>(
      {
        formatter: () => 'old',
        top: 1,
      },
      { formatter: fn, top: undefined },
    )
    expect(result.formatter).toBe(fn)
    expect(result.top).toBe(1)
  })
})
