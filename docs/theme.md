# 主题与扩展

内置 `light` / `dark` 两套主题，`registerTheme` 可注册业务主题。token 即文档——每个字段的含义与默认值如下。

## 注册自定义主题

```ts
import { registerTheme } from '@/chartPro/src';

registerTheme('brand', {
	palette: ['#3370FF', /* ... */],          // 调色板：业务不传 color 时自动注入
	legendTextColor: '#4E5969',
	legendIconBorderColor: '#FFFFFF',         // 图例 icon 描边色（当前预设未启用描边，token 保留以维持 schema 稳定）
	axisLabelColor: '#595962',
	axisNameColor: '#595962',                  // 坐标轴轴名颜色（默认与轴标签色一致）
	axisLineColor: '#D9D9D9',
	seriesLabelColor: '#595962',              // 数据标签（label）与引导线颜色（当前用于饼图）
	splitLineColor: '#E5E6EB',
	tooltipBgColor: '#FFFFFF',
	tooltipExtraCssText: 'box-shadow: 0px 2px 8px 0px rgba(0,0,0,0.15);', // 浮层额外 CSS：light 默认阴影，dark 默认空串
	tooltipTextColor: '#303133',
	tooltipBorderColor: '#E5E6EB',
	emptyBgColor: '#FFFFFF',
	emptyTextColor: '#8E9095',
	loadingColor: '#3370FF',
	loadingTextColor: '#303133',
	loadingMaskColor: 'rgba(255,255,255,0.8)',
}); // 字段缺失或 palette 非法时拒绝注册并警告
```

## 切换主题

`<ChartPro :theme="isDark ? 'dark' : 'light'" ... />` 运行时切换，不重建实例；`useChart` 对应 `setTheme(name)`。

## token 说明

| token | 用途 |
| --- | --- |
| `palette` | 序列调色板（非空数组，业务未显式声明序列色时按序注入） |
| `legendTextColor` / `legendIconBorderColor` | 图例文字 / icon 描边色 |
| `axisLabelColor` / `axisNameColor` / `axisLineColor` | 坐标轴标签、轴名、轴线 |
| `seriesLabelColor` | 数据标签与引导线（当前用于饼图） |
| `splitLineColor` | 分隔线 |
| `tooltipBgColor` / `tooltipTextColor` / `tooltipBorderColor` / `tooltipExtraCssText` | tooltip 浮层底色、文字、边框与额外 CSS（阴影） |
| `emptyBgColor` / `emptyTextColor` | 空态遮罩底色与文案 |
| `loadingColor` / `loadingTextColor` / `loadingMaskColor` | loading 遮罩 spinner、文案与底色 |
