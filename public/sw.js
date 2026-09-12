/**
 * The service worker: enough to install, and nothing that can serve stale data.
 *
 * A resume generator has no offline story worth pretending to — every useful
 * action is a model call. So this worker exists for the two things it can
 * honestly do: satisfy the installability requirement, and make a cold start on
 * a phone network immediate instead of a blank screen.
 *
 * Two caches, because the two kinds of request have opposite correct answers:
 *
 *   the shell   `index.html`, the manifest and the icons: network-first with a
 *               cache fallback. Network-first, not cache-first, because a
 *               deploy changes which hashed bundle the document asks for, and a
 *               shell served from cache would go asking for a bundle that no
 *               longer exists.
 *   the bundle  `/assets/*`: cache-first and kept. The filenames carry a
 *               content hash, so a name that is in the cache is the file it
 *               always was, and a new build simply asks for new names.
 *
 * Everything else — the API, the OIDC round trip, the generated PDFs — is not
 * intercepted at all. `fetch` is left to the browser, so a credentialed request
 * behaves exactly as it does with no worker installed. That is the important
 * part: a cache that answered for `/api` would show somebody another session's
 * profile, and no cold-start gain is worth that.
 */

// Bumped on a deploy whose old caches must not survive it. The names below
// carry it, and `activate` deletes every cache that is not one of them — so a
// browser holding a bundle from before the bump drops it instead of serving it
// for another week. It is one character of housekeeping and it is the only
// thing here that can be *made* to happen from the server side.
const VERSION = 'v2';
const SHELL = `shell-${VERSION}`;
const BUNDLE = `bundle-${VERSION}`;

/** What a cold start needs before it can draw anything. */
const PRECACHE = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'];

/** Never cached, never intercepted: everything that carries or reads a session. */
const PASSTHROUGH = [/^\/api\//, /^\/auth\//, /^\/docs/, /^\/openapi\.json$/, /^\/metrics$/];

self.addEventListener('install', (event) => {
  // One `add` per entry rather than `addAll`, which rejects as a unit: a single
  // missing icon would otherwise leave no worker installed at all.
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => Promise.all(PRECACHE.map((path) => cache.add(path).catch(() => undefined)))),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== SHELL && name !== BUNDLE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(BUNDLE);
  const hit = await cache.match(request);

  if (hit) return hit;

  const answer = await fetch(request);
  if (answer.ok) void cache.put(request, answer.clone());

  return answer;
}

async function networkFirst(request, key) {
  const cache = await caches.open(SHELL);

  try {
    const answer = await fetch(request);
    if (answer.ok) void cache.put(key, answer.clone());

    return answer;
  } catch (offline) {
    const hit = await cache.match(key);
    if (hit) return hit;

    throw offline;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;
  if (PASSTHROUGH.some((pattern) => pattern.test(url.pathname))) return;

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));

    return;
  }

  // Every navigation is the same document. The routes are real paths now and
  // the server answers all of them with one `index.html`, so they are still
  // keyed on `/`: one shell in the cache, whichever address a cold start began
  // at, and no per-route copy to go stale on the next deploy.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, '/'));

    return;
  }

  const shellFile =
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.webmanifest' ||
    url.pathname === '/favicon.svg';

  if (shellFile) event.respondWith(networkFirst(request, url.pathname));
});
