<!-- 柱状图 · 数据量切换：超过 12 条出现 dataZoom，切回少量数据时传 dataZoom: null 移除 -->
<script setup lang="ts">
import { computed, ref } from 'vue'
import { genCategories, genSeries } from '../../playground/mock-data'
import { ChartPro } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const sizes = [5, 12, 25]
const count = ref(12)
const hasZoom = computed(() => count.value > 12)
const data = computed(() => ({
  x: genCategories(count.value),
  series: [
    genSeries('事件数量', count.value, 40),
  ],
}))
const config = computed(() =>
// 显示缩放条时同步给网格让位（grid.bottom = 刻度文字区 + 滑块区），
// 否则滑块会压在 x 轴文字上并被容器底边裁切
  hasZoom.value
    ? {
        grid: { bottom: 50 },
        dataZoom: [
          { type: 'slider', height: 18, bottom: 20 },
        ],
      }
    : { dataZoom: null },
)
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button
        v-for="size in sizes"
        :key="size"
        class="demo__btn"
        :class="{ active: count === size }"
        @click="count = size"
      >
        {{ size }} 条
      </button>
      <span class="demo__tag">dataZoom：{{ hasZoom ? 'slider' : 'null（已移除）' }}</span>
    </div>
    <div class="demo__chart">
      <ChartPro type="bar" :data="data" :config="config" :theme="theme" />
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
