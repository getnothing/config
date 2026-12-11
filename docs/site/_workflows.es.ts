import type { WorkflowTranslations } from './_workflows.types.ts';

export const translations: WorkflowTranslations = {
  'package-ci': {
    description:
      'Comprueba un proyecto dentro del monorepo: el formato y luego el build, el lint, la comprobación de tipos y los tests con Turborepo.',
    summary: [
      'Construye y comprueba un proyecto getnothing dentro del monorepo, para que las dependencias entre repositorios apunten',
      'al último `main` de cada repositorio hermano (enlazado por el hook de pnpm del monorepo) en vez de a una versión publicada.',
      'Para un proyecto con sitio de documentación, después lista como aviso las páginas aún sin traducir y las traducciones',
      'más antiguas que su original.',
    ],
    inputs: {
      path: 'Ruta del submódulo del repositorio que llama dentro de getnothing/monorepo, por ejemplo packages/ui.',
      filter:
        'Filtros de pnpm separados por espacios que eligen el proyecto o los proyectos a comprobar, por ejemplo @getnothing/ui.',
      tasks: 'Tareas de Turbo que se ejecutan.',
      playwright: 'Instala Chromium para Playwright (tests en el navegador).',
    },
  },
  'package-release': {
    description:
      'Aplica los changesets pendientes y luego publica, etiqueta y crea la GitHub Release de cada nueva versión de un proyecto.',
    summary: [
      'En `main`, en dos pasos:',
      '1. version: en un checkout aislado (sin monorepo por encima, para que Changesets tome este repositorio como raíz),',
      '   aplica los changesets pendientes y luego hace commit y push de las nuevas versiones y registros de cambios a `main`.',
      '2. publicación: construye dentro del monorepo y, para cada paquete público cuya versión aún no tiene etiqueta,',
      '   publica en npm (si existe el secreto NPM_TOKEN), crea la etiqueta y una GitHub Release con el tarball del paquete.',
    ],
    inputs: {
      path: 'Ruta del submódulo del repositorio que llama dentro de getnothing/monorepo, por ejemplo packages/ui.',
      filter: 'Filtros de pnpm separados por espacios de los proyectos que se construyen antes de publicar.',
    },
  },
  'package-pages': {
    description:
      'Publica el sitio de GitHub Pages de un proyecto, generado por @getnothing/docs a partir de su docs.config.ts.',
    summary: [
      'Publica el sitio de GitHub Pages del repositorio que llama, generado por @getnothing/docs a partir de su docs.config.ts.',
      'El `command` opcional se ejecuta primero, desde la carpeta del repositorio (por ejemplo, un paso que genera archivos',
      'que el sitio copia). Se pueden añadir archivos estáticos con `extra` (una carpeta relativa al repositorio, copiada',
      'sobre el sitio). Antes de publicarlo, las tres primeras páginas de su sitemap deben pasar el control Lighthouse de',
      '@getnothing/docs (`scripts/lighthouse.ts`, umbrales en su `THRESHOLDS`), o no se despliega nada; las puntuaciones y',
      'las medidas van al resumen del job.',
    ],
    inputs: {
      path: 'Ruta del submódulo del repositorio que llama dentro de getnothing/monorepo, por ejemplo packages/ui.',
      filter:
        'Filtros de pnpm separados por espacios de los proyectos que se construyen antes del sitio, por ejemplo @getnothing/ui.',
      command:
        'Comando que se ejecuta en la carpeta del repositorio antes de generar el sitio, por ejemplo un build de Storybook que el sitio copia.',
      output: 'Carpeta, relativa al repositorio, que contiene el sitio generado.',
      docs: 'Se ignora: todos los sitios se generan con @getnothing/docs. Se mantiene para que las llamadas que lo pasan sigan funcionando.',
      extra: 'Carpeta, relativa al repositorio, que se copia en el sitio después de generarlo.',
      lighthouse:
        'Ejecuta el control Lighthouse de @getnothing/docs sobre las tres primeras páginas del sitemap (móvil, mediana de tres pasadas, presupuesto de bytes del repositorio); sus umbrales son THRESHOLDS en scripts/lighthouse.ts. false lo omite.',
    },
  },
};
