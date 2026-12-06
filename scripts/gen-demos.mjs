import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
/**
 * 示例总览数据自动生成（docs/api/demos.json + docs/guide/examples.md）。
 *
 * 扫描 docs/demos/*.vue：
 * - 首个 HTML 注释 = demo 一句话用途；
 * - GROUPS 常量 = demo 所属能力分组（改分组改这里）；
 * - 扫描 docs 各 md 页的 DemoContainer 引用（src="./demos/Xxx.vue"），
 *   取引用行前最近的 `##` 标题作为所属章节，换算 VitePress 锚点。
 * 生成 docs/api/demos.json（供 spec 校验）与 docs/guide/examples.md
 * （分组 = ## 标题 → 侧边栏二级菜单；demo 名 = ### 标题 → 右侧 outline 目录）。
 * 同步校验：tests/unit/docs-demos.spec.ts 比对 json / examples.md 与实时解析结果 + playground 引用一致性。
 */
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEMOS_DIR = resolve(root, 'docs/demos')
const DOCS_DIR = resolve(root, 'docs')
const OUT_PATH = resolve(root, 'docs/api/demos.json')
const EXAMPLES_PATH = resolve(root, 'docs/guide/examples.md')

/** demo → 能力分组（示例总览页按此分组展示；新 demo 记得登记） */
const GROUPS = [
  {
    text: '数据与序列',
    items: [
      'BarBasic',
      'LineBasic',
      'LineDimension',
      'PieRingToggle',
      'Treemap',
      'Heatmap',
      'Radar',
      'DonutSummary',
    ],
  },
  {
    text: '配置分层',
    items: [
      'SeriesOptionsMixed',
      'Gradient',
      'LegendIcons',
      'TooltipFormatter',
      'RawMode',
      'RegisterExtend',
    ],
  },
  {
    text: '状态与布局',
    items: [
      'ThreeStates',
      'HiddenTab',
      'BarZoom',
      'ChartLink',
    ],
  },
  {
    text: '入口与运行期',
    items: [
      'UseChartRace',
      'UseChartRuntimeConfig',
      'GetInstance',
      'DispatchAction',
      'LegendToggle',
    ],
  },
]

/** 提取 SFC 首个 HTML 注释作为一句话用途（换行合并为空格） */
function extractDescription(source) {
  const match = source.match(/<!--([\s\S]*?)-->/)
  if (!match)
    return ''
  return match[1].replace(/\s+/g, ' ').trim()
}

/**
 * 示例总览页 ### 标题覆写：同一落地页章节被多个 demo 引用（会产生重复标题），
 * 或章节名不适合做总览标题（如 API 表格章节名）时，按 demo 名指定标题。
 */
const TITLE_OVERRIDES = {
  BarBasic: '基础柱状图',
  LineBasic: '基础折线图',
  Radar: '雷达图',
  LegendToggle: '图例事件透传',
}

/**
 * VitePress 标题锚点算法（复刻 vitepress 1.6 的 slugify，见 vitepress/dist/node 内 slugify 实现）：
 * NFKD 归一化（全角（）: 等转半角）→ 删除组合符号与控制字符 → 空白与 ASCII 标点连块替换为单个 - →
 * 压缩连续 -、去首尾 -、开头数字加 _、小写化。顿号、间隔号 · 等 CJK 标点不在替换集，原样保留。
 */
function slugify(title) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    // eslint-disable-next-line no-control-regex -- slug 归一化需主动剔除控制字符
    .replace(/[\u0000-\u001F]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()
}

/** md 相对 docs 根的页面路径：guide/customization.md → /guide/customization */
function toPagePath(mdPath) {
  const rel = mdPath.slice(DOCS_DIR.length + 1).replace(/\\/g, '/').replace(/\.md$/, '')
  return rel === 'index'
    ? '/'
    : `/${rel}`
}

/**
 * 解析 demo 清单与所属章节。供本脚本生成 json 与 tests/unit/docs-demos.spec.ts 同步校验共用。
 */
export function parseDemos() {
  const files = readdirSync(DEMOS_DIR).filter(f => f.endsWith('.vue'))
  const descByName = new Map()
  for (const file of files) {
    descByName.set(file.replace(/\.vue$/, ''), {
      file,
      description: extractDescription(readFileSync(join(DEMOS_DIR, file), 'utf8')),
    })
  }

  // 扫描 md 引用：文件内逐行跟踪最近的 `##` 标题，命中 DemoContainer 时记下（demo → 首个引用页）
  const references = new Map()
  const mdFiles = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name === '.vitepress' || entry.name === 'demos' || entry.name === 'api')
          continue
        walk(full)
      }
      else if (entry.name.endsWith('.md')) {
        mdFiles.push(full)
      }
    }
  }
  walk(DOCS_DIR)

  for (const mdPath of mdFiles) {
    let section = ''
    let pageTitle = ''
    for (const line of readFileSync(mdPath, 'utf8').split(/\r?\n/)) {
      const h1 = line.match(/^# (.+)$/)
      if (h1 && !pageTitle)
        pageTitle = h1[1]
      const h2 = line.match(/^## (.+)$/)
      if (h2)
        section = h2[1]
      const ref = line.match(/src="\.\/demos\/([A-Za-z]+)\.vue"/)
      if (ref && descByName.has(ref[1]) && !references.has(ref[1])) {
        references.set(ref[1], {
          page: toPagePath(mdPath),
          pageTitle,
          section,
        })
      }
    }
  }

  return GROUPS.flatMap(group =>
    group.items
      .filter(name => descByName.has(name))
      .map((name) => {
        const { file, description } = descByName.get(name)
        const ref = references.get(name)
        return {
          name,
          file,
          group: group.text,
          description,
          page: ref?.page ?? null,
          pageTitle: ref?.pageTitle ?? null,
          section: ref?.section ?? null,
          anchor: ref?.section
            ? `#${slugify(ref.section)}`
            : null,
        }
      }),
  )
}

/**
 * 示例总览页 markdown：分组 = ## 标题（侧边栏二级菜单按锚点直达），
 * demo = ### 标题（进右侧 outline 目录）+ 描述正文 + DemoCard 预览卡片。
 * ### 标题用落地页章节名（section），未挂章节的 demo 回退 demo 名，卡片内不重复展示名称。
 */
export function buildExamplesMd(demos) {
  let out = `# 示例总览

本页按能力分组汇总全部可运行示例，每个卡片都是真实渲染的图表，可以直接交互。点击卡片底部的来源行可以跳到该示例所在的文档章节，源码展开与主题切换都在章节页内。按图表类型浏览见[图表示例](/guide/gallery)。

`
  let currentGroup = ''
  for (const demo of demos) {
    if (demo.group !== currentGroup) {
      currentGroup = demo.group
      out += `## ${currentGroup}\n\n`
    }
    const where = demo.section
      ? `${demo.pageTitle} · ${demo.section}`
      : (demo.pageTitle ?? '')
    const title = TITLE_OVERRIDES[demo.name] ?? demo.section ?? demo.name
    out += `### ${title}\n\n${demo.description}\n\n`
    out += `<DemoCard name="${demo.name}" page="${demo.page ?? ''}" anchor="${demo.anchor ?? ''}" where="${where}" />\n\n`
  }
  out += `以上示例的源文件都在 \`docs/demos/\` 目录下，可以直接拷贝到业务项目里修改使用。
`
  return out
}

// 直接执行时生成 demos.json 与 examples.md（被 spec import 时不触发；产物不含时间戳，保证可 diff、可校验）
const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  const demos = parseDemos()
  const missing = demos.filter(d => !d.page || !d.description)
  mkdirSync(dirname(OUT_PATH), { recursive: true })
  writeFileSync(OUT_PATH, `${JSON.stringify({ demos }, null, '\t')}\n`, 'utf8')
  writeFileSync(EXAMPLES_PATH, buildExamplesMd(demos), 'utf8')
  console.log(
    `[gen-demos] 已生成 ${OUT_PATH.replace(root, '.')} 与 ${EXAMPLES_PATH.replace(root, '.')}（${demos.length} 个 demo）${
      missing.length
        ? `；警告：${missing.map(d => d.name).join('、')} 缺描述或未被文档引用`
        : ''}`,
  )
}
