<div align="center">
  <img src=".github/logo.svg" width="96" alt="nothing config" />
  <h1>nothing config</h1>
  <p><strong>Shared tooling for every getnothing project.</strong></p>
  <p>TypeScript presets, lint and format rules, and the CI, release and Pages workflows every repository reuses.</p>
  <p><a href="https://getnothing.github.io/config/">Website</a> · <a href="https://getnothing.github.io/config/typescript/">Docs</a> · <a href="https://getnothing.github.io/config/workflows/package-ci/">Workflows</a> · <a href="https://github.com/getnothing/config/releases">Changelog</a></p>

[![Release](https://img.shields.io/github/v/release/getnothing/config?color=0e5a85)](https://github.com/getnothing/config/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-44474a)](LICENSE)
[![CI](https://github.com/getnothing/config/actions/workflows/ci.yml/badge.svg)](https://github.com/getnothing/config/actions/workflows/ci.yml)
[![Built by AI](https://img.shields.io/badge/built%20by-AI%20agents-8ccfe8)](#-built-by-ai)

</div>

<p align="center"><img src=".github/assets/hero.webp" width="860" alt="The nothing config docs home: the TypeScript, oxlint and oxfmt packages, and the three reusable workflows listed in the sidebar" /></p>

> [!NOTE]
> Used by every [getnothing](https://github.com/getnothing) repository today. Each package is versioned on its own;
> releases are on the [releases page](https://github.com/getnothing/config/releases).

## 📖 Table of Contents

- [✨ What it is](#-what-it-is)
- [⚙️ How it works](#%EF%B8%8F-how-it-works)
- [💾 Install](#-install)
- [🚀 Usage](#-usage)
- [🔁 Reusable workflows](#-reusable-workflows)
- [🛠️ Build from source](#%EF%B8%8F-build-from-source)
- [📂 Project layout](#-project-layout)
- [🤖 Built by AI](#-built-by-ai)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [⭐ Star History](#-star-history)

## ✨ What it is

Shared tooling for every [getnothing](https://github.com/getnothing) project: one place for the TypeScript presets,
the lint and format rules, and the CI, release and Pages workflows every repository reuses.

| Package                                | What it holds                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| [`@getnothing/typescript`](typescript) | Strict tsconfig presets: `base`, `react`, `library`, `node`                           |
| [`@getnothing/oxlint`](oxlint)         | Type-aware [oxlint](https://oxc.rs) rules (correctness, React, a11y, Vitest)          |
| [`@getnothing/oxfmt`](oxfmt)           | [oxfmt](https://oxc.rs) formatting rules (120 columns, single quotes, sorted imports) |

## ⚙️ How it works

The three packages are plain JSON presets that a project extends; nothing runs at install. The workflows are GitHub
reusable workflows: a project's own `ci.yml`, `release.yml` and `pages.yml` are a few lines that call them with the
project's path in the monorepo and its pnpm filter. Each package is versioned on its own with [Changesets](https://github.com/changesets/changesets). Add a changeset
with `pnpm changeset`, apply it with `pnpm changeset version` in the same pull request, and the Release workflow
publishes on merge.

## 💾 Install

```sh
pnpm add -D @getnothing/typescript @getnothing/oxlint @getnothing/oxfmt oxlint oxfmt typescript
```

## 🚀 Usage

```jsonc
// tsconfig.json
{ "extends": "@getnothing/typescript/react.json", "include": ["src"] }
```

```jsonc
// .oxlintrc.json
{ "extends": ["./node_modules/@getnothing/oxlint/oxlintrc.json"] }
```

```ts
// oxfmt.config.ts
import base from '@getnothing/oxfmt/oxfmtrc.json' with { type: 'json' };

export default { ...base, ignorePatterns: [...base.ignorePatterns, 'src/generated/**'] };
```

## 🔁 Reusable workflows

Every getnothing repository is also a submodule of [getnothing/monorepo](https://github.com/getnothing/monorepo). Its
workflows check out the monorepo, put the repository under test in its submodule slot, and run there, so
dependencies on sibling projects resolve to their latest `main`:

```yaml
# .github/workflows/ci.yml in a project
jobs:
  check:
    uses: getnothing/config/.github/workflows/package-ci.yml@main
    with: { path: packages/ui, filter: '@getnothing/ui' }
```

| Workflow              | Does                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `package-ci.yml`      | Format check, then `build lint check-types test` through Turborepo                                                             |
| `package-release.yml` | For every public package whose version has no tag: npm publish (when `NPM_TOKEN` exists), tag, GitHub Release with the tarball |
| `package-pages.yml`   | Publishes the project's GitHub Pages site, built by @getnothing/docs from its `docs.config.ts`                                 |

## 🛠️ Build from source

This repository is the `packages/config` submodule of [getnothing/monorepo](https://github.com/getnothing/monorepo);
work from the monorepo root (Node 26, pnpm 12).

```sh
git clone https://github.com/getnothing/monorepo.git getnothing && cd getnothing
git submodule update --init packages/config
pnpm install
pnpm --filter @getnothing/config-workspace test
```

## 📂 Project layout

```text
config/
├── typescript/          @getnothing/typescript: base, react, library, node presets
├── oxlint/              @getnothing/oxlint: oxlintrc.json
├── oxfmt/               @getnothing/oxfmt: oxfmtrc.json
├── scripts/             release and Pages helpers used by the workflows
└── .github/workflows/   package-ci, package-release, package-pages (reusable) and this repo's own
```

## 🤖 Built by AI

nothing config is written by AI coding agents ([Claude Code](https://claude.com/claude-code)) directed and reviewed by
the getnothing maintainer. Every change goes through a pull request and CI.

## 🤝 Contributing

Issues and pull requests are welcome. Commits follow [gitmoji](https://gitmoji.dev) (`🔧 tighten the lint rules`), one
logical change per pull request; a change to a package carries a changeset.

## 📄 License

[MIT](LICENSE)

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=getnothing/config&type=Date)](https://star-history.com/#getnothing/config&Date)
