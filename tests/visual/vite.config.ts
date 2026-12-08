import { fileURLToPath } from 'node:url'
/**
 * 视觉回归夹具的 dev server 配置（由 Playwright webServer 拉起，不用于构建）。
 * 端口与 playground（5188）、docs dev（5173）错开，避免并行开发时互相占用。
 */
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  root: fileURLToPath(new URL('./fixture', import.meta.url)),
  plugins: [
    vue(),
  ],
  server: {
    port: 5199,
    strictPort: true,
  },
})
