/** The checkout, as somebody paying would meet it. */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import { ApiError, api } from '../api/client';

// The provider's script is a network dependency and a card number is the one
// thing that must never leave a test run. Mocked at the module boundary, which
// is also the boundary the real code treats as "not ours".
vi.mock('../mercadopago', async () => {
  const real = await vi.importActual<typeof import('../mercadopago')>('../mercadopago');

  return {
    ...real,
    tokenise: vi.fn(async () => ({
      token: 'card-token', method: 'master', issuer: '24', deviceId: 'device-1',
    })),
  };
});
import { credits, plans, profile, session, withCard } from './factories';
import { tokenise } from '../mercadopago';

function withApi(payment?: ReturnType<typeof withCard>) {
  vi.spyOn(api, 'session').mockResolvedValue(
    session({ enabled: true, authenticated: true, email: 'p@example.com', name: 'Patrick Silva' }),
  );
  vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
  vi.spyOn(api, 'profile').mockResolvedValue(profile());
  vi.spyOn(api, 'history').mockResolvedValue({ count: 0, resumes: [] });
  vi.spyOn(api, 'plans').mockResolvedValue(plans(payment));
  vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 3 }));
}

/**
 * Choosing how to pay, which is now step one.
 *
 * The fields are behind it: they differ by method -- a card asks for four
 * more -- so the form used to either show fields that did not apply or grow a
 * section when a tile was clicked. Every test that fills anything in goes
 * through here, because every person does.
 */
async function pickPix(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole('radio', { name: /Pix/ }));
}

/** Filling in a card, in the order somebody actually would. */
async function typeCard(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.type(screen.getByLabelText('Número do cartão'), '5031433215406351');
  await user.type(screen.getByLabelText('Nome impresso no cartão'), 'APRO');
  await user.type(screen.getByLabelText('Validade'), '11/30');
  await user.type(screen.getByLabelText('CVV'), '937');
  await user.type(screen.getByLabelText(/CPF/), '12345678909');
}

const PIX_ANSWER = {
  // A uuid, since purchases became addressable by one.
  purchase_id: '8',
  plan: 'search',
  credits: 50,
  cents: 5990,
  method: 'pix' as const,
  status: 'pix_pending' as const,
  pix_qrcode: 'iVBORw0KGgo=',
  pix_code: '00020101021226850014br.gov.bcb.pix',
  pix_expires_at: '2026-09-08T05:34:30',
  order_id: '113',
  order_status: '',
  message: 'Pague o Pix.',
};

/** The way to the plans: the balance in the top bar, which is where it is. */
async function goToPlans(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: /créditos\. Comprar mais\./ }));
}

async function openCheckout(user: ReturnType<typeof userEvent.setup>) {
  await goToPlans(user);
  // Awaited, and with room: the plans screen is fetched on demand now, since
  // the front page should not download the checkout. What is being waited for
  // is a module arriving rather than a render settling, and on a loaded
  // machine that is longer than the default second.
  await user.click(
    await screen.findByRole('button', { name: 'Comprar' }, { timeout: 4000 }),
  );
}

/**
 * Watch `location.assign` without taking the rest of `location` away.
 *
 * It used to be replaced wholesale with `{ assign, hash: '' }`, which was fine
 * while routing lived in the fragment and this test never navigated. It is not
 * fine now: the router reads `location.pathname`, so a stand-in without one
 * sent every page in this test to the profile — and, because the stand-in was
 * never put back, the three tests after it as well.
 *
 * So the stand-in reads through to the real object for everything but `assign`.
 * It has to be a plain object rather than a `Proxy`: jsdom defines `assign` as
 * an unforgeable own property, and a proxy handing back anything else for it
 * breaks the invariant and throws on the very access this is here to watch.
 *
 * Restored in `afterEach`, because leaving it installed is the bug above.
 */

let restoreLocation: (() => void) | null = null;

describe('which plan is being paid for', () => {
  // Wrapped, not passed by reference. `withApi` takes an optional argument
  // now, and a hook function with an arity Vitest recognises gets handed its
  // deprecated `done` callback as the first one -- which arrived here as the
  // payment config, reached React as a state updater, and crashed the shell
  // with a message about `done()` raised from inside `useState`.
  beforeEach(() => withApi());

  it('is in the address, so the form can be linked to and reloaded', async () => {
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);

    expect(window.location.pathname).toBe('/plans/search');
  });

  it('opens straight from that address', async () => {
    window.history.pushState(null, '', '/plans/search');

    render(<App />);

    expect(await screen.findByRole('heading', { name: /Busca ativa/ })).toBeInTheDocument();
  });

  it('and closing it puts the catalogue back in the address', async () => {
    // Which is what makes the back button work: the form is a place, not a
    // flag held beside one.
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(window.location.pathname).toBe('/plans');
  });

  it('draws the catalogue for a plan that is no longer sold', async () => {
    // A stale link is not an error worth a screen of its own: the page it was
    // trying to reach is one click away on the list it falls back to.
    window.history.pushState(null, '', '/plans/a-plan-that-was-retired');

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Busca ativa' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Comprar' })).toBeInTheDocument();
  });
});

beforeEach(() => {
  window.history.pushState(null, '', '/');
});

afterEach(() => {
  restoreLocation?.();
  restoreLocation = null;
});

describe('choosing a plan', () => {
  it('opens the checkout instead of charging blind', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);

    // The price is formatted with a non-breaking space by toLocaleString, so
    // the assertion is on the plan and the digits rather than on the spacing.
    const heading = screen.getByRole('heading', { name: /Busca ativa/ });
    expect(heading).toBeInTheDocument();
    expect(heading.textContent).toContain('59,90');
  });

  it('offers Pix and card, with Pix first', async () => {
    withApi(withCard());
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);

    const methods = within(screen.getByRole('radiogroup', { name: 'Forma de pagamento' }));
    expect(methods.getByRole('radio', { name: /Pix/ })).toHaveAttribute('aria-checked', 'true');
    expect(methods.getByRole('radio', { name: /Cartão de crédito ou débito/ })).toBeInTheDocument();
  });

  it('offers Pix alone where no provider can tokenise a card', async () => {
    // A card tab with no publishable key behind it collects a number that
    // cannot be charged, and finding that out after typing it is worse than
    // never being offered.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);

    const methods = within(screen.getByRole('radiogroup', { name: 'Forma de pagamento' }));
    expect(methods.getByRole('radio', { name: /Pix/ })).toBeInTheDocument();
    expect(methods.queryByRole('radio', { name: /Cartão/ })).not.toBeInTheDocument();
  });

  it('fills in who is signed in', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await pickPix(user);

    expect(screen.getByLabelText('Nome completo')).toHaveValue('Patrick Silva');
    expect(screen.getByLabelText('E-mail')).toHaveValue('p@example.com');
  });
});

describe('paying with Pix', () => {
  it('will not generate one without a CPF', async () => {
    // The provider demands it, and bouncing off their API returns a message
    // written for an operator.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await pickPix(user);

    expect(screen.getByRole('button', { name: 'Gerar Pix' })).toBeDisabled();
    expect(screen.getByText('Confira os campos marcados.')).toBeInTheDocument();
  });

  it('shows the QR code and the copy-and-paste string', async () => {
    withApi();
    const checkout = vi.spyOn(api, 'checkout').mockResolvedValue(PIX_ANSWER);
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await pickPix(user);
    await user.type(screen.getByLabelText(/CPF/), '123.456.789-09');
    await user.click(screen.getByRole('button', { name: 'Gerar Pix' }));

    expect(await screen.findByAltText('QR code do Pix')).toHaveAttribute(
      'src', 'data:image/png;base64,iVBORw0KGgo=',
    );
    expect(screen.getByLabelText('Pix copia e cola')).toHaveValue(PIX_ANSWER.pix_code);
    expect(checkout.mock.calls[0]![0]).toMatchObject({ plan: 'search', method: 'pix' });
  });

  it('polls until the money arrives, then says so', async () => {
    withApi();
    vi.spyOn(api, 'checkout').mockResolvedValue(PIX_ANSWER);
    vi.spyOn(api, 'checkoutStatus')
      .mockResolvedValueOnce({ status: 'awaiting_payment', balance: 3 })
      .mockResolvedValue({ status: 'paid', balance: 53 });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    render(<App />);
    await openCheckout(user);
    await pickPix(user);
    await user.type(screen.getByLabelText(/CPF/), '12345678909');
    await user.click(screen.getByRole('button', { name: 'Gerar Pix' }));
    await screen.findByAltText('QR code do Pix');

    await vi.advanceTimersByTimeAsync(9000);

    expect(await screen.findByRole('heading', { name: 'Pagamento confirmado' })).toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe('paying with a card', () => {
  // A test lived here for the hosted-redirect checkout: the client read a
  // `redirect` status and a `checkout_url` and sent the browser away. The
  // server cannot answer either any more — a card settles in this page and the
  // statuses are `pix_pending`, `paid`, `refused` and `fulfilled` — so the test
  // was asserting a journey that no longer exists. Whatever the card flow does
  // now deserves its own test; this one could only pass by mocking a response
  // the API cannot produce.

  it('asks for the card in the page, and for a CPF with it', async () => {
    // Both are needed now. The CPF is not a Pix quirk -- both providers score
    // the buyer and both refuse a payment without a document.
    withApi(withCard());
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));

    expect(screen.getByLabelText('Número do cartão')).toBeInTheDocument();
    expect(screen.getByLabelText('CVV')).toBeInTheDocument();
    expect(screen.getByLabelText(/CPF/)).toBeInTheDocument();
  });

  it('will not send an incomplete card', async () => {
    withApi(withCard());
    const charge = vi.spyOn(api, 'checkout');
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));
    await user.type(screen.getByLabelText('Número do cartão'), '5031433215406351');

    expect(screen.getByRole('button', { name: 'Pagar com cartão' })).toBeDisabled();
    expect(charge).not.toHaveBeenCalled();
  });

  it('sends the token and never the number', async () => {
    // The assertion this whole arrangement exists for: whatever reaches the
    // server, the card is not in it.
    withApi(withCard());
    const charge = vi.spyOn(api, 'checkout').mockResolvedValue({
      ...PIX_ANSWER, method: 'card', status: 'paid', pix_qrcode: '', pix_code: '',
      message: 'Pagamento aprovado.',
    });
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));
    await typeCard(user);
    await user.click(screen.getByRole('button', { name: 'Pagar com cartão' }));

    await waitFor(() => expect(charge).toHaveBeenCalled());

    const sent = JSON.stringify(charge.mock.calls[0]![0]);

    expect(charge.mock.calls[0]![0]).toMatchObject({
      method: 'card', card_token: 'card-token', card_method: 'master', device_id: 'device-1',
    });
    expect(sent).not.toContain('5031433215406351');
    // A CVV that is not a substring of the CPF beside it. `123` was, and the
    // assertion then failed on the document rather than on a leaked card.
    expect(sent).not.toContain('937');
  });

  it('says so when the charge goes through, in the same screen', async () => {
    withApi(withCard());
    vi.spyOn(api, 'checkout').mockResolvedValue({
      ...PIX_ANSWER, method: 'card', status: 'paid', pix_qrcode: '', pix_code: '',
      message: 'Pagamento aprovado.',
    });
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));
    await typeCard(user);
    await user.click(screen.getByRole('button', { name: 'Pagar com cartão' }));

    expect(await screen.findByText(/créditos entraram na sua conta/)).toBeInTheDocument();
  });

  it('keeps the form when the card is refused, so another can be tried', async () => {
    // A refusal is an answer, not an exception: the request succeeded and it
    // said no. Losing the form would make somebody retype everything.
    withApi(withCard());
    vi.spyOn(api, 'checkout').mockResolvedValue({
      ...PIX_ANSWER, method: 'card', status: 'refused', pix_qrcode: '', pix_code: '',
      message: 'O cartão foi recusado. Nada foi cobrado.',
    });
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));
    await typeCard(user);
    await user.click(screen.getByRole('button', { name: 'Pagar com cartão' }));

    expect(await screen.findByText(/recusado/)).toBeInTheDocument();
    expect(screen.getByLabelText('Número do cartão')).toBeInTheDocument();
  });

  it('says to use Pix when the provider script cannot load', async () => {
    // An ad blocker or a captive portal. A tab that spins forever is worse
    // than one that says what else to do.
    withApi(withCard());
    const charge = vi.spyOn(api, 'checkout');
    vi.mocked(tokenise).mockRejectedValueOnce(new Error('sdk-blocked'));
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));
    await typeCard(user);
    await user.click(screen.getByRole('button', { name: 'Pagar com cartão' }));

    expect(await screen.findByText(/bloqueando/)).toBeInTheDocument();
    expect(charge).not.toHaveBeenCalled();
  });

  it('warns when the deployment is still on test credentials', async () => {
    withApi(withCard({ test_mode: true }));
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);

    expect(screen.getByText(/nenhum pagamento aqui movimenta dinheiro/)).toBeInTheDocument();
  });
});

describe('when it goes wrong', () => {
  it('says what the server said, and keeps the form', async () => {
    withApi();
    vi.spyOn(api, 'checkout').mockRejectedValue(
      new ApiError(502, 'Não consegui abrir o pagamento agora.'),
    );
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await pickPix(user);
    await user.type(screen.getByLabelText(/CPF/), '12345678909');
    await user.click(screen.getByRole('button', { name: 'Gerar Pix' }));

    expect(await screen.findByText('Não consegui abrir o pagamento agora.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome completo')).toBeInTheDocument();
  });

  it('a demo instance says nothing was charged', async () => {
    withApi();
    vi.spyOn(api, 'checkout').mockResolvedValue({
      ...PIX_ANSWER,
      status: 'fulfilled',
      message: 'Créditos liberados sem cobrança: nenhum meio de pagamento configurado.',
    });
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await pickPix(user);
    await user.type(screen.getByLabelText(/CPF/), '12345678909');
    await user.click(screen.getByRole('button', { name: 'Gerar Pix' }));

    // The name of this test, at last. It asserted "Pagamento confirmado" --
    // the same words a real payment gets -- which is what a server with no
    // provider configured was telling people while handing out credits for
    // nothing, and it threw away the server's own sentence saying so.
    expect(
      await screen.findByRole('heading', { name: 'Créditos liberados sem cobrança' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/nenhum meio de pagamento configurado/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Pagamento confirmado' })).not.toBeInTheDocument();
  });

  it('revokes an abandoned Pix when the buyer switches to a card', async () => {
    // The one with money on it. An unpaid Pix stays payable: a QR code still
    // sitting in a banking app can be paid a day after somebody gave up and
    // used a card -- two payments, one plan, and the second arriving with
    // nothing waiting for it. Leaving it on screen invites paying both.
    withApi(withCard());
    vi.spyOn(api, 'checkout').mockResolvedValue(PIX_ANSWER);
    const closed = vi.spyOn(api, 'closeCheckout').mockResolvedValue({ status: 'cancelled' });
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await pickPix(user);
    await user.type(screen.getByLabelText(/CPF/), '12345678909');
    await user.click(screen.getByRole('button', { name: 'Gerar Pix' }));

    expect(await screen.findByAltText('QR code do Pix')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));

    expect(screen.queryByAltText('QR code do Pix')).not.toBeInTheDocument();
    expect(closed).toHaveBeenCalledWith(PIX_ANSWER.purchase_id);
  });

  it('does not revoke anything when nothing was opened', async () => {
    // Switching method before generating a Pix must not post a cancellation
    // for a purchase that does not exist.
    withApi(withCard());
    const closed = vi.spyOn(api, 'closeCheckout');
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await pickPix(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));

    expect(closed).not.toHaveBeenCalled();
  });

  it('a real payment does say it was paid', async () => {
    withApi(withCard());
    vi.spyOn(api, 'checkout').mockResolvedValue({
      ...PIX_ANSWER, method: 'card', status: 'paid', pix_qrcode: '', pix_code: '',
      message: 'Pagamento aprovado.',
    });
    const user = userEvent.setup();

    render(<App />);
    await openCheckout(user);
    await user.click(screen.getByRole('radio', { name: /Cartão de crédito ou débito/ }));
    await typeCard(user);
    await user.click(screen.getByRole('button', { name: 'Pagar com cartão' }));

    expect(
      await screen.findByRole('heading', { name: 'Pagamento confirmado' }),
    ).toBeInTheDocument();
  });
});
