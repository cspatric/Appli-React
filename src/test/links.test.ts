/**
 * The links on the profile page, which are strings somebody typed.
 *
 * Every field on that page is free text, and two of them become an `href`: a
 * project's link and the contact row. A `javascript:` URL in an `href` runs on
 * click, on this origin, with the session — and although the session cookie is
 * `HttpOnly`, so a script cannot read it, a script does not need to read it to
 * call the API *as* the person: change their password, close their account.
 *
 * The exposure is narrow, because the only writer of these fields is the
 * account's own owner. It is closed anyway: a profile shown to anybody else
 * turns a trick somebody plays on themselves into one played on a reader.
 */
import { describe, expect, it } from 'vitest';

import { hrefFor, safeHref } from '../profile';

describe('a URL from somebody’s own typing', () => {
  it('keeps a real address as it is', () => {
    expect(safeHref('https://example.dev/x')).toBe('https://example.dev/x');
    expect(safeHref('http://example.dev')).toBe('http://example.dev');
  });

  it('assumes https for a bare host, which is what people type', () => {
    expect(safeHref('example.dev')).toBe('https://example.dev');
    expect(safeHref('github.com/test')).toBe('https://github.com/test');
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
  ])('defuses %s by refusing to let it be the scheme', (hostile) => {
    const built = safeHref(hostile)!;

    // Prefixed rather than dropped: what somebody typed stays visible and
    // obviously broken, instead of a link that silently disappears.
    expect(built.startsWith('https://')).toBe(true);
    expect(built.toLowerCase().startsWith('javascript:')).toBe(false);
    expect(built.toLowerCase().startsWith('data:')).toBe(false);
  });

  it('strips the characters a browser would remove before parsing', () => {
    // `\tjavascript:` reaches the browser as `javascript:`, so a check that
    // does not strip first is a check that can be walked around.
    for (const sneaky of ['\tjavascript:alert(1)', '\njavascript:alert(1)', ' javascript:alert(1)']) {
      expect(safeHref(sneaky)!.toLowerCase().startsWith('javascript:')).toBe(false);
    }
  });

  it('answers null for nothing at all', () => {
    expect(safeHref('')).toBe(null);
    expect(safeHref('\t\n ')).toBe(null);
  });

  it('routes the contact fields through the same rule', () => {
    expect(hrefFor('website', 'javascript:alert(1)')!.startsWith('https://')).toBe(true);
    expect(hrefFor('github', 'github.com/test')).toBe('https://github.com/test');
    // These two are not http(s) and are not script schemes either.
    expect(hrefFor('email', 'a@b.com')).toBe('mailto:a@b.com');
    expect(hrefFor('phone', '+55 (31) 90000-0000')).toBe('tel:+5531900000000');
    // A field that is not a link is not turned into one.
    expect(hrefFor('name', 'Patrick')).toBe(null);
  });
});
