/**
 * The wait, taken seriously: the page stops and says what is happening.
 *
 * A generation is a model call and a LaTeX compilation — seconds, sometimes
 * tens of them — and it used to be reported by a line of grey text under the
 * form. That line was the worst of both: easy to miss, so the button looked
 * broken and got pressed again, and no help at all in judging whether to keep
 * waiting.
 *
 * So it blocks. Nothing on the page behind it is worth touching while this
 * runs: the form's inputs no longer affect the resume being built, and the only
 * other button spends another credit.
 *
 * **No close button and no Escape.** Every other popup in this application can
 * be dismissed; this one cannot, because dismissing it would be a lie. The work
 * is already paid for and already running on the server, and a person who
 * "cancelled" and saw the resume arrive anyway would rightly stop trusting the
 * next thing the page told them. It goes away when the work does.
 *
 * The steps are named rather than a percentage. There is no honest percentage
 * to give — a model call has no progress — but there are three real stages, and
 * naming the one in flight is what makes a twenty-second wait feel accounted
 * for rather than hung.
 */
import { useEffect, useState } from 'react';

import { useT } from '../i18n';

/** How long each named stage is shown before the next one takes over. */
const STEP_MS = 4500;

const STEPS = ['generating.step.reading', 'generating.step.choosing', 'generating.step.drawing'];

interface Props {
  /** Dictionary keys. Defaults describe a generation, which is what this was
   *  written for; the onboarding hands in its own three stages and reuses
   *  everything else, because a second copy of this markup would be a second
   *  place to fix the next thing about it. */
  title?: string;
  steps?: string[];
  patience?: string;
  /** Shown per stage. Shorter for a wait that is one save rather than a model. */
  stepMs?: number;
}

export function Generating({
  title = 'generating.title',
  steps = STEPS,
  patience = 'generating.patience',
  stepMs = STEP_MS,
}: Props = {}) {
  const t = useT();
  const [step, setStep] = useState(0);

  // Advanced on a timer, not by the server: the API reports "running" and
  // nothing finer, and inventing a fake progress bar out of it would be worse
  // than saying which stage is roughly in flight. It stops on the last one
  // rather than looping, because a wait that cycles forever reads as stuck.
  useEffect(() => {
    if (step >= steps.length - 1) return;

    const timer = setTimeout(() => setStep((current) => current + 1), stepMs);

    return () => clearTimeout(timer);
  }, [step, steps.length, stepMs]);

  return (
    <div className="generating-layer" role="alertdialog" aria-modal="true" aria-busy="true">
      <div className="generating">
        {/* Three dots that never stop and never claim a percentage. */}
        <div className="generating-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        <h2>{t(title)}</h2>

        <ol className="generating-steps">
          {steps.map((key, index) => (
            <li
              key={key}
              className={index < step ? 'done' : index === step ? 'now' : ''}
              aria-current={index === step ? 'step' : undefined}
            >
              {t(key)}
            </li>
          ))}
        </ol>

        <p className="faint">{t(patience)}</p>
      </div>
    </div>
  );
}
