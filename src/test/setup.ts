import '@testing-library/jest-dom/vitest';

import { afterEach, beforeEach, vi } from 'vitest';

afterEach(() => {
  vi.restoreAllMocks();
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

/**
 * The interface picks its language from the browser, and jsdom's browser says
 * `en-US`. This suite asserts on the Portuguese strings — the language they
 * were written in, and the one the other two are checked against — so the
 * choice is pinned the way a person's would be: in `localStorage`.
 *
 * A test about switching languages sets its own value after this runs.
 */
beforeEach(() => {
  window.localStorage.setItem('locale', 'pt');
  // The guided walk opens over the application on a browser that has never
  // seen it, which every test browser is. Pinned shut here for the same
  // reason the language is pinned: it is a first-visit behaviour, and almost
  // no test in this suite is about a first visit. `Tour.test.tsx` clears it.
  window.localStorage.setItem('tour-taken', 'yes');
  // And the advert that follows it, for the same reason: it opens over the
  // application once per visit, and every test render is a fresh visit.
  window.sessionStorage.setItem('flyer-shown', 'yes');
  window.document.documentElement.removeAttribute('data-theme');
  window.localStorage.removeItem('theme');
});
