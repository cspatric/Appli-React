/**
 * The invite page, and the code surviving the trip from a link to a sign-up.
 *
 * The storage half is where the bugs would be: the code is read at one moment,
 * spent at another, and between them somebody reloads. So most of this is about
 * where it lives rather than about what the page draws.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import { api } from '../api/client';
import { credits, insight, plans, profile, session, templates } from './factories';
import { captureReferral, clearReferral, pendingReferral } from '../referral';

function withApi() {
  vi.spyOn(api, 'session').mockResolvedValue(session({ authenticated: true, email: 'p@x.com' }));
  vi.spyOn(api, 'providers').mockResolvedValue({ enabled: false, providers: [] });
  vi.spyOn(api, 'profile').mockResolvedValue(profile());
  vi.spyOn(api, 'history').mockResolvedValue({ count: 0, resumes: [] });
  vi.spyOn(api, 'plans').mockResolvedValue(plans());
  vi.spyOn(api, 'credits').mockResolvedValue(credits({ enabled: false, balance: null }));
  vi.spyOn(api, 'templates').mockResolvedValue(templates());
  vi.spyOn(api, 'readPosting').mockResolvedValue(insight());
}

const summary = (over = {}) => ({
  code: 'ABCD2345',
  link: 'http://localhost:5000/?ref=ABCD2345',
  reward: 5,
  rewarded: 0,
  pending: 0,
  earned: 0,
  invited: [],
  ...over,
});

describe('the referral code, from a link to a sign-up', () => {
  beforeEach(() => {
    // The referral code, and only it: the suite's setup puts a flag beside
    // it that keeps the referral advert from opening over every render.
    //
    // Cleared through `clearReferral` rather than by reaching into storage:
    // the code moved into a cookie, so removing a `sessionStorage` key stopped
    // removing anything and one test's code leaked into the next.
    clearReferral();
    window.sessionStorage.removeItem('ref');
    // The sign-in form has its own address now: `/` is the front page, which is
    // what a stranger should meet first. These tests are about what the form
    // does with a referral, so they start where the form is -- and with a clean
    // query string, which is what the first one is checking.
    window.history.replaceState(null, '', '/login');
  });

  it('is taken out of the address bar as soon as it is read', () => {
    // Left there, it travels into whatever the person shares next — and a link
    // copied out of the bar would attribute their friends to whoever invited
    // them.
    window.history.replaceState(null, '', '/?ref=ABCD2345');

    captureReferral();

    expect(window.location.search).toBe('');
    expect(pendingReferral()).toBe('ABCD2345');
  });

  it('outlives the tab, which is the whole reason it is a cookie', () => {
    window.history.replaceState(null, '', '/?ref=ABCD2345');
    captureReferral();

    // What `sessionStorage` used to throw away at this exact point: most people
    // read a landing page in one visit and sign up in another.
    window.sessionStorage.clear();

    expect(pendingReferral()).toBe('ABCD2345');
  });

  it('survives a reload, which is the whole reason it is stored', () => {
    window.history.replaceState(null, '', '/?ref=ABCD2345');
    captureReferral();

    // A second boot, with nothing in the URL any more.
    captureReferral();

    expect(pendingReferral()).toBe('ABCD2345');
  });

  it('keeps nothing that is not a code', () => {
    window.history.replaceState(null, '', '/?ref=' + encodeURIComponent("'; DROP TABLE users;--"));

    captureReferral();

    expect(pendingReferral()).toBe('');
  });

  it('is spent once and then gone', () => {
    window.history.replaceState(null, '', '/?ref=ABCD2345');
    captureReferral();

    clearReferral();

    expect(pendingReferral()).toBe('');
  });

  it('reaches the server when somebody registers', async () => {
    vi.spyOn(api, 'session').mockResolvedValue(session({ authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    const register = vi.spyOn(api, 'register').mockResolvedValue(session({ authenticated: true }));
    // An invite link lands on the front page, which is where a link sent to
    // somebody who has never heard of this should land. The code is taken out
    // of the address on arrival and has to survive the click through to the
    // form -- which is the whole thing this test is about.
    window.history.replaceState(null, '', '/?ref=ABCD2345');
    captureReferral();
    const user = userEvent.setup();

    render(<App />);
    const bar = await screen.findByRole('banner');
    await user.click(within(bar).getByRole('button', { name: 'Começar agora' }));
    await user.type(await screen.findByLabelText('E-mail'), 'novo@x.com');
    await user.type(screen.getByLabelText('Senha'), 'senha-secreta');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() =>
      expect(register).toHaveBeenCalledWith('novo@x.com', 'senha-secreta', '', 'ABCD2345'),
    );
  });

  it('and the gate says they were invited', async () => {
    vi.spyOn(api, 'session').mockResolvedValue(session({ authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    window.history.replaceState(null, '', '/?ref=ABCD2345');
    captureReferral();
    const user = userEvent.setup();

    render(<App />);
    const bar = await screen.findByRole('banner');
    await user.click(within(bar).getByRole('button', { name: 'Começar agora' }));

    expect(await screen.findByText(/convidado/i)).toBeInTheDocument();
  });

  it('but says nothing to somebody who arrived on their own', async () => {
    // Shown always, it would be a promise made to everybody.
    vi.spyOn(api, 'session').mockResolvedValue(session({ authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });

    render(<App />);
    await screen.findByLabelText('E-mail');

    expect(screen.queryByText(/convidado/i)).not.toBeInTheDocument();
  });
});

describe('the invite page', () => {
  beforeEach(() => {
    // The referral code, and only it: the suite's setup puts a flag beside
    // it that keeps the referral advert from opening over every render. It
    // lives in a cookie now rather than in `sessionStorage`, because a landing
    // page read today and an account created on Thursday are not one visit.
    document.cookie = 'ref=; Path=/; Max-Age=0';
    window.history.replaceState(null, '', '/');
  });

  async function open() {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Indicar amigo' }));

    return user;
  }

  it('is a tab in the sidebar', async () => {
    withApi();
    vi.spyOn(api, 'referrals').mockResolvedValue(summary());

    await open();

    expect(await screen.findByDisplayValue('http://localhost:5000/?ref=ABCD2345')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/refer');
  });

  it('shows who bought apart from who only signed up', async () => {
    withApi();
    vi.spyOn(api, 'referrals').mockResolvedValue(
      summary({ rewarded: 2, pending: 3, earned: 10 }),
    );

    await open();

    const counts = await screen.findByText('Amigos que assinaram');
    expect(counts.closest('div')).toHaveTextContent('2');
    expect(screen.getByText('Aceitaram, ainda não assinaram').closest('div')).toHaveTextContent('3');
    expect(screen.getByText('Créditos ganhos').closest('div')).toHaveTextContent('10');
  });

  it('takes the reward from the server rather than hardcoding it', async () => {
    // The constant lives in Python. A number typed into a translation is a
    // number that goes stale the day it changes.
    withApi();
    vi.spyOn(api, 'referrals').mockResolvedValue(summary({ reward: 9 }));

    await open();

    expect(await screen.findByText(/9 créditos/)).toBeInTheDocument();
  });

  it('lists who came through the link, and who has paid off', async () => {
    withApi();
    vi.spyOn(api, 'referrals').mockResolvedValue(
      summary({
        rewarded: 1,
        pending: 1,
        invited: [
          { name: 'Bob', joined_at: '2026-09-01T10:00:00+00:00', rewarded_at: '2026-09-02T10:00:00+00:00' },
          { name: 'Carol', joined_at: '2026-09-03T10:00:00+00:00', rewarded_at: '' },
        ],
      }),
    );

    await open();

    expect(await screen.findByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
    expect(screen.getByText('Aguardando a primeira compra')).toBeInTheDocument();
  });

  it('says so when nobody has used it yet', async () => {
    withApi();
    vi.spyOn(api, 'referrals').mockResolvedValue(summary());

    await open();

    expect(await screen.findByText(/Ninguém ainda/)).toBeInTheDocument();
  });

  it('copies the link', async () => {
    withApi();
    vi.spyOn(api, 'referrals').mockResolvedValue(summary());
    const user = await open();
    // After `open`, not before: `userEvent.setup()` installs its own clipboard
    // stub, so anything defined earlier is replaced by it. And a getter in
    // jsdom, so it is defined rather than assigned.
    const write = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: write }, configurable: true,
    });

    await user.click(await screen.findByRole('button', { name: 'Copiar' }));

    expect(write).toHaveBeenCalledWith('http://localhost:5000/?ref=ABCD2345');
    expect(await screen.findByRole('button', { name: 'Copiado!' })).toBeInTheDocument();
  });

  it('falls back to selecting the text when there is no clipboard', async () => {
    // No secure context — which is what a local network install is — means
    // `navigator.clipboard` is simply not there.
    withApi();
    vi.spyOn(api, 'referrals').mockResolvedValue(summary());
    const user = await open();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('not allowed')) },
      configurable: true,
    });

    const field = await screen.findByDisplayValue('http://localhost:5000/?ref=ABCD2345');
    const select = vi.spyOn(field as HTMLInputElement, 'select');
    await user.click(screen.getByRole('button', { name: 'Copiar' }));

    await waitFor(() => expect(select).toHaveBeenCalled());
  });
});
