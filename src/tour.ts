/**
 * The guided walk through the application, and what is remembered about it.
 *
 * Two different things are remembered here, in two different places, because
 * they are two different kinds of fact.
 *
 * **Whether the walk has been taken lives in `localStorage`.** It is a fact
 * about a browser, not about a visit: somebody who has been shown around
 * should not be shown around again tomorrow. Per browser and not per account,
 * exactly like the collapsed sidebar — the second person to sign in on a
 * shared laptop meets an application nobody explained, and the answer to that
 * is the floating button that reopens the walk, not a flag on the server and
 * a migration to carry it.
 *
 * **Whether the flyer has been shown lives in `sessionStorage`.** That one *is*
 * a fact about a visit: the ask is one advert per entry into the application,
 * and `localStorage` would make it one advert ever while a plain variable would
 * make it one per page load, which on a single-page application is the same as
 * one per hard refresh — neither is what was asked for.
 *
 * Every access is wrapped. A private window throws on the read, and the answer
 * to a browser that cannot remember is to show the walk, not to fail to draw
 * the page.
 *
 * The steps are a table rather than markup so that the order, the destination
 * and the thing being pointed at are all one line each, and adding a stop is
 * adding a line. `anchor` is queried against the live document — see `Tour` —
 * so a step whose target has not rendered yet simply waits for it, and one
 * whose target never arrives degrades to a card in the middle of the screen
 * rather than to a broken step.
 */
import type { Section } from './sections';

const TAKEN = 'tour-taken';
const FLYER = 'flyer-shown';

export interface TourStep {
  /** Where the walk stands while this step is read. Omitted for the welcome. */
  section?: Section;
  /** What the ring is drawn around. A selector, resolved when the step opens. */
  anchor?: string;
  /** Tried when `anchor` is not on screen — a page that has not loaded yet. */
  fallback?: string;
  title: string;
  body: string;
}

export const STEPS: TourStep[] = [
  // No section: the welcome does not move anybody yet. It is also where the
  // language is chosen, because every word after it is in that language and
  // a tour read in the wrong one teaches nothing.
  { title: 'tour.welcome.title', body: 'tour.welcome.body' },
  {
    section: 'profile',
    anchor: '[data-tour="nav-profile"]',
    title: 'tour.profile.title',
    body: 'tour.profile.body',
  },
  {
    // The picker, and only the picker: this step shows how a resume is started
    // and deliberately does not start one. Nothing here spends a credit.
    section: 'generate',
    anchor: '[data-tour="templates"]',
    fallback: '[data-tour="nav-generate"]',
    title: 'tour.generate.title',
    body: 'tour.generate.body',
  },
  {
    section: 'roadmap',
    anchor: '[data-tour="nav-roadmap"]',
    title: 'tour.roadmap.title',
    body: 'tour.roadmap.body',
  },
  {
    // The credit count rather than the sidebar: plans are not in the sidebar,
    // and the number in the bar is the thing somebody is looking at when
    // buying more starts to matter.
    section: 'plans',
    anchor: '[data-tour="credits"]',
    title: 'tour.plans.title',
    body: 'tour.plans.body',
  },
];

export function tourTaken(): boolean {
  try {
    return window.localStorage.getItem(TAKEN) === 'yes';
  } catch {
    // A browser that cannot remember shows the walk. Annoying beats invisible:
    // the alternative hides the only explanation of the application there is.
    return false;
  }
}

/** Taken means finished *or* skipped: both are an answer, and both are final. */
export function markTourTaken(): void {
  try {
    window.localStorage.setItem(TAKEN, 'yes');
  } catch {
    // Not remembered, so it will be offered again. The floating button is
    // there either way, which is what makes that survivable.
  }
}

export function flyerShown(): boolean {
  try {
    return window.sessionStorage.getItem(FLYER) === 'yes';
  } catch {
    // Cannot tell, so do not advertise. An advert that cannot count itself is
    // the one that shows up twice.
    return true;
  }
}

export function markFlyerShown(): void {
  try {
    window.sessionStorage.setItem(FLYER, 'yes');
  } catch {
    // See `flyerShown`: without storage nothing is shown, so nothing to mark.
  }
}
