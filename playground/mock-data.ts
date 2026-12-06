/**
 * 演示用 mock 数据：模拟各项目形态各异的后端返回，
 * 统一由适配函数转换为 chartPro 的数据格式（库不感知后端格式）。
 */
import type {
  CategoryChartData,
  ChartSeriesItem,
  HeatmapData,
  PieData,
  RadarData,
  TreemapData,
} from '../src/index'

/** 生成 n 个日期类目 */
export function genCategories(n: number): string[] {
  return Array.from({ length: n }, (_, index) => `${index + 1}日`)
}

/** 生成一条有波动的命名序列（key 可选：稳定寻址标识，演示按 key ?? name 寻址） */
export function genSeries(name: string, n: number, base: number, key?: string): ChartSeriesItem {
  return {
    name,
    key,
    values: Array.from(
      { length: n },
      (_, index) => Math.round(base + Math.sin(index / 2) * base * 0.35 + (index % 3) * 3),
    ),
  }
}

/** 三个业务维度：序列数量与 x 轴长度各不相同（用于演示收缩与 x 轴残留修复） */
export const DIMENSIONS: Record<string, CategoryChartData> = {
  单价: {
    x: genCategories(8),
    series: [
      genSeries('批发价', 8, 20, 'wholesale'),
      genSeries('零售价', 8, 26, 'retail'),
      genSeries('均价', 8, 23, 'avgPrice'),
    ],
  },
  营业额: {
    x: genCategories(4),
    series: [
      genSeries('门店营业额', 4, 300, 'storeTurnover'),
    ],
  },
  客流: {
    x: genCategories(6),
    series: [
      genSeries('购物人数', 6, 120, 'visitors'),
      genSeries('会员人数', 6, 60, 'members'),
    ],
  },
}

/** 模拟后端接口：延迟后返回指定维度数据（慢接口用于演示竞态丢弃） */
export function fetchDimension(key: string, delay = 600): Promise<CategoryChartData> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(DIMENSIONS[key])), delay)
  })
}

/** 饼图：访问来源占比 */
export const PIE_DATA: PieData = {
  series: [
    {
      name: '访问来源',
      data: [
        { name: '直接访问', value: 310 },
        { name: '邮件营销', value: 274 },
        { name: '联盟广告', value: 235 },
        { name: '搜索引擎', value: 420 },
      ],
    },
  ],
}

/** 雷达图：两个门店的能力维度对比 */
export const RADAR_DATA: RadarData = {
  indicators: [
    { name: '销售', max: 100 },
    { name: '管理', max: 100 },
    { name: '技术', max: 100 },
    { name: '客服', max: 100 },
    { name: '研发', max: 100 },
  ],
  series: [
    {
      name: 'A 门店',
      values: [85, 70, 60, 90, 66],
    },
    {
      name: 'B 门店',
      values: [70, 88, 75, 62, 80],
    },
  ],
}

/** 热力图：一周 × 时段的客流热度（x 类目 / y 类目 / 三元组） */
export const HEATMAP_DATA: HeatmapData = {
  x: [
    '周一',
    '周二',
    '周三',
    '周四',
    '周五',
    '周六',
    '周日',
  ],
  y: ['上午', '下午', '晚间'],
  series: [
    {
      name: '客流热度',
      data: [
        [0, 0, 32],
        [0, 1, 58],
        [0, 2, 21],
        [1, 0, 46],
        [1, 1, 72],
        [1, 2, 34],
        [2, 0, 51],
        [2, 1, 66],
        [2, 2, 40],
        [3, 0, 38],
        [3, 1, 82],
        [3, 2, 55],
        [4, 0, 44],
        [4, 1, 90],
        [4, 2, 68],
        [5, 0, 76],
        [5, 1, 95],
        [5, 2, 88],
        [6, 0, 82],
        [6, 1, 97],
        [6, 2, 79],
      ],
    },
  ],
}

/** 矩形树图：库存层级（层级数据直通，合同即最小形态） */
export const TREEMAP_DATA: TreemapData = {
  series: [
    {
      name: '库存',
      data: [
        {
          name: '电子产品',
          children: [
            { name: '手机', value: 420 },
            { name: '笔记本', value: 260 },
            { name: '配件', value: 120 },
          ],
        },
        {
          name: '家居',
          children: [
            { name: '沙发', value: 180 },
            { name: '灯具', value: 90 },
          ],
        },
        { name: '食品', value: 150 },
      ],
    },
  ],
}
