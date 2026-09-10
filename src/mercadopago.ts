/**
 * Turning a card into a token, in the browser, so the number never leaves it.
 *
 * The card fields are ours -- plain inputs, styled like the rest of the
 * application -- and what happens to what somebody types in them is not: the
 * pan and the CVV go from this page straight to Mercado Pago over their SDK,
 * and what comes back is a single-use token. The server that charges the card
 * never sees the number.
 *
 * That is the large half of the problem and not all of it: the number does
 * pass through this page's DOM, which is SAQ A-EP. Mercado Pago's hosted
 * fields (`mp.fields.create`) put each input in an iframe of theirs and reach
 * SAQ A, at the cost of styling the inputs through their API rather than with
 * the stylesheet. Swapping to them changes this file and the card block in
 * `Checkout.tsx` and nothing else -- the token the rest of the flow expects is
 * the same token.
 *
 * **The script is loaded when the card tab is opened, not before.** It is a
 * third-party script on every page load otherwise, for a payment method most
 * visitors never choose, and it fingerprints the device -- which is a fair
 * thing to do to somebody about to type a card number into your site and not a
 * fair thing to do to everybody who reads the landing page.
 *
 * **A token is single-use.** It dies the moment it is charged, and a refused
 * card cannot be retried with the same one. That is why the component
 * tokenises on submit rather than on blur: the token has to be the one made
 * for the attempt being made.
 */

/** Their SDK, narrowed to the three things this application asks it for. */
interface MercadoPagoSdk {
  createCardToken(card: CardFields): Promise<{ id?: string; error?: unknown }>;
  getPaymentMethods(options: { bin: string }): Promise<{ results?: PaymentMethod[] }>;
  getIssuers(options: { paymentMethodId: string; bin: string }): Promise<Issuer[]>;
}

interface PaymentMethod {
  id: string;
  payment_type_id?: string;
  additional_info_needed?: string[];
}

interface Issuer {
  id: string;
  name?: string;
}

interface CardFields {
  cardNumber: string;
  cardholderName: string;
  cardExpirationMonth: string;
  cardExpirationYear: string;
  securityCode: string;
  identificationType: string;
  identificationNumber: string;
}

declare global {
  interface Window {
    MercadoPago?: new (key: string, options?: { locale?: string }) => MercadoPagoSdk;
    MP_DEVICE_SESSION_ID?: string;
  }
}

const SDK_URL = 'https://sdk.mercadopago.com/js/v2';

/** One load per page, however many times the card tab is opened and closed. */
let loading: Promise<void> | null = null;
let sdk: MercadoPagoSdk | null = null;
let loadedKey = '';

function loadScript(): Promise<void> {
  if (loading) return loading;

  loading = new Promise<void>((resolve, reject) => {
    if (window.MercadoPago) {
      resolve();

      return;
    }

    const tag = document.createElement('script');
    tag.src = SDK_URL;
    tag.async = true;
    tag.onload = () => resolve();
    // Rejecting rather than hanging: an ad blocker or a captive portal takes
    // this script out, and a card tab that spins forever is worse than one
    // that says to use Pix.
    tag.onerror = () => {
      loading = null;
      reject(new Error('sdk-blocked'));
    };
    document.head.appendChild(tag);
  });

  return loading;
}

/** The SDK, initialised with this deployment's publishable key. */
export async function mercadoPago(publicKey: string): Promise<MercadoPagoSdk> {
  await loadScript();

  const Sdk = window.MercadoPago;

  if (!Sdk) throw new Error('sdk-blocked');

  // Re-initialised when the key changes, which in practice means never -- but
  // a cached instance built with a stale key fails at tokenisation with an
  // error about the card, which is the wrong place to look.
  if (!sdk || loadedKey !== publicKey) {
    sdk = new Sdk(publicKey, { locale: 'pt-BR' });
    loadedKey = publicKey;
  }

  return sdk;
}

export interface CardInput {
  number: string;
  holder: string;
  /** `MM/AA` or `MM/AAAA`, as typed. */
  expiry: string;
  cvv: string;
  document: string;
}

export interface Tokenised {
  token: string;
  method: string;
  issuer: string;
  deviceId: string;
}

export function digits(value: string): string {
  return value.replace(/\D+/g, '');
}

/**
 * What the brand of a card is, from the first eight digits.
 *
 * Mercado Pago would rather be told than guess, and the page has to ask
 * anyway: the answer decides which instalment options exist. Six digits was
 * the old BIN length and eight is the current one; their endpoint accepts
 * either, and short numbers simply have no answer yet.
 */
export async function identify(
  publicKey: string,
  number: string,
): Promise<{ method: string; issuer: string }> {
  const bin = digits(number).slice(0, 8);

  if (bin.length < 6) return { method: '', issuer: '' };

  const client = await mercadoPago(publicKey);
  const methods = await client.getPaymentMethods({ bin });
  const method = methods.results?.[0]?.id ?? '';

  if (!method) return { method: '', issuer: '' };

  // Not every brand has issuers to choose between, and asking for ones that do
  // not exist answers an empty list rather than an error. Either way the id is
  // optional on the charge.
  const issuers = await client.getIssuers({ paymentMethodId: method, bin }).catch(() => []);

  return { method, issuer: issuers[0]?.id ?? '' };
}

/** Two-digit years as typed become the four digits the SDK wants. */
export function expiryParts(expiry: string): { month: string; year: string } {
  const [month = '', year = ''] = digits(expiry).length >= 3
    ? [digits(expiry).slice(0, 2), digits(expiry).slice(2)]
    : ['', ''];

  return { month, year: year.length === 2 ? `20${year}` : year };
}

/**
 * The card, as a token.
 *
 * Throws with a short reason rather than the SDK's own error shape: their
 * failures come back as a list of codes about individual fields, and what the
 * page needs to say is which field to look at.
 */
export async function tokenise(publicKey: string, card: CardInput): Promise<Tokenised> {
  const client = await mercadoPago(publicKey);
  const { month, year } = expiryParts(card.expiry);
  const document = digits(card.document);

  const answer = await client.createCardToken({
    cardNumber: digits(card.number),
    cardholderName: card.holder.trim(),
    cardExpirationMonth: month,
    cardExpirationYear: year,
    securityCode: digits(card.cvv),
    identificationType: document.length === 14 ? 'CNPJ' : 'CPF',
    identificationNumber: document,
  });

  if (!answer?.id) throw new Error('card-rejected');

  const { method, issuer } = await identify(publicKey, card.number).catch(
    () => ({ method: '', issuer: '' }),
  );

  return {
    token: answer.id,
    method,
    issuer,
    // Left in the page by the SDK. Absent is not an error -- it means the
    // script had no chance to run yet -- and forwarding it when it exists
    // raises the approval rate for nothing.
    deviceId: window.MP_DEVICE_SESSION_ID ?? '',
  };
}
