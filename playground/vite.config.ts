/** playground 独立 Vite 配置：与宿主项目端口隔离 */
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
	plugins: [vue()],
	server: {
		port: 5188,
		host: true,
	},
});
