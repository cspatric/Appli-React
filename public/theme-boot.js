/**
 * Which theme to paint, decided before anything is painted.
 *
 * A file rather than an inline `<script>`, and the reason is the policy the
 * page is served under: `script-src 'self'` with no `'unsafe-inline'` refuses
 * an inline block, so this never ran in production. What that cost was not the
 * flash it was written to prevent -- it was `<meta name="theme-color">`, which
 * stayed on its light value, so iOS painted the bar above a dark page white.
 *
 * A hash in the policy would have worked too and would go stale the first time
 * anybody edited a line of this. Same origin does not.
 *
 * Loaded blocking, in `<head>`, ahead of the stylesheet: everything here has to
 * have happened before the first paint or it is pointless.
 */
(function () {
  var root = document.documentElement;

  try {
    var choice = window.localStorage.getItem('theme');

    // Only the two explicit choices. `system`, and a browser that refuses
    // to remember anything, both leave the attribute off — which is
    // exactly what the stylesheet's `prefers-color-scheme` block wants.
    if (choice === 'light' || choice === 'dark') root.setAttribute('data-theme', choice);
  } catch (error) {
    // A private window throws on the read. A page that will not load
    // because it could not remember a colour is a worse page.
  }

  var dark =
    root.getAttribute('data-theme') === 'dark' ||
    (!root.hasAttribute('data-theme') &&
      !!window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (dark) root.setAttribute('data-boot', 'dark');

  var strip = document.querySelector('meta[name="theme-color"]');
  if (strip) strip.setAttribute('content', dark ? '#0a0a0b' : '#ffffff');
})();
