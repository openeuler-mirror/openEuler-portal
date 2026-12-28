---
name: testing
version: "1.0.0"
description: 本仓 vitest 测试的判据全文：怎么跑（unit/contract 两层）、用例落在哪里、期望值怎么写、失败怎么排查、历史踩坑。触发词：写测试、跑测试、测试红了、加用例、vitest、契约用例。
license: MIT
---

# 本仓测试规范与排障

本文件是测试判据的**全文载体**。仓库根 AGENTS.md 的测试节只放入口、红线与警示，不重复这里的内容；两处若有出入，以命令实际行为为准、随即改文对齐。

## 怎么跑（现状口径）

- 入口三条（成本分档）：
  - `pnpm test:unit`（即 `vitest run --project unit`）：unit 层，jsdom 环境，秒级；
  - `pnpm test:contract`（即 `pnpm build && vitest run --project contract`）：先构建产物再跑 contract 层，构建约占 2 分钟；
  - `pnpm test`（即 `pnpm build && vitest run`）：先构建再全量跑两层，交付/验收用。
- 配置：[vitest.config.js](../../../vitest.config.js)。单实例两层 project，按文件名后缀认领归属：unit 层 include `tests/**/*.test.ts`（排除 contract 后缀）、jsdom 环境、三个路径别名（`~@` → `app/.vitepress/src-new`、`@` → `app/.vitepress/src`、`#content` → `.content`）；contract 层 include `tests/**/*.contract.test.ts`、node 环境，globalSetup（[tests/helpers/contract-global-setup.ts](../../../tests/helpers/contract-global-setup.ts)）起零依赖静态服务托管 `pnpm build` 产物并把服务根 URL 注入用例上下文（用例侧 `inject('contractBaseUrl')` 取值）。红线：不配 webServer / baseURL——本仓没有「在浏览器里跑用例」的形态；若将来引入浏览器内组件测试，走 vitest browser mode（playwright 为配套 provider，随 vitest 联动），不走 webServer。
- 覆盖率统计随命令默认开启（v8 方式），统计范围收窄为 `**/utils/**`、`**/shared/utils.ts`、`**/shared/utils.js`、`**/src-new/utils/common.ts`——这是当前配置的现状，照实执行，不在此扩大也不在此评判。
- 用例现状：全部测试文件集中在 `tests/` 目录，一个文件一个主题。unit 层（`*.test.ts`）当前 77 个；contract 层（`*.contract.test.ts`）当前 1 个（`tests/homepage.contract.test.ts`，首页产物契约）。
- 测试形态现状：两层——unit 层（jsdom 环境的单测与守卫用例）+ contract 层（node 环境的产物契约用例，fetch 断言构建产物，零浏览器）。

跑单个文件：unit 层 `npx vitest run tests/xxx.test.ts`；contract 层 `pnpm exec vitest run --project contract tests/xxx.contract.test.ts`（产物已在时秒级，产物不在则先 `pnpm build`）。需要监听模式时手动 `npx vitest`（不进任何入口命令）。

## 用例落点（硬契约，按现状推导）

- **所有测试文件放 `tests/`，全仓不落第二处**。`tests/test-infra.test.ts` 有对应守卫：任何落在 `tests/` 之外的 `*.test.ts` / `*.contract.test.ts` 会让测试转红。
- **文件名 = 主题名**（kebab-case，英文），说清守护的是什么。仓内两类先例：
  - 守卫某次改动的回归用例：以改动主题命名，如 `company-name-rename.test.ts`（守卫一次公司更名的零残留）、`footer-atom-logo.test.ts`（守卫页脚 Logo 的引用方式）。这类用例多用 `node:fs` 直读业务文件/数据目录做断言。
  - 测共享代码的单元用例：以被测对象命名，如 `utils.test.ts`（测 `app/.vitepress/src/shared/utils`）、`axios-upgrade.test.ts`（测 axios 实例的封装）。这类用例直接 import 被测源码。
- **按层选后缀**：断言构建产物（页面落地、链接可达、注入接线一类）用 `*.contract.test.ts` 后缀（归 contract 层，跑前先构建）；其余用 `*.test.ts`（归 unit 层，秒级）。先例：`tests/homepage.contract.test.ts`。
- 新用例选择落点：给某次内容/组件/数据改动钉守卫 → 新建主题文件；测共享工具函数 → 并入 `utils.test.ts`、`common.test.ts` 等同类文件，不另起炉灶；断言产物面 → 新建 `*.contract.test.ts` 主题文件。

## 期望值写法

- 断言给「现象 + 依据」：`expect` 的第二参数写清「什么应为什么」，红了才可读。先例：`expect(fs.existsSync(p), `${img} 应存在`).toBe(true)`。
- 期望值写**具体值**，不要把实现的当前输出抄来当期望（同源错误会让用例永远绿）。
- 对文件内容断言用**最小匹配串**：断言「含某关键片段」即可达成目的时，不复制整行整段——业务文件排版变动不该弄红测试。
- 「零残留」类断言（不含旧串）配「新值出现」类断言（含新串）成对写，防止两个方向各漏一半。
- **mock 的使用边界**：单测层只 mock「副作用出口」——被测逻辑会触发、但断言不看其内部的外部面（错误提示 useMessage、加载态 useLoading、i18n 文案；先例：axios 封装用例）。被测逻辑与断言对象一律不 mock。真实集成不进单测：页面/接线级的真实行为走 contract 层（真实组件随构建渲染进产物，fetch 断言）；将来若需组件级浏览器内测试，走 vitest browser mode——jsdom 无布局与完整浏览器 API，单测层「不 mock 直连组件库」既慢又不可靠。
- mock 的已知代价与分寸：手写最小桩不会随真实库改签名而红，因此 mock 只写「调用形态」（导出在、返回最小桩），不 mock 业务逻辑；组件库签名大改时靠 contract 层产物断言与组件库自身测试兑底。

## 最小样板（抄改起点）

三类用例各一份完整骨架，写法规则见上节；真实先例在 `tests/` 下可对照（守卫型：`company-name-rename.test.ts`、`footer-atom-logo.test.ts`；单元型：`utils.test.ts`——内含 vitepress useData、user store、composables 三处 mock 的真实写法；contract 型：`homepage.contract.test.ts`）。

**样板一：守卫型**（守卫某次内容/数据改动的落地与零残留，新建主题文件）：

```ts
// tests/<改动主题>.test.ts —— 文件名说清守护的是什么
import { expect, describe, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FILE = resolve(__dirname, '../app/zh/<被守护的业务文件>.md');
const NEW = '改动后的新值';
const OLD = '改动前的旧值';

describe('<改动主题>', () => {
  it('新值出现', () => {
    // 成对写：新值出现 + 旧值零残留，两个方向各不漏
    expect(readFileSync(FILE, 'utf8'), '新值应出现').toContain(NEW);
  });
  it('旧值零残留', () => {
    expect(readFileSync(FILE, 'utf8').includes(OLD), '旧值应零残留').toBe(false);
  });
});
```

**样板二：单元型**（测共享工具函数，并入同类既有文件不另起炉灶）：

```ts
// 并入 tests/utils.test.ts；被测对象在 app/.vitepress/src/shared/utils
import { expect, describe, it } from 'vitest';
import { firstToUpper } from '../app/.vitepress/src/shared/utils';

describe('firstToUpper', () => {
  it('每个单词首字母大写、其余小写', () => {
    expect(firstToUpper('hello world'), '逐词转换').toBe('Hello World');
  });
  it('空串原样返回', () => {
    expect(firstToUpper(''), '边界不报错').toBe('');
  });
});
```

**样板三：contract 型**（断言构建产物，新建 `*.contract.test.ts` 主题文件；产物由配置里的 globalSetup 起静态服务托管，用例只 fetch）：

```ts
// tests/<主题>.contract.test.ts —— 归 contract 层，跑前先构建（入口命令已内置）
import { describe, expect, inject, it } from 'vitest';
import { CONTRACT_BASE_URL_KEY } from './helpers/contract-global-setup';

// 产物页路径与期望值取自独立真源（配置/页面源码），不从产物反推
const PAGE = '/zh/xxx/';

describe('<主题>产物契约', () => {
  it('页面产物可达且关键内容落地', async () => {
    const response = await fetch(`${inject(CONTRACT_BASE_URL_KEY)}${PAGE}`);

    expect(response.status, `${PAGE} 产物缺失（先跑 pnpm build）`).toBe(200);
    expect(await response.text(), '关键内容应在产物中真实落地').toContain('<期望片段>');
  });
});
```

contract 型注意：抽产物里的链接去 fetch 时用 href 原样（URL 编码形）直接请求，不要再 encodeURI——二次编码会把 `%20` 变成 `%2520`，制造产物里不存在的假 404；产物缺失时 globalSetup 直接报错给出 `pnpm build` 指引，不静默降级。

抄改时注意：期望值写具体结果，不抄实现的当前输出；断言第二参数写清「什么应为什么」，红灯才可读。

## 静默绿防线（用例清零仍绿的风险与查法）

本仓是**分组形态**（单实例两层 project，全量与分层入口并存），风险按实测行为分两档：

1. **分层入口零匹配**（如 `vitest run --project unit` 在 unit 层一个文件都不剩时）：exit 1 并列出该层的 include——入口本身兑底，不会静默绿；
2. **全量入口某层清零**（`vitest run` 在某个 project 一个用例不剩时）：**静默跳过该层，整轮 exit 0、无告警**——这是单实例多 project 的静默绿口子，根级开关解决不了。

查法两步：

1. 看 `pnpm test:unit` 输出的 `Test Files (N)` 与 `ls tests/*.test.ts | wc -l` 是否一致；contract 层同理（`ls tests/*.contract.test.ts | wc -l`）——这一步抓部分丢失（忽略规则吞掉一批文件、目录被挪走一半）；
2. `tests/test-infra.test.ts` 钉了两层的存在下限（各 ≥ 1——普适语义「该层测试面存在」，不随仓的体量变；有的仓可能只有一个用例文件），任一层整体清零会在此转红。

验收/交付时不要只看全量 `pnpm test`：至少各层跑一次分层入口，用入口的 exit 1 兑住整层缺失。

## 随仓常跑的守卫（把文档里可断言的事实钉进测试）

AGENTS.md 与配置中「可以用代码断言」的事实已由 `tests/test-infra.test.ts` 守卫，随 `pnpm test:unit` 常跑：

| 守卫对象 | 转红时机 |
|---|---|
| `package.json` 的 `scripts.test` 为 `pnpm build && vitest run`（全量形态） | test 命令被改名/删除或丢了构建前置，AGENTS.md 引用即失效 |
| `scripts["test:unit"]` 为 `vitest run --project unit` | unit 层快环入口被改 |
| `scripts["test:contract"]` 为 `pnpm build && vitest run --project contract` | contract 层入口丢了构建前置 |
| vitest.config.js 声明 unit 与 contract 两个 named project | 分层形态被拆掉，两层用例归一个口子跑 |
| 配置声明 jsdom 环境时 devDependencies 必须有 jsdom | 依赖被移除，测试起不来 |
| 三个路径别名的声明与指向目录存在 | 目录被挪动或别名被删 |
| 测试文件只落 `tests/`（含 contract 后缀） | 落点契约被破坏 |
| unit 层测试面存在（≥ 1） | unit 层被整体清零 |
| contract 层测试面存在（≥ 1） | contract 层被清零且全量入口静默绿 |
| `.agents/skills/testing/SKILL.md` 存在 | 本文件被删/被移，AGENTS.md 指引落空 |

改跑法（换 runner、改命令值、调整分层）时：同步改 AGENTS.md 常用命令表、本文件与 `test-infra.test.ts` 对应断言，三处一次对齐。

## 探针的裁决方式

「探针」指把架构上必须成立的事实写成可跑的检查。裁决标准：**能用代码断言、误报代价低**（事实变更时才转红，不因正常演进误报）的不变量才做成探针；需要人去判断的事实只写成文，不做探针。当前已做成探针的见上表；「装配顺序」「数据表对表」一类暂无对应形态，出现值得钉的不变量时按同一标准裁决。

## 检视结论固化为回归用例（流程条款）

评审/检视发现的可断言缺陷，其修复在合入时必须在 `tests/` 补对应回归用例——检视结论不落第二份文档，直接变测试。仓内大量以改动主题命名的守卫文件即此法的存量产物，新缺陷照此办理。

## 实测证伪红线注释（用法）

被实测证明行不通的做法（「不要顺手加回来」类），在对应配置或测试处**钉注释**说明证伪过程，防回潮。把「试了什么、实测结果是什么、因此不怎么做」三件事写进该处注释，并在此登记索引。当前存量实例：

- [vitest.config.js](../../../vitest.config.js) 顶部「红线」注释：webServer/baseURL 不配（本仓无浏览器内用例形态）、单 project 零匹配 exit 1 / 全量某层清零静默跳过（vitest 5.1.2 实测）；
- `tests/homepage.contract.test.ts` 链接断言处：产物 href 已是 URL 编码形，二次 `encodeURI` 会制造假 404（实测踩过）。

## 踩坑记录

1. **`vi.mock` 必须写在文件顶层**：vitest 5 起在用例/嵌套作用域里调 `vi.mock` 直接报硬错误（先例：`axios-upgrade.test.ts` 升级适配）。mock 注册本就会被提升到模块加载前，写在顶层才是真实执行顺序。
2. **`environment: 'jsdom'` 必须显式依赖 jsdom**：devDependencies 不装 jsdom，测试起不来；靠其他包「碰巧」带进来不算数（曾靠传递依赖侥幸能跑，依赖一变即断）。现显式声明 `jsdom ^27.4.0`。
3. **大版本升级 vitest 后必须全量跑一遍再收工**：vitest 3 时代，jsdom 环境把 `node:fs` 等内置模块按浏览器方式替换成空存根，67 个用文件的文件读不到磁盘直接挂；升到 vitest 5 后此行为消失。此类环境行为差异只有全量跑才能暴露。
4. **`vitepress dev` 对进程里的 `NODE_ENV` 敏感**：宿主环境若带 `NODE_ENV=production`（某些部署/代理环境会全局设它），dev 服务会把页面代码里的 `import.meta.env.DEV` 注成 `false`，页面路由直接瘫（整页 404、控制台报 `__VP_HASH_MAP__ is not defined`）。查法：看服务首开页面是否能渲染；解法：启动 dev 服务前显式 `NODE_ENV=development`。
5. **产物链接 fetch 不要二次编码**：抽产物 HTML 里的 href 后拿到的已是 URL 编码形（如 `%20`），再过一层 `encodeURI` 会变成 `%2520`，产物里查无此文件、凭空多出假 404（contract 用例首版实测踩过）。直接用原样 href 请求，让服务端解码一次。

## 误红排查（失败了对谁查什么）

1. 先单文件复跑：unit 层 `npx vitest run tests/xxx.test.ts`；contract 层 `pnpm exec vitest run --project contract tests/xxx.contract.test.ts`，剥离其他用例的干扰。
2. 分辨「基建坏了」还是「业务存量红灯」：
   - 报错是 **API/解析类**（`is not a function`、`Cannot find module`、配置报错、mock 作用域错误）→ 查依赖与环境（`pnpm install` 后再跑；对照上节踩坑记录）；
   - 报错是 **断言类**（`AssertionError`）且断言对象是业务文件内容/数据（yaml、md、Vue 文件、`.geo/` 配置）→ 业务面的存量红灯：**如实报告文件 + 用例名 + 错误摘要，不顺手改断言**——业务面怎么修由维护者决定；
   - contract 层红灯 → 先分辨是**产物真变了**（页面/导航/构建面被改，重新 `pnpm build` 后对照产物确认）还是**用例期望值过时**（产物与新事实都对、用例没跟上）；前一类交给改动人修产物或改用例，后一类按「期望值取独立真源」重写。
3. 本次改动可能引入的红灯，修完再交付；存量红灯随交付说明报告，不塞进 AGENTS.md（测试输出本身就是那份事实，不维护第二份）。
