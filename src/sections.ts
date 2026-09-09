/**
 * The six places this application has, and the two ways of being in one.
 *
 * Declared once, in order, and used by the sidebar, the router and the page
 * heading. A section added here appears in the navigation and gets a URL
 * without anything else being touched.
 *
 * A route is a section, a mode and — while something is being edited — which
 * block of it. `index` reads, `edit` writes, and the block named last is the one
 * the API takes: `#/profile/edit/experience` is the popup over the profile that
 * will send `PUT /api/profile/experience`. So the popup has a URL, which means
 * a link opens it and the back button closes it.
 *
 * **The slugs are English and the words are not.** A section's id *is* its URL,
 * and a URL is not interface copy: it is pasted into tickets, read aloud in
 * support, and typed by whoever is looking at the code — none of which happen
 * in the reader's language, and all of which happened in Portuguese until now.
 * What the reader sees comes from `label` and `title`, which are dictionary
 * keys, so the trail above a page is still drawn in whichever of the three
 * languages is on while the address bar says the same thing for everybody.
 */
import type { ComponentType } from 'react';

import { EDITABLE_SECTIONS, type EditableSection } from './api/client';

import { CoinIcon, DocumentIcon, GiftIcon, PersonIcon, SparkIcon } from './components/icons';

export type Section = 'profile' | 'roadmap' | 'generate' | 'refer' | 'plans' | 'account';

/**
 * Old links that still arrive, and where they go now.
 *
 * Every one of these was a real address somebody could have bookmarked, sent to
 * a colleague or left in a browser's history, so none of them are allowed to
 * become a 404 dressed up as the profile page. They are read, never written:
 * `hashFor` only ever emits the English slug, so following an old link quietly
 * lands on the new one.
 */
const RENAMED: Record<string, Section> = {
  'sobre-mim': 'profile',
  habilidades: 'roadmap',
  gerar: 'generate',
  indicar: 'refer',
  planos: 'plans',
  conta: 'account',
};

/** `index` is the page you read; `edit` is the form that changes it. */
export type Mode = 'index' | 'edit';

export interface Route {
  section: Section;
  mode: Mode;
  /** Which block of the section the popup is editing. Only set when editing. */
  target?: EditableSection;
  /**
   * The one record the section is showing, when it is showing one.
   *
   * Only the plans page uses it so far: `#/plans/season` is the checkout for
   * that plan rather than the catalogue. It is here and not in local state
   * because a half-finished purchase is worth a URL — it can be sent, reloaded
   * and backed out of, and the back button closing a payment form is the
   * behaviour everybody already expects from one.
   *
   * Deliberately an unchecked string. Which codes exist is the server's answer
   * and it changes without this file; a code nobody sells simply matches no
   * plan and the catalogue is drawn, which is the right answer to a stale link.
   */
  detail?: string;
}

export interface SectionDefinition {
  id: Section;
  /**
   * Dictionary keys, not sentences: this table is read by the sidebar and by
   * the page heading, and both draw in whichever of the three languages is on.
   */
  label: string;
  title: string;
  blurb: string;
  Icon: ComponentType;
  /** The blocks this section can open a popup for. Nothing else answers `/edit`. */
  editBlocks?: readonly EditableSection[];
  /** Kept out of the sidebar: reached from something on the page instead. */
  hidden?: boolean;
  /**
   * The section draws its own heading, so the shell must not draw one too.
   *
   * `title` still has to be here -- the top bar reads it -- and this only says
   * that repeating it above the page would be the second copy of the same
   * words on one screen.
   */
  ownsHeading?: boolean;
}

export const SECTIONS: SectionDefinition[] = [
  {
    id: 'profile',
    label: 'nav.profile',
    title: 'page.profile.title',
    blurb: 'page.profile.blurb',
    Icon: PersonIcon,
    editBlocks: EDITABLE_SECTIONS.filter((block) => block !== 'roadmap'),
    // The identity card at the top of this page is the heading.
    ownsHeading: true,
  },
  {
    id: 'roadmap',
    label: 'nav.roadmap',
    title: 'page.roadmap.title',
    blurb: 'page.roadmap.blurb',
    Icon: SparkIcon,
    editBlocks: ['roadmap'],
  },
  {
    id: 'generate',
    label: 'nav.generate',
    title: 'page.generate.title',
    blurb: 'page.generate.blurb',
    Icon: DocumentIcon,
    // The generator draws its own trail: on the résumé it just made, that
    // trail carries the way back to the list.
    ownsHeading: true,
  },
  {
    id: 'refer',
    label: 'nav.refer',
    title: 'page.refer.title',
    blurb: 'page.refer.blurb',
    Icon: GiftIcon,
    // In the sidebar, unlike plans: this one has to be found to be used, and
    // nothing else on any page points at it.
  },
  {
    id: 'plans',
    label: 'nav.plans',
    title: 'page.plans.title',
    blurb: 'page.plans.blurb',
    Icon: CoinIcon,
    // Out of the sidebar on purpose: the moment plans matter is the moment
    // somebody looks at the balance, and the balance is in the top bar.
    hidden: true,
  },
  {
    id: 'account',
    label: 'nav.account',
    title: 'page.account.title',
    blurb: 'page.account.blurb',
    Icon: PersonIcon,
    // Reached by clicking who is signed in, at the foot of the sidebar.
    hidden: true,
  },
];

/** The sections the sidebar draws. */
export const NAVIGABLE = SECTIONS.filter((section) => !section.hidden);

export const DEFAULT_SECTION: Section = 'profile';
export const DEFAULT_ROUTE: Route = { section: DEFAULT_SECTION, mode: 'index' };

export function definitionFor(section: Section): SectionDefinition {
  return SECTIONS.find((entry) => entry.id === section) ?? SECTIONS[0]!;
}

/** The hash a link should carry. `index` keeps the bare section, as it always did. */
export function hashFor(
  section: Section,
  mode: Mode = 'index',
  target?: EditableSection,
  detail?: string,
): string {
  if (detail) return `#/${section}/${encodeURIComponent(detail)}`;

  return mode === 'edit' && target ? `#/${section}/edit/${target}` : `#/${section}`;
}

function editableTarget(
  value: string | undefined,
  allowed: readonly EditableSection[],
): EditableSection | undefined {
  return allowed.find((section) => section === value);
}

export function routeFromHash(hash: string): Route {
  const [id, mode, block] = hash.replace(/^#\/?/, '').split('/');
  const wanted = (id && RENAMED[id]) ?? id;
  const found = SECTIONS.find((section) => section.id === wanted);

  if (!found) return DEFAULT_ROUTE;

  const blocks = found.editBlocks ?? [];

  if (mode !== 'edit' || blocks.length === 0) {
    // Anything in the second position that is not `edit` names a record: the
    // one thing this section is showing instead of its list. See `Route.detail`.
    const detail = mode && mode !== 'edit' ? decodeURIComponent(mode) : undefined;

    return detail
      ? { section: found.id, mode: 'index', detail }
      : { section: found.id, mode: 'index' };
  }

  // A block this section does not own is not its popup. With exactly one block
  // to open, a bare `/edit` means that one; with seven, it means nothing, and a
  // popup over nothing would be worse than no popup.
  const target = editableTarget(block, blocks) ?? (blocks.length === 1 ? blocks[0] : undefined);

  return target ? { section: found.id, mode: 'edit', target } : { section: found.id, mode: 'index' };
}
