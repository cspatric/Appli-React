/**
 * The first thing read on the page: what this application's chances are.
 *
 * A résumé is finished at the moment somebody opens this screen, and the
 * question they have is not "is the layout right" — it is "is this worth
 * sending". So the model's estimate of being called goes above everything,
 * as a figure rather than as a sentence with a number in it.
 *
 * **It is labelled as an estimate, next to the number.** A percentage printed
 * bare over somebody's application reads as a measurement, and this one is a
 * model weighing a posting against a profile. The line under it is not a
 * disclaimer nobody asked for; it is what stops the figure from being a
 * promise.
 *
 * **Zero draws nothing.** Not "0%": a résumé generated before this existed has
 * no estimate, and a page that reports an absent answer as the worst possible
 * one is lying about it in the most discouraging direction available.
 *
 * The figure counts up when it is reached, like the match ring under it.
 */
import { useCountUp } from '../hooks/useCountUp';
import { useInView } from '../hooks/useInView';
import { useT } from '../i18n';

/** The same three bands the match ring uses, so the two colours agree. */
function tone(odds: number): string {
  return odds >= 60 ? 'good' : odds >= 35 ? 'fair' : 'poor';
}

export function OddsBanner({ odds }: { odds: number }) {
  const t = useT();
  const [box, reached] = useInView<HTMLElement>();
  const shown = useCountUp(odds, reached);

  if (odds <= 0) return null;

  return (
    <section className="card glass odds-banner" ref={box}>
      {/* The whole sentence, for a reader who is not looking at the layout:
          split across two elements it would be read as "sixty-three percent"
          and then, separately, as a fragment. */}
      <p className="sr-only">{t('result.odds.aria', { odds })}</p>

      {/* One string, not `{shown}%`: two expressions make two text nodes, and
          a figure split across them is not findable as "63%" by anything
          reading the page — a test, or somebody's browser search. */}
      <b className={`odds-figure ${tone(odds)}`} aria-hidden="true">
        {`${shown}%`}
      </b>

      <div className="odds-words" aria-hidden="true">
        <p className="odds-line">{t('result.odds')}</p>
        <p className="faint">{t('result.odds.note')}</p>
      </div>
    </section>
  );
}
