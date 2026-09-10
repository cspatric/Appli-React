/**
 * Whether an element has been scrolled into view yet.
 *
 * Used for the front page's arrivals: a section fades up the first time it is
 * reached rather than being drawn already there. It is decoration, and the
 * whole hook is written around that fact.
 *
 * **It latches.** Once true it stays true. An element that faded in and faded
 * out again on the way back up is a page that will not sit still, and somebody
 * scrolling back to re-read something should find it exactly where they left
 * it.
 *
 * **It answers true when it cannot tell.** No `IntersectionObserver` means
 * jsdom, an old browser, or a crawler; every one of those is better served by
 * the content being there than by an animation that never fires and leaves the
 * page blank. The same is true of somebody who asked for less motion: they get
 * the content, immediately, and no transition at all.
 */
import { useEffect, useRef, useState } from 'react';

/** How much of it has to be showing. A tenth: enough that a tall section
 *  starts arriving as its top edge appears rather than when it is half read. */
const ENOUGH = 0.1;

/** Started slightly before the edge, so the movement finishes as it lands. */
const MARGIN = '0px 0px -40px 0px';

export function useInView<T extends HTMLElement>(): [React.RefObject<T | null>, boolean] {
  const element = useRef<T>(null);
  const [seen, setSeen] = useState(() => {
    if (typeof IntersectionObserver === 'undefined') return true;

    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (seen || !element.current) return undefined;

    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          watcher.disconnect();
        }
      },
      { threshold: ENOUGH, rootMargin: MARGIN },
    );

    watcher.observe(element.current);

    return () => watcher.disconnect();
  }, [seen]);

  return [element, seen];
}
