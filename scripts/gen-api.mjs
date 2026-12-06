import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
/**
 * API 表格自动生成（docs-plan.md P2）。
 *
 * 解析 src/components/ChartPro.vue 的 Props interface JSDoc + withDefaults 默认值，
 * 生成 docs/api/chart-pro.json，供组件页 <ApiTable :items="..." /> 渲染。
 * - JSDoc 即文档来源（写注释即写文档），改注释后运行 `npm run docs:api` 重新生成；
 * - 同步校验：tests/unit/docs-api.spec.ts 比对 api.json 与实时解析结果，忘更新则测试失败；
 * - 复用：parseChartProProps() 同时被校验 spec import，保证「生成」与「校验」同一套解析逻辑。
 */
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SFC_PATH = resolve(root, 'src/components/ChartPro.vue')
const OUT_PATH = resolve(root, 'docs/api/chart-pro.json')

/** 提取 SFC 中 <script setup lang="ts"> 的源码文本 */
function extractSetupScript(sfc) {
  const match = sfc.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)
  if (!match)
    throw new Error('[gen-api] 未找到 <script setup lang="ts"> 块')
  return match[1]
}

/** 读取节点 JSDoc 文本（多行合并，保留反引号标记；无注释返回空串） */
function getJsDocText(node) {
  const docs = ts.getJSDocCommentsAndTags(node).filter(item => ts.isJSDoc(item))
  return docs
    .map((doc) => {
      if (typeof doc.comment === 'string')
        return doc.comment
      if (Array.isArray(doc.comment))
        return doc.comment.map(part => part.text).join('')
      return ''
    })
    .join('\n')
    .trim()
}

/** 默认值表达式 → 展示文本：() => ({}) 归一为 '{}'，其余取源码文本 */
function serializeDefault(initializer) {
  if (ts.isArrowFunction(initializer)) {
    let body = initializer.body
    if (ts.isParenthesizedExpression(body))
      body = body.expression
    if (ts.isObjectLiteralExpression(body))
      return '{}'
    return body.getText()
  }
  return initializer.getText()
}

/**
 * 解析 ChartPro.vue 的 props 描述（名称/类型/默认值/必填/说明）。
 * 供本脚本生成 json 与 tests/unit/docs-api.spec.ts 同步校验共用。
 */
export function parseChartProProps() {
  const sourceFile = ts.createSourceFile(
    'ChartPro.vue.ts',
    extractSetupScript(readFileSync(SFC_PATH, 'utf8')),
    ts.ScriptTarget.Latest,
    /* setParentNodes */ true,
  )

  let propsInterface = null
  let defaultsObject = null

  const visit = (node) => {
    if (ts.isInterfaceDeclaration(node) && node.name.text === 'Props')
      propsInterface = node
    if (
      ts.isCallExpression(node)
      && ts.isIdentifier(node.expression)
      && node.expression.text === 'withDefaults'
      && ts.isObjectLiteralExpression(node.arguments[1] ?? undefined)
    ) {
      defaultsObject = node.arguments[1]
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)

  if (!propsInterface)
    throw new Error('[gen-api] 未找到 interface Props 声明')

  const defaults = new Map()
  if (defaultsObject) {
    for (const prop of defaultsObject.properties) {
      if (ts.isPropertyAssignment(prop)) {
        defaults.set(prop.name.getText(), serializeDefault(prop.initializer))
      }
    }
  }

  return propsInterface.members.filter(ts.isPropertySignature).map((member) => {
    const name = member.name.getText()
    const hasDefault = defaults.has(name)
    return {
      name,
      type: member.type
        ? member.type.getText()
        : '',
      default: hasDefault
        ? defaults.get(name)
        : null,
      required: !member.questionToken && !hasDefault,
      description: getJsDocText(member),
    }
  })
}

// 直接执行时生成 api.json（被 spec import 时不触发；产物不含时间戳，保证可 diff、可校验）
const isDirectRun
  = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  const api = {
    component: 'ChartPro',
    source: 'src/components/ChartPro.vue',
    props: parseChartProProps(),
  }
  mkdirSync(dirname(OUT_PATH), { recursive: true })
  writeFileSync(OUT_PATH, `${JSON.stringify(api, null, '\t')}\n`, 'utf8')
  console.log(`[gen-api] 已生成 ${OUT_PATH.replace(root, '.')}（${api.props.length} 个 props）`)
}
