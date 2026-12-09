<!-- tooltip 内容定制：createTooltipFormatter 逐项覆盖显示名 / 用色 / 单位 / marker，切换示例按钮查看各选项效果 -->
<script setup lang="ts">
import type { CategoryChartData, TChartConfig } from 'chart-pro'
import { ChartPro, createTooltipFormatter, getTheme } from 'chart-pro'
import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })
/** 演示组合：默认（预设装配）/ cb 逐项定制 / 文字跟随序列色 / 隐藏标题与 marker */
const MODES = [
  { key: 'default', label: '默认' },
  { key: 'customize', label: 'cb 逐项定制' },
  { key: 'seriesColor', label: '跟随序列色' },
  { key: 'plain', label: '无标题无 marker' },
] as const
type ModeKey = (typeof MODES)[number]['key']

const active = ref<ModeKey>('default')

/** 演示数据：三个价格序列（业务里由接口返回） */
const data: CategoryChartData = {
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
}

/** 当前模式对应的 config 片段（config 直通，formatter 为工厂产出的函数；token 随主题联动） */
const config = computed<TChartConfig>(() => {
  switch (active.value) {
    case 'customize':
      return {
        tooltip: {
          formatter: createTooltipFormatter(getTheme(props.theme), {
            // 逐项定制：重命名 / 追加单位 / 单条隐藏 marker
            cb: item => ({
              seriesName: item.seriesName === '批发价'
                ? '出厂批发价'
                : item.seriesName,
              unit: ' 元/kg',
              hideMarker: item.seriesName === '均价',
            }),
          }),
        },
      }
    case 'seriesColor':
      return {
        tooltip: {
          formatter: createTooltipFormatter(getTheme(props.theme), { colorImportant: false }),
        },
      }
    case 'plain':
      return {
        tooltip: {
          formatter: createTooltipFormatter(getTheme(props.theme), { hideTitle: true, hideMarker: true }),
        },
      }
    default:
      return {}
  }
})
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button
        v-for="mode in MODES"
        :key="mode.key"
        class="demo__btn"
        :class="{ active: active === mode.key }"
        @click="active = mode.key"
      >
        {{ mode.label }}
      </button>
      <span class="demo__tag">悬停图表查看 tooltip 效果</span>
    </div>
    <div class="demo__chart">
      <ChartPro type="line" :data="data" :config="config" :theme="theme" />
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
