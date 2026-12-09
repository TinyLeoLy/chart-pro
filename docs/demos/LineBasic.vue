<!-- 基础折线图：type="line" 与柱状图共用同一种数据格式，多条序列自动分配调色板配色 -->
<script setup lang="ts">
import type { CategoryChartData } from 'chart-pro'
import { ChartPro } from 'chart-pro'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const chartData: CategoryChartData = {
  x: [
    '1日',
    '2日',
    '3日',
    '4日',
    '5日',
    '6日',
    '7日',
    '8日',
  ],
  series: [
    // key 可选：稳定寻址标识（seriesOptions / setSeriesData 按它寻址）
    {
      name: '营业额',
      key: 'turnover',
      values: [280, 320, 295, 340, 310, 360, 330, 380],
    },
    {
      name: '利润',
      key: 'profit',
      values: [85, 92, 78, 96, 88, 102, 95, 110],
    },
  ],
}
</script>

<template>
  <div class="demo">
    <div class="demo__chart">
      <ChartPro type="line" :data="chartData" :theme="theme" />
    </div>
  </div>
</template>

<style scoped>
.demo {
 display: flex;
 flex-direction: column;
}

.demo__chart {
 flex: 1;
 min-height: 0;
}
</style>
