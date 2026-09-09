/**
 * Opening a link and getting the posting behind it.
 *
 * One request, on a button rather than a debounce. That is the difference from
 * `usePostingReading`: a reading follows text that is already on screen and
 * should keep up with it, while this one starts a browser on the server and
 * costs seconds, so it happens when somebody asks for it and not while they are
 * still typing the address.
 *
 * **The two kinds of failure are kept apart, and the page needs both.** A 422 is
 * a refusal — the address is not one the server will open, or the page behind it
 * is not one specific vacancy — and it will say exactly the same thing the next
 * time, so the answer is to paste the text, not to try again. Everything else is
 * a page that timed out or a classifier that was down, where trying again is the
 * right offer. Showing "tentar de novo" for a refusal sends people round a loop
 * that cannot end.
 */
import { useCallback, useState } from 'react';

import { ApiError, api, type GenerationRequest, type ImportedPosting } from '../api/client';

export type ImportState = 'idle' | 'fetching' | 'ready' | 'error';

export interface PostingImport {
  state: ImportState;
  /** What came back, or null. The caller copies the text into the form. */
  imported: ImportedPosting | null;
  error: string | null;
  /**
   * Whether the failure was the server refusing rather than failing. True means
   * the same link will be refused again, so the page offers the paste box
   * instead of a retry.
   */
  refused: boolean;
  /** False once the server has said it has no browser. The field goes away. */
  possible: boolean;
  run: (link: string) => void;
  reset: () => void;
}

export function usePostingImport(
  language: GenerationRequest['language'],
  /** Called with the advert once a link produces one. */
  onImported: (imported: ImportedPosting) => void,
  /** False when the server reported up front that it cannot open links. */
  available = true,
): PostingImport {
  const [state, setState] = useState<ImportState>('idle');
  const [imported, setImported] = useState<ImportedPosting | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  // Not `useState(available)`: the capability arrives with the profile, a
  // request or two after this hook first runs, and a `useState` initialiser
  // reads its argument once. Seeded from the prop, it latched on to the `false`
  // of the first render and never let go — so the link field worked while every
  // recovery button that asks `possible` stayed hidden. Derived, it tracks.
  const [unsupported, setUnsupported] = useState(false);

  const run = useCallback(
    (link: string) => {
      const address = link.trim();

      if (!address) return;

      setState('fetching');
      setError(null);
      setRefused(false);

      void api
        .importPosting({ link: address, language })
        .then((answer) => {
          setImported(answer);
          setState('ready');
          onImported(answer);
        })
        .catch((failure: unknown) => {
          if (!(failure instanceof ApiError)) {
            setError('Não consegui abrir esse link agora.');
            setState('error');

            return;
          }

          // A 503 here means this deployment has no browser or no small model,
          // which is permanent for this session: the field is withdrawn rather
          // than left there to fail the same way again.
          if (failure.status === 503) setUnsupported(true);

          setRefused(failure.isRefusal);
          // The server's own sentence. It was written to be read — for a
          // refusal it says what the page actually was, which is the only
          // thing anybody can act on.
          setError(failure.message);
          setState('error');
        });
    },
    [language, onImported],
  );

  const reset = useCallback(() => {
    setState('idle');
    setImported(null);
    setError(null);
    setRefused(false);
  }, []);

  return {
    state,
    imported,
    error,
    refused,
    possible: available && !unsupported,
    run,
    reset,
  };
}
