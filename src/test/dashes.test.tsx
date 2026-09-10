/**
 * No em dash anywhere a reader can see one.
 *
 * Asked for, and worth a test rather than a careful afternoon: the next person
 * to write a sentence here will reach for one, and a dash that slipped back in
 * is invisible in review. The dictionary is the whole surface — every word on
 * every screen comes out of it — so checking the three tables checks the
 * application.
 */
import { describe, expect, it } from 'vitest';

import { TABLES } from '../dictionary';
import '../i18n';

const DASHES = /[—–]/;

describe('the words this application says', () => {
  it.each(['pt', 'en', 'es'] as const)('carry no dash in %s', (locale) => {
    const offending = Object.entries(TABLES[locale])
      .filter(([, text]) => DASHES.test(text))
      .map(([key, text]) => `${key}: ${text}`);

    expect(offending).toEqual([]);
  });

  it('and all three tables say the same things', () => {
    // Not about dashes, and it belongs here anyway: a key rewritten in one
    // language and forgotten in another is how a sentence silently falls back
    // to Portuguese on an English page.
    const keys = (locale: 'pt' | 'en' | 'es') => Object.keys(TABLES[locale]).sort();

    expect(keys('en')).toEqual(keys('pt'));
    expect(keys('es')).toEqual(keys('pt'));
  });
});
