<!-- 访问原生 echarts 实例：ref.getInstance().getChart() 导出 PNG 图片 -->
<script setup lang="ts">
import type { CategoryChartData } from '../../src/index'
import { ref } from 'vue'
import { genCategories, genSeries } from '../../playground/mock-data'
import { ChartPro } from '../../src/index'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const chartRef = ref<InstanceType<typeof ChartPro> | null>(null)

const data: CategoryChartData = {
  x: genCategories(6),
  series: [
    genSeries('销售额', 6, 200, 'sales'),
  ],
}

// 引擎 → 原生 echarts 实例：实例未初始化或已销毁时为 null
function exportPng() {
  const chart = chartRef.value?.getInstance()?.getChart()
  if (!chart)
    return
  const url = chart.getDataURL({
    type: 'png',
    pixelRatio: 2,
    backgroundColor: props.theme === 'dark'
      ? '#1e1e1e'
      : '#fff',
  })
  const a = document.createElement('a')
  a.href = url
  a.download = 'chart.png'
  a.click()
}
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" @click="exportPng">
        导出 PNG
      </button>
    </div>
    <div class="demo__chart">
      <ChartPro ref="chartRef" type="bar" :data="data" :theme="theme" />
    </div>
  </div>
</template>

<style scoped>
.demo {
 display: flex;
 flex-direction: column;
 gap: 12px;
}

.demo__toolbar {
 display: flex;
 align-items: center;
 flex-wrap: wrap;
 gap: 8px;
}

.demo__btn {
 padding: 4px 14px;
 border: 1px solid var(--vp-c-border);
 border-radius: 4px;
 background: var(--vp-c-bg);
 color: var(--vp-c-text-2);
 font-size: 13px;
 cursor: pointer;
}

.demo__btn:hover {
 color: var(--vp-c-brand-1);
 border-color: var(--vp-c-brand-1);
}

.demo__btn.active {
 color: var(--vp-c-brand-1);
 border-color: var(--vp-c-brand-1);
 background: var(--vp-c-brand-soft);
}

.demo__chart {
 flex: 1;
 min-height: 0;
}
</style>
