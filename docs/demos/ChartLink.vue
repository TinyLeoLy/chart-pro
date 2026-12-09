<!-- 多图联动：group 相同的图表共享轴指示器 / tooltip / dataZoom，悬停与缩放同步 -->
<script setup lang="ts">
import type { CategoryChartData } from 'chart-pro'
import { ChartPro } from 'chart-pro'
import { ref } from 'vue'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

// 分组名相同的图表自动联动，先挂载的图表不需要知道后挂载的是谁
const GROUP = 'chart-link-demo'
const linked = ref(true)

const days = Array.from({ length: 15 }, (_, i) => `${i + 1}日`)
const panels: Array<{ key: string, label: string, type: 'bar' | 'line', data: CategoryChartData }> = [
  {
    key: 'flow',
    label: '流量（辆）',
    type: 'bar',
    data: {
      x: days,
      series: [
        {
          name: '流量',
          key: 'flow',
          values: [
            1750,
            1820,
            1780,
            1860,
            1810,
            1890,
            1840,
            1910,
            1870,
            1940,
            1900,
            1970,
            1930,
            2000,
            1960,
          ],
        },
      ],
    },
  },
  {
    key: 'speed',
    label: '平均车速（km/h）',
    type: 'line',
    data: {
      x: days,
      series: [
        {
          name: '平均车速',
          key: 'speed',
          values: [
            42,
            45,
            43,
            47,
            44,
            48,
            45,
            49,
            46,
            50,
            47,
            51,
            48,
            52,
            49,
          ],
        },
      ],
    },
  },
]

// 两张图布局保持一致，指示线与缩放条才能上下对齐：
// 序列名改由上方文字标注（隐藏图例腾出高度），底部留出缩放条位置；
// 左边距写死（关掉 containLabel）：默认会按各自 y 轴标签的宽度收缩，两张图标签位数不同，绘图区就错开了
const config = {
  legend: { show: false },
  grid: {
    left: 44,
    right: 16,
    top: 12,
    bottom: 36,
    containLabel: false,
  },
  dataZoom: [
    { type: 'slider', height: 14, bottom: 4 },
  ],
}
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" :class="{ active: linked }" @click="linked = !linked">
        联动：{{ linked ? '开' : '关' }}
      </button>
    </div>
    <div class="demo__charts">
      <section v-for="panel in panels" :key="panel.key" class="demo__panel">
        <p class="demo__label">
          {{ panel.label }}
        </p>
        <div class="demo__chart">
          <ChartPro
            :type="panel.type"
            :data="panel.data"
            :config="config"
            :group="linked ? GROUP : undefined"
            :theme="theme"
          />
        </div>
      </section>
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

.demo__charts {
 flex: 1;
 min-height: 0;
 display: grid;
 grid-template-rows: 1fr 1fr;
 gap: 8px;
}

.demo__panel {
 display: flex;
 flex-direction: column;
 min-height: 0;
}

.demo__label {
 margin: 0 0 4px 8px;
 font-size: 12px;
 color: var(--vp-c-text-2);
}

.demo__chart {
 flex: 1;
 min-height: 0;
}
</style>
