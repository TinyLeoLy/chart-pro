/** 深色主题 token 集合（schema 见 types/theme.ts） */
import type { TThemeTokens } from '../types/theme'

const dark: TThemeTokens = {
  palette: [
    '#4E83FF',
    '#53CDCD',
    '#F7BA1E',
    '#9580FF',
    '#3491FA',
    '#F075CD',
    '#FCA65F',
    '#FF8066',
    '#21E5A3',
    '#66CCFF',
  ],
  legendTextColor: '#DCDEE9',
  legendIconBorderColor: 'transparent',
  axisLabelColor: '#DCDEE9',
  axisNameColor: '#DCDEE9',
  axisLineColor: '#4D555A',
  seriesLabelColor: '#DCDEE9',
  splitLineColor: '#465664',
  tooltipBgColor: '#232A35',
  tooltipTextColor: '#DCDEE9',
  tooltipBorderColor: '#4D555A',
  // 深色浮层自带边框与深底，不加阴影（对齐新设计；需要时业务可经主题覆盖）
  tooltipExtraCssText: '',
  emptyBgColor: '#171E29',
  emptyTextColor: '#8E95A5',
  loadingColor: '#4E83FF',
  loadingTextColor: '#DCDEE9',
  loadingMaskColor: 'rgba(23, 30, 41, 0.8)',
}

export default dark
