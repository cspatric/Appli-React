import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './App';
import { captureReferral } from './referral';
import './styles.css';

const root = document.getElementById('root');

if (!root) throw new Error('The page has no #root to mount into.');

// Before the first render, so the code is out of the address bar by the time
// anybody can copy it, and stashed by the time a sign-up can read it.
captureReferral();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

/**
 * The worker that makes this installable, registered after the page is drawn.
 *
 * Production only. In development the bundle is unhashed and served by Vite,
 * so a worker caching it would answer every reload with the build from before
 * the edit — which looks exactly like a change that did not take.
 *
 * Deliberately after `load`: registration competes with the first paint for the
 * same network, and nothing on screen waits for it.
 */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // An install offer this page cannot honour is the only cost, and there is
      // nothing here a person could do about it.
    });
  });
}
