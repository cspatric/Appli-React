/**
 * Paying for a plan.
 *
 * Neither method leaves the page. A Pix comes back as an image and a string,
 * and this polls until the provider says the money arrived. A card comes back
 * already decided -- the number was turned into a token in the browser, so the
 * server charged it in the same request and answered `paid` or `refused`.
 *
 * The card path therefore has no polling and no waiting, with one exception:
 * an issuer that wants to review the charge answers `refused` from this
 * endpoint's point of view but may still approve it later, and the webhook is
 * what settles that. It is rare enough not to have a screen of its own.
 *
 * The polling stops on unmount. Without that, closing the checkout leaves a
 * timer asking about a purchase nobody is looking at, every four seconds,
 * forever.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { api, type CheckoutRequest, type CheckoutResponse } from '../api/client';

export const POLL_INTERVAL_MS = 4000;

/** Fifteen minutes, which outlasts the Pix window the provider gives. */
export const MAX_POLLS = 225;

export type Stage = 'idle' | 'opening' | 'pix' | 'paid' | 'error';

export interface CheckoutFlow {
  stage: Stage;
  charge: CheckoutResponse | null;
  error: string | null;
  open: (body: Partial<CheckoutRequest>) => Promise<void>;
  cancel: () => void;
}

export function useCheckout(onPaid: () => void): CheckoutFlow {
  const [stage, setStage] = useState<Stage>('idle');
  const [charge, setCharge] = useState<CheckoutResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
    };
  }, []);

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const follow = useCallback(
    async (purchaseId: string) => {
      for (let attempt = 0; attempt < MAX_POLLS; attempt += 1) {
        await wait(POLL_INTERVAL_MS);
        if (!alive.current) return;

        const state = await api.checkoutStatus(purchaseId).catch(() => null);

        if (state?.status === 'paid') {
          setStage('paid');
          onPaid();

          return;
        }
      }
    },
    [onPaid],
  );

  const open = useCallback(
    async (body: Partial<CheckoutRequest>) => {
      setStage('opening');
      setError(null);

      try {
        const answer = await api.checkout(body);

        if (!alive.current) return;

        // There used to be a `redirect` branch here, sending the browser to a
        // hosted checkout page. The server cannot answer that any more: the
        // provider's statuses are `pix_pending`, `paid`, `refused` and
        // `fulfilled`, and the money is taken in this page. A branch on a value
        // that can never arrive is a branch nobody will ever see run.

        // `fulfilled` is an instance with no provider configured, which grants
        // the credits and charges nothing. `paid` is a card that went through
        // in this request. Both are done, and neither has anything to poll.
        if (answer.status === 'fulfilled' || answer.status === 'paid') {
          setCharge(answer);
          setStage('paid');
          onPaid();

          return;
        }

        // A refused card. Not an exception -- the request succeeded and the
        // answer is "no" -- so it goes back as a message on the form the buyer
        // is still looking at, with the fields intact to try another card.
        if (answer.status === 'refused') {
          setCharge(answer);
          setStage('idle');
          setError(answer.message || 'O cartão foi recusado. Nada foi cobrado.');

          return;
        }

        setCharge(answer);
        setStage('pix');
        void follow(answer.purchase_id);
      } catch (failure) {
        if (!alive.current) return;
        setStage('error');
        setError(failure instanceof Error ? failure.message : 'Não consegui abrir o pagamento.');
      }
    },
    [follow, onPaid],
  );

  /**
   * Throw away whatever is open, and tell the provider so.
   *
   * Clearing the state alone was not enough once the QR code could be
   * abandoned: an unpaid Pix stays payable, so a code somebody had already
   * screenshotted could be paid a day after they gave up and used a card --
   * two payments, one plan, and the second with nothing waiting for it. The
   * server cancels the charge; this only has to ask.
   *
   * Fire and forget, deliberately. The buyer is switching payment method or
   * closing a page, and neither should wait on a network call whose failure
   * changes nothing they can see. The charge expires on its own if the
   * request never lands.
   */
  const cancel = useCallback(() => {
    const open = charge;

    setStage('idle');
    setCharge(null);
    setError(null);

    if (open && open.status === 'pix_pending') {
      void api.closeCheckout(open.purchase_id).catch(() => undefined);
    }
  }, [charge]);

  return { stage, charge, error, open, cancel };
}
