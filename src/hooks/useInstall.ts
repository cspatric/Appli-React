/**
 * Whether this page is installed, and how to install it if not.
 *
 * Three browsers, three answers, and the interface has to offer something in
 * all three cases:
 *
 *   Chromium  fires `beforeinstallprompt`, which is a real prompt this page can
 *             raise from a button. Captured on the way past, because the event
 *             is only useful later and only once.
 *   iOS       fires nothing and reads no manifest. Installing is Share → "Adicionar
 *             à Tela de Início", so the only honest offer is those words.
 *   Firefox   has no install at all on the desktop, and its Android build puts
 *             it in the page menu.
 *
 * So `promptable` is the good case and `manual` says what to write when it is
 * false. Nothing here waits for the browser to decide the visitor is engaged
 * enough: the option is on screen from the first render either way, which is
 * the point — an install offer that appears on the browser's schedule is an
 * offer nobody finds.
 */
import { useCallback, useEffect, useState } from 'react';

/** The Chromium-only event, which is in no lib.dom yet. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type Manual = 'ios' | 'android' | 'desktop';

export interface Install {
  /** Already running as an installed app, so there is nothing to offer. */
  installed: boolean;
  /** The browser handed over a prompt; `install()` raises it. */
  promptable: boolean;
  /** Which set of by-hand instructions fits this browser. */
  manual: Manual;
  install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

/** Standalone in any of its flavours, plus the property iOS uses instead. */
function isInstalled(): boolean {
  if (typeof window === 'undefined') return false;

  const standalone = (window.navigator as { standalone?: boolean }).standalone === true;

  // jsdom has no `matchMedia`, and a hook that throws in a test is a hook that
  // gets deleted from the test rather than fixed.
  if (typeof window.matchMedia !== 'function') return standalone;

  return (
    standalone ||
    ['standalone', 'minimal-ui', 'fullscreen'].some(
      (mode) => window.matchMedia(`(display-mode: ${mode})`).matches,
    )
  );
}

function manualFor(): Manual {
  const agent = typeof navigator === 'undefined' ? '' : navigator.userAgent;

  // iPadOS reports itself as a Mac, and the touch points are what give it away.
  const iPadOS = /Macintosh/.test(agent) && (navigator.maxTouchPoints ?? 0) > 1;

  if (/iPhone|iPad|iPod/.test(agent) || iPadOS) return 'ios';
  if (/Android/.test(agent)) return 'android';

  return 'desktop';
}

export function useInstall(): Install {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isInstalled);
  const [manual] = useState(manualFor);

  useEffect(() => {
    const capture = (event: Event) => {
      // Without this the browser shows its own bar, which is smaller, easier to
      // miss, and cannot be raised again once dismissed.
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    };
    const done = () => {
      setInstalled(true);
      setPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', done);

    return () => {
      window.removeEventListener('beforeinstallprompt', capture);
      window.removeEventListener('appinstalled', done);
    };
  }, []);

  const install = useCallback(async () => {
    if (!prompt) return 'unavailable' as const;

    await prompt.prompt();
    const { outcome } = await prompt.userChoice;

    // Spent either way: the event cannot be raised a second time, so keeping it
    // would leave a button that silently does nothing.
    setPrompt(null);
    if (outcome === 'accepted') setInstalled(true);

    return outcome;
  }, [prompt]);

  return { installed, promptable: prompt !== null, manual, install };
}
