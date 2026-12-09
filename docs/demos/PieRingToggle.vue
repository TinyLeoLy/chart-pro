<!-- 饼图 · 占比与环形切换：seriesOptions 按寻址键 key 注入原生 radius 字段，一行切环形图 -->
<script setup lang="ts">
import type { PieData, TSeriesOptions } from 'chart-pro'
import { ChartPro } from 'chart-pro'
import { computed, ref } from 'vue'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const ring = ref(false)

/** 演示数据：访问来源占比（业务里由接口返回） */
const pieData: PieData = {
  series: [
    {
      key: 'source',
      name: '访问来源',
      data: [
        { name: '直接访问', value: 310 },
        { name: '邮件营销', value: 274 },
        { name: '联盟广告', value: 235 },
        { name: '搜索引擎', value: 420 },
      ],
    },
  ],
}

// 合同只提供扇区集合（name + value）；环形通过 seriesOptions 按寻址键注入
// radius: ['40%', '62%']——原生字段直通，不发明配置
const seriesOptions = computed<TSeriesOptions>(() =>
  ring.value
    ? {
        source: {
          radius: ['40%', '62%'] as const,
        },
      }
    : ({} as TSeriesOptions),
)
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" :class="{ active: ring }" @click="ring = !ring">
        {{ ring ? '环形图' : '标准饼图' }}
      </button>
    </div>
    <div class="demo__chart">
      <ChartPro type="pie" :data="pieData" :series-options="seriesOptions" :theme="theme" />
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
