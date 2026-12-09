<!-- 序列级配置 seriesOptions：按寻址键 key 覆盖 type / yAxisIndex 实现柱线混合，itemStyle 回调高亮峰值柱 -->
<script setup lang="ts">
import type { CategoryChartData, TSeriesOptions } from 'chart-pro'
import { ChartPro, getTheme } from 'chart-pro'
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const highlight = ref(false)
const data: CategoryChartData = {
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
    {
      name: '利润率',
      key: 'profitRate',
      values: [26, 32, 28, 35, 30, 34, 31],
    },
  ],
}
const salesValues = data.series[0].values as number[]
const peakIndex = salesValues.indexOf(Math.max(...salesValues))

// 序列色显式取自主题调色板（不依赖 echarts 的调色板分配顺序——
// 显式 itemStyle.color 的序列不消耗调色板槽位，会让后续继承色序列错位取 palette[0] 撞色）
const palette = computed(() => getTheme(props.theme).palette)

// 按序列寻址键（key ?? name）注入原生 echarts 序列字段：类型覆盖 + 右轴；
// 峰值高亮用 itemStyle 回调（dataIndex 可用）。
// ★ seriesOptions 是合并语义：关闭高亮不能靠「删掉 patch」——echarts 合并不删除已注入字段，
//   必须显式恢复基色（开关型样式定制的通用写法：开 = 回调，关 = 常量基色）。
const seriesOptions = computed<TSeriesOptions>(() => ({
  profitRate: {
    type: 'line',
    yAxisIndex: 1,
    smooth: true,
    color: palette.value[1],
  },
  sales: {
    itemStyle: {
      color: highlight.value
        ? ({ dataIndex }: { dataIndex: number }) =>
            dataIndex === peakIndex
              ? '#F7BA1E'
              : palette.value[0]
        : palette.value[0],
    },
  },
}))

// 双 y 轴：config 顶层直通（yAxis 数组按位置合并进预设，多出的第二轴直接生效）；
// 次轴惯例隐藏分隔线（左轴虚线为唯一网格线，避免实线叠画）；
// 图例水平居中；右轴 name '%' 用 align:'left' + 左内边距 8 与刻度数字左对齐
// （name 默认居中于轴线，会偏左半个刻度宽；padding 8 对齐 axisLabel 的默认 margin）
const config = {
  legend: { left: 'center' },
  yAxis: [
    {},
    {
      type: 'value',
      name: '%',
      position: 'right',
      splitLine: { show: false },
      nameTextStyle: {
        align: 'left',
        padding: [0, 0, 0, 8],
      },
    },
  ],
}
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" :class="{ active: highlight }" @click="highlight = !highlight">
        高亮峰值柱：{{ highlight ? '开' : '关' }}
      </button>
      <span class="demo__tag">seriesOptions：{{ highlight ? '利润率折线+右轴 · 销售额峰值回调' : '利润率折线+右轴' }}</span>
    </div>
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
