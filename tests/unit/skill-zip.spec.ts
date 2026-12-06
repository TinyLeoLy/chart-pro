import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildSkillZip, readSkillName } from '../../docs/.vitepress/theme/utils/skill-zip'

const root = resolve(__dirname, '../..')
const source = readFileSync(resolve(root, 'skill/SKILL.md'), 'utf8')

/** 按 CRC-32 定义逐位计算（不走查表），作为实现的独立对照 */
function crc32ByDefinition(data: Uint8Array): number {
  let crc = 0xFFFFFFFF
  for (const byte of data) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 1
        ? (crc >>> 1) ^ 0xEDB88320
        : crc >>> 1
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

/** Skill 下载包：frontmatter name → 目录名；zip（单条目 STORE）结构与内容完整性 */
describe('skill-zip', () => {
  it('从 SKILL.md 的 frontmatter 读取 name 作为目录名，且符合 kebab-case 规范', () => {
    const name = readSkillName(source)
    expect(name).toBe('chartpro-chart')
    expect(name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('frontmatter 缺少 name 时抛错，不猜测目录名', () => {
    expect(() => readSkillName('---\ndescription: x\n---\n')).toThrow('缺少 frontmatter name')
    expect(() => readSkillName('# 没有 frontmatter')).toThrow('缺少 frontmatter name')
  })

  it('产出通用解压工具可识别的单条目 zip，内容与 SKILL.md 一致', () => {
    const name = readSkillName(source)
    const buffer = buildSkillZip(name, source)
    const view = new DataView(buffer)
    const bytes = new Uint8Array(buffer)
    const decode = (offset: number, length: number): string =>
      new TextDecoder().decode(bytes.subarray(offset, offset + length))

    // 从尾部按规范解析：结束记录（22 字节）→ 中央目录 → 本地文件头
    const endOffset = buffer.byteLength - 22
    expect(view.getUint32(endOffset, true)).toBe(0x06054B50)
    expect(view.getUint16(endOffset + 10, true)).toBe(1) // 条目总数
    expect(view.getUint16(endOffset + 20, true)).toBe(0) // 无注释
    const centralOffset = view.getUint32(endOffset + 16, true)
    expect(view.getUint32(centralOffset, true)).toBe(0x02014B50)
    expect(view.getUint16(centralOffset + 10, true)).toBe(0) // STORE
    expect(view.getUint32(centralOffset + 42, true)).toBe(0) // 本地文件头位于起点
    const centralName = decode(centralOffset + 46, view.getUint16(centralOffset + 28, true))

    expect(view.getUint32(0, true)).toBe(0x04034B50)
    expect(view.getUint16(6, true) & 0x0800).toBe(0x0800) // UTF-8 文件名标记
    expect(view.getUint16(8, true)).toBe(0) // STORE
    const nameLength = view.getUint16(26, true)
    const size = view.getUint32(18, true)
    expect(size).toBe(view.getUint32(22, true)) // 仅存储：压缩前后大小相等
    const entryName = decode(30, nameLength)
    const content = decode(30 + nameLength, size)

    expect(entryName).toBe('chartpro-chart/SKILL.md')
    expect(centralName).toBe(entryName)
    expect(content).toBe(source)
    expect(view.getUint32(14, true)).toBe(crc32ByDefinition(new TextEncoder().encode(source)))
    expect(view.getUint32(centralOffset + 16, true)).toBe(view.getUint32(14, true))
  })
})
