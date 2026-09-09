/**
 * The first thing asked about a vacancy: where it is.
 *
 * One field. Not a link *and* a textarea, because two ways to say the same
 * thing makes somebody choose between them before they have done anything, and
 * the link is the one they already have — it is in the tab they are reading, or
 * in the message that sent them here. The advert itself is what the server goes
 * and gets.
 *
 * **Pasting is still possible, and deliberately not first.** Boards go behind
 * logins, captchas and Cloudflare, and a page that could only accept links
 * would be a page that dead-ends on a vacancy somebody is looking straight at.
 * So the escape hatch is always reachable and never in the way: a secondary
 * button beside the primary one — it was a line of underlined text, which was
 * quiet to the point of being missable for something this often needed — and
 * the thing the page offers first when a link is refused.
 *
 * **The button is the whole progress report.** No sentence under it repeating
 * that the page is being opened: the label already says so, the wait is a few
 * seconds, and a status line that appears and disappears in that time is noise
 * rather than reassurance. `PostingLink.test.tsx` holds that as an assertion,
 * because it has been added back twice.
 *
 * **A refusal is shown as what it is.** When the server says the page behind the
 * link is a list of forty vacancies, or a sign-in screen, that sentence is the
 * message — and what to do about it opens by itself, as the paste box, rather
 * than as another button to find: see `PastePosting`. No "try again" on a
 * refusal, because the same link will be refused the same way.
 */
import { useState } from 'react';

import type { PostingImport } from '../hooks/usePostingImport';
import { useT } from '../i18n';
import { DocumentIcon } from './icons';

interface Props {
  link: string;
  onLink: (link: string) => void;
  importer: PostingImport;
  /** Switches to the paste box, for good, on this vacancy. */
  onPasteInstead: () => void;
}

export function PostingLink({
  link,
  onLink,
  importer,
  onPasteInstead,
}: Props) {
  const t = useT();
  const [touched, setTouched] = useState(false);
  const busy = importer.state === 'fetching';
  const empty = link.trim().length === 0;

  return (
    <form
      className="card glass link-card"
      // Not "Link da vaga": that is the field's own label, and a form
      // sharing its accessible name with the control inside it reads as two
      // things called the same thing.
      aria-label={t('link.formName')}
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        if (!empty) importer.run(link);
      }}
    >
      {/* Head bar only. The layout's internal name is deliberately not shown:
          which `.tex.j2` a resume is printed from is this application's
          business, not the customer's, and "Modelo: Clássico" invited a
          question nobody asked. It has been put back twice; the props it needed
          are gone now, so the compiler is the reminder. */}
      <div className="card-head">
        <h2>{t('form.vacancy')}</h2>
      </div>

      <label htmlFor="job-link">{t('form.link')}</label>
      <input
        id="job-link"
        type="url"
        inputMode="url"
        autoComplete="url"
        value={link}
        disabled={busy}
        onChange={(event) => onLink(event.target.value)}
        placeholder="https://empresa.com/vagas/pessoa-desenvolvedora"
      />
      {/* The escape hatch on the left and the primary on the right, the way a
          pair of actions reads. It is a button now rather than a line of
          underlined text: boards go behind logins and captchas often enough
          that pasting is a real path, not a footnote — see the note at the top
          of this file. Still secondary, and still not the thing offered first. */}
      <div className="link-actions">
        <button type="button" className="ghost" onClick={onPasteInstead}>
          {t('link.orPaste')}
        </button>
        <button type="submit" className="primary" disabled={busy || empty}>
          {busy ? (
            t('link.opening')
          ) : (
            <>
              <DocumentIcon />
              {t('link.fetch')}
            </>
          )}
        </button>
      </div>

      {touched && empty && (
        <p className="faint link-note">{t('link.needAddress')}</p>
      )}

      {/* The sentence, and only the sentence. What to *do* about it arrives as
          a popup that opens itself — see `PastePosting`. Two copies of the same
          two buttons, one behind the other, is two decisions where there is
          one. A retry is still offered here, and only where retrying could
          possibly help: a refusal has already been decided about this page. */}
      {importer.state === 'error' && importer.error && (
        <div className={`status ${importer.refused ? 'danger' : 'working'}`} role="status">
          <p>{importer.error}</p>
          {!importer.refused && importer.possible && (
            <div className="link-recovery">
              <button type="button" className="ghost small" onClick={() => importer.run(link)}>
                {t('common.retry')}
              </button>
            </div>
          )}
        </div>
      )}

    </form>
  );
}
