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

    try {
      if (theme === 'system') window.localStorage.removeItem(KEY);
      else window.localStorage.setItem(KEY, theme);
    } catch {
      // A colour nobody could remember is not a reason to break the page.
    }
  }, [theme]);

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
