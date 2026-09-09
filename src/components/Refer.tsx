/**
 * Invite a friend: the link, what it is worth, and who has used it.
 *
 * The two counts are shown apart on purpose. "Friends who bought" and "accepted
 * and have not bought" look like one number split in two and are actually two
 * different problems: nobody clicking is a distribution problem, and everybody
 * clicking and nobody buying is a product one. Rolled into one total, neither is
 * visible.
 *
 * The copy button falls back to selecting the text. `navigator.clipboard` needs
 * a secure context, so on a deployment reached over plain HTTP — which is what a
 * local network install is — it is simply not there, and a copy button that
 * silently does nothing on the one screen whose entire job is handing somebody a
 * link is worse than no button.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { api, type ReferralSummary } from '../api/client';
import { useI18n } from '../i18n';
import { Loading } from './Loading';
import { PageAside, type AsideStep } from './PageAside';

const COPIED_FOR = 2000;

export function Refer() {
  const { t, locale } = useI18n();
  const [summary, setSummary] = useState<ReferralSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void api.referrals().then(setSummary).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!copied) return undefined;

    const timer = window.setTimeout(() => setCopied(false), COPIED_FOR);

    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = useCallback(async () => {
    const link = summary?.link ?? '';

    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // No clipboard: not a secure context, or permission refused. Selecting
      // the text leaves the person one keystroke from the same outcome instead
      // of a button that did nothing.
      field.current?.select();
    }
  }, [summary]);

  const share = useCallback(() => {
    const link = summary?.link ?? '';

    if (link && navigator.share) void navigator.share({ url: link, text: t('refer.invitedBy') });
  }, [summary, t]);

  if (!summary) return <Loading inline />;

  // Optional in the generated type because the field carries a default on the
  // server. That is the contract telling the truth, so it is defaulted rather
  // than asserted away.
  const invited = summary.invited ?? [];

  const when = (iso: string) =>
    iso ? new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: 'short' }) : '';

  // The reward is the server's number, not a literal: the page must not
  // hardcode what it pays.
  const steps: AsideStep[] = [
    { title: 'refer.step1' },
    { title: 'refer.step2' },
    { title: 'refer.step3', vars: { reward: summary.reward } },
  ];

  return (
    <div className="page-split">
      <div className="grid page-main">
      <section className="card refer-link">
        <h2>{t('refer.yourLink')}</h2>

        <div className="refer-copy">
          <input
            ref={field}
            type="text"
            readOnly
            value={summary.link}
            aria-label={t('refer.yourLink')}
            onFocus={(event) => event.target.select()}
          />
          <button type="button" className="button primary" onClick={() => void copy()}>
            {copied ? t('refer.copied') : t('refer.copy')}
          </button>
          {/* Only where the browser has it. On a desktop it does not exist, and
              a share button that opens nothing is a dead control. */}
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button type="button" className="button ghost" onClick={share}>
              {t('refer.share')}
            </button>
          )}
        </div>

        <div className="refer-counts">
          <div>
            <b>{summary.rewarded}</b>
            <span>{t('refer.rewarded')}</span>
          </div>
          <div>
            <b>{summary.pending}</b>
            <span>{t('refer.pending')}</span>
          </div>
          <div className="refer-earned">
            <b>{summary.earned}</b>
            <span>{t('refer.earned')}</span>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>{t('refer.invited')}</h2>

        {invited.length === 0 ? (
          <p className="muted">{t('refer.empty')}</p>
        ) : (
          <ul className="refer-list">
            {invited.map((one) => (
              <li key={`${one.name}-${one.joined_at}`}>
                <div>
                  <b>{one.name}</b>
                  <span className="faint">{t('refer.joined', { date: when(one.joined_at) })}</span>
                </div>
                <span className={one.rewarded_at ? 'refer-paid' : 'faint'}>
                  {one.rewarded_at
                    ? t('refer.paidOn', { reward: String(summary.reward) })
                    : t('refer.waiting')}
                </span>
              </li>
            ))}
          </ul>
        )}
        </section>
      </div>

      {/* Beside the page rather than a card in the middle of it: an explanation
          belongs next to the thing being explained when that thing is a link
          somebody is about to send to a friend. */}
      <PageAside title="refer.how" steps={steps} note="refer.once" />
    </div>
  );
}
