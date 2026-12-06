<!-- raw 模式：dataset + encode，config 即 option 本体，预设网格 / tooltip 与主题配色仍然生效 -->
<script setup lang="ts">
import { ChartPro } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

// 原生 echarts 写法：dataset 表 + encode 维度映射；xAxis 无需 data（类目由 encode 维度提供）
const rawOption = {
  dataset: {
    source: [
      ['月份', '收入', '支出'],
      ['1月', 120, 80],
      ['2月', 200, 140],
      ['3月', 150, 90],
      ['4月', 180, 120],
    ],
  },
  xAxis: { type: 'category' },
  yAxis: {},
  series: [
    {
      type: 'line',
      name: '收入',
      encode: { x: 0, y: 1 },
      smooth: true,
    },
    {
      type: 'line',
      name: '支出',
      encode: { x: 0, y: 2 },
      smooth: true,
    },
  ],
}
</script>

<template>
  <div class="demo">
    <div class="demo__chart">
      <ChartPro type="line" mode="raw" :config="rawOption" :theme="theme" />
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
