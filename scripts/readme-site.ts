// Renders a repository README into a single static page in the getnothing style: the GitHub Pages site of every
// project that has no dedicated site. Usage: node readme-site.ts <README.md> <output dir>
//
// Run from the repository directory. When it holds a CHANGELOG.md, that becomes `changelog/` and the header links to
// it; a published package.json version is shown next to the wordmark, so the site follows every release. Extra header
// links come from SITE_LINKS ("Storybook=storybook/;Registry=r/index.json"). Relative links to repository files are
// rewritten to GitHub, so the README reads the same on the site and on GitHub.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
header nav { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.25rem 0; }
.version { color: var(--muted); font-weight: 450; font-size: 0.875rem; margin-left: 0.5rem; }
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

export interface PageOptions {
  repository: string;
  /** Published version shown next to the wordmark. */
  version?: string;
  /** Header links, in order: label and href (relative to the page). */
  links?: { label: string; href: string }[];
  /** Prefix that leads from this page back to the site root (`../` on the changelog page). */
  root?: string;
}

/** Points relative links at the repository on GitHub, and links to the changelog at the site's changelog page. */
export function rewriteLinks(html: string, repository: string, root = ''): string {
  return html.replace(/(href|src)="([^"]+)"/g, (match, attribute: string, url: string) => {
    if (/^(?:[a-z]+:|#|\/)/i.test(url)) return match;
    const path = url.replace(/^\.\//, '');
    if (/^CHANGELOG\.md(?:#.*)?$/.test(path)) return `${attribute}="${root}changelog/"`;
    const base = attribute === 'src' ? 'raw' : 'blob';
    return `${attribute}="https://github.com/${repository}/${base}/main/${path}"`;
  });
}

export function renderPage(markdown: string, options: PageOptions): string {
  const { repository, version, links = [], root = '' } = options;
  const title =
    /^#\s+(.+)$/m
      .exec(markdown)?.[1]
      ?.replace(/<[^>]+>/g, '')
      .trim() ?? repository;
  const body = rewriteLinks(marked.parse(markdown, { async: false, gfm: true }), repository, root);
  const nav = [
    ...links.map((link) => ({ ...link, href: /^[a-z]+:/i.test(link.href) ? link.href : root + link.href })),
    { label: 'GitHub', href: `https://github.com/${repository}` },
  ]
    .map((link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`)
    .join('');
  const home = root === '' ? 'https://getnothing.github.io/monorepo/' : root;
  const versionTag = version ? `<span class="version">v${escapeHtml(version)}</span>` : '';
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
<header><div><a href="${home}">nothing</a>${versionTag}</div><nav aria-label="Site">${nav}</nav></header>
<main>${body}</main>
<footer>MIT licensed · <a href="https://github.com/${repository}">${escapeHtml(repository)}</a></footer>
</body>
</html>
`;
}

function parseLinks(value = ''): { label: string; href: string }[] {
  return value
    .split(';')
    .map((entry) => entry.split('='))
    .filter((pair): pair is [string, string] => pair.length === 2 && pair[0] !== '' && pair[1] !== '')
    .map(([label, href]) => ({ label: label.trim(), href: href.trim() }));
}

function publishedVersion(): string | undefined {
  if (!existsSync('package.json')) return undefined;
  const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as { private?: boolean; version?: string };
  return manifest.private === true || manifest.version === '0.0.0' ? undefined : manifest.version;
}

if (import.meta.main) {
  const [readme = 'README.md', output = 'dist/site'] = process.argv.slice(2);
  const repository = process.env.GITHUB_REPOSITORY ?? 'getnothing';
  const version = publishedVersion();
  const hasChangelog = existsSync('CHANGELOG.md');
  const links = [
    ...parseLinks(process.env.SITE_LINKS),
    ...(hasChangelog ? [{ label: 'Changelog', href: 'changelog/' }] : []),
  ];
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, 'index.html'), renderPage(readFileSync(readme, 'utf8'), { repository, version, links }));
  if (hasChangelog) {
    mkdirSync(join(output, 'changelog'), { recursive: true });
    writeFileSync(
      join(output, 'changelog', 'index.html'),
      renderPage(readFileSync('CHANGELOG.md', 'utf8'), { repository, version, links, root: '../' }),
    );
  }
}
