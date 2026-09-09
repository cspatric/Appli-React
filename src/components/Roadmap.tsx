/**
 * The roadmap: a table of what is learned, and the path itself below it.
 *
 * Two views of one list because they answer different questions. The table
 * answers "do I have this yet" — scannable, one row per skill, yes or no. The
 * path answers "what order" — top to bottom, done behind, next ahead.
 *
 * Nothing here is resume material, and the page says so: a plan is not an
 * achievement, and the generator can only claim what the rest of the profile
 * backs.
 */
import type { RoadmapStep } from '../api/client';
import { useT, type Translate } from '../i18n';
import { PencilIcon } from './icons';

interface Props {
  steps: RoadmapStep[];
  onEdit: () => void;
}

function Head({ count, onEdit, t }: { count?: string; onEdit: () => void; t: Translate }) {
  return (
    <div className="head-tools">
      {count && <span className="faint">{count}</span>}
      <button
        type="button"
        className="ghost small"
        aria-label={t('common.editThing', { thing: t('profile.roadmap').toLowerCase() })}
        onClick={onEdit}
      >
        <PencilIcon />
        {t('common.edit')}
      </button>
    </div>
  );
}

export function Roadmap({ steps, onEdit }: Props) {
  const t = useT();
  const learned = steps.filter((step) => step.learned);
  const next = steps.find((step) => !step.learned);

  if (steps.length === 0) {
    return (
      <div className="grid">
        <section className="card glass">
          <div className="card-head">
            <h2>{t('profile.roadmap')}</h2>
            <Head onEdit={onEdit} t={t} />
          </div>
          <p className="empty">{t('roadmap.empty')}</p>
        </section>
      </div>
    );
  }

  return (
    <div className="grid">
      <section className="card glass">
        <div className="card-head">
          <h2>{t('roadmap.where')}</h2>
          <Head onEdit={onEdit} t={t} />
        </div>

        <div className="stat-row">
          <div className="stat">
            <b>{learned.length}</b>
            <span>{t('roadmap.learnedCount')}</span>
          </div>
          <div className="stat">
            <b>{steps.length - learned.length}</b>
            <span>{t('roadmap.toLearn')}</span>
          </div>
          <div className="stat">
            <b>{Math.round((learned.length / steps.length) * 100)}%</b>
            <span>{t('roadmap.ofTheWay')}</span>
          </div>
        </div>

        {next && (
          <p className="faint" style={{ marginTop: 12 }}>
            {t('roadmap.next', { skill: next.skill })}
          </p>
        )}
      </section>

      <section className="card glass">
        <div className="card-head">
          <h2>{t('roadmap.skills')}</h2>
          <span className="faint">{t('roadmap.learnedOrNot')}</span>
        </div>

        <div className="table-wrap">
          <table className="grid-table">
            <thead>
              <tr>
                <th scope="col">{t('field.skill')}</th>
                <th scope="col">{t('field.where')}</th>
                <th scope="col">{t('field.learned')}</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((step, index) => (
                <tr key={`${step.skill}-${index}`}>
                  <td>{step.skill}</td>
                  <td className="muted">{step.note || '—'}</td>
                  <td>
                    <span className={`pill ${step.learned ? 'ready' : 'running'}`}>
                      {t(step.learned ? 'roadmap.yes' : 'roadmap.no')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card glass">
        <div className="card-head">
          <h2>{t('roadmap.path')}</h2>
          <span className="faint">{t('roadmap.topDown')}</span>
        </div>

        <ol className="path">
          {steps.map((step, index) => (
            <li className={`path-step${step.learned ? ' done' : ''}`} key={`${step.skill}-${index}`}>
              <span className="path-mark" aria-hidden="true">
                {step.learned ? '✓' : index + 1}
              </span>
              <div className="path-body">
                <div className="path-title">{step.skill}</div>
                {step.note && <div className="faint">{step.note}</div>}
              </div>
              <span className={`pill ${step.learned ? 'ready' : 'running'}`}>
                {t(step.learned ? 'roadmap.learned' : 'roadmap.notLearned')}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
