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
  //: One entry per question, by position. Kept rather than accumulated into a
  //: list of yeses, because a step that can be walked back has to be able to
  //: show what was chosen last time and to change it.
  const [answers, setAnswers] = useState<(boolean | undefined)[]>([]);
  //: Which way the last move went, so the card arrives from the side it came
  //: from. See `.quiz-step` in the stylesheet.
  const [back, setBack] = useState(false);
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

  /** Choose, without moving. Confirming is what moves. */
  const choose = useCallback(
    (has: boolean) => {
      setAnswers((kept) => {
        const next = [...kept];
        next[at] = has;

        return next;
      });
    },
    [at],
  );

  const forward = useCallback(() => {
    setBack(false);

    if (at + 1 < questions.length) setAt(at + 1);
    else setStage('done');
  }, [at, questions.length]);

  const backward = useCallback(() => {
    setBack(true);

    // From the summary, back is the last question again; from the first
    // question there is nothing behind, and the way out is the skip.
    if (stage === 'done') {
      setStage('answering');
      setAt(Math.max(0, questions.length - 1));

      return;
    }

    setAt((position) => Math.max(0, position - 1));
  }, [stage, questions.length]);

  //: What was said yes to, in the order it was asked. Derived rather than
  //: kept: an answer that can be changed twice would otherwise be counted
  //: twice, which is how somebody ends up with "React, React" in a profile.
  const yes = questions.filter((_, index) => answers[index] === true);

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
            {/* The bar moves between questions, so the step reads as travel
                through a short list rather than as the card blinking. */}
            <div className="quiz-progress" aria-hidden="true">
              <span style={{ width: `${((at + 1) / questions.length) * 100}%` }} />
            </div>

            {/* Keyed by position, so React builds a new element per question
                and the arrival animation plays again. Without the key it is
                the same node with new text in it, which is the blink. */}
            <div className={`quiz-step${back ? ' is-back' : ''}`} key={at}>
              <h2>{question.question}</h2>
              <p className="muted">{t('quiz.why')}</p>

              {/* Chosen, not submitted. Pressing yes used to jump straight to
                  the next question, which left nowhere to notice a misread
                  question and no way back from one. */}
              <div className="quiz-choices" role="group" aria-label={question.question}>
                <button
                  type="button"
                  className={`quiz-choice${answers[at] === true ? ' is-on' : ''}`}
                  aria-pressed={answers[at] === true}
                  onClick={() => choose(true)}
                >
                  {t('quiz.yes')}
                </button>
                <button
                  type="button"
                  className={`quiz-choice${answers[at] === false ? ' is-on' : ''}`}
                  aria-pressed={answers[at] === false}
                  onClick={() => choose(false)}
                >
                  {t('quiz.no')}
                </button>
              </div>
            </div>

            <div className="quiz-actions">
              <button
                type="button"
                className="button ghost small"
                disabled={at === 0}
                onClick={backward}
              >
                {t('quiz.back')}
              </button>

              <span className="quiz-spacer" />

              <button
                type="button"
                className="button primary small"
                // Nothing to confirm until something is chosen: a next button
                // that silently means "no" answers the question for somebody.
                disabled={answers[at] === undefined}
                onClick={forward}
              >
                {t(at + 1 < questions.length ? 'quiz.confirm' : 'quiz.finish')}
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
          <div className={`quiz-step${back ? ' is-back' : ''}`}>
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

            <div className="quiz-actions">
              <button
                type="button"
                className="button ghost small"
                disabled={stage === 'saving' || questions.length === 0}
                onClick={backward}
              >
                {t('quiz.back')}
              </button>

              <span className="quiz-spacer" />

              <button
                type="button"
                className="button primary"
                disabled={stage === 'saving'}
                onClick={() => void keep()}
              >
                {t(stage === 'saving' ? 'quiz.saving' : 'quiz.generate')}
              </button>
            </div>
          </div>
        )}
      </section>
    </Modal>
  );
}
