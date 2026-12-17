# openEuler-portal

[openEuler 社区官网](https://openeuler.openatom.cn)的源码仓库。

[English](README_EN.md) | 简体中文

官网使用 `vitepress` 作为基础框架搭建，采用 `vue3` + `typescript`。大部分功能仅通过静态文件渲染，只有少部分功能模块（日历、CVE、搜索、筛选）需要后端部署配合运行。

## 快速开始

前置环境：

- 包管理器 pnpm（本仓以 `pnpm-lock.yaml` 锁定依赖；`.npmrc` 已默认指向 npmmirror 镜像）

安装依赖（首次安装会自动同步 OpenDesign Skills 与 SEO/GEO 规范，网络不可达时只提示、不阻塞安装）：

```shell
pnpm install
```

启动开发服务器（默认端口 5173）：

```shell
pnpm dev
```

启动后访问 [http://localhost:5173/](http://localhost:5173/)。开发服务器把 `/api-*` 开头的接口请求代理到 openEuler 线上或测试服务（代理配置见 `app/vite.config.js`），接口域名等环境变量在 `app/.env.development` 中定义。需要在浏览器里实时预览 `.content/` 内容数据改动时，改用 `pnpm dev:edit` 启动。

## 常用命令

| 命令 | 用途 |
|------|------|
| `pnpm dev` | 启动开发服务器（接口走 `/api-*` 本地代理，见「快速开始」） |
| `pnpm dev:edit` | 以编辑模式启动开发服务器，浏览器内实时预览 `.content/` 内容改动 |
| `pnpm build` | 生产构建（构建前自动生成页脚数据、改写 robots 域名，构建后生成 llms.txt） |
| `pnpm preview` | 本地预览 `pnpm build` 的产物（默认端口 4173，需先构建） |
| `pnpm gen-data` | 只重新生成页脚数据（`.content/footer/` 到 `app/.vitepress/public/footer/`） |
| `pnpm lint` | ESLint 检查（覆盖旧版 `app/.vitepress/src/`，不覆盖 `src-new/`） |
| `pnpm fix` | ESLint 自动修复（覆盖面同 `pnpm lint`） |
| `pnpm lint:style` | StyleLint 修复（样式文件）。现状：`stylelint` 不在依赖清单里，命令暂时跑不起来；样式检查依赖装好后即可用 |
| `pnpm test:unit` | 跑单元层测试（vitest unit 层，秒级） |
| `pnpm test:contract` | 先构建再跑契约层测试（断言构建产物） |
| `pnpm test` | 全量测试：先构建再跑两层（交付/验收用） |
| `pnpm gen:token` | 重新生成设计令牌 CSS 变量 |
| `pnpm skills:install` | 按 skills-lock.json 恢复技能到 `.agents/skills/`（克隆后跑一次） |
| `pnpm geo-specs:sync` | 同步 SEO/GEO 规范与配套 skills |

## 目录结构

```
.
├── app/                                # 站点根
│   ├── zh/  en/                       # 中英文页面（md 双语）
│   ├── vite.config.js                # Vite 配置（路径别名、/api-* 开发代理）
│   ├── .env.development  .env.production   # 接口域名等 VITE_* 环境变量（开发 / 生产）
│   └── .vitepress/
│       ├── config.ts                   # 入口配置 + transformPageData（SEO 钩子）
│       ├── public/                     # 静态资源，不参与打包编译
│       ├── src/                        # 旧版源码（兼容保留，禁止新增引用）
│       ├── src-new/                    # 新版源码——所有新功能必须使用此路径
│       │   ├── api/                    # 接口调用（api-*.ts）
│       │   ├── components/  views/     # 通用组件 / 页面级大组件
│       │   ├── composables/  stores/   # useXxx / Pinia
│       │   ├── i18n/                   # vue-i18n 文案（zh / en 双语，必须同步）
│       │   ├── shared/  utils/  data/  # 公共封装 / 工具函数 / 页面数据
│       │   ├── config/  directive/    # 配置 / 自定义指令
│       │   ├── @types/  tokens/        # 业务类型 / 设计令牌配置
│       │   └── assets/style/           # SCSS + token 主题
│       ├── theme/  plugins/            # 主题 / 构建插件
│       └── dist/                       # 构建产物（不入 git）
├── .content/                           # 运营内容数据（按页面路径组织的 zh.yaml / en.yaml）
├── .cms/                               # CMS 导出数据（`#cms` 别名指向其 export）
├── .geo/                               # TDK / JSON-LD 数据（按页面路径组织）
├── .agents/skills/                     # 唯一技能目录：自建 7 个入 git；第三方技能为本地缓存，`pnpm skills:install` 恢复
├── .husky/                             # Git 钩子（pre-commit 的 lint-staged 当前为注释状态）
├── data/                               # compatibility / showcase 页面数据
├── docs/                               # 设计说明文档
├── opendesign/                         # 本地 OpenDesign 组件库（file 依赖链入）
├── rules/                              # 开发规范（见下节）
├── scripts/                            # 构建辅助脚本
├── tests/                              # vitest 测试用例（unit 层与 contract 层）
├── Dockerfile                          # CI 镜像构建入口（日常开发用不到）
├── CODEOWNERS                          # 代码归属人配置（指定部分页面的评审负责人）
└── package.json                        # 依赖与命令
```

## 参与贡献

1. Fork 本仓库
2. 新建 `feature/xxx` 分支
3. 提交代码
4. 新建 Pull Request

注意：请使用 `git rebase -i` 合并 commit，确保每次 pr 只有一次 commit。操作流程请参考[相关文档](https://zhuanlan.zhihu.com/p/429214913)。

## 开发规范

命名、组件、TypeScript、API 与状态、样式、Git 工作流的正文规范统一放在 [rules/](rules/) 目录，本 README 不复述：

| 规范领域 | 文件 |
|---------|------|
| 命名约定 | [rules/naming.md](rules/naming.md) |
| 组件规范 | [rules/components.md](rules/components.md) |
| TypeScript 规范 | [rules/typescript.md](rules/typescript.md) |
| API 与状态 | [rules/api-and-state.md](rules/api-and-state.md) |
| 样式规范 | [rules/styling.md](rules/styling.md) |
| Git 工作流 | [rules/git.md](rules/git.md) |
| SEO / GEO | [rules/seo-geo/](rules/seo-geo/)（由 `pnpm geo-specs:sync` 从规范仓库同步，本地无该目录时先跑一次同步） |

## 更多文档

- 给 AI 编码工具的工作指南：[AGENTS.md](AGENTS.md)（项目速览、常用命令、代码规范、测试、分支与环境）
- 测试规范：[.agents/skills/testing/SKILL.md](.agents/skills/testing/SKILL.md)
- 社区内容自助设计说明：[docs/content-self-service.md](docs/content-self-service.md)
