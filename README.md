# nothing config

Shared tooling for every [getnothing](https://github.com/getnothing) project: one place for the TypeScript presets,
the lint and format rules, and the CI, release and Pages workflows every repository reuses.

| Package                                | What it holds                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| [`@getnothing/typescript`](typescript) | Strict tsconfig presets: `base`, `react`, `library`, `node`                           |
| [`@getnothing/oxlint`](oxlint)         | Type-aware [oxlint](https://oxc.rs) rules (correctness, React, a11y, Vitest)          |
| [`@getnothing/oxfmt`](oxfmt)           | [oxfmt](https://oxc.rs) formatting rules (120 columns, single quotes, sorted imports) |

## Use it

```sh
pnpm add -D @getnothing/typescript @getnothing/oxlint @getnothing/oxfmt oxlint oxfmt typescript
```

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

## Reusable workflows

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
| `package-pages.yml`   | Publishes the project's GitHub Pages site: a build command's output, or the README rendered in the getnothing style            |

## Versioning

Each package is versioned on its own with [Changesets](https://github.com/changesets/changesets). Add a changeset
with `pnpm changeset`, apply it with `pnpm changeset version` in the same pull request, and the Release workflow
publishes on merge.

## License

MIT
