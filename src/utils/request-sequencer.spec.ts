/** request-sequencer 纯函数测试：请求时序控制（过期响应丢弃） */
import { describe, expect, it } from 'vitest'
import { createRequestSequencer } from './request-sequencer'

describe('createRequestSequencer', () => {
  it('单次请求：begin 后 isStale 为 false', () => {
    const seq = createRequestSequencer()
    const token = seq.begin()
    expect(seq.isStale(token)).toBe(false)
  })

  it('连续两次请求：先发起的 token 变为过期（慢响应应被丢弃）', () => {
    const seq = createRequestSequencer()
    const first = seq.begin()
    const second = seq.begin()
    expect(seq.isStale(first)).toBe(true)
    expect(seq.isStale(second)).toBe(false)
  })

  it('不同 sequencer 实例之间互不影响', () => {
    const seqA = createRequestSequencer()
    const seqB = createRequestSequencer()
    const tokenA = seqA.begin()
    seqB.begin()
    seqB.begin()
    expect(seqA.isStale(tokenA)).toBe(false)
  })
})
