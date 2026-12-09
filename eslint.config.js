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
    // The theme bootstrap is a plain script the browser runs as it is, before
    // the bundle exists, so it is written in ES5 on purpose and never
    // transpiled. It reads the page's globals, and its empty `catch (error)` is
    // the old spelling: optional catch binding would be newer syntax than the
    // file is allowed to assume.
    files: ['public/theme-boot.js'],
    languageOptions: {
      ecmaVersion: 5,
      sourceType: 'script',
      globals: { window: 'readonly', document: 'readonly' },
    },
    rules: { '@typescript-eslint/no-unused-vars': ['error', { caughtErrors: 'none' }] },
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
