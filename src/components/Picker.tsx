/**
 * Choosing one of a handful of values, without the browser's own box.
 *
 * A native `select` is unstyleable in the places that matter — the closed
 * control takes the platform's chrome, and the open list is drawn by the
 * operating system, in its own font, ignoring the theme the rest of the page
 * is in. On a page whose surfaces, radii and dark mode are all deliberate, it
 * is the one control that looks like it came from somewhere else. So this is
 * a button and a list, both of them ours.
 *
 * What is *not* given up is the behaviour, because that is the half a rebuilt
 * dropdown usually loses. The button says it opens a list and which value is
 * chosen; the list is a `listbox` of `option`s with the current one marked;
 * the arrows move through it, Enter and Space choose, Escape closes without
 * choosing, Home and End jump to the ends, and focus comes back to the button
 * every time it closes. A pointer never has to be involved.
 *
 * It stays a *short* list on purpose — three languages, six levels. There is
 * no search, no virtualisation and no multiple selection here, because none of
 * the places that use it have enough options to need one, and each of those
 * would be a way for this to get subtly wrong.
 *
 * **It opens upward when there is no room below.** The list is absolutely
 * positioned under the button, which is right until the button is near the
 * bottom of the screen — the language picker on the onboarding, on a phone,
 * where the list opened downward into the fold and the options simply could
 * not be reached. Measured at the moment of opening rather than guessed from
 * a breakpoint: what decides it is the distance to the bottom of the viewport,
 * and a keyboard coming up changes that without the width changing at all.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from 'react';

import { CheckIcon, ChevronDownIcon } from './icons';

export interface PickerOption {
  value: string;
  label: string;
}

interface Props {
  value: string;
  options: readonly PickerOption[];
  onChange: (value: string) => void;
  /** The accessible name. Where a visible `<label>` says it, pass its id instead. */
  label?: string;
  labelledBy?: string;
  /** A glyph inside the button, before the value. */
  Icon?: ComponentType;
  disabled?: boolean;
  className?: string;
  /** Shown when `value` matches nothing — a level typed by hand, say. */
  placeholder?: string;
}

export function Picker({
  value,
  options,
  onChange,
  label,
  labelledBy,
  Icon,
  disabled = false,
  className = '',
  placeholder = '',
}: Props) {
  const [open, setOpen] = useState(false);
  //: Which way the list opens. Recomputed every time it opens, never guessed
  //: from a media query: the same control is near the bottom on one screen and
  //: nowhere near it on the next.
  const [up, setUp] = useState(false);
  //: Which option the keyboard is on. Not the same as the chosen one: moving
  //: through the list must not change the value until it is committed.
  const [cursor, setCursor] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();
  const chosen = options.find((option) => option.value === value);

  const close = useCallback((focus = true) => {
    setOpen(false);
    if (focus) button.current?.focus();
  }, []);

  const show = useCallback(() => {
    setCursor(Math.max(0, options.findIndex((option) => option.value === value)));

    // What the list will want, capped the way the stylesheet caps it, plus the
    // 6px it sits off the button. Measuring the rendered list instead would
    // mean opening it downward first and correcting after, which is a visible
    // jump.
    const wanted = Math.min(options.length * 36 + 10, 264) + 6;
    const box = button.current?.getBoundingClientRect();

    if (box) {
      const below = window.innerHeight - box.bottom;
      // Only flip when going up is actually better. A control with no room on
      // either side stays downward, which is the direction people expect and
      // the one the list can scroll in.
      setUp(below < wanted && box.top > below);
    }

    setOpen(true);
  }, [options, value]);

  const pick = useCallback(
    (next: string) => {
      onChange(next);
      close();
    },
    [onChange, close],
  );

  // A press anywhere else closes it. `mousedown` and not `click`: the list
  // should be gone by the time whatever was pressed reacts, which is what
  // makes pressing a control behind it work on the first press instead of the
  // second.
  useEffect(() => {
    if (!open) return undefined;

    const away = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) close(false);
    };

    document.addEventListener('mousedown', away);

    return () => document.removeEventListener('mousedown', away);
  }, [open, close]);

  // The keyboard follows the cursor into the list, so the option under it is
  // the one Enter takes and the one a screen reader reads.
  useEffect(() => {
    if (!open) return;

    list.current?.querySelectorAll<HTMLElement>('[role="option"]')[cursor]?.focus();
  }, [open, cursor]);

  const onKeyDown = (event: KeyboardEvent) => {
    const { key } = event;

    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        show();
      }

      return;
    }

    if (key === 'Escape' || key === 'Tab') {
      // Escape abandons the change; Tab is a move to the next control, and a
      // list left hanging over the page after the keyboard has gone is a list
      // nothing can close.
      close(key === 'Escape');

      return;
    }

    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
      event.preventDefault();
      const last = options.length - 1;
      setCursor((at) => {
        if (key === 'Home') return 0;
        if (key === 'End') return last;

        return key === 'ArrowDown' ? Math.min(last, at + 1) : Math.max(0, at - 1);
      });

      return;
    }

    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      const option = options[cursor];
      if (option) pick(option.value);
    }
  };

  return (
    <div className={`picker${className ? ` ${className}` : ''}`} ref={root} onKeyDown={onKeyDown}>
      <button
        type="button"
        className={`picker-button${open ? ' is-open' : ''}`}
        ref={button}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={label}
        aria-labelledby={labelledBy}
        onClick={() => (open ? close() : show())}
      >
        {Icon && <Icon />}
        <span className="picker-value">{chosen?.label ?? placeholder}</span>
        <ChevronDownIcon />
      </button>

      {open && (
        <div
          className={`picker-list${up ? ' is-up' : ''}`}
          role="listbox"
          id={listId}
          aria-label={label}
          ref={list}
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              type="button"
              role="option"
              // Focus is moved by hand, so every option is reachable while the
              // list is open and none of them are in the page's tab order
              // after it closes.
              tabIndex={-1}
              aria-selected={option.value === value}
              className={`picker-option${option.value === value ? ' is-on' : ''}`}
              onFocus={() => setCursor(index)}
              onClick={() => pick(option.value)}
            >
              <span>{option.label}</span>
              {option.value === value && <CheckIcon />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
