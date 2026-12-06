<!-- 扩展图表：registerECharts 注册库未内置的 echarts 模块（须在首次渲染前），
     配合 mode="raw" 传原生 option；预设图例与主题调色板仍然生效 -->
<script setup lang="ts">
import { FunnelChart, GaugeChart } from 'echarts/charts'
import { computed } from 'vue'
import { ChartPro, getTheme, registerECharts } from '../../src/index'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

// 模块作用域执行：组件挂载（首次渲染）前完成注册
registerECharts([GaugeChart, FunnelChart])

// raw 模式下 echarts 自带的默认配色不随主题切换，取主题 token 显式指定
const gaugeOption = computed(() => {
  const tokens = getTheme(props.theme)
  return {
    legend: { show: false },
    // 覆盖预设 formatter：预设会把数据项名再输出一遍作为标题（「完成率 / 完成率: 72」），这里收敛为一行
    tooltip: {
      trigger: 'item',
      formatter: (params: { marker: string, name: string, value: number }) =>
        `${params.marker}${params.name}：${params.value}%`,
    },
    series: [
      {
        type: 'gauge',
        // raw 模式下序列名不会由数据格式生成：预设 tooltip 输出「数据项名 + 序列名: 值」，缺 name 会显示 echarts 兜底的 series[0]
        name: '完成率',
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        progress: { show: true, width: 12 },
        axisLine: {
          lineStyle: {
            width: 12,
            color: [
              [1, tokens.splitLineColor],
            ],
          },
        },
        axisTick: { show: false },
        splitLine: {
          length: 8,
          lineStyle: { width: 2, color: tokens.axisLabelColor },
        },
        axisLabel: { distance: 20, color: tokens.axisLabelColor, fontSize: 12 },
        pointer: { length: '60%', width: 4 },
        detail: {
          valueAnimation: true,
          fontSize: 28,
          color: tokens.axisLabelColor,
          offsetCenter: ['0%', '62%'],
        },
        data: [
          { value: 72, name: '完成率' },
        ],
      },
    ],
  }
})

// 图例改竖排放左侧、漏斗占右半边：预设的右上角横排图例在窄容器下会折行压到漏斗上
const funnelOption = {
  // 覆盖预设 formatter：漏斗关心占比，输出「环节: 数值（占比）」
  tooltip: {
    trigger: 'item',
    formatter: (params: { marker: string, name: string, value: number, percent?: number }) =>
      `${params.marker}${params.name}：${params.value}（${params.percent ?? 0}%）`,
  },
  legend: {
    right: 'auto',
    left: 8,
    top: 'middle',
    orient: 'vertical',
    itemGap: 12,
  },
  series: [
    {
      type: 'funnel',
      name: '转化漏斗',
      left: '30%',
      top: 16,
      bottom: 16,
      width: '64%',
      sort: 'descending',
      gap: 4,
      label: { show: true, position: 'inside' },
      labelLine: {
        length: 10,
        lineStyle: { width: 1, type: 'solid' },
      },
      itemStyle: { borderWidth: 0 },
      emphasis: {
        label: { fontSize: 16 },
      },
      data: [
        { value: 100, name: '访问' },
        { value: 76, name: '浏览' },
        { value: 48, name: '加购' },
        { value: 22, name: '下单' },
      ],
    },
  ],
}
</script>

<template>
  <div class="demo">
    <div class="demo__chart demo__grid">
      <ChartPro type="pie" mode="raw" :config="gaugeOption" :theme="theme" />
      <ChartPro type="pie" mode="raw" :config="funnelOption" :theme="theme" />
    </div>
  </div>
</template>

<style scoped>
.demo {
 display: flex;
 flex-direction: column;
 gap: 12px;
}

.demo__chart {
 flex: 1;
 min-height: 0;
}

.demo__grid {
 display: grid;
 grid-template-columns: 1fr 1fr;
 gap: 12px;
}
</style>
