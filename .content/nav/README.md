# 顶部导航（Nav）

全站顶部导航数据（OHeader / OHeaderMobile 的 `navData`）。zh/en 双语拆分存储，共用 `images/` 目录。官网组件 `src-new/components/AppHeader.vue` 通过 `useNavContent()` → `#content/nav` 虚拟模块按 locale 读取；文档中心经 `public/nav/{zh,en}.json` 跨项目消费。

## 设计要点：结构对齐 OHeader props

yaml 顶层为 7 个一级菜单数组（无 wrapper），字段名与 `@opendesign-plus/components` 的 `NavItemT`/`ChildrenItemT`/`ShortcutItemT` 对齐：

| 层级 | 字段 | 说明 |
|------|------|------|
| 一级 | `label` / `id` / `withPicture` | `id` 用于高亮匹配（与路由首段对应）；`withPicture` 仅「动态」为 true |
| 二级 | `children[]` | 分组（`label` + 递归 `children`） |
| 三级 | `children[].children[]` | 叶子项（`label` / `description` / `href` / `tag` / `icon`） |
| 快捷栏 | `shortcut[]` | 右侧快捷链接，可含 `picture` / `pictureDark` / `remark` / `type: PICTURE` 卡片 |

类型声明（`src-new/@types/content/nav.d.ts`）直接复用组件库导出的 `NavItemT[]`。

## 标记规范

| 标记 | 示例 | 解析时机 | 解析方 |
|------|------|---------|--------|
| 环境变量 | `__ENV:VITE_SERVICE_DOCS_URL__/zh/` | ① gen-nav 构建时烙死进 JSON；② 本项目 `useNavContent` 运行时替换 | 两轨执行同一规则 |
| 图标标识 | `icon: __ICON:outlink__` / `__ICON:chevron-right__` | gen-nav 转为 `icon: 'outlink'` 字符串；消费方映射回组件 | 官网 `useNavContent` / 文档中心 `useNavData` 各自维护 ICON_MAP |
| 图片路径 | `picture: ./images/summit2026.jpg` | 本项目经 `#content/nav` 虚拟模块自动转 Vite 资源 URL；JSON 产物烙为 `{官网域名}/nav/images/x.jpg` 完整 URL | gen-nav 拷贝图片到 `public/nav/images/` |

## 环境变量占位符

`href` 支持 `__ENV:VAR__` 占位符，支持变量与 `AppHeader.vue` 的 `ENV_MAP`（经 `useNavContent`）对齐：

| 占位符 | 环境变量 |
|--------|---------|
| `__ENV:VITE_MAIN_DOMAIN_URL__` | 主站域名 |
| `__ENV:VITE_SERVICE_DOCS_URL__` | 文档中心 |
| `__ENV:VITE_SERVICE_SOFTWARE_URL__` | 软件中心 |
| `__ENV:VITE_SERVICE_SOFTWARE_PKG_URL__` | 软件包贡献 |
| `__ENV:VITE_SERVICE_SKILLHUB_URL__` | SkillHub |
| `__ENV:VITE_SERVICE_COMPLIANCE_URL__` | License 工具门户 |
| `__ENV:VITE_SERVICE_PKGMANAGE_URL__` | Pkgship |
| `__ENV:VITE_SERVICE_CERTIFICATION_URL__` | 兼容性技术测评 |
| `__ENV:VITE_SERVICE_DATASTAT_URL__` | 贡献看板 |
| `__ENV:VITE_SERVICE_FORUM_URL__` | 论坛 |
| `__ENV:VITE_SERVICE_QUICKISSUE_URL__` | QuickIssue |

新增环境变量时，在 `src-new/composables/useNavContent.ts` 的 `ENV_MAP` 中同步补充映射。

## 文件说明

| 文件 | 用途 |
|------|------|
| `zh.yaml` | 中文导航数据 |
| `en.yaml` | 英文导航数据 |
| `images/` | 导航卡片图（zh/en 共用：summit2026 / summit2026-dark / odd / summit / summit-dark） |
| `_schema.yaml` | `disabled: true`（技术/结构数据，运营不可编辑，改数据走源码 PR） |

## JSON 产物（供姊妹项目）

`scripts/gen-nav.cjs` 构建时（package.json `build` / `gen-data` 链首）执行：

1. 读 `app/.env`（本地基础）+ `app/.env.production`（部署基线，后读覆盖）
2. 解析 `__ENV:*__` 烙死、`__ICON:name__` → `'name'`、`./images/` → `{VITE_MAIN_DOMAIN_URL}/nav/images/` 并拷贝图片
3. 写出 `app/.vitepress/public/nav/{zh,en}.json`（gitignored，不进版本库）

文档中心（openEuler-docs-website）：`scripts/fetch-nav-json.js` 构建期拉取固化 + `useNavData` 运行时刷新（失败回退构建期副本），渲染前将官网站内相对路径（`/zh/...`）补 `VITE_MAIN_DOMAIN_URL` 前缀。部署侧需官网 nginx 为 `/nav/` 配置 `Access-Control-Allow-Origin`（与 `/footer/` 同款）。
