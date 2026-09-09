/**
 * The panel beside the posting: what the cheap model made of it.
 *
 * The reading is asked for on a debounce rather than on every keystroke,
 * because every call is a model call somebody is paying for. Pasting an advert
 * is one paste and then a pause, so a second and a half of quiet is the signal
 * that the text has stopped moving.
 *
 * Two things this hook is careful about:
 *
 * **It does not read the same text twice.** The last text sent is remembered, so
 * a re-render, a language change back and forth, or a stray keystroke that is
 * then undone does not buy a second reading of the same words.
 *
 * **A reading belongs to the text it was made from.** Editing the posting after
 * a reading arrives clears it, which is also what re-locks the generate button:
 * a match score for the previous advert is worse than no score at all.
 *
 * A posting reopened from a past generation is primed rather than re-read: that
 * text was read once and paid for, and its reading is stored, so adopting it
 * fills the panel without buying a second answer to the same question.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError, api, type GenerationRequest, type JobInsight } from '../api/client';

/** How long the text has to sit still before it is worth paying to read. */
export const READ_DELAY_MS = 1500;

/** The server's own floor, mirrored so nothing is sent that it would refuse. */
export const MIN_POSTING_LENGTH = 40;

export type ReadingState = 'idle' | 'reading' | 'ready' | 'error';

export interface Reading {
  state: ReadingState;
  insight: JobInsight | null;
  error: string | null;
  /** False when no small model is configured; the panel says so rather than waiting. */
  possible: boolean;
  /** Ask now, without waiting for the debounce. For the retry button. */
  readNow: () => void;
  forget: () => void;
}

export function usePostingReading(
  posting: string,
  language: GenerationRequest['language'],
  link: string,
  /**
   * A posting and its stored reading, from a past generation. Memoise it: it is
   * adopted whenever its identity changes.
   */
  primed?: { posting: string; insight: JobInsight } | null,
): Reading {
  const [state, setState] = useState<ReadingState>('idle');
  const [insight, setInsight] = useState<JobInsight | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [possible, setPossible] = useState(true);

  // What was last sent, so the same words are never paid for twice.
  const sent = useRef('');
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;

    return () => {
      alive.current = false;
    };
  }, []);

  // What came back from a past generation was already read and already paid
  // for. Adopting it fills the panel and, by marking the text as sent, stops
  // the debounce from buying a second reading of the same words.
  useEffect(() => {
    if (!primed) return;

    sent.current = primed.posting.trim();
    setInsight(primed.insight);
    setState('ready');
  }, [primed]);

  const read = useCallback(
    async (text: string, force = false) => {
      const trimmed = text.trim();

      if (trimmed.length < MIN_POSTING_LENGTH) return;
      if (!force && trimmed === sent.current) return;

      sent.current = trimmed;
      setState('reading');
      setError(null);

      try {
        const answer = await api.readPosting({ job_posting: text, language, link });
        if (!alive.current) return;

        setInsight(answer);
        setState('ready');
      } catch (failure) {
        if (!alive.current) return;

        // 503 is this deployment having no small model, or every provider being
        // down. Either way the panel is not coming, and a spinner that never
        // resolves is the worst of the three answers.
        if (failure instanceof ApiError && failure.status === 503) setPossible(false);

        // Cleared, so the next pause tries again rather than sitting on a
        // request that has already failed.
        sent.current = '';
        setState('error');
        setError(failure instanceof Error ? failure.message : 'Não consegui ler esta vaga.');
      }
    },
    [language, link],
  );

  // A reading belongs to the text it was made from: the moment the text stops
  // matching, the panel and the unlocked button go with it.
  useEffect(() => {
    if (insight && posting.trim() !== sent.current) {
      setInsight(null);
      setState('idle');
    }
  }, [posting, insight]);

  useEffect(() => {
    if (!possible) return;
    if (posting.trim().length < MIN_POSTING_LENGTH) return;
    if (posting.trim() === sent.current) return;

    const timer = setTimeout(() => void read(posting), READ_DELAY_MS);

    return () => clearTimeout(timer);
  }, [posting, possible, read]);

  const readNow = useCallback(() => {
    setPossible(true);
    void read(posting, true);
  }, [posting, read]);

  const forget = useCallback(() => {
    sent.current = '';
    setInsight(null);
    setState('idle');
    setError(null);
  }, []);

  return { state, insight, error, possible, readNow, forget };
}
