/**
 * The rules a checkout field is held to, in the browser.
 *
 * They are the server's rules written a second time, and the duplication is
 * deliberate: the server's copy decides, because anybody can post whatever
 * they like to it, and this copy exists so that a mistyped digit is answered
 * by the field beside the cursor rather than by a round trip. What this file
 * has to prove is that the two copies agree — a browser that accepts what the
 * server refuses is a form that submits and then fails.
 *
 * The card rules have no server-side twin and cannot: the number is turned
 * into a token in the page and never posted. Luhn here is the only Luhn.
 */
import { describe, expect, it } from 'vitest';

import {
  digits,
  isCardNumber,
  isCnpj,
  isCpf,
  isCvv,
  isDocument,
  isEmail,
  isExpiry,
  isName,
  isPhone,
  maskCard,
  maskDocument,
  maskExpiry,
  maskPhone,
} from '../validation';

describe('the CPF field that used to take letters', () => {
  it.each([
    '12345678909',
    '123.456.789-09',
    '  123.456.789-09  ',
    '39053344705',
    '11144477735',
    '52998224725',
  ])('accepts a well-formed one: %s', (value) => {
    expect(isCpf(value)).toBe(true);
  });

  it.each(['11111111111', '00000000000', '99999999999'])(
    'refuses every repeated digit: %s',
    (value) => {
      // They satisfy the arithmetic — all eleven do — and none is real, which
      // makes them the first thing anybody types to get past a weaker check.
      expect(isCpf(value)).toBe(false);
    },
  );

  it.each([
    'abcdefghijk',
    '123.456.789-0a',
    '1234567890',
    '123456789012',
    '',
    '   ',
    '12345678900',
    '12345678908',
  ])('refuses what a length check would have let through: %s', (value) => {
    expect(isCpf(value)).toBe(false);
  });

  it('catches a transposed pair, which is the mistake people make', () => {
    expect(isCpf('12345678909')).toBe(true);
    expect(isCpf('12345678990')).toBe(false);
  });
});

describe('CNPJ', () => {
  it.each(['11222333000181', '11.222.333/0001-81', '19131243000197'])(
    'accepts a well-formed one: %s',
    (value) => {
      expect(isCnpj(value)).toBe(true);
    },
  );

  it.each(['11222333000180', '11111111111111', '1122233300018', ''])(
    'refuses the near misses: %s',
    (value) => {
      expect(isCnpj(value)).toBe(false);
    },
  );

  it('a CPF is not a CNPJ and the length decides which check runs', () => {
    expect(isDocument('12345678909')).toBe(true);
    expect(isDocument('11222333000181')).toBe(true);
    // Ten digits is neither, and must not be rescued by being tried as the
    // other kind — the bug in "try one, then the other, accept either".
    expect(isDocument('1234567890')).toBe(false);
  });
});

describe('what the masks make impossible to type', () => {
  it('a letter never reaches the CPF field', () => {
    expect(maskDocument('abc')).toBe('');
    expect(maskDocument('12a34')).toBe('123.4');
  });

  it.each([
    ['1', '1'],
    ['123', '123'],
    ['1234', '123.4'],
    ['12345678909', '123.456.789-09'],
    // Fifteen digits is capped at fourteen, which is a CNPJ — the field
    // takes either, as the server does.
    ['123456789091234', '12.345.678/9091-23'],
  ])('punctuates a CPF as it is typed: %s -> %s', (typed, shown) => {
    expect(maskDocument(typed)).toBe(shown);
  });

  it('switches to CNPJ punctuation once it is long enough to be one', () => {
    expect(maskDocument('11222333000181')).toBe('11.222.333/0001-81');
  });

  it.each([
    // No bracket until there is a third digit: punctuation inserted while
     // somebody is still on the area code is punctuation they have to
     // backspace over.
    ['31', '31'],
    ['3190000000', '(31) 9000-0000'],
    ['31900000000', '(31) 90000-0000'],
    ['319000000009999', '(31) 90000-0000'],
    ['abc', ''],
  ])('punctuates a phone: %s -> %s', (typed, shown) => {
    expect(maskPhone(typed)).toBe(shown);
  });

  it('groups a card number in fours and stops at nineteen digits', () => {
    expect(maskCard('5031433215406351')).toBe('5031 4332 1540 6351');
    expect(digits(maskCard('1'.repeat(30)))).toHaveLength(19);
    expect(maskCard('abcd')).toBe('');
  });

  it.each([
    ['1', '1'],
    ['11', '11/'],
    ['4', '04/'],
    ['1130', '11/30'],
    ['113099', '11/30'],
    ['ab', ''],
  ])('writes an expiry as MM/YY: %s -> %s', (typed, shown) => {
    // A leading digit above one can only be a single-digit month, so `4`
    // becomes `04/` on the spot rather than waiting to be rejected.
    expect(maskExpiry(typed)).toBe(shown);
  });
});

describe('the card, which the server never sees', () => {
  it.each([
    '5031433215406351',
    '5031 4332 1540 6351',
    '4235647728025682',
    '378282246310005',
  ])('accepts a number that satisfies Luhn: %s', (value) => {
    expect(isCardNumber(value)).toBe(true);
  });

  it.each([
    '5031433215406352',
    '1234567812345678',
    '5031433215406350',
    '',
    'abcdabcdabcdabcd',
    '1'.repeat(20),
  ])('refuses one that does not: %s', (value) => {
    expect(isCardNumber(value)).toBe(false);
  });

  it('catches a transposed pair', () => {
    expect(isCardNumber('5031433215406351')).toBe(true);
    expect(isCardNumber('5031433215403651')).toBe(false);
  });

  const january = new Date(2026, 0, 15);

  it.each(['02/26', '12/30', '01/26'])('accepts an expiry still ahead: %s', (value) => {
    expect(isExpiry(value, january)).toBe(true);
  });

  it('a card is good through the whole of its expiry month', () => {
    // Rejecting one on the first of the month it names turns a working card
    // into a support ticket.
    expect(isExpiry('01/26', new Date(2026, 0, 31))).toBe(true);
    expect(isExpiry('01/26', new Date(2026, 1, 1))).toBe(false);
  });

  it.each(['12/25', '00/30', '13/30', '1/30', '', '99/99'])(
    'refuses an impossible or past one: %s',
    (value) => {
      expect(isExpiry(value, january)).toBe(false);
    },
  );

  it('refuses a year far enough ahead to be a typo', () => {
    expect(isExpiry('11/99', january)).toBe(false);
  });

  it.each(['123', '1234'])('accepts a CVV of three or four digits: %s', (value) => {
    expect(isCvv(value)).toBe(true);
  });

  it.each(['12', '12345', '', 'abc'])('refuses anything else: %s', (value) => {
    expect(isCvv(value)).toBe(false);
  });
});

describe('name and e-mail, which reach a third party', () => {
  it.each([
    'Ana Paula Souza',
    "Maria D'Ávila",
    'Jean-Luc Picard',
    'José da Silva Jr.',
    '이수진',
  ])('accepts a name people have: %s', (value) => {
    expect(isName(value)).toBe(true);
  });

  it.each([
    'A1',
    'Ana 2',
    'X',
    '',
    '   ',
    'Ana <script>alert(1)</script>',
    'Ana\nBcc: someone@example.com',
    'Ana\r\nContent-Type: text/html',
    "Ana'; DROP TABLE purchases; --",
    'Ana${jndi:ldap://x}',
    'A'.repeat(121),
  ])('refuses one that is not, or carries something else: %s', (value) => {
    // This string is forwarded to a payment provider and printed on a bank
    // statement. A field that takes a newline is one somebody puts a header in.
    expect(isName(value)).toBe(false);
  });

  it.each(['ana@example.com', 'a.b+c@sub.example.co.uk', "o'brien@example.com"])(
    'accepts a real address: %s',
    (value) => {
      expect(isEmail(value)).toBe(true);
    },
  );

  it.each([
    'nope',
    'a@b',
    'a b@example.com',
    '',
    '"><script>@b.co',
    'a@b.co\nBcc: someone@example.com',
    'a@b.co, other@example.com',
    `${'a'.repeat(250)}@b.co`,
  ])('refuses one that is not: %s', (value) => {
    expect(isEmail(value)).toBe(false);
  });
});

describe('the phone, which the provider scores and does not require', () => {
  it.each(['', '3190000000', '31900000000', '(31) 90000-0000'])(
    'accepts empty, ten digits or eleven: %s',
    (value) => {
      expect(isPhone(value)).toBe(true);
    },
  );

  it.each(['123', '1'.repeat(12), '9'])('refuses anything between: %s', (value) => {
    expect(isPhone(value)).toBe(false);
  });
});
