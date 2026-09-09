/**
 * The wait before there is anything to show.
 *
 * This used to be the word "carregando" at the top-left of an empty page, which
 * is the least a wait can be: it says the page is not broken and nothing else,
 * and it is easy to miss entirely on a screen that is otherwise blank.
 *
 * A ring in the middle instead. It is deliberately the same ring, at the same
 * size and in the same place, as the one in `index.html` that is painted before
 * this bundle has even been fetched — so the handover from that spinner to this
 * one is a repaint nobody can see, rather than a second thing appearing.
 *
 * The word is still here, for a screen reader: a ring announces nothing, and
 * `role="status"` with the text behind `sr-only` is how the wait reaches
 * somebody who is not looking at it.
 */
import { useT } from '../i18n';

interface Props {
  /** For a wait inside a page that is already drawn, where claiming the whole
   *  viewport would push the rest of it off the bottom of the screen. */
  inline?: boolean;
}

export function Loading({ inline = false }: Props = {}) {
  const t = useT();

  return (
    <div className={`loading${inline ? ' inline' : ''}`} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}
