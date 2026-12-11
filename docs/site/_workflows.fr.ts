import type { WorkflowTranslations } from './_workflows.types.ts';

export const translations: WorkflowTranslations = {
  'package-ci': {
    description:
      'Vérifie un projet dans le monorepo : le formatage, puis le build, le lint, la vérification des types et les tests avec Turborepo.',
    summary: [
      'Construit et vérifie un projet getnothing dans le monorepo, pour que les dépendances entre dépôts pointent vers le',
      'dernier `main` de chaque dépôt voisin (relié par le hook pnpm du monorepo) plutôt que vers une version publiée.',
      'Pour un projet qui a un site de documentation, il liste ensuite, en avertissement, les pages pas encore traduites',
      'et les traductions plus anciennes que leur original.',
    ],
    inputs: {
      path: 'Chemin du sous-module du dépôt appelant dans getnothing/monorepo, par exemple packages/ui.',
      filter:
        'Filtres pnpm séparés par des espaces qui choisissent le ou les projets à vérifier, par exemple @getnothing/ui.',
      tasks: 'Tâches Turbo à exécuter.',
      playwright: 'Installe Chromium pour Playwright (tests dans le navigateur).',
    },
  },
  'package-release': {
    description:
      'Applique les changesets en attente, puis publie, tague et crée la GitHub Release de chaque nouvelle version d’un projet.',
    summary: [
      'Sur `main`, en deux étapes :',
      '1. version : dans un checkout isolé (sans monorepo au-dessus, pour que Changesets prenne ce dépôt pour sa racine),',
      '   applique les changesets en attente, puis commite et pousse les nouvelles versions et les journaux des modifications sur `main`.',
      '2. publication : construit dans le monorepo, puis, pour chaque paquet public dont la version n’a pas encore de tag,',
      '   publie sur npm (quand le secret NPM_TOKEN existe), pose le tag et crée une GitHub Release avec l’archive du paquet.',
    ],
    inputs: {
      path: 'Chemin du sous-module du dépôt appelant dans getnothing/monorepo, par exemple packages/ui.',
      filter: 'Filtres pnpm séparés par des espaces des projets à construire avant la publication.',
    },
  },
  'package-pages': {
    description: 'Publie le site GitHub Pages d’un projet, généré par @getnothing/docs à partir de son docs.config.ts.',
    summary: [
      'Publie le site GitHub Pages du dépôt appelant, généré par @getnothing/docs à partir de son docs.config.ts. La',
      'commande facultative `command` s’exécute d’abord, depuis le dossier du dépôt (par exemple une étape qui génère des',
      'fichiers que le site copie). Des fichiers statiques supplémentaires peuvent être ajoutés avec `extra` (un dossier',
      'relatif au dépôt, copié par-dessus le site). Avant sa publication, les trois premières pages de son sitemap doivent',
      'passer le contrôle Lighthouse de @getnothing/docs (`scripts/lighthouse.ts`, seuils dans son `THRESHOLDS`), sinon',
      'rien n’est déployé ; les scores et les mesures vont dans le résumé du job.',
    ],
    inputs: {
      path: 'Chemin du sous-module du dépôt appelant dans getnothing/monorepo, par exemple packages/ui.',
      filter:
        'Filtres pnpm séparés par des espaces des projets à construire avant le site, par exemple @getnothing/ui.',
      command:
        'Commande exécutée dans le dossier du dépôt avant la génération du site, par exemple un build de Storybook que le site copie.',
      output: 'Dossier, relatif au dépôt, qui contient le site généré.',
      docs: 'Ignorée : chaque site est généré avec @getnothing/docs. Conservée pour que les appels qui la passent continuent de fonctionner.',
      extra: 'Dossier, relatif au dépôt, copié dans le site après la génération.',
      lighthouse:
        'Lance le contrôle Lighthouse de @getnothing/docs sur les trois premières pages du sitemap (mobile, médiane de trois passes, budget d’octets du dépôt) ; ses seuils sont THRESHOLDS dans scripts/lighthouse.ts. false le saute.',
    },
  },
};
