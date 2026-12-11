// Renders a repository README into a single static page in the getnothing style: the GitHub Pages site of every
// project that has no dedicated site. Usage: node readme-site.ts <README.md> <output dir>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { marked } from 'marked';

const STYLE = `
@import url('https://fonts.googleapis.com/css2?family=Recursive:slnt,wght,CASL,MONO@-15..0,300..900,0..1,0..1&display=swap');
:root { color-scheme: light dark; --bg: light-dark(#e9ebea, #1b1d1f); --surface: light-dark(#f7f8f7, #25282b);
  --text: light-dark(#15181b, #e6e8e7); --muted: light-dark(#4d5459, #a9b0b4); --line: light-dark(#c9cecc, #3a3f43);
  --accent: light-dark(#0e5a85, #8ccfe8); }
* { box-sizing: border-box; }
html { background: var(--bg); color: var(--text); font: 400 1rem/1.6 'Recursive', system-ui, sans-serif;
  font-variation-settings: 'CASL' 0, 'MONO' 0; }
body { margin: 0; }
header, main, footer { max-width: 46rem; margin: 0 auto; padding: 0 1.25rem; }
header { display: flex; justify-content: space-between; align-items: baseline; padding-block: 1.5rem;
  border-bottom: 1px solid var(--line); }
header a { color: var(--text); text-decoration: none; font-weight: 700; letter-spacing: -0.02em; }
header nav a { color: var(--muted); font-weight: 450; margin-left: 1rem; }
main { padding-block: 2.5rem 4rem; }
h1, h2, h3 { line-height: 1.2; letter-spacing: -0.02em; text-wrap: balance; }
h1 { font-size: clamp(2rem, 5vw, 2.75rem); font-weight: 750; margin-top: 0; }
h2 { font-size: 1.5rem; margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
p, li { text-wrap: pretty; }
a { color: var(--accent); text-underline-offset: 0.2em; }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 2px; }
code, pre { font-family: 'Recursive', ui-monospace, monospace; font-variation-settings: 'MONO' 1; font-size: 0.875em; }
:not(pre) > code { background: var(--surface); border: 1px solid var(--line); border-radius: 4px; padding: 0.1em 0.35em; }
pre { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 1rem; overflow-x: auto; }
table { border-collapse: collapse; width: 100%; display: block; overflow-x: auto; }
th, td { text-align: left; padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--line); vertical-align: top; }
img { max-width: 100%; }
footer { padding-block: 2rem; color: var(--muted); font-size: 0.875rem; border-top: 1px solid var(--line); }
@media (forced-colors: active) { :not(pre) > code, pre { border-color: CanvasText; } }
`;

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char);
}

export function renderPage(markdown: string, repository: string): string {
  const title =
    /^#\s+(.+)$/m
      .exec(markdown)?.[1]
      ?.replace(/<[^>]+>/g, '')
      .trim() ?? repository;
  const body = marked.parse(markdown, { async: false, gfm: true });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(title)} — part of getnothing, open-source libraries to ship products faster.">
<style>${STYLE}</style>
</head>
<body>
<header><a href="https://getnothing.github.io/monorepo/">nothing</a><nav><a href="https://github.com/${repository}">GitHub</a></nav></header>
<main>${body}</main>
<footer>MIT licensed · <a href="https://github.com/${repository}">${escapeHtml(repository)}</a></footer>
</body>
</html>
`;
}

if (import.meta.main) {
  const [readme = 'README.md', output = 'dist/site'] = process.argv.slice(2);
  mkdirSync(output, { recursive: true });
  writeFileSync(
    join(output, 'index.html'),
    renderPage(readFileSync(readme, 'utf8'), process.env.GITHUB_REPOSITORY ?? 'getnothing'),
  );
}
