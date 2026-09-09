/**
 * "There is nothing to build a résumé from yet", said before anything is spent.
 *
 * A generation reads the profile and asks a model to choose from it. With an
 * empty profile it would be choosing from nothing, and the two things it can
 * come back with are a page carrying only a name or an invention — so the trip
 * is not worth a credit, and this says so before one moves.
 *
 * **The server refuses this too**, in `domain/readiness.py`. This is the polite
 * half; that is the half that holds when the request does not come from this
 * button. Neither is redundant: without the dialog somebody finds out by being
 * charged nothing and shown an error, which reads like a fault.
 *
 * It offers the way out rather than only the bad news. The one thing to do
 * about it is on the other page, so the button goes there.
 */
import { useT } from '../i18n';
import { Modal } from './Modal';

interface Props {
  onClose: () => void;
  /** Takes them to "Sobre mim", which is the only thing to do about this. */
  onFillIn: () => void;
}

export function ProfileEmpty({ onClose, onFillIn }: Props) {
  const t = useT();

  return (
    <Modal label={t('empty.title')} onClose={onClose}>
      <section className="card glass empty-dialog">
        <div className="card-head">
          <h2>{t('empty.title')}</h2>
        </div>

        <p>{t('empty.body')}</p>
        <p className="faint">{t('empty.reassure')}</p>

        <div className="save-bar">
          <button type="button" className="primary" onClick={onFillIn}>
            {t('empty.fillIn')}
          </button>
          <button type="button" className="ghost" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </section>
    </Modal>
  );
}
