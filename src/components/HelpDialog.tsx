/**
 * What this application does, in four steps, over whatever page asked.
 *
 * The content is the same four steps the generator's own column carries. That
 * is deliberate rather than lazy: help that says something different from the
 * page it is helping with is help that will drift, and these four are the whole
 * product — pick a layout, paste the vacancy, a model reads it, a credit is
 * spent once at the end.
 *
 * Below them, the address to write to when the four steps do not cover it. It
 * is the last thing in the dialog rather than the first: somebody who opened
 * "Ajuda" mostly wants to know how the thing works, and an support address at
 * the top invites a message where reading two lines would have done.
 */
import { useT } from '../i18n';
import { Modal } from './Modal';

const STEPS = ['one', 'two', 'three', 'four'] as const;

/** Written out rather than translated: an address is the same in every
 *  language, and a catalogue is the wrong place for one to go stale in. */
const SUPPORT = 'patricsilva4cs@gmail.com';

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const t = useT();

  return (
    <Modal label={t('menu.help')} onClose={onClose}>
      <section className="card glass">
        <div className="card-head">
          <h2>{t('menu.help')}</h2>
        </div>

        <ol className="aside-steps">
          {STEPS.map((step, index) => (
            <li key={step}>
              <span className="aside-step-number" aria-hidden="true">{index + 1}</span>
              {/* The sentence under the bold half, not running on after it.
                  The same shape as `PageAside`, which draws these four in the
                  column beside the generator: two places showing one list in
                  two layouts is how they drift. */}
              <span className="aside-step-body">
                <b>{t(`generate.step.${step}`)}</b>
                <span className="faint aside-step-detail">
                  {t(`generate.step.${step}.detail`)}
                </span>
              </span>
            </li>
          ))}
        </ol>

        <p className="faint aside-note">{t('generate.creditNote')}</p>

        {/* A real `mailto:`, not the address as plain text. On a phone that is
            the difference between one tap and copying an address by hand. */}
        <p className="help-support">
          {t('help.support')}{' '}
          <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>
        </p>
      </section>
    </Modal>
  );
}
