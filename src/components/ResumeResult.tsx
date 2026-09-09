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
 * The fidelity findings stay first, above all of it. They are the one thing on
 * this page that says the resume might be wrong, and a warning under a chart is
 * a warning nobody read.
 */
import { Suspense, lazy, useState } from 'react';

import { api, type JobInsight, type ResumeDetail } from '../api/client';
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
import { useLocale } from '../i18n';
import { readingIn } from '../insight';
import { SkillGaps } from './SkillGaps';

interface Props {
  resume: ResumeDetail;
  /** What the small model read of the posting, when it was read. */
  insight: JobInsight | null;
  onAddToRoadmap?: (skill: string) => Promise<void>;
}

export function ResumeResult({ resume, insight, onAddToRoadmap }: Props) {
  const [copied, setCopied] = useState(false);
  const locale = useLocale();
  const { content } = resume;
  const findings = content.findings ?? [];
  // The résumé's language and the reader's language are different questions:
  // the reading was made in the language the résumé was asked for, and this
  // block is read by whoever is browsing.
  const prose = insight ? readingIn(insight, locale) : null;

  const copyLatex = async () => {
    await navigator.clipboard.writeText(resume.latex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="grid">
      {findings.length > 0 && (
        <section className="card glass">
          <h2>Confira antes de enviar</h2>
          <p className="faint" style={{ margin: '4px 0 12px' }}>
            O que o perfil não sustenta. Não bloqueia o PDF — a decisão é sua.
          </p>
          <ul className="findings">
            {findings.map((finding) => (
              <li key={`${finding.field}:${finding.value}`}>
                <code>{finding.value || '(vazio)'}</code> {finding.reason}
                <div className="faint" style={{ marginTop: 3 }}>
                  em {finding.field}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card glass">
        <div className="card-head">
          <div>
            <h2>{content.title || 'Currículo'}</h2>
            <p className="faint">
              {content.provider ? `montado por ${content.provider}` : 'pronto'}
              {(content.annotations ?? []).length > 0 && ' · os porquês estão na margem'}
            </p>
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
            <button type="button" className="ghost small" onClick={copyLatex}>
              {copied ? 'Copiado' : 'Copiar .tex'}
            </button>
          </div>
        </div>

        {/* Above the page, inside the same card. It belongs to this document —
            the areas were scored by the call that wrote it, and they are read
            next to it, not beside the advert on the way in. */}
        <CoverageRadar areas={content.coverage ?? []} />

        <Suspense fallback={<div className="page-skeleton" aria-hidden="true" />}>
          <ResumeReader
            url={api.pdfUrl(resume.id, resume.language)}
            title={`Currículo: ${content.title}`}
            annotations={content.annotations ?? []}
          />
        </Suspense>
      </section>

      {insight && prose && (
        <section className="card glass">
          <div className="card-head">
            {/* No "read by <model>": which provider answered is this
                application's plumbing, and naming a vendor's SKU at somebody
                reading about a job tells them nothing they can use. */}
            <h2>O quanto isto responde à vaga</h2>
          </div>

          <div className="match-block">
            <MatchRing score={insight.match_score ?? 0} summary={prose.match_summary} />

            <div className="match-side">
              {(prose.strengths ?? []).length > 0 && (
                <>
                  <h3>O que pesa a seu favor</h3>
                  <ul className="insight-list good">
                    {(prose.strengths ?? []).map((item) => (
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

      {insight && prose && (
        <section className="card glass">
          <div className="card-head">
            <h2>O que a vaga pede e você ainda não tem</h2>
            <span className="faint">Com o motivo de valer a pena para o seu perfil</span>
          </div>

          <SkillGaps gaps={prose.gaps ?? []} onAdd={onAddToRoadmap} />
        </section>
      )}

      <section className="card glass">
        <h2>Por que estas escolhas</h2>
        <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>
          {content.rationale}
        </p>
      </section>
    </div>
  );
}
