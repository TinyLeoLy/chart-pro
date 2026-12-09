<!-- 折线图 · tab 切换数据维度：序列数量 3→1→2、x 轴长度同时变化，旧序列与旧类目自动清除 -->
<script setup lang="ts">
import type { CategoryChartData } from 'chart-pro'
import { ChartPro, createRequestSequencer } from 'chart-pro'
import { ref } from 'vue'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

/** 演示数据：三个业务维度（序列数量与 x 轴长度各不相同，用于演示收缩与 x 轴残留修复） */
const DIMENSIONS: Record<string, { label: string, data: CategoryChartData }> = {
  price: {
    label: '单价',
    data: {
      x: [
        '1日',
        '2日',
        '3日',
        '4日',
        '5日',
        '6日',
        '7日',
        '8日',
      ],
      series: [
        {
          name: '批发价',
          key: 'wholesale',
          values: [20, 21, 19, 23, 20, 24, 22, 25],
        },
        {
          name: '零售价',
          key: 'retail',
          values: [27, 29, 26, 31, 28, 33, 30, 35],
        },
        {
          name: '均价',
          key: 'avgPrice',
          values: [23, 25, 22, 27, 24, 28, 26, 30],
        },
      ],
    },
  },
  turnover: {
    label: '营业额',
    data: {
      x: ['1日', '2日', '3日', '4日'],
      series: [
        {
          name: '门店营业额',
          key: 'storeTurnover',
          values: [286, 312, 295, 330],
        },
      ],
    },
  },
  visitors: {
    label: '客流',
    data: {
      x: ['1日', '2日', '3日', '4日', '5日', '6日'],
      series: [
        {
          name: '购物人数',
          values: [118, 132, 125, 140, 128, 146],
        },
        {
          name: '会员人数',
          values: [56, 64, 60, 70, 62, 74],
        },
      ],
    },
  },
}

const dimensionKeys = Object.keys(DIMENSIONS)
const active = ref(dimensionKeys[0])
const loading = ref(false)
const data = ref<CategoryChartData>(structuredClone(DIMENSIONS[dimensionKeys[0]].data))
const currentLabel = ref(DIMENSIONS[dimensionKeys[0]].label)
const sequencer = createRequestSequencer()

/** 切换维度：取数带时序控制，快速连点只应用最后一次响应 */
async function select(key: string) {
  active.value = key
  const token = sequencer.begin()
  loading.value = true
  // 模拟接口延迟（接真实业务时换成接口调用）
  const next = await new Promise<CategoryChartData>(resolve =>
    setTimeout(() => resolve(structuredClone(DIMENSIONS[key].data)), 600))
  if (sequencer.isStale(token))
    return
  data.value = next
  currentLabel.value = DIMENSIONS[key].label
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
        {{ DIMENSIONS[key].label }}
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
