/**
 * The shell: a sidebar, five sections, and whatever the current route draws.
 *
 * Routing is the URL hash rather than a router library. There are five
 * destinations and one of them has an edit page; a hash gives back the two
 * things that actually matter — a link somebody can send, and a back button
 * that works, including the one out of a form.
 */
import { useCallback, useEffect, useState } from 'react';

import { ApiError, api, type ProfileOverview, type ResumeSummary } from './api/client';
import { AboutMe } from './components/AboutMe';
import { Crumbs } from './components/Crumbs';
import { PageAside, type AsideStep } from './components/PageAside';
import { Account } from './components/Account';
import { Generate } from './components/Generate';
import { Layout } from './components/Layout';
import { Loading } from './components/Loading';
import { ProfileSectionDialog } from './components/ProfileSectionDialog';
import { Plans } from './components/Plans';
import { Refer } from './components/Refer';
import { Onboarding } from './components/Onboarding';
import { Roadmap } from './components/Roadmap';
import { ResetPassword, isResetPath, tokenFromHash } from './components/ResetPassword';
import { SignInGate } from './components/SignInGate';
import { useCheckout } from './hooks/useCheckout';
import { useCredits } from './hooks/useCredits';
import { useGeneration } from './hooks/useGeneration';
import { useSession } from './hooks/useSession';
import type { EditableSection } from './api/client';
import {
  definitionFor,
  go,
  migrateLegacyAddress,
  pathFor,
  routeFromPath,
  type Mode,
  type Section,
} from './sections';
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
  // `/onboarding` reaches it deliberately too, which is what lets somebody who
  // skipped pick the thread up later. The section table does not know that
  // hash, so it never appears in the navigation.
  if (justRegistered || window.location.pathname === '/onboarding') {
    return (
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
    );
  }

  const definition = definitionFor(section);

  return (
    <Layout
      section={section}
      title={t(definition.title)}
      ownerName={profile?.header.name ?? 'Perfil'}
      ownerRole={profile?.header.title ?? ''}
      credits={credits.enabled ? (credits.balance ?? 0) : null}
      onBuy={() => navigate('plans')}
      signedInAs={session.authenticated ? session.email : null}
      onSignOut={() => void session.signOut()}
      onNavigate={(next) => {
        // Pressing "Gerar currículo" starts a generation, so it lands on the
        // first screen of one. Without this it lands wherever the last one was
        // left — usually on a finished résumé, which is the one thing somebody
        // pressing "generate" is not asking for. Only from the sidebar:
        // `openResume` navigates here too, and it is loading exactly the state
        // this would throw away.
        if (next === 'generate') generation.reset();
        navigate(next);
      }}
    >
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
            compilerAvailable={profile?.compiler_available ?? false}
            linkImportAvailable={profile?.link_import_available ?? false}
            onAddToRoadmap={profile ? addToRoadmap : undefined}
            // The same rule the server holds in `domain/readiness.py`. Only
            // once the profile has arrived: unknown is not empty, and refusing
            // on unknown would block a full profile on a slow connection.
            profileEmpty={Boolean(profile) && !hasMaterial(profile!)}
            onFillProfile={() => navigate('profile')}
            onBuy={() => navigate('plans')}
          />
        )}
    </Layout>
  );
}
