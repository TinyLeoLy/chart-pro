<!-- 基础折线图：type="line" 与柱状图共用同一种数据格式，多条序列自动分配调色板配色 -->
<script setup lang="ts">
import type { CategoryChartData } from '../../src/index'
import { genCategories, genSeries } from '../../playground/mock-data'
import { ChartPro } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const chartData: CategoryChartData = {
  x: genCategories(8),
  series: [
    genSeries('营业额', 8, 300, 'turnover'),
    genSeries('利润', 8, 90, 'profit'),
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
