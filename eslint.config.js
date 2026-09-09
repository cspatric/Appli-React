import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'src/api/schema.d.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: { window: 'readonly', document: 'readonly' } },
  },
  {
    // The service worker runs in a worker, not in a page: no `window`, and
    // `self` is a `ServiceWorkerGlobalScope`. Linted with the page's globals it
    // reports every line of itself as undefined.
    files: ['public/sw.js'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        self: 'readonly',
        caches: 'readonly',
        clients: 'readonly',
        fetch: 'readonly',
        URL: 'readonly',
        Response: 'readonly',
        Request: 'readonly',
      },
    },
  },
);
