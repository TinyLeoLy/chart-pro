import type { TThemeTokens } from '../types/theme'
import type { TooltipFormatterOptions, TooltipItem } from './tooltip-formatter'
/** tooltip-formatter 纯函数测试：marker 按序列类型区分 + 旧包 tooltipFormatterHelper 全部入参语义 */
import { describe, expect, it } from 'vitest'
import light from '../theme/light'
import { createTooltipFormatter, seriesMarker } from './tooltip-formatter'

const tokens: TThemeTokens = light

const baseItem: TooltipItem = {
  name: '周一',
  seriesName: '接入',
  seriesType: 'bar',
  color: '#3370FF',
  value: 120,
}

const lineItem: TooltipItem = {
  ...baseItem,
  seriesName: '发布',
  seriesType: 'line',
  color: '#53CDCD',
  value: 90,
}

describe('seriesMarker', () => {
  it('line 序列渲染 10×3 扁条 marker，颜色取序列色', () => {
    const html = seriesMarker('line', '#3370FF')
    expect(html).toContain('width:10px')
    expect(html).toContain('height:3px')
    expect(html).toContain('border-radius:0')
    expect(html).toContain('background-color:#3370FF')
  })

  it('bar 序列渲染 8×8 圆角方块 marker', () => {
    const html = seriesMarker('bar', '#F7BA1E')
    expect(html).toContain('width:8px')
    expect(html).toContain('height:8px')
    expect(html).toContain('border-radius:1px')
    expect(html).toContain('background-color:#F7BA1E')
  })

  it('radar 序列渲染 8×8 圆点 marker（与图例 circle 约定一致）', () => {
    const html = seriesMarker('radar', '#3370FF')
    expect(html).toContain('width:8px')
    expect(html).toContain('height:8px')
    expect(html).toContain('border-radius:50%')
    expect(html).toContain('background-color:#3370FF')
  })

  it('非字符串色值不注入 style（防呆，不拼出非法 CSS）', () => {
    expect(seriesMarker('bar', undefined)).toContain('background-color:')
    expect(seriesMarker('bar', undefined)).not.toContain('background-color:undefined')
  })

  it('其他序列类型返回空串（由 formatter 回退 echarts 默认 marker）', () => {
    expect(seriesMarker('pie', '#3370FF')).toBe('')
  })
})

describe('createTooltipFormatter · 默认行为（baseTooltip 装配形态）', () => {
  const formatter = createTooltipFormatter(tokens)

  it('数组入参：标题 + 每序列一行，marker 按序列类型渲染、文字色取主题 token', () => {
    const html = formatter([baseItem, lineItem])!
    expect(html).toContain('周一')
    expect(html).toContain('接入:')
    expect(html).toContain('发布:')
    expect(html).toContain('width:8px') // bar 序列 marker
    expect(html).toContain('width:10px') // line 序列 marker
    expect(html).toContain(`color:${tokens.tooltipTextColor}`)
  })

  it('单对象入参（trigger: item 场景）：按单序列渲染', () => {
    const html = formatter(baseItem)!
    expect(html).toContain('接入:')
    expect(html).toContain('width:8px')
  })

  it('null 值数据项被过滤，不渲染该行', () => {
    const html = formatter([
      baseItem,
      { ...lineItem, value: null },
    ])!
    expect(html).not.toContain('发布:')
    expect(html).toContain('接入:')
  })

  it('全部数据项为空值时不展示 tooltip（返回 undefined）', () => {
    expect(formatter([
      { ...baseItem, value: null },
    ])).toBeUndefined()
    expect(formatter([
      { ...baseItem, value: undefined },
    ])).toBeUndefined()
  })
})

describe('createTooltipFormatter · cb 逐项定制（旧包 tooltipFormatterHelper 语义）', () => {
  it('cb 覆盖 seriesName 与 unit', () => {
    const formatter = createTooltipFormatter(tokens, {
      cb: item => ({
        seriesName: item.seriesName === '接入'
          ? '接入量'
          : item.seriesName,
        unit: '万元',
      }),
    })
    const html = formatter([baseItem, lineItem])!
    expect(html).toContain('接入量:')
    expect(html).not.toContain('接入:')
    expect(html).toContain('90万元') // line 行值后接单位
    expect(html).toContain('120万元')
    expect(html).not.toContain('90<')
  })

  it('cb 返回 color 且 colorImportant: false 时，该行文字用 cb 色', () => {
    const formatter = createTooltipFormatter(tokens, {
      colorImportant: false,
      cb: item => (item.seriesName === '接入'
        ? { color: '#FF0000' }
        : {}),
    })
    const html = formatter([baseItem, lineItem])!
    expect(html).toContain('color:#FF0000') // 接入行用 cb 色
    expect(html).toContain(`color:${lineItem.color}`) // 发布行回退序列色
  })

  it('cb 单条 hideMarker 只隐藏该行 marker', () => {
    const formatter = createTooltipFormatter(tokens, {
      cb: item => (item.seriesName === '接入'
        ? { hideMarker: true }
        : {}),
    })
    const html = formatter([baseItem, lineItem])!
    expect(html).not.toContain('width:8px') // 接入行（bar）marker 隐藏
    expect(html).toContain('width:10px') // 发布行（line）marker 保留
    expect(html).toContain('接入:') // 行本身仍渲染
  })
})

describe('createTooltipFormatter · colorImportant / hideTitle / hideMarker', () => {
  it('colorImportant: false 且无 cb 时，文字跟随序列色', () => {
    const formatter = createTooltipFormatter(tokens, { colorImportant: false })
    const html = formatter([baseItem])!
    expect(html).toContain('color:#3370FF')
    expect(html).not.toContain(`color:${tokens.tooltipTextColor}`)
  })

  it('hideTitle: true 不渲染标题行', () => {
    const formatter = createTooltipFormatter(tokens, { hideTitle: true })
    const html = formatter([baseItem])!
    expect(html).not.toContain('周一</div>')
    expect(html).toContain('接入:')
  })

  it('hideMarker: true 隐藏全部 marker（含 echarts 默认 marker 回退）', () => {
    const formatter = createTooltipFormatter(tokens, { hideMarker: true })
    const pieItem: TooltipItem = { ...baseItem, seriesType: 'pie', marker: '<span class="default-marker"></span>' }
    const html = formatter([pieItem])!
    expect(html).not.toContain('default-marker')
    expect(html).not.toContain('width:8px')
  })

  it('未知序列类型回退 echarts 默认 item.marker', () => {
    const formatter = createTooltipFormatter(tokens)
    const pieItem: TooltipItem = { ...baseItem, seriesType: 'pie', marker: '<span class="default-marker"></span>' }
    const html = formatter([pieItem])!
    expect(html).toContain('default-marker')
  })

  it('未知序列类型且无默认 marker 时渲染空串（无 marker 兜底）', () => {
    const formatter = createTooltipFormatter(tokens)
    const html = formatter([
      { ...baseItem, seriesType: 'gauge' },
    ])!
    expect(html).toContain('接入:')
    expect(html).not.toContain('width:8px')
    expect(html).not.toContain('default-marker')
  })

  it('cb 返回 null/undefined 时按无覆盖处理', () => {
    const formatter = createTooltipFormatter(tokens, {
      cb: () => undefined!,
    })
    const html = formatter([baseItem])!
    expect(html).toContain('接入:')
    expect(html).toContain(`color:${tokens.tooltipTextColor}`)
  })
})

describe('createTooltipFormatter · dataset/encode（raw 模式整行 value 解析）', () => {
  // dataset 模式下 echarts 给的 value 是整行数据，encode.y 指向该序列的数值维度
  const rowValue = ['2月', 200, 140]
  const rowItem = (overrides: Partial<TooltipItem>): TooltipItem =>
    ({
      name: '2月',
      seriesName: '收入',
      seriesType: 'line',
      color: '#3370FF',
      value: rowValue,
      encode: {
        y: [1],
      },
      ...overrides,
    }) as TooltipItem

  it('value 为整行数组时按 encode.y 取各自维度的标量，不拼接整行', () => {
    const formatter = createTooltipFormatter(tokens)
    const income = rowItem({ seriesName: '收入' })
    const outcome = rowItem({
      seriesName: '支出',
      color: '#53CDCD',
      encode: {
        y: [2],
      },
    })
    const html = formatter([income, outcome])!
    expect(html).toContain('收入:')
    expect(html).toContain('支出:')
    expect(html).toContain('>200<') // 收入行：维度 1
    expect(html).toContain('>140<') // 支出行：维度 2
    expect(html).not.toContain('2月,200,140') // 不再把整行拼成显示值
  })

  it('cb 拿到的是解析后的标量值', () => {
    const seen: Array<TooltipItem['value']> = []
    const formatter = createTooltipFormatter(tokens, {
      cb: (item) => {
        seen.push(item.value)
        return {}
      },
    })
    formatter([
      rowItem({}),
    ])!
    expect(seen).toEqual([200])
  })

  it('encode.y 维度为 null 时该行过滤，全空不展示 tooltip', () => {
    const formatter = createTooltipFormatter(tokens)
    const emptyRow = rowItem({
      value: ['3月', null, null],
      encode: {
        y: [1],
      },
    })
    expect(formatter([emptyRow])).toBeUndefined()
    const partial = formatter([
      rowItem({ seriesName: '收入' }),
      rowItem({
        seriesName: '支出',
        color: '#53CDCD',
        value: ['3月', null, null],
        encode: {
          y: [2],
        },
      }),
    ])!
    expect(partial).toContain('收入:')
    expect(partial).not.toContain('支出:')
  })

  it('encode.y 越界时该行过滤（维度取值回退 null）', () => {
    const formatter = createTooltipFormatter(tokens)
    const html = formatter([
      rowItem({
        encode: {
          y: [5],
        },
      }),
    ])!
    expect(html).toBeUndefined()
  })

  it('数组值且无 encode 信息时保持原样（不误伤自定义多值场景）', () => {
    const formatter = createTooltipFormatter(tokens)
    const html = formatter([
      rowItem({ encode: undefined }),
    ])!
    expect(html).toContain('2月,200,140')
  })
})

describe('createTooltipFormatter · 雷达展开（options.indicators 行名上下文）', () => {
  const radarFormatter = (options: Partial<TooltipFormatterOptions> = {}) =>
    createTooltipFormatter(tokens, {
      indicators: [
        { name: '销售' },
        { name: '管理' },
      ],
      ...options,
    })

  const radarParams = (overrides: Partial<TooltipItem> = {}): TooltipItem => ({
    name: 'A 门店',
    seriesName: 'series0',
    seriesType: 'radar',
    color: '#3370FF',
    value: [85, 70],
    ...overrides,
  })

  // 标量值形态（柱/折线等非雷达序列）的数据项
  const scalarItem = (overrides: Partial<TooltipItem>): TooltipItem =>
    ({
      ...baseItem,
      seriesType: 'line',
      color: '#53CDCD',
      ...overrides,
    }) as TooltipItem

  const plainFormatter = createTooltipFormatter(tokens)

  it('雷达：整组维度值按 indicators 展开为「指标名: 数值」多行，标题为数据项名', () => {
    const html = radarFormatter()([
      radarParams(),
    ])!
    expect(html).toContain('A 门店') // 标题 = 数据项名（合同序列名）
    expect(html).toContain('销售:')
    expect(html).toContain('>85<')
    expect(html).toContain('管理:')
    expect(html).toContain('>70<')
    expect(html).not.toContain('series0') // 未命名序列的兜底名不外泄
  })

  it('每行携带序列色圆点 marker', () => {
    const html = radarFormatter()([
      radarParams(),
    ])!
    expect(html.match(/border-radius:50%/g)).toHaveLength(2)
    expect(html).toContain('background-color:#3370FF')
  })

  it('indicators 覆盖不足时回退「维度 N」命名', () => {
    const formatter = createTooltipFormatter(tokens, {
      indicators: [
        { name: '销售' },
      ],
    })
    const html = formatter([
      radarParams(),
    ])!
    expect(html).toContain('销售:')
    expect(html).toContain('维度 2:')
    expect(html).toContain('>70<')
  })

  it('标量值类型（bar/line）传 indicators 不触发展开（inert，行名保持序列名）', () => {
    const html = radarFormatter()([
      scalarItem({ seriesName: '接入', value: 120 }),
      scalarItem({ seriesName: '发布', value: 90 }),
    ])!
    expect(html).toContain('接入:') // 行名 = 序列名，不被 indicators 改写
    expect(html).toContain('发布:')
    expect(html).not.toContain('销售:')
  })

  it('数组值无 indicators 上下文时保持拼接展示', () => {
    const html = plainFormatter([
      radarParams(),
    ])!
    expect(html).toContain('85,70')
  })

  it('多序列场景逐序列展开：各自调用各自标题与序列色（item 触发每次命中一条序列）', () => {
    const htmlA = radarFormatter()([
      radarParams(),
    ])!
    const htmlB = radarFormatter()([
      radarParams({
        name: 'B 门店',
        color: '#53CDCD',
        value: [70, 88],
      }),
    ])!
    expect(htmlA).toContain('A 门店')
    expect(htmlA).toContain('background-color:#3370FF')
    expect(htmlB).toContain('B 门店')
    expect(htmlB).toContain('>88<')
    expect(htmlB).toContain('background-color:#53CDCD')
  })

  it('cb 对展开后的雷达行生效（item.name = 指标名）', () => {
    const formatter = radarFormatter({
      cb: item => (item.name === '销售'
        ? { unit: '%' }
        : {}),
    })
    const html = formatter([
      radarParams(),
    ])!
    expect(html).toContain('85%')
    expect(html).not.toContain('70%')
  })
})

describe('createTooltipFormatter · 空值维度与回退兜底', () => {
  const rowItem = (overrides: Partial<TooltipItem>): TooltipItem =>
    ({
      name: '2月',
      seriesName: '收入',
      seriesType: 'line',
      color: '#3370FF',
      value: ['2月', 200, 140],
      encode: {
        y: [1],
      },
      ...overrides,
    }) as TooltipItem

  const radarFormatter = (overrides: Partial<TooltipFormatterOptions> = {}) =>
    createTooltipFormatter(tokens, {
      indicators: [
        { name: '销售' },
        { name: '管理' },
      ],
      ...overrides,
    })

  const radarParams = (overrides: Partial<TooltipItem> = {}): TooltipItem => ({
    name: 'A 门店',
    seriesName: '',
    seriesType: 'radar',
    color: '#3370FF',
    value: [85, 70],
    ...overrides,
  })

  it('雷达：维度值内的 null 行被过滤', () => {
    const html = radarFormatter()([
      radarParams({
        value: [85, null],
      }),
    ])!
    expect(html).toContain('销售:')
    expect(html).toContain('>85<')
    expect(html).not.toContain('管理:')
  })

  it('heatmap：三元组值为 null 时该行过滤（取末位回退 null）', () => {
    const formatter = createTooltipFormatter(tokens)
    const html = formatter([
      {
        name: '周一',
        seriesName: '热度',
        seriesType: 'heatmap',
        color: '#3370FF',
        value: [0, 1, null],
      },
    ])!
    expect(html).toBeUndefined()
  })

  it('dataset：encode.y 越界时维度取值回退 null，该行过滤', () => {
    const formatter = createTooltipFormatter(tokens)
    const html = formatter([
      rowItem({
        encode: {
          y: [5],
        },
      }),
    ])!
    expect(html).toBeUndefined()
  })
})
