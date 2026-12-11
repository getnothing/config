// Releases every public package of the repository in the current directory whose version has no tag yet:
// publishes it to npm when NPM_TOKEN is set, tags it, and creates a GitHub Release with the package tarball.
// Single-package repositories use `v<version>` tags, multi-package ones `<name>@<version>`.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

interface Manifest {
  name: string;
  version: string;
  private?: boolean;
}

function isManifest(value: unknown): value is Manifest {
  return (
    typeof value === 'object' &&
    value !== null &&
    'name' in value &&
    typeof value.name === 'string' &&
    'version' in value &&
    typeof value.version === 'string'
  );
}

function readManifest(dir: string): Manifest {
  const parsed: unknown = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  if (!isManifest(parsed)) throw new Error(`${dir}/package.json has no name or version`);
  return parsed;
}

function run(command: string, args: string[], cwd = process.cwd()): string {
  return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
}

/**
 * Package directories of the repository: the root when it is publishable, and the packages listed in the root
 * `workspaces` field. (The field is not read by pnpm, so a multi-package repository stays an ordinary project of
 * getnothing/monorepo instead of a nested workspace.)
 */
export function packageDirs(root: string): string[] {
  const manifest: unknown = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const workspaces =
    typeof manifest === 'object' && manifest !== null && 'workspaces' in manifest && Array.isArray(manifest.workspaces)
      ? manifest.workspaces.filter((entry): entry is string => typeof entry === 'string')
      : [];
  const dirs: string[] = readManifest(root).private ? [] : [root];
  for (const pattern of workspaces) {
    if (pattern.endsWith('/*')) {
      const parent = join(root, pattern.slice(0, -2));
      for (const entry of readdirSync(parent, { withFileTypes: true })) {
        if (entry.isDirectory() && existsSync(join(parent, entry.name, 'package.json'))) {
          dirs.push(join(parent, entry.name));
        }
      }
    } else if (existsSync(join(root, pattern, 'package.json'))) {
      dirs.push(join(root, pattern));
    }
  }
  return dirs.length > 0 ? dirs : [root];
}

/** The section of a Changesets CHANGELOG.md for one version. */
export function changelogSection(changelog: string, version: string): string {
  const lines = changelog.split('\n');
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  if (start === -1) return '';
  const end = lines.findIndex((line, index) => index > start && line.startsWith('## '));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join('\n')
    .trim();
}

function tagExists(tag: string): boolean {
  return run('git', ['ls-remote', '--tags', 'origin', `refs/tags/${tag}`]) !== '';
}

function main(): void {
  const root = process.cwd();
  const repository = process.env.GITHUB_REPOSITORY;
  if (!repository) throw new Error('GITHUB_REPOSITORY is not set');
  const dirs = packageDirs(root);
  // One publishable package (even with private tooling packages around it) releases as `v<version>`.
  const publishable = dirs.filter((dir) => !readManifest(dir).private);
  const single = publishable.length === 1;
  const artifacts = resolve(root, '..', '.release-artifacts');
  mkdirSync(artifacts, { recursive: true });

  for (const dir of dirs) {
    const manifest = readManifest(dir);
    if (manifest.private || manifest.version === '0.0.0') continue;
    const tag = single ? `v${manifest.version}` : `${manifest.name}@${manifest.version}`;
    if (tagExists(tag)) {
      console.log(`${tag}: already released`);
      continue;
    }

    const published = Boolean(process.env.NPM_TOKEN);
    if (published) run('pnpm', ['publish', '--access', 'public', '--no-git-checks'], dir);
    const before = new Set(readdirSync(artifacts));
    run('pnpm', ['pack', '--pack-destination', artifacts], dir);
    const tarball = readdirSync(artifacts).find((file) => !before.has(file) && file.endsWith('.tgz'));
    if (!tarball) throw new Error(`${manifest.name}: pnpm pack produced no tarball`);

    const changelogPath = join(dir, 'CHANGELOG.md');
    const changes = existsSync(changelogPath)
      ? changelogSection(readFileSync(changelogPath, 'utf8'), manifest.version)
      : '';
    const url = `https://github.com/${repository}/releases/download/${encodeURIComponent(tag)}/${tarball}`;
    const install = published ? `pnpm add ${manifest.name}@${manifest.version}` : `pnpm add ${url}`;
    const notes = [changes || '_No changelog entry._', '', '### Install', '', '```sh', install, '```'].join('\n');

    run('git', ['tag', tag], root);
    run('git', ['push', 'origin', tag], root);
    run('gh', [
      'release',
      'create',
      tag,
      '--repo',
      repository,
      '--title',
      tag,
      '--notes',
      notes,
      '--verify-tag',
      join(artifacts, tarball),
    ]);
    console.log(`${tag}: released${published ? ' and published to npm' : ''}`);
  }
}

if (import.meta.main) main();
