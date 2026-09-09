/**
 * The offer to install this as an app, in the two places it belongs.
 *
 * `InstallOffer` is the permanent one, at the foot of the navigation: it is
 * there from the first render until the app is installed, so somebody who wants
 * it can always find it rather than waiting for a browser bar that may never
 * come. `InstallBanner` is the noticeable one, above the bottom of a phone
 * screen, and it can be dismissed for the session — always available is the
 * requirement, always in the way is not.
 *
 * When the browser hands over a real prompt both raise it directly. When it
 * does not — iOS, or a desktop Firefox — the same click opens the words for
 * doing it by hand, because "install" that leads to nothing is worse than a
 * sentence explaining where the button is.
 */
import { useCallback, useState } from 'react';

import type { Install, Manual } from '../hooks/useInstall';
import { DownloadIcon } from './icons';
import { Modal } from './Modal';

const DISMISSED = 'install-banner-dismissed';

const STEPS: Record<Manual, string[]> = {
  ios: [
    'Toque em Compartilhar na barra do Safari — o quadrado com a seta para cima.',
    'Role a lista e escolha “Adicionar à Tela de Início”.',
    'Confirme em “Adicionar”. O app aparece junto dos outros.',
  ],
  android: [
    'Abra o menu do navegador — os três pontinhos no canto.',
    'Escolha “Instalar app” ou “Adicionar à tela inicial”.',
    'Confirme. O app abre em tela cheia, sem a barra do navegador.',
  ],
  desktop: [
    'Na barra de endereço, clique no ícone de instalar — uma tela com uma seta.',
    'Se ele não estiver lá, abra o menu do navegador e procure “Instalar Appli”.',
    'Confirme em “Instalar”.',
  ],
};

const WHY = 'Instalado, ele abre em tela cheia, direto da tela inicial, e guarda o que já baixou — então abre rápido mesmo numa rede ruim.';

function Steps({ manual, onClose }: { manual: Manual; onClose: () => void }) {
  return (
    <Modal label="Instalar o app" onClose={onClose}>
      <section className="card">
        <div className="card-head">
          <h2>Instalar o app</h2>
        </div>
        <p className="muted">{WHY}</p>
        <ol className="install-steps">
          {STEPS[manual].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </Modal>
  );
}

/** Raise the browser's prompt, or explain the manual route. Shared by both. */
function useOffer(install: Install) {
  const [showing, setShowing] = useState(false);

  const act = useCallback(() => {
    if (!install.promptable) {
      setShowing(true);

      return;
    }

    void install.install().then((outcome) => {
      // The prompt is spent once raised. If it was refused, the by-hand route
      // is all that is left, and offering it unasked would be nagging.
      if (outcome === 'unavailable') setShowing(true);
    });
  }, [install]);

  return { act, showing, close: () => setShowing(false) };
}

/** The permanent entry, at the foot of the navigation. */
export function InstallOffer({ install }: { install: Install }) {
  const { act, showing, close } = useOffer(install);

  if (install.installed) return null;

  return (
    <>
      <button type="button" className="ghost small install-offer" onClick={act}>
        <DownloadIcon />
        Instalar app
      </button>
      {showing && <Steps manual={install.manual} onClose={close} />}
    </>
  );
}

function stillWanted(): boolean {
  try {
    return sessionStorage.getItem(DISMISSED) === null;
  } catch {
    // A private window can throw on the read alone. Showing the banner is the
    // safer half of that guess: it is dismissible either way.
    return true;
  }
}

/** The one a phone actually notices. Drawn only on a narrow screen, by CSS. */
export function InstallBanner({ install }: { install: Install }) {
  const { act, showing, close } = useOffer(install);
  const [wanted, setWanted] = useState(stillWanted);

  const dismiss = () => {
    setWanted(false);
    try {
      sessionStorage.setItem(DISMISSED, '1');
    } catch {
      // Dismissed for this render either way; it comes back next visit.
    }
  };

  if (install.installed || !wanted) return null;

  return (
    <>
      <div className="install-banner" role="region" aria-label="Instalar o app">
        <span className="brand-mark">
          <DownloadIcon />
        </span>
        <div className="install-banner-body">
          <strong>Use como app</strong>
          <span className="faint">Abre em tela cheia, direto da tela inicial.</span>
        </div>
        <button type="button" className="primary small" onClick={act}>
          Instalar
        </button>
        <button type="button" className="icon" aria-label="Agora não" onClick={dismiss}>
          ×
        </button>
      </div>
      {showing && <Steps manual={install.manual} onClose={close} />}
    </>
  );
}
