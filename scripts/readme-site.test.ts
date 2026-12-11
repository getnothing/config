import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderPage, rewriteLinks } from './readme-site.ts';

test('rewrites relative links to GitHub and the changelog to its page', () => {
  const html =
    '<a href="docs/ROADMAP.md">r</a><a href="CHANGELOG.md">c</a><img src="./docs/hero.webp"><a href="#x">x</a>';
  assert.equal(
    rewriteLinks(html, 'getnothing/ui'),
    '<a href="https://github.com/getnothing/ui/blob/main/docs/ROADMAP.md">r</a><a href="changelog/">c</a>' +
      '<img src="https://github.com/getnothing/ui/raw/main/docs/hero.webp"><a href="#x">x</a>',
  );
});

test('shows the version and resolves header links from a nested page', () => {
  const page = renderPage('# ui', {
    repository: 'getnothing/ui',
    version: '0.10.1',
    links: [{ label: 'Storybook', href: 'storybook/' }],
    root: '../',
  });
  assert.match(page, /v0\.10\.1/);
  assert.match(page, /href="\.\.\/storybook\/"/);
  assert.match(page, /<title>ui<\/title>/);
});
