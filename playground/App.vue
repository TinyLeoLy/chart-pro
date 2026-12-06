<!-- ChartPro Playground：柱状图/折线图实践演示（未接入业务代码） -->
<script setup lang="ts">
// demo 单源在 docs/demos/（与文档站共用同一份文件，禁止复制副本），@demos 由 vite.config alias 指向
import BarBasicDemo from '@demos/BarBasic.vue'
import BarZoomDemo from '@demos/BarZoom.vue'
import ChartLinkDemo from '@demos/ChartLink.vue'
import DispatchActionDemo from '@demos/DispatchAction.vue'
import DonutSummaryDemo from '@demos/DonutSummary.vue'
import GetInstanceDemo from '@demos/GetInstance.vue'
import GradientDemo from '@demos/Gradient.vue'
import HeatmapDemo from '@demos/Heatmap.vue'
import HiddenTabDemo from '@demos/HiddenTab.vue'
import LegendIconsDemo from '@demos/LegendIcons.vue'
import LegendToggleDemo from '@demos/LegendToggle.vue'
import LineBasicDemo from '@demos/LineBasic.vue'
import LineDimensionDemo from '@demos/LineDimension.vue'
import PieDemo from '@demos/PieRingToggle.vue'
import RadarDemo from '@demos/Radar.vue'
import RawModeDemo from '@demos/RawMode.vue'
import RegisterDemo from '@demos/RegisterExtend.vue'
import SeriesOptionsDemo from '@demos/SeriesOptionsMixed.vue'
import StateThemeDemo from '@demos/ThreeStates.vue'
import TooltipFormatterDemo from '@demos/TooltipFormatter.vue'
import TreemapDemo from '@demos/Treemap.vue'
import UseChartDemo from '@demos/UseChartRace.vue'
import RuntimeConfigDemo from '@demos/UseChartRuntimeConfig.vue'
import { ref } from 'vue'

const theme = ref<'light' | 'dark'>('light')
function toggleTheme() {
  theme.value = theme.value === 'light'
    ? 'dark'
    : 'light'
}
</script>

<template>
  <div class="page" :class="`page--${theme}`">
    <header class="page-header">
      <div>
        <h1>ChartPro Playground</h1>
        <p>声明式图表实践场：数据格式 + 配置直通 + 状态管理 + 增删自动同步 + 请求时序控制</p>
      </div>
      <button class="demo-btn" @click="toggleTheme">
        主题：{{ theme }}
      </button>
    </header>

    <main class="page-body">
      <BarBasicDemo :theme="theme" />
      <LineBasicDemo :theme="theme" />
      <LineDimensionDemo :theme="theme" />
      <BarZoomDemo :theme="theme" />
      <SeriesOptionsDemo :theme="theme" />
      <GradientDemo :theme="theme" />
      <RawModeDemo :theme="theme" />
      <RegisterDemo :theme="theme" />
      <PieDemo :theme="theme" />
      <DonutSummaryDemo :theme="theme" />
      <RadarDemo :theme="theme" />
      <HeatmapDemo :theme="theme" />
      <TreemapDemo :theme="theme" />
      <StateThemeDemo :theme="theme" />
      <UseChartDemo :theme="theme" />
      <RuntimeConfigDemo :theme="theme" />
      <TooltipFormatterDemo :theme="theme" />
      <LegendToggleDemo :theme="theme" />
      <GetInstanceDemo :theme="theme" />
      <DispatchActionDemo :theme="theme" />
      <LegendIconsDemo :theme="theme" />
      <HiddenTabDemo :theme="theme" />
      <ChartLinkDemo :theme="theme" />
    </main>
  </div>
</template>

<style>
* {
 box-sizing: border-box;
 margin: 0;
 padding: 0;
}

body {
 font-family: 'HarmonyOS Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.page {
 min-height: 100vh;
 padding: 24px;
 transition: background 0.2s;
}

.page--light {
 background: #f5f7fa;
 color: #1d2129;
 --card-bg: #fff;
 /* demo 单源自 docs/demos/，样式依赖 VitePress 主题变量；playground 无站点主题，在此映射为本地配色 */
 --vp-c-bg: #ffffff;
 --vp-c-divider: #e2e2e3;
 --vp-c-border: #c2c2c4;
 --vp-c-text-2: rgba(60, 60, 67, 0.78);
 --vp-c-brand-1: #3370ff;
 --vp-c-brand-soft: rgba(51, 112, 255, 0.14);
}

.page--dark {
 background: #171e29;
 color: #dcdee9;
 --card-bg: #232a35;
 --vp-c-bg: #2e3644;
 --vp-c-divider: rgba(255, 255, 255, 0.12);
 --vp-c-border: rgba(255, 255, 255, 0.2);
 --vp-c-text-2: rgba(235, 235, 245, 0.6);
 --vp-c-brand-1: #6694ff;
 --vp-c-brand-soft: rgba(102, 148, 255, 0.28);
}

.page-header {
 display: flex;
 align-items: center;
 justify-content: space-between;
 margin-bottom: 20px;
}

.page-header h1 {
 font-size: 22px;
 margin-bottom: 6px;
}

.page-header p {
 font-size: 13px;
 opacity: 0.7;
}

.page-body {
 display: grid;
 grid-template-columns: repeat(auto-fit, minmax(480px, 1fr));
 gap: 16px;
}

/* demo 根类统一为 .demo（BEM），卡片壳在此补齐：demo 的 scoped 样式只管内部布局 */
.page-body > .demo {
 display: flex;
 flex-direction: column;
 gap: 12px;
 padding: 16px;
 border-radius: 8px;
 background: var(--card-bg);
 box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
 min-height: 380px;
}

.page--dark > .page-body > .demo {
 box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.demo-btn {
 padding: 5px 14px;
 font-size: 13px;
 border: 1px solid #3370ff;
 border-radius: 4px;
 background: transparent;
 color: #3370ff;
 cursor: pointer;
}

.demo-btn.active {
 background: #3370ff;
 color: #fff;
}

.demo-btn:hover {
 opacity: 0.85;
}
</style>
