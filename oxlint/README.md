# @getnothing/oxlint

Type-aware [oxlint](https://oxc.rs) configuration shared by getnothing projects: correctness rules, React and hooks,
jsx-a11y, Vitest, and the strict `typescript/no-unsafe-*` family. Tests and stories may use non-null and type
assertions.

```json
{ "extends": ["./node_modules/@getnothing/oxlint/oxlintrc.json"] }
```

Type-aware rules need `oxlint-tsgolint` next to `oxlint`.
