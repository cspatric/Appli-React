/**
 * The opening questions.
 *
 * Split on purpose. The **routing** — who meets them at all — is tested through
 * the whole application, because that is where the bug was: it keyed off the
 * session's `needs_onboarding` and so met somebody who had already declined,
 * on every sign-in. The **steps** are tested against the component directly,
 * which keeps them out of the sign-in screen's markup; that screen is being
 * worked on and a wizard test has no business breaking when a button on it moves.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import { api } from '../api/client';
import { Onboarding } from '../components/Onboarding';
import { I18nProvider } from '../i18n';
import { credits, insight, plans, profile, session, templates } from './factories';

function withApi(overrides: Partial<Record<keyof typeof api, unknown>> = {}) {
  vi.spyOn(api, 'session').mockResolvedValue(session());
  vi.spyOn(api, 'providers').mockResolvedValue({ enabled: false, providers: [] });
  vi.spyOn(api, 'profile').mockResolvedValue(profile());
  vi.spyOn(api, 'history').mockResolvedValue({ count: 0, resumes: [] });
  vi.spyOn(api, 'plans').mockResolvedValue(plans());
  vi.spyOn(api, 'credits').mockResolvedValue(credits({ enabled: false, balance: null }));
  vi.spyOn(api, 'templates').mockResolvedValue(templates());
  vi.spyOn(api, 'readPosting').mockResolvedValue(insight());
  vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'header', saved: 1 } as never);
  vi.spyOn(api, 'completeOnboarding').mockResolvedValue(session() as never);
  vi.spyOn(api, 'skipOnboarding').mockResolvedValue(session() as never);
  vi.spyOn(api, 'register').mockResolvedValue(session({ needs_onboarding: true }) as never);
  vi.spyOn(api, 'signIn').mockResolvedValue(session({ needs_onboarding: true }) as never);

  for (const [name, value] of Object.entries(overrides)) {
    vi.spyOn(api, name as keyof typeof api).mockImplementation(value as never);
  }
}

/** The wizard on its own, with the dictionary it reads. */
function draw(onDone = vi.fn()) {
  render(
    <I18nProvider>
      <Onboarding onDone={onDone} />
    </I18nProvider>,
  );

  return onDone;
}

async function skipSteps(user: ReturnType<typeof userEvent.setup>, count: number) {
  for (let index = 0; index < count; index += 1) {
    await user.click(await screen.findByRole('button', { name: 'Pular esta' }));
  }
}

beforeEach(() => {
  window.history.pushState(null, '', '/');
});

describe('who meets the opening questions', () => {
  // The sign-in form has its own address now: `/` is the front page, which is
  // what a stranger should meet first. These tests are about the form, so they
  // start where the form is.
  beforeEach(() => window.history.pushState(null, '', '/login'));

  it('a new account, right after signing up', async () => {
    withApi({ session: () => Promise.resolve(session({ authenticated: false })) });
    const user = userEvent.setup();

    render(<App />);

    // Swap to the sign-up side, then register.
    await user.click(await screen.findByRole('button', { name: 'Criar conta' }));
    await user.type(screen.getByLabelText('E-mail'), 'novo@example.com');
    await user.type(screen.getByLabelText('Senha'), 'senha-de-teste-1234');

    vi.spyOn(api, 'session').mockResolvedValue(session({ needs_onboarding: true }));
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('button', { name: 'Pular tudo' })).toBeInTheDocument();
  });

  it('and nobody who is merely signing back in', async () => {
    // The account never answered them and never will be asked again on the way
    // in. This is the bug this test exists for: `needs_onboarding` is still
    // true here, and it must not be what decides.
    withApi({ session: () => Promise.resolve(session({ authenticated: false })) });
    const user = userEvent.setup();

    render(<App />);
    await user.type(await screen.findByLabelText('E-mail'), 'velho@example.com');
    await user.type(screen.getByLabelText('Senha'), 'senha-de-teste-1234');

    vi.spyOn(api, 'session').mockResolvedValue(session({ needs_onboarding: true }));
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('button', { name: 'Sobre mim' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pular tudo' })).not.toBeInTheDocument();
  });

  it('nor an account already in the application', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Sobre mim' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pular tudo' })).not.toBeInTheDocument();
  });

  it('and anybody who asks for them by name', async () => {
    // `/onboarding` stays reachable, which is what lets somebody who skipped
    // pick the thread up later.
    withApi();
    window.history.pushState(null, '', '/onboarding');

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Pular tudo' })).toBeInTheDocument();
  });
});

describe('answering them', () => {
  it('saves the contact details and moves on', async () => {
    withApi();
    const user = userEvent.setup();
    draw();

    await user.type(await screen.findByLabelText('Nome'), 'Patrick');
    await user.type(screen.getByLabelText('E-mail'), 'patrick@example.com');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() =>
      expect(api.saveProfileSection).toHaveBeenCalledWith(
        'header',
        { header: expect.objectContaining({ name: 'Patrick', email: 'patrick@example.com' }) },
        'pt',
      ),
    );
    expect(await screen.findByRole('heading', { name: 'Seu objetivo de carreira' })).toBeInTheDocument();
  });

  it('asks for the career goal and keeps it on the profile', async () => {
    withApi();
    const user = userEvent.setup();
    draw();

    await skipSteps(user, 1);
    await user.type(
      await screen.findByLabelText('Seu objetivo de carreira'),
      'Engenharia de backend, Python, remoto.',
    );
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() =>
      expect(api.saveProfileSection).toHaveBeenCalledWith(
        'header',
        { header: { objective: 'Engenharia de backend, Python, remoto.' } },
        'pt',
      ),
    );
  });

  it('writes nothing at all for a step left blank', async () => {
    withApi();
    const user = userEvent.setup();
    draw();

    // "Continuar" on an empty form is not the same as skipping, and neither may
    // create an empty record: the profile is what every resume is checked
    // against, and a blank row is a claim nobody made.
    await user.click(await screen.findByRole('button', { name: 'Continuar' }));

    await screen.findByRole('heading', { name: 'Seu objetivo de carreira' });
    expect(api.saveProfileSection).not.toHaveBeenCalled();
  });

  it('lets somebody skip the whole thing', async () => {
    withApi();
    const user = userEvent.setup();
    const onDone = draw();

    await user.click(await screen.findByRole('button', { name: 'Pular tudo' }));

    await waitFor(() => expect(api.skipOnboarding).toHaveBeenCalled());
    expect(api.completeOnboarding).not.toHaveBeenCalled();
    expect(onDone).toHaveBeenCalled();
  });

  it('shows the handover screen before letting go, then lets go', async () => {
    withApi();
    const user = userEvent.setup();
    const onDone = draw();

    await skipSteps(user, 6);
    await user.click(await screen.findByRole('button', { name: 'Concluir' }));

    // The same blocking overlay a generation draws, so the step from a form to
    // a full application is something somebody can follow.
    expect(await screen.findByText('Montando seu espaço')).toBeInTheDocument();
    await waitFor(() => expect(api.completeOnboarding).toHaveBeenCalled());
    await waitFor(() => expect(onDone).toHaveBeenCalled(), { timeout: 4000 });
  });

  it('reports a step that would not save, without trapping anybody on it', async () => {
    withApi({ saveProfileSection: () => Promise.reject(new Error('rede caiu')) });
    const user = userEvent.setup();
    draw();

    await user.type(await screen.findByLabelText('Nome'), 'Patrick');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pular esta' })).toBeEnabled();
  });
});
