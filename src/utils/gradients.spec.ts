/** gradients 渐变工具测试：生成的 echarts 原生渐变对象（mock 桩记录构造参数） */
import { describe, expect, it } from 'vitest'
import { linearGradient, radialGradient } from './gradients'

describe('linearGradient', () => {
  const stops = [
    { offset: 0, color: '#3370FF' },
    { offset: 1, color: '#3370FF66' },
  ]

  it('默认方向为上→下（[0,0,0,1]），色标原样传递', () => {
    const gradient = linearGradient(stops)
    expect(gradient.type).toBe('linear')
    expect(gradient.x).toBe(0)
    expect(gradient.y).toBe(0)
    expect(gradient.x2).toBe(0)
    expect(gradient.y2).toBe(1)
    expect(gradient.colorStops).toEqual(stops)
  })

  it('自定义方向 [x, y, x2, y2]', () => {
    const gradient = linearGradient(stops, [0, 0, 1, 0])
    expect(gradient.x).toBe(0)
    expect(gradient.y).toBe(0)
    expect(gradient.x2).toBe(1)
    expect(gradient.y2).toBe(0)
    expect(gradient.colorStops).toEqual(stops)
  })

  it('默认入参为空色标数组（不抛错）', () => {
    const gradient = linearGradient()
    expect(gradient.colorStops).toEqual([])
  })
})

describe('radialGradient', () => {
  const stops = [
    { offset: 0, color: '#3370FF' },
  ]

  it('默认圆心 (0,0)、半径 1，色标原样传递', () => {
    const gradient = radialGradient(stops)
    expect(gradient.type).toBe('radial')
    expect(gradient.x).toBe(0)
    expect(gradient.y).toBe(0)
    expect(gradient.r).toBe(1)
    expect(gradient.colorStops).toEqual(stops)
  })

  it('自定义圆心与半径 [x, y, r]', () => {
    const gradient = radialGradient(stops, [0.5, 0.5, 0.8])
    expect(gradient.x).toBe(0.5)
    expect(gradient.y).toBe(0.5)
    expect(gradient.r).toBe(0.8)
  })
})
