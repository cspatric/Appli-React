/**
 * The shell: a sidebar, five sections, and whatever the current route draws.
 *
 * Routing is the URL hash rather than a router library. There are five
 * destinations and one of them has an edit page; a hash gives back the two
 * things that actually matter — a link somebody can send, and a back button
 * that works, including the one out of a form.
 */
import { useCallback, useEffect, useState } from 'react';

import { ApiError, api, type Plan, type ProfileOverview, type ResumeSummary } from './api/client';
import { AboutMe } from './components/AboutMe';
import { Crumbs } from './components/Crumbs';
import { PageAside, type AsideStep } from './components/PageAside';
import { Account } from './components/Account';
import { Generate } from './components/Generate';
import { InstallBanner } from './components/Install';
import { ProfileSectionDialog } from './components/ProfileSectionDialog';
import { Plans } from './components/Plans';
import { Refer } from './components/Refer';
import { Onboarding } from './components/Onboarding';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Roadmap } from './components/Roadmap';
import { ResetPassword, tokenFromHash } from './components/ResetPassword';
import { SignInGate } from './components/SignInGate';
import { useCheckout } from './hooks/useCheckout';
import { useCredits } from './hooks/useCredits';
import { useGeneration } from './hooks/useGeneration';
import { useInstall } from './hooks/useInstall';
import { useSession } from './hooks/useSession';
import type { EditableSection } from './api/client';
import { definitionFor, hashFor, routeFromHash, type Mode, type Section } from './sections';
import { I18nProvider, useT } from './i18n';

/**
 * The provider around everything, and the shell inside it.
 *
 * Two components rather than one because a component cannot read a context it
 * provides in the same render — and the shell reads it, for the page titles. It
 * also means every test that renders `<App />` gets the words, which is the
 * only place they could sensibly come from.
 */
//: What the roadmap is for, beside it. Three steps and the rule they enforce.
const ROADMAP_STEPS: AsideStep[] = [
  { title: 'roadmap.step.one', detail: 'roadmap.step.one.detail' },
  { title: 'roadmap.step.two', detail: 'roadmap.step.two.detail' },
  { title: 'roadmap.step.three', detail: 'roadmap.step.three.detail' },
];

//: Where the collapsed state is remembered.
const NAV_KEY = 'nav-collapsed';

export function App() {
  return (
    <I18nProvider>
      <Shell />
    </I18nProvider>
  );
}

function Shell() {
  const t = useT();
  const session = useSession();
  const [route, setRoute] = useState(() => routeFromHash(window.location.hash));
  const [profile, setProfile] = useState<ProfileOverview | null>(null);
  const [history, setHistory] = useState<ResumeSummary[]>([]);

  // Whether the navigation is narrowed to icons. Remembered per browser, which
  // is what it is: a preference about this screen, not a fact about the account.
  // A read that throws — a private window, site data blocked — is a wide
  // sidebar, which is the state everything is laid out for anyway.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(NAV_KEY) === 'yes';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(NAV_KEY, collapsed ? 'yes' : 'no');
    } catch {
      // Not remembering it is a smaller problem than not drawing the page.
    }
  }, [collapsed]);
  const install = useInstall();

  // Only means anything narrow, where the sidebar is a drawer over the page.
  const [menuOpen, setMenuOpen] = useState(false);

  //: Set by the sign-in screen when the session it opened was a *new* account.
  //: Deliberately not read from the session: see the comment where it is set.
  const [justRegistered, setJustRegistered] = useState(false);

  // The hash is the source of truth, so the back button and a pasted link both
  // land where they should.
  useEffect(() => {
    const follow = () => setRoute(routeFromHash(window.location.hash));
    window.addEventListener('hashchange', follow);

    return () => window.removeEventListener('hashchange', follow);
  }, []);

  const navigate = useCallback(
    (section: Section, mode: Mode = 'index', target?: EditableSection) => {
      window.location.hash = hashFor(section, mode, target);
      setRoute({ section, mode, target });
      // Going somewhere is what a drawer is opened for, so arriving closes it.
      setMenuOpen(false);
    },
    [],
  );

  const reloadProfile = useCallback(() => {
    // Re-read after a save: the server assigns ids to new records, and a draft
    // that keeps its `null` would create a duplicate on the next save instead of
    // updating what it just wrote.
    void api
      .profile('pt')
      .then(setProfile)
      .catch(() => undefined);
  }, []);

  const refreshHistory = useCallback(() => {
    void api
      .history()
      .then((listing) => setHistory(listing.resumes))
      .catch(() => undefined);
  }, []);

  // Signing in is no longer optional: a password account needs no provider
  // configured, so there is no deployment where the application opens itself.
  const signedInNow = session.authenticated;
  const credits = useCredits(signedInNow);

  // A finished generation spent a credit, or a failed one gave it back. Either
  // way the number in the sidebar is stale until this runs.
  const afterGeneration = useCallback(() => {
    refreshHistory();
    credits.refresh();
  }, [refreshHistory, credits]);

  const generation = useGeneration(afterGeneration);
  const [chosenPlan, setChosenPlan] = useState<Plan | null>(null);
  const checkout = useCheckout(credits.refresh);
  const { open } = generation;
  const signedIn = signedInNow;

  useEffect(() => {
    if (!signedIn) return;

    void api
      .profile('pt')
      .then(setProfile)
      .catch((failure: unknown) => {
        if (!(failure instanceof ApiError && failure.isUnauthenticated)) setProfile(null);
      });
    refreshHistory();
  }, [signedIn, refreshHistory]);

  // A skill the reading found missing goes on the roadmap, unlearned. That is
  // the honest place for it: the roadmap is a plan and is never given to the
  // generator, so adding one here cannot come back as a claim on a resume.
  const addToRoadmap = useCallback(
    async (skill: string) => {
      const current = profile?.roadmap ?? [];

      if (current.some((step) => step.skill.toLowerCase() === skill.toLowerCase())) return;

      await api.saveProfileSection(
        'roadmap',
        { roadmap: [...current, { skill, learned: false, note: 'da vaga' }] },
        'pt',
      );
      reloadProfile();
    },
    [profile, reloadProfile, t],
  );

  const openResume = useCallback(
    (id: number) => {
      void open(id);
      navigate('gerar');
    },
    [open, navigate],
  );

  if (session.loading) return <p className="loading">{t('common.loading')}</p>;

  // Before the gate, not behind it. Whoever followed this link cannot sign in —
  // that is why they asked for it — so a screen behind the door would be a door
  // they have no key to. Checked on the raw hash rather than through `route`,
  // because the section table has no entry for it and should not: it is not a
  // destination anybody navigates to, it is where one email lands.
  if (window.location.hash.startsWith('#/redefinir')) {
    return (
      <ResetPassword token={tokenFromHash(window.location.hash)} onDone={session.refresh} />
    );
  }

  if (!signedIn) {
    return (
      <SignInGate
        providers={session.providers}
        onSignedIn={(created) => {
          // Only a brand new account meets the opening questions. This used to
          // key off `session.needsOnboarding`, and that was wrong in the way
          // that matters: the flag stays true for an account that skipped the
          // questions or predates them, so every sign-in walked back into the
          // form somebody had already declined. Signing up is an event; the
          // flag is a state, and the event is what this screen is about.
          if (created) setJustRegistered(true);
          void session.refresh();
        }}
      />
    );
  }

  // Before the shell, not inside it: an account that has just been created has
  // nothing to navigate yet, and a wizard framed by a sidebar reads as a page
  // somebody wandered into rather than the way in.
  //
  // `#/onboarding` reaches it deliberately too, which is what lets somebody who
  // skipped pick the thread up later. The section table does not know that
  // hash, so it never appears in the navigation.
  if (justRegistered || window.location.hash === '#/onboarding') {
    return (
      <Onboarding
        onDone={() => {
          // The hash has to go first: refreshing while it still says
          // `#/onboarding` would land back here.
          if (window.location.hash === '#/onboarding') window.location.hash = '#/sobre-mim';
          setJustRegistered(false);
          void session.refresh();
          reloadProfile();
        }}
      />
    );
  }

  const { section, mode, target } = route;
  const definition = definitionFor(section);

  return (
    <div className={`shell${collapsed ? ' is-collapsed' : ''}`}>
      <Sidebar
        current={section}
        onNavigate={(next) => navigate(next)}
        ownerName={profile?.header.name ?? 'Perfil'}
        ownerRole={profile?.header.title ?? ''}
        install={install}
        collapsed={collapsed}
        onCollapse={() => setCollapsed(!collapsed)}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="main-column">
        <TopBar
          title={t(definition.title)}
          credits={credits.enabled ? (credits.balance ?? 0) : null}
          onBuy={() => navigate('planos')}
          signedInAs={session.authenticated ? session.email : null}
          onSignOut={() => void session.signOut()}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <main className="main">
          {/* A trail instead of a title and a blurb. The sidebar item is
              already lit; the sentence under the title said what it said.
              Sections that draw their own — "Sobre mim", where the person's
              name is the heading — are skipped here. */}
          {!definition.ownsHeading && (
            <>
              <h1 className="sr-only">{t(definition.title)}</h1>
              <Crumbs path={[t(definition.title)]} label={t('profile.crumb')} />
            </>
          )}

        {profile && !profile.compiler_available && (
          <p className="notice">{t('common.noLatex')}</p>
        )}

        {section === 'sobre-mim' && profile && (
          <>
            <AboutMe
              profile={profile}
              onEdit={(block) => navigate('sobre-mim', 'edit', block)}
            />

            {mode === 'edit' && target && target !== 'roadmap' && (
              // Keyed by block: opening a different one builds a fresh editor
              // rather than handing the new block the old block's draft.
              <ProfileSectionDialog
                key={target}
                target={target}
                profile={profile}
                language="pt"
                onSaved={reloadProfile}
                onClose={() => navigate('sobre-mim')}
              />
            )}
          </>
        )}
        {section === 'roadmap' && profile && (
          <>
            {/* The same shape as the generator: the page, and a column that
                says what it is for. The roadmap is the one screen whose whole
                point is a rule — a plan is not a claim — and a rule is worth
                a column rather than a sentence somebody scrolls past. */}
            <div className="page-split">
              <div className="grid page-main">
                <Roadmap
                  steps={profile.roadmap ?? []}
                  onEdit={() => navigate('roadmap', 'edit', 'roadmap')}
                />
              </div>

              <PageAside
                title="roadmap.how"
                steps={ROADMAP_STEPS}
                note="roadmap.aside.note"
              />
            </div>

            {mode === 'edit' && target === 'roadmap' && (
              <ProfileSectionDialog
                target="roadmap"
                profile={profile}
                language="pt"
                onSaved={reloadProfile}
                onClose={() => navigate('roadmap')}
              />
            )}
          </>
        )}
        {section === 'conta' && (
          <Account
            name={session.name ?? profile?.header.name ?? null}
            email={session.email}
            providers={session.providers}
            credits={credits}
            resumes={history.length}
          />
        )}
        {section === 'indicar' && <Refer />}
        {section === 'planos' && (
          <Plans
            credits={credits}
            flow={checkout}
            chosen={chosenPlan}
            onChoose={setChosenPlan}
            buyerName={session.name ?? profile?.header.name ?? ''}
            buyerEmail={session.email ?? ''}
          />
        )}

        {section === 'gerar' && (
          <Generate
            credits={credits}
            generation={generation}
            history={history}
            onOpenResume={openResume}
            compilerAvailable={profile?.compiler_available ?? false}
            linkImportAvailable={profile?.link_import_available ?? false}
            onAddToRoadmap={profile ? addToRoadmap : undefined}
            onBuy={() => navigate('planos')}
          />
        )}
        </main>

        <InstallBanner install={install} />
      </div>
    </div>
  );
}
