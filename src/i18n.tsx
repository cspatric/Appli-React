/**
 * Three languages, one dictionary, no library.
 *
 * The whole need here is: look a key up in a table, interpolate a couple of
 * values, remember what was chosen. That is thirty lines. A framework would
 * bring a loader, a plural engine and a build step to do the same thing, and
 * the interesting decisions would still be ours.
 *
 * **Keys are flat and dotted**, grouped by where they are read rather than by
 * what they mean: `generate.*` is the generator's screen, `account.*` is the
 * account page. A key names its place, so a string with no home is obvious.
 *
 * **The UI language and the resume language are two different things**, and
 * they are on purpose. Somebody reading the interface in Portuguese may well be
 * applying to a vacancy in English; the resume's language is chosen on the form
 * that generates it, and this only sets its initial value.
 *
 * **A missing translation falls back to Portuguese and then to the key.** Not
 * to an empty string: a screen with a hole in it says nothing about what the
 * hole was, and `generate.submit` on a button at least tells whoever is looking
 * where to go and fix it.
 */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { KEY, LOCALES, TABLES, type Locale } from './dictionary';
// Imported for its side effect, and imported *here* on purpose: anything that
// translates goes through this module, so this is the one place that can
// promise the words are loaded — including in a test that renders a single
// component without the application around it.
import './strings';
// The front page's words, in a file of their own: they change when the pitch
// does, which is far more often and by different people than the rest.
import './landing-strings';

export { LOCALES, type Locale };

export type Translate = (key: string, vars?: Record<string, string | number>) => string;

interface Bundle {
  locale: Locale;
  t: Translate;
  set: (locale: Locale) => void;
}

const Context = createContext<Bundle | null>(null);

/** The three, for checking a tag against. */
const SPOKEN = new Set<string>(['pt', 'en', 'es']);

/**
 * Where the browser thinks it is, from the time zone.
 *
 * A last resort, used only when the language list said nothing useful. It is
 * the one location signal available without asking permission for it, and it
 * costs nothing: `America/Sao_Paulo` on a browser set to French is somebody in
 * Brazil, and Portuguese is a better guess for them than the default.
 *
 * Region, never certainty. Somebody in Madrid reading in English has said so
 * in their language list, and that is checked first.
 */
function whereabouts(): Locale | null {
  let zone = '';

  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return null;
  }

  if (zone.startsWith('America/')) {
    // The two Portuguese-speaking zones in the Americas are Brazil's, and
    // Brazil has several. Everything else on this side is Spanish, except
    // North America, which has no business being guessed at from a zone.
    if (/Sao_Paulo|Bahia|Fortaleza|Recife|Belem|Manaus|Cuiaba|Campo_Grande|Porto_Velho|Rio_Branco|Boa_Vista|Santarem|Maceio|Araguaina|Noronha|Eirunepe/.test(zone)) {
      return 'pt';
    }

    if (/New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Detroit|Indiana|Kentucky/.test(zone)) {
      return 'en';
    }

    return 'es';
  }

  if (zone === 'Atlantic/Azores' || zone === 'Atlantic/Madeira' || zone === 'Europe/Lisbon') return 'pt';
  if (zone === 'Europe/Madrid' || zone === 'Atlantic/Canary' || zone === 'Africa/Ceuta') return 'es';
  if (zone.startsWith('Africa/') && /Luanda|Maputo|Bissau|Sao_Tome|Praia/.test(zone)) return 'pt';

  return null;
}

/**
 * Which language this visitor gets, before they have said.
 *
 * In order, and the order is the point.
 *
 * 1. What they chose here before. An explicit choice outranks every guess, and
 *    keeps outranking it on the next visit.
 * 2. Their browser's language list, **in their order**. It used to read only
 *    `navigator.language`, which is the first entry — so somebody whose list
 *    is `[fr, es, en]` got Portuguese, the fallback, while their second choice
 *    sat there unread.
 * 3. Where the browser thinks it is. See `whereabouts`.
 * 4. Portuguese, which is what this was written in.
 */
function chosen(): Locale {
  try {
    const found = window.localStorage.getItem(KEY);
    if (found === 'pt' || found === 'en' || found === 'es') return found;
  } catch {
    // Nothing remembered is not an error; the browser's own language answers.
  }

  const listed = window.navigator?.languages?.length
    ? window.navigator.languages
    : [window.navigator?.language ?? ''];

  for (const tag of listed) {
    const spoken = tag.slice(0, 2).toLowerCase();

    if (SPOKEN.has(spoken)) return spoken as Locale;
  }

  return whereabouts() ?? 'pt';
}

function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const template = TABLES[locale][key] ?? TABLES.pt[key] ?? key;

  return vars
    ? Object.entries(vars).reduce(
        (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
        template,
      )
    : template;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(chosen);

  useEffect(() => {
    window.document.documentElement.lang = locale;

    try {
      window.localStorage.setItem(KEY, locale);
    } catch {
      // A remembered language is a convenience, not a requirement.
    }
  }, [locale]);

  const bundle = useMemo<Bundle>(
    () => ({
      locale,
      set: setLocale,
      t: (key, vars) => translate(locale, key, vars),
    }),
    [locale],
  );

  return <Context.Provider value={bundle}>{children}</Context.Provider>;
}

export function useI18n(): Bundle {
  const bundle = useContext(Context);

  // Outside the provider it answers anyway, in whatever language the browser
  // asked for and with a `set` that goes nowhere. That is not papering over a
  // mistake: the provider lives in `App`, so anything rendered under the
  // application has one, and what does not is a component being examined on
  // its own — a test, a story. Throwing there would make a component
  // untestable in isolation to protect against a case that cannot happen in
  // the application.
  return bundle ?? standalone();
}

function standalone(): Bundle {
  // Built fresh rather than cached: a cached one would hold the language the
  // first isolated render happened to see, which is exactly the sort of state
  // that makes one test depend on another having run first.
  const locale = chosen();

  return { locale, set: () => undefined, t: (key, vars) => translate(locale, key, vars) };
}

/** The common case: just the function. */
export function useT(): Translate {
  return useI18n().t;
}

/** Pluralisation, such as it needs to be for three Latin languages. */
export function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

export const useLocale = (): Locale => useI18n().locale;
