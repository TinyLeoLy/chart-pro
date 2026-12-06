<!-- useChart 命令式入口：applyData 内置请求时序，慢接口响应自动丢弃 -->
<script setup lang="ts">
import { ref, watch } from 'vue'
import { fetchDimension } from '../../playground/mock-data'
import { useChart } from '../../src/index'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const appliedLabel = ref('（空）')
const chart = useChart({
  type: 'line',
  config: {
    yAxis: { name: '（万）' },
  },
  theme: props.theme,
})

// 主题切换联动：遮罩即时变色，图表配色随 option 重建带入
watch(
  () => props.theme,
  theme => chart.setTheme(theme),
)

/** 发起一次取数：applyData 内部完成时序控制与 loading 驱动 */
async function run(speed: 'slow' | 'fast') {
  appliedLabel.value = `${speed === 'slow'
    ? '客流'
    : '单价'} 请求中…`
  await chart.applyData(() => fetchDimension(speed === 'slow'
    ? '客流'
    : '单价', speed === 'slow'
    ? 1500
    : 300))
  appliedLabel.value = chart.data.value.series.map(item => item.name).join(' / ') || '（空）'
}
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" @click="run('slow')">
        慢请求(1.5s) · 客流
      </button>
      <button class="demo__btn" @click="run('fast')">
        快请求(0.3s) · 单价
      </button>
      <span class="demo__tag">当前数据：{{ appliedLabel }}</span>
    </div>
    <div class="demo__chart">
      <div :ref="chart.el" style="width: 100%; height: 100%" />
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

.demo__chart {
 flex: 1;
 min-height: 0;
}

.demo__tag {
 font-size: 12px;
 color: var(--vp-c-text-2);
}
</style>
