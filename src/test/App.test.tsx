/** The application, as somebody using it would meet it. */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import { ApiError, api } from '../api/client';
import { credits, insight, plans, profile, resume, session, templates } from './factories';

function withApi(overrides: Partial<Record<keyof typeof api, unknown>> = {}) {
  vi.spyOn(api, 'session').mockResolvedValue(session());
  vi.spyOn(api, 'providers').mockResolvedValue({ enabled: false, providers: [] });
  vi.spyOn(api, 'profile').mockResolvedValue(profile());
  vi.spyOn(api, 'history').mockResolvedValue({ count: 0, resumes: [] });
  vi.spyOn(api, 'plans').mockResolvedValue(plans());
  vi.spyOn(api, 'credits').mockResolvedValue(credits({ enabled: false, balance: null }));
  vi.spyOn(api, 'templates').mockResolvedValue(templates());
  vi.spyOn(api, 'readPosting').mockResolvedValue(insight());
  // The account page asks which password form to draw. Stubbed here rather than
  // per test, because every route into that page hits it.
  vi.spyOn(api, 'passwordState').mockResolvedValue({ has_password: true, can_email: true });

  for (const [name, value] of Object.entries(overrides)) {
    vi.spyOn(api, name as keyof typeof api).mockImplementation(value as never);
  }
}

/** Move to a section the way a person does: by clicking the sidebar. */
async function goTo(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(await screen.findByRole('button', { name: label }));
}

/** The plans have no tab: they are behind the balance in the top bar. */
async function goToPlans(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: /créditos\. Comprar mais\./ }));
}

beforeEach(() => {
  window.history.pushState(null, '', '/');
});

/**
 * Being on the profile page, asserted through the breadcrumb.
 *
 * Not through an `h1` saying "Sobre mim": the page's heading is now the name of
 * the person it is about, the way a record about somebody is titled. The
 * breadcrumb is what still says which section this is, in whichever language
 * the interface is drawn in.
 */
async function onProfilePage(section: string, trail = 'Trilha') {
  const crumbs = await screen.findByRole('navigation', { name: trail });

  return within(crumbs).getByText(section);
}

/**
 * Opens the preferences menu in the top bar.
 *
 * Language, theme, help and the way out live behind one control now, so every
 * test that used to click one of those in the bar opens this first.
 */
async function openMenu(user: ReturnType<typeof userEvent.setup>) {
  // Idempotent: picking a theme or a language leaves the menu open — so the
  // effect is visible without reopening it — and the trigger is a toggle.
  if (screen.queryByRole('menu')) return;

  await user.click(await screen.findByRole('button', { name: 'Preferências e conta' }));
}

describe('the navigation', () => {
  it('offers the four sections', async () => {
    withApi();

    render(<App />);

    const nav = await screen.findByRole('navigation', { name: 'Seções' });
    for (const label of ['Sobre mim', 'Roadmap', 'Gerar currículo']) {
      expect(within(nav).getByRole('button', { name: label })).toBeInTheDocument();
    }
  });

  it('no longer carries a section of its own for the postings', async () => {
    // They are read on the first screen of the generator, which is where
    // somebody is when the question comes up.
    withApi();

    render(<App />);

    const nav = await screen.findByRole('navigation', { name: 'Seções' });
    expect(within(nav).queryByRole('button', { name: 'Vagas' })).not.toBeInTheDocument();
  });

  it('keeps out of the sidebar what belongs somewhere else', async () => {
    // Plans belong to the moment somebody looks at the balance, and the account
    // to the moment they look at who is signed in.
    withApi();

    render(<App />);

    const nav = await screen.findByRole('navigation', { name: 'Seções' });
    expect(within(nav).queryByRole('button', { name: 'Planos e créditos' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('button', { name: 'Minha conta' })).not.toBeInTheDocument();
  });

  it('opens on "sobre mim"', async () => {
    withApi();

    render(<App />);

    expect(await onProfilePage('Sobre mim')).toBeInTheDocument();
  });

  it('marks the section you are on', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');

    expect(screen.getByRole('button', { name: 'Roadmap' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Sobre mim' })).not.toHaveAttribute('aria-current');
  });

  it('puts the section in the URL, so a link can be sent', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');

    expect(window.location.pathname).toBe('/roadmap');
  });

  it('opens straight into the section a link names', async () => {
    withApi();
    window.history.pushState(null, '', '/roadmap');

    render(<App />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Roadmap' })).toBeInTheDocument();
  });

  it('and lands on the profile when a link names nothing', async () => {
    withApi();
    window.history.pushState(null, '', '/vagas');

    render(<App />);

    expect(await onProfilePage('Sobre mim')).toBeInTheDocument();
  });

  it('rewrites an old fragment link into the address it means now', async () => {
    // Every route was renamed to English and then moved out of the fragment.
    // `/#/planos` was a real address somebody could have bookmarked, so it
    // still lands — and it is rewritten in place, so the address copied out of
    // the bar afterwards is the current one rather than the one that arrived.
    withApi();
    window.location.hash = '#/planos';

    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Planos e créditos' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/plans');
    expect(window.location.hash).toBe('');
  });

  it('and answers the old Portuguese path as a path', async () => {
    withApi();
    window.history.pushState(null, '', '/sobre-mim');

    render(<App />);

    expect(await onProfilePage('Sobre mim')).toBeInTheDocument();
  });

  it('and writes only the English one', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Roadmap' }));

    expect(window.location.pathname).toBe('/roadmap');
  });
});

/** Open a block's popup the way a person does: from that block's own button. */
async function openBlock(user: ReturnType<typeof userEvent.setup>, block: string) {
  await user.click(await screen.findByRole('button', { name: `Editar ${block}` }));

  return within(screen.getByRole('dialog'));
}

describe('sobre mim', () => {
  it('shows who the profile belongs to', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Test Person' })).toBeInTheDocument();
    expect(screen.getAllByText('Software Engineer').length).toBeGreaterThan(0);
  });

  it('says the name is still empty, rather than naming somebody "Sem nome"', async () => {
    // A brand-new account has no header at all. Printed like a name, the
    // fallback read as though the person were called "Sem nome"; it has to read
    // like an empty field waiting to be filled.
    withApi({ profile: () => Promise.resolve(profile({ header: {} })) });

    render(<App />);

    const heading = await screen.findByRole('heading', { name: 'ainda sem nome' });
    expect(heading).toHaveClass('hero-name-empty');
  });

  it('shows the languages with a level, and lets one be added', async () => {
    // There was nowhere on this page to put a language: they were stored as
    // prose lines with the level buried after a colon, so a form could only
    // compose a sentence and read it back by splitting on that colon.
    withApi();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({
      section: 'languages', saved: 3,
    });
    const user = userEvent.setup();

    render(<App />);

    const heading = await screen.findByRole('heading', { name: 'Meus idiomas' });
    const block = within(heading.closest('section')!);
    expect(block.getByText('Português')).toBeInTheDocument();
    expect(block.getByText('B2')).toBeInTheDocument();

    await user.click(block.getByRole('button', { name: /Editar/ }));
    await user.click(await screen.findByRole('button', { name: 'Adicionar idioma' }));

    const added = screen.getAllByRole('textbox', { name: 'Idioma' }).at(-1)!;
    await user.type(added, 'Espanhol');
    // The level is a picker of this application's own now, not a native
    // `select`: press it, then press the step.
    await user.click(screen.getAllByRole('button', { name: /^Nível/ }).at(-1)!);
    await user.click(screen.getByRole('option', { name: 'A2' }));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]![1].languages).toEqual([
      { name: 'Português', level: 'Nativo' },
      { name: 'Inglês', level: 'B2' },
      { name: 'Espanhol', level: 'A2' },
    ]);
  });

  it('keeps a level that is not one of the six CEFR steps', async () => {
    // "Nativo" is true and is not CEFR. A picker that does not offer it would
    // silently rewrite it to A1 the first time anything else is saved.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const heading = await screen.findByRole('heading', { name: 'Meus idiomas' });
    await user.click(within(heading.closest('section')!).getByRole('button', { name: /Editar/ }));

    const first = (await screen.findAllByRole('button', { name: /^Nível/ }))[0]!;
    expect(first).toHaveTextContent('Nativo');
  });

  it('offers a section for each kind of record', async () => {
    withApi();

    render(<App />);

    // No "Minhas informações" any more: the identity card at the top of the
    // page shows the name, the role and the links, and a card repeating them
    // under it was the same fields twice.
    for (const heading of [
      'Minhas experiências',
      'Minhas formações',
      'Meus cursos',
      'Meus certificados',
      'Meus projetos',
      'Famílias de habilidade',
    ]) {
      expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    }
  });

  it('reads the profile out, without a single field to type in', async () => {
    // The page is what a resume is checked against, so it is safe to leave open:
    // nothing on it can be changed until a popup is opened.
    withApi();

    render(<App />);
    await screen.findByText('Back-End Engineer');

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Acme')).toBeInTheDocument();
    expect(screen.getByText('Mar 2025 – Present')).toBeInTheDocument();
    expect(screen.getByText('Built services in Python.')).toBeInTheDocument();
    expect(screen.getByText('Orbit')).toBeInTheDocument();
  });

  it('links the contact details that can be clicked', async () => {
    withApi();

    render(<App />);

    // Twice on the page on purpose: the pane at the top for reaching somebody,
    // the record below for checking what a resume will print.
    const mail = await screen.findAllByRole('link', { name: 'test@example.com' });
    expect(mail[0]).toHaveAttribute('href', 'mailto:test@example.com');
    // The profile stores what a resume prints, so a bare host gets its scheme.
    expect(screen.getAllByRole('link', { name: 'www.example.dev' })[0]).toHaveAttribute(
      'href', 'https://www.example.dev',
    );
  });

  it('says plainly when a list is empty', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByText('Nenhum curso ainda.')).toBeInTheDocument();
  });

  it('gives every block its own way in', async () => {
    // Seven buttons say "Editar"; the label is what tells them apart.
    withApi();

    render(<App />);
    await screen.findByText('Back-End Engineer');

    for (const block of [
      'minhas informações',
      'minhas experiências',
      'minhas formações',
      'meus cursos',
      'meus certificados',
      'meus projetos',
      'famílias de habilidade',
    ]) {
      expect(screen.getByRole('button', { name: `Editar ${block}` })).toBeInTheDocument();
    }
  });
});

describe('the password fields', () => {
  // The sign-in form has its own address now: `/` is the front page, which is
  // what a stranger should meet first. These tests are about the form, so they
  // start where the form is.
  beforeEach(() => window.history.pushState(null, '', '/login'));

  it('reveal what was typed, and say which way the toggle goes', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    const user = userEvent.setup();

    render(<App />);
    const field = await screen.findByLabelText('Senha');
    await user.type(field, 'uma-senha');

    // Masked until asked. The accessible name says what pressing it does;
    // `aria-pressed` carries the state, which is the half somebody who cannot
    // see the field needs before typing in a room with other people in it.
    expect(field).toHaveAttribute('type', 'password');
    const eye = screen.getByRole('button', { name: 'Mostrar a senha' });
    expect(eye).toHaveAttribute('aria-pressed', 'false');

    await user.click(eye);

    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Esconder a senha' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('keeps the autocomplete hint on both sides of the toggle', async () => {
    // Revealing means leaving `type="password"`, and the browser's own
    // save-password heuristics key off the type. Without the hint surviving the
    // switch, a browser offers to save the wrong secret.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    const user = userEvent.setup();

    render(<App />);
    expect(await screen.findByLabelText('Senha')).toHaveAttribute(
      'autocomplete',
      'current-password',
    );

    await user.click(screen.getByRole('button', { name: 'Mostrar a senha' }));

    const shown = screen.getByLabelText('Senha');
    expect(shown).toHaveAttribute('autocomplete', 'current-password');
    // And a revealed password must not be spellchecked or autocapitalised.
    expect(shown).toHaveAttribute('spellcheck', 'false');
  });

  it('gives every password on the account page its own eye', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(
      session({ enabled: true, authenticated: true, email: 'p@example.com', name: 'Patrick' }),
    );
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 4 }));
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: /Test Person/ }));

    const heading = await screen.findByRole('heading', { name: 'Senha' });
    const card = within(heading.closest('section')!);
    // Current, new and repeat — one control each, not one for the group.
    expect(card.getAllByRole('button', { name: 'Mostrar a senha' })).toHaveLength(3);

    await user.click(card.getAllByRole('button', { name: 'Mostrar a senha' })[0]!);

    // Revealing one does not reveal the others.
    expect(card.getByLabelText('Senha atual')).toHaveAttribute('type', 'text');
    expect(card.getByLabelText('Nova senha')).toHaveAttribute('type', 'password');
  });
});

describe('who is signed in', () => {
  it('is not named by their email anywhere in the chrome', async () => {
    // An email is the one identifier on this page that names a person, and it
    // used to sit in the top bar and in the sidebar card — on every screen, in
    // every screenshot and every screen share. It lives on the account page.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(
      session({ enabled: true, authenticated: true, email: 'p@example.com', name: 'Patrick' }),
    );

    const user = userEvent.setup();

    render(<App />);
    await screen.findByRole('heading', { name: 'Test Person' });

    expect(screen.queryByText('p@example.com')).not.toBeInTheDocument();
    // Still reachable, and still offering the way out — one menu deeper now.
    expect(screen.getByRole('button', { name: /Test Person/ })).toBeInTheDocument();
    await openMenu(user);
    expect(screen.getByRole('menuitem', { name: 'Sair' })).toBeInTheDocument();
  });
});

describe('the popup over a block', () => {
  it('opens on the block that was asked for, at its own URL', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');

    expect(window.location.pathname).toBe('/profile/edit/experience');
    expect(dialog.getByDisplayValue('Back-End Engineer')).toBeInTheDocument();
    // The block that was not asked for stays shut.
    expect(dialog.queryByDisplayValue('Orbit')).not.toBeInTheDocument();
  });

  it('is named after the block, for anyone who cannot see it', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openBlock(user, 'meus projetos');

    expect(screen.getByRole('dialog', { name: 'Meus projetos' })).toBeInTheDocument();
  });

  it('opens straight from a link', async () => {
    withApi();
    window.history.pushState(null, '', '/profile/edit/skills');

    render(<App />);

    expect(await screen.findByRole('dialog', { name: 'Famílias de habilidade' })).toBeInTheDocument();
  });

  it('stays shut for a link that names no block, or one the API does not take', async () => {
    withApi();
    window.history.pushState(null, '', '/profile/edit');

    render(<App />);
    await screen.findByText('Back-End Engineer');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/profile/edit');
  });

  it('closes on the × and puts the profile back in the URL', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.click(dialog.getByRole('button', { name: 'Fechar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe('/profile');
  });

  it('closes on Escape', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openBlock(user, 'minhas formações');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('saves the edit on the way out rather than asking about it', async () => {
    // It used to stop here with "unsaved changes", a keep-editing button and a
    // discard one. That is a question with an obvious answer -- nobody types
    // into a form in order to throw it away -- so closing commits instead.
    withApi();
    const save = vi.spyOn(api, 'saveProfileSection')
      .mockResolvedValue({ section: 'experience', saved: 1 });
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.type(dialog.getByDisplayValue('Back-End Engineer'), '!');
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(save).toHaveBeenCalled();
  });

  it('and stays open when that save is refused', async () => {
    // The one case that must not close: shutting the popup over a failed save
    // loses the work more quietly than the prompt this replaced ever did.
    withApi();
    vi.spyOn(api, 'saveProfileSection')
      .mockRejectedValue(new ApiError(422, 'title: Field required'));
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.type(dialog.getByDisplayValue('Back-End Engineer'), '!');
    await user.keyboard('{Escape}');

    expect(await screen.findByText(/Field required/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Back-End Engineer!')).toBeInTheDocument();
  });

  it('closes with nothing to ask about when the edit was saved', async () => {
    withApi();
    vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'experience', saved: 1 });
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.type(dialog.getByDisplayValue('Back-End Engineer'), '!');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(window.location.pathname).toBe('/profile');
  });
});

describe('editing the profile', () => {
  it('will not save until something has changed', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');

    expect(dialog.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('fills the form with what the profile holds', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');

    expect(dialog.getByDisplayValue('Back-End Engineer')).toBeInTheDocument();
    expect(dialog.getByDisplayValue('Acme')).toBeInTheDocument();
    expect(dialog.getByDisplayValue('Mar 2025 – Present')).toBeInTheDocument();
    expect(dialog.getByDisplayValue('Built services in Python.')).toBeInTheDocument();
  });

  it('sends the whole section, with ids kept', async () => {
    // The API replaces a section whole: an id means update, no id means create,
    // and anything missing is deleted.
    withApi();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'experience', saved: 1 });
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    const field = dialog.getByDisplayValue('Back-End Engineer');
    await user.clear(field);
    await user.type(field, 'Staff Engineer');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    const [section, body, language] = save.mock.calls[0]!;
    expect(section).toBe('experience');
    expect(body.entries![0]).toMatchObject({ id: 1, title: 'Staff Engineer' });
    expect(language).toBe('pt');
  });

  it('adds a record with no id, which is what tells the server to create it', async () => {
    withApi();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'experience', saved: 2 });
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.click(dialog.getByRole('button', { name: 'Adicionar experiência' }));
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    const entries = save.mock.calls[0]![1].entries!;
    expect(entries).toHaveLength(2);
    expect(entries[1]!.id).toBeNull();
  });

  it('removes a record by leaving it out', async () => {
    withApi();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'experience', saved: 0 });
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.click(dialog.getByRole('button', { name: /Remover Back-End Engineer/ }));
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]![1].entries).toHaveLength(0);
  });

  it('re-reads the profile after saving, so new records get their ids', async () => {
    // A draft that kept its null id would create a duplicate on the next save.
    withApi();
    vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'experience', saved: 1 });
    const reload = vi.spyOn(api, 'profile');
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    const before = reload.mock.calls.length;
    await user.type(dialog.getByDisplayValue('Back-End Engineer'), '!');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(reload.mock.calls.length).toBeGreaterThan(before));
  });

  it('has no discard button, because closing now saves', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.type(dialog.getByDisplayValue('Back-End Engineer'), ' Sênior');

    expect(dialog.queryByRole('button', { name: 'Descartar' })).not.toBeInTheDocument();
    // Nor the words that went with it: there is no state left where somebody
    // needs telling their typing has not been written down yet.
    expect(screen.queryByText(/não salvas|sin guardar|unsaved/i)).not.toBeInTheDocument();
  });

  it('says so when a save fails, and keeps the edit', async () => {
    withApi();
    vi.spyOn(api, 'saveProfileSection').mockRejectedValue(new ApiError(422, 'title: Field required'));
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas experiências');
    await user.type(dialog.getByDisplayValue('Back-End Engineer'), '!');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('title: Field required')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Back-End Engineer!')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('edits the contact details', async () => {
    withApi();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'header', saved: 7 });
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'minhas informações');
    await user.clear(dialog.getByLabelText('Cargo'));
    await user.type(dialog.getByLabelText('Cargo'), 'Staff Engineer');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]![1].header).toMatchObject({ title: 'Staff Engineer' });
  });

  it('edits the skill families', async () => {
    withApi();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'skills', saved: 2 });
    const user = userEvent.setup();

    render(<App />);
    const dialog = await openBlock(user, 'famílias de habilidade');
    await user.click(dialog.getByRole('button', { name: 'Adicionar família' }));
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]![1].skills).toHaveLength(2);
  });
});

describe('the roadmap', () => {
  const steps = [
    { skill: 'Python (FastAPI)', learned: true, note: 'Backend' },
    { skill: 'Kubernetes', learned: false, note: 'Infrastructure' },
  ];

  const withRoadmap = () => {
    withApi();
    vi.spyOn(api, 'profile').mockResolvedValue(profile({ roadmap: steps }));
  };

  it('is where the old skills page was', async () => {
    withRoadmap();
    window.location.hash = '#/habilidades';

    render(<App />);

    // An old link still arrives; it lands on the page that replaced it.
    expect(await screen.findByRole('heading', { level: 1, name: 'Roadmap' })).toBeInTheDocument();
  });

  it('says of each skill whether it was learned', async () => {
    withRoadmap();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');

    const table = within(screen.getByRole('table'));
    expect(table.getByRole('columnheader', { name: 'Aprendida' })).toBeInTheDocument();
    expect(within(table.getByRole('row', { name: /Python \(FastAPI\)/ })).getByText('sim'))
      .toBeInTheDocument();
    expect(within(table.getByRole('row', { name: /Kubernetes/ })).getByText('não'))
      .toBeInTheDocument();
  });

  it('draws the path below it, in the order it is walked', async () => {
    withRoadmap();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');

    const path = within(screen.getByRole('heading', { name: 'O caminho' }).closest('section')!);
    const steps = path.getAllByRole('listitem');
    expect(steps).toHaveLength(2);
    expect(steps[0]).toHaveTextContent('Python (FastAPI)');
    expect(steps[0]).toHaveTextContent('aprendida');
    expect(steps[1]).toHaveTextContent('Kubernetes');
    expect(steps[1]).toHaveTextContent('a aprender');
  });

  it('counts what is done and what is left', async () => {
    withRoadmap();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');

    const where = within(screen.getByRole('heading', { name: 'Onde estou' }).closest('section')!);
    expect(where.getByText('aprendidas').previousSibling).toHaveTextContent('1');
    expect(where.getByText('a aprender').previousSibling).toHaveTextContent('1');
    expect(where.getByText('do caminho').previousSibling).toHaveTextContent('50%');
  });

  it('says plainly that none of it can enter a resume', async () => {
    // The generator may only claim what the rest of the profile backs, and a
    // plan is not an achievement.
    withRoadmap();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');

    expect(screen.getByText(/nada desta página é material para o gerador/)).toBeInTheDocument();
  });

  it('is edited in a popup of its own, at its own URL', async () => {
    withRoadmap();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'roadmap', saved: 3 });
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');
    await user.click(screen.getByRole('button', { name: 'Editar meu roadmap' }));

    expect(window.location.pathname).toBe('/roadmap/edit/roadmap');
    const dialog = within(screen.getByRole('dialog', { name: 'Meu roadmap' }));
    await user.click(dialog.getByRole('button', { name: 'Adicionar habilidade' }));
    await user.type(dialog.getAllByPlaceholderText('Kubernetes')[2]!, 'Elixir');
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    const [section, body] = save.mock.calls[0]!;
    expect(section).toBe('roadmap');
    expect(body.roadmap).toHaveLength(3);
    expect(body.roadmap![2]).toMatchObject({ skill: 'Elixir', learned: false });
  });

  it('marks a step as learned', async () => {
    withRoadmap();
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'roadmap', saved: 2 });
    const user = userEvent.setup();

    // One block to open, so a bare `/edit` means that one.
    window.history.pushState(null, '', '/roadmap/edit');
    render(<App />);

    const dialog = within(await screen.findByRole('dialog', { name: 'Meu roadmap' }));
    await user.click(dialog.getAllByRole('checkbox')[1]!);
    await user.click(dialog.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]![1].roadmap![1]).toMatchObject({ skill: 'Kubernetes', learned: true });
  });

  it('says so when there is no plan yet', async () => {
    withApi();
    vi.spyOn(api, 'profile').mockResolvedValue(profile({ roadmap: [] }));
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Roadmap');

    expect(screen.getByText(/Nenhuma habilidade no roadmap ainda/)).toBeInTheDocument();
  });
});

/** The layout picker, which is the first screen of the generator. */
async function picker() {
  return within((await screen.findByRole('heading', { name: 'Escolha um modelo' })).closest('section')!);
}

/**
 * Reach the form: the section, a layout, the button under the layouts, and —
 * where this deployment can fetch a link — the escape hatch on the link screen,
 * because these tests are about the advert and not about fetching it.
 */
async function goToForm(user: ReturnType<typeof userEvent.setup>, model = 'Clássico') {
  await goTo(user, 'Gerar currículo');
  const step = await picker();
  // Anchored: the card's own name starts with the layout's, and the "Ver
  // exemplo do modelo X" button beside it does not.
  await user.click(step.getByRole('button', { name: new RegExp(`^${model}`) }));
  await user.click(step.getByRole('button', { name: 'Gerar currículo' }));

  const paste = screen.queryByRole('button', { name: /colar o texto da vaga/ });
  if (paste) await user.click(paste);

  return within(await screen.findByRole('form', { name: 'Nova geração' }));
}

/**
 * Paste an advert and wait for the debounced reading to land.
 *
 * 60 characters, which is what the `resume` factory says the generation was
 * asked for: the form is re-seeded from the saved resume once it arrives, and a
 * fixture that disagreed with itself would look to the reading hook like the
 * text had been edited.
 */
async function paste(user: ReturnType<typeof userEvent.setup>, text = 'x'.repeat(60)) {
  await user.type(screen.getByLabelText('Texto da vaga'), text);

  // Waits on the panel filling in. It used to wait on the match meter, which
  // is not there any more: the cheap reading reads the advert and nothing else,
  // and everything that compares a candidate against it moved onto the
  // generation. The role is the first thing that arrives.
  //
  // Generous, and it has to be: this waits on a real 1.5s debounce, and the
  // whole suite runs these in parallel with each other. Fake timers were the
  // other option and they fight both userEvent and the generation's polling.
  return screen.findByText('Backend Engineer', {}, { timeout: 8000 });
}

describe('the panel beside the layouts', () => {
  it('says what is about to happen, and which step costs a credit', async () => {
    // The question somebody arrives with on this screen is not "which page do
    // I like" — it is "what happens next, and when does this cost me".
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');

    const heading = await screen.findByRole('heading', { name: 'Como funciona' });
    const aside = within(heading.closest('aside')!);

    expect(aside.getByText('Escolha o modelo.')).toBeInTheDocument();
    expect(aside.getByText('Cole o link da vaga.')).toBeInTheDocument();
    expect(aside.getByText('A IA lê a vaga.')).toBeInTheDocument();
    expect(aside.getByText(/Aqui sim vai um crédito/)).toBeInTheDocument();
    expect(aside.getByText(/Nenhum crédito é usado até você apertar gerar/)).toBeInTheDocument();
  });

  it('holds the space for a video even before there is one', async () => {
    // An empty column would read as a broken layout. A frame that says a
    // walkthrough is coming reads as a product that has not shot one yet,
    // which is the truth — and dropping the file in later changes no markup.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');

    expect(await screen.findByText('O vídeo de demonstração entra aqui.')).toBeInTheDocument();
  });
});

describe('choosing a layout', () => {
  it('comes first, with every model the server offers', async () => {
    // The cheap decision first: picking a page is free, pasting is work, and
    // spending a credit is money.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    const step = await picker();

    for (const name of ['Clássico', 'Compacto', 'Moderno']) {
      expect(step.getByRole('button', { name: new RegExp(`^${name}`) })).toBeInTheDocument();
    }
    expect(screen.queryByLabelText('Texto da vaga')).not.toBeInTheDocument();
  });

  it('says so when the catalogue cannot be loaded', async () => {
    // An empty grid under a heading that promises models looks exactly like a
    // deployment that has none, which is the one thing this must not do quietly.
    withApi();
    vi.spyOn(api, 'templates').mockRejectedValue(new ApiError(500, 'nope'));
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');

    expect(await screen.findByText(/Não consegui carregar os modelos/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });

  it('loads them again when asked', async () => {
    withApi();
    const listing = vi.spyOn(api, 'templates').mockRejectedValue(new ApiError(500, 'nope'));
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    listing.mockResolvedValue(templates());
    await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('button', { name: /^Clássico/ })).toBeInTheDocument();
  });

  it('does not move on until one is chosen', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    const step = await picker();

    expect(step.getByRole('button', { name: 'Gerar currículo' })).toBeDisabled();

    await user.click(step.getByRole('button', { name: /^Moderno/ }));

    expect(step.getByRole('button', { name: 'Gerar currículo' })).toBeEnabled();
    expect(screen.queryByLabelText('Texto da vaga')).not.toBeInTheDocument();
  });

  it('and the button under the layouts is what opens the vacancy screen', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user, 'Moderno');

    expect(screen.getByLabelText('Texto da vaga')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Escolha um modelo' })).not.toBeInTheDocument();
  });

  it('shows an example of a layout as a picture of a finished page', async () => {
    // The sketch says which shape is which; the example says what a resume
    // looks like in it, which is the question somebody is actually asking.
    //
    // An image rather than an iframe, and the assertion is on that: a PDF
    // arrives wrapped in the browser's own viewer and on a phone often does not
    // render inline at all.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    const step = await picker();
    await user.click(step.getByRole('button', { name: 'Ver exemplo do modelo Compacto' }));

    const dialog = within(screen.getByRole('dialog', { name: /Exemplo do modelo Compacto/ }));
    const sheet = dialog.getByRole('img', { name: 'Exemplo do modelo Compacto' });

    expect(sheet).toHaveAttribute(
      'src', expect.stringContaining('/api/templates/compact/example.svg'),
    );
  });

  it('and asks for the example in the language the interface is in', async () => {
    // The sample's own text is translated, not only the labels. A Portuguese
    // page under an English interface reads as a bug in the product.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    const step = await picker();
    await user.click(step.getByRole('button', { name: 'Ver exemplo do modelo Compacto' }));

    const dialog = within(screen.getByRole('dialog', { name: /Exemplo do modelo Compacto/ }));

    expect(dialog.getByRole('img', { name: 'Exemplo do modelo Compacto' })).toHaveAttribute(
      'src', expect.stringContaining('language=pt'),
    );
  });

  it('and closes it without choosing anything', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    const step = await picker();
    await user.click(step.getByRole('button', { name: 'Ver exemplo do modelo Compacto' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(step.getByRole('button', { name: 'Gerar currículo' })).toBeDisabled();
  });

  it('says there is no example when the server has no LaTeX', async () => {
    withApi();
    vi.spyOn(api, 'profile').mockResolvedValue(profile({ compiler_available: false }));
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    const step = await picker();
    await user.click(step.getByRole('button', { name: 'Ver exemplo do modelo Clássico' }));

    expect(screen.getByText(/não consegue desenhar a página de exemplo/)).toBeInTheDocument();
  });

  it('lists the postings already answered, under the layouts', async () => {
    // This is where somebody arrives asking whether they already applied.
    withApi();
    vi.spyOn(api, 'history').mockResolvedValue({
      count: 1,
      resumes: [{ id: '4', title: 'Backend na Acme', language: 'pt', status: 'ready',
                  created_at: '01/09/2026 10:00', findings: 0, template: 'classic' }],
    });
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');

    const applied = within(
      (await screen.findByRole('heading', { name: 'Vagas que você já respondeu' })).closest('section')!,
    );
    expect(applied.getByText('Backend na Acme')).toBeInTheDocument();
  });

  it('and opening one brings its posting and its layout back', async () => {
    withApi();
    vi.spyOn(api, 'history').mockResolvedValue({
      count: 1,
      resumes: [{ id: '4', title: 'Backend na Acme', language: 'pt', status: 'ready',
                  created_at: '01/09/2026 10:00', findings: 0, template: 'compact' }],
    });
    vi.spyOn(api, 'resume').mockResolvedValue(resume({
      id: '4', template: 'compact', job_posting: 'y'.repeat(60),
    }));
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    await user.click(await screen.findByRole('button', { name: /Backend na Acme/ }));

    expect(await screen.findByDisplayValue('y'.repeat(60))).toBeInTheDocument();
  });

  it('puts the one being read in the address', async () => {
    // The generator used to be the one page whose address said nothing about
    // what was on it, so a finished résumé could not be linked to and a reload
    // lost it.
    withApi();
    vi.spyOn(api, 'history').mockResolvedValue({
      count: 1,
      resumes: [{ id: '4', title: 'Backend na Acme', language: 'pt', status: 'ready',
                  created_at: '01/09/2026 10:00', findings: 0, template: 'compact' }],
    });
    vi.spyOn(api, 'resume').mockResolvedValue(resume({ id: '4', template: 'compact' }));
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    await user.click(await screen.findByRole('button', { name: /Backend na Acme/ }));

    await waitFor(() => expect(window.location.pathname).toBe('/generate/4'));
  });

  it('shows nothing when the address names a résumé this account cannot open', async () => {
    // The report this holds shut: an address carrying somebody else's résumé
    // id. The server refuses it — verified there too — and the page must not
    // go on showing whatever it had. A failed open used to leave the previous
    // document on screen, which on a shared machine is the leak the refusal
    // was supposed to prevent.
    withApi();
    const asked = vi.spyOn(api, 'resume').mockRejectedValue(new ApiError(404, 'Resume not found.'));
    window.history.pushState(null, '', '/generate/00dcf980-fc0b-47c8-b9fd-2b06368659df');
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => expect(asked).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Baixar' })).not.toBeInTheDocument();
    // And the layout picker is what a person gets instead of a dead page.
    expect(await screen.findByRole('heading', { name: 'Escolha um modelo' })).toBeInTheDocument();
    expect(user).toBeDefined();
  });

  it('leaves the address behind when the back button leaves the résumé', async () => {
    // The bug this holds shut: back reset the state and left the id in the URL,
    // and the effect that keeps the two in step read the URL as the truth and
    // reopened the résumé. The page went back and bounced straight forward
    // again, which is what "the back button sometimes does nothing" was.
    withApi();
    vi.spyOn(api, 'resume').mockResolvedValue(resume({ id: '4', job_posting: 'z'.repeat(60) }));
    window.history.pushState(null, '', '/generate/4');
    const user = userEvent.setup();

    render(<App />);
    await screen.findByDisplayValue('z'.repeat(60));

    await user.click(await screen.findByRole('button', { name: 'Voltar' }));

    await waitFor(() => expect(window.location.pathname).toBe('/generate'));
    // And it stays gone: a reopen would put the posting back a tick later.
    expect(await screen.findByRole('heading', { name: 'Escolha um modelo' })).toBeInTheDocument();
    await new Promise((settle) => setTimeout(settle, 60));
    expect(screen.queryByDisplayValue('z'.repeat(60))).not.toBeInTheDocument();
  });

  it('and opens straight from that address', async () => {
    withApi();
    const asked = vi.spyOn(api, 'resume').mockResolvedValue(resume({
      id: '4', template: 'compact', job_posting: 'z'.repeat(60),
    }));
    window.history.pushState(null, '', '/generate/4');

    render(<App />);

    expect(await screen.findByDisplayValue('z'.repeat(60))).toBeInTheDocument();
    expect(asked).toHaveBeenCalledWith('4', undefined);
  });

  it('asks about an address it does not recognise, rather than guessing', async () => {
    // It used to check `Number.isInteger` and show the layouts for anything
    // else. It cannot: a résumé id is a uuid now and is opaque to this code —
    // the only way to tell a real one from a typo is to ask, and the same
    // parsing is what put `/generate/NaN` in the address bar.
    withApi();
    const asked = vi.spyOn(api, 'resume').mockRejectedValue(new ApiError(404, 'Não encontrei.'));
    window.history.pushState(null, '', '/generate/nonsense');

    render(<App />);

    await waitFor(() => expect(asked).toHaveBeenCalledWith('nonsense', undefined));
    // And says so, which is more use than a picker that pretends nothing was
    // asked for.
    expect(await screen.findByText('Não encontrei.')).toBeInTheDocument();
  });
});

describe('what the small model reads', () => {
  it('fills the panel beside the posting', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);
    await paste(user);

    const panel = within(screen.getByRole('heading', { name: 'Sobre a vaga' }).closest('section')!);
    expect(panel.getByText('Backend Engineer')).toBeInTheDocument();
    expect(panel.getByText('Python services, remote.')).toBeInTheDocument();
    expect(panel.getByText('senior')).toBeInTheDocument();
  });

  it('says what the job pays, and whether that is a quote or a guess', async () => {
    // Showing an estimate the same way as a stated range would be presenting a
    // guess as a fact.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);
    await paste(user);

    expect(screen.getByText(/12\.000/)).toBeInTheDocument();
    expect(screen.getByText('está na vaga')).toBeInTheDocument();
  });

  it('marks a quoted range as quoted', async () => {
    // `pay_is_stated` exists so a range copied out of the posting and a range
    // the model guessed are not drawn the same way. Only the first is labelled
    // at the moment; see the note in `JobInsightPanel`, whose docstring still
    // promises both.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);
    await paste(user);

    expect(screen.getByText('está na vaga')).toBeInTheDocument();
  });

  it('does not judge the candidate — that is the call a credit pays for', async () => {
    // This reading fires while somebody is still pasting an advert, on the
    // cheapest chain, and costs them nothing. Comparing a person against a
    // posting needs their profile in the prompt and a model good enough to
    // weigh it, on every keystroke, for free — and nobody decides anything from
    // a match score before the page exists. So the panel reads the advert: the
    // role, what the job is, what it pays.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);
    await paste(user);

    const panel = within(screen.getByRole('heading', { name: 'Sobre a vaga' }).closest('section')!);
    expect(panel.getByText('Backend Engineer')).toBeInTheDocument();
    expect(panel.getByText(/12\.000/)).toBeInTheDocument();

    // And none of the comparison: no score, no strengths, no gaps.
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(panel.queryByText('de 10')).not.toBeInTheDocument();
    expect(panel.queryByText('Kubernetes')).not.toBeInTheDocument();
  });

  it('reads the posting once, not once per keystroke', async () => {
    // Every reading is a model call somebody is paying for.
    withApi();
    const read = vi.spyOn(api, 'readPosting').mockResolvedValue(insight());
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);
    await paste(user);

    expect(read).toHaveBeenCalledTimes(1);
  });

  it('says so when the server has no small model to read with', async () => {
    withApi();
    vi.spyOn(api, 'readPosting').mockRejectedValue(new ApiError(503, 'Nenhum modelo pequeno.'));
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);
    await user.type(screen.getByLabelText('Texto da vaga'), 'x'.repeat(45));

    expect(await screen.findByText(/Nenhum modelo pequeno está configurado/, {}, { timeout: 4000 }))
      .toBeInTheDocument();
  });
});

describe('gerar currículo', () => {
  it('keeps the button out of reach until the posting is long enough', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);

    // Two buttons share the name — the sidebar item and the form's submit — so
    // the form is the scope, which is also how a screen reader tells them apart.
    const submit = form.getByRole('button', { name: 'Gerar currículo' });
    expect(submit).toBeDisabled();

    await user.type(screen.getByLabelText('Texto da vaga'), 'short');
    expect(submit).toBeDisabled();
  });

  it('and until the vacancy has actually been read', async () => {
    // The reading exists so somebody can judge the vacancy before paying for
    // it. A button that spends the credit first makes the reading pointless.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await user.type(screen.getByLabelText('Texto da vaga'), 'x'.repeat(45));

    expect(form.getByRole('button', { name: 'Gerar currículo' })).toBeDisabled();
    expect(screen.getByText(/O botão libera quando terminar|Aguardando a leitura/)).toBeInTheDocument();

    // The debounce fires on its own once the text stops moving. Waited on the
    // role rather than the match meter: the panel does not score anybody now.
    await screen.findByText('Backend Engineer', {}, { timeout: 4000 });
    expect(form.getByRole('button', { name: 'Gerar currículo' })).toBeEnabled();
  });

  it('will not let the posting be edited once it has been read', async () => {
    // It used to allow it and re-lock the button, on the argument that a
    // reading of the previous advert is worse than none. Not letting the text
    // move is the stronger version of the same argument: the panel beside it
    // describes *this* text, and every keystroke under a reading bought a
    // fresh one of something nobody asked to have read again. Going back is
    // how somebody changes it.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);
    await paste(user);

    const box = screen.getByLabelText('Texto da vaga');
    expect(box).toHaveAttribute('readonly');

    await user.type(box, ' e mais uma linha');

    expect(box).toHaveValue('x'.repeat(60));

    // The other two do NOT settle here. They are answers about the document
    // somebody is about to ask for, and the moment they decide them is right
    // after reading what the vacancy wants — asking for it in Portuguese, or
    // adding "lean on the observability work". They fix when it is generated.
    expect(screen.getByLabelText('Idioma do currículo')).toBeEnabled();
    expect(screen.getByLabelText(/Pedido adicional/)).not.toHaveAttribute('readonly');
  });

  it('sends the layout and the reading it was decided from', async () => {
    withApi();
    const generate = vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    await waitFor(() => expect(generate).toHaveBeenCalled());
    expect(generate.mock.calls[0]![0]).toMatchObject({ template: 'compact', insight_id: '7' });
  });

  it('spends the button once: it is dead after the resume exists', async () => {
    // A double-click, a refreshed tab and a retried request all look the same,
    // and each would pay for the same decision twice. The server refuses a
    // second generation for the same reading with a 409; this is the half that
    // stops somebody reaching for it in the first place.
    withApi();
    const generate = vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);

    const button = form.getByRole('button', { name: 'Gerar currículo' });
    expect(button).toBeEnabled();

    await user.click(button);

    const spent = await form.findByRole('button', { name: 'Currículo gerado' });
    expect(spent).toBeDisabled();
    expect(generate).toHaveBeenCalledTimes(1);

    // And what the résumé was asked for fixes with it: the language and the
    // extra instruction described a document that now exists.
    expect(form.getByLabelText('Idioma do currículo')).toBeDisabled();
    expect(form.getByLabelText(/Pedido adicional/)).toHaveAttribute('readonly');
  });

  it('puts the score in one card and what is missing in the one beside it', async () => {
    // Two halves of one answer: how well this lands, and what would make the
    // next one land better. The left card used to hold three things — the ring,
    // the strengths list and a paragraph about what the number is not — while
    // the right held one.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    const score = within(
      (await screen.findByRole('heading', { name: /O quanto isto responde/ })).closest('section')!,
    );
    expect(score.getByText('O trabalho com Python bate.')).toBeInTheDocument();
    expect(score.queryByText(/pesa a seu favor/)).not.toBeInTheDocument();

    // And beside it, the missing skills, each with a way onto the roadmap.
    const missing = within(
      screen.getByRole('heading', { name: /você ainda não tem/ }).closest('section')!,
    );
    expect(missing.getByText('Kubernetes')).toBeInTheDocument();
    expect(missing.getByRole('button', { name: 'Adicionar ao roadmap' })).toBeInTheDocument();
  });

  it('asks about what the posting names and the profile does not, before spending the credit', async () => {
    // The bug this exists for is not a bug in the model: somebody has used
    // BigQuery for years and never wrote it down, so the page reported a gap
    // and the résumé led with something weaker. The questions come between the
    // button and the generation, and a yes goes into the profile — never
    // straight into the request, because a résumé may only claim what the
    // profile backs.
    withApi();
    const asked = vi.spyOn(api, 'profileQuestions').mockResolvedValue({
      questions: [
        { skill: 'BigQuery', question: 'Você já trabalhou com BigQuery?', family: 'Dados' },
        { skill: 'jQuery', question: 'Você já trabalhou com jQuery?', family: 'Backend' },
      ],
    });
    const saved = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({
      section: 'skills', saved: 2,
    });
    const generate = vi.spyOn(api, 'generate').mockResolvedValue({
      id: '1', status: 'ready', error: null,
    });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    // Scoped to the popup: the page behind it has a "Voltar" of its own, in
    // the breadcrumb.
    const quiz = within(await screen.findByRole('dialog', { name: 'Antes de gerar' }));

    // Chosen, then confirmed: pressing an answer used to jump straight on,
    // which left nowhere to notice a misread question.
    await user.click(await quiz.findByRole('button', { name: 'Sim, tenho' }));
    expect(generate).not.toHaveBeenCalled();
    expect(quiz.getByText('Você já trabalhou com BigQuery?')).toBeInTheDocument();

    await user.click(quiz.getByRole('button', { name: 'Confirmar' }));
    expect(await quiz.findByText('Você já trabalhou com jQuery?')).toBeInTheDocument();

    // And back, to the answer that was already given: it is still there.
    await user.click(quiz.getByRole('button', { name: 'Voltar' }));
    expect(await quiz.findByRole('button', { name: 'Sim, tenho', pressed: true }))
      .toBeInTheDocument();

    await user.click(quiz.getByRole('button', { name: 'Confirmar' }));
    await user.click(await quiz.findByRole('button', { name: 'Não tenho' }));
    await user.click(quiz.getByRole('button', { name: 'Terminar' }));

    // The summary says what is about to be written into the profile.
    await user.click(await quiz.findByRole('button', { name: 'Ok, gerar currículo' }));

    // The yes joined the family the question named, beside what was already in
    // it; the no did not.
    await waitFor(() => expect(saved).toHaveBeenCalled());
    const families = saved.mock.calls[0]![1].skills ?? [];
    expect(families).toContainEqual({ label: 'Dados', technologies: 'BigQuery' });
    expect(JSON.stringify(families)).not.toContain('jQuery');

    // And only then is the credit spent.
    await waitFor(() => expect(generate).toHaveBeenCalled());
    expect(asked).toHaveBeenCalledWith({ job_posting: 'x'.repeat(60), language: 'pt' });
  }, 20000);

  it('and when it has nothing to ask, generates without a word', async () => {
    // The usual answer. A modal that opens to say "no questions" would be a
    // step added to every generation to report that a step was not needed.
    withApi();
    vi.spyOn(api, 'profileQuestions').mockResolvedValue({ questions: [] });
    const generate = vi.spyOn(api, 'generate').mockResolvedValue({
      id: '1', status: 'ready', error: null,
    });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    await waitFor(() => expect(generate).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Sim, tenho' })).not.toBeInTheDocument();
  }, 20000);

  it('and generates anyway when nothing could answer', async () => {
    // Never a gate: the quiz is an improvement on the way to the thing somebody
    // pressed the button for, and an improvement that can block it is a bug.
    withApi();
    vi.spyOn(api, 'profileQuestions').mockRejectedValue(new ApiError(503, 'No model.'));
    const generate = vi.spyOn(api, 'generate').mockResolvedValue({
      id: '1', status: 'ready', error: null,
    });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    await waitFor(() => expect(generate).toHaveBeenCalled());
  }, 20000);

  it('opens with the chance of getting through, and the questions to settle first', async () => {
    // Both are read before the résumé itself. Somebody on this screen has a
    // finished document and one question — is this worth sending — and the
    // page used to open with the document instead of with the answer.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    const banner = (await screen.findByText('de chance de você passar para esta vaga')).closest('section')!;
    // The whole sentence for a reader who is not looking at the layout: a
    // figure and a fragment in two elements is read as two things.
    expect(within(banner).getByText(/Você tem 62% de chance/)).toBeInTheDocument();
    // The figure climbs to it, the way the ring under it does, so this waits
    // the way that test waits — a second of animation behind a debounce and a
    // generation.
    await waitFor(() => expect(within(banner).getByText('62%')).toBeInTheDocument(), { timeout: 6000 });

    const tips = within(screen.getByRole('heading', { name: 'Antes de enviar' }).closest('section')!);
    expect(tips.getByRole('heading', { name: 'Vale me candidatar sem Kubernetes?' })).toBeInTheDocument();
    expect(tips.getByText(/Diga que orquestra em Docker hoje/)).toBeInTheDocument();
  }, 20000);

  it('says nothing about the chance on a résumé generated before it was asked for', async () => {
    // Zero is what an old record carries, and "0%" over somebody's application
    // is the same absence reported as the worst possible answer.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(
      resume({ content: { ...resume().content, odds: 0, tips: [] } }),
    );
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    await screen.findByRole('heading', { name: /O quanto isto responde/ });
    expect(screen.queryByText(/de chance de você passar/)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Antes de enviar' })).not.toBeInTheDocument();
  });

  it('charts where the vacancy fits, above the page it is about', async () => {
    // The areas ride on the generation, not on the free posting reading that
    // precedes it: that one fires while somebody is still pasting an advert and
    // costs them nothing, and six scored areas per keystroke is a bill nobody
    // agreed to. So the chart cannot exist before a credit is spent, and it is
    // read next to the finished page rather than beside the advert.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);

    // Nothing yet: the reading has come back, and it carries no areas.
    expect(screen.queryByRole('img', { name: /radar/i })).not.toBeInTheDocument();

    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    const chart = await screen.findByRole('img', { name: /radar/i });
    expect(chart).toBeInTheDocument();

    // Both series named, so identity is never colour alone, and the numbers
    // are readable off a table rather than guessed off a shape.
    // Both series named — the legend and the table's own header each say it,
    // which is why these are counted rather than found.
    const figure = within(chart.closest('.viz-root') as HTMLElement);
    expect(figure.getAllByText('A vaga pede').length).toBeGreaterThan(0);
    expect(figure.getAllByText('Seu perfil mostra').length).toBeGreaterThan(0);
    // And the numbers are readable off a table rather than guessed off a shape.
    expect(figure.getByRole('row', { name: /Infra 7 4/ })).toBeInTheDocument();
  });

  it('draws no chart when the model gave too few areas to be a shape', async () => {
    // A triangle assembled out of whatever came back would look like a reading
    // rather than the absence of one.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    const thin = resume();
    vi.spyOn(api, 'resume').mockResolvedValue({
      ...thin,
      content: { ...thin.content!, coverage: [{ area: 'Python', required: 9, covered: 8 }] },
    });
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user, 'Compacto');
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    await screen.findByRole('heading', { name: /Backend Engineer/ });
    expect(screen.queryByRole('img', { name: /radar/i })).not.toBeInTheDocument();
  });

  it('promises the PDF will appear on this page', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);

    expect(screen.getByText(/O PDF aparece aqui, nesta página/)).toBeInTheDocument();
  });

  it("hands the page to the browser's own viewer when it cannot draw it", async () => {
    // jsdom has no canvas, so the reader takes exactly the path a browser that
    // cannot render a PDF takes — an old WebKit that will not start a module
    // worker, a phone that refuses the canvas. It used to be a sentence and a
    // download link, which is a dead end: somebody who cannot see their résumé
    // does not care whose fault it is. An iframe of the same file is ugly and
    // it works.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    // The language being shown travels with it: a translation is a different
    // document, compiled from its own stored LaTeX.
    expect(await screen.findByTitle(/Currículo: Backend Engineer/)).toHaveAttribute(
      'src', '/api/resumes/1.pdf?language=en',
    );
    // And the file, for a browser that will not draw it either.
    expect(screen.getByRole('link', { name: 'Abra o arquivo' })).toHaveAttribute(
      'href', '/api/resumes/1.pdf?language=en',
    );
  });

  it('draws the match as a ring that fills', async () => {
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    expect(await screen.findByRole('img', { name: /Match de 8 em 10 com esta vaga/ }))
      .toBeInTheDocument();
    // The number counts up with the ring over about a second; both land on the
    // same figure.
    await waitFor(() => expect(screen.getByText('80%')).toBeInTheDocument(), { timeout: 6000 });
    // A generous limit for a test that waits on a debounce, a generation and an
    // animation in sequence — four seconds of real waiting on a good day.
  }, 20000);

  it('lists what the vacancy wanted and the profile lacks, with the reason', async () => {
    // The reason is the useful half: a list of missing words is a list anybody
    // could write.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    const block = within(
      (await screen.findByRole('heading', { name: /O que a vaga pede e você ainda não tem/ }))
        .closest('section')!,
    );
    expect(block.getByText('Kubernetes')).toBeInTheDocument();
    expect(block.getByText(/orquestrar é o passo seguinte/)).toBeInTheDocument();
  });

  it('and still draws the panel when the list came back empty', async () => {
    // This used to be keyed on the list having something in it, so a reading
    // that answered with a score and no gaps drew the flattering half of the
    // row and an empty column where "what am I missing" belongs — which is the
    // question somebody opens this screen to answer. An empty list is an
    // answer, and a good one.
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(
      resume({ content: { ...resume().content, gaps: [] } }),
    );
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    expect(
      await screen.findByRole('heading', { name: /O que a vaga pede e você ainda não tem/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/lista vazia é a melhor notícia/)).toBeInTheDocument();
  });

  it('and puts one on the roadmap, where a plan cannot become a claim', async () => {
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const save = vi.spyOn(api, 'saveProfileSection').mockResolvedValue({ section: 'roadmap', saved: 1 });
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));
    await user.click(await screen.findByRole('button', { name: 'Adicionar ao roadmap' }));

    await waitFor(() => expect(save).toHaveBeenCalled());
    const [section, body] = save.mock.calls[0]!;
    expect(section).toBe('roadmap');
    expect(body.roadmap![body.roadmap!.length - 1]).toMatchObject({
      skill: 'Kubernetes', learned: false,
    });
  });

  it('shows the notes the model wrote about its own choices', async () => {
    withApi();
    const annotated = resume();
    annotated.content.annotations = [
      { section: 'summary', anchor: 'A summary.', keywords: ['FastAPI'],
        note: 'Abri pelo trabalho em Python porque é o primeiro requisito do anúncio.' },
    ];
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(annotated);
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    // The rail is positioned against the drawn pages; with no canvas the same
    // notes are still read, as cards under the page.
    expect(await screen.findByText(/Abri pelo trabalho em Python/)).toBeInTheDocument();
  });

  it('offers the file for download too', async () => {
    withApi();
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(resume());
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    expect(await screen.findByRole('link', { name: /Baixar/ })).toHaveAttribute(
      'href', '/api/resumes/1.pdf?language=en',
    );
  });

  it('does not open the page with the fidelity findings', async () => {
    // They used to lead this screen, on the argument that a warning under a
    // chart is a warning nobody reads. What they produced in practice was a
    // block of "no experience in the profile carries this company" — one line
    // per job, on a résumé built from that same profile, every time. A check
    // that fires on everything says nothing about anything, and four false
    // alarms at the top teach somebody to scroll past the one that is real.
    //
    // The check still runs and the findings are still on the content and on
    // the API; this page just does not lead with them.
    withApi();
    const flagged = resume();
    flagged.content.findings = [
      { field: 'skills[0].technologies', value: 'Kubernetes',
        reason: 'não está em nenhuma família do perfil.' },
    ];
    vi.spyOn(api, 'generate').mockResolvedValue({ id: '1', status: 'ready', error: null });
    vi.spyOn(api, 'resume').mockResolvedValue(flagged);
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    // The page arrives...
    await screen.findByRole('heading', { name: /Backend Engineer/ });
    // ...without the block, and without the finding it would have carried.
    expect(screen.queryByText('Confira antes de enviar')).not.toBeInTheDocument();
    expect(screen.queryByText(/nenhuma família do perfil/)).not.toBeInTheDocument();
  });

  it('reports a failure with the reason the server gave', async () => {
    withApi();
    vi.spyOn(api, 'generate').mockRejectedValue(new ApiError(500, 'Nenhum modelo respondeu.'));
    const user = userEvent.setup();

    render(<App />);
    const form = await goToForm(user);
    await paste(user);
    await user.click(form.getByRole('button', { name: 'Gerar currículo' }));

    expect(await screen.findByText('Nenhum modelo respondeu.')).toBeInTheDocument();
  });
});

describe('signing in', () => {
  // The sign-in form has its own address now: `/` is the front page, which is
  // what a stranger should meet first. These tests are about the form, so they
  // start where the form is.
  beforeEach(() => window.history.pushState(null, '', '/login'));

  it('shows the gate when the server asks for one', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({
      enabled: true,
      providers: [{ name: 'google', label: 'Google', login_url: '/auth/login/google' }],
    });

    render(<App />);

    expect(await screen.findByRole('link', { name: 'Entrar com Google' })).toHaveAttribute(
      'href', '/auth/login/google',
    );
    expect(screen.queryByLabelText('Texto da vaga')).not.toBeInTheDocument();
  });

  it('still takes a password when no provider is configured', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });

    render(<App />);

    // The password form is the door that is always there. A provider button
    // only appears when the server says that provider exists, which is why an
    // installation with no OAuth client is still usable.
    expect(await screen.findByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Entrar com/ })).not.toBeInTheDocument();
  });

  it('swaps to registering from the panel beside the form', async () => {
    // The two doors are one screen. The panel is the only way across, so if it
    // stops swapping there is no way to make an account at all.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Criar conta' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Criar conta' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toBeInTheDocument();
  });

  it('and back again', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Criar conta' }));
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Nome')).not.toBeInTheDocument();
  });

  it('registers rather than signing in when it is the sign-up door', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    const register = vi.spyOn(api, 'register').mockResolvedValue(
      session({ authenticated: true }),
    );
    const signIn = vi.spyOn(api, 'signIn');
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Criar conta' }));
    await user.type(screen.getByLabelText('Nome'), 'Patrick');
    await user.type(screen.getByLabelText('E-mail'), 'p@example.com');
    await user.type(screen.getByLabelText('Senha'), 'muito-secreta');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    // The fourth argument is the referral code, empty for somebody who did not
    // arrive through a link. Asserted rather than ignored: it is what carries
    // an invitation to the server, and a silent default of '' would look the
    // same as a code that never made it out of storage.
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith('p@example.com', 'muito-secreta', 'Patrick', ''),
    );
    expect(signIn).not.toHaveBeenCalled();
  });

  it('drops the error when the door changes', async () => {
    // It belonged to the other form. Left up, it tells somebody their password
    // was wrong on a screen where they have not typed one.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    vi.spyOn(api, 'signIn').mockRejectedValue(new ApiError(401, 'E-mail ou senha incorretos.'));
    const user = userEvent.setup();

    render(<App />);
    await user.type(await screen.findByLabelText('E-mail'), 'p@example.com');
    await user.type(screen.getByLabelText('Senha'), 'errada');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('offers a password reset, and asks only for the address', async () => {
    // There was deliberately no link here while there was no endpoint behind
    // one: a dead link is worse on this screen than anywhere else, because
    // whoever clicks it is already locked out. There is an endpoint now.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    const forgot = vi.spyOn(api, 'forgotPassword').mockResolvedValue({ ok: true, message: '' });
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Esqueci minha senha' }));

    // The password field goes: there is nothing to type it for, and leaving it
    // up invites somebody to try the one they cannot remember.
    expect(screen.queryByLabelText('Senha')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('E-mail'), 'p@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar o link' }));

    await waitFor(() => expect(forgot).toHaveBeenCalledWith('p@example.com', 'pt'));
    expect(await screen.findByText(/o link já está a caminho/)).toBeInTheDocument();
  });

  it('and says something different when the provider refused the message', async () => {
    // Not the same failure and not the same advice: 503 is an installation with
    // no provider, 502 is a provider that took the request and rejected it —
    // an unverified sending domain, usually — which is worth retrying.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    vi.spyOn(api, 'forgotPassword').mockRejectedValue(new ApiError(502, 'refused'));
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Esqueci minha senha' }));
    await user.type(screen.getByLabelText('E-mail'), 'p@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar o link' }));

    expect(await screen.findByText(/recusou a mensagem/)).toBeInTheDocument();
  });

  it('says so plainly when the server cannot send email at all', async () => {
    // 503 is not about the address typed, it is about the installation, and
    // "try again" would be the wrong advice to somebody who is locked out.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    vi.spyOn(api, 'forgotPassword').mockRejectedValue(new ApiError(503, 'nope'));
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Esqueci minha senha' }));
    await user.type(screen.getByLabelText('E-mail'), 'p@example.com');
    await user.click(screen.getByRole('button', { name: 'Enviar o link' }));

    expect(await screen.findByText(/não envia e-mails/)).toBeInTheDocument();
  });

  it('lets somebody who is not signed in still change the theme', async () => {
    // This screen does not draw the top bar, so without its own control the
    // theme cannot be changed until after signing in.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
    const user = userEvent.setup();

    render(<App />);
    // The sign-in screen has a theme control of its own, in its corner: there
    // is no top bar there, and somebody arriving at a white page at midnight
    // should not have to sign in first to turn the lights down.
    await user.click(await screen.findByRole('button', { name: /Tema/ }));

    expect(document.documentElement.getAttribute('data-theme')).toBeTruthy();
  });

  it('offers the way out once somebody is in', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(
      session({ enabled: true, authenticated: true, email: 'p@example.com', name: 'Patrick' }),
    );

    const user = userEvent.setup();

    render(<App />);
    await openMenu(user);

    expect(await screen.findByRole('menuitem', { name: 'Sair' })).toBeInTheDocument();
  });
});

describe('when the server has no LaTeX', () => {
  it('says the PDF will not come out', async () => {
    withApi();
    vi.spyOn(api, 'profile').mockResolvedValue(profile({ compiler_available: false }));

    render(<App />);

    expect(await screen.findByText(/Não há LaTeX no servidor/)).toBeInTheDocument();
  });
});


describe('planos e créditos', () => {
  it('is not a tab; it is behind the balance', async () => {
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 3 }));
    const user = userEvent.setup();

    render(<App />);
    await goToPlans(user);

    expect(screen.getByRole('heading', { level: 1, name: 'Planos e créditos' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/plans');
  });

  it('shows what each plan costs, per plan and per resume', async () => {
    // The second number is the one people compare, and working it out in their
    // head is friction at exactly the wrong moment.
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 3 }));
    const user = userEvent.setup();

    render(<App />);
    await goToPlans(user);

    expect(screen.getByText((_, node) => node?.textContent === 'R$\u00a059,90')).toBeInTheDocument();
    expect(screen.getByText(/50 currículos/)).toHaveTextContent('1,20 cada');
  });

  it('does not offer to sell the free plan', async () => {
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 3 }));
    const user = userEvent.setup();

    render(<App />);
    await goToPlans(user);

    expect(screen.getByRole('button', { name: 'Já incluso' })).toBeDisabled();
  });

  it('shows the balance in the top bar, where it follows you', async () => {
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 7 }));

    render(<App />);

    expect(await screen.findByRole('button', { name: '7 créditos. Comprar mais.' })).toBeInTheDocument();
  });

  it('the top bar leads to the plans', async () => {
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 7 }));
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: /7 créditos/ }));

    expect(screen.getByRole('heading', { level: 1, name: 'Planos e créditos' })).toBeInTheDocument();
  });

  it('says zero out loud', async () => {
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 0, history: [] }));

    render(<App />);

    expect(await screen.findByRole('button', { name: '0 créditos. Comprar mais.' })).toBeInTheDocument();
  });

  it('stops the generate form before it spends what is not there', async () => {
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 0, history: [] }));
    const user = userEvent.setup();

    render(<App />);
    await goToForm(user);

    expect(screen.getByRole('button', { name: 'Escolha um plano' })).toBeInTheDocument();
  });

  it('shows the ledger, so the balance can be argued with', async () => {
    withApi();
    vi.spyOn(api, 'credits').mockResolvedValue(credits());
    const user = userEvent.setup();

    render(<App />);
    await goToPlans(user);

    expect(screen.getByText('Boas-vindas')).toBeInTheDocument();
    expect(screen.getByText('+3')).toBeInTheDocument();
  });

  it('hides the balance entirely when nothing is metered', async () => {
    withApi();

    render(<App />);
    await onProfilePage('Sobre mim');

    expect(screen.queryByText(/créditos disponíveis/)).not.toBeInTheDocument();
  });
});

describe('minha conta', () => {
  const signedIn = () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(
      session({ enabled: true, authenticated: true, email: 'p@example.com', name: 'Patrick' }),
    );
    vi.spyOn(api, 'credits').mockResolvedValue(credits({ balance: 4 }));
  };

  /** The way in: whoever is signed in, at the foot of the sidebar. */
  async function goToAccount(user: ReturnType<typeof userEvent.setup>) {
    // Found by the profile's name and role. It used to be found by the session's
    // email, which was the clearer handle until the address came out of the
    // navigation — an email is the one identifier in the chrome that names a
    // person, and it was on screen on every page.
    await user.click(await screen.findByRole('button', { name: /Test Person/ }));
  }

  it('opens by clicking who is signed in', async () => {
    signedIn();
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);

    expect(window.location.pathname).toBe('/account');
    expect(screen.getByRole('heading', { level: 1, name: 'Minha conta' })).toBeInTheDocument();
  });

  it('shows what the session knows, not what the profile says', async () => {
    signedIn();
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);

    const card = within(
      screen.getByRole('heading', { name: 'Informações da conta' }).closest('section')!,
    );
    expect(card.getByText('p@example.com')).toBeInTheDocument();
    expect(card.getByText('4')).toBeInTheDocument();
    // "Login: Exigido" used to sit in this grid. It told nobody anything: every
    // route that owns data is closed, so a person reading their own account
    // page has already signed in to get there.
    expect(card.queryByText('Exigido')).not.toBeInTheDocument();
  });

  it('offers the same password form to a provider account, with no old one to type', async () => {
    // This block used to be prose saying there was no password here — true
    // while the schema had no column and the server no endpoint, and left
    // saying the opposite of what the server does once both existed.
    //
    // A provider account gets the option in the same place and the same shape;
    // what it does not get is the "current password" field, because there is no
    // old password to prove and the session is the proof. Hiding the option
    // from these accounts is what made a provider outage a lockout.
    signedIn();
    vi.spyOn(api, 'passwordState').mockResolvedValue({ has_password: false, can_email: true });
    vi.spyOn(api, 'providers').mockResolvedValue({
      enabled: true,
      providers: [{ name: 'google', label: 'Google', login_url: '/auth/login/google' }],
    });
    const save = vi.spyOn(api, 'setPassword').mockResolvedValue(
      session({ authenticated: true, has_password: true }),
    );
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);

    const card = within(screen.getByRole('heading', { name: 'Senha' }).closest('section')!);
    expect(await card.findByText(/Definir uma senha/)).toBeInTheDocument();
    expect(card.queryByLabelText('Senha atual')).not.toBeInTheDocument();
    // The provider's own password is untouched, and the page says so rather
    // than leaving somebody to wonder which one they just changed.
    expect(card.getByText(/A senha do Google não muda/)).toBeInTheDocument();

    await user.type(card.getByLabelText('Nova senha'), 'uma-senha-longa');
    await user.type(card.getByLabelText('Repita a nova senha'), 'uma-senha-longa');
    await user.click(card.getByRole('button', { name: 'Salvar senha' }));

    await waitFor(() => expect(save).toHaveBeenCalledWith('uma-senha-longa', ''));
  });

  it('asks a password account for the current one, and refuses a mistyped repeat', async () => {
    signedIn();
    const save = vi.spyOn(api, 'setPassword').mockResolvedValue(session({ authenticated: true }));
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);

    const card = within(screen.getByRole('heading', { name: 'Senha' }).closest('section')!);
    await user.type(await card.findByLabelText('Senha atual'), 'a-atual-longa');
    await user.type(card.getByLabelText('Nova senha'), 'uma-senha-longa');
    await user.type(card.getByLabelText('Repita a nova senha'), 'uma-senha-diferente');
    await user.click(card.getByRole('button', { name: 'Salvar senha' }));

    // Caught here rather than at the server: getting this wrong locks somebody
    // out of the account they are standing in, and the repeat exists precisely
    // because the field is not shown.
    expect(await card.findByText('As duas senhas não são iguais.')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();

    await user.clear(card.getByLabelText('Repita a nova senha'));
    await user.type(card.getByLabelText('Repita a nova senha'), 'uma-senha-longa');
    await user.click(card.getByRole('button', { name: 'Salvar senha' }));

    await waitFor(() => expect(save).toHaveBeenCalledWith('uma-senha-longa', 'a-atual-longa'));
  });

  it('will not delete the account on one click', async () => {
    signedIn();
    const close = vi.spyOn(api, 'closeAccount');
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);

    expect(screen.getByRole('button', { name: 'Apagar minha conta' })).toBeDisabled();
    expect(close).not.toHaveBeenCalled();
  });

  it('says what will go before asking for the word', async () => {
    signedIn();
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);

    const zone = within(screen.getByRole('heading', { name: 'Zona de perigo' }).closest('section')!);
    // One sentence, not an inventory. It used to itemise the resumes, the
    // ledger, the balance that is not refunded, the purchases and each part of
    // the profile — four clauses in front of somebody who has already decided.
    expect(zone.getByText(/remove todos os seus dados/)).toBeInTheDocument();
    // The copy used to say the profile was *not* deleted, and it was right
    // until the profile tables grew an owner. It is deleted now, and a danger
    // zone that promises otherwise is the one sentence on the page that has to
    // be true.
    expect(zone.getByText(/o perfil inteiro/)).toBeInTheDocument();
    // And the word to type is translated: asking for APAGAR on an English
    // interface is a puzzle rather than a confirmation.
    expect(zone.getByText(/Digite APAGAR para confirmar/)).toBeInTheDocument();
  });

  it('deletes it once the word is typed, and reports what went', async () => {
    signedIn();
    const close = vi.spyOn(api, 'closeAccount').mockResolvedValue({
      // `profile_rows` is not padding: the API returns it and this literal is
      // typed against the generated schema, so leaving it out stopped
      // compiling the moment the types were regenerated against a server that
      // had already started sending it.
      resumes: 3, credit_entries: 2, purchases: 1, model_calls: 9, profile_rows: 12, photos: 1,
    });
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);
    await user.type(screen.getByPlaceholderText('APAGAR'), 'APAGAR');
    await user.click(screen.getByRole('button', { name: 'Apagar minha conta' }));

    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(await screen.findByRole('heading', { name: 'Conta apagada' })).toBeInTheDocument();
    expect(screen.getByText(/3 currículos/)).toBeInTheDocument();
    expect(screen.getByText(/9 chamadas de modelo/)).toBeInTheDocument();
  });

  it('keeps the page when the server refuses', async () => {
    signedIn();
    vi.spyOn(api, 'closeAccount').mockRejectedValue(new ApiError(409, 'Não dá para apagar isto.'));
    const user = userEvent.setup();

    render(<App />);
    await goToAccount(user);
    await user.type(screen.getByPlaceholderText('APAGAR'), 'APAGAR');
    await user.click(screen.getByRole('button', { name: 'Apagar minha conta' }));

    expect(await screen.findByText('Não dá para apagar isto.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Zona de perigo' })).toBeInTheDocument();
  });

});

describe('the emailed reset link', () => {
  it('takes the token out of the hash, saves and lands inside', async () => {
    // The token travels in the fragment, not the query string. Routing is real
    // paths now, so that is no longer automatic — it is the one thing left in
    // the fragment, and deliberately: a browser never sends a fragment, so the
    // token stays out of the server's log, out of any proxy, and out of the
    // `Referer` of whatever the page loads next.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    const reset = vi.spyOn(api, 'resetPassword').mockResolvedValue(
      session({ enabled: true, authenticated: true }),
    );
    window.history.pushState(null, '', '/reset-password#token=abcdefghijklmnopqrstuvwxyz');
    const user = userEvent.setup();

    render(<App />);

    await user.type(await screen.findByLabelText('Nova senha'), 'uma-senha-longa');
    await user.type(screen.getByLabelText('Repita a nova senha'), 'uma-senha-longa');
    await user.click(screen.getByRole('button', { name: 'Salvar e entrar' }));

    await waitFor(() =>
      expect(reset).toHaveBeenCalledWith('abcdefghijklmnopqrstuvwxyz', 'uma-senha-longa'),
    );
    // Not left on the reset hash: a refresh would come back here with a token
    // the server has already spent, which reads as a broken link to somebody
    // who just used it successfully.
    await waitFor(() => expect(window.location.pathname).toBe('/profile'));
  });

  it('shows this screen before the sign-in gate, not behind it', async () => {
    // Whoever followed the link cannot sign in — that is why they asked for it.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    window.history.pushState(null, '', '/reset-password#token=abcdefghijklmnopqrstuvwxyz');

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Escolha uma senha nova' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Criar conta' })).not.toBeInTheDocument();
  });

  it('still answers the address the old emails carry', async () => {
    // The route was renamed to English along with every other one. This one is
    // the exception that has to keep both spellings: it is written into an
    // email, and that email sits in an inbox until somebody reads it. Refusing
    // it would lock out exactly the people who cannot sign in.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    window.location.hash = '#/redefinir?token=abcdefghijklmnopqrstuvwxyz';

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Escolha uma senha nova' })).toBeInTheDocument();
  });

  it('says so when the link has no token in it', async () => {
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
    window.history.pushState(null, '', '/reset-password');

    render(<App />);

    expect(await screen.findByText(/não tem um link de recuperação/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Nova senha')).not.toBeInTheDocument();
  });
});

describe('the theme', () => {
  /** The three rows in the preferences menu. Options, not a cycle: a menu that
   *  hides which states exist is one you click three times to read. */
  const pick = async (user: ReturnType<typeof userEvent.setup>, name: RegExp) => {
    await openMenu(user);
    await user.click(await screen.findByRole('menuitemradio', { name }));
  };

  it('follows the machine until somebody says otherwise', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openMenu(user);

    // Nothing stamped on the root is the third state, and it is the default:
    // `prefers-color-scheme` decides, which is what a laptop that goes dark at
    // sunset is asking for.
    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(await screen.findByRole('menuitemradio', { name: /Tema do sistema/ })).toBeChecked();
  });

  it('goes to whichever one is asked for, and back to the machine', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);

    await pick(user, /Tema claro/);
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');

    await pick(user, /Tema escuro/);
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');

    await pick(user, /Tema do sistema/);
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('says which one is on, for anyone who cannot see it', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await pick(user, /Tema claro/);
    await openMenu(user);

    expect(await screen.findByRole('menuitemradio', { name: /Tema claro/ })).toBeChecked();
    expect(screen.getByRole('menuitemradio', { name: /Tema escuro/ })).not.toBeChecked();
  });

  it('remembers the choice for the next visit', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await pick(user, /Tema escuro/);

    expect(window.localStorage.getItem('theme')).toBe('dark');
  });

  it('closes on Escape and puts the keyboard back where it was', async () => {
    // A menu a keyboard can open and cannot leave is a trap.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await openMenu(user);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Preferências e conta' })).toHaveFocus();
  });
});

describe('the three languages', () => {
  /** Picking a language, which now means opening the preferences menu first. */
  const choose = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
    await openMenu(user);
    await user.click(await screen.findByRole('menuitemradio', { name: label }));
  };

  /** Which one is on, read off the menu rather than off a `<select>`. */
  const current = async (user: ReturnType<typeof userEvent.setup>) => {
    await openMenu(user);
    const rows = await screen.findAllByRole('menuitemradio');

    return rows.find((row) => row.textContent?.match(/Portugu|English|Espa/) && row.getAttribute('aria-checked') === 'true')?.textContent;
  };

  it('starts in the one the browser asked for, or what was chosen before', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);

    // The setup pins Portuguese, the way a person's own choice would.
    expect(await current(user)).toMatch(/Portugu/);
    expect(await screen.findByRole('button', { name: 'Sobre mim' })).toBeInTheDocument();
  });

  it('translates the word the danger zone asks somebody to type', async () => {
    // It was a constant: `APAGAR`, on every interface. Asking an English or a
    // Spanish reader to type a Portuguese word is a puzzle, not a
    // confirmation — and the whole point of typing it is that somebody who has
    // not read the sentence cannot get past it by clicking.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(
      session({ enabled: true, authenticated: true, email: 'p@example.com', name: 'Patrick' }),
    );
    const user = userEvent.setup();

    render(<App />);
    // The language lives in the preferences menu now, not in a `<select>` in
    // the top bar: four controls in a corner became one.
    await user.click(await screen.findByRole('button', { name: 'Preferências e conta' }));
    await user.click(await screen.findByRole('menuitemradio', { name: /English/ }));
    await user.click(await screen.findByRole('button', { name: /Test Person/ }));

    const zone = within(
      (await screen.findByRole('heading', { name: 'Danger zone' })).closest('section')!,
    );
    expect(zone.getByText('Type DELETE to confirm')).toBeInTheDocument();

    // And the button only opens for the word in the language on screen.
    const remove = zone.getByRole('button', { name: 'Delete my account' });
    await user.type(zone.getByRole('textbox'), 'APAGAR');
    expect(remove).toBeDisabled();

    await user.clear(zone.getByRole('textbox'));
    await user.type(zone.getByRole('textbox'), 'DELETE');
    expect(remove).toBeEnabled();
  });

  it('redraws the whole interface in English', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await choose(user, 'English');

    const nav = await screen.findByRole('navigation', { name: 'Sections' });
    expect(within(nav).getByRole('button', { name: 'About me' })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Roadmap' })).toBeInTheDocument();
    expect(await onProfilePage('About me', 'Breadcrumb')).toBeInTheDocument();
  });

  it('and in Spanish', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await choose(user, 'Español');

    expect(await onProfilePage('Sobre mí', 'Ruta')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mi experiencia' })).toBeInTheDocument();
  });

  it('translates what is inside a popup too', async () => {
    // The popups are drawn from the same table; a form in one language inside a
    // page in another is the usual way this goes wrong.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await choose(user, 'English');
    await user.click(await screen.findByRole('button', { name: 'Edit my experience' }));

    const dialog = within(screen.getByRole('dialog', { name: 'My experience' }));
    expect(dialog.getByRole('button', { name: 'Add experience' })).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('reads a finished résumé in the interface language when it exists', async () => {
    // The document was written once and said again by a cheaper model. The page
    // asks for the language it is reading in; a language with no translation
    // answers with the original, which is why this is safe to ask for.
    //
    // Reached by reopening a past generation rather than by generating: this is
    // about the language of a finished résumé, and the generating path would
    // drag a debounce and a poll into a test that needs neither.
    withApi();
    vi.spyOn(api, 'history').mockResolvedValue({
      count: 1,
      resumes: [{ id: '4', title: 'Uma vaga', language: 'en', status: 'ready',
                  created_at: '01/09/2026 10:00', findings: 0, template: 'classic' }],
    });
    const fetched = vi.spyOn(api, 'resume').mockResolvedValue(
      resume({ id: '4', language: 'en', languages: ['en', 'pt'] }),
    );
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    await user.click(await screen.findByRole('button', { name: /Uma vaga/ }));

    // Portuguese is on, the résumé came back in English, and a Portuguese
    // translation exists — so it is asked for.
    await waitFor(() => expect(fetched).toHaveBeenCalledWith('4', 'pt'));
  });

  it('and leaves it alone when that language was never translated', async () => {
    withApi();
    vi.spyOn(api, 'history').mockResolvedValue({
      count: 1,
      resumes: [{ id: '4', title: 'Uma vaga', language: 'en', status: 'ready',
                  created_at: '01/09/2026 10:00', findings: 0, template: 'classic' }],
    });
    const fetched = vi.spyOn(api, 'resume').mockResolvedValue(
      resume({ id: '4', language: 'en', languages: ['en'] }),
    );
    const user = userEvent.setup();

    render(<App />);
    await goTo(user, 'Gerar currículo');
    await user.click(await screen.findByRole('button', { name: /Uma vaga/ }));

    await waitFor(() => expect(fetched).toHaveBeenCalled());
    expect(fetched).not.toHaveBeenCalledWith('4', 'pt');
  });

  it('remembers the choice, and tells the page what it is', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await choose(user, 'Español');

    expect(window.localStorage.getItem('locale')).toBe('es');
    // Screen readers and the browser's own spell-checker read this.
    expect(document.documentElement.lang).toBe('es');
  });

  it('lists the résumé languages in their own words', async () => {
    // The interface and the document are two different choices: somebody
    // reading this in Portuguese may well be applying to a vacancy in English.
    // So the list of languages is written in each of them — that is what
    // somebody scanning for their own is looking for.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    // Reached through the sidebar rather than through `goToForm`, which knows
    // the Portuguese labels.
    await choose(user, 'English');
    await user.click(await screen.findByRole('button', { name: 'Generate' }));
    const step = within(
      (await screen.findByRole('heading', { name: 'Choose a layout' })).closest('section')!,
    );
    await user.click(step.getByRole('button', { name: /^Clássico/ }));
    await user.click(step.getByRole('button', { name: 'Generate' }));

    const paste = screen.queryByRole('button', { name: /paste the posting text/i });
    if (paste) await user.click(paste);

    await user.click(await screen.findByLabelText('Résumé language'));
    const list = screen.getByRole('listbox');
    expect(within(list).getByRole('option', { name: 'Português' })).toBeInTheDocument();
    expect(within(list).getByRole('option', { name: 'English' })).toBeInTheDocument();
    expect(within(list).getByRole('option', { name: 'Español' })).toBeInTheDocument();
  });
});
