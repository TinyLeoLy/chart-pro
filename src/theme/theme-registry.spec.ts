import type { TThemeTokens } from '../types/theme'
/** theme-registry 测试：主题注册/获取/兜底/重名校验 */
import { describe, expect, it, vi } from 'vitest'
import dark from './dark'
import light from './light'
import { getTheme, registerTheme } from './theme-registry'

function makeTokens(overrides: Partial<TThemeTokens> = {}): TThemeTokens {
  return {
    ...light,
    ...overrides,
  }
}

describe('getTheme', () => {
  it('不传名称时默认返回 light', () => {
    expect(getTheme()).toEqual(light)
  })

  it('按名称返回内置主题', () => {
    expect(getTheme('light')).toEqual(light)
    expect(getTheme('dark')).toEqual(dark)
  })

  it('未注册的主题：开发警告并回退 light（不让图表裸奔）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const tokens = getTheme('not-exists')
    expect(tokens).toEqual(light)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('not-exists'))
    warn.mockRestore()
  })

  it('返回注册后的自定义主题', () => {
    const custom = makeTokens({
      palette: ['#123456'],
    })
    registerTheme('custom-blue', custom)
    expect(getTheme('custom-blue')).toEqual(custom)
  })
})

describe('registerTheme', () => {
  it('重复注册同名主题被拒绝并警告', () => {
    registerTheme('dup', makeTokens())
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(registerTheme('dup', makeTokens({
      palette: ['#fff'],
    }))).toBe(false)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('dup'))
    expect(getTheme('dup').palette).toEqual(light.palette)
    warn.mockRestore()
  })

  it('palette 非数组或为空时拒绝注册并警告', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(registerTheme('bad-palette', makeTokens({ palette: 'no' as unknown as string[] }))).toBe(false)
    expect(registerTheme('empty-palette', makeTokens({ palette: [] }))).toBe(false)
    expect(warn).toHaveBeenCalledTimes(2)
    warn.mockRestore()
  })

  it('缺少必填 token 字段时拒绝注册并警告缺失字段名', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const broken = {
      ...makeTokens(),
    } as Record<string, unknown>
    delete broken.axisLineColor
    expect(registerTheme('broken', broken as unknown as TThemeTokens)).toBe(false)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('axisLineColor'))
    warn.mockRestore()
  })

  it('合法自定义主题注册成功', () => {
    expect(registerTheme('ok-theme', makeTokens({ legendTextColor: '#abc' }))).toBe(true)
    expect(getTheme('ok-theme').legendTextColor).toBe('#abc')
  })
})
