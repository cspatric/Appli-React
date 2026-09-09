/**
 * Who is signed in, and what the application should do about it.
 *
 * `enabled` and `authenticated` used to be two different questions because a
 * deployment with no OAuth client was open to everybody. Password accounts ended
 * that: the server always requires a session now, and `enabled` stays only
 * because the contract publishes it.
 *
 * `needsOnboarding` is the third state that matters. Signed in and never asked
 * the opening questions is not the same as signed in — the first one belongs on
 * the onboarding page, and the difference is one field rather than a guess based
 * on an empty profile.
 */
import { useCallback, useEffect, useState } from 'react';

import { api, type AuthProviderList, type SessionResponse } from '../api/client';

export interface Session {
  loading: boolean;
  enabled: boolean;
  authenticated: boolean;
  needsOnboarding: boolean;
  email: string | null;
  name: string | null;
  providers: AuthProviderList['providers'];
  /** Re-reads `/auth/session`. What a finished sign-in or onboarding calls. */
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

export function useSession(): Session {
  const [session, setSession] = useState<SessionResponse | null>(null);
  const [providers, setProviders] = useState<AuthProviderList['providers']>([]);

  const load = useCallback(async () => {
    const current = await api.session().catch(() => null);

    // A session endpoint that cannot be reached is treated as signed out. The
    // alternative -- assuming a session -- draws the whole application for
    // somebody who will get a 401 from every request inside it.
    setSession(
      current ?? {
        enabled: true,
        authenticated: false,
        email: null,
        name: null,
        has_password: false,
        needs_onboarding: false,
      },
    );

    // Asked either way. It used to be asked only when signed out — "only worth
    // it when there is a login screen to draw buttons on" — and that quietly
    // emptied the list everywhere else, so the account page's password block
    // could never name the provider it was talking about. One small GET.
    const available = await api.providers().catch(() => null);

    if (available) setProviders(available.providers);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const signOut = useCallback(async () => {
    await api.signOut().catch(() => undefined);
    window.location.assign('/');
  }, []);

  return {
    loading: session === null,
    enabled: session?.enabled ?? true,
    authenticated: session?.authenticated ?? false,
    needsOnboarding: session?.needs_onboarding ?? false,
    email: session?.email ?? null,
    name: session?.name ?? null,
    providers,
    refresh: load,
    signOut,
  };
}
