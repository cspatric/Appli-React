/**
 * Light, dark, or whatever the machine says.
 *
 * Three states rather than two, and the third is the important one: "system"
 * follows the operating system, which is what somebody who has set their laptop
 * to go dark at sunset actually wants. A two-way toggle silently overrides that
 * decision the first time it is touched.
 *
 * The choice is stamped on `<html>` as `data-theme`, which is what the
 * stylesheet keys off — so the paint happens in CSS and nothing re-renders to
 * change a colour. In `system` no attribute is set at all, and
 * `prefers-color-scheme` decides.
 *
 * It is remembered per browser in `localStorage`, wrapped: a private window or
 * a browser with site data blocked throws on the read, and a page that will not
 * load because it could not remember a colour is a worse page.
 */
import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark' | 'system';

const KEY = 'theme';

/**
 * The colour iOS paints its own bars with, above and below the page.
 *
 * The element is replaced rather than updated, and that is the whole point of
 * this function existing. Safari reads `theme-color` when the tag appears and
 * does not re-read it when the `content` of a tag it has already seen changes
 * — so `setAttribute` left the status bar and the toolbar on the colour they
 * had at load. Toggling to dark gave a black page between two white bars, and
 * only a reload put them right, which is exactly what it looked like: a page
 * that had changed theme and a browser that had not been told.
 *
 * Removing the tag and appending a new one is a tag appearing, which Safari
 * does read. Chrome and Firefox are happy either way.
 */
function paintTheChrome(colour: string): void {
  const fresh = document.createElement('meta');
  fresh.name = 'theme-color';
  fresh.content = colour;

  // Every one of them: the document ships with one, and a previous call left
  // one behind. Two tags without `media` and the first wins, which would pin
  // the colour to whatever was there first.
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((old) => old.remove());
  document.head.appendChild(fresh);
}

function stored(): Theme {
  try {
    const found = window.localStorage.getItem(KEY);

    return found === 'light' || found === 'dark' ? found : 'system';
  } catch {
    return 'system';
  }
}

export interface ThemeChoice {
  theme: Theme;
  /** What is actually on screen right now, `system` resolved. */
  resolved: 'light' | 'dark';
  /** Steps light → dark → system, which is the order somebody explores them in. */
  cycle: () => void;
  set: (theme: Theme) => void;
}

export function useTheme(): ThemeChoice {
  const [theme, setTheme] = useState<Theme>(stored);
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  );

  // Followed while the choice is `system`, and while it is not: somebody who
  // switches their machine to dark and then picks `system` should not have to
  // reload to be believed.
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!query) return undefined;

    const follow = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener('change', follow);

    return () => query.removeEventListener('change', follow);
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;

    if (theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);

    // `data-boot` and the strip above the page are both set by
    // `theme-boot.js`, before this bundle exists, from the same stored key.
    // Kept in step here so a toggle changes the browser's own chrome too.
    const dark = theme === 'dark' || (theme === 'system' && systemDark);

    if (dark) root.setAttribute('data-boot', 'dark');
    else root.removeAttribute('data-boot');

    paintTheChrome(dark ? '#0a0a0b' : '#ffffff');

    try {
      if (theme === 'system') window.localStorage.removeItem(KEY);
      else window.localStorage.setItem(KEY, theme);
    } catch {
      // A colour nobody could remember is not a reason to break the page.
    }
  }, [theme, systemDark]);

  const cycle = useCallback(
    () => setTheme((current) => (current === 'light' ? 'dark' : current === 'dark' ? 'system' : 'light')),
    [],
  );

  return {
    theme,
    resolved: theme === 'system' ? (systemDark ? 'dark' : 'light') : theme,
    cycle,
    set: setTheme,
  };
}
