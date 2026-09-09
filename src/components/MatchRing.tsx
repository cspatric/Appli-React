/**
 * The match, as a ring that fills.
 *
 * A number on its own is read and forgotten; a ring that travels from nothing
 * to where it stops is read as a position on a scale — which is what a match
 * score is. The number counts up in step with it, because a filled ring beside
 * a static figure reads as decoration. Both stop at the same moment.
 *
 * `prefers-reduced-motion` gets the final state immediately. Somebody who has
 * asked for less movement is not asking for less information.
 */
import { useEffect, useRef, useState } from 'react';

import { useT } from '../i18n';

const SIZE = 168;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const DURATION_MS = 1100;

interface Props {
  /** 0 to 10, as the reading scores it. */
  score: number;
  summary?: string;
}

function tone(score: number): string {
  return score >= 7 ? 'good' : score >= 4 ? 'fair' : 'poor';
}

export function MatchRing({ score, summary }: Props) {
  const t = useT();
  const target = Math.max(0, Math.min(10, score));
  const percent = target * 10;
  const [shown, setShown] = useState(0);
  const frame = useRef(0);

  useEffect(() => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (still) {
      setShown(percent);

      return undefined;
    }

    const started = performance.now();

    const step = (now: number) => {
      const passed = Math.min(1, (now - started) / DURATION_MS);
      // Eased out: the ring slows into its final position instead of stopping
      // dead, which is what makes it read as arriving somewhere.
      setShown(percent * (1 - (1 - passed) ** 3));

      if (passed < 1) frame.current = requestAnimationFrame(step);
    };

    frame.current = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame.current);
  }, [percent]);

  return (
    <div className="match-ring">
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={t('result.matchAria', { score: target })}
      >
        <circle
          className="ring-track"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          strokeWidth={STROKE}
          fill="none"
        />
        <circle
          className={`ring-fill ${tone(target)}`}
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          strokeWidth={STROKE}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - shown / 100)}
          // Drawn from the top, clockwise, which is where a reader starts.
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </svg>

      <div className="ring-middle">
        <b className={tone(target)}>{Math.round(shown)}%</b>
        <span className="faint">{t('result.match')}</span>
      </div>

      {summary && <p className="muted ring-note">{summary}</p>}
    </div>
  );
}
