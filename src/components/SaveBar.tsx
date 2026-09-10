/**
 * The save button, and an honest word about what happened.
 *
 * It used to carry a "discard" beside it and the words "unsaved changes" when
 * the form had been touched. Both are gone, and for the same reason the popup
 * stopped asking on the way out: closing saves now, so there is no state where
 * somebody needs telling that their typing has not been written down yet, and
 * no moment where the useful offer is to throw it away. What is left is the
 * button, and the sentence the server sent back when a save failed.
 */
import type { Editor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';

export function SaveBar<T>({ editor }: { editor: Editor<T> }) {
  const t = useT();
  const { dirty, state, error, save } = editor;
  const messages: Record<string, string> = {
    saving: t('common.saving'),
    saved: t('common.saved'),
  };

  return (
    <div className="save-bar">
      <button
        type="button"
        className="primary small"
        onClick={() => void save()}
        disabled={!dirty || state === 'saving'}
      >
        {state === 'saving' ? t('common.saving') : t('common.save')}
      </button>
      <span className={`faint ${state === 'error' ? 'save-error' : ''}`}>
        {error ?? messages[state] ?? ''}
      </span>
    </div>
  );
}
