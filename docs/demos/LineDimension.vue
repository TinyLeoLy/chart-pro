<!-- 折线图 · tab 切换数据维度：序列数量 3→1→2、x 轴长度同时变化，旧序列与旧类目自动清除 -->
<script setup lang="ts">
import type { CategoryChartData } from '../../src/index'
import { ref } from 'vue'
import { DIMENSIONS, fetchDimension } from '../../playground/mock-data'
import { ChartPro, createRequestSequencer } from '../../src/index'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const dimensionKeys = Object.keys(DIMENSIONS)
const active = ref(dimensionKeys[0])
const loading = ref(false)
const data = ref<CategoryChartData>(structuredClone(DIMENSIONS[dimensionKeys[0]]))
const currentLabel = ref(dimensionKeys[0])
const sequencer = createRequestSequencer()

/** 切换维度：取数带时序控制，快速连点只应用最后一次响应 */
async function select(key: string) {
  active.value = key
  const token = sequencer.begin()
  loading.value = true
  const next = await fetchDimension(key)
  if (sequencer.isStale(token))
    return
  data.value = next
  currentLabel.value = key
  loading.value = false
}
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button
        v-for="key in dimensionKeys"
        :key="key"
        class="demo__btn"
        :class="{ active: active === key }"
        @click="select(key)"
      >
        {{ key }}
      </button>
      <span class="demo__tag">当前：{{ currentLabel }}（快速连点只应用最后一次响应）</span>
    </div>
    <div class="demo__chart">
      <ChartPro type="line" :data="data" :loading="loading" :theme="theme" />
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
