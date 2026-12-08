/**
 * 视觉回归矩阵：主题（light/dark）× 图表类型（6 种）× 三态（chart/loading/empty）。
 *
 * - chart 态 6 类型 × 2 主题 = 12 张；loading / empty 与类型无关，各 2 张，共 16 张快照；
 * - 夹具页（tests/visual/fixture）保证画面确定性，window.__cpReady 即渲染完成信号；
 * - 基线由 CI Linux 生成；本地运行与 Linux 基线比对，容差见 playwright.config.ts。
 */
import { expect, test } from '@playwright/test'

const TYPES = [
  'bar',
  'line',
  'pie',
  'radar',
  'heatmap',
  'treemap',
] as const
const THEMES = ['light', 'dark'] as const

async function renderAndScreenshot(page: import('@playwright/test').Page, snapshot: string, query: string) {
  await page.goto(`/index.html?${query}`)
  await page.waitForFunction('window.__cpReady === true')
  const box = page.getByTestId('chart-box')
  await expect(box).toBeVisible()
  await expect(box).toHaveScreenshot(snapshot)
}

test.describe('chart 态 × 类型 × 主题', () => {
  for (const theme of THEMES) {
    for (const type of TYPES) {
      test(`chart · ${type} · ${theme}`, async ({ page }) => {
        await renderAndScreenshot(page, `chart-${type}-${theme}.png`, `state=chart&type=${type}&theme=${theme}`)
      })
    }
  }
})

test.describe('loading / empty 态 × 主题', () => {
  for (const theme of THEMES) {
    test(`loading · ${theme}`, async ({ page }) => {
      await renderAndScreenshot(page, `loading-${theme}.png`, `state=loading&type=line&theme=${theme}`)
    })
    test(`empty · ${theme}`, async ({ page }) => {
      await renderAndScreenshot(page, `empty-${theme}.png`, `state=empty&type=line&theme=${theme}`)
    })
  }
})
