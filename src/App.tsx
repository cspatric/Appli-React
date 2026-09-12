/**
 * The shell: a sidebar, five sections, and whatever the current route draws.
 *
 * Routing is the URL hash rather than a router library. There are five
 * destinations and one of them has an edit page; a hash gives back the two
 * things that actually matter — a link somebody can send, and a back button
 * that works, including the one out of a form.
 */
import { Suspense, lazy, useCallback, useEffect, useState, useRef } from 'react';

import { ApiError, api, type ProfileOverview, type ResumeSummary } from './api/client';
import { Crumbs } from './components/Crumbs';
import { PageAside, type AsideStep } from './components/PageAside';
import { AboutMe } from './components/AboutMe';
import { ProfileSectionDialog } from './components/ProfileSectionDialog';
import { Refer } from './components/Refer';
import { Landing } from './components/Landing';
import { Layout } from './components/Layout';
import { Loading } from './components/Loading';
import { ResetPassword, isResetPath, tokenFromHash } from './components/ResetPassword';
import { SignInGate } from './components/SignInGate';
import { useCheckout } from './hooks/useCheckout';
import { useCredits } from './hooks/useCredits';
import { useGeneration } from './hooks/useGeneration';
import { useSession } from './hooks/useSession';
import type { EditableSection } from './api/client';
import {
  LANDING,
  REGISTER,
  SIGN_IN,
  definitionFor,
  go,
  migrateLegacyAddress,
  pathFor,
  routeFromPath,
  type Mode,
  type Section,
} from './sections';
import { I18nProvider, useT } from './i18n';
import { flyerShown, markFlyerShown, markTourTaken, tourTaken } from './tour';
import { Tour, TourLauncher } from './components/Tour';

/**
 * The provider around everything, and the shell inside it.
 *
 * Two components rather than one because a component cannot read a context it
 * provides in the same render — and the shell reads it, for the page titles. It
 * also means every test that renders `<App />` gets the words, which is the
 * only place they could sensibly come from.
 */

/*
 * The screens behind the sign-in, fetched when somebody reaches one.
 *
 * The front page is the first thing a stranger downloads and most of them will
 * never see anything else -- so it should not arrive carrying the résumé
 * editor, the checkout and the profile forms. Deferred, the first download is
 * the page they are actually looking at.
 *
 * Not the shell itself: the sidebar and the top bar are the frame around every
 * one of these, and splitting the frame would show somebody who *is* signed in
 * a blank page while it loads. What is split is what goes inside it.
 *
 * And not the profile either, nor the editor that opens over it. It is the
 * page a signed-in visitor lands on, so deferring it trades their first paint
 * for eighteen kilobytes of somebody else's -- and a lazy dialog under one
 * shared boundary blanks the page behind it while it arrives, which is worse
 * to look at than the download it saved.
 */
const Account = lazy(() => import('./components/Account').then((module) => ({ default: module.Account })));
const Generate = lazy(() => import('./components/Generate').then((module) => ({ default: module.Generate })));
const Plans = lazy(() => import('./components/Plans').then((module) => ({ default: module.Plans })));
const Roadmap = lazy(() => import('./components/Roadmap').then((module) => ({ default: module.Roadmap })));
const Onboarding = lazy(() => import('./components/Onboarding').then((module) => ({ default: module.Onboarding })));
const ReferralFlyer = lazy(() => import('./components/ReferralFlyer').then((module) => ({ default: module.ReferralFlyer })));

/** What fills the frame while one of them is on its way. */
function Pending() {
  return <div className="page-skeleton" aria-hidden="true" />;
}

//: What the roadmap is for, beside it. Three steps and the rule they enforce.
const ROADMAP_STEPS: AsideStep[] = [
  { title: 'roadmap.step.one', detail: 'roadmap.step.one.detail' },
  { title: 'roadmap.step.two', detail: 'roadmap.step.two.detail' },
  { title: 'roadmap.step.three', detail: 'roadmap.step.three.detail' },
];

/**
 * Whether a profile can back a résumé at all — the browser's copy of the rule in
 * `app/domain/readiness.py`.
 *
 * Empty means empty, not thin: one job is a résumé, and so is a first job with
 * only a degree behind it. Skills count on their own, because somebody who has
 * listed what they work with has said something true.
 */
function hasMaterial(profile: ProfileOverview): boolean {
  return Boolean(
    profile.experience?.length
    || profile.education?.length
    || profile.courses?.length
    || profile.certificates?.length
    || profile.projects?.length
    || Object.keys(profile.skills ?? {}).length,
  );
}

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
  const [route, setRoute] = useState(() => {
    // Before the first read of the address, and only ever a no-op after the
    // first time: an old `/#/planos` link is rewritten to `/plans` in place, so
    // everything below this line only ever sees a current address. Safe in an
    // initialiser — it touches history and nothing in React.
    migrateLegacyAddress();

    return routeFromPath(window.location.pathname);
  });
  const [profile, setProfile] = useState<ProfileOverview | null>(null);
  const [history, setHistory] = useState<ResumeSummary[]>([]);

  //: Set by the sign-in screen when the session it opened was a *new* account.
  //: Deliberately not read from the session: see the comment where it is set.
  const [justRegistered, setJustRegistered] = useState(false);

  //: The walk around the application, and the advert that follows it. Both
  //: start closed and are opened by the effect below, never by first render:
  //: what decides them is remembered per browser and per visit, and reading
  //: storage in a state initialiser makes that decision before it is known
  //: whether anybody is signed in.
  const [touring, setTouring] = useState(false);
  const [flyer, setFlyer] = useState(false);

  // The hash is the source of truth, so the back button and a pasted link both
  // land where they should.
  useEffect(() => {
    // `popstate` for the back and forward buttons, and for `go`, which
    // dispatches one by hand so a click and a back button arrive the same way.
    const follow = () => setRoute(routeFromPath(window.location.pathname));
    window.addEventListener('popstate', follow);

    return () => window.removeEventListener('popstate', follow);
  }, []);

  const navigate = useCallback(
    (section: Section, mode: Mode = 'index', target?: EditableSection, detail?: string) => {
      go(pathFor(section, mode, target, detail));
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
  const { reset: resetGeneration } = generation;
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

  /*
   * Whichever of the two layers is owed: the walk on a first visit, the flyer
   * on every one after it.
   *
   * Never both. They are stacked over the same page and the walk is the more
   * useful of the two, so a first visit ends with the application explained
   * and no advert — and the advert is marked shown so the *next* visit is the
   * first one that gets it, which is what "after that, every time" means.
   *
   * Remembered in the browser rather than on the account: this is a browser's
   * memory of a browser's experience, exactly like the collapsed sidebar, and
   * putting it on the server would mean a migration to store the fact that
   * somebody watched a slideshow.
   */
  useEffect(() => {
    if (!signedIn || justRegistered) return;

    if (!tourTaken()) {
      setTouring(true);
      markFlyerShown();

      return;
    }

    if (!flyerShown()) {
      markFlyerShown();
      setFlyer(true);
    }
  }, [signedIn, justRegistered]);

  const endTour = useCallback(() => {
    markTourTaken();
    setTouring(false);
  }, []);

  //: Going somewhere, the way the sidebar goes there. Shared with the walk so
  //: that its generator step lands on the layout picker and not on whatever
  //: résumé was last left open — see `onNavigate` on the layout.
  const visit = useCallback(
    (next: Section) => {
      if (next === 'generate') generation.reset();
      navigate(next);
    },
    [generation, navigate],
  );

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

  //: Opening one is a navigation, and the effects below do the loading.
  const openResume = useCallback(
    (id: string) => navigate('generate', 'index', undefined, id),
    [navigate],
  );

  /*
   * The resume on screen and the address, kept in step in both directions.
   *
   * The generator used to be the one page whose address said nothing about what
   * was on it: `/generate` while the layouts were being picked, and still
   * `/generate` with a finished resume below them. Which meant the finished
   * resume could not be linked to, a reload lost it, and the back button out of
   * one went to another section rather than back to the list.
   *
   * Two effects rather than one call site, because there are two ways in and
   * they have to agree. Someone opening a resume from the list navigates and
   * the first effect fetches it; a generation that finishes has the resume
   * before the address knows about it, and the second writes the id in. They
   * cannot chase each other: each stops as soon as the two names match.
   */
  /**
   * Nothing one account can see survives a change of account.
   *
   * Signing out and back in happens in one tab, with no reload, so React state
   * is the one thing that can carry a document across that boundary — and it
   * did: a résumé opened by the previous account stayed in memory, the effect
   * below saw a résumé the address did not name, and wrote its id into the URL
   * of the account that had just finished onboarding. The server refuses that
   * id to the new account, but by then it is on screen, which is the whole
   * problem: on a shared machine that is somebody else's document.
   *
   * Cleared by identity rather than by "signed out": signing out and in as the
   * same person is not a change of account, and clearing on a refresh of the
   * same session would throw away work for nothing.
   */
  const account = session.authenticated ? session.email : null;
  //: `undefined` until the session has actually answered. "Nobody" and "not
  //: known yet" are both `null` in `account`, and telling them apart is the
  //: whole of the guard below.
  const lastAccount = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    // Not while the session is still on its way. On a cold load of
    // `/generate/<id>` the résumé is fetched from the address bar before the
    // session answers, so treating that answer as a change of account wiped a
    // document that had just been opened — the page fell back to the layout
    // picker, and only sometimes, because it was a race.
    if (session.loading) return;

    // The first answer is not a change either: it is this session's account
    // being learned for the first time.
    if (lastAccount.current === undefined) {
      lastAccount.current = account;

      return;
    }

    if (lastAccount.current === account) return;

    lastAccount.current = account;
    resetGeneration();
    setHistory([]);
    setProfile(null);
  }, [account, session.loading, resetGeneration]);

  const { section, mode, target, detail } = route;
  const shown = generation.resume?.id;

  useEffect(() => {
    if (section !== 'generate' || !detail) return;

    // The id in the URL is the résumé's public identifier and is opaque here:
    // it was a row number, it is a uuid now, and this code has no business
    // knowing which. Parsing it as a number is what put `/generate/NaN` in the
    // address bar the moment the ids stopped being integers.
    if (shown === detail) return;

    void open(detail);
  }, [section, detail, shown, open]);

  useEffect(() => {
    if (section !== 'generate' || !shown || String(shown) === detail) return;

    navigate('generate', 'index', undefined, String(shown));
  }, [section, detail, shown, navigate]);

  if (session.loading) return <Loading />;

  // Before the gate, not behind it. Whoever followed this link cannot sign in —
  // that is why they asked for it — so a screen behind the door would be a door
  // they have no key to. Checked on the raw hash rather than through `route`,
  // because the section table has no entry for it and should not: it is not a
  // destination anybody navigates to, it is where one email lands.
  if (isResetPath(window.location.pathname)) {
    return (
      <ResetPassword token={tokenFromHash(window.location.hash)} onDone={session.refresh} />
    );
  }

  if (!signedIn) {
    const path = window.location.pathname;

    // The front page, for somebody who does not have an account yet. It used to
    // be the sign-in form, which is the right screen for whoever already knows
    // what this is and the wrong one for everybody else: a password field is a
    // door with no sign on it. Every other address still asks to sign in, so a
    // deep link into the application is answered with the door and not with
    // marketing.
    if (path === LANDING) {
      return <Landing onSignIn={() => go(SIGN_IN)} onRegister={() => go(REGISTER)} />;
    }

    return (
      <SignInGate
        providers={session.providers}
        // `/register` opens on the sign-up door rather than the sign-in one, so
        // the button that said "create an account" leads to a form for creating
        // one and not to a password field nobody has a password for yet.
        initial={path === REGISTER ? 'up' : 'in'}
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
  // `/onboarding` reaches it deliberately too, which is what lets somebody who
  // skipped pick the thread up later. The section table does not know that
  // hash, so it never appears in the navigation.
  if (justRegistered || window.location.pathname === '/onboarding') {
    return (
      <Suspense fallback={<Pending />}>
      <Onboarding
        onDone={() => {
          // The address has to go first: refreshing while it still says
          // `/onboarding` would land back here. Replaced rather than pushed —
          // the questions are answered, and the back button should not walk
          // into them again.
          if (window.location.pathname === '/onboarding') go('/profile', true);
          setJustRegistered(false);
          void session.refresh();
          reloadProfile();
        }}
      />
      </Suspense>
    );
  }

  const definition = definitionFor(section);

  return (
    <>
    <Layout
      section={section}
      title={t(definition.title)}
      ownerName={profile?.header.name ?? 'Perfil'}
      ownerRole={profile?.header.title ?? ''}
      credits={credits.enabled ? (credits.balance ?? 0) : null}
      onBuy={() => navigate('plans')}
      signedInAs={session.authenticated ? session.email : null}
      onSignOut={() => void session.signOut()}
      // Pressing "Gerar currículo" starts a generation, so it lands on the
      // first screen of one. Without that it lands wherever the last one was
      // left — usually on a finished résumé, which is the one thing somebody
      // pressing "generate" is not asking for. Only from the sidebar:
      // `openResume` navigates here too, and it is loading exactly the state
      // this would throw away. See `visit`.
      onNavigate={visit}
    >
      <Suspense fallback={<Pending />}>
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

        {section === 'profile' && profile && (
          <>
            <AboutMe
              profile={profile}
              onEdit={(block) => navigate('profile', 'edit', block)}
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
                onClose={() => navigate('profile')}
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
        {section === 'account' && (
          <Account
            name={session.name ?? profile?.header.name ?? null}
            email={session.email}
            providers={session.providers}
            credits={credits}
            resumes={history.length}
          />
        )}
        {section === 'refer' && <Refer />}
        {section === 'plans' && (
          <Plans
            credits={credits}
            flow={checkout}
            // Which plan is being paid for is read from the URL rather than
            // held beside it. `/plans/season` is the checkout for that plan:
            // the address can be sent and reloaded, and the back button closes
            // the form, which is what a back button out of a payment screen is
            // expected to do. A code the catalogue does not carry matches
            // nothing and the catalogue is drawn, which is the right answer to
            // a link for a plan that is no longer sold.
            chosen={credits.plans.find((plan) => plan.code === detail) ?? null}
            onChoose={(plan) => navigate('plans', 'index', undefined, plan?.code)}
            buyerName={session.name ?? profile?.header.name ?? ''}
            buyerEmail={session.email ?? ''}
          />
        )}

        {section === 'generate' && (
          <Generate
            credits={credits}
            generation={generation}
            history={history}
            onOpenResume={openResume}
            onLeaveResume={() => navigate('generate')}
            compilerAvailable={profile?.compiler_available ?? false}
            linkImportAvailable={profile?.link_import_available ?? false}
            onAddToRoadmap={profile ? addToRoadmap : undefined}
            // The same rule the server holds in `domain/readiness.py`. Only
            // once the profile has arrived: unknown is not empty, and refusing
            // on unknown would block a full profile on a slow connection.
            profileEmpty={Boolean(profile) && !hasMaterial(profile!)}
            onFillProfile={() => navigate('profile')}
            // The quiz before a generation can add a skill somebody confirmed
            // they have; the page that shows the profile has to hear about it.
            onProfileChanged={reloadProfile}
            onBuy={() => navigate('plans')}
          />
        )}
      </Suspense>
    </Layout>

    {touring && <Tour onGo={visit} onClose={endTour} />}

    {/* Outside the layout, not inside it: the page is rebuilt on every
        navigation — see the key on `main` — and a walk that moves between
        sections would be unmounted by its own first step. */}
    {!touring && <TourLauncher onOpen={() => setTouring(true)} />}

    {flyer && (
      <Suspense fallback={null}>
        <ReferralFlyer
          onOpenReferrals={() => {
            setFlyer(false);
            navigate('refer');
          }}
          onClose={() => setFlyer(false)}
        />
      </Suspense>
    )}
    </>
  );
}
