/**
 * The six places this application has, and the two ways of being in one.
 *
 * Declared once, in order, and used by the sidebar, the router and the page
 * heading. A section added here appears in the navigation and gets a URL
 * without anything else being touched.
 *
 * A route is a section, a mode and — while something is being edited — which
 * block of it. `index` reads, `edit` writes, and the block named last is the one
 * the API takes: `/profile/edit/experience` is the popup over the profile that
 * will send `PUT /api/profile/experience`. So the popup has a URL, which means
 * a link opens it and the back button closes it.
 *
 * **Real paths, not a fragment.** These used to live after a `#`, which meant
 * the server never saw them and could serve the application from one route. The
 * cost was a `#` in every address anybody copied. They are paths now, and what
 * pays for that is a single rule on the server: anything it has not claimed
 * itself answers with `index.html` — see `spa.py`. Nothing else changes; the
 * fragment is still used for the one thing it is uniquely good at, which is
 * carrying a password-reset token a server should never receive.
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
 * `pathFor` only ever emits the English slug, so following an old link quietly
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
   * Only the plans page uses it so far: `/plans/season` is the checkout for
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
    // Its own, because the trail changes inside the section: the catalogue is
    // one crumb and a checkout is two, and only the second one has anywhere to
    // go back to. The shell cannot know that -- the same reason `generate`
    // draws its own.
    ownsHeading: true,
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

/** The path a link should carry. `index` keeps the bare section, as it always did. */
export function pathFor(
  section: Section,
  mode: Mode = 'index',
  target?: EditableSection,
  detail?: string,
): string {
  if (detail) return `/${section}/${encodeURIComponent(detail)}`;

  return mode === 'edit' && target ? `/${section}/edit/${target}` : `/${section}`;
}

/**
 * Change the address, and tell the application it changed.
 *
 * `pushState` fires nothing — that is the whole difference from setting a hash,
 * which fired `hashchange` and let one listener be the only thing that ever
 * moved the page. The event is dispatched by hand so that listener still is:
 * every navigation, whether it came from a click here or from the back button,
 * arrives at the same place by the same route.
 *
 * `replace` for a redirect — a screen that immediately sends you somewhere else
 * should not leave itself in the history for the back button to land on.
 */
export function go(path: string, replace = false): void {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function editableTarget(
  value: string | undefined,
  allowed: readonly EditableSection[],
): EditableSection | undefined {
  return allowed.find((section) => section === value);
}

/**
 * The addresses that are places but not sections.
 *
 * The section table is the navigation, and none of these is in it: the landing
 * page is what somebody sees before they have an account, the two doors are
 * reached from it, and the opening questions are reached by being new. They are
 * listed so that `migrateLegacyAddress` and the canonicaliser leave them alone
 * rather than resolving them to the profile.
 */
export const LANDING = '/';
export const SIGN_IN = '/login';
export const REGISTER = '/register';
export const ONBOARDING = '/onboarding';

export const STANDALONE = [LANDING, SIGN_IN, REGISTER, ONBOARDING] as const;

/** Where the reset screen lives. Repeated from `ResetPassword` on purpose: this
 *  module must not import a component to rewrite one address. */
const RESET_PATH = '/reset-password';

/**
 * Rewrite an address written before the routes left the fragment.
 *
 * `/#/planos/season` becomes `/plans/season`, in place, before anything reads
 * the route — so an old bookmark, an old link in a chat, and the browser
 * history of anybody who used this last week all still land where they meant
 * to, on the address that is current today.
 *
 * `replaceState` and no event: this runs before the first render, and the point
 * is that the old address is not in the history for the back button to find.
 *
 * The reset link gets its own branch because its token has to move with it, out
 * of the query string and into the fragment. Same reasoning as always — a
 * fragment is not sent to the server — and it is the query only because the
 * whole route used to be in the fragment already.
 */
export function migrateLegacyAddress(): void {
  const { hash } = window.location;

  if (!hash.startsWith('#/')) return;

  const [path, query] = hash.slice(1).split('?');
  const replace = (to: string) => window.history.replaceState(null, '', to);

  if (path === RESET_PATH || path === '/redefinir') {
    const token = query ? new URLSearchParams(query).get('token') : null;

    replace(token ? `${RESET_PATH}#token=${encodeURIComponent(token)}` : RESET_PATH);

    return;
  }

  // Not a section, and never was one: the opening questions are reached by
  // being new, not by navigating, so the table has no entry to look up.
  if (path === ONBOARDING) {
    replace(ONBOARDING);

    return;
  }

  const route = routeFromPath(path ?? '');

  replace(pathFor(route.section, route.mode, route.target, route.detail));
}

export function routeFromPath(path: string): Route {
  const [id, mode, block] = path.replace(/^\/+/, '').split('/');
  const wanted = (id && RENAMED[id]) ?? id;
  const found = SECTIONS.find((section) => section.id === wanted);

  // A fresh object, never the shared constant. Two different addresses that
  // both fall back here -- `/` and `/login`, say -- would otherwise hand the
  // router the identical object twice, React would see no state change by
  // `Object.is`, and the screen would not follow the address. Which is exactly
  // what happened: the front page's "sign in" button changed the URL and
  // nothing else.
  if (!found) return { ...DEFAULT_ROUTE };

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
