/**
 * The profile, read — with one way into each block.
 *
 * This is the material every generated resume is checked against, so the page
 * shows it and nothing else: no inputs to change it by accident. Each block
 * carries its own `Editar`, which opens a popup over this page at its own URL
 * (`/profile/edit/experience`), because a person who came here to fix one
 * period does not want a form for the whole profile.
 */
import type {
  EditableSection,
  ProfileEntry,
  ProfileOverview,
  ProfileProject,
} from '../api/client';
import { useT, type Translate } from '../i18n';
import {
  ENTRY_SECTIONS,
  SECTION_TITLES,
  hrefFor,
  safeHref,
} from '../profile';
import { Avatar } from './Avatar';
import { Crumbs } from './Crumbs';
import { CheckCircleIcon, InfoIcon, PencilIcon } from './icons';

interface Props {
  profile: ProfileOverview;
  onEdit: (target: EditableSection) => void;
}

/** The heading of a block, what it holds, and the button that opens it. */
function BlockHead({ target, count, onEdit }: {
  target: EditableSection;
  count?: string;
  onEdit: (target: EditableSection) => void;
}) {
  const t = useT();
  const title = t(SECTION_TITLES[target]);

  return (
    <div className="card-head">
      <h2>{title}</h2>
      <div className="head-tools">
        {count && <span className="faint">{count}</span>}
        <button
          type="button"
          className="ghost small"
          // Seven buttons say "Editar" on this page. The label is what tells a
          // screen reader which block each one opens.
          aria-label={t('common.editThing', { thing: title.toLowerCase() })}
          onClick={() => onEdit(target)}
        >
          <PencilIcon />
          {t('common.edit')}
        </button>
      </div>
    </div>
  );
}

function Chips({ items }: { items: string[] }) {
  const shown = items.map((item) => item.trim()).filter(Boolean);

  if (shown.length === 0) return null;

  return (
    <div className="chips">
      {shown.map((item) => (
        <span className="chip" key={item}>
          {item}
        </span>
      ))}
    </div>
  );
}

function EntryList({ target, organization, empty, entries, onEdit, t }: {
  target: EditableSection;
  organization: string;
  empty: string;
  entries: ProfileEntry[];
  onEdit: (target: EditableSection) => void;
  t: Translate;
}) {
  return (
    <section className="card glass">
      <BlockHead
        target={target}
        count={`${entries.length} ${t(entries.length === 1 ? 'common.record' : 'common.records')}`}
        onEdit={onEdit}
      />

      {entries.length === 0 ? (
        <p className="empty">{t(empty)}</p>
      ) : (
        entries.map((entry, index) => (
          <article className="entry" key={entry.id ?? `${entry.title}-${index}`}>
            <div className="entry-head">
              <div style={{ minWidth: 0 }}>
                <div className="entry-title">{entry.title}</div>
                <div className="entry-org">
                  {entry.organization || (
                    <span className="faint">
                      {t('profile.noOrg', { thing: t(organization).toLowerCase() })}
                    </span>
                  )}
                </div>
              </div>
              {entry.period && <span className="entry-period">{entry.period}</span>}
            </div>
            {entry.description && <p>{entry.description}</p>}
            <Chips items={entry.tags ?? []} />
          </article>
        ))
      )}
    </section>
  );
}

function ProjectList({ projects, onEdit, t }: {
  projects: ProfileProject[];
  onEdit: (target: EditableSection) => void;
  t: Translate;
}) {
  return (
    <section className="card glass">
      <BlockHead
        target="projects"
        count={t(projects.length === 1 ? 'profile.projects.count.one' : 'profile.projects.count', {
          count: projects.length,
        })}
        onEdit={onEdit}
      />

      {projects.length === 0 ? (
        <p className="empty">{t('profile.projects.empty')}</p>
      ) : (
        projects.map((project, index) => (
          <article className="entry" key={project.id ?? `${project.title}-${index}`}>
            <div className="entry-head">
              <div style={{ minWidth: 0 }}>
                <div className="entry-title">{project.title}</div>
                {/* `safeHref`, not the raw field: this is free text somebody
                    typed, and `javascript:` in an href runs on click — as them,
                    on this origin, with their session. */}
                {project.link && safeHref(project.link) && (
                  <a
                    className="entry-link"
                    href={safeHref(project.link)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {project.link.replace(/^https?:\/\//, '')}
                  </a>
                )}
              </div>
              {project.date && <span className="entry-period">{project.date}</span>}
            </div>
            {project.description && <p>{project.description}</p>}
            <Chips items={project.technologies ?? []} />
          </article>
        ))
      )}
    </section>
  );
}

export function AboutMe({ profile, onEdit }: Props) {
  const t = useT();
  const { header } = profile;
  const name = header.name ?? '';
  const entries: Record<string, ProfileEntry[]> = {
    experience: profile.experience ?? [],
    education: profile.education ?? [],
    courses: profile.courses ?? [],
    certificates: profile.certificates ?? [],
  };
  const families = Object.entries(profile.skills);
  const spoken = profile.languages ?? [];

  // Enough to generate against: something that happened, and something it was
  // done with. Not a score and not a nag -- the badge says which of the two
  // states this profile is in, because "why is my résumé thin" is answered here.
  const ready = Boolean(
    ((profile.experience?.length ?? 0) || (profile.projects?.length ?? 0)) && families.length,
  );

  return (
    <div className="grid profile-view">
      {/* The one page whose trail ends somewhere other than the page name:
          this screen is about a person, and their name is where you are. Until
          there is one it ends at the section instead — a trail whose last step
          is "ainda sem nome" is a trail pointing at nothing. */}
      <Crumbs
        path={name ? [t('page.profile.title'), name] : [t('page.profile.title')]}
        label={t('profile.crumb')}
      />

      <section className="card glass hero">
        {/* The violet band, with the action that belongs to this block in it.
            This is the only way into the contact editor: the card that used to
            list the same fields below was the second copy of what the name, the
            role and the links already say. */}
        <div className="hero-band">
          <button
            type="button"
            className="hero-action"
            aria-label={t('common.editThing', { thing: t(SECTION_TITLES.header).toLowerCase() })}
            onClick={() => onEdit('header')}
          >
            <PencilIcon />
            {t('common.edit')}
          </button>
        </div>

        <div className="hero-main">
          <Avatar name={name} className="hero-photo" size={88} />

          <div className="hero-body">
            {/* The page's `h1`: this page is about a person, and their name is
                its title. The section name lives in the breadcrumb above.

                With no name yet it is still written, and hidden — a page with
                no heading is a page a screen reader cannot place. What that
                looks like is in `.hero-name-empty`. */}
            <h1 className={`hero-name${name ? '' : ' hero-name-empty'}`}>
              {name || t('profile.noName')}
            </h1>
            {header.title && <p className="role">{header.title}</p>}

            {/* A tick only when it is true. A tick beside "experience or skills
                still missing" says the opposite of the sentence next to it. */}
            <p className={`hero-badge${ready ? ' is-ready' : ''}`}>
              {ready ? <CheckCircleIcon /> : <InfoIcon />}
              {t(ready ? 'profile.ready' : 'profile.notReady')}
            </p>


            <div className="hero-links">
              {['website', 'linkedin', 'github', 'email'].map((key) => {
                const value = header[key];
                if (!value) return null;
                const href = hrefFor(key, value);

                return href ? (
                  <a key={key} href={href} target="_blank" rel="noopener noreferrer">
                    {value}
                  </a>
                ) : (
                  <span key={key}>{value}</span>
                );
              })}
            </div>
          </div>

        </div>

      </section>

      {ENTRY_SECTIONS.map(({ key, labels }) => (
        <EntryList
          key={key}
          target={key}
          organization={labels.organization}
          empty={labels.empty}
          entries={entries[key] ?? []}
          onEdit={onEdit}
          t={t}
        />
      ))}

      <ProjectList projects={profile.projects ?? []} onEdit={onEdit} t={t} />

      <section className="card glass">
        <BlockHead
          target="skills"
          count={t(families.length === 1 ? 'profile.skills.count.one' : 'profile.skills.count', {
            count: families.length,
          })}
          onEdit={onEdit}
        />

        <p className="faint" style={{ marginBottom: 14 }}>
          {t('profile.skills.note')}
        </p>

        {families.length === 0 ? (
          <p className="empty">{t('profile.skills.empty')}</p>
        ) : (
          <div className="family-list">
            {families.map(([family, technologies]) => (
              <div className="family" key={family}>
                <h3>{family}</h3>
                <Chips items={technologies.split(',')} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Languages, with the level beside each one. There was nowhere to put
          them before: they were stored as prose lines, so the page could show
          a sentence and no form could offer a level. */}
      <section className="card glass">
        <BlockHead
          target="languages"
          count={t(spoken.length === 1 ? 'profile.languages.count.one' : 'profile.languages.count', {
            count: spoken.length,
          })}
          onEdit={onEdit}
        />

        {spoken.length === 0 ? (
          <p className="empty">{t('profile.languages.empty')}</p>
        ) : (
          <ul className="language-list">
            {spoken.map((row) => (
              <li key={row.name}>
                <span className="language-name">{row.name}</span>
                {row.level && <span className="pill ready">{row.level}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
