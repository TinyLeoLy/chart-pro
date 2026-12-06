/**
 * chartPro 库构建配置（产物供宿主安装消费；与 playground/docs 的构建互不相干）。
 *
 * 设计约定（呼应 docs/architecture.md 的分发策略）：
 * - preserveModules：保留 src 模块结构，宿主 tree-shaking 才能剔除未使用的入口（useChart / ChartEngine）；
 * - vue / echarts 全系 external：宿主使用自己的实例（呼应 peerDependencies），杜绝双实例；
 * - 双格式分两遍构建（ESM: .js / CJS: .cjs），用 mode 区分，避免 preserveModules 下命名冲突；
 * - d.ts 仅随 ESM 遍生成一次，cleanVueFileName 让 SFC 的类型文件名与源文件对齐。
 */
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig(({ mode }) => {
  const isCjs = mode === 'cjs'

  return {
    plugins: [
      vue(),
      dts({
        tsconfigPath: './tsconfig.json',

        include: ['src/**/*.ts', 'src/**/*.d.ts', 'src/**/*.vue'],
        exclude: ['src/**/*.spec.ts'],
        entryRoot: 'src',
        outDir: 'dist',
        cleanVueFileName: true,
      }),
    ],
    build: {
      outDir: 'dist',
      // ESM 遍清空重建；CJS 遍往同一 dist 追加，不能清空
      emptyOutDir: !isCjs,
      lib: {
        entry: fileURLToPath(new URL('./src/index.ts', import.meta.url)),
        formats: [
          isCjs ? 'cjs' : 'es',
        ],
      },
      rollupOptions: {
        external: (id: string) => id === 'vue' || /^echarts(?:\/|$)/.test(id),
        output: {
          preserveModules: true,
          preserveModulesRoot: 'src',
          entryFileNames: isCjs ? '[name].cjs' : '[name].js',
          chunkFileNames: isCjs ? '[name].cjs' : '[name].js',
        },
      },
    },
  }
})
