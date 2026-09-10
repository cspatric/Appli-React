/**
 * The account: who is signed in, the password, and the way out.
 *
 * The password block used to be prose explaining that there was no password
 * here — the schema had no column and the server no endpoint, so a form would
 * have been a form that could not work. Both of those stopped being true, and
 * the block was left saying the opposite of what the server does.
 *
 * It is a form now, and it is **the same form either way**. An account with a
 * password changes it and has to type the current one; an account that has only
 * ever signed in through a provider sets its first and is not asked for one,
 * because there is no old password to prove and the session is the proof. Same
 * place on the page, same shape, same button — the difference is one field and
 * the sentence above it. Hiding the option from provider accounts is what made
 * a provider outage a lockout with nothing to do about it.
 *
 * The danger zone is real, and behaves like one: it says what will be deleted
 * before it asks, it asks for the word to be typed rather than for one click,
 * and it reports what actually went.
 */
import { useEffect, useState } from 'react';

import { api, type AccountClosed, type AuthProviderList } from '../api/client';
import type { Credits } from '../hooks/useCredits';
import { useT, type Translate } from '../i18n';
import { initialsOf } from '../profile';
import { PasswordField } from './PasswordField';

interface Props {
  name: string | null;
  email: string | null;
  /** Optional in the generated type because the field carries a default. */
  providers: AuthProviderList['providers'];
  credits: Credits;
  resumes: number;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="info-item">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function DangerZone({ enabled, t }: {
  enabled: boolean;
  t: Translate;
}) {
  // Translated, because it is a word somebody has to type: asking for APAGAR
  // on an English interface is a puzzle, not a confirmation.
  const confirmation = t('account.confirmWord');
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'idle' | 'closing' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState<AccountClosed | null>(null);

  const close = async () => {
    setState('closing');
    setError(null);

    try {
      setClosed(await api.closeAccount());
      // The session went with the account, so the app is reloaded rather than
      // left holding a cookie the server no longer knows: the reload lands on
      // the sign-in screen, which is the honest place to be.
      setTimeout(() => window.location.assign('/'), 2500);
    } catch (failure) {
      setState('error');
      setError(failure instanceof Error ? failure.message : t('account.deleteFailed'));
    }
  };

  if (closed) {
    return (
      <section className="card glass danger-zone">
        <h2>{t('account.deleted')}</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          {t('account.deletedBody', {
            resumes: closed.resumes,
            entries: closed.credit_entries,
            purchases: closed.purchases,
            profileRows: closed.profile_rows ?? 0,
            calls: closed.model_calls,
          })}
        </p>
      </section>
    );
  }

  return (
    <section className="card glass danger-zone">
      <div className="card-head">
        <h2>{t('account.danger')}</h2>
        <span className="faint">{t('account.noReturn')}</span>
      </div>

      {/* One sentence. It used to itemise the resumes, the ledger, the balance
          that is not refunded, the purchases and each part of the profile —
          four clauses of inventory in front of somebody who has already
          decided, and the only fact that changes their mind is that all of it
          goes and none of it comes back. */}
      <p className="muted" style={{ fontSize: 13 }}>{t('account.dangerBody')}</p>

      {!enabled ? (
        <p className="notice">{t('account.noAccount')}</p>
      ) : (
        <>
          <label className="wide" style={{ marginTop: 14 }}>
            {t('account.typeToConfirm', { word: confirmation })}
            <input
              type="text"
              value={typed}
              autoComplete="off"
              placeholder={confirmation}
              onChange={(event) => setTyped(event.target.value)}
            />
          </label>

          <div className="save-bar">
            <button
              type="button"
              className="destructive"
              disabled={typed.trim() !== confirmation || state === 'closing'}
              onClick={() => void close()}
            >
              {t(state === 'closing' ? 'account.deleting' : 'account.deleteAccount')}
            </button>
            {error && <span className="save-error">{error}</span>}
          </div>
        </>
      )}
    </section>
  );
}

/** Eight, and the server says so too. Checked here only to answer before a
 *  round trip; the endpoint is what enforces it. */
const MINIMUM = 8;

function PasswordBlock({ provider, t }: {
  provider: NonNullable<AuthProviderList['providers']>[number] | undefined;
  t: Translate;
}) {
  const [has, setHas] = useState<boolean | null>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  // Asked of the server rather than read from the session, because the session
  // is what the *page* was loaded with and this block is what changes it: after
  // a provider account sets its first password, the same block has to become
  // the change form without a reload.
  useEffect(() => {
    let live = true;

    void api
      .passwordState()
      .then((found) => live && setHas(found.has_password))
      // Nothing to draw and nothing to say: the block falls back to the change
      // form, and the server refuses anything it should not accept.
      .catch(() => live && setHas(true));

    return () => {
      live = false;
    };
  }, []);

  const save = async () => {
    setError(null);

    if (next !== again) {
      setError(t('account.passwordMismatch'));

      return;
    }

    if (next.length < MINIMUM) {
      setError(t('account.passwordShort', { minimum: MINIMUM }));

      return;
    }

    setState('saving');

    try {
      await api.setPassword(next, current);
      setState('saved');
      setHas(true);
      setCurrent('');
      setNext('');
      setAgain('');
    } catch (failure) {
      setState('idle');
      setError(failure instanceof Error ? failure.message : t('account.passwordFailed'));
    }
  };

  const setting = has === false;

  return (
    <section className="card glass">
      <div className="card-head">
        <h2>{t('account.password')}</h2>
        {/* Only for an account that has no password yet. On one that does, the
            note said "change this account's password" beside a heading reading
            "Password", above a form with a current-password field in it —
            three ways of saying the same thing. */}
        {setting && <span className="faint">{t('account.passwordSetWhere')}</span>}
      </div>

      <p className="muted" style={{ fontSize: 13 }}>
        {t(setting ? 'account.passwordSetBody' : 'account.passwordChangeBody')}
        {provider && ` ${t('account.passwordAlsoProvider', { provider: provider.label })}`}
      </p>

      <div className="field-grid" style={{ marginTop: 14 }}>
        {/* Only when there is one to prove. A session says who is asking; it
            does not say that whoever is holding it is the owner, which is what
            the current password is for — and there is none to ask an account
            that has only ever used a provider. */}
        {!setting && (
          <PasswordField
            label={t('account.currentPassword')}
            value={current}
            autoComplete="current-password"
            onChange={setCurrent}
          />
        )}

        <PasswordField
          label={t('account.newPassword')}
          value={next}
          autoComplete="new-password"
          onChange={setNext}
        />

        {/* Typed twice, because it is not shown and because getting it wrong
            here locks somebody out of the account they are standing in. */}
        <PasswordField
          label={t('account.repeatPassword')}
          value={again}
          autoComplete="new-password"
          onChange={setAgain}
        />
      </div>

      <div className="save-bar">
        <button
          type="button"
          disabled={state === 'saving' || !next || !again || (!setting && !current)}
          onClick={() => void save()}
        >
          {t(state === 'saving' ? 'account.settingPassword' : 'account.savePassword')}
        </button>
        {state === 'saved' && <span className="faint">{t('account.passwordSaved')}</span>}
        {error && <span className="save-error">{error}</span>}
      </div>
    </section>
  );
}

export function Account({
  name,
  email,
  providers,
  credits,
  resumes,
}: Props) {
  const t = useT();
  const provider = (providers ?? [])[0];

  return (
    <div className="grid">
      {/* `account-hero`, not the profile page's `hero`. That one is a violet
          band with a photo tile lifted over it, so it carries `padding: 0` and
          a 48px top inset to clear the tile — borrowed here, with no band and
          no tile, it produced a card with no padding at all: the email ran off
          the left edge and the name sat under a hand's width of nothing. */}
      <section className="card glass account-hero">
        <span className="avatar">{initialsOf(name ?? '') || '·'}</span>
        <div>
          <h2 className="account-name">{name || t('account.localSession')}</h2>
          <p className="account-email">{email || t('account.noLogin')}</p>
        </div>
        {/* No "Sair" up here: the top bar carries one on every screen, and the
            block below carries the one that explains what it does and does not
            do. Three of the same button is not three ways out. */}
      </section>

      <section className="card glass">
        <div className="card-head">
          <h2>{t('account.info')}</h2>
        </div>

        <dl className="info-grid">
          <Row label={t('field.name')}>{name || t('common.notSet')}</Row>
          <Row label={t('field.email')}>{email || t('common.notSet')}</Row>
          <Row label={t('account.creditsLabel')}>
            {credits.enabled ? (credits.balance ?? 0) : t('account.noMetering')}
          </Row>
          <Row label={t('account.resumesMade')}>{resumes}</Row>
        </dl>
      </section>

      <PasswordBlock provider={provider} t={t} />

      <DangerZone enabled t={t} />
    </div>
  );
}
