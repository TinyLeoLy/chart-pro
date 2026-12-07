#!/usr/bin/env node
import { execSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
/**
 * 冒烟消费测试：以陌生用户身份验证发布产物在外部工程中可用。
 *
 * 流程：npm pack 出正式 tarball → 临时目录搭最小 Vue3+TS 宿主 → 安装 tarball →
 * 三层验证：tsc --noEmit（类型）/ node CJS require（运行时加载）/ vite build（bundler 解析）。
 *
 * 环境变量 SMOKE_KEEP=1 时保留临时宿主目录（调试用）。
 */
import process from 'node:process'

const root = resolve(process.cwd())
const keep = process.env.SMOKE_KEEP === '1'
function run(cmd, cwd, label) {
  console.log(`\n▶ ${label}\n  $ ${cmd}`)
  execSync(cmd, { cwd, stdio: 'inherit' })
}

// ① 打包正式 tarball（npm pack 会触发 prepare 构建，其日志混在 stdout，故用确定性文件名而非解析输出）
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const tarballName = `${pkg.name}-${pkg.version}.tgz`
const tarballPath = join(root, tarballName)
execSync('npm pack', { cwd: root, stdio: 'pipe' })
console.log(`\n▶ ① npm pack 完成：${tarballName}`)

// ② 临时宿主工程
const host = mkdtempSync(join(tmpdir(), 'chart-pro-smoke-'))
console.log(`▶ ② 宿主工程目录：${host}`)

writeFileSync(
  join(host, 'package.json'),
  JSON.stringify(
    {
      name: 'chart-pro-smoke-host',
      private: true,
      type: 'module',
      scripts: { build: 'vite build' },
      dependencies: {},
      devDependencies: { 'typescript': '~5.6.3', 'vite': '^5.4.10', '@vitejs/plugin-vue': '^5.1.4' },
    },
    null,
    2,
  ),
)

writeFileSync(
  join(host, 'tsconfig.json'),
  JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2020',
        module: 'ESNext',
        moduleResolution: 'bundler',
        lib: ['ES2020', 'DOM'],
        strict: true,
        skipLibCheck: true,
        noEmit: true,
      },
      include: ['src'],
    },
    null,
    2,
  ),
)

writeFileSync(
  join(host, 'vite.config.mjs'),
  `import vue from '@vitejs/plugin-vue';\nexport default { plugins: [vue()] };\n`,
)

writeFileSync(join(host, 'index.html'), `<!DOCTYPE html><html><body><div id="app"></div><script type="module" src="/src/main.ts"></script></body></html>`)

mkdirSync(join(host, 'src'), { recursive: true })

writeFileSync(
  join(host, 'src', 'main.ts'),
  `import { createApp, defineComponent, h } from 'vue';
import { ChartPro, useChart, registerECharts, getTheme, LEGEND_ICONS } from 'chart-pro';
import type { UseChartOptions } from 'chart-pro';
import 'chart-pro/style.css';

const data = { x: ['周一', '周二'], series: [{ name: '销量', values: [10, 20] }] };
const options: UseChartOptions = { type: 'line', initialData: data };

void registerECharts;
void getTheme('light');
void LEGEND_ICONS;

const App = defineComponent({
 setup() {
  const chart = useChart(options);
  chart.el.value = document.createElement('div');
  chart.applyData(async () => data);
  return () => h(ChartPro, { type: options.type ?? 'line', data });
 },
});

createApp(App).mount('#app');
`,
)

writeFileSync(
  join(host, 'cjs-smoke.cjs'),
  `const cp = require('chart-pro');
const keys = Object.keys(cp);
console.log('[cjs-smoke] CJS 入口加载成功，导出:', keys.join(', '));
if (!keys.includes('ChartPro') || !keys.includes('useChart')) {
 console.error('[cjs-smoke] 关键导出缺失');
 process.exit(1);
}
`,
)

try {
  // ③ 安装 tarball（同时装宿主运行时与工具链）
  run(`npm install "vue@^3.5.0" "echarts@^5.5.1" "typescript@~5.6.3" "vite@^5.4.10" "@vitejs/plugin-vue@^5.1.4" "${tarballPath}"`, host, '③ 宿主安装依赖与 tarball')

  // ④a 类型解析
  run(`npx tsc --noEmit`, host, '④a tsc --noEmit（类型解析）')

  // ④b CJS 运行时加载
  run(`node cjs-smoke.cjs`, host, '④b node CJS require（运行时加载）')

  // ④c bundler 解析
  run(`npx vite build`, host, '④c vite build（bundler 解析）')

  console.log(`\n✅ 冒烟通过：类型 / CJS 运行时 / bundler 三层全部可用（${tarballName}）`)
}
catch (err) {
  console.error(`\n❌ 冒烟失败：${err.message}`)
  process.exitCode = 1
}
finally {
  if (keep) {
    console.log(`\n[SMOKE_KEEP=1] 宿主目录已保留：${host}`)
  }
  else {
    rmSync(host, { recursive: true, force: true })
    console.log('\n宿主临时目录已清理')
  }
  rmSync(tarballPath, { force: true })
}
