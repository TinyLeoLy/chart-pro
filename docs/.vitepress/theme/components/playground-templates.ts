/**
 * 演练场模板：可编辑的 ChartPro props 对象字面量（docs/guide/playground.md 使用）。
 * code 为自包含代码（数据写死、不 import mock-data），用户可整段拷回业务项目直接使用；
 * 注释同时承担「字段引导」职责（左侧编辑器里即改即看）。
 */

export interface PlaygroundTemplate {
  id: string
  title: string
  /** 对应 docs/demos/ 下的 demo 文件名（不含 .vue），供 DemoContainer「在演练场编辑」入口反查 */
  demo?: string
  code: string
}

export const playgroundTemplates: PlaygroundTemplate[] = [
  {
    id: 'bar-basic',
    title: '基础柱状图',
    demo: 'BarBasic',
    code: `{
  // 图表类型：bar / line / pie / radar / heatmap / treemap
  type: 'bar',
  // 数据格式（类目型）：x + series；序列按 key 寻址（缺省用 name）
  data: {
    x: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '销售额', key: 'sales', values: [120, 200, 150, 180, 220, 170] },
      { name: '利润', key: 'profit', values: [45, 66, 58, 71, 88, 76] },
    ],
  },
  // 整图配置：原生 echarts 字段直通，预设打底
  config: {
    yAxis: { name: '（万元）' },
  },
  // 序列级配置：按寻址键注入原生字段
  seriesOptions: {},
}`,
  },
  {
    id: 'line-basic',
    title: '基础折线图',
    demo: 'LineBasic',
    code: `{
  type: 'line',
  data: {
    x: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月'],
    series: [
      { name: '营业额', key: 'turnover', values: [82, 93, 90, 93, 129, 133, 132, 141] },
      { name: '利润', key: 'profit', values: [30, 42, 39, 50, 63, 58, 66, 72] },
    ],
  },
  // 面积填充：经 seriesOptions 按序列注入 areaStyle
  seriesOptions: {
    turnover: { areaStyle: {} },
  },
}`,
  },
  {
    id: 'mixed',
    title: '柱线混合与双 y 轴',
    demo: 'SeriesOptionsMixed',
    code: `{
  type: 'bar',
  data: {
    x: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [
      { name: '销量', key: 'sales', values: [320, 302, 341, 374, 390, 450] },
      { name: '利润率', key: 'rate', values: [8.2, 9.1, 8.7, 10.2, 11.3, 12.6] },
    ],
  },
  // 双 y 轴：整图配轴（数组即多轴，原生 echarts 字段）
  config: {
    yAxis: [
      { name: '（万件）' },
      { name: '（%）', position: 'right', splitLine: { show: false } },
    ],
  },
  // 柱线混合：某条序列覆盖为折线并挂到右轴
  seriesOptions: {
    rate: { type: 'line', yAxisIndex: 1 },
  },
}`,
  },
  {
    id: 'pie-ring',
    title: '饼图与环形',
    demo: 'PieRingToggle',
    code: `{
  type: 'pie',
  // 饼图数据：扇区集合即一条序列的 data
  data: {
    series: [
      {
        name: '访问来源',
        data: [
          { name: '直接访问', value: 335 },
          { name: '搜索引擎', value: 620 },
          { name: '外部链接', value: 210 },
          { name: '邮件营销', value: 135 },
        ],
      },
    ],
  },
  // 环形：radius 原生字段直通（内半径 45%，外半径 70%）
  seriesOptions: {
    访问来源: { radius: ['45%', '70%'] },
  },
}`,
  },
  {
    id: 'gradient',
    title: '渐变配色',
    demo: 'Gradient',
    code: `{
  type: 'bar',
  data: {
    x: ['1月', '2月', '3月', '4月', '5月', '6月'],
    series: [{ name: '销售额', key: 'sales', values: [120, 200, 150, 180, 220, 170] }],
  },
  seriesOptions: {
    sales: {
      // echarts 原生渐变对象直接写在颜色字段上（柱体纵向渐变）
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#5470c6' },
            { offset: 1, color: 'rgba(84, 112, 198, 0.25)' },
          ],
        },
      },
    },
  },
}`,
  },
  {
    id: 'radar',
    title: '雷达图',
    demo: 'Radar',
    code: `{
  type: 'radar',
  // 雷达数据：indicators 定义维度，values 与指标一一对应
  data: {
    indicators: [
      { name: '销售', max: 100 },
      { name: '管理', max: 100 },
      { name: '技术', max: 100 },
      { name: '客服', max: 100 },
      { name: '研发', max: 100 },
      { name: '市场', max: 100 },
    ],
    series: [
      { name: '预算分配', key: 'budget', values: [65, 70, 80, 60, 75, 68] },
      { name: '实际开销', key: 'actual', values: [80, 62, 88, 72, 90, 75] },
    ],
  },
}`,
  },
  {
    id: 'heatmap',
    title: '热力图',
    demo: 'Heatmap',
    code: `{
  type: 'heatmap',
  // 热力图数据：x/y 双类目 + [x 下标, y 下标, 值] 三元组
  data: {
    x: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    y: ['0点', '4点', '8点', '12点', '16点', '20点'],
    series: [
      {
        name: '活跃度',
        data: [
          [0, 0, 5], [1, 0, 2], [2, 0, 4], [3, 0, 8], [4, 0, 6], [5, 0, 3], [6, 0, 7],
          [0, 1, 3], [1, 1, 1], [2, 1, 6], [3, 1, 9], [4, 1, 5], [5, 1, 2], [6, 1, 8],
          [0, 2, 7], [1, 2, 5], [2, 2, 9], [3, 2, 6], [4, 2, 4], [5, 2, 3], [6, 2, 5],
          [0, 3, 8], [1, 3, 6], [2, 3, 10], [3, 3, 9], [4, 3, 7], [5, 3, 4], [6, 3, 6],
          [0, 4, 9], [1, 4, 7], [2, 4, 8], [3, 4, 10], [4, 4, 6], [5, 4, 5], [6, 4, 7],
          [0, 5, 6], [1, 5, 4], [2, 5, 7], [3, 5, 8], [4, 5, 9], [5, 5, 6], [6, 5, 9],
        ],
      },
    ],
  },
}`,
  },
  {
    id: 'raw-dataset',
    title: 'raw 模式（dataset / encode）',
    demo: 'RawMode',
    code: `{
  // raw 模式：config 即 echarts option 本体，预设与主题仍打底
  type: 'line',
  mode: 'raw',
  config: {
    dataset: {
      source: [
        ['月份', '收入'],
        ['1月', 120],
        ['2月', 200],
        ['3月', 150],
        ['4月', 180],
        ['5月', 220],
        ['6月', 170],
      ],
    },
    xAxis: { type: 'category' },
    yAxis: {},
    series: [{ type: 'line', encode: { x: 0, y: 1 } }],
  },
}`,
  },
]

/** demo 文件名（不含 .vue）→ 演练场模板 id，供 DemoContainer「在演练场编辑」入口跳转 */
export const demoTemplateMap: Record<string, string> = Object.fromEntries(
  playgroundTemplates.filter(tpl => tpl.demo).map(tpl => [tpl.demo as string, tpl.id]),
)
