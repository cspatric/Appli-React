/**
 * A number that climbs to its value instead of appearing at it.
 *
 * On the front page, for the pay ranges. The point is not the animation: it is
 * that a figure which counts up is a figure somebody watches, and these are
 * the numbers the section exists to show.
 *
 * **It ends on the exact value.** Not on whatever the last frame rounded to.
 * A salary range that settles on 159 because the easing ran out of time is a
 * worse bug than no animation, and it is the one this kind of code usually
 * ships with.
 *
 * **It does nothing at all for somebody who asked for less motion**, and
 * nothing where there are no animation frames to ask for. Both answer with the
 * final number on the first render, which is the honest fallback: the value is
 * the content and the climb is decoration.
 */
import { useEffect, useState } from 'react';

/** Long enough to be seen, short enough that nobody waits for the answer. */
const DURATION_MS = 900;

/** Ease-out cubic: quick to most of the way, then settling. */
function eased(fraction: number): number {
  return 1 - (1 - fraction) ** 3;
}

function immediately(): boolean {
  if (typeof requestAnimationFrame === 'undefined') return true;

  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function useCountUp(target: number, running: boolean): number {
  const [shown, setShown] = useState(() => (immediately() ? target : 0));

  useEffect(() => {
    if (!running || immediately()) {
      setShown(target);

      return undefined;
    }

    let frame = 0;
    const started = performance.now();

    const step = (now: number) => {
      // Clamped at both ends: the timestamp a frame carries is when the frame
      // began, which can precede the `performance.now()` taken just before it
      // was asked for. Negative, cubed, that reads as a number counting *down*
      // from below zero for a frame.
      const fraction = Math.max(0, Math.min(1, (now - started) / DURATION_MS));

      // The exact target on the last frame, not the rounded easing of it.
      setShown(fraction === 1 ? target : Math.round(eased(fraction) * target));

      if (fraction < 1) frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [target, running]);

  return shown;
}
