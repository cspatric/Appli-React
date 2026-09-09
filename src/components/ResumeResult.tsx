/**
 * The finished resume, and everything worth knowing before sending it.
 *
 * Read top to bottom, it answers three questions in the order somebody asks
 * them. *Is this the resume I want?* — the page itself, drawn here rather than
 * behind a link, with the model's reasons in the margin beside the parts they
 * are about. *How well does it answer the vacancy?* — the match, as a ring that
 * fills. *What would make the next one better?* — what the posting asked for
 * that the profile does not have, each with the reason it is worth learning,
 * and a way to put it on the roadmap.
 *
 * **The fidelity findings are not drawn here.** They were, first and loudest,
 * on the argument that a warning under a chart is a warning nobody reads. What
 * they actually produced was a block of "no experience in the profile carries
 * this company" — one line per job, on a résumé built from that same profile,
 * every time. A check that fires on everything says nothing about anything, and
 * a page that opens with four false alarms teaches people to scroll past the
 * one that is real.
 *
 * The check itself still runs and its findings are still stored on the content
 * and served by the API; what changed is that this page does not lead with
 * them. Putting them back means fixing what they match first.
 */
import { Suspense, lazy } from 'react';

import { api, type ResumeDetail } from '../api/client';
import { DownloadIcon } from './icons';
import { CoverageRadar } from './CoverageRadar';
import { MatchRing } from './MatchRing';
/**
 * Loaded when a finished resume is on screen, and not before.
 *
 * The reader carries `pdf.js`, which is most of a megabyte. Bundled eagerly it
 * was paid for by everybody who opened the application — including the many
 * visits that never generate anything. Split, it arrives in the second where a
 * PDF is about to be drawn, which is the only second it is any use.
 */
const ResumeReader = lazy(() =>
  import('./ResumeReader').then((module) => ({ default: module.ResumeReader })),
);
import { SkillGaps } from './SkillGaps';

interface Props {
  resume: ResumeDetail;
  onAddToRoadmap?: (skill: string) => Promise<void>;
}

export function ResumeResult({ resume, onAddToRoadmap }: Props) {
  const { content } = resume;


  return (
    <div className="grid">
      {/* Its own two cards, above the page they are about — not panels inside
          the résumé's card. They are a reading of this document, not part of
          its chrome, and nesting a card in a card made them look like a
          footnote to the download button. */}
      <CoverageRadar areas={content.coverage ?? []} />

      <section className="card glass">
        <div className="card-head">
          <div>
            <h2>{content.title || 'Currículo'}</h2>
          </div>
          <div className="head-tools">
            {/* The language being shown, not the one it was written in: a
                translation is a different document with its own LaTeX. */}
            <a
              className="button ghost small"
              href={api.pdfUrl(resume.id, resume.language)}
              download
            >
              <DownloadIcon />
              Baixar
            </a>
          </div>
        </div>

        <Suspense fallback={<div className="page-skeleton" aria-hidden="true" />}>
          <ResumeReader
            url={api.pdfUrl(resume.id, resume.language)}
            title={`Currículo: ${content.title}`}
            annotations={content.annotations ?? []}
          />
        </Suspense>
      </section>

      {/* From the content, not from the reading. All of this compares the
          candidate against the posting, which is what makes it the expensive
          half: it needs the profile in the prompt and a model good enough to
          weigh it. The reading that runs while somebody pastes an advert does
          none of that any more — so these appear once, when the résumé does. */}
      {/* The score and the gaps on one line. They are the two halves of the same
          answer — how well this lands, and what would make the next one land
          better — and stacked, the second was below the fold on the screen
          where somebody is deciding what to go and learn. */}
      <div className="result-split">
      {(content.match_score ?? 0) > 0 && (
        <section className="card glass">
          <div className="card-head">
            {/* No "read by <model>": which provider answered is this
                application's plumbing, and naming a vendor's SKU at somebody
                reading about a job tells them nothing they can use. */}
            <h2>O quanto isto responde à vaga</h2>
          </div>

          <div className="match-block">
            <MatchRing score={content.match_score ?? 0} summary={content.match_summary ?? ''} />

            <div className="match-side">
              {(content.strengths ?? []).length > 0 && (
                <>
                  <h3>O que pesa a seu favor</h3>
                  <ul className="insight-list good">
                    {(content.strengths ?? []).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              )}
              <p className="faint" style={{ marginTop: 12 }}>
                O número compara o seu perfil com o que este anúncio pede. Não é uma nota do seu
                currículo, e ninguém do outro lado o vê.
              </p>
            </div>
          </div>
        </section>
      )}

      {(content.gaps ?? []).length > 0 && (
        <section className="card glass">
          <div className="card-head">
            <h2>O que a vaga pede e você ainda não tem</h2>
            <span className="faint">Com o motivo de valer a pena para o seu perfil</span>
          </div>

          <SkillGaps gaps={content.gaps ?? []} onAdd={onAddToRoadmap} />
        </section>
      )}
      </div>

      <section className="card glass">
        <h2>Por que estas escolhas</h2>
        <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>
          {content.rationale}
        </p>
      </section>
    </div>
  );
}
