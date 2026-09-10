/**
 * The payment itself: a form, then a QR code or an answer. Nobody leaves.
 *
 * **The card number is typed here and charged nowhere near here.** The fields
 * are ordinary inputs, and on submit the provider's own script in this page
 * turns what is in them into a single-use token. The pan and the CVV go from
 * the browser straight to the provider; the token is all this application's
 * server ever receives. See `mercadopago.ts`.
 *
 * Worth being precise about what that does and does not buy. It keeps the card
 * off the server entirely, which is the large half — nothing in a log, a
 * database or a backup can hold one. It does not make this page innocent of
 * the number: these are our inputs in our DOM, which is SAQ A-EP rather than
 * SAQ A. The version that reaches SAQ A is the provider's hosted fields, where
 * each input is an iframe of theirs; it is a drop-in change to this file and
 * the reason to weigh is that it costs the styling control this checkout was
 * redesigned to have.
 *
 * **The card tab only exists when it can work.** `payment.card_enabled` is the
 * server saying it has a publishable key and a secret one to match it. Without
 * both, the tab is not drawn: a card form with no SDK behind it collects a
 * number that cannot be charged, and finding that out after typing it is
 * worse than never being offered.
 *
 * Both methods ask for a CPF because both providers do, and the field says so
 * rather than letting the request bounce with a message written for an
 * operator.
 */
import { useState } from 'react';

import type { PaymentConfig, Plan } from '../api/client';
import type { CheckoutFlow } from '../hooks/useCheckout';
import { useT } from '../i18n';
import { tokenise } from '../mercadopago';
import {
  digits,
  isCardNumber,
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

function money(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

interface Props {
  plan: Plan;
  flow: CheckoutFlow;
  payment: PaymentConfig;
  defaultName: string;
  defaultEmail: string;
  onClose: () => void;
}

/**
 * Why a field is refused, under the field.
 *
 * `role="alert"` so a screen reader hears it when it appears, and nothing at
 * all when there is nothing to say -- an empty live region that is always in
 * the tree is announced as often as browsers disagree about it.
 */
function Wrong({ of }: { of?: string }) {
  if (!of) return null;

  return (
    <em className="field-wrong" role="alert">
      {of}
    </em>
  );
}

/** What the SDK could not make sense of, as a sentence about a field. */
const CARD_TROUBLE: Record<string, string> = {
  'sdk-blocked':
    'Não consegui carregar o formulário seguro de cartão. Uma extensão do navegador pode '
    + 'estar bloqueando. Tente desativá-la, ou pague no Pix.',
  'card-rejected':
    'Confira o número, a validade e o código de segurança do cartão.',
};

export function Checkout({ plan, flow, payment, defaultName, defaultEmail, onClose }: Props) {
  const t = useT();
  const [method, setMethod] = useState<'pix' | 'card'>('pix');
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState('');
  const [document, setDocument] = useState('');
  const [copied, setCopied] = useState(false);

  // The card, in this component and never anywhere else. It is not lifted into
  // the hook, not put in a form that could be autofilled to a wrong endpoint,
  // and not kept after the token is made.
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [tokenising, setTokenising] = useState(false);
  const [cardError, setCardError] = useState('');

  const charge = flow.charge;
  const cardable = Boolean(payment.card_enabled && payment.public_key);
  const paying = method === 'card';


  //: Which fields have been left, so a message appears where somebody has
  //: been and not on a form they have only started. A field shouting "invalid"
  //: at the first keystroke is a form arguing with somebody who is still
  //: typing.
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const leave = (field: string) => () => setVisited((seen) => ({ ...seen, [field]: true }));

  /**
   * Every field that is wrong, named, whether or not it is being shown yet.
   *
   * The same rules the server applies -- see `validation.ts` for why they are
   * written twice and which copy decides. Computed on every render rather
   * than stored: derived state that can disagree with the thing it is derived
   * from is a bug waiting for a keystroke.
   */
  const wrong: Record<string, string> = {};

  if (!isName(name)) wrong.name = t('invalid.name');
  if (!isEmail(email)) wrong.email = t('invalid.email');
  if (!isPhone(phone)) wrong.phone = t('invalid.phone');
  if (!isDocument(document)) wrong.document = t('invalid.document');

  if (paying) {
    if (!isCardNumber(cardNumber)) wrong.cardNumber = t('invalid.cardNumber');
    if (!isName(cardHolder)) wrong.cardHolder = t('invalid.cardHolder');
    if (!isExpiry(cardExpiry)) wrong.cardExpiry = t('invalid.cardExpiry');
    if (!isCvv(cardCvv)) wrong.cardCvv = t('invalid.cardCvv');
  }

  //: Shown only where somebody has been. `aria-invalid` follows the same
  //: rule, so a screen reader is not told about a field nobody has reached.
  const shown = (field: string): string | undefined =>
    (visited[field] ? wrong[field] : undefined);

  const busy = flow.stage === 'opening' || tokenising;
  const answered = flow.stage === 'pix' || flow.stage === 'paid';

  /**
   * Choosing how to pay, and then paying, are two steps rather than one form.
   *
   * The fields are not the same for the two methods -- a card needs four more
   * of them -- so a single form either shows fields that do not apply or
   * grows a section when a tile is clicked, and both read as the page
   * changing its mind. Choosing first is also the honest order: the method
   * decides what is being asked for.
   */
  const [step, setStep] = useState<'method' | 'details'>('method');

  /**
   * Switching method throws away whatever was open, and says so.
   *
   * Not cosmetic. A Pix that has been generated is a live charge: leaving the
   * QR on screen while somebody fills in a card invites paying both, and
   * leaving it *alive* invites paying it tomorrow from a banking app that
   * still has it. `flow.cancel` cancels it at the provider -- see
   * `useCheckout`.
   */
  function choose(next: 'pix' | 'card'): void {
    if (next !== method && answered) flow.cancel();

    setMethod(next);
    setCardError('');
    setStep('details');
  }

  //: Nothing is sent while anything is wrong. The button being dead is a
  //: better answer than a 422 for a field that was visibly empty.
  const missing = Object.keys(wrong).length > 0;

  async function pay(): Promise<void> {
    // Everything is marked as visited on submit, so pressing a dead button
    // shows every reason at once rather than nothing at all.
    setVisited({
      name: true, email: true, phone: true, document: true,
      cardNumber: true, cardHolder: true, cardExpiry: true, cardCvv: true,
    });

    if (missing) return;

    setCardError('');

    const common = { plan: plan.code, method, name, email, phone, document };

    if (!paying) {
      await flow.open(common);

      return;
    }

    // Tokenise first, and send nothing at all if it fails. The alternative --
    // post the fields and let the server sort it out -- is the one thing this
    // whole arrangement exists to prevent.
    setTokenising(true);

    try {
      const card = await tokenise(payment.public_key ?? '', {
        number: cardNumber,
        holder: cardHolder,
        expiry: cardExpiry,
        cvv: cardCvv,
        document,
      });

      await flow.open({
        ...common,
        card_token: card.token,
        card_method: card.method,
        card_issuer: card.issuer,
        device_id: card.deviceId,
      });
    } catch (failure) {
      const reason = failure instanceof Error ? failure.message : '';
      setCardError(CARD_TROUBLE[reason] ?? CARD_TROUBLE['card-rejected']!);
    } finally {
      setTokenising(false);
    }
  }

  const copy = async () => {
    if (!charge?.pix_code) return;

    await navigator.clipboard.writeText(charge.pix_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  /**
   * The right-hand column: what is being bought, and then how to pay for it.
   *
   * A second panel rather than a screen that replaces the first, which is the
   * change worth explaining. A Pix used to take the whole card over, so the QR
   * code arrived and the form -- the name, the e-mail, the CPF somebody had
   * just typed -- was gone. Anybody who wanted to check what they had entered,
   * or pay by card after all, started over.
   *
   * Now the form stays put on the left and this side answers. It also gives
   * the summary somewhere permanent to live: the plan and the price used to be
   * a heading that the Pix screen took away with everything else.
   */
  const summary = (
    <aside className="checkout-side">
      {/* Beside the total, and outside the steps: it is a fact about the
          server, true before anything is chosen, and the last thing anybody
          should discover after paying. */}
      {payment.test_mode && <p className="status">{t('checkout.testMode')}</p>}

      <div className="checkout-summary">
        <h3>{t('checkout.summary')}</h3>
        <dl>
          <div>
            <dt>{t('checkout.plan')}</dt>
            <dd>{plan.name}</dd>
          </div>
          <div>
            <dt>{t('checkout.creditsLabel')}</dt>
            <dd>{plan.credits}</dd>
          </div>
          <div className="checkout-total">
            <dt>{t('checkout.total')}</dt>
            <dd>{money(plan.price_cents)}</dd>
          </div>
        </dl>
      </div>

      {flow.stage === 'paid' && (
        <div className="checkout-state is-paid">
          {/* Two ways to arrive here and they are not the same thing. A real
              payment cleared; `fulfilled` is an instance with no provider
              configured, which grants the credits and charges nothing. Both
              used to say "Pagamento confirmado" -- so a misconfigured server
              told somebody their payment went through, and the server's own
              message saying otherwise was thrown away by this panel. */}
          <h3>{t(charge?.status === 'fulfilled' ? 'checkout.granted' : 'checkout.paid')}</h3>
          <p className="faint">
            {charge?.status === 'fulfilled'
              ? charge.message || t('checkout.grantedWhy')
              : t('checkout.creditsIn', { count: plan.credits })}
          </p>
          <button type="button" className="primary" onClick={onClose}>
            {t('checkout.back')}
          </button>
        </div>
      )}

      {flow.stage === 'pix' && charge && (
        <div className="checkout-state">
          <h3>{t('checkout.payPix', { amount: money(charge.cents) })}</h3>

          {charge.pix_qrcode && (
            <img
              className="pix-qr"
              src={`data:image/png;base64,${charge.pix_qrcode}`}
              alt={t('checkout.qrAlt')}
            />
          )}

          <label htmlFor="pix-code">{t('checkout.pixCode')}</label>
          <textarea id="pix-code" readOnly rows={3} value={charge.pix_code} />
          <button type="button" className="primary small" onClick={() => void copy()}>
            {t(copied ? 'result.copied' : 'checkout.copyCode')}
          </button>

          {charge.pix_expires_at && (
            <p className="faint">
              {t('checkout.expires', {
                when: charge.pix_expires_at.replace('T', ' ').slice(0, 16),
              })}
            </p>
          )}
          <p className="faint">{t('checkout.watching')}</p>
        </div>
      )}

      {flow.stage !== 'pix' && flow.stage !== 'paid' && (
        // Not left empty while nothing has been opened. It says what will
        // appear here, which is also the answer to "is this going to send me
        // somewhere else to pay".
        <p className="faint checkout-waiting">
          {t(paying ? 'checkout.sideCard' : 'checkout.sidePix')}
        </p>
      )}
    </aside>
  );

  return (
    <section className="card checkout">
      <div className="card-head">
        <div>
          <h2>
            {plan.name} · {money(plan.price_cents)}
          </h2>
          <p className="faint">{t('checkout.creditsCount', { count: plan.credits })}</p>
        </div>
        <button type="button" className="ghost small" onClick={onClose}>
          {t('checkout.cancel')}
        </button>
      </div>

      {/* `is-answered` is read only by the narrow layout, where the two
          columns stack: it moves the payment above the form once there is a
          payment. Before that it stays below, because a panel saying "the QR
          code appears here" is not worth pushing the fields off the screen
          for. */}
      <div className={`checkout-split${answered ? ' is-answered' : ''}`}>
        <div className="checkout-form">
          <ol className="checkout-steps">
            <li className={step === 'method' ? 'now' : 'done'}>
              <b>1</b> {t('checkout.stepMethod')}
            </li>
            <li className={step === 'details' ? 'now' : ''}>
              <b>2</b> {t('checkout.stepDetails')}
            </li>
          </ol>

          {/* Stacked rather than side by side: they are a choice to read, not
              a pair of tabs, and at half the card two tiles in a row are two
              cramped ones. */}
          <div className="methods" role="radiogroup" aria-label={t('checkout.method')}>
            <button
              type="button"
              role="radio"
              aria-checked={method === 'pix'}
              className={`method${method === 'pix' && step === 'details' ? ' chosen' : ''}`}
              onClick={() => choose('pix')}
            >
              <strong>Pix</strong>
              <span className="faint">{t('checkout.pixNote')}</span>
            </button>
            {/* Only when the server says it has both halves of a key pair. A
                tile that collects a number nothing can charge is worse than
                no tile. */}
            {cardable && (
              <button
                type="button"
                role="radio"
                aria-checked={method === 'card'}
                className={`method${method === 'card' && step === 'details' ? ' chosen' : ''}`}
                onClick={() => choose('card')}
              >
                <strong>{t('checkout.card')}</strong>
                <span className="faint">{t('checkout.cardNote')}</span>
              </button>
            )}
          </div>

          {step === 'details' && (
            <>
          <div className="field-grid" style={{ marginTop: 16 }}>
            <label>
              {t('checkout.fullName')}
              <input
                type="text"
                value={name}
                autoComplete="name"
                aria-invalid={Boolean(shown('name'))}
                onBlur={leave('name')}
                onChange={(event) => setName(event.target.value)}
              />
              <Wrong of={shown('name')} />
            </label>
            <label>
              {t('field.email')}
              <input
                type="email"
                value={email}
                autoComplete="email"
                aria-invalid={Boolean(shown('email'))}
                onBlur={leave('email')}
                onChange={(event) => setEmail(event.target.value)}
              />
              <Wrong of={shown('email')} />
            </label>
            <label>
              {t('field.phone')}
              {/* Masked on change, not checked on submit. A field that
                  rewrites what is in it cannot hold a letter, which is a
                  clearer answer than a message under it saying so. */}
              <input
                type="tel"
                value={phone}
                placeholder="(31) 90000-0000"
                inputMode="numeric"
                autoComplete="tel"
                aria-invalid={Boolean(shown('phone'))}
                onBlur={leave('phone')}
                onChange={(event) => setPhone(maskPhone(event.target.value))}
              />
              <Wrong of={shown('phone')} />
            </label>
            <label>
              {t('checkout.cpf')} <span className="faint">{t('checkout.cpfWhy')}</span>
              <input
                type="text"
                value={document}
                placeholder="000.000.000-00"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={Boolean(shown('document'))}
                onBlur={leave('document')}
                onChange={(event) => setDocument(maskDocument(event.target.value))}
              />
              <Wrong of={shown('document')} />
            </label>
          </div>

          {paying && (
            <fieldset className="card-fields">
              <legend>{t('checkout.cardData')}</legend>

              {/* `autoComplete` is on and deliberate: the browser's own card store
                  is safer than somebody reading the number off a physical card in
                  a café. `name` is omitted throughout — these inputs are never
                  submitted as a form, and a named card field is one autofill rule
                  away from being posted somewhere it should not be. */}
              <label className="wide">
                {t('checkout.cardNumber')}
                <input
                  type="text"
                  value={cardNumber}
                  placeholder="0000 0000 0000 0000"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  maxLength={23}
                  aria-invalid={Boolean(shown('cardNumber'))}
                  onBlur={leave('cardNumber')}
                  onChange={(event) => setCardNumber(maskCard(event.target.value))}
                />
                <Wrong of={shown('cardNumber')} />
              </label>

              <label className="wide">
                {t('checkout.cardHolder')}
                <input
                  type="text"
                  value={cardHolder}
                  placeholder={t('checkout.cardHolderHint')}
                  autoComplete="cc-name"
                  maxLength={120}
                  aria-invalid={Boolean(shown('cardHolder'))}
                  onBlur={leave('cardHolder')}
                  onChange={(event) => setCardHolder(event.target.value)}
                />
                <Wrong of={shown('cardHolder')} />
              </label>

              <div className="field-grid">
                <label>
                  {t('checkout.cardExpiry')}
                  <input
                    type="text"
                    value={cardExpiry}
                    placeholder="MM/AA"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    maxLength={5}
                    aria-invalid={Boolean(shown('cardExpiry'))}
                    onBlur={leave('cardExpiry')}
                    onChange={(event) => setCardExpiry(maskExpiry(event.target.value))}
                  />
                  <Wrong of={shown('cardExpiry')} />
                </label>
                <label>
                  {t('checkout.cardCvv')}
                  <input
                    type="text"
                    value={cardCvv}
                    placeholder="000"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    maxLength={4}
                    aria-invalid={Boolean(shown('cardCvv'))}
                    onBlur={leave('cardCvv')}
                    onChange={(event) => setCardCvv(digits(event.target.value))}
                  />
                  <Wrong of={shown('cardCvv')} />
                </label>
              </div>

              <p className="faint">{t('checkout.cardSafe')}</p>
            </fieldset>
          )}

          {(cardError || flow.error) && (
            <p className="status danger">{cardError || flow.error}</p>
          )}


          <div className="save-bar">
            <button
              type="button"
              className="primary"
              disabled={busy || missing}
              onClick={() => void pay()}
            >
              {busy
                ? t(tokenising ? 'checkout.checkingCard' : 'checkout.opening')
                : t(paying ? 'checkout.payCard' : 'checkout.makePix')}
            </button>
            <span className="faint">
              {missing
                ? t('checkout.needFields')
                : t(paying ? 'checkout.chargedNow' : 'checkout.codeHere')}
            </span>
          </div>
            </>
          )}
        </div>

        {summary}
      </div>
    </section>
  );
}
