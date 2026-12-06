/**
 * 深拷贝与深合并：仅服务于「option 树」这一种数据形状（纯对象/数组/基元/函数）。
 *
 * 合并语义（与旧 chart 包 optionMerge 的关键差异）：
 * - 纯对象递归合并；
 * - 数组【整体替换】而不按索引合并——增删语义完全交给 echarts 的 merge/replaceMerge 处理，
 *   杜绝「自己的合并器追赶 echarts 合并语义」的双层合并器问题；
 * - 函数/null/基元直接覆盖（函数按引用保留，option 中的 formatter 无需也无法克隆）；
 * - source 中值为 undefined 的键跳过；
 * - 永不修改任何入参，产物与入参零引用共享（引擎可安全持有）。
 *
 * deepPatch 提供「快照增量」语义，服务于 useChart 的 setConfig/setSeriesOptions：
 * 与 deepAssign 的差异仅在 null——deepAssign 覆盖为 null（显式删除组件、随 option 下发），
 * deepPatch 则把该键从快照中移除（业务增量调用时「没传 = 保留、null = 删除」）。
 */

/** 判断是否为纯对象（排除数组/函数/null） */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * 深拷贝 option 树：纯对象/数组递归拷贝，基元与函数按原值/引用返回
 * @param value 待拷贝的 option 树
 * @returns 与入参零引用共享的拷贝
 */
export function deepClone<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => deepClone(item)) as unknown as T
  }
  if (isPlainObject(value)) {
    const result: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value)) {
      result[key] = deepClone(val)
    }
    return result as unknown as T
  }
  return value
}

/** 将 source 合并进 target（直接修改 target；调用方需保证两者均为受控拷贝） */
function mergeInto(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined)
      continue
    if (isPlainObject(value) && isPlainObject(target[key])) {
      mergeInto(target[key] as Record<string, unknown>, value)
    }
    else {
      target[key] = value
    }
  }
}

/**
 * 深合并：多个 source 依序覆盖到 target 的拷贝上，后者优先级更高
 * @param target 基础配置（通常为预设）
 * @param sources 依次覆盖的配置片段（通常为数据映射与用户 config）
 * @returns 全新的合并结果，不修改任何入参
 */
export function deepAssign<T>(target: object, ...sources: object[]): T {
  const result = deepClone(target) as Record<string, unknown>
  for (const source of sources) {
    mergeInto(result, deepClone(source) as Record<string, unknown>)
  }
  return result as T
}

/**
 * 将 patch 按「null 删除」语义合并进 target（直接修改 target；调用方需保证两者均为受控拷贝）。
 * 递归逐层落地：patch 子树中的 null 在任何层级都表示删除该键，绝不以 null 值写入快照
 * （避免把 null 冲进预设覆盖链，语义与「没传过这个字段」完全一致）；
 * patch 子树落到目标缺失/非对象的位置时，先落空对象再递归，保证删除语义仍按快照口径执行。
 */
function patchInto(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined)
      continue
    if (value === null) {
      delete target[key]
      continue
    }
    if (isPlainObject(value)) {
      if (!isPlainObject(target[key]))
        target[key] = {}
      patchInto(target[key] as Record<string, unknown>, value)
    }
    else {
      // 数组/函数/基元整体替换（source 已是受控拷贝，直接落引用）
      target[key] = value
    }
  }
}

/**
 * 快照增量合并：把 patch 深合并进 snapshot 的拷贝，patch 中显式为 null 的键从结果中删除
 * @param snapshot 当前快照
 * @param patch 增量片段（null = 删除对应字段；undefined 键跳过）
 * @returns 全新的合并结果，不修改任何入参
 */
export function deepPatch<T extends object>(snapshot: T, patch: object): T {
  const result = deepClone(snapshot) as Record<string, unknown>
  patchInto(result, deepClone(patch) as Record<string, unknown>)
  return result as T
}
