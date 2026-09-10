/**
 * Choosing which of the three languages the page is in.
 *
 * The application has one of these inside its preferences menu. The two screens
 * a stranger sees, the front page and the sign-in form, had none at all: the
 * language was guessed from the browser and there was no way to disagree with
 * the guess. Which is fine until the guess is wrong, and it is wrong for
 * exactly the people most likely to be reading a résumé site in a second
 * language.
 *
 * This was a native `select`, which was the right first answer and the wrong
 * final one: the closed box wears the platform's chrome and the open list is
 * drawn by the operating system, so on the front page — the one screen whose
 * whole job is to look considered — it was the single control that did not
 * belong to the design. `Picker` is the same behaviour built in this
 * application's own surfaces; see the note at the top of it for what that
 * costs and what it keeps.
 */
import { LOCALES, useI18n, type Locale } from '../i18n';
import { Picker } from './Picker';
import { GlobeIcon } from './icons';

const OPTIONS = LOCALES.map(({ code, label }) => ({ value: code, label }));

export function LocalePicker({ className = '' }: { className?: string }) {
  const { locale, set, t } = useI18n();

  return (
    <Picker
      className={`locale-picker${className ? ` ${className}` : ''}`}
      value={locale}
      options={OPTIONS}
      onChange={(next) => set(next as Locale)}
      // The globe says what this is to anybody who can see it. This says the
      // same thing to anybody who cannot.
      label={t('common.language')}
      Icon={GlobeIcon}
    />
  );
}
