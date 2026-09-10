/**
 * Remembering the code somebody arrived with, until they finish signing up.
 *
 * The link is `/?ref=CODE`, and the moment it is read is not the moment it is
 * used: somebody lands on the front page, reads it, closes the tab, comes back
 * from a different link two days later and only then creates an account. The
 * code has to survive all of that and then be spent exactly once.
 *
 * **A cookie, not `sessionStorage`.** This started in `sessionStorage`, which
 * dies with the tab, and that threw away most of the referrals it was meant to
 * carry: reading a landing page and signing up are usually not the same visit.
 * A cookie survives the tab, and it does one more thing no storage API can: it
 * is sent to the server on its own. The Google sign-in leaves this origin
 * entirely and comes back through a redirect, so there is no JavaScript on the
 * way in to read a code out of storage and attach it to anything. The cookie is
 * simply there, on the callback request, which is what lets a referral survive
 * a sign-up that never touches the form on this page.
 *
 * **`SameSite=Lax`, for exactly that trip.** The session cookie makes the same
 * call for the same reason: `Strict` would be dropped on the cross-site
 * redirect back from the provider, which is the one moment it has to arrive.
 *
 * **Thirty days, and not forever.** A code with no expiry is a browser that
 * never forgets: an account created in March would still be attributed to a
 * link clicked in January, which is not somebody's referral. Thirty days is the
 * window the attribution is honest over.
 *
 * **The URL is cleaned immediately.** Left in the address bar, the code travels
 * into whatever the person shares next, and a link copied out of the bar would
 * attribute their friends to whoever invited *them*.
 *
 * Every access is wrapped: a browser with cookies blocked throws or silently
 * keeps nothing, and a page that will not load because it could not remember a
 * referral is a worse page than one that lost the referral.
 */

/** The cookie's name. The server reads this same one on the provider callback. */
const KEY = 'ref';

/** How long an attribution is honest for, in seconds. */
const WINDOW = 30 * 24 * 60 * 60;

/** What the server accepts, so nothing else is ever stored or sent. */
const CODE = /^[A-HJ-NP-Z2-9]{8}$/;

function clean(raw: string | null): string {
  const upper = (raw ?? '').trim().toUpperCase();

  return CODE.test(upper) ? upper : '';
}

function write(value: string, seconds: number): void {
  // `Secure` only where there is a scheme to be secure on: set on plain HTTP a
  // browser drops the cookie, and development is served over `http://localhost`.
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';

  try {
    document.cookie = `${KEY}=${value}; Path=/; Max-Age=${seconds}; SameSite=Lax${secure}`;
  } catch {
    // Cookies are off. The code is still in the URL for as long as this page
    // lives, so a sign-up that happens without a reload still carries it.
  }
}

function read(): string {
  try {
    // Split on the separator rather than matching the name loosely: a cookie
    // called `preferred` contains `ref` too, and a prefix match would read it.
    const found = document.cookie
      .split(';')
      .map((one) => one.trim())
      .find((one) => one.startsWith(`${KEY}=`));

    return found ? decodeURIComponent(found.slice(KEY.length + 1)) : '';
  } catch {
    return '';
  }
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

  write(found, WINDOW);

  // `replaceState` rather than assigning to the location: this must not be a
  // navigation, and it must not add an entry the back button walks into.
  const url = new URL(window.location.href);
  url.searchParams.delete(KEY);
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}

/** The code this browser arrived with, or empty. */
export function pendingReferral(): string {
  if (typeof window === 'undefined') return '';

  return clean(read());
}

/**
 * Spent. Called once an account exists, whether or not it was attributed.
 *
 * The server clears it too, on the paths where it is the one that spends it.
 * Both are `Max-Age=0` on the same name and path, so whichever runs first wins
 * and the second is a no-op.
 */
export function clearReferral(): void {
  if (typeof window === 'undefined') return;

  write('', 0);
}
