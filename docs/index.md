---
layout: home

hero:
  name: ChartPro
  text: 基于 echarts 的 Vue3 声明式图表组件
  tagline: 传入 type 和 data 渲染图表，loading、空态、主题切换、容器自适应都由组件处理
  image:
    src: /images/logo.png
    alt: ChartPro 图表组件
  actions:
    - theme: brand
      text: 快速上手
      link: /guide/quickstart
    - theme: alt
      text: 图表示例
      link: /guide/gallery
    - theme: alt
      text: ChartPro 组件
      link: /components/chart-pro

features:
  - icon:
      src: /images/feature-data-contract.png
      wrap: true
    title: 数据格式
    details: 每种图表类型一个数据形状（bar / line / pie / radar / heatmap / treemap），与后端格式解耦，序列名唯一、id 稳定。
  - icon:
      src: /images/feature-config-tiers.png
      wrap: true
    title: 配置分层
    details: data → seriesOptions → config → mode="raw"，按需逐级选用；数据格式之上全部使用原生 echarts 字段，组件不做配置翻译，也不引入自有 DSL。
  - icon:
      src: /images/feature-self-healing.png
      wrap: true
    title: 增删自动同步
    details: 序列或轴的数量减少时自动触发 replaceMerge，tab 切换、序列增减不会残留旧组件。
  - icon:
      src: /images/feature-lazy-init.png
      wrap: true
    title: 懒初始化
    details: 容器有实际尺寸后才初始化（ResizeObserver 驱动），弹性布局与隐藏 tab 不会遇到初始化竞态。
  - icon:
      src: /images/feature-three-states-solid.png
      wrap: true
    title: 状态管理
    details: loading / empty / chart 三种状态声明式互斥，遮罩显隐由组件内部处理，业务只传数据。
  - icon:
      src: /images/feature-theme-system.png
      wrap: true
    title: 主题系统
    details: light / dark 内置，registerTheme 可扩展；切换主题不重建实例。
---

<script setup>
import { onMounted, onBeforeUnmount } from 'vue';

// hero 配图按压效果：鼠标位于图片上方时，以图片中心为轴 rotateX/rotateY，
// 鼠标所在方向的边缘向屏幕内（纵深向下）按压——中心是旋转轴原点基本不动，
// 越靠近边缘位移越大，符合「四周明显、中间无效果」。
// 注意内联 transform 必须保留默认主题的 translate(-50%, -50%) 居中基准，
// 否则写 transform 的瞬间图片会跳位。
let teardown = null;

onMounted(() => {
 const img = document.querySelector('.VPHomeHero .image-src');
 if (!img) return;

 const onMove = (e) => {
  const rect = img.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const inside =
   e.clientX >= rect.left &&
   e.clientX <= rect.right &&
   e.clientY >= rect.top &&
   e.clientY <= rect.bottom;
  if (inside) {
   // 按压角随鼠标偏离中心的程度增大（归一化并 clamp 到边缘 ±1）
   const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width / 2)));
   const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height / 2)));
   img.style.transform = `translate(-50%, -50%) rotateX(${(-ny * 10).toFixed(2)}deg) rotateY(${(nx * 10).toFixed(2)}deg)`;
  } else {
   img.style.transform = '';
  }
 };

 window.addEventListener('mousemove', onMove, { passive: true });
 teardown = () => window.removeEventListener('mousemove', onMove);
});

onBeforeUnmount(() => teardown?.());
</script>
