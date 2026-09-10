/**
 * The way through when a link cannot be read.
 *
 * It opens by itself, and that is the whole point. A refusal used to be a
 * sentence with a button under it, which meant reading the sentence, deciding
 * it was a dead end, and then finding the way out. The way out is the only
 * thing worth doing at that moment, so it arrives already open, with the box to
 * paste into and the cursor in it.
 *
 * The server's own sentence is kept, underneath. "This is a LinkedIn sign-in
 * page, not a job posting" is what tells somebody the link was fine and the
 * page behind it was not — without it, the popup would look like the
 * application failing rather than the page refusing.
 *
 * Dismissible, because the other reasonable answer to a refused link is a
 * different link.
 */
import { useState } from 'react';

import { useT } from '../i18n';
import { Modal } from './Modal';

/** The server's own floor for a posting, mirrored so nothing is sent it would refuse. */
export const MIN_POSTING_LENGTH = 40;

interface Props {
  /** What the server said about the page behind the link, when it said anything. */
  reason: string | null;
  onPasted: (posting: string) => void;
  onClose: () => void;
}

export function PastePosting({ reason, onPasted, onClose }: Props) {
  const t = useT();
  const [text, setText] = useState('');
  const short = text.trim().length < MIN_POSTING_LENGTH;

  return (
    // No `onBeforeClose`: there is nothing here to save. What this box holds is
    // a posting on its way to being read, and reading one is a model call the
    // person has not asked for yet -- doing it because they closed the box
    // would spend a rate limit on a decision they did not make. So closing
    // closes, and the text goes with it.
    <Modal label={t('paste.title')} onClose={onClose}>
      <section className="card glass">
        <div className="card-head">
          <h2>{t('paste.title')}</h2>
        </div>

        <p className="muted" style={{ fontSize: 13 }}>
          {t('paste.lead')}
        </p>

        {reason && (
          <div className="paste-reason">
            <span className="rail-section">{t('paste.why')}</span>
            <p>{reason}</p>
          </div>
        )}

        <label htmlFor="paste-posting" style={{ marginTop: 14 }}>
          {t('paste.label')}
        </label>
        <textarea
          id="paste-posting"
          rows={12}
          value={text}
          autoFocus
          placeholder={t('paste.placeholder')}
          onChange={(event) => setText(event.target.value)}
        />

        <div className="save-bar">
          <button
            type="button"
            className="primary"
            disabled={short}
            onClick={() => onPasted(text)}
          >
            {t('paste.submit')}
          </button>
          <button type="button" className="ghost small" onClick={onClose}>
            {t('paste.tryAnother')}
          </button>
          {short && text.length > 0 && (
            <span className="faint">{t('paste.tooShort', { count: MIN_POSTING_LENGTH })}</span>
          )}
        </div>
      </section>
    </Modal>
  );
}
