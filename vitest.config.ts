import vue from '@vitejs/plugin-vue'
/**
 * chartPro 单测配置。
 *
 * 覆盖率阈值约定（与 docs/architecture.md 一致）：
 * - src/utils/**        ≥ 95%（纯函数，要求全分支覆盖）
 * - src/composables/**  ≥ 90%（分支 ≥ 85%）
 * - src/components/**   ≥ 75%（组件测试只验证行为契约，不追求渲染细节）
 * - 导出文件（index.ts）与类型文件不计入覆盖率
 */
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    vue(),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.ts'],
    include: ['src/**/*.spec.ts', 'tests/unit/**/*.spec.ts'],
    coverage: {
      // istanbul 插桩：直接对源码插桩，归因精确（v8 provider 的 sourcemap 重映射
      // 对部分文件会出现「函数已进入、语句体未覆盖」的伪影）
      provider: 'istanbul',
      include: ['src/utils/**', 'src/composables/**', 'src/components/**'],
      exclude: ['src/**/index.ts', 'src/**/*.d.ts', 'src/**/*.spec.ts'],
      thresholds: {
        'src/utils/**': {
          statements: 95,
          branches: 95,
          functions: 95,
          lines: 95,
        },
        'src/composables/**': {
          statements: 90,
          branches: 85,
          functions: 90,
          lines: 90,
        },
        'src/components/**': {
          statements: 75,
          branches: 75,
          functions: 75,
          lines: 75,
        },
      },
    },
  },
})
