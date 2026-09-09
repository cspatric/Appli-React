/**
 * The photograph, and the two things somebody does to it: replace, remove.
 *
 * **No preview state of its own.** It shows `/api/profile/photo`, and after an
 * upload it shows it again with a new `?v=`. That is one source of truth rather
 * than two: a local `URL.createObjectURL` preview would look right while the
 * request failed, and the picture on this page has to be the picture the server
 * will serve on the next one.
 *
 * **It saves on its own**, unlike every field beside it. A photograph is not
 * text in a form — the moment somebody picks a file, they have decided — and
 * making it wait for "Guardar" means a picture that silently is not saved when
 * the popup is closed.
 *
 * The file input is hidden behind its label, because the browser's own
 * `<input type="file">` cannot be styled and says "Nenhum arquivo escolhido"
 * next to a button that has just replaced the file.
 */
import { useRef, useState } from 'react';

import { api } from '../api/client';
import { useT } from '../i18n';
import { Avatar } from './Avatar';

interface Props {
  /** Shown as initials while there is no photograph. */
  name: string;
}

export function PhotoPicker({ name }: Props) {
  const t = useT();
  const file = useRef<HTMLInputElement>(null);
  // Bumped after every change, and it is what makes the browser fetch the new
  // picture: same URL, and the cache is doing exactly what it was told to.
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setFailure('');

    try {
      await work();
      setVersion(version + 1);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : t('photo.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-picker">
      <Avatar name={name} version={version} size={84} />

      <div className="photo-actions">
        <label className={`button ghost small${busy ? ' is-busy' : ''}`}>
          {busy ? t('photo.working') : t('photo.change')}
          <input
            ref={file}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={busy}
            onChange={(event) => {
              const chosen = event.target.files?.[0];

              // Cleared straight away: picking the same file twice in a row
              // fires no `change` at all if the input still holds it.
              event.target.value = '';

              if (chosen) void run(() => api.uploadPhoto(chosen));
            }}
          />
        </label>

        <button
          type="button"
          className="linkish small"
          disabled={busy}
          onClick={() => void run(() => api.removePhoto())}
        >
          {t('photo.remove')}
        </button>

        <p className="faint">{t('photo.rules')}</p>
        {failure && <p className="status danger" role="alert">{failure}</p>}
      </div>
    </div>
  );
}
