/**
 * What a checkout field has to be, and how it looks while it is being typed.
 *
 * Two jobs that belong together. **Masking** is what stops a CPF field from
 * taking letters at all -- the bug that started this -- and it works by
 * rewriting the value on every keystroke rather than by complaining
 * afterwards. **Checking** is what decides whether the button is live, and it
 * runs on the finished value.
 *
 * The rules are the server's rules, written twice. That is not a mistake to
 * be factored away: the server's copy is the one that decides, because
 * anybody can post whatever they like to it, and this copy exists so that
 * somebody who mistypes a digit finds out from the field beside their cursor
 * instead of from a round trip. Where they could drift, the server wins and
 * answers 422 — see `domain/documents.py` and `CheckoutRequest`.
 *
 * The card checks have no server-side twin at all, and cannot: the number is
 * turned into a token in this page and never posted. Luhn here is the only
 * Luhn there is.
 */

export function digits(value: string): string {
  return (value ?? '').replace(/\D+/g, '');
}

/* --- Masks ----------------------------------------------------------------
 *
 * Each takes what is in the field and returns what should be in it. They are
 * applied on change, so a letter typed into a numeric field never appears --
 * which reads as the key not working, and is exactly right.
 */

/** `000.000.000-00`, and `00.000.000/0000-00` once it is long enough to be one. */
export function maskDocument(value: string): string {
  const only = digits(value).slice(0, 14);

  if (only.length <= 11) {
    return only
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4');
  }

  return only
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3/$4')
    .replace(/^(\d{2})\.(\d{3})\.(\d{3})\/(\d{4})(\d)/, '$1.$2.$3/$4-$5');
}

/** `(31) 9000-0000` and `(31) 90000-0000`, depending on how many digits. */
export function maskPhone(value: string): string {
  const only = digits(value).slice(0, 11);

  if (only.length <= 10) {
    return only.replace(/^(\d{2})(\d)/, '($1) $2').replace(/^(\(\d{2}\) \d{4})(\d)/, '$1-$2');
  }

  return only.replace(/^(\d{2})(\d)/, '($1) $2').replace(/^(\(\d{2}\) \d{5})(\d)/, '$1-$2');
}

/** Four-digit groups. Amex is 4-6-5 in reality; grouping it in fours is
 *  wrong-looking but harmless, and getting it right needs the brand, which
 *  is not known until the provider answers. */
export function maskCard(value: string): string {
  return digits(value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** `MM/AA`, and it will not let a month past 12 be typed. */
export function maskExpiry(value: string): string {
  const only = digits(value).slice(0, 4);

  if (!only) return '';

  // A leading digit above 1 can only be a single-digit month, so `4` becomes
  // `04/` on the spot rather than waiting to be rejected.
  const month = only.length === 1 && Number(only) > 1 ? `0${only}` : only.slice(0, 2);
  const rest = only.length === 1 && Number(only) > 1 ? '' : only.slice(2);

  return rest || month.length === 2 ? `${month}/${rest}` : month;
}

/* --- Checks --------------------------------------------------------------- */

/**
 * A CPF's check digits. The same arithmetic as `domain/documents.py`.
 *
 * Every repeated digit is refused. They satisfy the maths -- all eleven of
 * them do -- and none is a real document, so they are the first thing anybody
 * types to get past a check that only adds up.
 */
export function isCpf(value: string): boolean {
  const only = digits(value);

  if (only.length !== 11 || /^(\d)\1+$/.test(only)) return false;

  const body = [...only].map(Number) as number[];

  for (const size of [9, 10]) {
    let total = 0;
    for (let i = 0; i < size; i += 1) total += body[i]! * (size + 1 - i);

    if (((total * 10) % 11) % 10 !== body[size]) return false;
  }

  return true;
}

const CNPJ_FIRST = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const CNPJ_SECOND = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

export function isCnpj(value: string): boolean {
  const only = digits(value);

  if (only.length !== 14 || /^(\d)\1+$/.test(only)) return false;

  const body = [...only].map(Number) as number[];

  for (const weights of [CNPJ_FIRST, CNPJ_SECOND]) {
    let total = 0;
    for (let i = 0; i < weights.length; i += 1) total += body[i]! * weights[i]!;

    const remainder = total % 11;

    if ((remainder < 2 ? 0 : 11 - remainder) !== body[weights.length]) return false;
  }

  return true;
}

/** A CPF or a CNPJ, whichever the length says it is meant to be. */
export function isDocument(value: string): boolean {
  const only = digits(value);

  if (only.length === 11) return isCpf(only);
  if (only.length === 14) return isCnpj(only);

  return false;
}

/**
 * The checksum every card number satisfies.
 *
 * Not a validity check -- a number can pass and belong to no account -- but
 * it catches a transposed pair, which is the mistake people make. Worth doing
 * before the number leaves the page: the provider's answer to a mistyped
 * number is a refusal, and refusals are counted against a merchant.
 */
export function isCardNumber(value: string): boolean {
  const only = digits(value);

  if (only.length < 13 || only.length > 19) return false;

  let total = 0;

  for (const [position, digit] of [...only].reverse().map(Number).entries()) {
    if (position % 2) {
      const doubled = digit * 2;
      total += doubled > 9 ? doubled - 9 : doubled;
    } else {
      total += digit;
    }
  }

  return total % 10 === 0;
}

/** A month between 01 and 12, in a year that has not passed. */
export function isExpiry(value: string, now: Date = new Date()): boolean {
  const only = digits(value);

  if (only.length !== 4) return false;

  const month = Number(only.slice(0, 2));
  const year = 2000 + Number(only.slice(2));

  if (month < 1 || month > 12) return false;

  // The last day of the month it names: a card is good through the whole of
  // its expiry month, and rejecting one on the first of that month turns a
  // working card into a support ticket.
  const expires = new Date(year, month, 1);

  // Twenty-five years is not a card, it is a typo in the year -- which is the
  // mistake a two-digit field invites.
  return expires > now && year <= now.getFullYear() + 25;
}

/** Three digits, or four on an Amex. */
export function isCvv(value: string): boolean {
  return /^\d{3,4}$/.test(digits(value));
}

/** The dot-atom form, matching the server's. Deliberately not "anything with
 *  an @": `"><script>@b.co` passed that, and this string is forwarded to a
 *  payment provider. */
const EMAIL = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

export function isEmail(value: string): boolean {
  const trimmed = (value ?? '').trim();

  return trimmed.length <= 254 && EMAIL.test(trimmed);
}

/**
 * Letters, spaces, apostrophes, hyphens and full stops. No digits anywhere,
 * and nothing that could carry a header or a tag onto a bank statement.
 *
 * `\p{L}` rather than `\w`, and this is the trap: in JavaScript `\w` is ASCII
 * even under the `u` flag, so the obvious translation of the server's rule
 * turned away "D'Ávila", "José" and "이수진" while the server accepted all
 * three. A validation pair that disagrees in that direction is worse than
 * having none — the form refuses what the API would have taken.
 */
const NAME = /^\p{L}(?:\p{L}|[ '.-])*$/u;

/**
 * One spelling per name, before anything looks at it.
 *
 * "Ávila" arrives as one code point or as an A and a combining acute,
 * depending on the keyboard. They are the same name, compare unequal, and
 * the second fails the rule above. The server normalises identically — see
 * `canonical` in `domain/payments.py`.
 */
function canonical(value: string): string {
  return (value ?? '').normalize('NFC');
}

export function isName(value: string): boolean {
  const trimmed = canonical(value).trim();

  return trimmed.length >= 2 && trimmed.length <= 120 && NAME.test(trimmed);
}

/** Ten digits with a landline area code, eleven with a mobile one. Optional:
 *  the provider scores it and does not require it. */
export function isPhone(value: string): boolean {
  const only = digits(value);

  return only.length === 0 || only.length === 10 || only.length === 11;
}
