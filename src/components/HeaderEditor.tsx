/** The contact details at the top of every resume. */
import type { Editor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';
import { HEADER_FIELDS, SECTION_TITLES } from '../profile';
import { PhotoPicker } from './PhotoPicker';
import { SaveBar } from './SaveBar';

export function HeaderEditor({ editor }: { editor: Editor<Record<string, string>> }) {
  const t = useT();
  const { draft, set } = editor;

  return (
    <section className="card glass">
      <div className="card-head">
        <h2>{t(SECTION_TITLES.header)}</h2>
      </div>

      {/* Above the fields, and saving on its own: see `PhotoPicker`. */}
      <PhotoPicker name={draft.name ?? ''} />

      <div className="field-grid">
        {HEADER_FIELDS.map((field) => (
          <label key={field.key} className={field.multiline ? 'field-wide' : undefined}>
            {t(field.label)}
            {field.multiline ? (
              <textarea
                rows={3}
                value={draft[field.key] ?? ''}
                placeholder={field.placeholder}
                onChange={(event) => set({ ...draft, [field.key]: event.target.value })}
              />
            ) : (
              <input
                type="text"
                value={draft[field.key] ?? ''}
                placeholder={field.placeholder}
                onChange={(event) => set({ ...draft, [field.key]: event.target.value })}
              />
            )}
          </label>
        ))}
      </div>

      <SaveBar editor={editor} />
    </section>
  );
}
