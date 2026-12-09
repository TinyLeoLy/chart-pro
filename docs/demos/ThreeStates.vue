<!-- 状态切换与容器自适应：loading / 空态由 props 声明式驱动，拖动滑杆改变尺寸验证自动恢复 -->
<script setup lang="ts">
import type { CategoryChartData, TLoadingOption } from 'chart-pro'
import { ChartPro } from 'chart-pro'
import { computed, ref } from 'vue'

withDefaults(defineProps<{ theme?: string }>(), { theme: 'light' })

const loading = ref(false)
const empty = ref(false)
const width = ref(100)
const customImage = ref(false)
/** loadingOption 演示：自定义文案、字号与 spinner 尺寸，未传字段（配色等）沿用主题默认值 */
const customLoading = ref(false)
const loadingOption = computed<TLoadingOption | undefined>(() =>
  customLoading.value
    ? {
        text: '正在拉取数据…',
        fontSize: 16,
        spinnerRadius: 14,
        lineWidth: 5,
      }
    : undefined,
)
const normalData: CategoryChartData = {
  x: [
    '1日',
    '2日',
    '3日',
    '4日',
    '5日',
    '6日',
    '7日',
  ],
  series: [
    {
      name: '接入量',
      values: [42, 58, 51, 66, 48, 72, 55],
    },
    {
      name: '发布量',
      values: [28, 35, 31, 39, 33, 42, 36],
    },
  ],
}
const emptyData: CategoryChartData = { x: [], series: [] }

/** 自定义空态图演示：data URI SVG（无外网依赖）；实际业务传任意可访问的图片 URL 即可 */
const CUSTOM_EMPTY_IMAGE
  = `data:image/svg+xml;utf8,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="134" viewBox="0 0 220 134">
   <rect x="30" y="20" width="160" height="94" rx="14" fill="none" stroke="#3370FF" stroke-width="3" stroke-dasharray="8 6"/>
   <circle cx="110" cy="52" r="16" fill="#3370FF" opacity="0.25"/>
   <path d="M94 52l10 10 20-20" stroke="#3370FF" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
   <rect x="62" y="84" width="96" height="8" rx="4" fill="#3370FF" opacity="0.35"/>
  </svg>`,
    )}`

/** emptyImage 双语义演示：true → 内置空态图；string → 业务自定义 URL */
const emptyImage = computed<boolean | string>(() => (customImage.value ? CUSTOM_EMPTY_IMAGE : true))
</script>

<template>
  <div class="demo">
    <div class="demo__toolbar">
      <button class="demo__btn" :class="{ active: loading }" @click="loading = !loading">
        loading：{{ loading ? '开' : '关' }}
      </button>
      <button class="demo__btn" :class="{ active: empty }" @click="empty = !empty">
        空数据：{{ empty ? '开' : '关' }}
      </button>
      <button class="demo__btn" :class="{ active: customLoading }" @click="customLoading = !customLoading">
        loading 样式：{{ customLoading ? '自定义' : '默认' }}
      </button>
      <button v-if="empty" class="demo__btn" :class="{ active: customImage }" @click="customImage = !customImage">
        空态图：{{ customImage ? '自定义' : '内置' }}
      </button>
      <label class="demo__tag">
        容器宽度
        <input v-model.number="width" type="range" min="30" max="100">
        {{ width }}%
      </label>
    </div>
    <div class="demo__chart demo__flex">
      <div class="flex-child" :style="{ width: `${width}%` }">
        <ChartPro
          type="bar"
          :data="empty ? emptyData : normalData"
          :loading="loading"
          :loading-option="loadingOption"
          empty-text="该维度暂无数据"
          :empty-image="emptyImage"
          :theme="theme"
        />
      </div>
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
 display: inline-flex;
 align-items: center;
 gap: 6px;
}

.demo__chart {
 flex: 1;
 min-height: 0;
}

.demo__flex {
 display: flex;
}

.flex-child {
 height: 100%;
 transition: width 0.2s ease-out;
}
</style>
