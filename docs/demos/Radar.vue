<!-- 雷达图：indicators 定义维度，多序列对比；tooltip 按指标逐行展开，formatter 定制写法与其他类型一致 -->
<script setup lang="ts">
import type { RadarData } from 'chart-pro'
import { ChartPro, createTooltipFormatter, getTheme } from 'chart-pro'
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const withUnit = ref(false)

/** 演示数据：两个门店的能力维度对比 */
const radarData: RadarData = {
  indicators: [
    { name: '销售', max: 100 },
    { name: '管理', max: 100 },
    { name: '技术', max: 100 },
    { name: '客服', max: 100 },
    { name: '研发', max: 100 },
  ],
  series: [
    {
      name: 'A 门店',
      values: [85, 70, 60, 90, 66],
    },
    {
      name: 'B 门店',
      values: [70, 88, 75, 62, 80],
    },
  ],
}

// tooltip 定制与柱状/折线同构：同一工厂、同一 cb 语义（行名 = 指标名），主题随切换重建。
// ★ 雷达必须传 indicators（行名上下文）：缺失时维度数组会退化为 join 展示
const config = computed(() => ({
  tooltip: {
    formatter: createTooltipFormatter(getTheme(props.theme), {
      indicators: radarData.indicators,
      cb: withUnit.value
        ? () => ({ unit: ' 分' })
        : undefined,
    }),
  },
}))
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" :class="{ active: withUnit }" @click="withUnit = !withUnit">
        数值加单位：{{ withUnit ? '开' : '关' }}
      </button>
      <span class="demo__tag">tooltip cb：unit = ' 分'</span>
    </div>
    <div class="demo__chart">
      <ChartPro type="radar" :data="radarData" :config="config" :theme="theme" />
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
