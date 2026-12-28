# openEuler-portal

[openEuler Community](https://www.openeuler.org/en/) Source Code Repository.

English | [简体中文](README.md)

The official website of the openEuler community is built with `vue3` and `typescript` on top of the `vitepress` framework. Most of its functions are rendered with static files, while only a few function modules (calendar, CVE, search, and filtering) require backend deployment.

## Quick Start

Prerequisites:

- pnpm as the package manager (dependencies are locked in `pnpm-lock.yaml`; `.npmrc` points to the npmmirror registry by default)

Install dependencies (the first install also syncs the OpenDesign Skills and SEO/GEO specifications; on network failure it only warns and does not block the install):

```shell
pnpm install
```

Start the dev server (default port 5173):

```shell
pnpm dev
```

Then open [http://localhost:5173/](http://localhost:5173/). The dev server proxies `/api-*` requests to the openEuler online or test services (proxy configuration lives in `app/vite.config.js`); API domains and other environment variables are defined in `app/.env.development`. To preview `.content/` data changes live in the browser, start with `pnpm dev:edit` instead.

## Common Commands

| Command | Purpose |
|------|------|
| `pnpm dev` | Start the dev server (`/api-*` requests proxied locally, see "Quick Start") |
| `pnpm dev:edit` | Start the dev server in edit mode, previewing `.content/` data changes live in the browser |
| `pnpm build` | Production build (footer data and robots domain are generated before the build; llms.txt is generated after it) |
| `pnpm preview` | Preview the `pnpm build` output locally (default port 4173; build first) |
| `pnpm gen-data` | Regenerate the footer data only (`.content/footer/` to `app/.vitepress/public/footer/`) |
| `pnpm lint` | ESLint check (covers the legacy `app/.vitepress/src/` tree, not `src-new/`) |
| `pnpm fix` | ESLint auto-fix (same coverage as `pnpm lint`) |
| `pnpm lint:style` | StyleLint fix (style files). Current status: `stylelint` is missing from the dependency list, so the command does not run yet; it works once the dependency is installed |
| `pnpm test:unit` | Run the unit-layer tests (vitest unit project, fast) |
| `pnpm test:contract` | Build first, then run the contract-layer tests (assertions on the build output) |
| `pnpm test` | Full test run: build first, then run both layers (for delivery/acceptance) |
| `pnpm gen:token` | Regenerate the design-token CSS variables |
| `pnpm skills:install` | Restore third-party skills managed by skills-lock.json (the discipline skill set) into `.agents/skills/` (run once after cloning) |
| `pnpm geo-specs:sync` | Sync the SEO/GEO specifications and companion skills |

## Directory Structure

```
.
├── app/                                # Site root
│   ├── zh/  en/                       # Chinese / English pages (bilingual md)
│   ├── vite.config.js                # Vite config (path aliases, /api-* dev proxy)
│   ├── .env.development  .env.production   # VITE_* environment variables such as API domains (dev / prod)
│   └── .vitepress/
│       ├── config.ts                   # Entry config + transformPageData (SEO hook)
│       ├── public/                     # Static assets, not bundled
│       ├── src/                        # Legacy source (kept for compatibility; do not add new references)
│       ├── src-new/                    # New source tree — all new features must live here
│       │   ├── api/                    # API calls (api-*.ts)
│       │   ├── components/  views/     # Shared components / page-level components
│       │   ├── composables/  stores/   # useXxx / Pinia
│       │   ├── i18n/                   # vue-i18n messages (zh / en, must stay in sync)
│       │   ├── shared/  utils/  data/  # Shared helpers / utilities / page data
│       │   ├── config/  directive/     # Configuration / custom directives
│       │   ├── @types/  tokens/        # Business types / design-token config
│       │   └── assets/style/           # SCSS + token themes
│       ├── theme/  plugins/            # Theme / build plugins
│       └── dist/                       # Build output (not in git)
├── .content/                           # Operational content data (zh.yaml / en.yaml per page path)
├── .cms/                               # CMS export data (the `#cms` alias points to its export)
├── .geo/                               # TDK / JSON-LD data (organized by page path)
├── .agents/skills/                     # Single skills directory: 7 self-maintained skills tracked in git; third-party skills are local caches restored by `pnpm skills:install`
├── .husky/                             # Git hooks (the pre-commit lint-staged call is currently commented out)
├── data/                               # compatibility / showcase page data
├── docs/                               # Design notes
├── opendesign/                         # Local OpenDesign component library (linked as a file dependency)
├── rules/                              # Development rules (see below)
├── scripts/                            # Build helper scripts
├── tests/                              # vitest test cases (unit and contract layers)
├── Dockerfile                          # CI image build entry (not needed for day-to-day development)
├── CODEOWNERS                          # Code ownership (reviewers for the listed pages)
└── package.json                        # Dependencies and scripts
```

## How to Contribute

1. Fork this repository.
2. Create a `feature/xxx` branch.
3. Commit your code.
4. Create a pull request (PR).

Note: Merge commits with `git rebase -i` to ensure there is only one commit for a PR. For detailed operations, see [Related Documents](https://zhuanlan.zhihu.com/p/429214913).

## Development Rules

The full text of the naming, component, TypeScript, API-and-state, styling, and Git workflow rules lives in the [rules/](rules/) directory (written in Chinese) and is not repeated here:

| Rule area | File |
|---------|------|
| Naming | [rules/naming.md](rules/naming.md) |
| Components | [rules/components.md](rules/components.md) |
| TypeScript | [rules/typescript.md](rules/typescript.md) |
| API and state | [rules/api-and-state.md](rules/api-and-state.md) |
| Styling | [rules/styling.md](rules/styling.md) |
| Git workflow | [rules/git.md](rules/git.md) |
| SEO / GEO | [rules/seo-geo/](rules/seo-geo/) (synced from the specification repository via `pnpm geo-specs:sync`; run the sync once if the directory is missing locally) |

## More Documentation

- Working guide for AI coding tools: [AGENTS.md](AGENTS.md) (project overview, common commands, code rules, tests, branches and environment)
- Testing rules: [.agents/skills/testing/SKILL.md](.agents/skills/testing/SKILL.md)
- Community content self-service design notes: [docs/content-self-service.md](docs/content-self-service.md)
