import react from '@vitejs/plugin-react';
// From `vitest/config`, not `vite`: it is the one whose `defineConfig` knows
// about the `test` block below.
import { defineConfig } from 'vitest/config';

/**
 * The dev server proxies the API instead of talking to it cross-origin.
 *
 * That is not a convenience, it is what makes the session work at all. The
 * cookie is HttpOnly and SameSite=Lax, and the CSRF token is read from a second
 * cookie by JavaScript; served through the proxy, the browser sees one origin
 * and both behave exactly as they will in production. Pointing fetch straight at
 * :5000 would mean CORS, credentialed requests and a cookie story that differs
 * from the deployed one — which is the kind of difference that only shows up
 * after a deploy.
 *
 * In production this app is built to `dist/` and served by Flask itself, so the
 * same-origin assumption holds there too: Caddy serves this bundle and the API
 * from one hostname, so the browser sees a single site in both places.
 */
// Where the API is, from wherever this dev server happens to be running.
//
// `localhost` on a laptop; the service name when the dev server is itself a
// container, because there `localhost` is the container and the API is not in
// it. One variable rather than two configs: the proxy is the same idea in both
// places, only the address differs.
// Declared rather than pulled in with `@types/node`: this file is the only
// place in the repository that reads an environment variable, and one line
// beats a dependency and a `types` entry in the tsconfig for it.
declare const process: { env: Record<string, string | undefined> };

const API = process.env.VITE_API_TARGET ?? 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Bound to every interface so the port published by Docker reaches it. On
    // a laptop it changes nothing.
    host: true,
    proxy: {
      '/api': { target: API, changeOrigin: false },
      '/auth': { target: API, changeOrigin: false },
      '/appmax': { target: API, changeOrigin: false },
      '/openapi.json': { target: API, changeOrigin: false },
    },
  },
  build: {
    outDir: 'dist',
    // Flask serves these from /assets; keeping the default keeps that mapping
    // obvious in both the template and the route.
    assetsDir: 'assets',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    css: false,
  },
});
