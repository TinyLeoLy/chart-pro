<!-- 环形图 · 中心总量与图例清单（大屏常用形态）：createCenterTotalLabel 生成圆心总量文案，
     createSummaryLegend 生成右侧清单图例（名称 / 数值 / 占比三列对齐） -->
<script setup lang="ts">
import type { PieData, TSeriesOptions } from 'chart-pro'
import { ChartPro, createCenterTotalLabel, createSummaryLegend, getTheme } from 'chart-pro'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

/** 演示数据：访问来源占比（业务里由接口返回）；key 为稳定寻址标识（seriesOptions 按它寻址） */
const PIE_SERIES_KEY = 'source'

const PIE_DATA: PieData = {
  series: [
    {
      key: PIE_SERIES_KEY,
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

const total = computed(() => PIE_DATA.series[0].data.reduce((sum, slice) => sum + (slice.value ?? 0), 0))

// 清单数据行（名称 + 数值；占比由构造器按合计算出）
const slices = PIE_DATA.series[0].data

// 业务侧适配：扇区携带 total / labelName 展示字段（合同校验只查 name / value，
// 附加字段原样透传到 echarts，中心 label 的 formatter 从 params.data 读取）
const chartData = computed<PieData>(() => ({
  series: [
    {
      key: PIE_DATA.series[0].key,
      name: PIE_DATA.series[0].name,
      data: PIE_DATA.series[0].data.map(slice => ({
        ...slice,
        total: total.value,
        labelName: '接入总量(条)',
      })),
    },
  ],
}))

// 定长图例列（对齐生产组件做法）：三列宽度固定，换数据时按最长名称微调即可
const COLUMNS = { name: 56, value: 56, percent: 56 }
// 圆环中心左移：给右侧图例让出视觉重量，使「环 + 图例」整体居中
const RING_CENTER = ['33%', '50%'] as const

// 序列形态：环形 + 中心 label（构造器生成：position center 原生定位圆心，富文本两行随主题联动）
const seriesOptions = computed<TSeriesOptions>(() => {
  const t = getTheme(props.theme)
  return {
    [PIE_SERIES_KEY]: {
      radius: ['62%', '80%'],
      center: RING_CENTER,
      avoidLabelOverlap: true,
      label: createCenterTotalLabel({
        total: total.value,
        labelName: '接入总量(条)',
        color: t.legendTextColor,
      }),
      labelLine: { show: false },
    },
  }
})

// 图例：清单式构造器（纵向靠右 + 富文本三列定宽，hover / 点击联动为 echarts 原生行为）
const config = computed(() => ({
  legend: createSummaryLegend(getTheme(props.theme), slices, { itemGap: 14, columns: COLUMNS }),
}))
</script>

<template>
  <div class="demo">
    <div class="demo__chart">
      <ChartPro type="pie" :data="chartData" :series-options="seriesOptions" :config="config" :theme="theme" />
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
</style>
