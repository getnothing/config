import { strict as assert } from 'node:assert';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { changelogSection, packageDirs } from './release.ts';

test('changelogSection returns the body of one version', () => {
  const changelog = '# @getnothing/ui\n\n## 0.2.0\n\n### Minor Changes\n\n- Badge\n\n## 0.1.0\n\n- Button\n';
  assert.equal(changelogSection(changelog, '0.2.0'), '### Minor Changes\n\n- Badge');
  assert.equal(changelogSection(changelog, '0.1.0'), '- Button');
  assert.equal(changelogSection(changelog, '9.9.9'), '');
});

test('packageDirs lists workspace packages, or the root of a single-package repo', () => {
  const root = mkdtempSync(join(tmpdir(), 'release-'));
  writeFileSync(join(root, 'package.json'), '{"name":"root","version":"0.0.0","private":true}');
  assert.deepEqual(packageDirs(root), [root]);
  for (const name of ['typescript', 'oxlint']) {
    mkdirSync(join(root, name));
    writeFileSync(join(root, name, 'package.json'), `{"name":"${name}","version":"0.1.0"}`);
  }
  writeFileSync(
    join(root, 'package.json'),
    '{"name":"root","version":"0.0.0","private":true,"workspaces":["typescript","oxlint"]}',
  );
  assert.deepEqual(packageDirs(root).sort(), [join(root, 'oxlint'), join(root, 'typescript')]);
});

test('packageDirs keeps a publishable root next to its workspace packages', () => {
  const root = mkdtempSync(join(tmpdir(), 'release-'));
  writeFileSync(join(root, 'package.json'), '{"name":"@getnothing/ui","version":"0.7.0","workspaces":["registry"]}');
  mkdirSync(join(root, 'registry'));
  writeFileSync(join(root, 'registry', 'package.json'), '{"name":"registry","version":"0.0.0","private":true}');
  assert.deepEqual(packageDirs(root), [root, join(root, 'registry')]);
});
