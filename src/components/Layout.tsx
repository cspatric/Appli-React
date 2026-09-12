/**
 * The frame every signed-in screen is drawn inside: the navigation, the bar
 * above the page, and the page.
 *
 * This is a parent with the pages as its children, and that is the point of it
 * existing at all. It used to be inlined in `App.tsx`, which meant the shell
 * and the routing table were the same component: the sidebar's collapsed state,
 * the drawer, the install banner and the help popup all sat in the same
 * function that decided which section to render. Two jobs, one place, and no
 * way to reason about either without the other.
 *
 * Split, the division is the obvious one. Everything here is *chrome* — it is
 * the same on every screen, it survives navigation, and none of it knows which
 * section is showing beyond the word in the bar and the item that is lit. The
 * children are the page, and they are handed in already chosen.
 *
 * That the chrome survives navigation is not only tidiness, it is what stops
 * the flicker: the sidebar and the top bar are never unmounted, so moving
 * between sections cannot rebuild them, cannot re-measure them, and cannot make
 * them jump. The only thing that is replaced is the page, and it is replaced
 * under a fade — see the key on `<main>`.
 */
import { useEffect, useState, type ReactNode } from 'react';

import type { Section } from '../sections';
import { HelpDialog } from './HelpDialog';
import { useNewVersion } from '../hooks/useNewVersion';
import { useT } from '../i18n';
import { InstallBanner } from './Install';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { useInstall } from '../hooks/useInstall';

//: Where the collapsed state is remembered.
const NAV_KEY = 'nav-collapsed';

interface Props {
  /** Which navigation item is lit, and the key the page fade is played on. */
  section: Section;
  /** Already translated: this component does not know the section table. */
  title: string;
  ownerName: string;
  ownerRole: string;
  /** `null` where this deployment does not meter anything. */
  credits: number | null;
  onBuy: () => void;
  signedInAs: string | null;
  onSignOut: () => void;
  onNavigate: (section: Section) => void;
  children: ReactNode;
}

export function Layout({
  section,
  title,
  ownerName,
  ownerRole,
  credits,
  onBuy,
  signedInAs,
  onSignOut,
  onNavigate,
  children,
}: Props) {
  // Whether the navigation is narrowed to icons. Remembered per browser, which
  // is what it is: a preference about this screen, not a fact about the
  // account. A read that throws — a private window, site data blocked — is a
  // wide sidebar, which is the state everything is laid out for anyway.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(NAV_KEY) === 'yes';
    } catch {
      return false;
    }
  });

  // Only means anything narrow, where the sidebar is a drawer over the page.
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useT();
  const [helping, setHelping] = useState(false);
  const install = useInstall();
  //: A deploy happened while this tab was open. See `useNewVersion`.
  const stale = useNewVersion();

  useEffect(() => {
    try {
      window.localStorage.setItem(NAV_KEY, collapsed ? 'yes' : 'no');
    } catch {
      // Not remembering it is a smaller problem than not drawing the page.
    }
  }, [collapsed]);

  // Going somewhere is what a drawer is opened for, so arriving closes it.
  useEffect(() => setMenuOpen(false), [section]);

  return (
    <div className={`shell${collapsed ? ' is-collapsed' : ''}`}>
      <Sidebar
        current={section}
        onNavigate={onNavigate}
        ownerName={ownerName}
        ownerRole={ownerRole}
        install={install}
        collapsed={collapsed}
        onCollapse={() => setCollapsed(!collapsed)}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="main-column">
        <TopBar
          title={title}
          credits={credits}
          onBuy={onBuy}
          signedInAs={signedInAs}
          onSignOut={onSignOut}
          onOpenMenu={() => setMenuOpen(true)}
          onHelp={() => setHelping(true)}
        />

        {/* Keyed by section, so moving between them builds a new element and
            the fade in `.main` plays again. Keyed by the section alone and not
            by the mode: opening the editor over "Sobre mim" is a dialog on the
            page somebody is already looking at, and fading the page under it
            would make it read as a navigation it is not. */}
        <main className="main" key={section}>
          {children}
        </main>

        {/* Above the install banner, because it is the more urgent of the two
            and because somebody who ignores it goes on using a page that no
            longer matches the one being deployed. Not a reload of its own:
            they may be halfway through pasting a vacancy. */}
        {stale && (
          <div className="new-version" role="status">
            <span>{t('common.newVersion')}</span>
            <button type="button" className="button primary small" onClick={() => window.location.reload()}>
              {t('common.reload')}
            </button>
          </div>
        )}

        <InstallBanner install={install} />
      </div>

      {helping && <HelpDialog onClose={() => setHelping(false)} />}
    </div>
  );
}
