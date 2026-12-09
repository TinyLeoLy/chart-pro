<!-- 热力图：x/y 双类目 + [x 下标, y 下标, 值] 三元组；visualMap 颜色梯度取自主题调色板 -->
<script setup lang="ts">
import type { HeatmapData } from 'chart-pro'
import { ChartPro } from 'chart-pro'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

/** 演示数据：一周 × 时段的客流热度 */
const heatmapData: HeatmapData = {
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
</script>

<template>
  <div class="demo">
    <div class="demo__chart">
      <ChartPro type="heatmap" :data="heatmapData" :theme="theme" />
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
