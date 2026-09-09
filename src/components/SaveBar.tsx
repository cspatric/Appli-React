/** Save, discard, and an honest word about what happened. */
import type { Editor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';

export function SaveBar<T>({ editor }: { editor: Editor<T> }) {
  const t = useT();
  const { dirty, state, error, save, reset } = editor;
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
      {dirty && state !== 'saving' && (
        <button type="button" className="ghost small" onClick={reset}>
          {t('common.discard')}
        </button>
      )}
      <span className={`faint ${state === 'error' ? 'save-error' : ''}`}>
        {error ?? messages[state] ?? (dirty ? t('common.unsaved') : '')}
      </span>
    </div>
  );
}
