/**
 * What the profile is made of, in words.
 *
 * The field list and the section names live here because two pages need the
 * same ones: the page that shows the profile and the form that changes it. Kept
 * in each, they would drift — a field renamed on the form would keep its old
 * name on the page that reads it.
 */
import type { EditableSection } from './api/client';

/**
 * What each editable block is called, on the page and in the popup over it.
 *
 * Dictionary keys rather than words: the same table is read by the profile
 * page, by the popup's accessible name and by the roadmap, and all three draw
 * in whichever language is on.
 */
export const SECTION_TITLES: Record<EditableSection, string> = {
  header: 'profile.header',
  experience: 'profile.experience',
  education: 'profile.education',
  courses: 'profile.courses',
  certificates: 'profile.certificates',
  projects: 'profile.projects',
  skills: 'profile.skills',
  languages: 'profile.languages',
  roadmap: 'profile.roadmap',
};

export interface HeaderField {
  key: string;
  label: string;
  placeholder?: string;
  /** Rendered as a textarea. One field needs it, and it is a sentence, not a value. */
  multiline?: boolean;
}

/**
 * The contact details, in the order they appear at the top of every resume.
 *
 * `label` is a dictionary key. The placeholders are not: an example address is
 * an example address in every language.
 */
export const HEADER_FIELDS: HeaderField[] = [
  { key: 'name', label: 'field.name' },
  { key: 'title', label: 'field.title', placeholder: 'Software Engineer | Generative AI' },
  { key: 'email', label: 'field.email' },
  { key: 'phone', label: 'field.phone' },
  { key: 'website', label: 'field.website', placeholder: 'www.exemplo.dev' },
  { key: 'linkedin', label: 'field.linkedin', placeholder: 'linkedin.com/in/voce' },
  { key: 'github', label: 'field.github', placeholder: 'github.com/voce' },
  // Asked during the onboarding and kept here rather than in its own table:
  // it is one string per account, which is the shape `profile_header` already
  // has. It cannot wander onto a resume by accident either — the LaTeX
  // templates read six named keys and this is not one of them.
  { key: 'objective', label: 'field.objective', multiline: true },
];

export interface EntryLabels {
  title: string;
  organization: string;
  add: string;
  empty: string;
}

/**
 * The four lists that are the same record with different words on it.
 *
 * Every string here is a dictionary key, resolved where it is drawn.
 */
export const ENTRY_SECTIONS = [
  {
    key: 'experience',
    labels: {
      title: SECTION_TITLES.experience,
      organization: 'profile.experience.org',
      add: 'profile.experience.add',
      empty: 'profile.experience.empty',
    },
  },
  {
    key: 'education',
    labels: {
      title: SECTION_TITLES.education,
      organization: 'profile.education.org',
      add: 'profile.education.add',
      empty: 'profile.education.empty',
    },
  },
  {
    key: 'courses',
    labels: {
      title: SECTION_TITLES.courses,
      organization: 'profile.courses.org',
      add: 'profile.courses.add',
      empty: 'profile.courses.empty',
    },
  },
  {
    key: 'certificates',
    labels: {
      title: SECTION_TITLES.certificates,
      organization: 'profile.certificates.org',
      add: 'profile.certificates.add',
      empty: 'profile.certificates.empty',
    },
  },
] as const satisfies readonly { key: string; labels: EntryLabels }[];

/** The initials shown when there is no picture, which is always. */
export function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

/**
 * Where a contact detail points, when it points anywhere.
 *
 * The profile stores what a resume prints — `www.meetpatric.dev`, not a URL —
 * so a bare host gets the scheme it needs to be clickable, and the page keeps
 * showing the short form.
 */
export function hrefFor(key: string, value: string): string | null {
  if (!value) return null;
  if (key === 'email') return `mailto:${value}`;
  if (key === 'phone') return `tel:${value.replace(/[^\d+]/g, '')}`;
  if (key !== 'website' && key !== 'linkedin' && key !== 'github') return null;

  return safeHref(value);
}

/**
 * A URL from somebody's own typing, made safe to put in an `href`.
 *
 * The profile is editable and every field is free text, so a link on this page
 * is a string a person typed. `javascript:` in an `href` runs on click, and
 * although the session cookie is `HttpOnly` — so a script cannot read it —
 * a script running on this origin does not need to: it can call the API *as*
 * the signed-in person, change their password or close their account. That is
 * the whole exposure, and it is worth closing even though the only person who
 * can write these fields is the account's own owner. A profile that is ever
 * shown to anybody else turns a self-inflicted trick into a real one.
 *
 * The rule is an allowlist of two schemes and nothing else. Anything that does
 * not already start with `http://` or `https://` gets `https://` put in front,
 * which turns `javascript:alert(1)` into the harmless and obviously broken
 * `https://javascript:alert(1)` rather than silently dropping what somebody
 * typed. A leading-whitespace or control-character trick — `\tjavascript:` —
 * is what the trim is for: browsers strip those before parsing a URL, so a
 * check that does not strip them first is a check that can be walked around.
 */
export function safeHref(value: string): string | null {
  // Stripped by code point rather than by regex. The characters that matter
  // here — tab, CR, LF — are exactly the ones a browser removes from a URL
  // before parsing it, so a test that does not remove them first can be walked
  // around with `\tjavascript:`. Written as a filter because a regex class of
  // control characters is the thing `no-control-regex` exists to catch, and
  // silencing that rule to say "I meant it" reads worse than not needing it.
  const clean = [...value].filter((character) => character.charCodeAt(0) > 0x20
    && character.charCodeAt(0) !== 0x7f).join('');

  if (!clean) return null;

  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
}
