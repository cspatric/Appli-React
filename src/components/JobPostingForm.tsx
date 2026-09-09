/**
 * The advert: where it was found, what it says, and the ask.
 *
 * The button is not merely disabled until the posting is long enough. It waits
 * for the posting to have been *read* — the panel beside it filled in — because
 * that reading is what tells somebody whether this vacancy is worth a credit,
 * and a button that spends one before the answer arrives is a button that makes
 * the answer pointless.
 *
 * The link is not asked for here any more. It is the step before this one, and
 * the server opens it: what fills this textarea is usually the advert copied out
 * of that page rather than something typed. It stays editable, because the page
 * it came from is nobody's here to control and a wrong extraction should be
 * fixable rather than final.
 *
 * On the server following a URL a stranger typed — which is a real hazard, and
 * the reason it was refused for a long time — see
 * `app/infrastructure/scraping/addresses.py`.
 */
import { useState } from 'react';

import type { GenerationRequest, ImportedPosting } from '../api/client';
import type { Reading } from '../hooks/usePostingReading';
import { useT } from '../i18n';
import { PencilIcon } from './icons';

/**
 * The résumé's own language, which is not the interface's.
 *
 * Written in each language rather than translated: a list of languages is
 * read by somebody looking for their own, and "Português" is what they are
 * looking for whatever the rest of the page is in.
 */
const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'pt', label: 'Português' },
  { value: 'es', label: 'Español' },
] as const;

/** The server's own floor, mirrored so the button explains itself before a round trip. */
export const MIN_POSTING_LENGTH = 40;

interface Props {
  busy: boolean;
  /** True once this vacancy has produced a résumé. See `locked`. */
  answered?: boolean;
  /** The layout chosen in the step before this one. */
  template: string;
  /**
   * Posting, link and language are held above this form, because the panel
   * beside it is a reading of exactly those three. Notes stay here: nothing
   * else needs them.
   */
  posting: string;
  language: GenerationRequest['language'];
  onPosting: (posting: string) => void;
  onLanguage: (language: GenerationRequest['language']) => void;
  reading: Reading;
  /** What the link produced, when this text came from one rather than a paste. */
  imported: ImportedPosting | null;
  onSubmit: (payload: GenerationRequest) => void;
}

export function JobPostingForm({
  busy,
  answered = false,
  template,
  posting,
  language,
  onPosting,
  onLanguage,
  reading,
  imported,
  onSubmit,
}: Props) {
  const t = useT();
  const [notes, setNotes] = useState('');

  const short = posting.trim().length < MIN_POSTING_LENGTH;
  // Waiting on the reading, unless this deployment has no model to read with —
  // in which case waiting would mean never.
  const unread = reading.possible && reading.insight === null;
  const read = reading.insight !== null;
  // What the résumé is being asked for is fixed once it has been asked for —
  // and not before. See the fields below.
  const settled = busy || answered;
  // `answered` is the one that costs money to get wrong. The others are "not
  // ready yet"; this one is "already done, and pressing again would spend a
  // second credit on the same decision". The server refuses it too — a disabled
  // button is not a rule, it is a courtesy, and a refreshed tab has neither.
  const locked = busy || short || unread || answered;

  return (
    <form
      className="card glass"
      aria-label={t('form.name')}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          job_posting: posting,
          language,
          notes: notes.trim() || null,
          template,
          insight_id: reading.insight?.id ?? null,
        });
      }}
    >
      <div className="card-head">
        <h2>{t('form.vacancy')}</h2>
      </div>

      <label htmlFor="job-posting">
        {t('form.postingText')}{' '}
        {imported && (
          <span className="faint">
            <PencilIcon /> {t('form.readFromPage')}
          </span>
        )}
      </label>
      {/* Read-only once the model has read it. The panel beside this describes
          *this* text; editing it afterwards would leave a reading of one advert
          next to another one, and every keystroke would buy a fresh reading of
          something nobody asked to have read again. Going back is how somebody
          changes it. */}
      <textarea
        id="job-posting"
        rows={14}
        value={posting}
        readOnly={read}
        onChange={(event) => onPosting(event.target.value)}
        placeholder={t('form.textPlaceholder')}
      />

      {/* These two settle when the résumé is generated, not when the advert is
          read — which is later than the text beside them, and deliberately.
          Both are answers about the document somebody is about to ask for, and
          the moment they are decided is the moment they think of them: right
          after reading what the vacancy wants. Changing the language does
          re-read the advert, which is a cheap call and the honest cost of
          asking for the résumé in another language. */}
      <div className="pair">
        <div>
          <label htmlFor="language">{t('form.resumeLanguage')}</label>
          <select
            id="language"
            value={language}
            disabled={settled}
            onChange={(event) => onLanguage(event.target.value as GenerationRequest['language'])}
          >
            {LANGUAGES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="notes">
            {t('form.notes')} <span className="faint">{t('common.optional')}</span>
          </label>
          <input
            id="notes"
            type="text"
            value={notes}
            readOnly={settled}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={t('form.notesPlaceholder')}
          />
        </div>
      </div>

      {/* Right, like the primary on every other step of this flow: the eye ends
          a form on that side, and the button that spends a credit should be in
          the same place each time it is reached. */}
      <div className="form-go">
        <button type="submit" className="primary" disabled={locked}>
          {t(answered ? 'form.done' : busy ? 'form.working' : 'form.submit')}
        </button>
      </div>

      {short && posting.length > 0 && (
        <p className="faint" style={{ marginTop: 8 }}>
          {t('form.tooShort', { count: MIN_POSTING_LENGTH })}
        </p>
      )}
      {!short && unread && (
        <p className="faint" style={{ marginTop: 8 }}>
          {t(
            reading.state === 'reading'
              ? 'form.reading'
              : reading.state === 'error'
                ? 'form.readingFailed'
                : 'form.waitingReading',
          )}
        </p>
      )}
    </form>
  );
}
