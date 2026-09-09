/**
 * Remembering the code somebody arrived with, until they finish signing up.
 *
 * The link is `/?ref=CODE`, and the moment it is read is not the moment it is
 * used: somebody lands, reads the page, opens the sign-up form, maybe reloads,
 * maybe goes to Google and comes back. The code has to survive all of that and
 * then be spent exactly once.
 *
 * So it is stashed in `sessionStorage` and cleared as soon as an account exists.
 *
 * **`sessionStorage`, not `localStorage`.** It dies with the tab, which is the
 * behaviour that matches what this is: a fact about one visit. In
 * `localStorage`, a code read in January would still be attached to an account
 * created in March on the same laptop — which is not somebody's referral, it is
 * a browser that never forgot.
 *
 * **The URL is cleaned immediately.** Left in the address bar, the code travels
 * into whatever the person shares next, and a link copied out of the bar would
 * attribute their friends to whoever invited *them*.
 *
 * Every access is wrapped: a private window or a browser with site data blocked
 * throws on the read, and a page that will not load because it could not
 * remember a referral is a worse page than one that lost the referral.
 */

const KEY = 'ref';

/** What the server accepts, so nothing else is ever stored or sent. */
const CODE = /^[A-HJ-NP-Z2-9]{8}$/;

function clean(raw: string | null): string {
  const upper = (raw ?? '').trim().toUpperCase();

  return CODE.test(upper) ? upper : '';
}

/**
 * Read `?ref=` if it is there, keep it, and take it out of the address bar.
 *
 * Called once on boot. Returns nothing: what matters is the side effect, and a
 * caller that wanted the code would be reading it at the wrong time anyway.
 */
export function captureReferral(): void {
  if (typeof window === 'undefined') return;

  const found = clean(new URLSearchParams(window.location.search).get(KEY));

  if (!found) return;

  try {
    window.sessionStorage.setItem(KEY, found);
  } catch {
    // No storage. The code is still in the URL for as long as this page lives,
    // so a sign-up that happens without a reload still carries it.
  }

  // `replaceState` rather than assigning to the location: this must not be a
  // navigation, and it must not add an entry the back button walks into.
  const url = new URL(window.location.href);
  url.searchParams.delete(KEY);
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

/** The code this visit arrived with, or empty. */
export function pendingReferral(): string {
  if (typeof window === 'undefined') return '';

  try {
    return clean(window.sessionStorage.getItem(KEY));
  } catch {
    return '';
  }
}

/** Spent. Called once an account exists, whether or not it was attributed. */
export function clearReferral(): void {
  if (typeof window === 'undefined') return;

  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear, because nothing could be stored.
  }
}
