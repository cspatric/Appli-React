/**
 * What to do with the page, as the questions somebody actually has.
 *
 * Advice on a result screen is usually a list of bullet points nobody reads,
 * because a bullet answers a question the reader has not asked yet. These are
 * written as the questions themselves — what to put in the message, which gap
 * to close first, what a first interview will probe — so the one that matters
 * to a particular person is findable by scanning the headings.
 *
 * **Both halves are always on screen.** Not `<details>`: six collapsed
 * headings in a two-column grid is a page that reflows every time somebody
 * opens one, and the answers are two sentences each. Folding them away would
 * save nothing worth the jump.
 *
 * Two columns and at most three rows, which is where the block stops being an
 * introduction to the résumé and starts being a page in front of it. The
 * parser caps the list at six for the same reason.
 */
import type { ResumeTip } from '../api/client';
import { useT } from '../i18n';

export function ResumeTips({ tips }: { tips: ResumeTip[] }) {
  const t = useT();

  if (tips.length === 0) return null;

  return (
    <section className="card glass">
      <div className="card-head">
        <h2>{t('result.tips')}</h2>
        <span className="faint">{t('result.tips.note')}</span>
      </div>

      <div className="tips-grid">
        {tips.map((tip) => (
          <article className="tip" key={tip.question}>
            <h3>{tip.question}</h3>
            <p>{tip.answer}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
