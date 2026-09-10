/**
 * Refusing to spend a credit on a profile with nothing in it.
 *
 * The assertion that matters is the negative one: `generate` is never called.
 * A dialog that appears *and* fires the request would be a dialog that costs a
 * credit to read.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from '../api/client';
import { Generate } from '../components/Generate';
import { insight, templates } from './factories';
import type { Generation } from '../hooks/useGeneration';
import type { Credits } from '../hooks/useCredits';

function generation(overrides: Partial<Generation> = {}): Generation {
  return {
    phase: 'idle',
    resume: null,
    error: null,
    generate: vi.fn(),
    reset: vi.fn(),
    open: vi.fn(),
    ...overrides,
  } as unknown as Generation;
}

const credits = {
  enabled: true,
  balance: 5,
  perResume: 1,
  plans: [],
  history: [],
  message: null,
  refresh: vi.fn(),
} as unknown as Credits;

beforeEach(() => {
  // The picker fetches its own catalogue, and the form asks a small model to
  // read the posting. Neither is what this file is about.
  vi.spyOn(api, 'templates').mockResolvedValue(templates());
  vi.spyOn(api, 'readPosting').mockResolvedValue(insight());
});

function draw(empty: boolean, gen = generation()) {
  const onFillProfile = vi.fn();

  render(
    <Generate
      credits={credits}
      generation={gen}
      history={[]}
      onOpenResume={vi.fn()}
      onLeaveResume={vi.fn()}
      compilerAvailable
      linkImportAvailable={false}
      onBuy={vi.fn()}
      profileEmpty={empty}
      onFillProfile={onFillProfile}
    />,
  );

  return { onFillProfile };
}

/**
 * Chooses a layout, walks to the form, and fills it in.
 *
 * Returns the submit button only once it has unlocked: the form waits for the
 * small model to read the posting, so clicking before that is clicking a
 * disabled control and proves nothing.
 */
async function reachTheForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click((await screen.findAllByRole('button', { name: /Clássico|Classic/ }))[0]!);
  await user.click(screen.getByRole('button', { name: /Gerar currículo|Generate/ }));

  const box = await screen.findByLabelText(/Texto da vaga|Posting text/);
  await user.type(box, 'Vaga de pessoa desenvolvedora backend. '.repeat(6));

  const submit = screen.getByRole('button', { name: /Gerar currículo|Generate/ });
  await waitFor(() => expect(submit).toBeEnabled(), { timeout: 4000 });

  return submit;
}

// Both walk the real flow — pick a layout, type a posting, wait for the small
// model's reading to unlock the button — which is a few seconds of debounce
// before the assertion. The default 5s is enough alone and not under a full
// suite, and a flaky test is worse than a slow one.
const SLOW = { timeout: 20_000 };

describe('generating with an empty profile', () => {
  it('says so instead of spending a credit', async () => {
    const gen = generation();
    const user = userEvent.setup();
    const { onFillProfile } = draw(true, gen);

    await user.click(await reachTheForm(user));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(gen.generate).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /Preencher meu perfil|Fill in my profile/ }));
    expect(onFillProfile).toHaveBeenCalled();
  }, SLOW);

  it('and gets out of the way once there is something on the profile', async () => {
    const gen = generation();
    const user = userEvent.setup();
    draw(false, gen);

    await user.click(await reachTheForm(user));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(gen.generate).toHaveBeenCalled();
  }, SLOW);
});
