/** Projects: the only records that carry a link and a list of technologies. */
import type { ProfileProject } from '../api/client';
import type { Editor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';
import { SECTION_TITLES } from '../profile';
import { SaveBar } from './SaveBar';

const BLANK: ProfileProject = {
  id: null,
  title: '',
  description: '',
  technologies: [],
  date: '',
  link: '',
};

export function ProjectEditor({ editor }: { editor: Editor<ProfileProject[]> }) {
  const t = useT();
  const { draft, set } = editor;

  const update = (index: number, patch: Partial<ProfileProject>) =>
    set(draft.map((project, position) => (position === index ? { ...project, ...patch } : project)));

  return (
    <section className="card glass">
      <div className="card-head">
        <h2>{t(SECTION_TITLES.projects)}</h2>
        <button type="button" className="ghost small" onClick={() => set([...draft, { ...BLANK }])}>
          {t('profile.projects.add')}
        </button>
      </div>

      {draft.length === 0 && <p className="empty">{t('profile.projects.empty')}</p>}

      <div className="editor-list">
        {draft.map((project, index) => (
          <fieldset className="editor-row" key={project.id ?? `new-${index}`}>
            <legend className="faint">
              {project.title || t('profile.projects.add')}
              <span className="row-tools">
                <button
                  type="button"
                  className="icon danger"
                  onClick={() => set(draft.filter((_, position) => position !== index))}
                  aria-label={t('common.remove', { thing: project.title || t('field.projectName') })}
                >
                  ×
                </button>
              </span>
            </legend>

            <div className="field-grid">
              <label>
                {t('field.projectName')}
                <input
                  type="text"
                  value={project.title}
                  onChange={(event) => update(index, { title: event.target.value })}
                />
              </label>
              <label>
                {t('field.date')}
                <input
                  type="text"
                  value={project.date}
                  placeholder="Jun 2025"
                  onChange={(event) => update(index, { date: event.target.value })}
                />
              </label>
              <label className="wide">
                {t('field.link')}
                <input
                  type="text"
                  value={project.link}
                  placeholder="https://github.com/voce/projeto"
                  onChange={(event) => update(index, { link: event.target.value })}
                />
              </label>
              <label className="wide">
                {t('field.technologies')} <span className="faint">{t('field.commaSeparated')}</span>
                <input
                  type="text"
                  value={(project.technologies ?? []).join(', ')}
                  onChange={(event) =>
                    update(index, {
                      technologies: event.target.value
                        .split(',')
                        .map((item) => item.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </label>
            </div>

            <label className="wide">
              {t('field.description')}
              <textarea
                rows={3}
                value={project.description}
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
