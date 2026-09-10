/**
 * The one thing a test needs from Node, declared rather than depended on.
 *
 * `theme.test.ts` reads `styles.css` as text: the stylesheet is the artefact
 * being asserted about, and `css: false` in the vitest config means an
 * `import '...?raw'` resolves to an empty string here. So it goes through
 * `node:fs`, which has no types in this project.
 *
 * Same trade as the `declare const process` in `vite.config.ts`, for the same
 * reason: one declaration of the single function actually called beats adding
 * `@types/node` and a `types` entry to the tsconfig for it.
 */
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
}
