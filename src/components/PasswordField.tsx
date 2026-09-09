/**
 * A password input with an eye to reveal it.
 *
 * One component for every password on the site — the gate, the reset screen and
 * the three on the account page — because a reveal toggle is exactly the kind of
 * control that gets six slightly different implementations and one of them
 * forgets `autoComplete`, which is how a browser ends up offering to save the
 * wrong secret.
 *
 * **The toggle is a button, not a checkbox**, and it carries a real accessible
 * name that says which state pressing it produces. `aria-pressed` tells a
 * screen reader whether the password is currently visible, which is the part
 * somebody who cannot see the field most needs to know before typing in a room
 * with other people in it.
 *
 * **Revealing is `type="text"`.** There is no way to show a password without
 * leaving `type="password"`, and the two things that costs are worth stating:
 * the browser's own "save password" heuristics key off the type, and a revealed
 * field is spellchecked unless told not to. Hence `autoComplete` staying put on
 * both branches and `spellCheck={false}` on the input.
 *
 * **It renders bare or labelled.** The gate lays its fields out with
 * placeholders and no labels; the account page uses `<label>` in a grid. Same
 * component, so the toggle and the wiring cannot drift between them — pass
 * `label` for the second shape.
 */
import { useId, useState } from 'react';

import { useT } from '../i18n';
import { EyeIcon, EyeOffIcon } from './icons';

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** `new-password` or `current-password`. Never omitted — see the docstring. */
  autoComplete: 'new-password' | 'current-password';
  /** Renders the `<label>` shape when given, the bare shape when not. */
  label?: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  /** For the bare shape, where there is no visible label to name the field. */
  ariaLabel?: string;
}

export function PasswordField({
  value,
  onChange,
  autoComplete,
  label,
  placeholder,
  required,
  minLength,
  ariaLabel,
}: Props) {
  const t = useT();
  const [shown, setShown] = useState(false);
  const id = useId();

  const field = (
    <span className="password-field">
      <input
        id={label ? id : undefined}
        type={shown ? 'text' : 'password'}
        value={value}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        // A revealed password is a text field, and a browser will happily
        // underline it in red and offer corrections for it.
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder={placeholder}
        aria-label={label ? undefined : (ariaLabel ?? placeholder)}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className="password-eye"
        // Says what pressing it will do, not what state it is in; `aria-pressed`
        // carries the state.
        aria-label={t(shown ? 'common.hidePassword' : 'common.showPassword')}
        aria-pressed={shown}
        // Never a submit, and never a tab stop that surprises somebody typing
        // a password and pressing Enter.
        onClick={() => setShown((was) => !was)}
      >
        {shown ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </span>
  );

  if (!label) return field;

  return (
    <span className="password-labelled">
      <label htmlFor={id}>{label}</label>
      {field}
    </span>
  );
}
