/**
 * The menu behind the top bar: language, theme, help, and the way out.
 *
 * It replaced four separate controls in a row — a theme button, a language
 * `<select>`, and a "Sair" — which is four things competing for the corner of
 * every screen when three of them are touched about twice a year. They are the
 * same four things; what changed is that only one of them is on screen at rest.
 *
 * **The options are shown, not cycled.** The theme button used to step
 * light → dark → system, which is fine for a single control and wrong in a
 * menu: a menu that hides which states exist is a menu you have to click three
 * times to read. Each of the three is a row, and the one that is on carries a
 * tick.
 *
 * **It is a real menu, so it behaves like one.** `role="menu"` with
 * `menuitemradio` for the two groups, arrow keys between the rows, Escape to
 * close, focus back on the trigger afterwards, and a click anywhere else closes
 * it. A `div` that merely looks like this is the thing keyboards get stuck in.
 *
 * **Same menu on a phone.** The bar is the only chrome there and has less room
 * than anywhere else, so the consolidation is worth more, not less. What
 * changes is CSS: the panel is pinned to the right edge and capped so it cannot
 * push the page sideways.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { LOCALES, useI18n, type Locale } from '../i18n';
import { useTheme, type Theme } from '../hooks/useTheme';
import {
  AutoThemeIcon,
  CheckIcon,
  GearIcon,
  GlobeIcon,
  HelpIcon,
  MoonIcon,
  SignOutIcon,
  SunIcon,
} from './icons';

interface Props {
  /** Null when nobody is signed in: then there is no way out to offer. */
  signedInAs: string | null;
  onSignOut: () => void;
  onHelp: () => void;
}

const THEMES: Array<{ value: Theme; label: string; Icon: () => React.ReactElement }> = [
  { value: 'light', label: 'common.theme.light', Icon: SunIcon },
  { value: 'dark', label: 'common.theme.dark', Icon: MoonIcon },
  { value: 'system', label: 'common.theme.system', Icon: AutoThemeIcon },
];

export function UserMenu({ signedInAs, onSignOut, onHelp }: Props) {
  const { locale, set: setLocale, t } = useI18n();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const close = useCallback(
    (returnFocus = true) => {
      setOpen(false);
      if (returnFocus) trigger.current?.focus();
    },
    [],
  );

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();

        return;
      }

      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

      // The rows, in the order they are drawn. Read fresh each time: which rows
      // exist depends on whether anybody is signed in.
      const rows = [...(panel.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])];
      const at = rows.indexOf(document.activeElement as HTMLElement);
      const next = event.key === 'ArrowDown' ? at + 1 : at - 1;

      event.preventDefault();
      rows[(next + rows.length) % rows.length]?.focus();
    };

    // `pointerdown`, not `click`: a click that lands on a control outside should
    // close this *and* do its own job, and waiting for `click` means the menu is
    // still over the thing being pressed.
    const onOutside = (event: PointerEvent) => {
      const target = event.target as Node;

      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) close(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onOutside);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onOutside);
    };
  }, [open, close]);

  // Opening puts the keyboard on the first row. Without it Tab walks out of the
  // menu into the page behind, which is the page the menu is drawn over.
  useEffect(() => {
    if (!open) return;

    panel.current?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
  }, [open]);

  return (
    <div className="usermenu">
      <button
        ref={trigger}
        type="button"
        className="icon usermenu-trigger"
        aria-label={t('menu.open')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <GearIcon />
      </button>

      {open && (
        <div className="usermenu-panel" role="menu" aria-label={t('menu.open')} ref={panel}>
          <p className="usermenu-heading" id="usermenu-theme">{t('common.theme')}</p>
          <div role="group" aria-labelledby="usermenu-theme">
            {THEMES.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={theme.theme === value}
                className="usermenu-item"
                onClick={() => theme.set(value)}
              >
                <Icon />
                <span>{t(label)}</span>
                {theme.theme === value && <CheckIcon />}
              </button>
            ))}
          </div>

          <p className="usermenu-heading" id="usermenu-language">{t('common.language')}</p>
          <div role="group" aria-labelledby="usermenu-language">
            {LOCALES.map((option) => (
              <button
                key={option.code}
                type="button"
                role="menuitemradio"
                aria-checked={locale === option.code}
                className="usermenu-item"
                onClick={() => setLocale(option.code as Locale)}
              >
                <GlobeIcon />
                <span>{option.label}</span>
                {locale === option.code && <CheckIcon />}
              </button>
            ))}
          </div>

          <hr className="usermenu-rule" />

          {/* Help closes the menu: what it opens is a dialog over the page, and
              two layers stacked over each other is one too many. */}
          <button
            type="button"
            role="menuitem"
            className="usermenu-item"
            onClick={() => {
              close(false);
              onHelp();
            }}
          >
            <HelpIcon />
            <span>{t('menu.help')}</span>
          </button>

          {signedInAs && (
            <button
              type="button"
              role="menuitem"
              className="usermenu-item is-out"
              onClick={() => {
                close(false);
                onSignOut();
              }}
            >
              <SignOutIcon />
              <span>{t('common.signOut')}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
