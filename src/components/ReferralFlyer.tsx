/**
 * The advert for the referral programme, once per visit.
 *
 * A flyer, deliberately: a coloured panel, one number in large type and one
 * button. The referral page is in the sidebar and has been from the start, and
 * almost nobody presses it — a section nobody has a reason to visit is a
 * section nobody visits. This is the reason, handed over at the one moment
 * somebody is definitely looking at the screen.
 *
 * **The number is the server's.** `reward` comes from `/api/referrals`, the
 * same field the referral page reads, so the headline cannot promise ten while
 * the ledger pays five. If the call fails, nothing is shown at all: an advert
 * with a made-up number in it is worse than no advert, because somebody will
 * hold us to it.
 *
 * **Once per visit, not once per page.** The caller marks it shown before it
 * is drawn — see `markFlyerShown` — so navigating between sections does not
 * bring it back, and a fresh visit tomorrow does.
 *
 * It is not shown to somebody still being walked around the application: one
 * layer over the page at a time, and the walk is the more useful of the two.
 */
import { useEffect, useState } from 'react';

import { api } from '../api/client';
import { useT } from '../i18n';
import { GiftIcon } from './icons';

interface Props {
  /** Takes the reader to the referral page, and closes this. */
  onOpenReferrals: () => void;
  onClose: () => void;
}

export function ReferralFlyer({ onOpenReferrals, onClose }: Props) {
  const t = useT();
  const [reward, setReward] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;

    void api
      .referrals()
      .then((summary) => {
        if (alive) setReward(summary.reward);
      })
      .catch(() => undefined);

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Nothing to promise, so nothing to say. This is also the state while the
  // answer is on its way, which is why there is no spinner: an advert that
  // announces itself and then arrives is worse than one that simply appears.
  if (reward === null) return null;

  return (
    <div
      className="flyer-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flyer" role="dialog" aria-modal="true" aria-labelledby="flyer-title">
        <button type="button" className="icon flyer-close" aria-label={t('common.close')} onClick={onClose}>
          ×
        </button>

        <div className="flyer-band">
          <span className="flyer-mark">
            <GiftIcon />
          </span>
          <span className="flyer-kicker">{t('flyer.kicker')}</span>
          <h2 id="flyer-title">{t('flyer.title', { reward })}</h2>
        </div>

        <div className="flyer-body">
          <p>{t('flyer.body', { reward })}</p>

          <ol className="flyer-steps">
            <li>{t('flyer.step1')}</li>
            <li>{t('flyer.step2')}</li>
            <li>{t('flyer.step3', { reward })}</li>
          </ol>

          <div className="flyer-actions">
            <button type="button" className="button ghost" onClick={onClose}>
              {t('flyer.later')}
            </button>
            <button type="button" className="button primary" onClick={onOpenReferrals}>
              {t('flyer.cta')}
            </button>
          </div>

          <p className="flyer-fine">{t('flyer.fine')}</p>
        </div>
      </div>
    </div>
  );
}
