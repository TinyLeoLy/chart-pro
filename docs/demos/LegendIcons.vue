<!-- 柱线混合图的图例图标：LEGEND_ICONS.line 逐项指定折线项的图例图标 -->
<script setup lang="ts">
import type { CategoryChartData, TSeriesOptions } from 'chart-pro'
import { ChartPro, getTheme, LEGEND_ICONS } from 'chart-pro'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const data: CategoryChartData = {
  x: ['1日', '2日', '3日', '4日', '5日', '6日'],
  series: [
    {
      name: '销售额',
      key: 'sales',
      values: [186, 210, 195, 228, 202, 217],
    },
    {
      name: '利润率',
      key: 'profitRate',
      values: [26, 32, 28, 35, 30, 34],
    },
  ],
}

// 序列色显式取自主题调色板（与 SeriesOptionsMixed 相同的原因：避免继承色序列错位取 palette[0]）
const palette = computed(() => getTheme(props.theme).palette)

// 利润率覆盖为折线；图例图标默认跟随图表类型（柱状圆角方块），
// legend.data 第二项用 LEGEND_ICONS.line 指定为线条
const seriesOptions = computed<TSeriesOptions>(() => ({
  profitRate: {
    type: 'line',
    yAxisIndex: 1,
    smooth: true,
    color: palette.value[1],
  },
  sales: { color: palette.value[0] },
}))

const config = {
  legend: {
    left: 'center',
    data: [
      { name: '销售额' },
      { name: '利润率', icon: LEGEND_ICONS.line },
    ],
  },
  yAxis: [
    {},
    {
      type: 'value',
      position: 'right',
      splitLine: { show: false },
    },
  ],
}
</script>

<template>
  <div class="demo">
    <div class="demo__chart">
      <ChartPro type="bar" :data="data" :series-options="seriesOptions" :config="config" :theme="theme" />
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
