/** docs-demos 同步校验：demos.json / examples.md 与实时解析一致、playground 与文档站 demo 单源一致 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildExamplesMd, parseDemos } from '../../scripts/gen-demos.mjs'

const root = resolve(__dirname, '../..')
const JSON_PATH = resolve(root, 'docs/api/demos.json')
const EXAMPLES_PATH = resolve(root, 'docs/guide/examples.md')
const APP_PATH = resolve(root, 'playground/App.vue')

describe('docs-demos 同步校验', () => {
  it('demos.json 与实时解析结果一致（改了 demo 后运行 npm run docs:demos 更新）', () => {
    const parsed = parseDemos()
    const stored = JSON.parse(readFileSync(JSON_PATH, 'utf8')).demos
    expect(stored).toEqual(parsed)
  })

  it('examples.md 与生成模板一致（分组/标题/卡片随 demo 清单同步）', () => {
    expect(readFileSync(EXAMPLES_PATH, 'utf8')).toBe(buildExamplesMd(parseDemos()))
  })

  it('每个 demo 都有一句话描述并被文档页引用', () => {
    for (const demo of parseDemos()) {
      expect(demo.description, `${demo.name} 缺少首行用途注释`).not.toBe('')
      expect(demo.page, `${demo.name} 未被任何文档页引用`).not.toBeNull()
      expect(demo.pageTitle, `${demo.name} 的引用页缺少页面标题`).not.toBeNull()
    }
  })

  it('playground App 引用的 demo 单源指向 docs/demos 且无遗漏', () => {
    const app = readFileSync(APP_PATH, 'utf8')
    const imports = [
      ...app.matchAll(/from '@demos\/([A-Za-z]+)\.vue'/g),
    ].map(m => m[1])
    const allDemoNames = parseDemos().map(d => d.name)
    // App 引用集合与 docs/demos 全集一致：不遗漏、不引用不存在的文件
    expect([...imports].sort()).toEqual([...allDemoNames].sort())
    // 禁止 playground 本地 demo 副本（单源纪律）
    expect(app).not.toMatch(/from '\.\/demos\//)
  })
})
