/**
 * Editing one section of the profile.
 *
 * The section is held as a local draft while it is being edited and sent whole
 * on save, which is what the API takes: records with an id are updated, new ones
 * created, missing ones removed. That means adding a row, reordering and
 * deleting are all the same operation, and none of them touches the server until
 * somebody says so.
 *
 * `dirty` exists so the save button can be honest about whether there is
 * anything to save.
 *
 * `save` answers whether it worked. It used to return nothing and record the
 * outcome in `state`, which was enough while the only caller was a button that
 * stays on screen either way. Closing the popup saves too now, and that caller
 * has to know: a refused save has to keep the form open rather than take the
 * work down with it.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';

import { api, type EditableSection, type ProfileSectionUpdate } from '../api/client';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export interface Editor<T> {
  draft: T;
  dirty: boolean;
  state: SaveState;
  error: string | null;
  set: (next: T) => void;
  /** Sends the draft. Resolves true when the server took it. */
  save: () => Promise<boolean>;
  /**
   * What the popup calls on its way out: save if there is anything to save.
   *
   * Separate from `save` because the two answer different questions. `save` is
   * a button being pressed, and pressing it with nothing to send should still
   * be a request if somebody asks for one. This is "finish up", and finishing
   * up an untouched form is not a write -- it resolves true and sends nothing.
   */
  commit: () => Promise<boolean>;
  reset: () => void;
}

export function useProfileEditor<T>(
  section: EditableSection,
  initial: T,
  toBody: (draft: T) => ProfileSectionUpdate,
  onSaved: () => void,
  language = 'en',
): Editor<T> {
  const [draft, setDraft] = useState<T>(initial);
  const [state, setState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);

  // A fresh profile arriving from the server replaces a draft nobody has
  // touched, and leaves an edit in progress alone.
  const pristine = useMemo(() => JSON.stringify(initial), [initial]);
  useEffect(() => {
    setDraft((current) => (JSON.stringify(current) === pristine ? current : current));
  }, [pristine]);

  const dirty = JSON.stringify(draft) !== pristine;

  const set = useCallback((next: T) => {
    setDraft(next);
    setState('idle');
    setError(null);
  }, []);

  const reset = useCallback(() => {
    setDraft(JSON.parse(pristine) as T);
    setState('idle');
    setError(null);
  }, [pristine]);

  const save = useCallback(async () => {
    setState('saving');
    setError(null);

    try {
      await api.saveProfileSection(section, toBody(draft), language);
      setState('saved');
      onSaved();
      setTimeout(() => setState((current) => (current === 'saved' ? 'idle' : current)), 2000);

      return true;
    } catch (failure) {
      setState('error');
      setError(failure instanceof Error ? failure.message : 'Não consegui salvar.');

      return false;
    }
  }, [section, toBody, draft, language, onSaved]);

  const commit = useCallback(async () => (dirty ? save() : true), [dirty, save]);

  return { draft, dirty, state, error, set, save, commit, reset };
}
