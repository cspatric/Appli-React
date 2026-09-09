/**
 * The payment itself: a form, then either a QR code or a trip to the provider.
 *
 * Pix asks for a CPF because the provider does, and the field says so rather
 * than letting the request bounce with a message written for an operator.
 */
import { useState } from 'react';

import type { Plan } from '../api/client';
import type { CheckoutFlow } from '../hooks/useCheckout';
import { useT } from '../i18n';

function money(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

interface Props {
  plan: Plan;
  flow: CheckoutFlow;
  defaultName: string;
  defaultEmail: string;
  onClose: () => void;
}

export function Checkout({ plan, flow, defaultName, defaultEmail, onClose }: Props) {
  const t = useT();
  const [method, setMethod] = useState<'pix' | 'card'>('pix');
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState('');
  const [document, setDocument] = useState('');
  const [copied, setCopied] = useState(false);

  const charge = flow.charge;
  const missing = method === 'pix' && document.replace(/\D+/g, '').length < 11;

  const copy = async () => {
    if (!charge?.pix_code) return;

    await navigator.clipboard.writeText(charge.pix_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (flow.stage === 'paid') {
    return (
      <section className="card checkout">
        <h2>{t('checkout.paid')}</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          {plan.credits} créditos entraram na sua conta.
        </p>
        <button type="button" className="primary" style={{ marginTop: 16 }} onClick={onClose}>
          {t('checkout.back')}
        </button>
      </section>
    );
  }

  if (flow.stage === 'pix' && charge) {
    return (
      <section className="card checkout">
        <div className="card-head">
          <div>
            <h2>Pague {money(charge.cents)} no Pix</h2>
            <p className="faint">
              {charge.credits} créditos entram assim que o pagamento for confirmado.
            </p>
          </div>
          <button type="button" className="ghost small" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>

        <div className="pix">
          {charge.pix_qrcode && (
            <img
              className="pix-qr"
              src={`data:image/png;base64,${charge.pix_qrcode}`}
              alt="QR code do Pix"
            />
          )}
          <div className="pix-side">
            <label htmlFor="pix-code">{t('checkout.pixCode')}</label>
            <textarea id="pix-code" readOnly rows={4} value={charge.pix_code} />
            <button type="button" className="primary small" onClick={() => void copy()}>
              {t(copied ? 'result.copied' : 'checkout.copyCode')}
            </button>
            {charge.pix_expires_at && (
              <p className="faint">Expira em {charge.pix_expires_at.replace('T', ' ').slice(0, 16)}</p>
            )}
            <p className="faint">{t('checkout.watching')}</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="card checkout">
      <div className="card-head">
        <div>
          <h2>
            {plan.name} · {money(plan.price_cents)}
          </h2>
          <p className="faint">{plan.credits} créditos</p>
        </div>
        <button type="button" className="ghost small" onClick={onClose}>
          {t('checkout.cancel')}
        </button>
      </div>

      <div className="methods" role="radiogroup" aria-label="Forma de pagamento">
        <button
          type="button"
          role="radio"
          aria-checked={method === 'pix'}
          className={`method${method === 'pix' ? ' chosen' : ''}`}
          onClick={() => setMethod('pix')}
        >
          <strong>Pix</strong>
          <span className="faint">{t('checkout.pixNote')}</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={method === 'card'}
          className={`method${method === 'card' ? ' chosen' : ''}`}
          onClick={() => setMethod('card')}
        >
          <strong>{t('checkout.card')}</strong>
          <span className="faint">{t('checkout.cardNote')}</span>
        </button>
      </div>

      <div className="field-grid" style={{ marginTop: 16 }}>
        <label>
          {t('checkout.fullName')}
          <input type="text" value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label>
          {t('field.email')}
          <input type="text" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label>
          {t('field.phone')}
          <input
            type="text"
            value={phone}
            placeholder="(31) 90000-0000"
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
        {method === 'pix' && (
          <label>
            {t('checkout.cpf')} <span className="faint">{t('checkout.cpfWhy')}</span>
            <input
              type="text"
              value={document}
              placeholder="000.000.000-00"
              onChange={(event) => setDocument(event.target.value)}
            />
          </label>
        )}
      </div>

      {flow.error && <p className="status danger">{flow.error}</p>}

      <div className="save-bar">
        <button
          type="button"
          className="primary"
          disabled={flow.stage === 'opening' || missing}
          onClick={() => void flow.open({ plan: plan.code, method, name, email, phone, document })}
        >
          {flow.stage === 'opening'
            ? t('checkout.opening')
            : method === 'pix'
              ? t('checkout.makePix')
              : t('checkout.goToPayment')}
        </button>
        <span className="faint">
          {method === 'card'
            ? t('checkout.cardElsewhere')
            : missing
              ? t('checkout.needCpf')
              : t('checkout.codeHere')}
        </span>
      </div>
    </section>
  );
}
