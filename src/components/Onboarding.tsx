/**
 * The opening questions, for an account that has never answered them.
 *
 * It draws outside the shell — no sidebar, no top bar — because it is not a
 * place in the application, it is the way into it. The same reasoning as the
 * sign-in screen: a person who has not finished arriving has nothing to
 * navigate to yet.
 *
 * **Every step saves on its own.** "Continuar" writes that section and moves
 * on, so somebody who closes the tab on step four keeps the three they answered.
 * The alternative — hold everything and save at the end — loses the lot to a
 * refresh, and the sections are independent anyway.
 *
 * **Skipping is a first-class answer, twice over.** Each step can be skipped,
 * and the whole thing can be. That is not politeness: the profile is the
 * material every resume is checked against, and a form that will not let
 * somebody through produces invented answers, which is the one kind of data
 * this application must not have.
 *
 * **Nothing here is required, so nothing is validated.** A blank step saves
 * nothing at all rather than writing an empty record — see `keep`.
 */
import { useState } from 'react';

import { ApiError, api, type ProfileEntry, type ProfileProject } from '../api/client';
import { useT, type Translate } from '../i18n';
import { ArrowLeftIcon, ArrowRightIcon, ChevronLeftIcon } from './icons';
import { Generating } from './Generating';
import { HEADER_FIELDS } from '../profile';

interface Props {
  /** Re-reads the session, which is what takes this screen down. */
  onDone: () => void;
}

type EntrySection = 'experience' | 'education' | 'courses' | 'certificates';

const BLANK_ENTRY: ProfileEntry = {
  id: null,
  title: '',
  organization: '',
  period: '',
  description: '',
  tags: [],
};

const BLANK_PROJECT: ProfileProject = {
  id: null,
  title: '',
  description: '',
  technologies: [],
  date: '',
  link: '',
};

//: The objective has a step of its own, so it is not asked again here.
const CONTACT_FIELDS = HEADER_FIELDS.filter((field) => field.key !== 'objective');

interface Family {
  label: string;
  technologies: string;
}

/** A record with nothing in it is not an answer, and must not become a row. */
function filled(entry: ProfileEntry): boolean {
  return Boolean(entry.title.trim() || entry.organization?.trim() || entry.description?.trim());
}

//: How long the handover overlay is shown for, at the least.
const SETTLING_MS = 1800;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function commas(value: string): string[] {
  return value.split(',').map((part) => part.trim()).filter(Boolean);
}

/**
 * The list behind experience, education and courses: one record repeated.
 *
 * At module scope, not inside `Onboarding`. A component declared inside another
 * component is a new type on every render, so React unmounts and remounts it —
 * and an input that remounts loses focus after every single keystroke. The bug
 * looks like a broken keyboard and is a scoping mistake.
 */
function EntryStep({ list, set, titleKey, t }: {
  list: ProfileEntry[];
  set: (next: ProfileEntry[]) => void;
  titleKey: string;
  t: Translate;
}) {
  const patch = (index: number, change: Partial<ProfileEntry>) =>
    set(list.map((item, at) => (at === index ? { ...item, ...change } : item)));

  return (
    <>
      {list.map((entry, index) => (
        <fieldset className="editor-row" key={index}>
          <div className="field-grid">
            <label>
              {t(titleKey)}
              <input
                type="text"
                value={entry.title}
                onChange={(event) => patch(index, { title: event.target.value })}
              />
            </label>
            <label>
              {t('onboarding.entry.organization')}
              <input
                type="text"
                value={entry.organization ?? ''}
                onChange={(event) => patch(index, { organization: event.target.value })}
              />
            </label>
            <label>
              {t('onboarding.entry.period')}
              <input
                type="text"
                value={entry.period ?? ''}
                onChange={(event) => patch(index, { period: event.target.value })}
              />
            </label>
          </div>
          <label>
            {t('onboarding.entry.description')}
            <textarea
              rows={3}
              value={entry.description ?? ''}
              onChange={(event) => patch(index, { description: event.target.value })}
            />
          </label>
          {list.length > 1 && (
            <button
              type="button"
              className="ghost small"
              onClick={() => set(list.filter((_, at) => at !== index))}
            >
              {t('onboarding.remove')}
            </button>
          )}
        </fieldset>
      ))}

      <button type="button" className="ghost small" onClick={() => set([...list, { ...BLANK_ENTRY }])}>
        {t('onboarding.add')}
      </button>
    </>
  );
}


export function Onboarding({ onDone }: Props) {
  const t = useT();

  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  //: True from the moment the last step is submitted until the application
  //: takes over. It draws the same blocking overlay a generation does.
  const [settling, setSettling] = useState(false);
  const [failure, setFailure] = useState('');

  const [header, setHeader] = useState<Record<string, string>>({});
  const [objective, setObjective] = useState('');
  const [experience, setExperience] = useState<ProfileEntry[]>([{ ...BLANK_ENTRY }]);
  const [education, setEducation] = useState<ProfileEntry[]>([{ ...BLANK_ENTRY }]);
  const [courses, setCourses] = useState<ProfileEntry[]>([{ ...BLANK_ENTRY }]);
  const [projects, setProjects] = useState<ProfileProject[]>([{ ...BLANK_PROJECT }]);
  const [families, setFamilies] = useState<Family[]>([{ label: '', technologies: '' }]);

  const entries: Record<string, [ProfileEntry[], (next: ProfileEntry[]) => void]> = {
    experience: [experience, setExperience],
    education: [education, setEducation],
    courses: [courses, setCourses],
  };

  /** What each step writes, or nothing when it was left blank. */
  async function persist(index: number): Promise<void> {
    if (index === 0) {
      // The objective rides in the header: it is one string per account, which
      // is the shape that table already has, and the LaTeX templates read six
      // named keys so an extra one cannot wander onto a resume.
      const body = { ...header, ...(objective.trim() ? { objective: objective.trim() } : {}) };

      if (Object.values(body).some((value) => value.trim())) {
        await api.saveProfileSection('header', { header: body }, 'pt');
      }

      return;
    }

    if (index === 1) {
      if (!objective.trim()) return;

      await api.saveProfileSection('header', { header: { ...header, objective: objective.trim() } }, 'pt');

      return;
    }

    const sections: Array<EntrySection | 'projects' | 'skills'> = [
      'experience', 'education', 'courses', 'projects', 'skills',
    ];
    const section = sections[index - 2];

    if (section === 'projects') {
      const kept = projects.filter((project) => project.title.trim() || project.description?.trim());

      if (kept.length) await api.saveProfileSection('projects', { projects: kept }, 'pt');

      return;
    }

    if (section === 'skills') {
      const kept = families.filter((family) => family.label.trim());

      if (kept.length) await api.saveProfileSection('skills', { skills: kept }, 'pt');

      return;
    }

    const [list] = entries[section as EntrySection]!;
    const kept = list.filter(filled);

    if (kept.length) await api.saveProfileSection(section as EntrySection, { entries: kept }, 'pt');
  }

  async function advance(save: boolean) {
    if (busy) return;

    setBusy(true);
    setFailure('');

    try {
      if (save) await persist(step);

      if (step === STEPS.length - 1) {
        setSettling(true);
        // Both, and the floor on purpose. The work here is one save and two
        // reads -- fast enough that the handover would otherwise be a flicker,
        // and a flicker between a form and a full application is the kind of
        // transition somebody cannot follow. So the overlay is guaranteed a
        // moment; it is a legible handover, not a fake progress bar.
        await Promise.all([api.completeOnboarding(), wait(SETTLING_MS)]);
        onDone();

        return;
      }

      setStep(step + 1);
    } catch (error) {
      // A step that will not save is not a reason to trap somebody on it: the
      // message says so, and both buttons still work.
      setFailure(error instanceof ApiError ? error.message : t('onboarding.failed'));
    } finally {
      setBusy(false);
    }
  }

  async function skipEverything() {
    setBusy(true);

    try {
      await api.skipOnboarding();
      onDone();
    } catch {
      // Even this failing must not strand anybody on a form they said no to.
      onDone();
    }
  }

  const STEPS = [
    {
      key: 'contact',
      body: (
        <div className="field-grid">
          {CONTACT_FIELDS.map((field) => (
            <label key={field.key}>
              {t(field.label)}
              <input
                type="text"
                value={header[field.key] ?? ''}
                placeholder={field.placeholder}
                onChange={(event) => setHeader({ ...header, [field.key]: event.target.value })}
              />
            </label>
          ))}
        </div>
      ),
    },
    {
      key: 'objective',
      body: (
        <textarea
          rows={5}
          value={objective}
          // Labelled by the step's own heading rather than by a label above it
          // that would repeat the heading word for word.
          aria-label={t('onboarding.objective')}
          placeholder={t('onboarding.objective.placeholder')}
          onChange={(event) => setObjective(event.target.value)}
        />
      ),
    },
        {
      key: 'experience',
      body: <EntryStep list={experience} set={setExperience} titleKey="onboarding.entry.title" t={t} />,
    },
        {
      key: 'education',
      body: <EntryStep list={education} set={setEducation} titleKey="onboarding.entry.course" t={t} />,
    },
        {
      key: 'courses',
      body: <EntryStep list={courses} set={setCourses} titleKey="onboarding.entry.certificate" t={t} />,
    },
    {
      key: 'projects',
      body: (
        <>
          {projects.map((project, index) => (
            <fieldset className="editor-row" key={index}>
              <div className="field-grid">
                <label>
                  {t('onboarding.project.title')}
                  <input
                    type="text"
                    value={project.title}
                    onChange={(event) =>
                      setProjects(projects.map((item, at) =>
                        at === index ? { ...item, title: event.target.value } : item))
                    }
                  />
                </label>
                <label>
                  {t('onboarding.project.link')}
                  <input
                    type="text"
                    value={project.link ?? ''}
                    onChange={(event) =>
                      setProjects(projects.map((item, at) =>
                        at === index ? { ...item, link: event.target.value } : item))
                    }
                  />
                </label>
              </div>
              <label>
                {t('onboarding.project.description')}
                <textarea
                  rows={3}
                  value={project.description ?? ''}
                  onChange={(event) =>
                    setProjects(projects.map((item, at) =>
                      at === index ? { ...item, description: event.target.value } : item))
                  }
                />
              </label>
              <label>
                {t('onboarding.project.technologies')}
                <input
                  type="text"
                  value={(project.technologies ?? []).join(', ')}
                  onChange={(event) =>
                    setProjects(projects.map((item, at) =>
                      at === index ? { ...item, technologies: commas(event.target.value) } : item))
                  }
                />
              </label>
            </fieldset>
          ))}
          <button
            type="button"
            className="ghost small"
            onClick={() => setProjects([...projects, { ...BLANK_PROJECT }])}
          >
            {t('onboarding.add')}
          </button>
        </>
      ),
    },
    {
      key: 'skills',
      body: (
        <>
          {families.map((family, index) => (
            <div className="field-grid" key={index}>
              <label>
                {t('onboarding.skills.family')}
                <input
                  type="text"
                  value={family.label}
                  onChange={(event) =>
                    setFamilies(families.map((item, at) =>
                      at === index ? { ...item, label: event.target.value } : item))
                  }
                />
              </label>
              <label>
                {t('onboarding.skills.technologies')}
                <input
                  type="text"
                  value={family.technologies}
                  onChange={(event) =>
                    setFamilies(families.map((item, at) =>
                      at === index ? { ...item, technologies: event.target.value } : item))
                  }
                />
              </label>
            </div>
          ))}
          <button
            type="button"
            className="ghost small"
            onClick={() => setFamilies([...families, { label: '', technologies: '' }])}
          >
            {t('onboarding.add')}
          </button>
        </>
      ),
    },
  ];

  const current = STEPS[step]!;
  const last = step === STEPS.length - 1;
  // Rounded, because the bar is read against the number beside it and "40%"
  // over a bar that is four-tenths full is the whole point of showing both.
  const percent = Math.round(((step + 1) / STEPS.length) * 100);

  if (settling) {
    return (
      <Generating
        title="onboarding.settling"
        steps={[
          'onboarding.settling.saving',
          'onboarding.settling.profile',
          'onboarding.settling.opening',
        ]}
        patience="onboarding.settling.patience"
        stepMs={SETTLING_MS / 3}
      />
    );
  }

  return (
    <main className="onboarding-wrap">
      <div className="onboarding">
        {/* The violet band. It is the only full-bleed colour in the product and
            it is here for one reason: this screen is not a page of the
            application, it is the door, and somebody arriving should be able to
            tell those apart without reading anything. */}
        <header className="onboarding-band">
          <button
            type="button"
            className="band-icon"
            aria-label={t('onboarding.back')}
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={busy || step === 0}
          >
            <ChevronLeftIcon />
          </button>

          {/* Where the reference design has a countdown. Deliberately not one:
              this is somebody's own history being typed in, and a clock over it
              buys hurried answers to the questions every resume is later
              checked against. The same slot, saying how far there is to go. */}
          <p className="band-step">{t('onboarding.step', { current: step + 1, total: STEPS.length })}</p>

          <button
            type="button"
            className="band-skip"
            onClick={skipEverything}
            disabled={busy}
          >
            {t('onboarding.skipAll')}
          </button>
        </header>

        {/* Lifted over the band's lower edge, which is what ties the two
            together into one object instead of a coloured strip above a form. */}
        <div className="onboarding-sheet">
          {/* How far along, and what is being asked. Together and above the
              fields because together is how they are read, and because the
              stylesheet holds this whole block at the top of the step while
              the fields scroll under it -- a question that scrolls out of
              sight is one people answer from memory of the heading. */}
          <div className="onboarding-head">
            <div className="onboarding-meter">
              {/* One bar rather than a dot per step: the steps are a sequence,
                  not a menu, and dots invite clicking on one nobody has
                  reached. */}
              <div className="meter-track">
                <span style={{ width: `${percent}%` }} />
              </div>
              <b className="meter-count">{percent}%</b>
            </div>

            <h2>{t(`onboarding.${current.key}`)}</h2>
            <p className="faint">{t(`onboarding.${current.key}.blurb`)}</p>
          </div>

          <section className="onboarding-step">
            {current.body}
          </section>

          {failure && (
            <p className="notice" role="alert">
              {failure}
            </p>
          )}
        </div>

        {/* The three controls that leave this step, in one element so a phone
            can dock them to the bottom of the window as a unit. On a desktop
            the dock is `display: contents` and they go back to being separate
            children of the layout grid -- see the stylesheet. */}
        <div className="onboarding-dock">
          {/* Skipping one step is centred and quiet, the way the reference has
              it: it is a real answer -- see this file's opening note -- but it
              is not the one being offered. */}
          <button
            type="button"
            className="onboarding-skip"
            onClick={() => void advance(false)}
            disabled={busy}
          >
            {t('onboarding.skipStep')}
          </button>

          <footer className="onboarding-foot">
            <button
              type="button"
              className="foot-back"
              aria-label={t('onboarding.back')}
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={busy || step === 0}
            >
              <ArrowLeftIcon />
            </button>

            {/* The label is read out and searched for even though only the
                arrow is drawn: an icon-only control with no name is a control
                that a screen reader announces as "button". */}
            <button
              type="button"
              className="foot-next"
              aria-label={busy ? t('onboarding.saving') : last ? t('onboarding.finish') : t('onboarding.next')}
              onClick={() => void advance(true)}
              disabled={busy}
            >
              {busy || last ? (
                <span>{busy ? t('onboarding.saving') : t('onboarding.finish')}</span>
              ) : (
                <ArrowRightIcon />
              )}
            </button>
          </footer>
        </div>
      </div>
    </main>
  );
}
