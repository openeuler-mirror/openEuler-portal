# openEuler Portal — Agent 指南

> 本文件是所有 AI 编码工具（Claude Code、OpenCode、Cursor、Codex 等）的**唯一入口**，遵循 [agents.md](https://agents.md) 业界标准。
> Claude Code 新版本会自动回退读取 AGENTS.md，无需额外 CLAUDE.md。规则索引见下方「动作→规则触发表」。

---

## 0. 动作→规则触发表

本仓规则分布在 `rules/`、`.claude/skills/` 与本文各节里，下表动作发生即触发：先读对应规则或技能，再动手。

| 要做的动作 | 动手前先读 |
|------|------|
| 起/改文件名、组件名、变量名、资源文件名 | [rules/naming.md](rules/naming.md) |
| 写/改 Vue 组件 | [rules/components.md](rules/components.md) + [.claude/skills/vue-best-practices/SKILL.md](.claude/skills/vue-best-practices/SKILL.md) |
| 用 OpenDesign 组件搭页面 | `.claude/skills/opendesign-components/SKILL.md`（skills:sync 恢复，克隆后不存在，先同步） |
| 写/改 TypeScript、类型定义 | [rules/typescript.md](rules/typescript.md) |
| 写/改接口调用、Pinia store | [rules/api-and-state.md](rules/api-and-state.md) |
| 写/改样式、选设计令牌 | [rules/styling.md](rules/styling.md) + `.claude/skills/opendesign-tokens/SKILL.md`（skills:sync 恢复，克隆后不存在，先同步） |
| 把组件里硬编码的数据外置成 YAML | `.claude/skills/frontmatter-data-extractor/SKILL.md` |
| 改 `.content/` 下 YAML 内容数据、查数据质量 | [.claude/skills/content-data-lint/SKILL.md](.claude/skills/content-data-lint/SKILL.md) |
| 修 TDK / meta 标签问题 | [.claude/skills/fix-tdk/SKILL.md](.claude/skills/fix-tdk/SKILL.md)（geo-specs:sync 带入，克隆后不存在） |
| 优化 title / description / OG 标签 | `.claude/skills/meta-tags-optimizer/SKILL.md` |
| 生成 / 修复结构化数据（JSON-LD） | `.claude/skills/schema-markup-generator/SKILL.md` |
| 写/跑测试、改测试配置 | [.claude/skills/testing/SKILL.md](.claude/skills/testing/SKILL.md) |
| 做 robots.txt / llms.txt / sitemap / JSON-LD / TDK / a 标签 / 标签结构 / img-alt / 内链相关任务 | 本文第 4 节同步机制 + `rules/seo-geo/` 对应维度规范（维度索引见第 4 节） |
| 提交、开分支、提 PR | [rules/git.md](rules/git.md) + 本文「分支与环境」与「CI / 提交流程检查清单」两节 |

---

## 1. 项目速览

openEuler 官网，基于 **VitePress 1.x + Vue 3 + TypeScript** 构建。

- 包管理器：**pnpm**（单仓；`pnpm-workspace.yaml` 只有 overrides 钉版与构建放行段，无 `packages:` 子包）
- UI：**@opensig/opendesign**（本地软链 `./opendesign`）+ Element Plus
- 状态：Pinia（`~@/stores/`）
- 国际化：vue-i18n（`zh` / `en` 双语必须同步）
- SEO/GEO：`.geo/` 目录按页面路径管理 TDK 与 JSON-LD，规范与实现见 `rules/seo-geo/`（见第 4 节）

### 常用命令

| 命令 | 用途 |
|------|------|
| `pnpm dev` | 启动开发服务器（接口走 `/api-*` 本地代理，见下方「本地运行环境」） |
| `pnpm dev:edit` | 以编辑模式启动开发服务器，浏览器内实时预览 `.content/` 内容改动 |
| `pnpm preview` | 本地预览构建产物（需先 `pnpm build`，默认端口 4173） |
| `pnpm build` | 生产构建 |
| `pnpm gen-data` | 只重新生成页脚数据（`.content/footer/` 到 `app/.vitepress/public/footer/`） |
| `pnpm lint` / `pnpm fix` | ESLint 检查 / 修复（只覆盖旧版 `app/.vitepress/src/`，不覆盖 `src-new/`） |
| `pnpm lint:style` | StyleLint 修复（样式文件；现状：`stylelint` 不在依赖清单里，命令暂时跑不起来，装好依赖后即可用） |
| `pnpm test:unit` | 跑 unit 层测试（jsdom 环境的单测与守卫用例，见第 6 节） |
| `pnpm test:contract` | 先构建再跑 contract 层测试（构建产物契约，见第 6 节） |
| `pnpm test` | 全量测试：先构建产物再跑全部两层（交付/验收用，见第 6 节） |
| `pnpm skills:sync` | 同步 OpenDesign Skills（4 个）到 `.claude/skills/` |
| `pnpm gen:token` | 重新生成设计令牌 CSS 变量 |

> 构建脚本以 `package.json` 的 `scripts` 为准。

### 本地运行环境

- 开发服务器把 `/api-*` 前缀的接口请求代理到 openEuler 线上或测试服务（代理表在 `app/vite.config.js` 的 `server.proxy`），页面代码无感切换。
- 接口域名等 `VITE_*` 环境变量在 `app/.env.development`（开发，指向测试环境域名）与 `app/.env.production`（生产，指向线上域名）中维护；`app/.env.dev` 与根 `.env.pro` 为空文件。改动接口域名时改这两个 env 文件，不在代码里硬编码。

---

## 2. 目录结构

```
openEuler-portal/
├── app/
│   ├── zh/ , en/                    # md 页面（双语）
│   ├── vite.config.js               # Vite 配置（路径别名、/api-* 开发代理）
│   ├── stylelint.config.js          # StyleLint 配置
│   ├── .env.development / .env.production   # VITE_* 接口域名等环境变量（开发 / 生产）
│   └── .vitepress/
│       ├── config.ts                # 入口配置 + transformPageData（SEO 钩子）
│       ├── news-geo.ts  tdk-dedup.ts   # 构建配置引用的 SEO 辅助模块
│       ├── src-new/                 # 新版源码（所有新功能必须使用此路径）
│       │   ├── api/                 # api-*.ts，axios 调用
│       │   ├── @types/              # 业务类型定义
│       │   ├── components/          # 通用组件
│       │   ├── composables/         # useXxx
│       │   ├── stores/              # Pinia
│       │   ├── views/               # 页面级大组件
│       │   ├── i18n/                # vue-i18n 文案（zh / en 双语，必须同步）
│       │   ├── shared/              # 公共封装（axios 实例在 shared/axios）
│       │   ├── utils/  data/        # 工具函数 / 页面数据
│       │   ├── config/  directive/  # 配置 / 自定义指令
│       │   ├── assets/style/         # SCSS + token 主题
│       │   └── tokens/               # @opensig/opendesign-token 配置
│       ├── src/                     # 旧版源码（兼容，禁止新增引用）
│       ├── theme/  plugins/         # 主题 / 构建插件（lastModified、replace-url 等）
│       ├── public/                  # 静态资源（不参与打包编译）
│       └── dist/  cache/            # 构建产物与依赖缓存（不入 git）
├── .content/                        # 运营内容数据（按页面路径组织的 zh.yaml / en.yaml）
├── .cms/                            # CMS 导出数据（`#cms` 别名指向其 export）
├── .geo/                            # HTML meta 配置（按页面路径组织）
│   ├── tdks/{locale}/{path}/index.json
│   ├── jsonld/{locale}/{path}/index.json
│   └── last-modified.json           # 构建时生成（不入 git）
├── .claude/
│   ├── skills/                      # opendesign-*（skills:sync 恢复）+ 项目自有 7 个（入 git）+ SEO/GEO 维度 skills（geo-specs:sync 带入）
│   └── settings.json                # 团队共享 settings（read-only 白名单）
├── .husky/                          # Git 钩子（pre-commit 现状见第 7 节）
├── data/                            # compatibility / showcase 数据
├── docs/
│   └── content-self-service.md
├── opendesign/                      # 本地 OpenDesign 组件库（file 依赖链入）
├── rules/                           # 代码规范（工具无关，本文件以相对链接索引，任何 AI 工具按需 Read）
│   ├── naming.md
│   ├── components.md
│   ├── typescript.md
│   ├── api-and-state.md
│   ├── styling.md
│   ├── git.md
│   └── seo-geo/                     # SEO/GEO 各维度规范（geo-specs:sync 同步产物，不入 git）
├── scripts/                         # 构建辅助脚本
│   ├── check-git-shallow.js         # 构建前检查（浅克隆会缺 git 元数据）
│   ├── gen-footer.cjs              # 从 .content/footer/ 生成页脚 JSON（build 链）
│   ├── change-robots-txt-domain.js   # 构建时改写 robots.txt 域名（build 链）
│   ├── generate-llms-txt.js         # 构建后生成 llms.txt（build 链）
│   ├── sync-opendesign-skills.js     # OpenDesign skills 增量同步
│   └── sync-seo-geo-specs.mjs      # SEO/GEO 规范与 skills 同步（见第 4 节）
├── tests/                           # vitest 测试用例（unit 层 *.test.ts + contract 层 *.contract.test.ts，见第 6 节）
├── Dockerfile                       # CI 镜像构建入口（日常开发用不到）
├── CODEOWNERS
├── package.json  pnpm-workspace.yaml  pnpm-lock.yaml
└── AGENTS.md                        # 本文件（所有 AI agent 唯一入口）
```

### 路径别名（必读）

| 别名 | 实际路径 | 用途 |
|------|---------|------|
| `~@/` | `app/.vitepress/src-new/` | 新版（推荐，所有新功能） |
| `@/` | `app/.vitepress/src/` | 旧版（兼容，禁止新引用） |
| `opendesign` | `./opendesign` | 本地 OpenDesign |
| `#cms` | `./.cms/export/index.client.ts` | CMS 导出 |
| `#content` | `./.content` | 运营内容数据（YAML，`app/vite.config.js` 与 `app/.vitepress/config.ts` 两处定义） |

---

## 3. Skills 与 Commands

### Skills 来源（入 git 7 个 + skills:sync 恢复 4 个；另有 geo-specs:sync 带入的 4 个 SEO/GEO 维度 skill，见目录树注）

| 类别 | 内容 | 来源 | 入 git | 同步方式 |
|------|------|------|--------|----------|
| `opendesign-*`（4 个） | components / design / scripts / tokens | `atomgit.com/openeuler/opendesign-skills` | ❌ | `pnpm skills:sync` |
| 项目自有（7 个） | meta-tags-optimizer / schema-markup-generator / vue-best-practices / frontmatter-data-extractor / anchor-link-fix / content-data-lint / testing | 项目维护 | ✅ | 直接维护 |

> opendesign 4 个被 [.gitignore](./.gitignore) 排除（`.claude/skills/*/` + 7 个项目自有的 `!` 例外）。
> 新开发者 `git clone` 后**必须**先 `pnpm install`，postinstall 自动恢复 4 个 opendesign skill。
>
> meta-tags-optimizer / schema-markup-generator 原本来自上游 `aaron-he-zhu/seo-geo-claude-skills`，是 sitemap-* 工作流的依赖；为避免引入 `skills` CLI 依赖和无关的 18 个 SEO 工具，已内联入项目自有维护。其余 SEO 工具（关键词调研 / 竞品 / 外链等）不在本项目使用场景，不再纳入。

**自动同步时机**（package.json 已配 `postinstall` + `predev`）：

| 触发命令 | 行为 |
|---|---|
| `pnpm install` | postinstall 自动同步 |
| `pnpm dev` | predev 自动同步（启动前刷新） |
| `pnpm skills:sync` | 手动同步 |

**容错策略**：sync 脚本默认 **graceful fail**——网络不可达 / git 缺失时只 warn，不阻塞 install/dev。

**环境变量**：

| 变量 | 默认 | 用途 |
|---|---|---|
| `OPENDESIGN_SKILLS_REPO` | atomgit.com/openeuler/opendesign-skills | 切换上游仓库 |
| `OPENDESIGN_SKILLS_REF` | `master` | 锁定 tag / commit / 分支 |
| `SKILLS_SYNC_SKIP=1` | — | 显式跳过（离线/Docker build 时用） |
| `CI=true` | — | CI 环境自动跳过（避免每次构建都 clone） |
| `SKILLS_SYNC_STRICT=1` | — | 失败时 exit 1（CI 主动校验上游可用性时用） |

> 脚本：[scripts/sync-opendesign-skills.js](./scripts/sync-opendesign-skills.js)。不用 `pnpx skills add` 的原因：该 CLI 对 atomgit 等非 github 源支持不稳定。

### 常用 Skill 触发场景

| 场景 | Skill |
|------|-------|
| 写/改 Vue 组件 | `opendesign-components`、`vue-best-practices` |
| 颜色/间距/圆角想知道哪个 token | `opendesign-tokens` |
| 跑构建/图标生成/编译样式 | `opendesign-scripts` |
| Pixso 设计稿生产 | `opendesign-design` |
| 硬编码数据外置到 md frontmatter | `frontmatter-data-extractor` |

---

## 4. SEO/GEO 配置

SEO/GEO 各维度**规范与配套 skill 统一来源于规范仓库 [opensourceways/daily-check-workflow](https://github.com/opensourceways/daily-check-workflow) 的 `specifications` 分支**，通过脚本同步进本仓库；禁止另行维护本地副本或凭记忆改规范。做 robots.txt / llms.txt / sitemap / JSON-LD / TDK / a 标签 / 标签结构 / img-alt / 内链 / HTML 语义化相关任务前，先同步，再按 `rules/seo-geo/` 对应维度执行。

（注意区分：OpenDesign 组件/设计类 skills 走 `pnpm skills:sync`，来源是 opendesign-skills 仓库，与本节无关。）

> 页面 title 实现细节：网站首页的 title 固定为中文（`/zh/`） -> `openEuler社区官网 | 面向数字基础设施的开源操作系统`，英文（`/en/`） -> `openEuler Community Website | An Open Source OS for Digital Infrastructure`，其他页面的 title 按 `页面主题 | 模块 or 补充说明 | openEuler社区（openEuler Community）` 的格式设置

### 同步脚本

| 命令 | 说明 |
|------|------|
| `pnpm geo-specs:sync` | 运行 [scripts/sync-seo-geo-specs.mjs](./scripts/sync-seo-geo-specs.mjs)：浅克隆 `specifications` 分支 → 覆盖式同步规范与 skills + html-tools 全局工具（幂等，可重复执行）；已接入 `postinstall`，`pnpm install` 时自动跑 |
| `pnpm geo-specs:sync -- --disable-sync-tools` | 只同步规范/skills，跳过 html-tools 全局工具同步与安装（`CI=true` 时整脚本本就跳过） |

落点规则：

- **规范文档**：各 `{NN-name}/specification.md`（规范）与 `{NN-name}/implementation.md`（构建时落地实现方式）→ 复制到 `rules/seo-geo/{NN-name}/`（目录不存在则新建）
- **skills**：各维度 `skills/`（兼容单数 `skill/`）下含 `SKILL.md` 的目录 → 复制到本项目的 skills 目标目录；脚本按 `.claude/skills → .opencode/skills → .agents/skills` 顺序取**第一个已存在**的目录（本项目命中 `.claude/skills/`），三者都不存在时新建 `.agents/skills/`；skill 目录名取 `SKILL.md` frontmatter 的 `name`
- **html-tools**：仓库根 `html-tools/`（`to-md-snapshot` / `calc-content-fit` 脚本包，fix-tdk 等 skill 的运行时工具）→ 复制到用户级全局目录 `~/.seo-geo/html-tools`（跨项目共享，保留已装 node_modules），随后 `pnpm install` 并 `pnpm add -g` 注册全局命令；各步失败仅 warn

环境变量：

| 变量 | 作用 |
|------|------|
| `SEO_GEO_SPECS_REPO` / `SEO_GEO_SPECS_REF` | 覆盖仓库地址 / 分支（默认 daily-check-workflow / `specifications`） |
| `SEO_GEO_TOOLS_DIR` | 覆盖 html-tools 全局工具目录（默认 `~/.seo-geo/html-tools`） |
| `SEO_GEO_SYNC_SKIP=1` 或 `CI=true` | 跳过同步（CI / 离线环境） |
| `SEO_GEO_SYNC_STRICT=1` | 失败时退出码 1（默认 graceful，仅 warn 不阻塞 install/dev） |

### 同步被环境跳过时的处置

涉及 SEO/GEO 规范维度的任务，规范须在**设计阶段**到位（不是仅开发阶段才读）。进仓后发现 `rules/seo-geo/` 对应维度目录为空（同步被 `CI=true` / `SEO_GEO_SYNC_SKIP=1` 跳过）时，须**手动强制同步**（如 `CI= pnpm geo-specs:sync`）后再读规范产出设计；强制同步仍失败时标 blocked（缺关键规范，处置见 `workflow-contract` 技能「上游 blocked，下游不干活」），**不得在规范未到位时凭推测设计或实现**。

> 踩过的坑：自动同步被 CI 跳过、规范目录为空时，agent 既不强制同步也不 blocked，而是把"读规范"推迟给下游，在规范缺失下凭推测产出设计 / 实现，成果与实际规范矛盾，直到维护者评审才逐条纠正。本条补的是「先强制同步再考虑 blocked」这一前置动作——`geo-specs:sync` 命令与 `CI=true` 跳过行为是本仓机制；下游传导（developer / reviewer / tester 不各加规则）由 `workflow-contract` 覆盖。

### 维度目录索引（`rules/seo-geo/`）

| 维度 | 内容 |
|------|------|
| 01-robots-txt | robots.txt 规范 |
| 02-llms-txt | llms.txt / llms-full.txt 规范（附 `llms-txt-deploy` skill） |
| 03-sitemap | sitemap 规范 + VitePress/Nuxt 构建时生成实现 |
| 04-json-ld | JSON-LD 规范 + 构建时注入实现 |
| 05-tdk | TDK 规范 + 构建时注入实现 |
| 06-a-tag-semantics | `<a>` 标签语义化规范 |
| 07-tag-structure-semantics | 标签结构语义化规范 |
| 08-image-alt | img alt 规范（附 `img-alt-fix` skill） |
| 09-internal-link | 内链规范（附内链分析 skill） |

上游后续新增的维度/skill 由 `pnpm geo-specs:sync` 自动带入，以实际同步输出为准。

### 与本仓库 `.geo` 数据的关系

本项目 `.geo/` 目录（TDK / JSON-LD / last-modified）仍是构建时注入的数据源：注入机制为 `app/.vitepress/config.ts` 的 `transformPageData` + Vite 插件，`.geo/` 内**写什么、写成什么样**以 `rules/seo-geo/` 中 `04-json-ld`、`05-tdk` 等维度的 specification.md 为准；数据生成可参考 `meta-tags-optimizer` / `schema-markup-generator` skills 的操作流程。

---

## 5. 代码规范（必读）

详细规则放在仓库根 `rules/` 目录（工具无关，任何 AI 工具 —— Claude Code / OpenCode / Cursor / Codex / Trae —— 按需 Read）：

| 规范领域 | 文件 |
|---------|------|
| 命名约定 | [rules/naming.md](rules/naming.md) |
| 组件规范 | [rules/components.md](rules/components.md) |
| TypeScript 规范 | [rules/typescript.md](rules/typescript.md) |
| API 与状态 | [rules/api-and-state.md](rules/api-and-state.md) |
| 样式规范 | [rules/styling.md](rules/styling.md) |
| Git 工作流 | [rules/git.md](rules/git.md) |
| SEO/GEO | `rules/seo-geo/**/specification.md` |

### 红线（出现频次最高的"踩坑"）

1. **必须用 OpenDesign 组件**：`OButton`/`OSelect`/`OTable`/`ODialog` 等存在的场景，禁止原生 HTML 替代。覆盖样式用 `:deep()`。
2. **Vue API 必须显式 import**（VitePress 没有 Nuxt 式自动注入）：`import { ref, computed, ... } from 'vue'`。
3. **新功能只用 `~@/` 别名**（`@/` 是旧版兼容路径，禁止新增引用）。
4. **API 调用必须 `try/catch` + `loading`**，axios 实例只能从 `~@/shared/axios` 拿，禁止 `axios.create`。
5. **样式必须用 CSS 变量**（`var(--o-color-info1)`、`var(--o-spacing-h4)`），断点必须用 `respond` mixin，禁止硬编码。
6. **SSR 安全**：`window`/`document` 只能在 `onMounted` 或 `import.meta.client` 中访问，浏览器专属组件用 `<ClientOnly>`。
7. **i18n 双语同步**：通过 `useLocale()` 拿 `t`，zh/en 翻译文件必须同步更新。
8. **类型命名约定**：`SigItemT`（单条）/ `SigListT`（列表）/ `SigDetailT`（详情）/ `SigQueryT`（参数）。
9. **SEO 数据驱动**：TDK / JSONLD / canonical URL 遵循 [04-json-ld](rules/seo-geo/04-json-ld/implementation.md)、[05-tdk](rules/seo-geo/05-tdk/implementation.md) 定义的数据驱动模式与域名适配机制，禁止在 `config.ts` 中硬编码页级 SEO 逻辑。

---

## 6. 测试（vitest：unit 层 + contract 层）

测试是 vitest 单实例两层 project（一个 vitest 进程跑完两层，按文件名后缀认领归属），三个入口按成本分档：

| 命令 | 跑什么 | 何时跑 |
|------|--------|--------|
| `pnpm test:unit` | unit 层：jsdom 环境的单测与守卫用例（`tests/*.test.ts`，排除 contract 后缀，秒级） | 改代码/数据后 |
| `pnpm test:contract` | 先 `pnpm build` 再跑 contract 层（`tests/*.contract.test.ts`，node 环境断言构建产物，零浏览器；构建约占 2 分钟） | 改到页面/导航/构建面后 |
| `pnpm test` | 先 `pnpm build` 再全量跑两层（存量红一并出清单） | 交付/验收前 |

- 用例位置：全部在 [tests/](./tests/)，一个文件一个主题。unit 层后缀 `*.test.ts`；contract 层后缀 `*.contract.test.ts`（对构建产物做契约断言，期望值取自配置与页面源码等独立真源，不从产物反推）。
- 配置入口：[vitest.config.js](./vitest.config.js)（两层 project 划分、jsdom 环境、路径别名、覆盖率统计范围）；contract 层的产物服务接线在 [tests/helpers/](./tests/helpers/)。
- 判据全文（用例落点、期望值写法、误红排查、踩坑记录）：读 [.claude/skills/testing/SKILL.md](./.claude/skills/testing/SKILL.md)。

### 红线

1. 改动被测代码或被测数据后，跑一次 `pnpm test:unit`；改到页面/导航/构建面（可能影响产物）时，跑 `pnpm test:contract`；交付/验收前跑 `pnpm test` 全量。红灯先分辨是本次改动引入还是存量失败（排查方法见技能文件），本次引入的修完再交付。
2. 新测试文件一律放 `tests/`，按主题命名；断言构建产物的新用例用 `*.contract.test.ts` 后缀——vitest 按该后缀归入 contract 层，跑前先构建。
3. 测试跑法若变更（换 runner、改命令值、调整分层），AGENTS.md 常用命令表、技能文件、`tests/test-infra.test.ts` 对应守卫三处同步改。

### 警示

- 测试命令的失败清单以命令实际输出为准，本文件不维护第二份；存量业务红灯只随交付说明如实报告，不顺手改断言。
- 分组形态有静默绿口子：某层用例被清零时，全量 `pnpm test` 会静默跳过该层（整轮仍报绿）；分层入口零匹配会 exit 1 兜底。若输出里某层的文件数明显少于该层实际文件数，按技能文件「静默绿防线」一节核查（`tests/test-infra.test.ts` 已钉两层数量下限）。

---

## 7. Lint / 格式检查

提交前必须通过 ESLint。StyleLint 现状：`stylelint` 及其配置所需包（stylelint-config-standard 系、stylelint-scss、stylelint-order）都不在依赖清单，`pnpm lint:style` 当前跑不起来，暂不作为提交门禁；补装依赖后即可恢复为提交前检查项。Agent 完成代码改动后，主动跑一次 `pnpm lint`，有错先修。

### 命令

| 命令 | 检查范围 | 何时跑 |
|------|---------|--------|
| `pnpm lint` | `app/.vitepress/src/**/*.{js,ts,vue,jsx,tsx}` 的 ESLint | 改动 TS/Vue/JS 文件后 |
| `pnpm fix` | 同上，自动修复 | lint 报错后第一选择 |
| `pnpm lint:style` | `app/.vitepress/**/*.(vue\|scss)` 的 StyleLint，自动修复。现状：`stylelint` 不在依赖清单里，命令暂时跑不起来（装好依赖后即可用） | 改动样式后 |
| `pnpm lint:components` | `opendesign/**/*` 的 ESLint | 改动本地 OpenDesign 组件库时 |

### 配置入口

- **ESLint**：[eslint.config.js](./eslint.config.js)（flat config，主配置）+ [.eslintrc.js](./.eslintrc.js)（兼容）
- **StyleLint**：配置在 [app/stylelint.config.js](./app/stylelint.config.js)（在 git）
- **Prettier**：[.prettierrc.js](./.prettierrc.js)
- **TypeScript 严格模式**：[tsconfig.json](./tsconfig.json) 已开 `strict: true`，禁止降级

### 已知关键规则（agent 易踩坑）

- `any` → ESLint warn，特殊情况必须注释说明原因，禁止 `@ts-ignore`
- 空 `catch {}` → 必须 `console.error(...)` 或处理
- `console.log` / `debugger` → 提交前必须清理
- StyleLint 禁止 `!important`、禁止超过 3 层嵌套（详见 [rules/styling.md](./rules/styling.md)）

### Pre-commit 钩子现状

**[.husky/pre-commit](./.husky/pre-commit) 中的 `pnpm lint-staged` 当前是注释状态**，提交时不会自动 lint。

`package.json` 的 `lint-staged` 配置已就绪：

```json
"lint-staged": {
  "app/.vitepress/src/**/*.{js,ts,vue,jsx,tsx}": ["pnpm lint"]
}
```

要启用自动校验，把 `.husky/pre-commit` 改为：

```sh
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

pnpm lint-staged
```

> **Agent 注意**：在 hook 启用前，**改完代码后必须主动跑 `pnpm lint`**，并报告结果（`lint:style` 现状见命令表）。不要假设 husky 会兜底。

### CI / 提交流程检查清单

- [ ] `pnpm lint` 无 error（warn 评估后决定是否修；`lint:style` 现状见命令表）
- [ ] `pnpm test:unit` 跑过且新失败均已确认非本次改动引入（存量失败如实记录）；改到页面/导航/构建面或交付前，跑 `pnpm test:contract`（或全量 `pnpm test`）
- [ ] `pnpm build` 构建无报错
- [ ] zh / en 双语页面均已验证（涉及 i18n 时）
- [ ] 无 `console.log` / `debugger` 残留
- [ ] commit 信息符合 `type(scope): 描述` 格式

---

## 8. 分支与环境

- **交付分支**：默认分支 `master`，也是 PR 的目标分支。功能分支从 `master` 切出、改完提 PR 合回 `master`；分支命名细则见 [rules/git.md](rules/git.md)「分支策略」，fork 与贡献流程见 README「参与贡献」。
- **包管理器**：**pnpm**（锁文件 `pnpm-lock.yaml`，`.npmrc` 默认指向 npmmirror 镜像）。装依赖与跑命令统一用 pnpm；`npm install` / `yarn` 会另成一套依赖状态，与锁文件脱钩。
- **提交钩子**：`.husky/pre-commit` 的 `pnpm lint-staged` 当前是注释状态（见第 7 节），提交时不会自动 lint；启用前改完代码须主动跑 `pnpm lint`（`lint:style` 现状见第 7 节命令表）。
- **首次安装**：`pnpm install` 的 postinstall 会自动同步 OpenDesign Skills 与 SEO/GEO 规范（网络不可达时只提示、不阻塞；跳过机制见第 3 / 4 节环境变量）。

---

## 9. Git 规范摘要

- Commit：`type(scope): 描述`（支持中文），type ∈ `feat|fix|refactor|style|docs|test|chore|perf|revert`
- 禁止 `git push --force`、禁止直推 `master`、禁止提交 `console.log`/`debugger`/构建产物/敏感信息
- 详见 [rules/git.md](./rules/git.md)

---

## 10. Memory 与 Agent 协作约定

- 项目级 memory：本文件 + `rules/*` + `docs/*`
- 用户级 memory：见 `~/.claude/projects/.../memory/MEMORY.md`
- 评审/PR 评论/贡献统计相关查询，**先过滤 `openeuler-ci-bot` 等机器人账号**（已记录在用户 memory）
