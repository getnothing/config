# @getnothing/oxfmt

[oxfmt](https://oxc.rs) formatting rules shared by getnothing projects: 120 columns, two spaces, single quotes,
trailing commas, sorted imports.

```ts
// oxfmt.config.ts
import base from '@getnothing/oxfmt/oxfmtrc.json' with { type: 'json' };

export default base;
```
