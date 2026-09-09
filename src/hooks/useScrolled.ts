/**
 * Whether the page has been scrolled away from the top.
 *
 * One thing reads this: the bar above the page, which is transparent while it
 * is sitting on the content it belongs to and grows a background once it is
 * sitting *over* content instead. That is the only moment a background earns
 * its keep — before it, it is a horizontal rule across a page that did not ask
 * for one.
 *
 * A scroll listener rather than an `IntersectionObserver` on a sentinel. The
 * observer is the tidier answer to "is this element stuck", but the question
 * here is simpler than that — the window is either at the top or it is not —
 * and the listener is `passive` and coalesced into one frame, so it costs a
 * comparison per paint and nothing else.
 */
import { useEffect, useState } from 'react';

/** A few pixels of slack, so a trackpad's idle jitter does not flicker it. */
const SLACK = 4;

export function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(() => window.scrollY > SLACK);

  useEffect(() => {
    let frame = 0;

    const follow = () => {
      // Coalesced: a scroll fires far more often than the screen is painted,
      // and setting the same boolean sixty times between two frames is sixty
      // renders nobody sees.
      if (frame) return;

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        setScrolled(window.scrollY > SLACK);
      });
    };

    // Read once on mount too: a reload halfway down a long page restores the
    // scroll position without ever firing a scroll event.
    follow();
    window.addEventListener('scroll', follow, { passive: true });

    return () => {
      window.removeEventListener('scroll', follow);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return scrolled;
}
