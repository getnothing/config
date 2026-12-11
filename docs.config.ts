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
    description: "Publishes a project's GitHub Pages site, built by @getnothing/docs from its docs.config.ts.",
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

/** A JSON file of this repository. */
const json = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(import.meta.dirname, path), 'utf8')) as Record<string, unknown>;

/** The spec sheet, counted from the presets themselves. */
const oxlint = json('oxlint/oxlintrc.json');
const typescriptExports = Object.keys(json('typescript/package.json').exports as object);
const packages = json('package.json').workspaces as string[];
const SPECS = [
  { label: 'Packages', value: String(packages.length) },
  { label: 'TypeScript presets', value: String(typescriptExports.filter((name) => name !== './package.json').length) },
  { label: 'oxlint rules', value: String(Object.keys(oxlint.rules as object).length) },
  { label: 'oxlint plugins', value: String((oxlint.plugins as string[]).length) },
  { label: 'Line width', value: `${String(json('oxfmt/oxfmtrc.json').printWidth)} columns` },
  { label: 'Reusable workflows', value: String(WORKFLOWS.length) },
  {
    label: 'Runtime dependencies',
    value: String(
      packages.reduce((sum, name) => sum + Object.keys(json(`${name}/package.json`).dependencies ?? {}).length, 0),
    ),
  },
  { label: 'Licence', value: 'MIT' },
];

export default {
  project: 'config',
  title: 'nothing config',
  tagline: 'Shared TypeScript, oxlint and oxfmt configuration, and the reusable workflows of every getnothing project.',
  repo: 'getnothing/config',
  contentDir: 'docs/site',
  home: {
    install: 'pnpm add -D @getnothing/typescript',
    actions: [
      { label: 'Get started', href: '/overview/' },
      { label: 'Workflows', href: '/workflows/package-ci/', variant: 'secondary' },
    ],
    demo: 'docs/site/_demo.tsx',
    features: [
      {
        title: 'Six presets',
        description:
          'Four tsconfig presets (base, react, library, node), the oxlint rules and the oxfmt rules. Pick one: the bay patches it in.',
        icon: 'stack',
      },
      {
        title: 'One line to adopt',
        description:
          "The line a project writes to use the preset: an extends or an import of the package's own export, nothing to copy.",
        icon: 'plug',
      },
      {
        title: 'The settings it holds',
        description:
          'Read from the preset file at build time. For tsconfig the extends chain is followed: marked rows are set by the preset itself, the others it inherits.',
        icon: 'sliders-horizontal',
      },
      {
        title: 'Reusable workflows',
        description:
          'CI, release and Pages: the uses line and the required inputs nothing ui passes, with every input the workflow accepts.',
        icon: 'flow-arrow',
      },
      {
        title: 'Readout',
        description: 'The import path, the file in this repository, and how many options or rules it sets.',
        icon: 'gauge',
      },
      {
        title: 'Versioned on its own',
        description:
          'Each package has its own version and changelog through Changesets. Plain JSON: nothing runs at install.',
        icon: 'tag',
      },
    ],
    specs: SPECS,
  },
  nav: [
    { label: 'Docs', href: '/typescript/' },
    { label: 'Workflows', href: '/workflows/package-ci/' },
    { label: 'Releases', href: 'https://github.com/getnothing/config/releases' },
  ],
  pages: ({ root, highlight }) => workflowPages(root, highlight),
} satisfies DocsConfig;
