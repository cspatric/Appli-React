/**
 * The first visit: the walk around the application, and the advert after it.
 *
 * Both are decided by storage, so most of what can go wrong here is a question
 * of *when* something is shown rather than of what it says — a walk that comes
 * back every morning, an advert that comes back on every click. Those are the
 * assertions.
 *
 * The suite's setup marks the walk as taken, because almost no other test is
 * about a first visit. Every test here says which of the two states it wants.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import { api } from '../api/client';
import { credits, insight, plans, profile, session, templates } from './factories';

function withApi() {
  vi.spyOn(api, 'session').mockResolvedValue(session());
  vi.spyOn(api, 'providers').mockResolvedValue({ enabled: false, providers: [] });
  vi.spyOn(api, 'profile').mockResolvedValue(profile());
  vi.spyOn(api, 'history').mockResolvedValue({ count: 0, resumes: [] });
  vi.spyOn(api, 'plans').mockResolvedValue(plans());
  vi.spyOn(api, 'credits').mockResolvedValue(credits({ enabled: true, balance: 3 }));
  vi.spyOn(api, 'templates').mockResolvedValue(templates());
  vi.spyOn(api, 'readPosting').mockResolvedValue(insight());
  vi.spyOn(api, 'referrals').mockResolvedValue({
    code: 'ABCD2345',
    link: 'http://localhost:5000/?ref=ABCD2345',
    // Ten is the server's number. The pages read it; nothing types it.
    reward: 10,
    rewarded: 0,
    pending: 0,
    earned: 0,
    invited: [],
  });
}

/** A browser that has never been shown around. */
function firstVisit() {
  window.localStorage.removeItem('tour-taken');
  window.sessionStorage.clear();
}

beforeEach(() => {
  window.history.pushState(null, '', '/');
  window.sessionStorage.clear();
});

describe('the walk around the application', () => {
  it('opens by itself on a browser that has not seen it', async () => {
    firstVisit();
    withApi();

    render(<App />);

    expect(await screen.findByText('Bem-vindo ao Appli')).toBeInTheDocument();
  });

  it('does not open again once it has been taken', async () => {
    withApi();

    render(<App />);

    await screen.findByRole('navigation', { name: 'Seções' });
    expect(screen.queryByText('Bem-vindo ao Appli')).not.toBeInTheDocument();
  });

  it('walks the four pages in order and leaves the reader on the last of them', async () => {
    firstVisit();
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await screen.findByText('Bem-vindo ao Appli');

    const next = () => user.click(screen.getByRole('button', { name: 'Próximo' }));

    await next();
    expect(await screen.findByText('Seu perfil')).toBeInTheDocument();

    await next();
    expect(await screen.findByText('Gerar currículo', { selector: 'h2' })).toBeInTheDocument();

    await next();
    expect(await screen.findByText('Roadmap', { selector: 'h2' })).toBeInTheDocument();

    await next();
    expect(await screen.findByText('Créditos e planos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Concluir' }));

    // The plans page, which is where the last step was pointing: the walk ends
    // where it stopped rather than dropping somebody back at the start.
    await waitFor(() => expect(window.location.pathname).toBe('/plans'));
  });

  it('shows the layout picker on the generator step and generates nothing', async () => {
    firstVisit();
    withApi();
    const generate = vi.spyOn(api, 'generate');
    const user = userEvent.setup();

    render(<App />);
    await screen.findByText('Bem-vindo ao Appli');

    await user.click(screen.getByRole('button', { name: 'Próximo' }));
    await user.click(screen.getByRole('button', { name: 'Próximo' }));

    // The picker is on screen — this step is about how a résumé is started.
    expect(await screen.findByText('Escolha um modelo')).toBeInTheDocument();
    // And nothing was started. A tour that spends a credit is a tour nobody
    // should be shown twice.
    expect(generate).not.toHaveBeenCalled();
  });

  it('is remembered when it is skipped, exactly as when it is finished', async () => {
    firstVisit();
    withApi();
    const user = userEvent.setup();

    const view = render(<App />);
    await screen.findByText('Bem-vindo ao Appli');

    await user.click(screen.getByRole('button', { name: 'Pular' }));
    view.unmount();

    render(<App />);
    await screen.findByRole('navigation', { name: 'Seções' });
    expect(screen.queryByText('Bem-vindo ao Appli')).not.toBeInTheDocument();
  });

  it('leaves the way back to it on the page', async () => {
    firstVisit();
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await screen.findByText('Bem-vindo ao Appli');
    await user.click(screen.getByRole('button', { name: 'Pular' }));

    await user.click(await screen.findByRole('button', { name: 'Abrir o tour da plataforma' }));

    expect(await screen.findByText('Bem-vindo ao Appli')).toBeInTheDocument();
  });
});

describe('the referral flyer', () => {
  it('is not shown on the visit that walked somebody around', async () => {
    firstVisit();
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await screen.findByText('Bem-vindo ao Appli');
    await user.click(screen.getByRole('button', { name: 'Pular' }));

    expect(screen.queryByText(/análises grátis/)).not.toBeInTheDocument();
  });

  it('is shown on the next visit, with the number the server pays', async () => {
    withApi();

    render(<App />);

    // Ten, from `/api/referrals`. Nothing in the page hardcodes it, so raising
    // the reward raises the headline.
    expect(await screen.findByText('Ganhe 10 análises grátis')).toBeInTheDocument();
  });

  it('shows once a visit, not once a page', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const flyer = await screen.findByRole('dialog', { name: 'Ganhe 10 análises grátis' });

    await user.click(within(flyer).getByRole('button', { name: 'Agora não' }));
    await user.click(await screen.findByRole('button', { name: 'Roadmap' }));

    await waitFor(() => expect(window.location.pathname).toBe('/roadmap'));
    expect(screen.queryByText('Ganhe 10 análises grátis')).not.toBeInTheDocument();
  });

  it('takes the reader to the referral page', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const flyer = await screen.findByRole('dialog', { name: 'Ganhe 10 análises grátis' });

    await user.click(within(flyer).getByRole('button', { name: 'Quero meu link' }));

    await waitFor(() => expect(window.location.pathname).toBe('/refer'));
    expect(screen.queryByText('Ganhe 10 análises grátis')).not.toBeInTheDocument();
  });
});
