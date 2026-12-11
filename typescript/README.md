# @getnothing/typescript

Strict TypeScript presets for getnothing projects (TypeScript 7, ES2023, bundler resolution, explicit `.ts` imports
rewritten on emit).

| Preset         | For                                                                                |
| -------------- | ---------------------------------------------------------------------------------- |
| `base.json`    | Everything: `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noEmit` |
| `react.json`   | React 19 code (`jsx: react-jsx`)                                                   |
| `library.json` | Packages that emit JavaScript and declarations                                     |
| `node.json`    | Node scripts and tools (no DOM, `@types/node`)                                     |

```json
{ "extends": "@getnothing/typescript/library.json", "compilerOptions": { "rootDir": "src", "outDir": "dist" } }
```
