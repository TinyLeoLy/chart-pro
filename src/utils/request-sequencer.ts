/**
 * 请求时序器：解决「快速切换数据源时，慢的旧响应覆盖新数据」的竞态问题。
 * 用法：发起请求前 begin() 取号，响应回来后 isStale(token) 判断是否已被更新的请求取代。
 */

/** 请求时序器实例 */
export interface RequestSequencer {
  /** 发起一次请求并返回其时序号 */
  begin: () => number
  /** 判断该时序号是否已被更新的请求取代（true 表示响应过期、应丢弃） */
  isStale: (token: number) => boolean
}

/**
 * 创建请求时序器
 * @returns 时序器实例（每次 begin 自增，只有最新 token 不过期）
 */
export function createRequestSequencer(): RequestSequencer {
  let latest = 0
  return {
    begin: () => ++latest,
    isStale: (token: number): boolean => token !== latest,
  }
}
