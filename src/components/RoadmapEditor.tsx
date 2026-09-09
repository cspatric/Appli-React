/**
 * The roadmap: what is being learned, in order, and whether it has been.
 *
 * A row, not a card: a step is a name, a checkbox and a word about where it
 * belongs, and the order is the content — this is a path, walked top to bottom.
 *
 * Unlike every other block here, nothing on this list reaches a model. A step
 * may name something nobody has yet, and the generator may only claim what the
 * rest of the profile can back.
 */
import type { RoadmapStep } from '../api/client';
import type { Editor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';
import { SECTION_TITLES } from '../profile';
import { SaveBar } from './SaveBar';

const BLANK: RoadmapStep = { skill: '', learned: false, note: '' };

export function RoadmapEditor({ editor }: { editor: Editor<RoadmapStep[]> }) {
  const t = useT();
  const { draft, set } = editor;

  const update = (index: number, patch: Partial<RoadmapStep>) =>
    set(draft.map((step, position) => (position === index ? { ...step, ...patch } : step)));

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
        <h2>{t(SECTION_TITLES.roadmap)}</h2>
        <button type="button" className="ghost small" onClick={() => set([...draft, { ...BLANK }])}>
          {t('roadmap.editor.add')}
        </button>
      </div>

      <p className="faint" style={{ marginBottom: 14 }}>
        {t('roadmap.editor.note')}
      </p>

      {draft.length === 0 && <p className="empty">{t('roadmap.editor.empty')}</p>}

      <div className="editor-list">
        {draft.map((step, index) => (
          <div className="step-row" key={index}>
            <label className="step-check">
              <input
                type="checkbox"
                checked={step.learned ?? false}
                onChange={(event) => update(index, { learned: event.target.checked })}
              />
              <span>{t('field.learned')}</span>
            </label>

            <label className="step-skill">
              <span className="faint">{t('field.skill')}</span>
              <input
                type="text"
                value={step.skill}
                placeholder="Kubernetes"
                onChange={(event) => update(index, { skill: event.target.value })}
              />
            </label>

            <label className="step-note">
              <span className="faint">{t('field.where')}</span>
              <input
                type="text"
                value={step.note ?? ''}
                placeholder="Infrastructure & DevOps"
                onChange={(event) => update(index, { note: event.target.value })}
              />
            </label>

            <span className="row-tools">
              <button type="button" className="icon" onClick={() => move(index, -1)} aria-label={t('common.up', { thing: step.skill || t('field.skill') })}>
                ↑
              </button>
              <button type="button" className="icon" onClick={() => move(index, 1)} aria-label={t('common.down', { thing: step.skill || t('field.skill') })}>
                ↓
              </button>
              <button
                type="button"
                className="icon danger"
                onClick={() => set(draft.filter((_, position) => position !== index))}
                aria-label={t('common.remove', { thing: step.skill || t('field.skill') })}
              >
                ×
              </button>
            </span>
          </div>
        ))}
      </div>

      <SaveBar editor={editor} />
    </section>
  );
}
