import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { DocsConfig, GeneratedPage, Locale } from '@getnothing/docs';
import { parse } from 'yaml';

import type { WorkflowTranslations } from './docs/site/_workflows.types.ts';

/** The words of a workflow page's sidebar group and table of contents, per language. */
const PAGE_WORDS = {
  en: { group: 'Reusable workflows', usage: 'Usage', inputs: 'Inputs', secrets: 'Secrets' },
  fr: { group: 'Workflows réutilisables', usage: 'Utilisation', inputs: 'Entrées', secrets: 'Secrets' },
  es: { group: 'Workflows reutilizables', usage: 'Uso', inputs: 'Entradas', secrets: 'Secretos' },
} satisfies Record<Locale, Record<string, string>>;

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

/**
 * One page per workflow and language: English from the workflow file itself, another language from
 * `docs/site/_workflows.<locale>.ts` when it exists (without it, the site shows the English page with a notice).
 */
async function workflowPages(
  root: string,
  highlight: (code: string, lang: string) => Promise<string>,
  locales: Locale[],
  defaultLocale: Locale,
): Promise<GeneratedPage[]> {
  const translations = new Map<Locale, WorkflowTranslations>();
  for (const locale of locales) {
    const path = join(root, `docs/site/_workflows.${locale}.ts`);
    if (locale !== defaultLocale && existsSync(path)) {
      translations.set(locale, ((await import(path)) as { translations: WorkflowTranslations }).translations);
    }
  }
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
    const usageHtml = await highlight(usage(file, example, required, secrets.length > 0), 'yaml');
    const english = { description, summary: summary(source), inputs: {} as Record<string, string> };
    return locales.flatMap((locale) => {
      const words = locale === defaultLocale ? english : translations.get(locale)?.[file];
      if (!words) return [];
      const page: GeneratedPage = {
        route: `/workflows/${file}/`,
        locale,
        title: `${file}.yml`,
        description: words.description,
        module: 'docs/site/_workflow.tsx',
        props: {
          summary: words.summary,
          usage: usageHtml,
          inputs: inputs.map((input) => ({ ...input, description: words.inputs[input.name] ?? input.description })),
          secrets,
        },
        sidebar: { group: PAGE_WORDS[locale].group, order: index },
        editPath: locale === defaultLocale ? `.github/workflows/${file}.yml` : `docs/site/_workflows.${locale}.ts`,
        toc: [
          { id: 'usage', text: PAGE_WORDS[locale].usage, depth: 2 },
          { id: 'inputs', text: PAGE_WORDS[locale].inputs, depth: 2 },
          ...(secrets.length > 0 ? [{ id: 'secrets', text: PAGE_WORDS[locale].secrets, depth: 2 as const }] : []),
        ],
      };
      return [page];
    });
  });
  return (await Promise.all(pages)).flat();
}

/** A JSON file of this repository. */
const json = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(import.meta.dirname, path), 'utf8')) as Record<string, unknown>;

/** The spec sheet, counted from the presets themselves. */
const oxlint = json('oxlint/oxlintrc.json');
const typescriptExports = Object.keys(json('typescript/package.json').exports as object);
const packages = json('package.json').workspaces as string[];
const printWidth = json('oxfmt/oxfmtrc.json').printWidth as number;
const specs = [
  { label: 'Packages', value: String(packages.length) },
  { label: 'TypeScript presets', value: String(typescriptExports.filter((name) => name !== './package.json').length) },
  { label: 'oxlint rules', value: String(Object.keys(oxlint.rules as object).length) },
  { label: 'oxlint plugins', value: String((oxlint.plugins as string[]).length) },
  { label: 'Line width', value: `${String(printWidth)} columns` },
  { label: 'Reusable workflows', value: String(WORKFLOWS.length) },
  {
    label: 'Runtime dependencies',
    value: String(
      packages.reduce((sum, name) => sum + Object.keys(json(`${name}/package.json`).dependencies ?? {}).length, 0),
    ),
  },
  { label: 'Licence', value: 'MIT' },
];

/** The English list with another language's words, item by item, in the same order. */
function translate<T extends object>(items: T[], words: Array<Partial<T>>): T[] {
  return items.map((item, index) => ({ ...item, ...words[index] }));
}

const actions = [
  { label: 'Get started', href: '/overview/' },
  { label: 'Workflows', href: '/workflows/package-ci/', variant: 'secondary' as const },
];

const features = [
  {
    title: 'Six presets',
    description:
      'Four tsconfig presets (base, react, library, node), the oxlint rules and the oxfmt rules. Pick one: the bay patches it in.',
    icon: 'stack' as const,
  },
  {
    title: 'One line to adopt',
    description:
      "The line a project writes to use the preset: an extends or an import of the package's own export, nothing to copy.",
    icon: 'plug' as const,
  },
  {
    title: 'The settings it holds',
    description:
      'Read from the preset file at build time. For tsconfig the extends chain is followed: marked rows are set by the preset itself, the others it inherits.',
    icon: 'sliders-horizontal' as const,
  },
  {
    title: 'Reusable workflows',
    description:
      'CI, release and Pages: the uses line and the required inputs nothing ui passes, with every input the workflow accepts.',
    icon: 'flow-arrow' as const,
  },
  {
    title: 'Readout',
    description: 'The import path, the file in this repository, and how many options or rules it sets.',
    icon: 'gauge' as const,
  },
  {
    title: 'Versioned on its own',
    description:
      'Each package has its own version and changelog through Changesets. Plain JSON: nothing runs at install.',
    icon: 'tag' as const,
  },
];

const nav = [
  { label: 'Docs', href: '/typescript/' },
  { label: 'Workflows', href: '/workflows/package-ci/' },
  { label: 'Releases', href: 'https://github.com/getnothing/config/releases' },
];

export default {
  project: 'config',
  title: 'nothing config',
  tagline: 'Shared TypeScript, oxlint and oxfmt configuration, and the reusable workflows of every getnothing project.',
  seo: {
    title: 'nothing config — shared tooling presets and CI workflows',
    description:
      'The TypeScript, oxlint and oxfmt presets every getnothing project extends, and the reusable GitHub Actions workflows that check, release and publish them.',
  },
  repo: 'getnothing/config',
  contentDir: 'docs/site',
  home: {
    install: 'pnpm add -D @getnothing/typescript',
    actions,
    demo: 'docs/site/_demo.tsx',
    features,
    specs,
  },
  nav,
  locales: ['en', 'fr', 'es'],
  translations: {
    fr: {
      tagline:
        'La configuration partagée TypeScript, oxlint et oxfmt, et les workflows réutilisables de chaque projet getnothing.',
      seo: {
        title: 'nothing config — presets et workflows CI partagés',
        description:
          'Les presets TypeScript, oxlint et oxfmt qu’étend chaque projet getnothing, et les workflows GitHub Actions réutilisables qui les vérifient et les publient.',
      },
      nav: translate(nav, [{ label: 'Documentation' }, { label: 'Workflows' }, { label: 'Versions' }]),
      home: {
        actions: translate(actions, [{ label: 'Bien démarrer' }, { label: 'Workflows' }]),
        features: translate(features, [
          {
            title: 'Six presets',
            description:
              'Quatre presets tsconfig (base, react, library, node), les règles oxlint et les règles oxfmt. Choisissez-en un : la baie le branche.',
          },
          {
            title: 'Une ligne pour l’adopter',
            description:
              'La ligne qu’un projet écrit pour utiliser le preset : un extends ou un import de l’export du paquet, rien à copier.',
          },
          {
            title: 'Les réglages qu’il contient',
            description:
              'Lus dans le fichier du preset au build. Pour tsconfig, la chaîne des extends est suivie : les lignes marquées sont fixées par le preset lui-même, les autres sont héritées.',
          },
          {
            title: 'Workflows réutilisables',
            description:
              'CI, publication et Pages : la ligne uses et les entrées obligatoires que passe nothing ui, avec toutes les entrées que le workflow accepte.',
          },
          {
            title: 'Relevé',
            description: 'Le chemin d’import, le fichier dans ce dépôt, et le nombre d’options ou de règles fixées.',
          },
          {
            title: 'Versionné séparément',
            description:
              'Chaque paquet a sa propre version et son journal des modifications grâce à Changesets. Du JSON pur : rien ne s’exécute à l’installation.',
          },
        ]),
        specs: translate(specs, [
          { label: 'Paquets' },
          { label: 'Presets TypeScript' },
          { label: 'Règles oxlint' },
          { label: 'Plugins oxlint' },
          { label: 'Largeur de ligne', value: `${String(printWidth)} colonnes` },
          { label: 'Workflows réutilisables' },
          { label: 'Dépendances à l’exécution' },
          { label: 'Licence' },
        ]),
      },
    },
    es: {
      tagline:
        'La configuración compartida de TypeScript, oxlint y oxfmt, y los workflows reutilizables de cada proyecto getnothing.',
      seo: {
        title: 'nothing config — presets y workflows de CI compartidos',
        description:
          'Los presets de TypeScript, oxlint y oxfmt que extiende cada proyecto getnothing, y los workflows reutilizables de GitHub Actions que los comprueban y publican.',
      },
      nav: translate(nav, [{ label: 'Documentación' }, { label: 'Workflows' }, { label: 'Versiones' }]),
      home: {
        actions: translate(actions, [{ label: 'Empezar' }, { label: 'Workflows' }]),
        features: translate(features, [
          {
            title: 'Seis presets',
            description:
              'Cuatro presets de tsconfig (base, react, library, node), las reglas de oxlint y las de oxfmt. Elige uno: la bahía lo conecta.',
          },
          {
            title: 'Una línea para adoptarlo',
            description:
              'La línea que escribe un proyecto para usar el preset: un extends o un import del export del paquete, nada que copiar.',
          },
          {
            title: 'Los ajustes que contiene',
            description:
              'Leídos del archivo del preset en el build. En tsconfig se sigue la cadena de extends: las filas marcadas las fija el propio preset, las demás se heredan.',
          },
          {
            title: 'Workflows reutilizables',
            description:
              'CI, publicación y Pages: la línea uses y las entradas obligatorias que pasa nothing ui, con todas las entradas que acepta el workflow.',
          },
          {
            title: 'Lectura',
            description: 'La ruta de import, el archivo en este repositorio y cuántas opciones o reglas fija.',
          },
          {
            title: 'Versionado por separado',
            description:
              'Cada paquete tiene su propia versión y su registro de cambios con Changesets. JSON puro: nada se ejecuta al instalar.',
          },
        ]),
        specs: translate(specs, [
          { label: 'Paquetes' },
          { label: 'Presets de TypeScript' },
          { label: 'Reglas de oxlint' },
          { label: 'Plugins de oxlint' },
          { label: 'Ancho de línea', value: `${String(printWidth)} columnas` },
          { label: 'Workflows reutilizables' },
          { label: 'Dependencias en tiempo de ejecución' },
          { label: 'Licencia' },
        ]),
      },
    },
  },
  pages: ({ root, highlight, locales, defaultLocale }) => workflowPages(root, highlight, locales, defaultLocale),
} satisfies DocsConfig;
