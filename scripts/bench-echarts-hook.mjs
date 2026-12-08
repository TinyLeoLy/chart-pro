/**
 * 模块解析钩子：把 echarts 及其全部子路径映射到计数桩模块。
 * 由 scripts/bench-register.mjs 通过 node --import 注册。
 */
export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'echarts' || specifier.startsWith('echarts/')) {
    return { url: 'chart-pro:echarts-stub', shortCircuit: true }
  }
  return nextResolve(specifier, context)
}

export async function load(url, context, nextLoad) {
  if (url === 'chart-pro:echarts-stub') {
    return { format: 'module', source: await import('node:fs').then(fs => fs.readFileSync(new URL('./bench-echarts-stub.mjs', import.meta.url), 'utf8')), shortCircuit: true }
  }
  return nextLoad(url, context)
}
