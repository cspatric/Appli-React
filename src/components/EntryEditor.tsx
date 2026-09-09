/**
 * The editable list behind experience, education, courses and certificates.
 *
 * One component for the four because they are the same record with different
 * words on it — a title, an organisation, a period, a description — and four
 * copies of this form would be four places to fix the next thing.
 */
import type { ProfileEntry } from '../api/client';
import type { Editor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';
import type { EntryLabels } from '../profile';
import { SaveBar } from './SaveBar';

interface Props {
  labels: EntryLabels;
  editor: Editor<ProfileEntry[]>;
}

const BLANK: ProfileEntry = {
  id: null,
  title: '',
  organization: '',
  period: '',
  description: '',
  tags: [],
};

export function EntryEditor({ labels, editor }: Props) {
  const t = useT();
  const { draft, set } = editor;

  const update = (index: number, patch: Partial<ProfileEntry>) =>
    set(draft.map((entry, position) => (position === index ? { ...entry, ...patch } : entry)));

  const remove = (index: number) => set(draft.filter((_, position) => position !== index));

  const move = (index: number, by: number) => {
    const next = [...draft];
    const target = index + by;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    set(next);
  };

  return (
    <section className="card glass">
      <div className="card-head">
        <h2>{t(labels.title)}</h2>
        <button type="button" className="ghost small" onClick={() => set([...draft, { ...BLANK }])}>
          {t(labels.add)}
        </button>
      </div>

      {draft.length === 0 && <p className="empty">{t(labels.empty)}</p>}

      <div className="editor-list">
        {draft.map((entry, index) => (
          <fieldset className="editor-row" key={entry.id ?? `new-${index}`}>
            <legend className="faint">
              {entry.title || t(labels.add)}
              <span className="row-tools">
                <button type="button" className="icon" onClick={() => move(index, -1)} aria-label={t('common.up', { thing: entry.title || t('common.record') })}>
                  ↑
                </button>
                <button type="button" className="icon" onClick={() => move(index, 1)} aria-label={t('common.down', { thing: entry.title || t('common.record') })}>
                  ↓
                </button>
                <button
                  type="button"
                  className="icon danger"
                  onClick={() => remove(index)}
                  aria-label={t('common.remove', { thing: entry.title || t('common.record') })}
                >
                  ×
                </button>
              </span>
            </legend>

            <div className="field-grid">
              <label>
                {t('field.entryTitle')}
                <input
                  type="text"
                  value={entry.title}
                  onChange={(event) => update(index, { title: event.target.value })}
                />
              </label>
              <label>
                {t(labels.organization)}
                <input
                  type="text"
                  value={entry.organization}
                  onChange={(event) => update(index, { organization: event.target.value })}
                />
              </label>
              <label>
                {t('field.period')}
                <input
                  type="text"
                  value={entry.period}
                  placeholder="mar 2025 – atual"
                  onChange={(event) => update(index, { period: event.target.value })}
                />
              </label>
              <label>
                {t('field.technologies')} <span className="faint">{t('field.commaSeparated')}</span>
                <input
                  type="text"
                  value={(entry.tags ?? []).join(', ')}
                  onChange={(event) =>
                    update(index, {
                      tags: event.target.value.split(',').map((tag) => tag.trim()).filter(Boolean),
                    })
                  }
                />
              </label>
            </div>

            <label className="wide">
              {t('field.description')}
              <textarea
                rows={3}
                value={entry.description}
                onChange={(event) => update(index, { description: event.target.value })}
              />
            </label>
          </fieldset>
        ))}
      </div>

      <SaveBar editor={editor} />
    </section>
  );
}
