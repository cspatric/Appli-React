/**
 * The bar above everything: the way into the menu, where you are, the credit
 * count, and the way out.
 *
 * The balance lives here rather than only on the plans page because the moment
 * it matters is the moment somebody is about to spend one — and that moment
 * happens on a different screen. It is flanked by the two things a person wants
 * next to a number they are spending: buying more on one side, leaving on the
 * other.
 *
 * Narrow, this bar is the only navigation on screen, so it carries the button
 * that opens the drawer.
 *
 * It does not print the address anybody is signed in with. `signedInAs` is here
 * to decide whether there is a way *out* to offer, not to be shown: an email is
 * the one identifier on this page that names a person, and it sat in the chrome
 * of every screen, in every screenshot and every screen share.
 *
 * It used to carry a link to `/docs` as well. It does not any more: this row is
 * read by somebody using the application, and the API reference is for somebody
 * calling it — two different people, and only one of them is here. The document
 * is still served at `/docs`, `/redoc` and `/openapi.json` for the one who is
 * not.
 */
import { useI18n, LOCALES } from '../i18n';
import { useTheme } from '../hooks/useTheme';
import { AutoThemeIcon, CoinIcon, GlobeIcon, MenuIcon, MoonIcon, PlusIcon, SunIcon } from './icons';

interface Props {
  title: string;
  credits: number | null;
  onBuy: () => void;
  signedInAs: string | null;
  onSignOut: () => void;
  onOpenMenu: () => void;
}

export function TopBar({ title, credits, onBuy, signedInAs, onSignOut, onOpenMenu }: Props) {
  const { locale, set, t } = useI18n();
  const theme = useTheme();

  const themeIcon =
    theme.theme === 'light' ? <SunIcon /> : theme.theme === 'dark' ? <MoonIcon /> : <AutoThemeIcon />;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon menu-button" aria-label={t('nav.openMenu')} onClick={onOpenMenu}>
          <MenuIcon />
        </button>
        <span className="topbar-title">{title}</span>
      </div>

      <div className="topbar-right">
        {/* Three states, not a switch: `system` follows the machine, which is
            what somebody whose laptop goes dark at sunset actually wants. The
            icon says which of the three is on. */}
        <button
          type="button"
          className="icon theme-button"
          aria-label={t('common.theme.next', { current: t(`common.theme.${theme.theme}`) })}
          onClick={theme.cycle}
        >
          {themeIcon}
        </button>

        <label className="locale-picker">
          <GlobeIcon />
          <span className="sr-only">{t('common.language')}</span>
          <select
            value={locale}
            aria-label={t('common.language')}
            onChange={(event) => set(event.target.value as typeof locale)}
          >
            {LOCALES.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {credits !== null && (
          <span className="credit-group">
            {/* The plus and the count go to the same page. Two affordances for
                one destination, because they answer different thoughts: "I want
                more" and "how many do I have left". */}
            <button
              type="button"
              className="icon buy-more"
              aria-label={t('common.buyCredits')}
              onClick={onBuy}
            >
              <PlusIcon />
            </button>

            <button
              type="button"
              className={`topbar-credits${credits === 0 ? ' empty' : ''}`}
              onClick={onBuy}
              aria-label={t('common.creditsBuyMore', { count: credits })}
            >
              <CoinIcon />
              <b>{credits}</b>
              <span className="topbar-credits-word">
              {credits === 1 ? t('common.credit') : t('common.credits')}
            </span>
            </button>
          </span>
        )}

        {signedInAs && (
          <button type="button" className="ghost small" onClick={onSignOut}>
            {t('common.signOut')}
          </button>
        )}
      </div>
    </header>
  );
}
