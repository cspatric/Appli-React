/**
 * The popup: a glass pane over the page it belongs to.
 *
 * Not a `<dialog>`: this needs Escape, a focus trap and a guard against
 * closing on top of unsaved work, and the native element gives the first two
 * while making the third — and the styling of the backdrop — harder than
 * writing the twenty lines here.
 *
 * The page behind stays visible on purpose. What is being edited is a block of
 * the profile, and the rest of the profile is the context for it. It does not
 * move, though: the popup is centred and fixed, and scrolling happens inside
 * it -- see `.modal-body`.
 */
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { useT } from '../i18n';

interface Props {
  /** The dialog's accessible name; the heading itself is drawn by the form inside. */
  label: string;
  /** A shape for the pane. `modal-sheet` sizes it to a page of A4. */
  className?: string;
  /** With unsaved changes, closing asks first rather than throwing them away. */
  dirty?: boolean;
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function Modal({ label, className = '', dirty = false, onClose, children }: Props) {
  const t = useT();
  const panel = useRef<HTMLDivElement>(null);
  const [asking, setAsking] = useState(false);
  const guardId = useId();

  const attemptClose = useCallback(() => {
    if (dirty) setAsking(true);
    else onClose();
  }, [dirty, onClose]);

  // Focus goes into the popup and comes back to whatever opened it, so the
  // keyboard does not end up on the page underneath.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel.current)?.focus();

    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        attemptClose();

        return;
      }

      if (event.key !== 'Tab' || !panel.current) return;

      // The trap: Tab past either end of the popup wraps to the other.
      const stops = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (!edge || document.activeElement !== edge) return;

      event.preventDefault();
      (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
    };

    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [attemptClose]);

  return (
    <div
      className="modal-layer"
      // The backdrop closes, but only when it is the backdrop that was pressed:
      // a drag that starts inside the pane and ends outside is not a close.
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) attemptClose();
      }}
    >
      <div
        className={`modal${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-describedby={asking ? guardId : undefined}
        ref={panel}
        tabIndex={-1}
      >
        <button type="button" className="icon modal-close" aria-label={t('common.close')} onClick={attemptClose}>
          ×
        </button>

        {/* The one thing in here that scrolls.
            The pane used to be as tall as its contents and the *layer* behind
            it scrolled, which meant a long form pushed the popup off the top
            of the screen and moved the close button somewhere above the
            window. The pane is fixed and centred now, capped at the height of
            the viewport, and the form travels inside this box. */}
        <div className="modal-body">{children}</div>

        {asking && (
          <div className="modal-guard" id={guardId}>
            <span>{t('popup.unsaved')}</span>
            <button type="button" className="ghost small" onClick={() => setAsking(false)}>
              {t('popup.keepEditing')}
            </button>
            <button type="button" className="primary small" onClick={onClose}>
              {t('popup.discardAndLeave')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
