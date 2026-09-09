/**
 * A short message in the top corner, under the bar, that takes itself away.
 *
 * For the thing somebody needs told *now* and does not need to keep reading —
 * "you have no credits" while they are standing in front of the button that
 * spends one. It used to be a red line at the top of the page, which is the
 * same sentence permanently occupying the same space whether or not it is news.
 *
 * **It goes after five seconds, and the fact does not go with it.** A message
 * that is the only place something is said must not be the kind that vanishes.
 * The balance is in the top bar on every screen and the plans page is one click
 * away; this is the nudge, not the record.
 *
 * **It can be dismissed, and it says so.** `role="status"` rather than `alert`:
 * polite, because this interrupts nothing — somebody reading a job advert
 * should not have their screen reader cut mid-sentence for a credit count.
 *
 * The timer is restarted whenever the message changes, so two of these in a row
 * do not share the first one's remaining seconds.
 */
import { useEffect } from 'react';

import { useT } from '../i18n';

interface Props {
  message: string;
  /** An optional way to act on it, drawn as a link inside the message. */
  action?: { label: string; onClick: () => void };
  onClose: () => void;
  /** Milliseconds before it goes. */
  after?: number;
}

export const TOAST_MS = 5000;

export function Toast({ message, action, onClose, after = TOAST_MS }: Props) {
  const t = useT();

  useEffect(() => {
    const timer = window.setTimeout(onClose, after);

    return () => window.clearTimeout(timer);
  }, [message, after, onClose]);

  return (
    <div className="toast-layer">
      <div className="toast" role="status">
        <span>
          {message}
          {action && (
            <>
              {' '}
              <button type="button" className="link" onClick={action.onClick}>
                {action.label}
              </button>
            </>
          )}
        </span>

        <button type="button" className="icon toast-close" aria-label={t('common.dismiss')} onClick={onClose}>
          ×
        </button>
      </div>
    </div>
  );
}
