/** A reusable workflow's page in another language: `_workflows.<locale>.ts` exports one per workflow file. */
export interface WorkflowTranslation {
  /** The page description (search results, link previews). */
  description: string;
  /** The comment block under `name:`, line by line as in the YAML (`- ` and `1. ` start list items). */
  summary: string[];
  /** Each input's description, by input name. */
  inputs: Record<string, string>;
}

export type WorkflowTranslations = Record<string, WorkflowTranslation>;
