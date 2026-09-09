/**
 * What the small model made of the posting, beside the posting.
 *
 * Four things, in the order they get decided: what the role is, what it pays,
 * how well this profile fits it, and what is missing. It sits next to the text
 * rather than under it because it is read while the text is still being
 * checked — the point is to know whether this vacancy is worth a credit before
 * spending one.
 *
 * Two honesty rules the panel keeps:
 *
 * **A quoted salary and an estimated one are drawn differently.** The API says
 * which through `pay_is_stated`, and showing both the same way would be
 * presenting a guess as a fact.
 *
 * **The score is a reading, not a verdict.** It is stated out of ten with the
 * model that produced it named underneath, and the gaps it found are listed
 * rather than softened — that list is the useful half.
 */
import type { InsightReading, JobInsight } from '../api/client';
import { readingIn } from '../insight';
import type { Reading } from '../hooks/usePostingReading';
import { useI18n, type Translate } from '../i18n';
import { InsightRadar } from './InsightRadar';

const PERIODS: Record<string, string> = {
  month: 'insight.perMonth',
  year: 'insight.perYear',
  hour: 'insight.perHour',
};

function money(value: number, currency: string, locale: string): string {
  const code = currency || 'BRL';

  try {
    return value.toLocaleString(locale, {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    });
  } catch {
    // An unknown three-letter code from a model is not a reason to draw nothing.
    return `${code} ${Math.round(value).toLocaleString(locale)}`;
  }
}

function Pay({ insight, t, locale }: { insight: JobInsight; t: Translate; locale: string }) {
  const low = insight.pay_low ?? 0;
  const high = insight.pay_high ?? 0;

  if (low <= 0 && high <= 0) {
    return (
      <div className="insight-block">
        <h3>{t('insight.pay')}</h3>
        <p className="faint">{t('insight.noPay')}</p>
      </div>
    );
  }

  const range = low > 0 && high > 0 && high !== low
    ? `${money(low, insight.pay_currency ?? '', locale)} – ${money(high, insight.pay_currency ?? '', locale)}`
    : money(Math.max(low, high), insight.pay_currency ?? '', locale);

  return (
    <div className="insight-block">
      <h3>{t('insight.pay')}</h3>
      <p className="insight-pay">{range}</p>
      <p className="faint">
        {PERIODS[insight.pay_period ?? ''] ? t(PERIODS[insight.pay_period ?? '']!) : insight.pay_period}
        {/* Only the stated case is flagged. The heading above says "valor
            aproximado" for both, which is what an unstated range honestly is —
            so a pill reading "estimativa do modelo" beside it said the same
            thing twice, in the application's own vocabulary rather than the
            reader's. Removed on request; it has been put back once. */}
        {insight.pay_is_stated && (
          <>
            {' · '}
            <span className="pill ready">{t('insight.payStated')}</span>
          </>
        )}
      </p>
    </div>
  );
}

function Match(
  { insight, prose, t }:
  { insight: JobInsight; prose: InsightReading; t: Translate },
) {
  const score = insight.match_score ?? 0;
  const tone = score >= 7 ? 'good' : score >= 4 ? 'fair' : 'poor';

  return (
    <div className="insight-block">
      <h3>{t('insight.match')}</h3>

      <div className="match-head">
        <span className={`match-score ${tone}`}>{score}</span>
        <span className="faint">{t('insight.outOfTen')}</span>
      </div>

      <div
        className="match-bar"
        role="meter"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-label={t('insight.matchLabel', { score })}
      >
        <span className={`match-fill ${tone}`} style={{ width: `${score * 10}%` }} />
      </div>

      {prose.match_summary && <p className="faint">{prose.match_summary}</p>}

      {(prose.strengths ?? []).length > 0 && (
        <div className="insight-block">
          <h3>{t('insight.forYou')}</h3>
          <p className="faint insight-lead">{t('insight.strengthsLead')}</p>
          <ul className="insight-list good">
            {(prose.strengths ?? []).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {(prose.gaps ?? []).length > 0 && (
        <div className="insight-block">
          <h3>{t('insight.missing')}</h3>
          <p className="faint insight-lead">{t('insight.gapsLead')}</p>
          {/* The name only. Why each one is worth closing is a paragraph, and
              it belongs on the result page where there is room to read it. */}
          <ul className="insight-list poor">
            {(prose.gaps ?? []).map((gap) => (
              <li key={gap.skill}>{gap.skill}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function JobInsightPanel({ reading }: { reading: Reading }) {
  const { t, locale } = useI18n();
  const { state, insight, error, possible, readNow } = reading;

  if (!possible) {
    return (
      <section className="card glass insight">
        <div className="card-head">
          <h2>{t('insight.title')}</h2>
        </div>
        <p className="notice">
          {t('insight.noModel')}
        </p>
      </section>
    );
  }

  if (state === 'reading') {
    return (
      <section className="card glass insight" aria-busy="true">
        <div className="card-head">
          <h2>{t('insight.title')}</h2>
          <span className="faint">{t('insight.reading')}</span>
        </div>
        <div className="insight-skeleton">
          {[0, 1, 2, 3, 4].map((row) => (
            <span key={row} style={{ width: `${90 - row * 12}%` }} />
          ))}
        </div>
      </section>
    );
  }

  if (state === 'error') {
    return (
      <section className="card glass insight">
        <div className="card-head">
          <h2>{t('insight.title')}</h2>
        </div>
        <p className="status danger">{error}</p>
        <button type="button" className="ghost small" onClick={readNow} style={{ marginTop: 12 }}>
          {t('common.retry')}
        </button>
      </section>
    );
  }

  if (!insight) {
    return (
      <section className="card glass insight">
        <div className="card-head">
          <h2>{t('insight.title')}</h2>
        </div>
        <p className="faint">{t('insight.waiting')}</p>
        <p className="faint" style={{ marginTop: 10 }}>
          {t('insight.unlocks')}
        </p>
      </section>
    );
  }

  const prose = readingIn(insight, locale);

  return (
    <section className="card glass insight">
      <div className="card-head">
        <h2>{t('insight.title')}</h2>
      </div>

      <div className="insight-block">
        <h3>{t('insight.role')}</h3>
        <p className="insight-title">{insight.title}</p>
        {insight.company && <p className="faint">{insight.company}</p>}
        <div className="chips">
          {prose.seniority && <span className="chip">{prose.seniority}</span>}
          {prose.arrangement && <span className="chip">{prose.arrangement}</span>}
        </div>
      </div>

      {prose.summary && (
        <div className="insight-block">
          <h3>{t('insight.whatItIs')}</h3>
          <p className="muted" style={{ fontSize: 13 }}>
            {prose.summary}
          </p>
        </div>
      )}

      <Pay insight={insight} t={t} locale={locale} />
      <Match insight={insight} prose={prose} t={t} />
      {/* Only once the model has answered, and only when it gave enough axes
          to be a shape. Before that this column is short and the space beside
          the advert is empty, which is honest: there is nothing to chart. */}
      <InsightRadar areas={prose.dimensions ?? []} />
    </section>
  );
}
