<!-- 隐藏 tab 中的图表：auto-fit 下隐藏容器不初始化，tab 激活后 ResizeObserver 首帧回调自动 init -->
<script setup lang="ts">
import type { CategoryChartData } from '../../src/index'
import { onMounted, ref, watch } from 'vue'
import { genCategories, genSeries } from '../../playground/mock-data'
import { ChartPro } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const activeTab = ref<'chart' | 'table'>('table') // 初始停在明细 tab：图表从未显示过
const chartRef = ref<InstanceType<typeof ChartPro> | null>(null)
const inited = ref(false)

const data: CategoryChartData = {
  x: genCategories(6),
  series: [
    genSeries('销售额', 6, 200, 'sales'),
  ],
}

// getChart() 在初始化前返回 null，以此判定图表是否已初始化；
// RO 回调是异步首帧触发，切换后稍等一拍再读状态
function refreshStatus() {
  window.setTimeout(() => {
    inited.value = (chartRef.value?.getInstance()?.getChart() ?? null) !== null
  }, 300)
}

onMounted(refreshStatus)
watch(activeTab, refreshStatus)
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" :class="{ active: activeTab === 'chart' }" @click="activeTab = 'chart'">
        图表 tab
      </button>
      <button class="demo__btn" :class="{ active: activeTab === 'table' }" @click="activeTab = 'table'">
        明细 tab
      </button>
      <span class="demo__tag">图表状态：{{ inited ? '已初始化' : '未初始化' }}</span>
    </div>
    <div v-show="activeTab === 'chart'" class="demo__chart">
      <ChartPro ref="chartRef" type="bar" :data="data" :theme="theme" />
    </div>
    <div v-show="activeTab === 'table'" class="demo__table">
      明细 tab：图表面板处于隐藏状态，容器尺寸为 0，不会初始化。切回「图表 tab」后自动完成初始化，无需任何手动处理。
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

.demo__tag {
 font-size: 12px;
 color: var(--vp-c-text-2);
}

.demo__chart {
 flex: 1;
 min-height: 280px;
}

.demo__table {
 min-height: 280px;
 display: flex;
 align-items: center;
 justify-content: center;
 border: 1px dashed var(--vp-c-divider);
 border-radius: 8px;
 padding: 24px;
 font-size: 13px;
 color: var(--vp-c-text-2);
}
</style>
