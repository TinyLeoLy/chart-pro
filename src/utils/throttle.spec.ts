/** throttle 纯函数测试：leading 立即执行 + trailing 合并最后一次 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { throttle } from './throttle'

describe('throttle', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('等待期外的首次调用立即执行（leading）', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 200)
    throttled('a')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('a')
  })

  it('等待期内的多次调用合并为一次 trailing 执行，参数取最后一次', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 200)
    throttled('first')
    throttled('second')
    throttled('third')
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(200)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('third')
  })

  it('等待期结束后再次调用恢复立即执行', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 200)
    throttled('a')
    vi.advanceTimersByTime(250)
    throttled('b')
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })
})
