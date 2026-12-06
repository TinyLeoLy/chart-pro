<!-- 基础柱状图：只传 type 和 data 两个 props；y 轴单位经 config 注入 -->
<script setup lang="ts">
import type { CategoryChartData } from '../../src/index'
import { genCategories, genSeries } from '../../playground/mock-data'
import { ChartPro } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const chartData: CategoryChartData = {
  x: genCategories(7),
  series: [
    genSeries('销售额', 7, 200),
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
