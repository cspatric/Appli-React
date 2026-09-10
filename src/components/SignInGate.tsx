/**
 * The screen shown when nobody is signed in.
 *
 * Two panels: the form on one side, and on the other the door you are not
 * currently standing in. Switching between signing in and signing up slides the
 * violet panel across rather than replacing the screen, which is what makes the
 * two feel like one place with two doors instead of two pages.
 *
 * **The mode lives in one place and the layout follows it.** There is no second
 * copy of the form for registration: the same fields render either way, with the
 * name field appearing and the submit going somewhere else. Two forms would be
 * two places to fix an autocomplete attribute.
 *
 * **The provider circles are only the providers that exist.** They are drawn
 * from what the server said is configured, so a button that posts to an endpoint
 * which cannot work never appears — the reference design has Facebook and X on
 * it, and this application can offer neither.
 *
 * **Recovery is a third mode, not a fourth page.** There used to be no "forgot
 * your password" link, and its absence was honest: there was no reset endpoint
 * behind it, and a link that goes nowhere is worse here than anywhere else,
 * because whoever clicks it is already locked out. There is an endpoint now, so
 * the link is here — and it reuses this screen, its panel and its email field
 * rather than opening a page of its own.
 *
 * A server with no email provider gets told so plainly. The alternative is a
 * form that accepts an address and produces nothing, which is the same as being
 * locked out but takes an hour of waiting to find out.
 *
 * The theme toggle is here because this screen does not draw the top bar, and
 * without it somebody who has not signed in cannot change the theme at all.
 */
import { useState, type FormEvent } from 'react';

import { ApiError, api, type AuthProviderList } from '../api/client';
import { useI18n } from '../i18n';
import { LocalePicker } from './LocalePicker';
import { ThemeToggle } from './ThemeToggle';
import { PasswordField } from './PasswordField';
import { clearReferral, pendingReferral } from '../referral';
import {
  GoogleMark,
  KeyMark,
  LogoIcon,
  MicrosoftMark,
} from './icons';

type Mode = 'in' | 'up' | 'forgot';

interface Props {
  providers?: AuthProviderList['providers'];
  /**
   * Re-reads the session, which is what swaps this screen for the application.
   *
   * `created` says which door this was. Only a new account goes through the
   * opening questions, and reporting it here is the point: the session's
   * `needs_onboarding` stays true for an account that never answered them, so
   * routing on that alone sends somebody who declined months ago back to the
   * form on every single sign-in.
   */
  onSignedIn: (created: boolean) => void;
  /**
   * Which door this screen opens on.
   *
   * The landing page has two buttons and they have to mean different things:
   * "create an account" leading to a form that asks for a password nobody has
   * yet is the kind of small wrongness that makes somebody close the tab. Only
   * the initial mode -- the switch inside the screen still works.
   */
  initial?: Mode;
  /** Back to the landing page. Absent when there is nowhere to go back to. */

}

function providerMark(name: string) {
  if (name === 'google') return <GoogleMark />;
  if (name === 'microsoft') return <MicrosoftMark />;

  return <KeyMark />;
}

export function SignInGate({ providers = [], onSignedIn, initial = 'in' }: Props) {
  // The generated type marks `providers` optional because the field carries a
  // default on the server. That is the contract telling the truth, so the
  // default lives here rather than being asserted away.
  const { t, locale } = useI18n();
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const registering = mode === 'up';
  const recovering = mode === 'forgot';
  // Read once: it does not change while this screen is open, and re-reading on
  // every render would touch storage on every keystroke.
  const [invited] = useState(() => Boolean(pendingReferral()));

  function swap(next: Mode) {
    setMode(next);
    // The old error belonged to the other form. Leaving it up would tell
    // somebody their password was wrong on a screen with no password yet.
    setFailure('');
    setSent(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setFailure('');

    try {
      if (recovering) {
        await api.forgotPassword(email.trim(), locale);
        // The same answer for an address with an account and one without, which
        // is the server's contract and has to survive the screen: a different
        // message here would put the enumeration back that the 202 avoids.
        setSent(true);
        setBusy(false);

        return;
      }

      if (registering) {
        // Read at the moment of registering rather than held in state: the
        // whole point of the store is that it survives a reload, and state
        // captured on mount would not.
        await api.register(email.trim(), password, name.trim(), pendingReferral());
        clearReferral();
      } else {
        await api.signIn(email.trim(), password);
      }

      // The session cookie is set; everything above this screen keys off what
      // the server says about it, so re-reading is the whole handover.
      onSignedIn(registering);
    } catch (error) {
      // Two failures get their own words, because neither is about the address
      // that was typed and neither takes the same advice. 503 is an
      // installation with no provider at all, where "try again" is wrong. 502
      // is a provider that refused the message — an unverified sending domain,
      // usually — where trying again in a few minutes is right.
      const status = error instanceof ApiError ? error.status : 0;
      setFailure(
        status === 503
          ? t('gate.forgot.noEmail')
          : status === 502
            ? t('gate.forgot.refused')
            : error instanceof ApiError
              ? error.message
              : t('gate.offline'),
      );
      setBusy(false);
    }
  }

  const heading = recovering
    ? t('gate.forgot.title')
    : registering
      ? t('gate.signUp')
      : t('gate.signIn');

  return (
    <main className="gate-wrap">
      {/* The modifier drives every transform below, so the two panels can never
          disagree about which door is open. */}
      <div className={`gate-split${registering ? ' registering' : ''}`}>
        <section className="gate-form-panel" aria-labelledby="gate-heading">
          <span className="brand-mark gate-logo">
            <LogoIcon />
          </span>

          <h1 id="gate-heading">{heading}</h1>

          {/* Only when they actually came through a link. Shown always, it
              would be a promise made to everybody. */}
          {invited && <p className="gate-invited">{t('refer.invitedBy')}</p>}

          {providers.length > 0 && !recovering && (
            <>
              <div className="gate-providers">
                {providers.map((provider) => (
                  <a
                    key={provider.name}
                    className="gate-provider"
                    href={provider.login_url}
                    title={t('gate.signInWith', { provider: provider.label })}
                    aria-label={t('gate.signInWith', { provider: provider.label })}
                  >
                    {providerMark(provider.name)}
                  </a>
                ))}
              </div>
              <p className="gate-divider">
                {registering ? t('gate.orRegister') : t('gate.orUseAccount')}
              </p>
            </>
          )}

          {recovering && (
            <p className="gate-divider" style={{ textAlign: 'left' }}>
              {t('gate.forgot.blurb')}
            </p>
          )}

          {recovering && sent ? (
            <>
              <p className="notice" role="status">
                {t('gate.forgot.sent')}
              </p>
              <button type="button" className="button primary gate-submit" onClick={() => swap('in')}>
                {t('gate.forgot.back')}
              </button>
            </>
          ) : (
          <form className="gate-form" onSubmit={submit} noValidate>
            {registering && (
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t('gate.name')}
                aria-label={t('gate.name')}
              />
            )}

            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t('gate.email')}
              aria-label={t('gate.email')}
            />

            {!recovering && (
              <PasswordField
                required
                // The browser needs to be told which of the two this is, or it
                // offers to save the wrong thing and autofills a new-account form
                // with an existing password.
                autoComplete={registering ? 'new-password' : 'current-password'}
                minLength={registering ? 8 : undefined}
                value={password}
                onChange={setPassword}
                placeholder={registering ? t('gate.passwordHint') : t('gate.password')}
                ariaLabel={t('gate.password')}
              />
            )}

            {failure && (
              <p className="notice" role="alert">
                {failure}
              </p>
            )}

            <button type="submit" className="button primary gate-submit" disabled={busy}>
              {busy ? t('gate.working') : recovering ? t('gate.forgot.send') : heading}
            </button>

            {/* Under the password, where somebody looks after mistyping it —
                and only on the sign-in door: on the sign-up form there is no
                password to have forgotten. */}
            {mode === 'in' && (
              <button type="button" className="gate-link" onClick={() => swap('forgot')}>
                {t('gate.forgot')}
              </button>
            )}

            {recovering && (
              <button type="button" className="gate-link" onClick={() => swap('in')}>
                {t('gate.forgot.back')}
              </button>
            )}

            {/* Language and theme, at the foot of the form rather than pinned
                to the corners of the screen.

                The language belongs on this screen at all because it is the one
                place somebody may not yet read the language this guessed, and
                before signing in there is no preferences menu to hold it. What
                it did not need was two floating controls over a split panel,
                which on a phone landed on top of the panel they were floating
                over. Here they are the last row of the form: after the thing
                somebody came to do, and after the way out of it. */}
            <div className="gate-preferences">
              <ThemeToggle />
              <LocalePicker />
            </div>
          </form>
          )}
        </section>

        {/* One panel, not two. It slides and its words change; two would be two
            things to keep in step. */}
        <aside className="gate-aside" aria-hidden={false}>
          <div className="gate-aside-inner">
            <h2>{registering ? t('gate.welcomeBack') : t('gate.hello')}</h2>
            <p>{registering ? t('gate.welcomeBack.blurb') : t('gate.hello.blurb')}</p>
            <button
              type="button"
              // Not `ghost`: that class is glass over the page, and it wins on
              // specificity (.button.ghost beats .gate-swap) -- which filled
              // this button with a pale panel instead of outlining it.
              className="button gate-swap"
              onClick={() => swap(registering ? 'in' : 'up')}
            >
              {registering ? t('gate.signIn') : t('gate.signUp')}
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}
