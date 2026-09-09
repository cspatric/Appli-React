/** Asking for the link first, and what happens when the page behind it is not a vacancy. */
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PostingLink } from '../components/PostingLink';
import { ApiError, api, type ImportedPosting } from '../api/client';
import { usePostingImport, type PostingImport } from '../hooks/usePostingImport';

const ADVERT =
  'Pessoa Desenvolvedora Back-End Sênior na Acme. Requisitos: Python, FastAPI, ' +
  'PostgreSQL, Docker e AWS. Responsabilidades: manter os serviços da plataforma.';

function imported(overrides: Partial<ImportedPosting> = {}): ImportedPosting {
  return {
    link: 'https://acme.com/vagas/1',
    final_url: 'https://acme.com/vagas/1',
    title: 'Pessoa Desenvolvedora Back-End Sênior',
    company: 'Acme',
    job_posting: ADVERT,
    provider: 'nova',
    ...overrides,
  };
}

function importer(overrides: Partial<PostingImport> = {}): PostingImport {
  return {
    state: 'idle',
    imported: null,
    error: null,
    refused: false,
    possible: true,
    run: vi.fn(),
    reset: vi.fn(),
    ...overrides,
  };
}

function draw(props: Partial<Parameters<typeof PostingLink>[0]> = {}) {
  const merged = {
    link: '',
    onLink: vi.fn(),
    importer: importer(),
    onPasteInstead: vi.fn(),
    templateName: 'Clássico',
    onChangeTemplate: vi.fn(),
    ...props,
  };

  render(<PostingLink {...merged} />);

  return merged;
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe('the first thing asked about a vacancy', () => {
  it('is the link, and nothing else', () => {
    draw();

    expect(screen.getByLabelText('Link da vaga')).toBeInTheDocument();
    // The whole point of the step: no textarea to choose instead, so nobody
    // has to decide between two ways of saying the same thing.
    expect(screen.queryByLabelText('Texto da vaga')).not.toBeInTheDocument();
  });

  it('will not send an empty address', async () => {
    const user = userEvent.setup();
    const props = draw({ link: '   ' });

    expect(screen.getByRole('button', { name: /Buscar a vaga/ })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Buscar a vaga/ }));

    expect(props.importer.run).not.toHaveBeenCalled();
  });

  it('opens the link when asked', async () => {
    const user = userEvent.setup();
    const props = draw({ link: 'https://acme.com/vagas/1' });

    await user.click(screen.getByRole('button', { name: /Buscar a vaga/ }));

    expect(props.importer.run).toHaveBeenCalledWith('https://acme.com/vagas/1');
  });

  it('says on the button that the page is being opened', () => {
    // The button is the whole progress report. It used to be the button *and* a
    // sentence under it saying the same thing, which was one message too many
    // for a wait of a few seconds.
    draw({ link: 'https://acme.com/vagas/1', importer: importer({ state: 'fetching' }) });

    expect(screen.getByRole('button', { name: /Abrindo a página/ })).toBeDisabled();
    expect(screen.getByLabelText('Link da vaga')).toBeDisabled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('always offers pasting the text, without putting it first', async () => {
    // Boards sit behind logins and captchas. A page that only took links would
    // dead-end on a vacancy somebody is looking straight at.
    const user = userEvent.setup();
    const props = draw();

    await user.click(screen.getByRole('button', { name: /colar o texto da vaga/ }));

    expect(props.onPasteInstead).toHaveBeenCalled();
  });
});

describe('when the page behind the link is not a vacancy', () => {
  const refusal = importer({
    state: 'error',
    refused: true,
    error: 'Esta página lista 20 vagas, não uma delas.',
  });

  it('shows what the page actually was', () => {
    draw({ importer: refusal });

    expect(screen.getByText('Esta página lista 20 vagas, não uma delas.')).toBeInTheDocument();
  });

  it('does not offer a retry, and leaves the way out to the popup', () => {
    // The server has already decided about this page and will decide the same
    // way again; a retry button would be a loop that cannot end. What to do
    // instead opens by itself, as the paste box — see `PastePosting`, mounted
    // by the screen rather than by this form, so there is one of it.
    draw({ importer: refusal });

    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument();
    // The escape hatch that is always there, refusal or not.
    expect(screen.getByRole('button', { name: /colar o texto da vaga/ })).toBeInTheDocument();
  });

  it('but does offer one when the page merely failed to load', () => {
    draw({
      importer: importer({
        state: 'error',
        refused: false,
        error: 'Essa página demorou demais para carregar.',
      }),
    });

    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});

describe('usePostingImport', () => {
  it('hands the advert to whoever asked for it', async () => {
    vi.spyOn(api, 'importPosting').mockResolvedValue(imported());
    const adopted = vi.fn();

    const { result } = renderHook(() => usePostingImport('pt', adopted));
    await act(async () => result.current.run('https://acme.com/vagas/1'));

    expect(adopted).toHaveBeenCalledWith(expect.objectContaining({ job_posting: ADVERT }));
    expect(result.current.state).toBe('ready');
  });

  it('trims the address and refuses to send an empty one', async () => {
    const call = vi.spyOn(api, 'importPosting').mockResolvedValue(imported());

    const { result } = renderHook(() => usePostingImport('pt', vi.fn()));
    await act(async () => result.current.run('   '));

    expect(call).not.toHaveBeenCalled();
  });

  it('marks a 422 as a refusal, so the page stops offering a retry', async () => {
    vi.spyOn(api, 'importPosting').mockRejectedValue(
      new ApiError(422, 'Esta página é uma tela de login.'),
    );

    const { result } = renderHook(() => usePostingImport('pt', vi.fn()));
    await act(async () => result.current.run('https://acme.com/x'));

    expect(result.current.refused).toBe(true);
    // The server's own sentence, not a generic one: it is the only thing
    // anybody can act on.
    expect(result.current.error).toBe('Esta página é uma tela de login.');
  });

  it('does not mark a failure that is worth retrying as a refusal', async () => {
    vi.spyOn(api, 'importPosting').mockRejectedValue(new ApiError(502, 'Demorou demais.'));

    const { result } = renderHook(() => usePostingImport('pt', vi.fn()));
    await act(async () => result.current.run('https://acme.com/x'));

    expect(result.current.refused).toBe(false);
    expect(result.current.possible).toBe(true);
  });

  it('withdraws the field for good when the server has no browser', async () => {
    // A 503 is permanent for this session: leaving the link box there would
    // only let it fail the same way again.
    vi.spyOn(api, 'importPosting').mockRejectedValue(
      new ApiError(503, 'Este servidor não consegue abrir links.'),
    );

    const { result } = renderHook(() => usePostingImport('pt', vi.fn()));
    await act(async () => result.current.run('https://acme.com/x'));

    await waitFor(() => expect(result.current.possible).toBe(false));
  });

  it('starts out impossible when the server said so up front', () => {
    const { result } = renderHook(() => usePostingImport('pt', vi.fn(), false));

    expect(result.current.possible).toBe(false);
  });

  it('forgets an import, so a new link does not inherit the old advert', async () => {
    vi.spyOn(api, 'importPosting').mockResolvedValue(imported());

    const { result } = renderHook(() => usePostingImport('pt', vi.fn()));
    await act(async () => result.current.run('https://acme.com/vagas/1'));
    act(() => result.current.reset());

    expect(result.current.imported).toBeNull();
    expect(result.current.state).toBe('idle');
  });
});
