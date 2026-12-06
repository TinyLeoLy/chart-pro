/** 浅色主题 token 集合（schema 见 types/theme.ts） */
import type { TThemeTokens } from '../types/theme'

const light: TThemeTokens = {
  palette: [
    '#3370FF',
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
  legendTextColor: '#4E5969',
  legendIconBorderColor: '#FFFFFF',
  axisLabelColor: '#595962',
  axisNameColor: '#595962',
  axisLineColor: '#D9D9D9',
  seriesLabelColor: '#595962',
  splitLineColor: '#E5E6EB',
  tooltipBgColor: '#FFFFFF',
  tooltipTextColor: '#303133',
  tooltipBorderColor: '#E5E6EB',
  tooltipExtraCssText: 'box-shadow: 0px 2px 8px 0px rgba(0,0,0,0.15);',
  emptyBgColor: '#FFFFFF',
  emptyTextColor: '#8E9095',
  loadingColor: '#3370FF',
  loadingTextColor: '#303133',
  loadingMaskColor: 'rgba(255, 255, 255, 0.8)',
}

export default light
