import { CodeBlock, PropsTable, type PropRow } from '@getnothing/docs';
import type { ReactNode } from 'react';

interface WorkflowPageProps {
  summary: string[];
  /** The usage example, highlighted. */
  usage: string;
  inputs: PropRow[];
  secrets: Array<{ name: string; required?: boolean }>;
}

/** `inline code` in the YAML comments becomes <code>. */
function inline(text: string): ReactNode[] {
  return text
    .split(/(`[^`]+`)/)
    .map((part, index) =>
      part.startsWith('`') && part.endsWith('`') ? <code key={index}>{part.slice(1, -1)}</code> : part,
    );
}

/** The YAML comment block as paragraphs and lists: `- ` and `1. ` lines start items, indented lines continue them. */
function Summary({ lines }: { lines: string[] }) {
  const blocks: Array<{ kind: 'p' | 'ul' | 'ol'; items: string[] }> = [];
  for (const line of lines) {
    const bullet = /^- (.*)/.exec(line);
    const numbered = /^\d+\. (.*)/.exec(line);
    const last = blocks.at(-1);
    if (bullet || numbered) {
      const kind = bullet ? 'ul' : 'ol';
      const text = (bullet ?? numbered)?.[1] ?? '';
      if (last?.kind === kind) last.items.push(text);
      else blocks.push({ kind, items: [text] });
    } else if (line.startsWith('  ') && last && last.kind !== 'p') {
      last.items[last.items.length - 1] += ` ${line.trim()}`;
    } else if (last?.kind === 'p') {
      last.items[0] += ` ${line.trim()}`;
    } else {
      blocks.push({ kind: 'p', items: [line.trim()] });
    }
  }
  return (
    <>
      {blocks.map((block, index) => {
        if (block.kind === 'p') return <p key={index}>{inline(block.items[0] ?? '')}</p>;
        const List = block.kind;
        return (
          <List key={index}>
            {block.items.map((item, at) => (
              <li key={at}>{inline(item)}</li>
            ))}
          </List>
        );
      })}
    </>
  );
}

export default function WorkflowPage({ summary, usage, inputs, secrets }: WorkflowPageProps) {
  return (
    <>
      <Summary lines={summary} />
      <h2 id="usage">Usage</h2>
      <CodeBlock className="shiki" dangerouslySetInnerHTML={{ __html: usage }} />
      <h2 id="inputs">Inputs</h2>
      <PropsTable rows={inputs} label="Inputs" />
      {secrets.length > 0 && (
        <>
          <h2 id="secrets">Secrets</h2>
          <ul>
            {secrets.map((secret) => (
              <li key={secret.name}>
                <code>{secret.name}</code>
                {secret.required ? ', required' : ', optional'}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
