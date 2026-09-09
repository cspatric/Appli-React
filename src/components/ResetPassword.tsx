/**
 * The screen the emailed link lands on.
 *
 * It sits **before** the sign-in gate, and that is the whole design: whoever is
 * here cannot sign in — that is why they asked for the link — so a screen
 * behind the door would be a door they do not have the key to.
 *
 * **The token comes out of the hash, not the query string.** Routing here is
 * the link is `/reset-password#token=…` and everything after the `#`
 * belongs to the fragment. `URLSearchParams` on `location.search` would find
 * nothing; this reads the part of the hash after its `?`. It also means the
 * token never reaches the server as part of a URL, which is one fewer place for
 * it to be logged.
 *
 * **Saving signs the person in.** The server opens a session on a successful
 * reset, so landing back on a login form to type the password just chosen would
 * be asking somebody to prove something they proved thirty seconds ago through
 * their mailbox.
 *
 * The reader is styled as the gate rather than as a page in the shell, because
 * it is the same moment in the same journey and the shell has navigation that
 * does not work yet.
 */
import { useState, type FormEvent } from 'react';

import { ApiError, api } from '../api/client';
import { useI18n } from '../i18n';
import { useTheme } from '../hooks/useTheme';
import { AutoThemeIcon, LogoIcon, MoonIcon, SunIcon } from './icons';
import { PasswordField } from './PasswordField';
import { go } from '../sections';

/** Eight, as the server says. Checked here to answer before a round trip. */
const MINIMUM = 8;

/** The path this screen answers to. Exported so `App` and the tests agree. */
export const RESET_PATH = '/reset-password';

/** Whether this path is the reset screen. */
export function isResetPath(pathname: string): boolean {
  return pathname === RESET_PATH;
}

/**
 * The token in `/reset-password#token=…`, or an empty string.
 *
 * The one thing still kept in the fragment now that the routes are real paths,
 * and for the reason the fragment exists: the browser does not send it. A token
 * in the query string would be written into this server's access log, into any
 * proxy in front of it, and into the `Referer` of the next request the page
 * makes — three copies of a credential that is good enough to change somebody's
 * password.
 *
 * Exported and separate from the component because "is this a reset link" is a
 * routing question that `App` has to answer before rendering anything. Older
 * links, which carried the whole route in the fragment, are rewritten into this
 * shape before anything reads them — see `migrateLegacyAddress`.
 */
export function tokenFromHash(hash: string): string {
  if (!hash.startsWith('#')) return '';

  return new URLSearchParams(hash.slice(1)).get('token') ?? '';
}

interface Props {
  token: string;
  /** Re-reads the session, which is what swaps this screen for the application. */
  onDone: () => void;
}

export function ResetPassword({ token, onDone }: Props) {
  const { t } = useI18n();
  const theme = useTheme();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();

    if (busy) return;

    setFailure('');

    if (password !== again) {
      setFailure(t('account.passwordMismatch'));

      return;
    }

    if (password.length < MINIMUM) {
      setFailure(t('account.passwordShort', { minimum: MINIMUM }));

      return;
    }

    setBusy(true);

    try {
      await api.resetPassword(token, password);
      // The hash goes first. Left in place, a refresh would land back here with
      // a token the server has already spent, which reads as "the link is
      // broken" on the screen of somebody who just used it successfully.
      go('/profile', true);
      onDone();
    } catch (error) {
      setFailure(error instanceof ApiError ? error.message : t('reset.failed'));
      setBusy(false);
    }
  }

  return (
    <main className="gate-wrap">
      <button
        type="button"
        className="icon gate-theme"
        aria-label={t('common.theme.next', { current: t(`common.theme.${theme.theme}`) })}
        onClick={theme.cycle}
      >
        {theme.theme === 'light' ? <SunIcon /> : theme.theme === 'dark' ? <MoonIcon /> : <AutoThemeIcon />}
      </button>

      <div className="gate-split">
        <section className="gate-form-panel" aria-labelledby="reset-heading">
          <span className="brand-mark gate-logo">
            <LogoIcon />
          </span>

          <h1 id="reset-heading">{t('reset.title')}</h1>

          {!token ? (
            <p className="notice" role="alert">
              {t('reset.noToken')}
            </p>
          ) : (
            <>
              <p className="gate-divider" style={{ textAlign: 'left' }}>
                {t('reset.blurb')}
              </p>

              <form className="gate-form" onSubmit={submit} noValidate>
                <PasswordField
                  required
                  autoComplete="new-password"
                  minLength={MINIMUM}
                  value={password}
                  onChange={setPassword}
                  placeholder={t('account.newPassword')}
                  ariaLabel={t('account.newPassword')}
                />

                <PasswordField
                  required
                  autoComplete="new-password"
                  value={again}
                  onChange={setAgain}
                  placeholder={t('account.repeatPassword')}
                  ariaLabel={t('account.repeatPassword')}
                />

                {failure && (
                  <p className="notice" role="alert">
                    {failure}
                  </p>
                )}

                <button type="submit" className="button primary gate-submit" disabled={busy}>
                  {busy ? t('reset.saving') : t('reset.save')}
                </button>
              </form>
            </>
          )}
        </section>

        <aside className="gate-aside" aria-hidden={false}>
          <div className="gate-aside-inner">
            <h2>{t('gate.hello')}</h2>
            <p>{t('gate.forgot.blurb')}</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
