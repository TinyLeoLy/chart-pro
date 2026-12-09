<!-- useChart 运行期配置：config / seriesOptions 为快照，支持增量合并、null 删除、reset 回滚 -->
<script setup lang="ts">
import type { CategoryChartData } from 'chart-pro'
import { useChart } from 'chart-pro'
import { computed, ref, watch } from 'vue'

const props = withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

/** 数据量较大（缩放条有意义的场景）；key 为稳定寻址标识，name 仅为展示 */
const data: CategoryChartData = {
  x: Array.from({ length: 14 }, (_, i) => `${i + 1}日`),
  series: [
    {
      name: '事件数量',
      key: 'eventCount',
      values: [
        48,
        62,
        55,
        71,
        58,
        76,
        63,
        82,
        67,
        88,
        72,
        94,
        77,
        99,
      ],
    },
    {
      name: '办结数量',
      key: 'doneCount',
      values: [
        35,
        44,
        39,
        52,
        41,
        57,
        46,
        63,
        49,
        68,
        52,
        74,
        56,
        81,
      ],
    },
  ],
}

// 创建期入参即初始快照：轴名（万）、「事件数量」按 key 注入柱宽 24
const chart = useChart({
  type: 'bar',
  config: {
    yAxis: { name: '（万）' },
  },
  seriesOptions: {
    eventCount: { barMaxWidth: 24 },
  },
  initialData: data,
  theme: props.theme,
})

// 主题切换联动：遮罩即时变色，图表配色随 option 重建带入
watch(
  () => props.theme,
  theme => chart.setTheme(theme),
)

const zoomOn = ref(false)
const lineOn = ref(false)
const axisRenamed = ref(false)

const stateLabel = computed(
  () => `轴名${axisRenamed.value ? '（个）' : '（万）'} · ${zoomOn.value ? '有缩放' : '无缩放'} · ${lineOn.value ? '折线' : '柱状'}`,
)

/** 增量合并：只写轴名，快照里已设的其他字段（缩放条/grid）原样保留 */
function renameAxis() {
  axisRenamed.value = !axisRenamed.value
  chart.setConfig({
    yAxis: {
      name: axisRenamed.value ? '（个）' : '（万）',
    },
  })
}

/** 开：增量加缩放条并给 grid 让位；关：null 显式删除——缩放条随 replaceMerge 移除，grid 覆盖同步删除回落预设 */
function toggleZoom() {
  zoomOn.value = !zoomOn.value
  if (zoomOn.value) {
    chart.setConfig({
      dataZoom: [
        { type: 'slider', height: 18, bottom: 10 },
      ],
      grid: { bottom: 50 },
    })
  }
  else {
    chart.setConfig({ dataZoom: null, grid: null })
  }
}

/** 序列类型切换：目标类型预设打底（折线自带 smooth/symbol）；null 删除该序列注入，回落柱状模板 */
function toggleLine() {
  lineOn.value = !lineOn.value
  chart.setSeriesOptions(lineOn.value
    ? {
        eventCount: { type: 'line' },
      }
    : { eventCount: null })
}

/** 整体替换快照；不传 = 回滚创建期 config / seriesOptions */
function resetAll() {
  chart.resetConfig()
  chart.resetSeriesOptions()
  axisRenamed.value = false
  zoomOn.value = false
  lineOn.value = false
}
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" @click="renameAxis">
        setConfig 改轴名
      </button>
      <button class="demo__btn" @click="toggleZoom">
        {{ zoomOn ? 'setConfig dataZoom:null' : 'setConfig 开缩放条' }}
      </button>
      <button class="demo__btn" @click="toggleLine">
        {{ lineOn ? 'setSeriesOptions null 还原柱' : 'setSeriesOptions 柱→线' }}
      </button>
      <button class="demo__btn" @click="resetAll">
        reset 回滚创建期
      </button>
      <span class="demo__tag">当前：{{ stateLabel }}</span>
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

.demo__tag {
 font-size: 12px;
 color: var(--vp-c-text-2);
}

.demo__chart {
 flex: 1;
 min-height: 0;
}
</style>
