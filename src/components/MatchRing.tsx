/**
 * The match, as a ring that fills.
 *
 * A number on its own is read and forgotten; a ring that travels from nothing
 * to where it stops is read as a position on a scale — which is what a match
 * score is. The number counts up in step with it, because a filled ring beside
 * a static figure reads as decoration. Both stop at the same moment.
 *
 * **It waits until it is on screen.** The ring used to fill on mount, and this
 * card sits below a résumé: by the time anybody had scrolled to it the climb
 * was long over, so the number was simply *there* and the animation might as
 * well not have existed. It starts when the ring is reached instead.
 *
 * `prefers-reduced-motion` gets the final state immediately. Somebody who has
 * asked for less movement is not asking for less information.
 *
 * **Four small rings beside the big one.** The headline is weighed out of them
 * -- see `MATCH_WEIGHTS` on the server -- and on its own it was a number with
 * no handle: 30% told somebody they were far away without saying from what, or
 * which part of it they could do anything about. Split, the same reading says
 * the skills are there and the seniority is short, which is a different message
 * from the same evidence.
 */
import { useEffect, useRef, useState } from 'react';

import { useInView } from '../hooks/useInView';
import { useT } from '../i18n';

const SIZE = 168;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const DURATION_MS = 1100;

export interface MatchPart {
  /** One of `skills`, `experience`, `profile`, `edge`. */
  part: string;
  /** 0 to 10 for that part alone. */
  score: number;
  note?: string;
}

interface Props {
  /** 0 to 10, weighed out of `parts` on the server. */
  score: number;
  summary?: string;
  parts?: MatchPart[];
}

/** The order they are drawn in, and the only names that get a ring. */
const PARTS = ['skills', 'experience', 'profile', 'edge'] as const;

function tone(score: number): string {
  return score >= 7 ? 'good' : score >= 4 ? 'fair' : 'poor';
}

/**
 * One of the four, small and without the count-up.
 *
 * No animation here on purpose: four rings climbing beside a fifth is a card
 * that will not settle, and these are read as a set rather than one at a time.
 * The big one keeps the movement because it is the thing being looked at.
 */
function PartRing({ score, note, label }: Omit<MatchPart, 'part'> & { label: string }) {
  const target = Math.max(0, Math.min(10, score));
  const size = 62;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <li className="match-part">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={radius}
                strokeWidth={stroke} fill="none" />
        <circle
          className={`ring-fill ${tone(target)}`}
          cx={size / 2} cy={size / 2} r={radius}
          strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - target / 10)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>

      <b className={tone(target)}>{target}</b>
      <span className="match-part-name">{label}</span>
      {note && <span className="match-part-note faint">{note}</span>}
      <span className="sr-only">{`${label}: ${target} de 10. ${note ?? ''}`}</span>
    </li>
  );
}

export function MatchRing({ score, summary, parts = [] }: Props) {
  const t = useT();
  const target = Math.max(0, Math.min(10, score));
  const percent = target * 10;
  const [shown, setShown] = useState(0);
  const frame = useRef(0);
  const [box, reached] = useInView<HTMLDivElement>();

  useEffect(() => {
    // Nothing at all until somebody can see it. `useInView` answers true
    // straight away where it cannot tell, and for anybody who asked for less
    // motion — both of which want the number, not the wait.
    if (!reached) return undefined;

    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (still) {
      setShown(percent);

      return undefined;
    }

    const started = performance.now();

    const step = (now: number) => {
      // Clamped at both ends. `requestAnimationFrame` hands over the time the
      // frame *began*, which can be earlier than the `performance.now()` read
      // a moment before it was scheduled — a negative fraction, cubed, put a
      // "-3%" on the screen for a frame.
      const passed = Math.max(0, Math.min(1, (now - started) / DURATION_MS));
      // Eased out: the ring slows into its final position instead of stopping
      // dead, which is what makes it read as arriving somewhere.
      setShown(percent * (1 - (1 - passed) ** 3));

      if (passed < 1) frame.current = requestAnimationFrame(step);
    };

    frame.current = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame.current);
  }, [percent, reached]);

  return (
    <div className="match-ring" ref={box}>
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

      {/* Under the headline, because the headline is what the number is and
          these are what it is made of. Only the four we asked for, in one
          order, so two generations of the same résumé do not swap them. */}
      {parts.length > 0 && (
        <ul className="match-parts">
          {PARTS.map((name) => {
            const found = parts.find((one) => one.part === name);

            return found ? (
              <PartRing key={name} {...found} label={t(`result.match.${name}`)} />
            ) : null;
          })}
        </ul>
      )}
    </div>
  );
}
