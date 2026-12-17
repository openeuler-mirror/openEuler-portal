import { expect, describe, it } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

// 本文件是「测试入口与环境」的守卫用例（unit 层）：把 AGENTS.md 与 vitest.config.js 里
// 可以用代码断言的事实钉成随 `pnpm test:unit` 常跑的检查——这些事实一旦漂移
// （命令被改名、依赖被移除、目录被挪动、某层用例被清零），测试当场转红，
// 而不是等某个会话照着文档执行时才发现入口失灵。
// 契约用例（contract 层）另在 tests/*.contract.test.ts，断言构建产物。
const ROOT = resolve(__dirname, '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

describe('测试入口守卫 — package.json 三条命令', () => {
  it('scripts.test 为全量形态（先构建产物再跑全部层，交付/验收用）', () => {
    // 若改跑法（如换 runner、加参数），同步更新 AGENTS.md 常用命令表、技能文件与本断言。
    expect(pkg.scripts.test, '全量入口必须先构建产物：contract 层断言的就是构建产物').toBe(
      'pnpm build && vitest run'
    );
  });

  it('scripts["test:unit"] 为 unit 层快环入口（vitest run --project unit）', () => {
    expect(pkg.scripts['test:unit']).toBe('vitest run --project unit');
  });

  it('scripts["test:contract"] 为 contract 层入口（先构建再跑该层）', () => {
    expect(pkg.scripts['test:contract']).toBe('pnpm build && vitest run --project contract');
  });
});

describe('分层形态守卫 — vitest.config.js 必须声明 unit 与 contract 两个 project', () => {
  it('配置里同时存在 unit 与 contract 两个 named project', () => {
    const config = readFileSync(join(ROOT, 'vitest.config.js'), 'utf8');

    expect(config, '应声明 unit project（单测与守卫用例的所属层）').toContain("name: 'unit'");
    expect(config, '应声明 contract project（产物契约用例的所属层）').toContain("name: 'contract'");
  });
});

describe('测试环境守卫 — 配置声明的依赖必须在依赖清单里', () => {
  it('vitest.config.js 声明 jsdom 环境时 devDependencies 必须有 jsdom', () => {
    const config = readFileSync(join(ROOT, 'vitest.config.js'), 'utf8');
    const declaresJsdom = /environment:\s*'jsdom'/.test(config);
    if (declaresJsdom) {
      expect(pkg.devDependencies.jsdom, '配置声明了 jsdom 环境，devDependencies 必须装 jsdom，否则测试起不来').toBeDefined();
    }
  });
});

describe('路径别名守卫 — vitest.config.js 的 alias 指向真实目录', () => {
  it('三个别名（~@ / @ / #content）均在配置中声明，且指向的目录物理存在', () => {
    const config = readFileSync(join(ROOT, 'vitest.config.js'), 'utf8');
    const aliasDirs: Record<string, string> = {
      "'~@'": 'app/.vitepress/src-new',
      "'@'": 'app/.vitepress/src',
      "'#content'": '.content',
    };
    for (const [alias, dir] of Object.entries(aliasDirs)) {
      expect(config, `vitest.config.js 应声明别名 ${alias}`).toContain(`${alias}:`);
      expect(existsSync(join(ROOT, dir)), `别名 ${alias} 指向的目录 ${dir} 应存在`).toBe(true);
    }
  });
});

describe('用例落点守卫 — 测试文件只落在 tests/ 目录', () => {
  it('仓库内（除 node_modules/.git 等忽略目录）不存在 tests/ 之外的 *.test.ts', () => {
    const SKIP = new Set(['node_modules', '.git']);
    const strays: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (SKIP.has(entry.name)) continue;
        if (dir === ROOT && entry.name === 'tests') continue; // 用例目录本身不算越界
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.name.endsWith('.test.ts')) {
          strays.push(full);
        }
      }
    };
    walk(ROOT);
    expect(strays, `以下测试文件落在 tests/ 之外：\n${strays.join('\n')}`).toEqual([]);
  });
});

describe('静默绿防线 — 各层测试面存在', () => {
  it('unit 层至少有一个测试文件（整层清零后命令仍然绿）', () => {
    // 分组形态下有两类静默绿口子：某层用例被清零时，全量 `vitest run` 会静默
    // 跳过该层（exit 0、无告警，实测行为）；分层入口（--project <层名>）零匹配
    // 时会 exit 1 兑底，但日常未必都跑分层入口。本断言把两层文件数各自钉下限 1——
    // 语义是「该层测试面存在」而非精确对账：下限取 1 是普适值（有的仓可能只有
    // 一个用例文件），不随仓的体量变；部分丢失（如忽略规则吞掉一批文件）不靠
    // 这条地板，靠「输出文件数 vs tests/ 实际文件数」的人工对账口径。
    const files = readdirSync(join(ROOT, 'tests'));
    const unitCount = files.filter(
      (f) => f.endsWith('.test.ts') && !f.endsWith('.contract.test.ts')
    ).length;
    expect(unitCount, 'unit 层没有任何测试文件，整层被清零或漏检').toBeGreaterThanOrEqual(1);
  });

  it('contract 层测试文件数不低于 1（该层清零时全量入口会静默跳过）', () => {
    const files = readdirSync(join(ROOT, 'tests'));
    const contractCount = files.filter((f) => f.endsWith('.contract.test.ts')).length;
    expect(contractCount, 'contract 层用例被清零后全量入口仍会报绿，必须钉住下限').toBeGreaterThanOrEqual(1);
  });
});

describe('文档引用守卫 — AGENTS.md 引用的测试技能文件存在', () => {
  it('.claude/skills/testing/SKILL.md 物理存在（AGENTS.md 测试节指向的判据全文载体）', () => {
    expect(existsSync(join(ROOT, '.claude/skills/testing/SKILL.md'))).toBe(true);
  });
});
