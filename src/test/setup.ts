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
  window.document.documentElement.removeAttribute('data-theme');
  window.localStorage.removeItem('theme');
});
