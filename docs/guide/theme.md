# 主题与扩展

chartPro 内置 `light` / `dark` 两套主题，切换时不重建图表实例；业务主题通过 `registerTheme` 注册。图表的预设配色（序列调色板、坐标轴、tooltip、遮罩）都从主题 token 取值，注册自定义主题就是在定义这批 token。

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

通过 `<ChartPro :theme="isDark ? 'dark' : 'light'" ... />` 在运行时切换主题，切换过程不会重建实例；`useChart` 对应 `setTheme(name)`。

## token 说明

| token | 用途 |
| --- | --- |
| `palette` | 序列调色板（非空数组，业务未显式声明序列色时按序注入） |
| `legendTextColor` | 图例文字颜色 |
| `legendIconBorderColor` | 图例 icon 描边色 |
| `axisLabelColor` | 坐标轴标签颜色 |
| `axisNameColor` | 坐标轴名称颜色 |
| `axisLineColor` | 坐标轴轴线颜色 |
| `seriesLabelColor` | 数据标签与引导线颜色（当前用于饼图） |
| `splitLineColor` | 分隔线颜色 |
| `tooltipBgColor` | tooltip 浮层底色 |
| `tooltipTextColor` | tooltip 文字颜色 |
| `tooltipBorderColor` | tooltip 边框颜色 |
| `tooltipExtraCssText` | tooltip 浮层额外 CSS（阴影） |
| `emptyBgColor` | 空态遮罩底色 |
| `emptyTextColor` | 空态遮罩文案颜色 |
| `loadingColor` | loading 遮罩 spinner 颜色 |
| `loadingTextColor` | loading 遮罩文案颜色 |
| `loadingMaskColor` | loading 遮罩底色 |

token 只管配色。tooltip 的内容定制（显示名 / 单位 / marker）是另一回事，见[深度定制 · tooltip 内容定制](/guide/customization#tooltip-内容定制)；渐变、序列级样式同样见[深度定制](/guide/customization)。

`emptyTextColor` 同时是空态图的颜色来源。要对齐主题色，声明 CSS 变量 `--chart-pro-empty-color` 覆盖即可，见[深度定制 · 空态图与配色](/guide/customization#空态图与配色)。

## 接下来

- [ChartPro 组件](/components/chart-pro)：完整 props / events / 实例方法
- [示例总览](/guide/examples)：按能力浏览全部可运行示例
