import process from 'node:process'
import { defineConfig } from '@playwright/test'

/**
 * 视觉回归（Playwright）配置。
 *
 * 跨平台快照策略：
 * - 基线只由 CI Linux 生成（visual-baselines 工作流，手动触发），本地 Windows 不产出基线；
 * - snapshotPathTemplate 去掉了默认模板里的 {platform}——两个平台比对同一份 Linux 基线；
 * - 跨平台残差（字体光栅化 / 抗锯齿）由 maxDiffPixelRatio 容差吸收，真正的视觉回归
 *   （配色错、元素缺失）远超容差，不会被放过。
 */
export default defineConfig({
  testDir: 'tests/visual',
  fullyParallel: true,
  timeout: 30000,
  reporter: 'list',
  use: {
    viewport: { width: 640, height: 480 },
    deviceScaleFactor: 1,
    colorScheme: 'light',
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      maxDiffPixelRatio: 0.02,
    },
  },
  webServer: {
    command: 'npx vite --config tests/visual/vite.config.ts',
    port: 5199,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
  snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
})
