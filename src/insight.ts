/**
 * Reading one insight in the language the interface is showing.
 *
 * The server writes the prose three times when it reads a posting — once per
 * interface language — so switching costs nothing and cannot fail. What is left
 * for the page is picking the right one, and picking it *everywhere*: this
 * lives in its own module because two screens show the same reading, the panel
 * beside the advert and the block under the finished resume, and only one of
 * them was doing it.
 *
 * The consequence of the other one not doing it was visible and confusing. The
 * flat fields on an insight hold whichever language the *reading* was asked in,
 * and that is the language of the résumé being generated — so someone browsing
 * in Portuguese who asked for an English résumé read English prose under
 * Portuguese headings. The résumé's language and the reader's language are two
 * different questions.
 *
 * What a reading holds is smaller than it was: the role, what the job is and
 * what it pays. Everything that compared a candidate against the posting — the
 * score, the strengths, the gaps — moved onto the generated content, because
 * this reading is the free call that fires while somebody is still pasting an
 * advert and none of it is decided from before the page exists.
 */
import type { InsightReading, JobInsight } from './api/client';

/**
 * The prose for one language, falling back to what was stored flat.
 *
 * Never returns nothing: a reading made before the server wrote all three has
 * an empty `readings`, and blank fields would be worse than the one language it
 * does have.
 */
export function readingIn(insight: JobInsight, locale: string): InsightReading {
  const found = insight.readings?.[locale];

  if (found && found.summary) return found;

  return {
    summary: insight.summary ?? '',
    seniority: insight.seniority ?? '',
    arrangement: insight.arrangement ?? '',
  };
}
