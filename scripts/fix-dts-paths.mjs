#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
/**
 * 构建后处理：给 dist 目录下全部 .d.ts / .d.cts 声明文件中无扩展名的相对导入补全 .js。
 *
 * 背景：源码导入是扩展less风格（`from '../types/chart-option'`），TS 声明文件原样保留该写法。
 * bundler 解析模式可以容忍，但 node16 模式下声明文件里的相对导入必须带扩展名，
 * 否则类型解析失败（attw InternalResolutionError）。
 *
 * 重写规则（对每个相对说明符 S，按存在性探测）：
 * - S.js 或 S.d.ts 存在 → S.js（TS 会把 .js 结尾映射回同名 .d.ts）
 * - S/index.js 或 S/index.d.ts 存在 → S/index.js（目录导入）
 * - 都不存在 → 保持原样（不碰裸模块名，如 echarts/core）
 */
import process from 'node:process'

const root = resolve(process.cwd(), 'dist')
if (!existsSync(root)) {
  console.error('[fix-dts-paths] dist 不存在，先执行构建')
  process.exit(1)
}

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory())
      walk(p)
    else if (name.endsWith('.d.ts') || name.endsWith('.d.cts'))
      files.push(p)
  }
})(root)

let fixed = 0
for (const file of files) {
  const dir = resolve(file, '..')
  const src = readFileSync(file, 'utf8')
  const next = src.replace(/from\s+["'](\.\.?\/[^"']+)["']/g, (m, spec) => {
    if (/\.(?:js|cjs|mjs|d\.ts|d\.cts)$/.test(spec))
      return m
    const base = resolve(dir, spec)
    if (existsSync(`${base}.js`) || existsSync(`${base}.d.ts`) || existsSync(`${base}.d.cts`)) {
      fixed++
      return `from '${spec}.js'`
    }
    if (existsSync(join(base, 'index.js')) || existsSync(join(base, 'index.d.ts')) || existsSync(join(base, 'index.d.cts'))) {
      fixed++
      return `from '${spec}/index.js'`
    }
    return m
  })
  if (next !== src)
    writeFileSync(file, next)
}

// CJS 条件的类型入口：复制 ESM 声明为 .d.cts（TS 按扩展名识别模块语义，声明内容相同）
// 为什么不用插件直接产出 .d.cts：vite-plugin-dts v5（unplugin-dts）没有提供双格式产出配置
const esmDts = join(root, 'index.d.ts')
if (existsSync(esmDts)) {
  writeFileSync(join(root, 'index.d.cts'), readFileSync(esmDts, 'utf8'))
  console.log('[fix-dts-paths] 已生成 dist/index.d.cts（require 条件类型入口）')
}

console.log(`[fix-dts-paths] 处理 ${files.length} 个声明文件，修正 ${fixed} 处相对导入`)
