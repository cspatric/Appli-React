/** The number that climbs, and the two ways it must not misbehave. */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCountUp } from '../hooks/useCountUp';

/** Drive `requestAnimationFrame` by hand, so the test owns the clock. */
function pretendToPaint() {
  const frames: FrameRequestCallback[] = [];
  let now = 0;

  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback);

    return frames.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('performance', { now: () => now });

  return {
    advance(ms: number) {
      now += ms;
      const due = frames.splice(0, frames.length);
      act(() => due.forEach((frame) => frame(now)));
    },
    get pending() {
      return frames.length;
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('counting up to a number', () => {
  it('starts at zero and ends on the exact value', () => {
    // The bug this shape of code usually ships with is ending on whatever the
    // last frame rounded to. A salary that settles on 159 is worse than no
    // animation at all.
    const clock = pretendToPaint();
    const { result } = renderHook(() => useCountUp(160, true));

    expect(result.current).toBe(0);

    clock.advance(300);
    expect(result.current).toBeGreaterThan(0);
    expect(result.current).toBeLessThan(160);

    clock.advance(2000);
    expect(result.current).toBe(160);
  });

  it('never overshoots on the way', () => {
    const clock = pretendToPaint();
    const { result } = renderHook(() => useCountUp(95, true));

    for (let step = 0; step < 12; step += 1) {
      clock.advance(100);
      expect(result.current).toBeLessThanOrEqual(95);
      expect(result.current).toBeGreaterThanOrEqual(0);
    }
  });

  it('stops asking for frames once it has arrived', () => {
    const clock = pretendToPaint();
    renderHook(() => useCountUp(50, true));

    clock.advance(2000);
    clock.advance(2000);

    expect(clock.pending).toBe(0);
  });

  it('shows the value outright while it is not running', () => {
    // Before the card has been scrolled to, there is nothing to animate and a
    // zero would be a wrong number sitting on the page.
    pretendToPaint();
    const { result } = renderHook(() => useCountUp(110, false));

    expect(result.current).toBe(110);
  });

  it('and outright for somebody who asked for less motion', () => {
    pretendToPaint();
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));

    const { result } = renderHook(() => useCountUp(85, true));

    expect(result.current).toBe(85);
  });

  it('and where there are no animation frames at all', () => {
    // A server render, an old browser, a crawler. The value is the content.
    vi.stubGlobal('requestAnimationFrame', undefined);

    const { result } = renderHook(() => useCountUp(70, true));

    expect(result.current).toBe(70);
  });
});
