<!-- 图例事件透传：@legendselectchanged 拿到图例选择状态，payload 为 echarts 原始事件对象 -->
<script setup lang="ts">
import type { CategoryChartData } from '../../src/index'
import { computed, ref } from 'vue'
import { genCategories, genSeries } from '../../playground/mock-data'
import { ChartPro } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const data: CategoryChartData = {
  x: genCategories(6),
  series: [
    genSeries('销售额', 6, 200, 'sales'),
    genSeries('利润率', 6, 30, 'profitRate'),
  ],
}

const hidden = ref<string[]>([])

// 点击图例项切换显隐，事件原样透传；payload 为 echarts 原始对象 { type, name, selected }
function onLegendChanged(payload: unknown) {
  const { selected } = payload as { selected: Record<string, boolean> }
  hidden.value = Object.keys(selected).filter(name => !selected[name])
}

const statusText = computed(() =>
  hidden.value.length
    ? `「${hidden.value.join('、')}」已隐藏`
    : '全部序列显示中',
)
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <span class="demo__tag">legendselectchanged：{{ statusText }}</span>
    </div>
    <div class="demo__chart">
      <ChartPro type="bar" :data="data" :theme="theme" @legendselectchanged="onLegendChanged" />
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

.demo__tag {
 font-size: 12px;
 color: var(--vp-c-text-2);
}

.demo__chart {
 flex: 1;
 min-height: 0;
}
</style>
