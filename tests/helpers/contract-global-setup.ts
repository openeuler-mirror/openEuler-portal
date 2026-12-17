import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { TestProject } from 'vitest/node';
import { startStaticServer } from './static-server';

/**
 * contract 层的 globalSetup：起静态服务托管构建产物，并把服务根 URL
 * 注入测试上下文。契约用例侧用 `inject(CONTRACT_BASE_URL_KEY)` 取 URL，
 * 以 fetch 断言产物——全程零浏览器。
 */

/** 注入 vitest 上下文的 key：产物静态服务的根 URL */
export const CONTRACT_BASE_URL_KEY = 'contractBaseUrl';

/** 构建产物目录（`pnpm build` 的输出，VitePress 约定在 .vitepress/dist 下） */
export const DIST_DIR = fileURLToPath(new URL('../../app/.vitepress/dist', import.meta.url));

declare module 'vitest' {
  interface ProvidedContext {
    /** contract 用例侧 inject('contractBaseUrl') 取到的产物服务根 URL */
    contractBaseUrl: string;
  }
}

/**
 * contract 层 globalSetup 入口。
 *
 * 产物目录缺失时直接抛错并给出 `pnpm build` 指引，不静默降级——
 * 降级会让整层用例在一片 404 下红，报错位置反而离根因更远。
 *
 * @param project vitest 传入的 project 实例（携带 provide 能力）
 * @returns teardown：本轮测试结束后关闭静态服务、释放端口
 */
export default function contractGlobalSetup(project: TestProject): Promise<() => Promise<void>> {
  if (!existsSync(DIST_DIR)) {
    return Promise.reject(
      new Error(
        `构建产物目录不存在：${DIST_DIR}\n` +
          'contract 层断言的是构建产物，先跑一次 `pnpm build`（`pnpm test` / `pnpm test:contract` 已内置该前置）。'
      )
    );
  }

  return startStaticServer({ dir: DIST_DIR }).then((server) => {
    project.provide(CONTRACT_BASE_URL_KEY, server.url);
    return server.close;
  });
}
