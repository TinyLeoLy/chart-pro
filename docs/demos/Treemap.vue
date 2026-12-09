<!-- 矩形树图：层级数据直接作为序列 data 使用，节点面积按 value 映射 -->
<script setup lang="ts">
import type { TreemapData } from 'chart-pro'
import { ChartPro } from 'chart-pro'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

/** 演示数据：库存层级（层级数据直通，合同即最小形态） */
const treemapData: TreemapData = {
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
</script>

<template>
  <div class="demo">
    <div class="demo__chart">
      <ChartPro type="treemap" :data="treemapData" :theme="theme" />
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
