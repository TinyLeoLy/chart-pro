/**
 * Skill 下载包生成（文档站「AI 辅助开发」页的 <SkillDownload /> 使用）。
 *
 * 把 SKILL.md 打成只含 `<name>/SKILL.md` 一个条目的 zip（STORE 仅存储、不压缩），
 * 解压即得可直接放进 AI 工具 skills 目录的文件夹。
 * - 不引入压缩库：STORE 方式只需拼接固定格式的头尾与 CRC-32，产出的包通用解压工具都能识别；
 * - 目录名取自 SKILL.md frontmatter 的 name（Agent Skills 规范要求目录名与 name 一致），
 *   下载包与文件内容不会脱节；
 * - 只产出字节，不依赖浏览器环境（Blob 与触发下载由组件完成），便于单测。
 */

/** 读取 SKILL.md frontmatter 的 name；缺失时抛错（目录名必须与 name 一致，不能猜测） */
export function readSkillName(source: string): string {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)
  const name = frontmatter && /^name:(.+)$/m.exec(frontmatter[1])
  if (!name) {
    throw new Error('[chartPro] SKILL.md 缺少 frontmatter name，无法生成下载目录名。')
  }
  return name[1].trim()
}

/** CRC-32 查表（IEEE 反射多项式 0xEDB88320） */
const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index
  for (let bit = 0; bit < 8; bit++) {
    value = value & 1
      ? 0xEDB88320 ^ (value >>> 1)
      : value >>> 1
  }
  return value >>> 0
})

function crc32(data: Uint8Array): number {
  let crc = 0xFFFFFFFF
  for (const byte of data) {
    crc = CRC_TABLE[(crc ^ byte) & 0xFF] ^ (crc >>> 8)
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

/**
 * 生成 Skill 下载包
 * @param folder 解压后的目录名（即 frontmatter 的 name）
 * @param source SKILL.md 原文
 * @returns zip 文件字节
 */
export function buildSkillZip(folder: string, source: string): ArrayBuffer {
  const encoder = new TextEncoder()
  const nameBytes = encoder.encode(`${folder}/SKILL.md`)
  const dataBytes = encoder.encode(source)
  const crc = crc32(dataBytes)
  const now = new Date()
  // DOS 时间（本地时间）：时分秒 / 年月日，精度 2 秒、起点 1980 年
  const modTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  const modDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()
  const UTF8_FLAG = 0x0800

  const localOffset = 0
  const dataOffset = 30 + nameBytes.length
  const centralOffset = dataOffset + dataBytes.length
  const endOffset = centralOffset + 46 + nameBytes.length

  const buffer = new ArrayBuffer(endOffset + 22)
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  const put = (offset: number, size: 2 | 4, value: number): void => {
    if (size === 4) {
      view.setUint32(offset, value, true)
    }
    else {
      view.setUint16(offset, value, true)
    }
  }

  // 本地文件头
  put(localOffset, 4, 0x04034B50)
  put(localOffset + 4, 2, 20) // 解压所需版本
  put(localOffset + 6, 2, UTF8_FLAG)
  put(localOffset + 8, 2, 0) // 压缩方式：STORE
  put(localOffset + 10, 2, modTime)
  put(localOffset + 12, 2, modDate)
  put(localOffset + 14, 4, crc)
  put(localOffset + 18, 4, dataBytes.length)
  put(localOffset + 22, 4, dataBytes.length)
  put(localOffset + 26, 2, nameBytes.length)
  put(localOffset + 28, 2, 0) // extra 长度
  bytes.set(nameBytes, localOffset + 30)
  bytes.set(dataBytes, dataOffset)

  // 中央目录
  put(centralOffset, 4, 0x02014B50)
  put(centralOffset + 4, 2, 20) // 制作方版本
  put(centralOffset + 6, 2, 20) // 解压所需版本
  put(centralOffset + 8, 2, UTF8_FLAG)
  put(centralOffset + 10, 2, 0) // 压缩方式：STORE
  put(centralOffset + 12, 2, modTime)
  put(centralOffset + 14, 2, modDate)
  put(centralOffset + 16, 4, crc)
  put(centralOffset + 20, 4, dataBytes.length)
  put(centralOffset + 24, 4, dataBytes.length)
  put(centralOffset + 28, 2, nameBytes.length)
  put(centralOffset + 30, 2, 0) // extra 长度
  put(centralOffset + 32, 2, 0) // 注释长度
  put(centralOffset + 34, 2, 0) // 起始磁盘号
  put(centralOffset + 36, 2, 0) // 内部属性
  put(centralOffset + 38, 4, 0) // 外部属性
  put(centralOffset + 42, 4, localOffset) // 本地文件头偏移
  bytes.set(nameBytes, centralOffset + 46)

  // 中央目录结束记录
  put(endOffset, 4, 0x06054B50)
  put(endOffset + 4, 2, 0) // 当前磁盘号
  put(endOffset + 6, 2, 0) // 中央目录起始磁盘号
  put(endOffset + 8, 2, 1) // 本磁盘条目数
  put(endOffset + 10, 2, 1) // 条目总数
  put(endOffset + 12, 4, 46 + nameBytes.length) // 中央目录大小
  put(endOffset + 16, 4, centralOffset) // 中央目录偏移
  put(endOffset + 20, 2, 0) // 注释长度

  return buffer
}
