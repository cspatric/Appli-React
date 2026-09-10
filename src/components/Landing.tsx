/**
 * What somebody sees at `/` before they have an account.
 *
 * The page used to be the sign-in form. That is the right screen for somebody
 * who already knows what this is and the wrong one for everybody else: a
 * password field is a door with no sign on it, and a stranger who followed a
 * link has no way to find out what they would be signing up for.
 *
 * Six sections and a footer, in the order the questions arrive: what is this,
 * how does it work, *show me* — then why it is built the way it is, what it
 * costs, and the answers to the four things people ask before paying.
 *
 * **The third section is the whole page.** A landing page that only claims
 * things is a landing page nobody believes. This one hands over a tool that
 * works before signing up, without an account and without uploading anything:
 * drop a PDF and it is scored in the browser. It is honest about being rules
 * rather than judgement, and being honest about that is what makes the claim
 * about the paid half credible.
 *
 * **The plans come from the server.** `GET /api/plans` is public — it has to be,
 * because somebody deciding whether to sign up has to see the price first — so
 * the prices here are the prices that will be charged, and a plan added in
 * `domain/plans.py` appears here without this file being touched.
 */
import { Wordmark } from './Wordmark';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { api, type Plan } from '../api/client';
import { useI18n, useT } from '../i18n';
import { useCountUp } from '../hooks/useCountUp';
import { useInView } from '../hooks/useInView';
import { Loading } from './Loading';
import { LocalePicker } from './LocalePicker';
import { ThemeToggle } from './ThemeToggle';
import { ResumeGrader } from './ResumeGrader';
import {
  BoltIcon,
  CheckCircleIcon,
  CoinIcon,
  DocumentIcon,
  LogoIcon,
  RepeatIcon,
  ShieldIcon,
  SparkIcon,
  TargetIcon,
} from './icons';

interface Props {
  /** Opens the sign-in screen. `register` decides which of its two doors. */
  onSignIn: () => void;
  onRegister: () => void;
}

/** Always reais: it is what the card is charged, whatever the page reads in. */
function money(cents: number, locale: string): string {
  return (cents / 100).toLocaleString(locale, { style: 'currency', currency: 'BRL' });
}

const STEPS = [
  { key: 'profile', Icon: DocumentIcon },
  { key: 'posting', Icon: TargetIcon },
  { key: 'resume', Icon: SparkIcon },
] as const;

const REASONS = [
  { key: 'truth', Icon: ShieldIcon },
  { key: 'fit', Icon: TargetIcon },
  { key: 'speed', Icon: BoltIcon },
  { key: 'languages', Icon: RepeatIcon },
] as const;

/**
 * What roles abroad advertise, as a range.
 *
 * Typical advertised bands for remote roles that hire outside the company's own
 * country, and labelled as exactly that on the page. They are **not** open
 * positions and this application is not a job board: presenting a made up
 * vacancy as a real one would be a lie told to somebody who is job hunting,
 * which is about the worst audience to tell it to. The numbers are a range and
 * the footnote says where they come from.
 *
 * The pay is written here rather than in the dictionary because it does not
 * translate: the figure is the same in all three languages, and only the role
 * name and the region change.
 */
const ABROAD = [
  { key: 'backend', money: 'US$', low: 110, high: 160, per: 'year', where: 'us' },
  { key: 'data', money: '€', low: 55, high: 85, per: 'year', where: 'eu' },
  { key: 'design', money: 'US$', low: 90, high: 130, per: 'year', where: 'us' },
  { key: 'success', money: 'US$', low: 70, high: 95, per: 'year', where: 'remote' },
] as const;

/**
 * The quotes in the reviews strip.
 *
 * **These are written, not collected, and the page says so.** A row of
 * invented five star reviews with invented names, presented as customers, is a
 * lie told to somebody who is job hunting and deciding where to spend money
 * they may not have much of. The section is labelled as illustrative in normal
 * type, right under the heading, and the names are first name and role rather
 * than a full identity nobody can check.
 *
 * They are here to say what the product is *for*, in the words somebody would
 * use, which is a real job for a landing page. Replace them with real ones the
 * moment there are real ones, and delete the label with them.
 */
const VOICES = ['keywords', 'perjob', 'abroad'] as const;

/** What makes a PDF readable by a screening system, in the order it matters. */
const ATS = ['text', 'headings', 'plain', 'keywords'] as const;

const QUESTIONS = ['everything', 'once', 'edit', 'invent', 'ats', 'refund'] as const;

/**
 * A block that arrives as it is scrolled to.
 *
 * One component so the whole page animates the same way and any of it can opt
 * out by not using it. The class does the work; see `.reveal` in the
 * stylesheet, which is also where somebody who asked for less motion is
 * answered.
 */
function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const [element, seen] = useInView<HTMLDivElement>();

  return (
    <div
      ref={element}
      className={`reveal${seen ? ' is-in' : ''}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

/** One role, with the pay climbing to it the first time the card is reached. */
function Role({ role, money, low, high, per, where }: {
  role: string;
  money: string;
  low: number;
  high: number;
  per: string;
  where: string;
}) {
  const t = useT();
  const [element, seen] = useInView<HTMLElement>();
  const from = useCountUp(low, seen);
  const to = useCountUp(high, seen);

  return (
    <article ref={element} className={`landing-role reveal${seen ? ' is-in' : ''}`}>
      <p className="landing-role-where">{t(`landing.abroad.where.${where}`)}</p>
      <h3>{t(`landing.abroad.${role}`)}</h3>
      {/* The two ends and a word between them, rather than a dash. Which word
          depends on the language, so it comes out of the dictionary like
          everything else somebody reads. */}
      <p className="landing-role-pay">
        {t('landing.abroad.range', {
          from: `${money} ${from}k`,
          to: `${to}k`,
        })}
        <span>{t(`landing.abroad.per.${per}`)}</span>
      </p>
    </article>
  );
}

/**
 * How long the spinner is held before the door opens.
 *
 * The gate is part of the same bundle, so it appears the instant it is asked
 * for -- and a page that swaps for another between two frames does not read as
 * a navigation, it reads as a flicker. A beat of the same ring the application
 * boots with turns that into something that happened.
 */
const HANDOVER = 420;

export function Landing({ onSignIn, onRegister }: Props) {
  const { t, locale } = useI18n();
  const [plans, setPlans] = useState<Plan[]>([]);
  //: Set the moment a door is pressed. See `HANDOVER`.
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    // Failing quietly is right here: the catalogue is one section of seven, and
    // a page that refuses to render because a price could not be fetched is a
    // worse answer than a page with one section missing.
    void api.plans().then((list) => setPlans(list.plans)).catch(() => undefined);
  }, []);

  // A pending handover on a page being torn down -- somebody pressed the back
  // button in the beat -- would call into a component that is gone.
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const leave = useCallback((through: () => void) => {
    setLeaving(true);
    timer.current = window.setTimeout(through, HANDOVER);
  }, []);

  // The whole page, replaced by the ring that `index.html` paints before this
  // bundle exists -- same ring, same size, same place. The handover into the
  // form is then one thing finishing and another starting.
  if (leaving) return <Loading />;

  return (
    <div className="landing">
      <header className="landing-bar">
        <a className="landing-brand" href="/">
          <span className="brand-mark"><LogoIcon /></span>
          <Wordmark />
        </a>

        <nav className="landing-nav" aria-label={t('landing.nav')}>
          <a href="#how">{t('landing.nav.how')}</a>
          <a href="#ats">{t('landing.nav.ats')}</a>
          <a href="#grader">{t('landing.nav.grader')}</a>
          <a href="#abroad">{t('landing.nav.abroad')}</a>
          <a href="#plans">{t('landing.nav.plans')}</a>
        </nav>

        {/* Theme and language, in that order. In the bar at desk width; on a
            phone the same two elements are lifted out of the bar entirely and
            pinned to the bottom left corner, stacked, with the language at the
            very bottom under the thumb. The bar has room for a wordmark and
            two doors on a phone and not for four things. */}
        <div className="landing-tools">
          <ThemeToggle />
          <LocalePicker />
        </div>

        {/* One door, not two.
            
            The bar carried "Entrar" and "Criar conta" side by side, which on a
            phone is two small buttons competing for the same corner and, next
            to a wordmark and two preference controls, the row that made the bar
            overflow. Signing in is not lost: the form this opens swaps to it
            with the link under it, which is one press further for the people
            who already have an account and one press fewer for everybody the
            page is written for. */}
        <div className="landing-actions">
          <button type="button" className="primary" onClick={() => leave(onRegister)}>
            {t('landing.cta.start')}
          </button>
        </div>
      </header>

      <main>
        {/* --- 1. What this is ------------------------------------------- */}
        <section className="landing-hero">
          <div className="landing-hero-text">
            <p className="landing-eyebrow">{t('landing.eyebrow')}</p>
            <h1>{t('landing.title')}</h1>
            <p className="landing-lead">{t('landing.lead')}</p>

            <div className="landing-cta">
              <button type="button" className="primary big" onClick={() => leave(onRegister)}>
                {t('landing.cta.start')}
              </button>
              <a className="button ghost big" href="#grader">{t('landing.cta.grade')}</a>
            </div>

            {/* The claim that decides it for most people, said where they are
                deciding. Everything else on this page is about the words; this
                is about whether a machine will read them at all. */}
            <p className="landing-badge">
              <ShieldIcon />
              {t('landing.ats.badge')}
            </p>
          </div>

          {/* A drawing of the product rather than a screenshot: a screenshot
              goes stale on the next release and this does not. */}
          <div className="landing-hero-art" aria-hidden="true">
            <div className="landing-paper">
              <span className="landing-paper-line is-title" />
              <span className="landing-paper-line is-sub" />
              <span className="landing-paper-line" />
              <span className="landing-paper-line is-short" />
              <span className="landing-paper-line" />
              <span className="landing-paper-line is-short" />
              <span className="landing-paper-tag">{t('landing.art.match')}</span>
            </div>
          </div>
        </section>

        {/* --- 2. How it works ------------------------------------------- */}
        <section className="landing-section" id="how">
          <h2>{t('landing.how.title')}</h2>
          <p className="landing-sub">{t('landing.how.sub')}</p>

          <Reveal>
            <ol className="landing-steps">
              {STEPS.map(({ key, Icon }, index) => (
                <li key={key} className="reveal-item" style={{ transitionDelay: `${index * 90}ms` }}>
                  <span className="landing-step-mark" aria-hidden="true"><Icon /></span>
                  <span className="landing-step-number">{index + 1}</span>
                  <h3>{t(`landing.how.${key}`)}</h3>
                  <p>{t(`landing.how.${key}.detail`)}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        {/* --- 3. The screening machine, which reads it before a person does */}
        <section className="landing-ats" id="ats">
          <div className="landing-ats-text">
            <p className="landing-eyebrow">{t('landing.ats.eyebrow')}</p>
            <h2>{t('landing.ats.title')}</h2>
            <p className="landing-sub">{t('landing.ats.sub')}</p>

            <ul className="landing-ticks reveal-list">
              {ATS.map((key) => (
                <li key={key}>
                  <CheckCircleIcon />
                  <span>
                    <strong>{t(`landing.ats.${key}`)}</strong>
                    {t(`landing.ats.${key}.detail`)}
                  </span>
                </li>
              ))}
            </ul>

            <button type="button" className="primary" onClick={() => leave(onRegister)}>
              {t('landing.cta.start')}
            </button>
          </div>

          {/* What the screening machine sees. Two columns of the same résumé:
              the text it can read, and the layout it cannot. */}
          <div className="landing-ats-art" aria-hidden="true">
            <div className="landing-ats-card is-good">
              <span className="landing-ats-label">{t('landing.ats.reads')}</span>
              <span className="landing-paper-line is-title" />
              <span className="landing-paper-line" />
              <span className="landing-paper-line is-short" />
              <span className="landing-paper-line" />
            </div>
            <div className="landing-ats-card is-bad">
              <span className="landing-ats-label">{t('landing.ats.cannot')}</span>
              <div className="landing-ats-columns">
                <span /><span />
              </div>
              <div className="landing-ats-photo" />
            </div>
          </div>
        </section>

        {/* --- 4. The thing that works before you sign up ---------------- */}
        <section className="landing-section is-band" id="grader">
          <h2>{t('landing.grader.title')}</h2>
          <p className="landing-sub">{t('landing.grader.sub')}</p>

          <ResumeGrader onStart={() => leave(onRegister)} />
        </section>

        {/* --- 5. Why it is built this way -------------------------------- */}
        <section className="landing-section" id="why">
          <h2>{t('landing.why.title')}</h2>
          <p className="landing-sub">{t('landing.why.sub')}</p>

          <Reveal>
            <div className="landing-grid">
              {REASONS.map(({ key, Icon }, index) => (
                <article key={key} className="landing-card reveal-item"
                         style={{ transitionDelay: `${index * 80}ms` }}>
                  <span className="landing-card-mark" aria-hidden="true"><Icon /></span>
                  <h3>{t(`landing.why.${key}`)}</h3>
                  <p>{t(`landing.why.${key}.detail`)}</p>
                </article>
              ))}
            </div>
          </Reveal>
        </section>

        {/* --- 6. What is on the other side of a good résumé --------------- */}
        <section className="landing-abroad" id="abroad">
          <h2>{t('landing.abroad.title')}</h2>
          <p className="landing-sub">{t('landing.abroad.sub')}</p>

          <div className="landing-roles">
            {ABROAD.map(({ key, ...rest }) => <Role key={key} role={key} {...rest} />)}
          </div>

          <div className="landing-abroad-ask">
            <p>{t('landing.abroad.trigger')}</p>
            <button type="button" className="primary big" onClick={() => leave(onRegister)}>
              {t('landing.cta.start')}
            </button>
          </div>

          {/* The sentence that keeps the numbers above honest. Not in the
              smallest type on the page, and not optional: see `ABROAD`. */}
          <p className="faint landing-fineprint">{t('landing.abroad.note')}</p>
        </section>

        {/* --- 7. What it is like to use it -------------------------------- */}
        <section className="landing-section is-band" id="voices">
          <h2>{t('landing.voices.title')}</h2>
          {/* Said plainly and in normal type, not in a footnote nobody reads.
              See `VOICES`. */}
          <p className="landing-sub">{t('landing.voices.sub')}</p>

          <Reveal>
            <div className="landing-voices">
              {VOICES.map((key, index) => (
                <figure key={key} className="landing-voice reveal-item"
                        style={{ transitionDelay: `${index * 90}ms` }}>
                  <blockquote>{t(`landing.voices.${key}`)}</blockquote>
                  <figcaption>
                    <span className="landing-voice-who">{t(`landing.voices.${key}.who`)}</span>
                    <span className="faint">{t(`landing.voices.${key}.role`)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Reveal>
        </section>

        {/* --- 8. What it costs ------------------------------------------- */}
        <section className="landing-section is-band" id="plans">
          <h2>{t('landing.plans.title')}</h2>
          <p className="landing-sub">{t('landing.plans.sub')}</p>

          <Reveal>
            <div className="landing-plans">
              {plans.map((plan) => (
                <article
                  key={plan.code}
                  className={`landing-plan${plan.highlighted ? ' is-featured' : ''}`}
                >
                  {plan.highlighted && <span className="plan-flag">{t('plans.mostChosen')}</span>}

                  <span className="landing-card-mark" aria-hidden="true">
                    {plan.recurring ? <RepeatIcon /> : <CoinIcon />}
                  </span>

                  <h3>{plan.name}</h3>

                  {/* The same shape as the card inside the product, and for the
                      same reason: a plan charged in twelve has to say what the
                      year comes to on the page where somebody decides, not on
                      the one where they pay. */}
                  <p className="landing-price">
                    {plan.price_cents === 0
                      ? t('plans.free')
                      : money(plan.recurring ? plan.instalment_cents : plan.price_cents, locale)}
                    {plan.recurring && (
                      <span className="faint"> {t('plans.perInstalment', { months: plan.months })}</span>
                    )}
                  </p>
                  {plan.recurring && (
                    <p className="plan-total">
                      {t('plans.yearTotal', {
                        months: plan.months,
                        each: money(plan.instalment_cents, locale),
                        total: money(plan.price_cents, locale),
                      })}
                    </p>
                  )}
                  <p className="landing-plan-unit">
                    {t(plan.recurring ? 'plans.resumesMonthly' : 'plans.resumes', {
                      count: plan.credits,
                    })}
                    {plan.price_cents > 0
                      && ` · ${t('plans.each', { price: money(plan.price_per_resume_cents, locale) })}`}
                  </p>
                  <p className="muted">{plan.blurb}</p>

                  <button
                    type="button"
                    className={plan.highlighted ? 'primary' : 'ghost'}
                    onClick={() => leave(onRegister)}
                  >
                    {t('landing.plans.choose')}
                  </button>
                </article>
              ))}
            </div>
          </Reveal>


          <p className="faint landing-fineprint">{t('landing.plans.note')}</p>

        </section>

        {/* --- 9. The questions people ask before paying ------------------ */}
        <section className="landing-section is-narrow" id="questions">
          <h2>{t('landing.faq.title')}</h2>

          <Reveal>
            <div className="landing-faq">
              {QUESTIONS.map((key) => (
                <details key={key}>
                  <summary>{t(`landing.faq.${key}`)}</summary>
                  <p>{t(`landing.faq.${key}.answer`)}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>

        {/* --- The last ask ----------------------------------------------- */}
        <section className="landing-final">
          {/* The arithmetic of a job hunt, which is the argument for doing the
              boring half properly: the funnel only widens at the top. */}
          <p className="landing-final-maths">{t('landing.final.maths')}</p>
          <h2>{t('landing.final.title')}</h2>
          <button type="button" className="primary big" onClick={() => leave(onRegister)}>
            {t('landing.cta.start')}
          </button>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-brand">
          <span className="brand-mark"><LogoIcon /></span>
          <div>
            <Wordmark />
            <p className="faint">{t('landing.footer.tagline')}</p>
          </div>
        </div>

        <nav aria-label={t('landing.footer.nav')}>
          <a href="#how">{t('landing.nav.how')}</a>
          <a href="#ats">{t('landing.nav.ats')}</a>
          <a href="#grader">{t('landing.nav.grader')}</a>
          <a href="#plans">{t('landing.nav.plans')}</a>
          <a href="#questions">{t('landing.faq.title')}</a>
        </nav>

        <div className="landing-footer-actions">
          <button type="button" className="ghost small" onClick={() => leave(onSignIn)}>
            {t('landing.signIn')}
          </button>
          <button type="button" className="primary small" onClick={() => leave(onRegister)}>
            {t('landing.register')}
          </button>
        </div>

        <p className="landing-footer-legal">{t('landing.footer.legal')}</p>
      </footer>
    </div>
  );
}
