/** playground 独立 Vite 配置：与宿主项目端口隔离 */
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// demo 单源在 docs/demos/（与文档站共用同一份文件），alias 指向绝对路径保证越界解析稳定
export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@demos': fileURLToPath(new URL('../docs/demos', import.meta.url)),
      // demo 源码展示 `from 'chart-pro'`（与 npm 安装口径一致），构建时解析到仓库源码
      'chart-pro': fileURLToPath(new URL('../src/index.ts', import.meta.url)),
    },
  },
  server: {
    port: 5188,
    host: true,
  },
})
