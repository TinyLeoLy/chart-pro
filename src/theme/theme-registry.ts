/**
 * 主题注册与获取：内置 light / dark，支持 registerTheme 扩展。
 * 注册入口属于系统边界，对 token 形状做必要校验（非法则拒绝并警告，不让坏主题静默生效）。
 */
import type { TThemeTokens } from '../types/theme'
import dark from './dark'
import light from './light'

const themeMap = new Map<string, TThemeTokens>([
  ['light', light],
  ['dark', dark],
])

/** 主题必填字段清单（以 light 为 schema 基准） */
const REQUIRED_TOKEN_KEYS = Object.keys(light) as Array<keyof TThemeTokens>

/** 开发环境告警（生产静默，行为由回退逻辑兜底） */
function warn(message: string): void {
  if (import.meta.env.DEV) {
    console.warn(`[chartPro] ${message}`)
  }
}

/**
 * 按名称获取主题 token
 * @param name 主题名，默认 light
 * @returns 主题 token；未注册时开发警告并回退 light
 */
export function getTheme(name: string = 'light'): TThemeTokens {
  const tokens = themeMap.get(name)
  if (!tokens) {
    warn(`主题 ${name} 未注册，已回退 light 主题；自定义主题请先 registerTheme 注册。`)
    return light
  }
  return tokens
}

/**
 * 校验主题 token 形状（系统边界校验）
 * @param tokens 待校验 token
 * @returns 错误信息；合法返回 null
 */
function validateTokens(tokens: TThemeTokens): string | null {
  if (!Array.isArray(tokens.palette) || tokens.palette.length === 0) {
    return 'palette 必须为非空字符串数组'
  }
  const missing = REQUIRED_TOKEN_KEYS.filter(key => tokens[key] === undefined)
  if (missing.length > 0) {
    return `缺少必填主题字段: ${missing.join(', ')}`
  }
  return null
}

/**
 * 注册自定义主题
 * @param name 主题名（不可与已有主题重名）
 * @param tokens 主题 token（schema 见 types/theme.ts）
 * @returns 注册成功返回 true；重名或形状非法时拒绝并返回 false
 */
export function registerTheme(name: string, tokens: TThemeTokens): boolean {
  if (themeMap.has(name)) {
    warn(`主题 ${name} 已存在，重复注册被拒绝。`)
    return false
  }
  const error = validateTokens(tokens)
  if (error) {
    warn(`主题 ${name} 注册失败：${error}`)
    return false
  }
  // 存入拷贝，避免外部后续修改 token 影响已注册主题
  themeMap.set(name, {
    ...tokens,
    palette: [...tokens.palette],
  })
  return true
}
