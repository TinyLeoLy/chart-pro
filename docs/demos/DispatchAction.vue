<!-- 程序化交互：ref 上的 highlight / select / showTip 方法按序列名定位数据项并派发动作 -->
<script setup lang="ts">
import type { CategoryChartData } from '../../src/index'
import { computed, ref } from 'vue'
import { genCategories, genSeries } from '../../playground/mock-data'
import { ChartPro, getTheme } from '../../src/index'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const chartRef = ref<InstanceType<typeof ChartPro> | null>(null)
const selected = ref(false)

const data: CategoryChartData = {
  x: genCategories(6),
  series: [
    genSeries('销售额', 6, 200, 'sales'),
  ],
}

// 两种高亮状态的样式都是原生序列字段，色值取主题调色板：
// - emphasis：highlight 触发，与 hover 同状态，echarts 默认的 emphasis 效果很淡，这里显式换色；
// - select：select 触发，与 hover 解耦，选中后保持到 unselect；需开启 selectedMode。
//   echarts 给 bar 的 select 状态内置了近黑描边，需显式覆盖掉
const seriesOptions = computed(() => {
  const tokens = getTheme(props.theme)
  return {
    sales: {
      emphasis: {
        itemStyle: { color: tokens.palette[1] },
      },
      selectedMode: 'single',
      select: {
        itemStyle: { color: '#F7BA1E', borderWidth: 0, borderColor: 'transparent' },
      },
    },
  }
})

// highlight 与鼠标 hover 是同一个状态：鼠标划过图表再移开时会被 downplay 清掉
const highlightPeak = () => chartRef.value?.highlight({ series: 'sales', dataIndex: 2 })

// 点击柱子也会切换选中，这是 echarts 原生行为
function toggleSelect() {
  if (selected.value)
    chartRef.value?.unselect({ series: 'sales', dataIndex: 3 })
  else chartRef.value?.select({ series: 'sales', dataIndex: 3 })
  selected.value = !selected.value
}

// 程序化弹出某根柱子的 tooltip；鼠标在图表上移动时按原生行为更新或隐藏
const showTooltip = () => chartRef.value?.showTip({ series: 'sales', dataIndex: 1 })
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" @click="highlightPeak">
        highlight 第 3 根
      </button>
      <button class="demo__btn" :class="{ active: selected }" @click="toggleSelect">
        select 第 4 根：{{ selected ? '开' : '关' }}
      </button>
      <button class="demo__btn" @click="showTooltip">
        showTip 第 2 根
      </button>
      <button class="demo__btn" @click="chartRef?.hideTip()">
        hideTip
      </button>
    </div>
    <div class="demo__chart">
      <ChartPro ref="chartRef" type="bar" :data="data" :series-options="seriesOptions" :theme="theme" />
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
