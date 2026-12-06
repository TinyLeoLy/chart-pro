<!-- 热力图：x/y 双类目 + [x 下标, y 下标, 值] 三元组；visualMap 颜色梯度取自主题调色板 -->
<script setup lang="ts">
import { HEATMAP_DATA } from '../../playground/mock-data'
import { ChartPro } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const heatmapData = HEATMAP_DATA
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
