/**
 * The languages somebody speaks, and how well.
 *
 * A name and a level, not a sentence. They used to be stored as prose — one
 * line per interface language, reading "Inglês: B2" — which is why there was
 * nowhere on this page to add one: a form cannot offer "pick A1 to C2" against
 * a column that holds a sentence, it can only compose one and read it back by
 * splitting on a colon and hoping.
 *
 * **The level is picked from a list and the name is not.** The six CEFR levels
 * are the same six strings in every language, so they are a closed list; the
 * name is a word somebody types and it is translated like every other written
 * field. That split is the whole reason this works.
 *
 * **A level that is not one of the six is kept and offered.** The profiles that
 * exist say "Nativo", which is true and is not CEFR. Dropping it so the dropdown
 * could be tidy would be losing what somebody wrote about themselves to a menu,
 * so an unrecognised value joins the list for as long as it is set.
 */
import type { SpokenLanguage } from '../api/client';
import type { Editor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';
import { Picker } from './Picker';
import { SECTION_TITLES } from '../profile';
import { SaveBar } from './SaveBar';

/** The Common European Framework's six, in order. */
export const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export function LanguageEditor({ editor }: { editor: Editor<SpokenLanguage[]> }) {
  const t = useT();
  const { draft, set } = editor;

  const update = (index: number, patch: Partial<SpokenLanguage>) =>
    set(draft.map((row, position) => (position === index ? { ...row, ...patch } : row)));

  return (
    <section className="card glass">
      <div className="card-head">
        <h2>{t(SECTION_TITLES.languages)}</h2>
        <button
          type="button"
          className="ghost small"
          onClick={() => set([...draft, { name: '', level: 'B1' }])}
        >
          {t('profile.languages.add')}
        </button>
      </div>

      <p className="faint" style={{ marginBottom: 14 }}>
        {t('profile.languages.note')}
      </p>

      <div className="editor-list">
        {draft.map((row, index) => {
          const level = row.level ?? '';
          // An unrecognised level joins the list rather than being replaced
          // by the first option, which is how a picker silently rewrites data
          // it does not recognise.
          const options = CEFR.includes(level as (typeof CEFR)[number]) || !level
            ? CEFR
            : [level, ...CEFR];

          return (
            <fieldset className="editor-row" key={index}>
              <legend className="faint">
                {row.name || t('profile.languages.add')}
                <span className="row-tools">
                  <button
                    type="button"
                    className="icon danger"
                    onClick={() => set(draft.filter((_, position) => position !== index))}
                    aria-label={t('common.remove', {
                      thing: row.name || t('field.language'),
                    })}
                  >
                    ×
                  </button>
                </span>
              </legend>

              <div className="field-grid">
                <label>
                  {t('field.language')}
                  <input
                    type="text"
                    value={row.name}
                    placeholder={t('profile.languages.placeholder')}
                    onChange={(event) => update(index, { name: event.target.value })}
                  />
                </label>
                <div className="field">
                  <span className="field-name">{t('field.level')}</span>
                  <Picker
                    value={level}
                    options={options.map((option) => ({ value: option, label: option }))}
                    onChange={(next) => update(index, { level: next })}
                    // The row's own name is in the accessible name, because
                    // there are as many of these on the page as there are
                    // languages and "Nível" alone names none of them.
                    label={`${t('field.level')}: ${row.name || t('field.language')}`}
                  />
                </div>
              </div>
            </fieldset>
          );
        })}
      </div>

      <SaveBar editor={editor} />
    </section>
  );
}
