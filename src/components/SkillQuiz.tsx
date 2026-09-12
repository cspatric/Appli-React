/**
 * The questions asked between pressing generate and the résumé being written.
 *
 * A profile is always out of date. Not because somebody has not done the work —
 * because they wrote it once, before this posting existed, and nobody lists
 * everything they have ever touched. The generator may only claim what the
 * profile backs, which is the rule that keeps a résumé honest and is also the
 * rule that loses somebody a job they were qualified for: the posting asks for
 * jQuery and BigQuery, the profile mentions neither, and the page reports two
 * gaps to a person who has used both for years.
 *
 * So it asks first. One question on screen at a time, yes or no, and then the
 * generation starts.
 *
 * **A yes is written to the profile, not to the generation request.** Handing
 * it straight to the model would mean a résumé claiming something the profile
 * does not back, which is the one thing this application refuses to do. In the
 * profile it is where every other fact about this person is: theirs, editable,
 * and still true the next time they generate. It fixes the cause rather than
 * this one document.
 *
 * **It is never a gate.** No questions, a model that will not answer, a failed
 * save: every one of those ends the same way, with the résumé being generated.
 * The quiz is an improvement on the way to the thing somebody asked for, and an
 * improvement that can block it is a bug.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { api, type ProfileQuestion, type SkillFamily } from '../api/client';
import { useI18n } from '../i18n';
import { Loading } from './Loading';
import { Modal } from './Modal';

interface Props {
  /** The posting about to be answered, as it will be sent to generate. */
  posting: string;
  /** Called when the résumé should be written — always, eventually. */
  onDone: () => void;
  /** The profile changed, so whatever is showing it should read it again. */
  onSaved?: () => void;
}

type Stage = 'asking' | 'answering' | 'done' | 'saving';

export function SkillQuiz({ posting, onDone, onSaved }: Props) {
  const { t, locale } = useI18n();
  const [stage, setStage] = useState<Stage>('asking');
  const [questions, setQuestions] = useState<ProfileQuestion[]>([]);
  const [at, setAt] = useState(0);
  const [yes, setYes] = useState<ProfileQuestion[]>([]);
  //: So a slow answer to a quiz somebody has already left cannot reopen it.
  const alive = useRef(true);
  //: Held in a ref because the parent rebuilds it on every render, and this
  //: effect is about the posting, not about the identity of a callback.
  const finish = useRef(onDone);
  finish.current = onDone;

  useEffect(() => () => {
    alive.current = false;
  }, []);

  useEffect(() => {
    void api
      .profileQuestions({ job_posting: posting, language: locale })
      .then((answer) => {
        if (!alive.current) return;

        // Nothing to ask is the usual answer and a complete one: the profile
        // already covers what this posting names.
        if ((answer.questions ?? []).length === 0) {
          finish.current();

          return;
        }

        setQuestions(answer.questions ?? []);
        setStage('answering');
      })
      .catch(() => {
        // No model, no network, a refusal: none of them are a reason to stop
        // somebody generating the thing they pressed the button for.
        if (alive.current) finish.current();
      });
  }, [posting, locale]);

  const answer = useCallback(
    (has: boolean) => {
      const question = questions[at];

      if (has && question) setYes((kept) => [...kept, question]);

      if (at + 1 < questions.length) setAt(at + 1);
      else setStage('done');
    },
    [at, questions],
  );

  /** Write the yeses into the profile's skill families, then generate. */
  const keep = useCallback(async () => {
    if (yes.length === 0) {
      onDone();

      return;
    }

    setStage('saving');

    try {
      const profile = await api.profile('pt');
      const families: SkillFamily[] = Object.entries(profile.skills ?? {}).map(
        ([label, technologies]) => ({ label, technologies }),
      );

      for (const question of yes) {
        const label = (question.family || t('quiz.otherFamily')).trim();
        const existing = families.find(
          (family) => family.label.toLowerCase() === label.toLowerCase(),
        );

        if (!existing) {
          families.push({ label, technologies: question.skill });

          continue;
        }

        // Not twice: somebody may have answered yes to something that is in
        // another family under a different spelling, and a list that says
        // "React, React" is a profile that looks automated.
        const already = existing.technologies
          .split(',')
          .some((one) => one.trim().toLowerCase() === question.skill.toLowerCase());

        if (!already) {
          existing.technologies = existing.technologies
            ? `${existing.technologies}, ${question.skill}`
            : question.skill;
        }
      }

      await api.saveProfileSection('skills', { skills: families }, 'pt');
      onSaved?.();
    } catch {
      // The résumé is still worth writing. What is lost is one improvement to
      // it, and telling somebody their profile could not be saved on the screen
      // where they are waiting for a document helps nobody.
    }

    onDone();
  }, [yes, onDone, onSaved, t]);

  const question = questions[at];

  return (
    <Modal label={t('quiz.label')} onClose={onDone}>
      <section className="card quiz">
        {stage === 'asking' && (
          <>
            <h2>{t('quiz.preparing')}</h2>
            <p className="muted">{t('quiz.preparing.note')}</p>
            <Loading inline />
          </>
        )}

        {stage === 'answering' && question && (
          <>
            <span className="quiz-count">
              {t('quiz.step', { step: at + 1, total: questions.length })}
            </span>
            <h2>{question.question}</h2>
            <p className="muted">{t('quiz.why')}</p>

            <div className="quiz-answers">
              <button type="button" className="button primary" onClick={() => answer(true)}>
                {t('quiz.yes')}
              </button>
              <button type="button" className="button ghost" onClick={() => answer(false)}>
                {t('quiz.no')}
              </button>
            </div>

            {/* Leaving is one press, at every step. Somebody who wants the
                résumé now is not helped by four more questions. */}
            <button type="button" className="linklike quiz-skip" onClick={onDone}>
              {t('quiz.skip')}
            </button>
          </>
        )}

        {(stage === 'done' || stage === 'saving') && (
          <>
            <h2>{yes.length > 0 ? t('quiz.adding') : t('quiz.nothingToAdd')}</h2>

            {yes.length > 0 && (
              <>
                <div className="chips quiz-kept">
                  {yes.map((one) => (
                    <span className="chip accent" key={one.skill}>
                      {one.skill}
                    </span>
                  ))}
                </div>
                <p className="muted">{t('quiz.adding.note')}</p>
              </>
            )}

            <div className="quiz-answers">
              <button
                type="button"
                className="button primary"
                disabled={stage === 'saving'}
                onClick={() => void keep()}
              >
                {t(stage === 'saving' ? 'quiz.saving' : 'quiz.generate')}
              </button>
            </div>
          </>
        )}
      </section>
    </Modal>
  );
}
