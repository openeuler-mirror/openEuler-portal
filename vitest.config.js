import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';
import { OPlusYamlContentVitePlugin } from '@opendesign-plus/vite-plugins';

// 单实例两层 project（一个 vitest 进程跑完全部测试，按文件名认领归属）：
//
// - unit：jsdom 环境的单测与守卫用例，include `tests/**/*.test.ts`（排除
//   `*.contract.test.ts`，该后缀归 contract 层）；
// - contract：node 环境的产物契约用例，include `tests/**/*.contract.test.ts`，
//   globalSetup 起静态服务托管 `pnpm build` 产物并注入服务 URL（用例侧
//   `inject('contractBaseUrl')` 取值），用例以 fetch 断言产物，零浏览器。
//
// 红线（实测行为，不要凭直觉改写）：
// - 不配 webServer / baseURL：本仓没有「在浏览器里跑用例」的形态，产物级
//   断言由 contract 层以 node fetch 完成；若将来引入浏览器内组件测试，走
//   vitest browser mode（playwright 为配套 provider，随 vitest 联动），
//   也不走 webServer；
// - 单 project 入口（`vitest run --project <层名>`）零匹配文件时 exit 1 并列出
//   该 project 的 include——分层入口兜得住「这层用例没了」；
// - 全量 `vitest run` 在某个 project 一个用例都不剩时会静默跳过该 project
//   （整轮 exit 0、无告警）。这是单实例多 project 的「静默绿口子」，根级开关
//   解决不了；缓解靠两条：验收/交付用分层入口各跑一遍，且
//   `tests/test-infra.test.ts` 钉有各层用例文件的数量下限守卫。
export default defineConfig({
  test: {
    // 覆盖率统计随命令默认开启（v8 方式），统计范围收窄为 utils 面——
    // 这是当前配置的现状，照实执行，不在此扩大也不在此评判。
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['text', 'json', 'clover'],
      include: ['**/utils/**', '**/shared/utils.ts', '**/shared/utils.js', '**/src-new/utils/common.ts'],
      exclude: ['node_modules/**', 'dist/**', 'public/**', '**.test.ts'],
    },
    projects: [
      {
        // unit 层依赖的 yaml 内容插件与三个路径别名从顶层移入本层：
        // contract 层不 import 业务模块，不需要这些。
        plugins: [OPlusYamlContentVitePlugin()],
        resolve: {
          alias: {
            '~@': resolve(__dirname, 'app/.vitepress/src-new'),
            '@': resolve(__dirname, 'app/.vitepress/src'),
            '#content': resolve(__dirname, '.content'),
          },
        },
        test: {
          name: 'unit',
          include: ['tests/**/*.test.ts'],
          exclude: ['tests/**/*.contract.test.ts'],
          environment: 'jsdom',
          globals: true,
        },
      },
      {
        test: {
          name: 'contract',
          include: ['tests/**/*.contract.test.ts'],
          environment: 'node',
          globalSetup: ['./tests/helpers/contract-global-setup.ts'],
        },
      },
    ],
  },
});
