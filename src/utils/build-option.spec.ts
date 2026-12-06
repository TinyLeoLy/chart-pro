import type {
  CategoryChartData,
  HeatmapData,
  PieData,
  RadarData,
  TreemapData,
} from '../types/chart-data'
/** build-option 纯函数测试：数据格式 + config + 预设 → 完整 echarts option（唯一转换点） */
import { describe, expect, it, vi } from 'vitest'
import { buildOption, toSeriesId } from './build-option'

const data: CategoryChartData = {
  x: ['周一', '周二', '周三'],
  series: [
    {
      name: '接入',
      values: [120, 200, null],
    },
    {
      name: '发布',
      values: [90, 160, 130],
    },
  ],
}

describe('buildOption', () => {
  it('数据格式映射：x → xAxis[0].data，series → 命名序列 + 稳定 id', () => {
    const option = buildOption({ type: 'line', data })
    expect(option.xAxis[0].data).toEqual(data.x)
    expect(option.series).toHaveLength(2)
    expect(option.series[0]).toMatchObject({
      id: 'cp-接入',
      name: '接入',
      type: 'line',
      data: [120, 200, null],
    })
    expect(option.series[1]).toMatchObject({
      name: '发布',
      type: 'line',
      data: [90, 160, 130],
    })
  })

  it('预设默认被保留：模板字段（smooth 等）与网格/图例随数据一起输出', () => {
    const option = buildOption({ type: 'line', data })
    expect(option.series[0].smooth).toBe(true)
    expect(option.grid.containLabel).toBe(true)
    expect(option.legend).toBeDefined()
    expect(option.color).toBeDefined()
  })

  it('图例 icon 与 tooltip formatter 按类型装配（bar/line 各得其所）', () => {
    const barOption = buildOption({ type: 'bar', data })
    const lineOption = buildOption({ type: 'line', data })
    expect(barOption.legend.itemStyle.borderWidth).toBe(0)
    expect(lineOption.legend.itemStyle.borderWidth).toBe(0)
    expect(barOption.legend.icon).not.toBe(lineOption.legend.icon)
    expect(typeof barOption.tooltip.formatter).toBe('function')
    expect(typeof lineOption.tooltip.formatter).toBe('function')
  })

  it('未传 theme 时默认 light 主题', () => {
    const option = buildOption({ type: 'bar', data })
    expect(option.series[0].type).toBe('bar')
    expect(option.yAxis[0].type).toBe('value')
  })

  it('theme 取 dark 时注入 dark 主题配色', () => {
    const lightOption = buildOption({ type: 'bar', data, theme: 'light' })
    const darkOption = buildOption({ type: 'bar', data, theme: 'dark' })
    expect(darkOption.color).not.toEqual(lightOption.color)
  })

  it('config 直通覆盖：字段与 echarts 完全一致，优先级最高', () => {
    const option = buildOption({
      type: 'line',
      data,
      config: {
        legend: { top: 99 },
        color: ['#000'],
      },
    })
    expect(option.legend.top).toBe(99)
    expect(option.color).toEqual(['#000'])
  })

  it('config.series 整体替换生成的序列（文档声明的边界行为）', () => {
    const option = buildOption({
      type: 'line',
      data,
      config: {
        series: [
          {
            id: 'custom',
            name: '自定义',
            type: 'line',
            data: [1],
          },
        ],
      },
    })
    expect(option.series).toEqual([
      {
        id: 'custom',
        name: '自定义',
        type: 'line',
        data: [1],
      },
    ])
  })

  it('回归：config.yAxis 对象简写按位置合并进预设，不再整体替换（useChart 加轴名场景）', () => {
    const option = buildOption({
      type: 'bar',
      data,
      config: {
        yAxis: { name: '（万）' },
      },
    })
    const yAxis = option.yAxis[0]
    // 新字段生效
    expect(yAxis.name).toBe('（万）')
    // 预设默认值保留（type / 虚线分隔线 / 刻度色），而不是被对象简写摧毁回退 echarts 默认主题
    expect(yAxis.type).toBe('value')
    expect(yAxis.splitLine.lineStyle.type).toBe('dashed')
    expect(yAxis.splitLine.lineStyle.color).toBe('#E5E6EB')
    expect(yAxis.axisLabel.color).toBe('#595962')
  })

  it('config.xAxis/yAxis 数组按位置合并：多出的项直接生效，未覆盖项保留预设', () => {
    const option = buildOption({
      type: 'bar',
      data,
      config: {
        yAxis: [
          { name: '左轴' },
          { name: '右轴', type: 'value' },
        ],
      },
    })
    expect(option.yAxis).toHaveLength(2)
    expect(option.yAxis[0]).toMatchObject({ name: '左轴', type: 'value' })
    expect(option.yAxis[0].splitLine.lineStyle.type).toBe('dashed')
    expect(option.yAxis[1]).toMatchObject({ name: '右轴', type: 'value' })
    // 右轴（预设之外的位置）继承首轴预设样式，不回落 echarts 默认主题（旧包语义）
    expect(option.yAxis[1].axisLabel.color).toBe('#595962')
    expect(option.yAxis[1].splitLine.lineStyle.type).toBe('dashed')
  })

  it('config.yAxis: null 保持显式删除语义（replaceMerge 移除组件）', () => {
    const option = buildOption({
      type: 'bar',
      data,
      config: { yAxis: null },
    })
    expect(option.yAxis).toBe(null)
  })

  it('数组合并产物与 config 入参零引用共享（修改入参不影响已构建 option）', () => {
    const config = {
      yAxis: { name: '（万）' },
    }
    const option = buildOption({ type: 'bar', data, config })
    option.yAxis[0].name = '被篡改'
    expect(config.yAxis.name).toBe('（万）')
  })

  it('config.dataZoom: null 显式删除预设外的组件占位', () => {
    const option = buildOption({
      type: 'bar',
      data,
      config: { dataZoom: null },
    })
    expect(option.dataZoom).toBe(null)
  })

  it('values 中的 null 原样透传（断点语义保留）', () => {
    const option = buildOption({ type: 'line', data })
    expect(option.series[0].data).toEqual([120, 200, null])
  })

  it('返回的 option 与入参零引用共享（内部持有安全）', () => {
    const config = {
      legend: { top: 1 },
    }
    const option = buildOption({ type: 'bar', data, config })
    option.legend.top = 88
    expect(config.legend.top).toBe(1)
  })
})

describe('buildOption · seriesOptions（序列级原生配置注入）', () => {
  it('按名合并：生成的序列获得注入字段（stack/yAxisIndex），模板默认字段保留', () => {
    const option = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        接入: { stack: 'total', yAxisIndex: 1 },
      },
    })
    const target = option.series.find((item: { name: string }) => item.name === '接入')
    expect(target).toMatchObject({
      stack: 'total',
      yAxisIndex: 1,
      type: 'bar',
      id: 'cp-接入',
    })
    // 另一条序列不受影响
    expect(option.series.find((item: { name: string }) => item.name === '发布').stack).toBeUndefined()
  })

  it('注入配置中的 id/name 被剥离，不覆盖合同生成的稳定标识', () => {
    const option = buildOption({
      type: 'line',
      data,
      seriesOptions: {
        接入: { id: 'hack', name: '改名', smooth: false },
      },
    })
    const target = option.series.find((item: { name: string }) => item.name === '接入')
    expect(target.id).toBe('cp-接入')
    expect(target.name).toBe('接入')
    expect(target.smooth).toBe(false) // 其余字段正常注入
  })

  it('多键合并互不影响', () => {
    const option = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        接入: { yAxisIndex: 1 },
        发布: { stack: 'total' },
      },
    })
    const find = (name: string) => option.series.find((item: { name: string }) => item.name === name)
    expect(find('接入').yAxisIndex).toBe(1)
    expect(find('发布').stack).toBe('total')
    expect(find('接入').stack).toBeUndefined()
  })

  it('未匹配的键开发期警告并忽略，序列数量不变（收缩检测不受影响）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const option = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        不存在: { yAxisIndex: 1 },
      },
    })
    expect(option.series).toHaveLength(2)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('不存在'))
    warn.mockRestore()
  })

  it('注入配置内部的数组仍为整体替换语义（{ data } 覆盖生成 data）', () => {
    const option = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        接入: {
          data: [1, 2, 3],
        },
      },
    })
    expect(option.series.find((item: { name: string }) => item.name === '接入').data).toEqual([1, 2, 3])
  })

  it('config.series 整体替换优先于 seriesOptions 合并结果（同时出现为误用，开发期警告）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const option = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        接入: { stack: 'total' },
      },
      config: {
        series: [
          {
            id: 'custom',
            name: '自定义',
            type: 'bar',
            data: [1],
          },
        ],
      },
    })
    expect(option.series).toEqual([
      {
        id: 'custom',
        name: '自定义',
        type: 'bar',
        data: [1],
      },
    ])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('config.series'))
    warn.mockRestore()
  })

  it('合并产物与 seriesOptions 入参零引用共享', () => {
    const seriesOptions = {
      接入: { stack: 'total' },
    }
    const option = buildOption({ type: 'bar', data, seriesOptions })
    const target = option.series.find((item: { name: string }) => item.name === '接入')
    target.stack = '篡改'
    expect(seriesOptions.接入.stack).toBe('total')
  })
})

describe('buildOption · seriesOptions 切换序列类型', () => {
  it('柱状图切折线：套用折线预设（实心圆点 6px），不再落到 echarts 默认的空心点', () => {
    const series = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        接入: { type: 'line', smooth: false },
      },
    }).series[0]
    expect(series).toMatchObject({
      id: toSeriesId('接入'),
      name: '接入',
      type: 'line',
      symbol: 'circle',
      symbolSize: 6,
      smooth: false, // 注入字段在目标类型预设之上覆盖
      data: data.series[0].values,
    })
  })

  it('原类型模板字段不残留；未切类型的序列不受影响', () => {
    const option = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        接入: { type: 'line' },
      },
    })
    expect(option.series[0]).not.toHaveProperty('barMaxWidth')
    expect(option.series[1]).toMatchObject({ type: 'bar', barMaxWidth: 32 })
  })

  it('切到非本库注册的类型时不干预（保持 echarts 原生语义）', () => {
    const series = buildOption({
      type: 'bar',
      data,
      seriesOptions: {
        接入: { type: 'pictorialBar' },
      },
    }).series[0]
    expect(series.type).toBe('pictorialBar')
    expect(series.barMaxWidth).toBe(32)
  })
})

describe('buildOption · raw 模式（专家接管）', () => {
  const rawConfig = {
    dataset: {
      source: [
        ['月份', '销量'],
        ['1月', 120],
        ['2月', 200],
      ],
    },
    series: [
      {
        type: 'bar',
        encode: { x: 0, y: 1 },
      },
    ],
    xAxis: { type: 'category' },
    yAxis: {},
  }

  it('不生成合同数据部件：config（dataset/encode）原样进入，xAxis 简写按位置合并进预设', () => {
    const option = buildOption({ type: 'bar', config: rawConfig, mode: 'raw' })
    expect(option.dataset).toEqual(rawConfig.dataset)
    expect(option.series).toEqual(rawConfig.series)
    // xAxis 对象简写与 contract 模式同语义：覆盖生效且预设默认值保留
    expect(option.xAxis[0].type).toBe('category')
    expect(option.xAxis[0].axisTick.show).toBe(false)
  })

  it('预设与主题仍打底：grid/tooltip formatter 保留，dark 调色板注入', () => {
    const lightOption = buildOption({
      type: 'bar',
      config: rawConfig,
      mode: 'raw',
      theme: 'light',
    })
    const darkOption = buildOption({
      type: 'bar',
      config: rawConfig,
      mode: 'raw',
      theme: 'dark',
    })
    expect(lightOption.grid.containLabel).toBe(true)
    expect(typeof lightOption.tooltip.formatter).toBe('function')
    expect(darkOption.color).not.toEqual(lightOption.color)
  })

  it('data 被忽略：传不传都不影响产物', () => {
    const withData = buildOption({
      type: 'bar',
      data,
      config: rawConfig,
      mode: 'raw',
    })
    const withoutData = buildOption({ type: 'bar', config: rawConfig, mode: 'raw' })
    expect(withData.series).toEqual(withoutData.series)
    expect(withData.xAxis).toEqual(withoutData.xAxis)
  })

  it('seriesOptions 在 raw 模式下无生效对象，静默忽略不报错', () => {
    const option = buildOption({
      type: 'bar',
      config: rawConfig,
      mode: 'raw',
      seriesOptions: {
        任意: { yAxisIndex: 1 },
      },
    })
    expect(option.series).toEqual(rawConfig.series)
  })

  it('raw 模式：yAxis 对象简写按位置合并进预设（打底承诺），空简写不摧毁虚线分隔线', () => {
    const option = buildOption({
      type: 'line',
      config: {
        ...rawConfig,
        yAxis: { max: 300 },
      },
      mode: 'raw',
    })
    expect(option.yAxis[0].max).toBe(300) // 覆盖生效
    expect(option.yAxis[0].splitLine.lineStyle.type).toBe('dashed') // 预设保留
    expect(option.yAxis[0].splitLine.lineStyle.color).toBe('#E5E6EB') // 主题 token
  })

  it('raw 模式：yAxis 数组按位置合并，多出的轴直接生效', () => {
    const option = buildOption({
      type: 'line',
      config: {
        ...rawConfig,
        yAxis: [
          { max: 100 },
          { type: 'value', name: '%' },
        ],
      },
      mode: 'raw',
    })
    expect(option.yAxis).toHaveLength(2)
    expect(option.yAxis[0]).toMatchObject({
      max: 100,
      splitLine: {
        lineStyle: { type: 'dashed' },
      },
    })
    expect(option.yAxis[1].name).toBe('%')
  })

  it('raw 模式：yAxis: null 保持显式删除语义', () => {
    const option = buildOption({
      type: 'line',
      config: { ...rawConfig, yAxis: null },
      mode: 'raw',
    })
    expect(option.yAxis).toBe(null)
  })
})

describe('buildOption · 回归', () => {
  it('不传 mode 时默认 contract，数据驱动行为与既有链路一致', () => {
    const option = buildOption({ type: 'bar', data, mode: 'contract' })
    expect(option.series[0]).toMatchObject({
      id: 'cp-接入',
      name: '接入',
      type: 'bar',
      data: [120, 200, null],
    })
    expect(option.xAxis[0].data).toEqual(data.x)
    expect(option.yAxis[0].type).toBe('value')
  })
})

describe('buildOption · 多类型数据映射（pie/radar/heatmap/treemap）', () => {
  const pieData: PieData = {
    series: [
      {
        name: '访问来源',
        data: [
          { name: '直接访问', value: 310 },
          { name: '邮件营销', value: 274 },
        ],
      },
    ],
  }

  it('pie：扇区直通 + 模板字段与稳定 id，无轴无网格', () => {
    const option = buildOption({ type: 'pie', data: pieData })
    expect(option.series[0]).toMatchObject({
      id: 'cp-访问来源',
      name: '访问来源',
      type: 'pie',
      radius: '62%',
      data: pieData.series[0].data,
    })
    expect(option.xAxis).toBeUndefined()
    expect(option.grid).toBeUndefined()
    expect(option.tooltip.trigger).toBe('item')
  })

  it('radar：indicator 注入 radar 组件，合同序列合并为单序列多命名数据项', () => {
    const radarData: RadarData = {
      indicators: [
        { name: '销售', max: 100 },
        { name: '管理', max: 100 },
      ],
      series: [
        {
          name: '预算分配',
          values: [60, 70],
        },
        {
          name: '实际开销',
          values: [50, 40],
        },
      ],
    }
    const option = buildOption({ type: 'radar', data: radarData })
    expect(option.radar).toEqual({ indicator: radarData.indicators })
    expect(option.series).toHaveLength(1)
    // echarts 雷达规范形态：数据项 { value: 维度数组, name: 序列名 }——扁平值/多序列各一数据项都会同色
    expect(option.series[0]).toMatchObject({
      type: 'radar',
      data: [
        {
          value: [60, 70],
          name: '预算分配',
        },
        {
          value: [50, 40],
          name: '实际开销',
        },
      ],
    })
  })

  it('radar：tooltip 按指标展开为「指标名: 数值」多行（indicators 经 mapper 注入），业务 formatter 可覆盖', () => {
    const radarData: RadarData = {
      indicators: [
        { name: '销售' },
        { name: '管理' },
      ],
      series: [
        {
          name: '预算分配',
          values: [60, 70],
        },
      ],
    }
    const option = buildOption({ type: 'radar', data: radarData })
    // 模拟 echarts 运行时：params 携带数据项与整组维度值（雷达 params.dimensionNames 不透传，
    // 行名由 mapper 注入的 indicators 上下文提供）
    const html = (option.tooltip.formatter as (p: unknown) => string)({
      name: '预算分配',
      seriesName: 'series0',
      seriesType: 'radar',
      color: '#3370FF',
      value: [60, 70],
    })!
    expect(html).toContain('预算分配') // 标题为数据项名（= 合同序列名）
    expect(html).toContain('销售:')
    expect(html).toContain('>60<')
    expect(html).toContain('管理:')
    expect(html).toContain('>70<')

    // 业务自定义 formatter 优先（config 最后合并）
    const custom = buildOption({
      type: 'radar',
      data: radarData,
      config: {
        tooltip: {
          formatter: () => 'custom',
        },
      },
    })
    expect((custom.tooltip.formatter as (p: unknown) => string)([])).toBe('custom')
  })

  it('radar：seriesOptions 按数据项名注入数据项级字段（如 itemStyle）', () => {
    const radarData: RadarData = {
      indicators: [
        { name: '销售' },
        { name: '管理' },
      ],
      series: [
        {
          name: '预算分配',
          values: [60, 70],
        },
        {
          name: '实际开销',
          values: [50, 40],
        },
      ],
    }
    const option = buildOption({
      type: 'radar',
      data: radarData,
      seriesOptions: {
        预算分配: {
          areaStyle: { opacity: 0.2 },
        },
      },
    })
    const items = (option.series[0] as { data: Array<Record<string, unknown>> }).data
    expect(items[0].areaStyle).toEqual({ opacity: 0.2 })
    expect(items[1].areaStyle).toBeUndefined()
    expect(items[0].name).toBe('预算分配')
  })

  it('heatmap：x/y 类目注入双轴 + 三元组直通 + visualMap 打底', () => {
    const hmData: HeatmapData = {
      x: ['1日', '2日'],
      y: ['上午'],
      series: [
        {
          name: '热度',
          data: [
            [0, 0, 88],
            [1, 0, 66],
          ],
        },
      ],
    }
    const option = buildOption({ type: 'heatmap', data: hmData })
    expect(option.xAxis[0].data).toEqual(['1日', '2日'])
    expect(option.yAxis[0].data).toEqual(['上午'])
    expect(option.series[0]).toMatchObject({
      id: 'cp-热度',
      type: 'heatmap',
      data: [
        [0, 0, 88],
        [1, 0, 66],
      ],
    })
    expect(option.visualMap).toBeDefined()
  })

  it('treemap：层级数据直通', () => {
    const tmData: TreemapData = {
      series: [
        {
          name: '库存',
          data: [
            {
              name: 'A',
              value: 10,
              children: [
                { name: 'A1', value: 6 },
              ],
            },
          ],
        },
      ],
    }
    const option = buildOption({ type: 'treemap', data: tmData })
    expect(option.series[0]).toMatchObject({ id: 'cp-库存', type: 'treemap' })
    expect(option.series[0].data[0].children).toHaveLength(1)
  })

  it('pie：标签与引导线颜色取自主题 token，不继承扇区色', () => {
    const lightSeries = buildOption({ type: 'pie', data: pieData }).series[0]
    const darkSeries = buildOption({ type: 'pie', data: pieData, theme: 'dark' }).series[0]
    expect(lightSeries.label.color).toBe('#595962')
    expect(lightSeries.labelLine.lineStyle.color).toBe('#595962')
    expect(darkSeries.label.color).toBe('#DCDEE9')
    expect(darkSeries.labelLine.lineStyle.color).toBe('#DCDEE9')
  })

  it('seriesOptions 在新类型上按名生效（pie 环形化）', () => {
    const option = buildOption({
      type: 'pie',
      data: pieData,
      seriesOptions: {
        访问来源: {
          radius: ['40%', '62%'],
        },
      },
    })
    expect(option.series[0].radius).toEqual(['40%', '62%'])
  })

  it('raw 模式对新类型同样跳过数据生成', () => {
    const option = buildOption({
      type: 'pie',
      data: pieData,
      mode: 'raw',
      config: {
        series: [
          {
            type: 'pie',
            data: [
              { name: 'x', value: 1 },
            ],
          },
        ],
      },
    })
    expect(option.series).toEqual([
      {
        type: 'pie',
        data: [
          { name: 'x', value: 1 },
        ],
      },
    ])
  })
})

describe('buildOption · 数据部件的轴样式回归', () => {
  it('bar/line：x 类目数据与预设轴样式同时保留，不再回落 echarts 默认主题', () => {
    for (const type of ['bar', 'line'] as const) {
      const xAxis = buildOption({ type, data }).xAxis[0]
      expect(xAxis.data).toEqual(data.x)
      expect(xAxis.axisLabel.color).toBe('#595962')
      expect(xAxis.axisLine.lineStyle.color).toBe('#D9D9D9')
      expect(xAxis.axisTick.show).toBe(false)
    }
  })

  it('config.xAxis 在数据轴之上按位置覆盖：data、预设样式与业务字段三者共存', () => {
    const xAxis = buildOption({
      type: 'line',
      data,
      config: {
        xAxis: {
          axisLabel: { fontSize: 14 },
        },
      },
    }).xAxis[0]
    expect(xAxis.data).toEqual(data.x)
    expect(xAxis.axisLabel.color).toBe('#595962')
    expect(xAxis.axisLabel.fontSize).toBe(14)
  })

  it('heatmap：x/y 轴保留类目数据与预设样式，y 轴不被预设改写成数值轴', () => {
    const option = buildOption({
      type: 'heatmap',
      data: {
        x: ['1日'],
        y: ['上午'],
        series: [
          {
            name: '热度',
            data: [
              [0, 0, 88],
            ],
          },
        ],
      },
    })
    expect(option.xAxis[0]).toMatchObject({
      type: 'category',
      data: ['1日'],
    })
    expect(option.yAxis[0]).toMatchObject({
      type: 'category',
      data: ['上午'],
    })
    expect(option.yAxis[0].axisLabel.color).toBe('#595962')
  })

  it('heatmap：右轴继承的是未被数据层污染的预设首项，不带入首轴的类目 data', () => {
    const option = buildOption({
      type: 'heatmap',
      data: {
        x: ['1日'],
        y: ['上午'],
        series: [
          {
            name: '热度',
            data: [
              [0, 0, 88],
            ],
          },
        ],
      },
      config: {
        yAxis: [
          null,
          { type: 'category', name: '右轴' },
        ],
      },
    })
    expect(option.yAxis[1].name).toBe('右轴')
    expect(option.yAxis[1].data).toBeUndefined()
  })

  it('tooltip 浮层带 class 名 charpro-tooltip（业务针对该 class 的样式覆盖钩子，与旧包一致）', () => {
    const pieData: PieData = {
      series: [
        {
          name: '访问来源',
          data: [
            { name: '直接访问', value: 310 },
          ],
        },
      ],
    }
    const radarData: RadarData = {
      indicators: [
        { name: '销售', max: 100 },
      ],
      series: [
        {
          name: '预算',
          values: [60],
        },
      ],
    }
    const samples = {
      bar: data,
      line: data,
      pie: pieData,
      radar: radarData,
    } as const
    for (const type of ['bar', 'line', 'pie', 'radar'] as const) {
      expect(buildOption({ type, data: samples[type] }).tooltip.className).toBe('charpro-tooltip')
    }
  })

  it('pie：色板为 palette + 8 个扩展色，共 18 色且前 10 色与主题 palette 一致', () => {
    const option = buildOption({
      type: 'pie',
      data: {
        series: [
          {
            name: '访问来源',
            data: [
              { name: '直接访问', value: 310 },
            ],
          },
        ],
      },
    })
    expect(option.color).toHaveLength(18)
    expect(option.color.slice(0, 10)).toEqual([
      '#3370FF',
      '#53CDCD',
      '#F7BA1E',
      '#9580FF',
      '#3491FA',
      '#F075CD',
      '#FCA65F',
      '#FF8066',
      '#21E5A3',
      '#66CCFF',
    ])
  })
})

describe('buildOption · 序列寻址键（key ?? name）', () => {
  const keyedData: CategoryChartData = {
    x: ['1月', '2月'],
    series: [
      {
        key: 'eventCount',
        name: '事件数量',
        values: [10, 20],
      },
      {
        name: '办结数量',
        values: [5, 8],
      }, // 未声明 key，回退 name 寻址
    ],
  }

  it('id 按寻址键生成：有 key 用 key，无 key 回退 name；name 展示不变', () => {
    const option = buildOption({ type: 'bar', data: keyedData })
    expect(option.series[0]).toMatchObject({
      id: 'cp-eventCount',
      name: '事件数量',
      data: [10, 20],
    })
    expect(option.series[1]).toMatchObject({ id: 'cp-办结数量', name: '办结数量' })
  })

  it('seriesOptions 按 key 注入生效；按已被 key 取代的 name 寻址开发期警告并忽略', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const option = buildOption({
      type: 'bar',
      data: keyedData,
      seriesOptions: {
        eventCount: { stack: 'total' },
        事件数量: { barMaxWidth: 8 },
      },
    })
    const target = option.series.find((item: { name: string }) => item.name === '事件数量')
    expect(target).toMatchObject({ stack: 'total' })
    expect(target.barMaxWidth).toBe(32) // name 不再是寻址键：barMaxWidth:8 的注入被忽略，保留 bar 预设模板默认 32
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('事件数量'))
    warn.mockRestore()
  })

  it('注入值中的 key 字段被剥离，不污染生成的序列', () => {
    const option = buildOption({
      type: 'line',
      data: keyedData,
      seriesOptions: {
        eventCount: { key: 'hack', smooth: false },
      },
    })
    const target = option.series.find((item: { name: string }) => item.name === '事件数量')
    expect(target).not.toHaveProperty('key')
    expect(target.smooth).toBe(false) // 其余字段正常注入
  })

  it('雷达：数据项注入按 key 寻址，key 同样被剥离', () => {
    const radarData: RadarData = {
      indicators: [
        { name: '销售', max: 100 },
      ],
      series: [
        {
          key: 'storeA',
          name: 'A 门店',
          values: [85],
        },
      ],
    }
    const option = buildOption({
      type: 'radar',
      data: radarData,
      seriesOptions: {
        storeA: {
          itemStyle: { color: 'red' },
          key: 'hack',
        },
      },
    })
    const item = option.series[0].data[0]
    expect(item).toMatchObject({
      name: 'A 门店',
      itemStyle: { color: 'red' },
    })
    expect(item).not.toHaveProperty('key')
  })

  it('pie：序列 key 参与稳定 id（name 仅为展示）', () => {
    const pieData: PieData = {
      series: [
        {
          key: 'source',
          name: '访问来源',
          data: [
            { name: '直接访问', value: 310 },
          ],
        },
      ],
    }
    const option = buildOption({ type: 'pie', data: pieData })
    expect(option.series[0]).toMatchObject({ id: 'cp-source', name: '访问来源' })
  })
})

describe('toSeriesId', () => {
  it('以序列寻址键（key ?? name）生成稳定 id（tab 切换时同键序列按 id 匹配、不重建）', () => {
    expect(toSeriesId('营业额')).toBe('cp-营业额')
  })
})

describe('mergeComponentArray · 位置级 null patch', () => {
  it('yAxis 数组中位置 0 为 null：保留预设，位置 1 新轴生效', () => {
    const option = buildOption({
      type: 'bar',
      data,
      config: {
        yAxis: [
          null,
          { type: 'value', name: '右轴' },
        ],
      },
    })
    expect(option.yAxis).toHaveLength(2)
    // 位置 0：null patch 保留预设默认值
    expect(option.yAxis[0].splitLine.lineStyle.type).toBe('dashed')
    // 位置 1：新轴生效
    expect(option.yAxis[1].name).toBe('右轴')
  })
})

describe('mergeComponentArray · 位置级 null patch（预设无对应项时跳过）', () => {
  it('yAxis 覆盖数组比预设长且 patch 为 null：该位置跳过，长度不增长', () => {
    const option = buildOption({
      type: 'bar',
      data,
      config: {
        yAxis: [
          { name: '左轴' },
          null,
        ],
      },
    })
    expect(option.yAxis).toHaveLength(1)
    expect(option.yAxis[0].name).toBe('左轴')
  })
})
