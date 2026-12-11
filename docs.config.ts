import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { DocsConfig, GeneratedPage } from '@getnothing/docs';
import { parse } from 'yaml';

/** The reusable workflows, in the order a project adopts them. */
const WORKFLOWS = [
  {
    file: 'package-ci',
    example: 'ci.yml',
    description:
      'Checks a project inside the monorepo: format, then build, lint, type check and test through Turborepo.',
  },
  {
    file: 'package-release',
    example: 'release.yml',
    description: 'Applies the pending changesets, then publishes, tags and releases every new version of a project.',
  },
  {
    file: 'package-pages',
    example: 'pages.yml',
    description:
      "Publishes a project's GitHub Pages site, built by @getnothing/docs, by a command, or from the README.",
  },
];

interface Input {
  description?: string;
  required?: boolean;
  type?: string;
  default?: string | boolean;
}

/** The comment block under `name:`, without the `#`: the workflow's own description. */
function summary(source: string): string[] {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line.startsWith('#'));
  const block: string[] = [];
  for (const line of lines.slice(start)) {
    if (!line.startsWith('#')) break;
    block.push(line.replace(/^# ?/, ''));
  }
  return block;
}

/** The smallest call of the workflow from a project, with its required inputs filled for nothing ui. */
function usage(file: string, example: string, required: string[], secrets: boolean): string {
  return [
    `# .github/workflows/${example} in a getnothing project`,
    'jobs:',
    `  ${file.replace('package-', '')}:`,
    `    uses: getnothing/config/.github/workflows/${file}.yml@main`,
    ...(required.length > 0 ? ['    with:'] : []),
    ...required.map((name) => `      ${name}: ${name === 'path' ? 'packages/ui' : "'@getnothing/ui'"}`),
    ...(secrets ? ['    secrets: inherit'] : []),
  ].join('\n');
}

async function workflowPages(
  root: string,
  highlight: (code: string, lang: string) => Promise<string>,
): Promise<GeneratedPage[]> {
  const pages = WORKFLOWS.map(async ({ file, example, description }, index) => {
    const source = readFileSync(join(root, '.github/workflows', `${file}.yml`), 'utf8');
    const workflow = parse(source) as {
      on: { workflow_call: { inputs?: Record<string, Input>; secrets?: Record<string, { required?: boolean }> } };
    };
    const call = workflow.on.workflow_call;
    const inputs = Object.entries(call.inputs ?? {}).map(([name, input]) => ({
      name,
      type: input.type ?? 'string',
      required: input.required === true,
      default: input.default === undefined || input.default === '' ? undefined : String(input.default),
      description: input.description ?? '',
    }));
    const secrets = Object.entries(call.secrets ?? {}).map(([name, secret]) => ({ name, required: secret.required }));
    const required = inputs.filter((input) => input.required).map((input) => input.name);
    return {
      route: `/workflows/${file}/`,
      title: `${file}.yml`,
      description,
      module: 'docs/site/_workflow.tsx',
      props: {
        summary: summary(source),
        usage: await highlight(usage(file, example, required, secrets.length > 0), 'yaml'),
        inputs,
        secrets,
      },
      sidebar: { group: 'Reusable workflows', order: index },
      editPath: `.github/workflows/${file}.yml`,
      toc: [
        { id: 'usage', text: 'Usage', depth: 2 },
        { id: 'inputs', text: 'Inputs', depth: 2 },
        ...(secrets.length > 0 ? [{ id: 'secrets', text: 'Secrets', depth: 2 }] : []),
      ],
    };
  });
  return Promise.all(pages);
}

export default {
  project: 'config',
  title: 'nothing config',
  tagline: 'Shared TypeScript, oxlint and oxfmt configuration, and the reusable workflows of every getnothing project.',
  repo: 'getnothing/config',
  contentDir: 'docs/site',
  home: false,
  nav: [
    { label: 'Docs', href: '/typescript/' },
    { label: 'Workflows', href: '/workflows/package-ci/' },
    { label: 'Releases', href: 'https://github.com/getnothing/config/releases' },
  ],
  pages: ({ root, highlight }) => workflowPages(root, highlight),
} satisfies DocsConfig;
