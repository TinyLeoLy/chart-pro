<!-- 基础柱状图：只传 type 和 data 两个 props；y 轴单位经 config 注入 -->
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
  ],
  series: [
    {
      name: '销售额',
      values: [186, 210, 195, 228, 202, 241, 217],
    },
  ],
}
</script>

<template>
  <div class="demo">
    <div class="demo__chart">
      <ChartPro
        type="bar"
        :data="chartData"
        :theme="theme"
        :config="{ yAxis: { name: '（万元）' } }"
      />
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
