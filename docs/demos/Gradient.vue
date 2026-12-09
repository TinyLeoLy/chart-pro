<!-- 渐变配色：linearGradient 生成 echarts 原生渐变对象，经 seriesOptions 注入柱体颜色；
     开关对照纯色与渐变两种赋值 -->
<script setup lang="ts">
import type { CategoryChartData, TSeriesOptions } from 'chart-pro'
import { ChartPro, getTheme, linearGradient } from 'chart-pro'
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const gradient = ref(true)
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
      key: 'sales',
      values: [186, 210, 195, 228, 202, 241, 217],
    },
  ],
}

// 纯色 ↔ 渐变都是显式赋值（seriesOptions 合并语义：覆盖即生效，不存在「删除后残留」问题）；
// 渐变色取主题调色板首色派生（本色 → 半透明），实际项目可按需扩展色标
const seriesOptions = computed<TSeriesOptions>(() => {
  const color = getTheme(props.theme).palette[0]
  return {
    sales: {
      itemStyle: {
        color: gradient.value
          ? linearGradient([
              { offset: 0, color },
              { offset: 1, color: `${color}4D` },
            ])
          : color,
      },
    },
  }
})
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" :class="{ active: gradient }" @click="gradient = !gradient">
        渐变：{{ gradient ? '开' : '关' }}
      </button>
      <span class="demo__tag">柱体纵向渐变：本色 → 半透明</span>
    </div>
    <div class="demo__chart">
      <ChartPro type="bar" :data="chartData" :series-options="seriesOptions" :theme="theme" />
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
 min-height: 0;
}
</style>
