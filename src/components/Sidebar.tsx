/**
 * The navigation, who is signed in, and the offer to install.
 *
 * One component for two shapes. On a wide screen it is the fixed column it
 * always was. Narrow, it slides in over the page as a drawer — same markup,
 * moved by CSS — because the alternatives are worse: a second copy of the nav
 * as a tab bar means two lists to keep in step, and a nav that squeezes into
 * 60px of icons loses the labels that say what the sections are.
 *
 * `open` only means anything narrow; wide, the drawer rules do not apply and
 * the column is simply there.
 *
 * Signing out is not here: it sits next to the credit count in the top bar,
 * where it is visible on every screen and on every width. What is left at the
 * foot is who is signed in, which is also the way to the account.
 */
import { Wordmark } from './Wordmark';
import { useEffect, useRef } from 'react';

import type { Section } from '../sections';
import { NAVIGABLE } from '../sections';
import type { Install } from '../hooks/useInstall';
import { InstallOffer } from './Install';
import { useT } from '../i18n';
import { Avatar } from './Avatar';
import { ChevronsLeftIcon, LogoIcon } from './icons';

interface Props {
  current: Section;
  onNavigate: (section: Section) => void;
  ownerName: string;
  ownerRole: string;
  install: Install;
  /** Whether the drawer is showing. Ignored at desk width. */
  open: boolean;
  onClose: () => void;
  /** Narrowed to icons. Only meaningful at desk width — see `onCollapse`. */
  collapsed: boolean;
  /**
   * Narrows the column, or widens it again.
   *
   * Not offered on a phone: there the sidebar is a drawer that is either over
   * the page or not on screen at all, and a narrower version of something that
   * is not there is not a state anybody wants.
   */
  onCollapse: () => void;
}

export function Sidebar({
  current,
  onNavigate,
  ownerName,
  ownerRole,
  install,
  open,
  onClose,
  collapsed,
  onCollapse,
}: Props) {
  const t = useT();
  const panel = useRef<HTMLElement>(null);

  // Escape closes the drawer, the same key that closes the popup. Bound only
  // while it is open, so it never competes with anything else for the key.
  //
  // The page behind stops scrolling for the same reason it does under the
  // popup: a drawer over a page that slides away underneath it reads as two
  // things moving at once.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);

    // Opened from a button in the top bar, so the keyboard has to be brought
    // across; the CSS takes the closed drawer out of the tab order entirely,
    // which is what makes that necessary rather than merely polite.
    panel.current?.querySelector<HTMLElement>('.drawer-close')?.focus();

    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <>
      {/* Only ever visible narrow, and only while open: at desk width the rule
          that draws it is switched off entirely. */}
      <div className={`scrim${open ? ' shown' : ''}`} onClick={onClose} aria-hidden="true" />

      <aside className={`sidebar${open ? ' open' : ''}`} ref={panel}>
        <div className="brand">
          <span className="brand-mark">
            <LogoIcon />
          </span>
          <Wordmark className="nav-label" />
          <button type="button" className="icon drawer-close" aria-label={t('nav.closeMenu')} onClick={onClose}>
            ×
          </button>
        </div>

        <nav className="nav" aria-label={t('nav.sections')}>
          {NAVIGABLE.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              // What the walk points at. The nav item and not the page: the
              // page is what the person is reading while the step is open, and
              // a ring around the whole of it highlights nothing.
              data-tour={`nav-${id}`}
              onClick={() => onNavigate(id)}
              aria-current={current === id ? 'page' : undefined}
            >
              <Icon />
              {/* Kept in the DOM when the column is narrowed rather than
                  removed: clipped it is still read out and still searched for,
                  and a nav of six unlabelled glyphs is a nav nobody can use
                  with a screen reader. */}
              <span className="nav-label">{t(label)}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <InstallOffer install={install} />

          {/* Who is signed in is also the way to the account: it is the thing on
              screen that already means "me", so it is where somebody looks. */}
          <button
            type="button"
            className="owner-card"
            aria-current={current === 'account' ? 'page' : undefined}
            onClick={() => onNavigate('account')}
          >
            <Avatar name={ownerName} size={34} className="owner-photo" />
            <span className="owner-body">
              <span className="owner-name">{ownerName}</span>
              {/* The role, not the address. The email used to fill this line
                  whenever no title was set, which put somebody's personal
                  address permanently in the navigation. It is on the account
                  page, which is where somebody goes to look it up. */}
              <span className="faint">{ownerRole}</span>
            </span>
          </button>
          {/* Last, and below the account card, because it is the least of the
              three things at the foot: it changes how this column looks and
              nothing about where anybody is. */}
          <button type="button" className="collapse-toggle" onClick={onCollapse}>
            <ChevronsLeftIcon />
            <span className="nav-label">{t(collapsed ? 'nav.expand' : 'nav.collapse')}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
