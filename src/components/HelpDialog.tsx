/**
 * What this application does, in four steps, over whatever page asked.
 *
 * The content is the same four steps the generator's own column carries. That
 * is deliberate rather than lazy: help that says something different from the
 * page it is helping with is help that will drift, and these four are the whole
 * product — pick a layout, paste the vacancy, a model reads it, a credit is
 * spent once at the end.
 *
 * There is no support address here because there is not one to give. A line
 * inviting somebody to write to an inbox nobody reads is worse than no line.
 */
import { useT } from '../i18n';
import { Modal } from './Modal';

const STEPS = ['one', 'two', 'three', 'four'] as const;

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
              <span>
                <b>{t(`generate.step.${step}`)}</b>{' '}
                <span className="faint">{t(`generate.step.${step}.detail`)}</span>
              </span>
            </li>
          ))}
        </ol>

        <p className="faint aside-note">{t('generate.creditNote')}</p>
      </section>
    </Modal>
  );
}
