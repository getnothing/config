// The home's live demo, a patch bay: pick a preset and see the one line a project writes, patched into the settings
// the preset file really holds; pick a reusable workflow and see its call and its inputs. Every value below is read
// from the files of this repository at build time (`?raw`), so the demo cannot drift from the presets.
import { useI18n } from '@getnothing/docs';
import { Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@getnothing/ui';
import { useState } from 'react';

import ciSource from '../../.github/workflows/package-ci.yml?raw';
import pagesSource from '../../.github/workflows/package-pages.yml?raw';
import releaseSource from '../../.github/workflows/package-release.yml?raw';
import oxfmtSource from '../../oxfmt/oxfmtrc.json?raw';
import oxfmtPackage from '../../oxfmt/package.json?raw';
import oxlintSource from '../../oxlint/oxlintrc.json?raw';
import oxlintPackage from '../../oxlint/package.json?raw';
import baseSource from '../../typescript/base.json?raw';
import librarySource from '../../typescript/library.json?raw';
import nodeSource from '../../typescript/node.json?raw';
import typescriptPackage from '../../typescript/package.json?raw';
import reactSource from '../../typescript/react.json?raw';

import './_demo.css';

// The bay's labels in each language; the settings, the file names and the YAML stay as the files write them.
const en = {
  preset: 'Preset',
  yourProject: 'Your project',
  count: (count: number, unit: 'options' | 'rules') => `${count} ${unit}`,
  settingsOf: (file: string) => `Settings of ${file}`,
  reusableWorkflow: 'Reusable workflow',
  workflow: 'Workflow',
  inputsOf: (file: string) => `Inputs of ${file}`,
  required: 'required',
  secret: 'secret',
  file: 'File',
  rules: 'Rules',
  options: 'Options',
};
type Copy = typeof en;

const fr: Copy = {
  preset: 'Preset',
  yourProject: 'Votre projet',
  count: (count, unit) => {
    if (unit === 'rules') return `${count} ${count < 2 ? 'règle' : 'règles'}`;
    return `${count} ${count < 2 ? 'option' : 'options'}`;
  },
  settingsOf: (file) => `Réglages de ${file}`,
  reusableWorkflow: 'Workflow réutilisable',
  workflow: 'Workflow',
  inputsOf: (file) => `Entrées de ${file}`,
  required: 'obligatoire',
  secret: 'secret',
  file: 'Fichier',
  rules: 'Règles',
  options: 'Options',
};

const es: Copy = {
  preset: 'Preset',
  yourProject: 'Tu proyecto',
  count: (count, unit) => {
    if (unit === 'rules') return `${count} ${count === 1 ? 'regla' : 'reglas'}`;
    return `${count} ${count === 1 ? 'opción' : 'opciones'}`;
  },
  settingsOf: (file) => `Ajustes de ${file}`,
  reusableWorkflow: 'Workflow reutilizable',
  workflow: 'Workflow',
  inputsOf: (file) => `Entradas de ${file}`,
  required: 'obligatorio',
  secret: 'secreto',
  file: 'Archivo',
  rules: 'Reglas',
  options: 'Opciones',
};

const COPY = { en, fr, es };

type Json = Record<string, unknown>;

const parse = (source: string): Json => JSON.parse(source) as Json;
const object = (value: unknown): Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : {};

/** A JSON value as it reads in the file, arrays on one line. */
function show(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(show).join(', ')}]`;
  return JSON.stringify(value);
}

/** The import path of an export of a package: `@getnothing/typescript` + `./react.json`. */
function exported(packageSource: string, entry: string): string {
  const manifest = parse(packageSource);
  const name = String(manifest.name);
  if (!(`./${entry}` in object(manifest.exports))) throw new Error(`${name} does not export ./${entry}`);
  return `${name}/${entry}`;
}

interface Setting {
  key: string;
  value: string;
  /** The file the value comes from, after `extends`. */
  from: string;
}

const TSCONFIGS: Record<string, string> = {
  'base.json': baseSource,
  'react.json': reactSource,
  'library.json': librarySource,
  'node.json': nodeSource,
};

/** The compilerOptions a tsconfig preset ends up with, following its `extends` chain inside the package. */
function compilerOptions(file: string): Setting[] {
  const own = parse(TSCONFIGS[file] ?? '{}');
  const parent = typeof own.extends === 'string' ? compilerOptions(own.extends.replace('./', '')) : [];
  const settings = new Map(parent.map((setting) => [setting.key, setting]));
  for (const [key, value] of Object.entries(object(own.compilerOptions)))
    settings.set(key, { key, value: show(value), from: file });
  // What the preset sets itself first, then what it inherits.
  return [...settings.values()].toSorted((a, b) => Number(a.from !== file) - Number(b.from !== file));
}

/** Every setting of a flat JSON preset; `rules` and `overrides` are listed one entry at a time. */
function settingsOf(file: string, source: string): Setting[] {
  return Object.entries(parse(source))
    .filter(([key]) => key !== '$schema')
    .flatMap(([key, value]) => {
      if (key === 'rules')
        return Object.entries(object(value)).map(([rule, level]) => ({ key: rule, value: show(level), from: file }));
      if (key === 'overrides' && Array.isArray(value))
        return [{ key, value: `${value.length} file group`, from: file }];
      if (typeof value === 'object' && value !== null && !Array.isArray(value))
        return Object.entries(object(value)).map(([name, inner]) => ({
          key: `${key}.${name}`,
          value: show(inner),
          from: file,
        }));
      return [{ key, value: show(value), from: file }];
    });
}

interface Preset {
  id: string;
  /** What a project imports or extends. */
  path: string;
  /** The project file that carries the line. */
  target: string;
  line: string;
  /** The file in this repository. */
  file: string;
  settings: Setting[];
  /** What the count in the readout counts. */
  unit: 'options' | 'rules';
  count: number;
}

const tsconfig = (name: string): Preset => {
  const path = exported(typescriptPackage, `${name}.json`);
  const settings = compilerOptions(`${name}.json`);
  return {
    id: name,
    path,
    target: 'tsconfig.json',
    line: `{ "extends": "${path}" }`,
    file: `typescript/${name}.json`,
    settings,
    unit: 'options',
    count: settings.length,
  };
};

const oxlintRules = Object.keys(object(parse(oxlintSource).rules)).length;
const oxlintPath = exported(oxlintPackage, 'oxlintrc.json');
const oxfmtPath = exported(oxfmtPackage, 'oxfmtrc.json');
const oxfmtSettings = settingsOf('oxfmtrc.json', oxfmtSource);

const PRESETS: Preset[] = [
  tsconfig('base'),
  tsconfig('react'),
  tsconfig('library'),
  tsconfig('node'),
  {
    id: 'oxlint',
    path: oxlintPath,
    target: '.oxlintrc.json',
    line: `{ "extends": ["./node_modules/${oxlintPath}"] }`,
    file: 'oxlint/oxlintrc.json',
    settings: settingsOf('oxlintrc.json', oxlintSource),
    unit: 'rules',
    count: oxlintRules,
  },
  {
    id: 'oxfmt',
    path: oxfmtPath,
    target: 'oxfmt.config.ts',
    line: `import base from '${oxfmtPath}' with { type: 'json' };`,
    file: 'oxfmt/oxfmtrc.json',
    settings: oxfmtSettings,
    unit: 'options',
    count: oxfmtSettings.length,
  },
];

interface Input {
  name: string;
  type: string;
  required: boolean;
  default: string;
}

/** The inputs and secrets of a reusable workflow, read from its `on.workflow_call` block. */
function workflowCall(source: string): { inputs: Input[]; secrets: string[] } {
  const lines = source.split('\n');
  const inputs: Input[] = [];
  const secrets: string[] = [];
  let section = '';
  let current: Input | null = null;
  for (const line of lines.slice(lines.indexOf('  workflow_call:') + 1)) {
    if (line.trim() === '') continue;
    if (!line.startsWith('    ')) break;
    const head = /^ {4}(\w+):$/.exec(line);
    const name = /^ {6}([\w-]+):$/.exec(line);
    const field = /^ {8}(\w+): (.*)$/.exec(line);
    if (head) {
      section = head[1] ?? '';
      current = null;
    } else if (name && section === 'inputs') {
      current = { name: name[1] ?? '', type: 'string', required: false, default: '' };
      inputs.push(current);
    } else if (name && section === 'secrets') {
      secrets.push(name[1] ?? '');
    } else if (field && current) {
      const value = (field[2] ?? '').replace(/^'(.*)'$/, '$1');
      if (field[1] === 'type') current.type = value;
      if (field[1] === 'required') current.required = value === 'true';
      if (field[1] === 'default') current.default = value;
    }
  }
  return { inputs, secrets };
}

/** The job each getnothing project names, and what nothing ui passes to the required inputs. */
const WORKFLOWS = [
  { file: 'package-ci.yml', caller: 'ci.yml', job: 'check', source: ciSource },
  { file: 'package-release.yml', caller: 'release.yml', job: 'release', source: releaseSource },
  { file: 'package-pages.yml', caller: 'pages.yml', job: 'pages', source: pagesSource },
].map((workflow) => ({ ...workflow, ...workflowCall(workflow.source) }));

const UI_INPUTS: Record<string, string> = { path: 'packages/ui', filter: "'@getnothing/ui'" };

export default function Demo() {
  const copy = COPY[useI18n().locale];
  const [presetId, setPresetId] = useState('react');
  const [workflowFile, setWorkflowFile] = useState('package-ci.yml');
  const preset = PRESETS.find((entry) => entry.id === presetId) ?? PRESETS[1];
  const workflow = WORKFLOWS.find((entry) => entry.file === workflowFile) ?? WORKFLOWS[0];
  if (!preset || !workflow) return null;
  const required = workflow.inputs.filter((input) => input.required);

  return (
    <div className="config-demo">
      <Tabs value={preset.id} onValueChange={setPresetId} variant="pills" size="sm" className="config-demo-presets">
        <div data-nd-part="1" className="config-demo-jacks">
          <TabsList aria-label={copy.preset}>
            {PRESETS.map((entry) => (
              <TabsTrigger key={entry.id} value={entry.id}>
                {entry.id}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {PRESETS.map((entry) => (
          <TabsContent key={entry.id} value={entry.id} className="config-demo-patch">
            <div data-nd-part="2" className="config-demo-socket">
              <p className="config-demo-label">
                <span>{copy.yourProject}</span>
                <span>{entry.target}</span>
              </p>
              <code className="config-demo-line">{entry.line}</code>
            </div>
            <div className="config-demo-cable" aria-hidden="true">
              <span className="config-demo-plug" />
            </div>
            <div data-nd-part="3" className="config-demo-socket">
              <p className="config-demo-label">
                <span>{entry.path.split('/').slice(0, 2).join('/')}</span>
                <span>{copy.count(entry.count, entry.unit)}</span>
              </p>
              <div className="config-demo-settings" role="group" tabIndex={0} aria-label={copy.settingsOf(entry.file)}>
                <dl>
                  {entry.settings.map((setting) => (
                    <div key={setting.key} data-inherited={setting.from === entry.file.split('/')[1] ? undefined : ''}>
                      <dt>{setting.key}</dt>
                      <dd>
                        <span>{setting.value}</span>
                        {entry.file.startsWith('typescript/') && (
                          <span className="config-demo-from">{setting.from}</span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <div data-nd-part="4" className="config-demo-socket" role="group" aria-labelledby="config-demo-workflow">
        <div className="config-demo-head">
          <p className="config-demo-label" id="config-demo-workflow">
            {copy.reusableWorkflow}
          </p>
          <div className="config-demo-workflows" role="group" aria-label={copy.workflow}>
            {WORKFLOWS.map((entry) => (
              <Button
                key={entry.file}
                size="sm"
                variant={entry.file === workflow.file ? 'solid' : 'outline'}
                tone={entry.file === workflow.file ? 'primary' : 'neutral'}
                aria-pressed={entry.file === workflow.file}
                onClick={() => setWorkflowFile(entry.file)}
              >
                {entry.file.replace('package-', '').replace('.yml', '')}
              </Button>
            ))}
          </div>
        </div>
        <pre className="config-demo-yaml">
          <code>
            <span className="config-demo-comment">
              # nothing ui, .github/workflows/{workflow.caller}, job {workflow.job} (required inputs)
            </span>
            {'\n'}
            <mark>uses: getnothing/config/.github/workflows/{workflow.file}@main</mark>
            {required.length > 0 &&
              `\nwith: { ${required.map((input) => `${input.name}: ${UI_INPUTS[input.name] ?? '…'}`).join(', ')} }`}
            {workflow.secrets.length > 0 && '\nsecrets: inherit'}
          </code>
        </pre>
        <ul className="config-demo-inputs" aria-label={copy.inputsOf(workflow.file)}>
          {workflow.inputs.map((input) => (
            <li key={input.name}>
              <code>{input.name}</code>
              <span>{input.required ? copy.required : input.default || input.type}</span>
            </li>
          ))}
          {workflow.secrets.map((secret) => (
            <li key={secret}>
              <code>{secret}</code>
              <span>{copy.secret}</span>
            </li>
          ))}
        </ul>
      </div>

      <dl className="nd-readout" data-nd-part="5" aria-live="polite">
        <div>
          <dt>{copy.preset}</dt>
          <dd>{preset.path}</dd>
        </div>
        <div>
          <dt>{copy.file}</dt>
          <dd>{preset.file}</dd>
        </div>
        <div>
          <dt>{preset.unit === 'rules' ? copy.rules : copy.options}</dt>
          <dd>{preset.count}</dd>
        </div>
      </dl>
    </div>
  );
}
