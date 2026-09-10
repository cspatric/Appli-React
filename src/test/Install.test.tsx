/** The offer to install: always there, and honest about how in each browser. */
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { InstallBanner, InstallOffer } from '../components/Install';
import { useInstall, type Install } from '../hooks/useInstall';

function offer(overrides: Partial<Install> = {}): Install {
  return {
    installed: false,
    promptable: false,
    manual: 'android',
    install: vi.fn().mockResolvedValue('unavailable'),
    ...overrides,
  };
}

/** The Chromium event, close enough to the real one for the hook to use it. */
function promptEvent(outcome: 'accepted' | 'dismissed' = 'accepted') {
  // `cancelable`, as the real one is: preventing it is what stops the browser
  // showing its own bar, and an uncancelable stand-in would not prove that.
  const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string }>;
  };
  event.prompt = vi.fn().mockResolvedValue(undefined);
  event.userChoice = Promise.resolve({ outcome });

  return event;
}

beforeEach(() => {
  // The banner's own dismissal, and only it: see `setup.ts` for what else
  // lives in session storage.
  sessionStorage.removeItem('install-banner-dismissed');
});

describe('the permanent offer', () => {
  it('is on screen before the browser has offered anything of its own', () => {
    // The whole point: an install button that waits for `beforeinstallprompt`
    // is a button that never appears in the browsers that never fire it.
    render(<InstallOffer install={offer()} />);

    expect(screen.getByRole('button', { name: 'Instalar app' })).toBeInTheDocument();
  });

  it('is gone once the app is installed', () => {
    render(<InstallOffer install={offer({ installed: true })} />);

    expect(screen.queryByRole('button', { name: 'Instalar app' })).not.toBeInTheDocument();
  });

  it('raises the browser prompt when there is one', async () => {
    const install = vi.fn().mockResolvedValue('accepted');
    const user = userEvent.setup();

    render(<InstallOffer install={offer({ promptable: true, install })} />);
    await user.click(screen.getByRole('button', { name: 'Instalar app' }));

    expect(install).toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('explains the manual route when there is no prompt', async () => {
    const user = userEvent.setup();

    render(<InstallOffer install={offer({ manual: 'ios' })} />);
    await user.click(screen.getByRole('button', { name: 'Instalar app' }));

    // iOS reads no manifest and fires no event, so words are the only offer.
    expect(await screen.findByRole('dialog', { name: 'Instalar o app' })).toBeInTheDocument();
    expect(screen.getByText(/Adicionar à Tela de Início/)).toBeInTheDocument();
  });

  it('gives each browser its own words', async () => {
    const user = userEvent.setup();

    render(<InstallOffer install={offer({ manual: 'desktop' })} />);
    await user.click(screen.getByRole('button', { name: 'Instalar app' }));

    expect(await screen.findByText(/barra de endereço/)).toBeInTheDocument();
    expect(screen.queryByText(/Compartilhar/)).not.toBeInTheDocument();
  });
});

describe('the banner', () => {
  it('offers the install', () => {
    render(<InstallBanner install={offer()} />);

    expect(screen.getByRole('region', { name: 'Instalar o app' })).toBeInTheDocument();
  });

  it('goes away when dismissed, and stays away for the session', async () => {
    const user = userEvent.setup();

    const { unmount } = render(<InstallBanner install={offer()} />);
    await user.click(screen.getByRole('button', { name: 'Agora não' }));

    expect(screen.queryByRole('region', { name: 'Instalar o app' })).not.toBeInTheDocument();

    // Still gone after a re-render: dismissing it once is enough, and a banner
    // that came back on the next navigation would be worse than none.
    unmount();
    render(<InstallBanner install={offer()} />);

    expect(screen.queryByRole('region', { name: 'Instalar o app' })).not.toBeInTheDocument();
  });

  it('is never drawn over an app that is already installed', () => {
    render(<InstallBanner install={offer({ installed: true })} />);

    expect(screen.queryByRole('region', { name: 'Instalar o app' })).not.toBeInTheDocument();
  });
});

describe('useInstall', () => {
  it('captures the browser prompt instead of letting it show its own bar', async () => {
    const { result } = renderHook(() => useInstall());
    const event = promptEvent();

    act(() => {
      window.dispatchEvent(event);
    });

    await waitFor(() => expect(result.current.promptable).toBe(true));
    // Prevented, so the browser's own mini-bar — smaller, easier to miss, and
    // unrepeatable once dismissed — does not appear instead.
    expect(event.defaultPrevented).toBe(true);
  });

  it('reports the outcome and spends the prompt', async () => {
    const { result } = renderHook(() => useInstall());

    act(() => {
      window.dispatchEvent(promptEvent('accepted'));
    });
    await waitFor(() => expect(result.current.promptable).toBe(true));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.install();
    });

    expect(outcome).toBe('accepted');
    // The event cannot be raised twice, so keeping it would leave a button that
    // silently does nothing.
    expect(result.current.promptable).toBe(false);
    expect(result.current.installed).toBe(true);
  });

  it('says so rather than throwing when no prompt was ever offered', async () => {
    const { result } = renderHook(() => useInstall());

    await expect(result.current.install()).resolves.toBe('unavailable');
  });

  it('notices an install that happened outside this page', async () => {
    const { result } = renderHook(() => useInstall());

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    await waitFor(() => expect(result.current.installed).toBe(true));
  });
});
