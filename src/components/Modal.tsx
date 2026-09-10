/**
 * The popup: a glass pane over the page it belongs to.
 *
 * Not a `<dialog>`: this needs Escape, a focus trap and the chance to finish
 * what is open before it goes, and the native element gives the first two while
 * making the rest — and the styling of the backdrop — harder than writing the
 * twenty lines here.
 *
 * **Closing saves rather than asking.** It used to stop on the way out with
 * "this block has unsaved changes", a keep-editing button and a discard one,
 * which is a question with an obvious answer: nobody types into a form in order
 * to throw it away. So the popup commits instead. `onBeforeClose` is the block
 * saying how, and it can refuse — a save the server rejected returns false and
 * the popup stays open with the reason on it, because closing over a failure
 * would lose the work more quietly than the prompt ever did.
 *
 * The page behind stays visible on purpose. What is being edited is a block of
 * the profile, and the rest of the profile is the context for it. It does not
 * move, though: the popup is centred and fixed, and scrolling happens inside
 * it -- see `.modal-body`.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

import { useT } from '../i18n';

interface Props {
  /** The dialog's accessible name; the heading itself is drawn by the form inside. */
  label: string;
  /** A shape for the pane. `modal-sheet` sizes it to a page of A4. */
  className?: string;
  /**
   * Run on the way out, before `onClose`. Return false to stay open.
   *
   * This is where a block saves itself. Returning false is for the case that
   * has to keep somebody's work on screen: a save the server refused.
   */
  onBeforeClose?: () => boolean | Promise<boolean>;
  onClose: () => void;
  children: ReactNode;
}

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function Modal({ label, className = '', onBeforeClose, onClose, children }: Props) {
  const t = useT();
  const panel = useRef<HTMLDivElement>(null);
  //: A close already under way. Escape twice, or a press on the backdrop while
  //: the save is in flight, would otherwise send the block twice.
  const [leaving, setLeaving] = useState(false);

  const attemptClose = useCallback(() => {
    if (leaving) return;

    if (!onBeforeClose) {
      onClose();

      return;
    }

    setLeaving(true);

    void Promise.resolve(onBeforeClose())
      .then((done) => {
        if (done) onClose();
        else setLeaving(false);
      })
      .catch(() => {
        // The block reports its own failure -- it owns the form the message
        // belongs on. What this has to do is not close over it.
        setLeaving(false);
      });
  }, [leaving, onBeforeClose, onClose]);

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
        ref={panel}
        tabIndex={-1}
      >
        {/* The glyph and nothing else: no panel, no border, no fill. It sits on
            the form's own surface, and a button drawn around a multiplication
            sign was one more box on a screen already made of them. */}
        <button
          type="button"
          className="modal-close"
          aria-label={t('common.close')}
          onClick={attemptClose}
        >
          ×
        </button>

        {/* The one thing in here that scrolls.
            The pane used to be as tall as its contents and the *layer* behind
            it scrolled, which meant a long form pushed the popup off the top
            of the screen and moved the close button somewhere above the
            window. The pane is fixed and centred now, capped at the height of
            the viewport, and the form travels inside this box. */}
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
