/**
 * 文档 API 表同步校验（docs-plan.md P2「CI 同步校验」的落地形态）。
 *
 * 比对 docs/api/chart-pro.json 与 ChartPro.vue 的实时解析结果（同一套解析逻辑，
 * import 自 scripts/gen-api.mjs）：改了 Props/JSDoc/默认值但忘跑 `npm run docs:api`
 * 时，本测试失败并提示重新生成——`npm test` 即校验，防止文档表格漂移。
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseChartProProps } from '../../scripts/gen-api.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const apiJson = JSON.parse(readFileSync(resolve(root, 'docs/api/chart-pro.json'), 'utf8'))

describe('docs api.json 同步校验', () => {
  it('api.json 与 ChartPro.vue 的 props 定义保持同步', () => {
    const live = parseChartProProps()
    expect(
      apiJson.props,
      'api.json 与源码不同步：请运行 npm run docs:api 重新生成后提交',
    ).toEqual(live)
  })

  it('api.json 的组件来源信息正确', () => {
    expect(apiJson.component).toBe('ChartPro')
    expect(apiJson.source).toBe('src/components/ChartPro.vue')
  })

  it('每个 prop 的 JSDoc 说明非空（JSDoc 即文档来源）', () => {
    for (const prop of apiJson.props) {
      expect(prop.description.length, `prop「${prop.name}」缺少 JSDoc 说明`).toBeGreaterThan(0)
    }
  })
})
