/**
 * Whether the page somebody is looking at has been replaced on the server.
 *
 * A deploy changes the document and the hashed bundle it names. A tab that is
 * already open keeps running the JavaScript it parsed hours ago, and nothing in
 * the browser tells it otherwise — the service worker takes a new version over
 * on the *next navigation*, and somebody working inside a single-page
 * application does not navigate. So a fix ships, the person is looking at the
 * screen it fixes, and it is not there.
 *
 * That is not hypothetical. It cost an afternoon: a quiz was rebuilt, deployed
 * twice, verified in the container, and the person testing it kept seeing the
 * old one — because their tab had been open since before the first deploy and
 * had fetched nothing since. The server log showed the browser asking for
 * nothing at all.
 *
 * **How it decides.** The running bundle names itself: `import.meta.url` is the
 * hashed file this module was loaded from. The document on the server names the
 * bundle it wants. Different names mean a different build. No version file to
 * keep in step, no build-time constant to inject, and it cannot be fooled by a
 * cached document because the check asks for it with `cache: 'no-store'`.
 *
 * **When it looks.** On a timer, and whenever the tab is brought back to the
 * front — the moment somebody returns to a tab they left open is exactly the
 * moment this is worth knowing. Never on every render, and never in
 * development, where the bundle is unhashed and served by Vite.
 *
 * **It never reloads by itself.** Somebody may be halfway through pasting a
 * vacancy, and a page that reloads under them loses it. It reports; the offer
 * to reload is one press and theirs to take.
 */
import { useCallback, useEffect, useState } from 'react';

/** How often to ask, while the tab is in front. */
const EVERY_MS = 10 * 60 * 1000;

/** The bundle this code was loaded from, which is the version it is. */
const RUNNING = bundleOf(import.meta.url);

function bundleOf(url: string): string {
  try {
    return new URL(url, window.location.origin).pathname;
  } catch {
    return '';
  }
}

/** The bundle the server's document asks for, or empty when it cannot be read. */
async function published(): Promise<string> {
  try {
    // `no-store` on purpose: the question is what the *server* says, and a
    // cached answer is the version this tab already has.
    const answer = await fetch('/', { cache: 'no-store' });

    if (!answer.ok) return '';

    const found = (await answer.text()).match(/\/assets\/index-[A-Za-z0-9_-]+\.js/);

    return found ? found[0] : '';
  } catch {
    // Offline, or a network that answered with something else. Not knowing is
    // not the same as there being a new version.
    return '';
  }
}

export function useNewVersion(): boolean {
  const [waiting, setWaiting] = useState(false);

  const look = useCallback(() => {
    // Nothing to compare against: a development bundle has no hash, and a
    // browser that could not tell us its own module URL cannot be asked.
    if (!import.meta.env.PROD || !RUNNING.includes('/assets/')) return;
    if (document.visibilityState !== 'visible') return;

    void published().then((there) => {
      if (there && there !== RUNNING) setWaiting(true);
    });
  }, []);

  useEffect(() => {
    // Not on mount: the page it would be reporting on was fetched a second ago.
    const timer = window.setInterval(look, EVERY_MS);
    window.addEventListener('visibilitychange', look);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('visibilitychange', look);
    };
  }, [look]);

  return waiting;
}
