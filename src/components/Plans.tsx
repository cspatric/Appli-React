/**
 * The catalogue, the balance and the extract.
 *
 * Prices are per plan and per resume, because the second number is the one
 * people actually compare and working it out in their head is friction nobody
 * needs at the moment they are deciding to pay.
 */
import type { Plan } from '../api/client';
import type { CheckoutFlow } from '../hooks/useCheckout';
import type { Credits } from '../hooks/useCredits';
import { useI18n, type Translate } from '../i18n';
import { Checkout } from './Checkout';
import { Crumbs } from './Crumbs';
import { RowTable } from './RowTable';
import { CoinIcon, RepeatIcon } from './icons';

const REASONS: Record<string, string> = {
  welcome: 'plans.reason.welcome',
  purchase: 'plans.reason.purchase',
  generation: 'plans.reason.generation',
  refund: 'plans.reason.refund',
  // The words were written and the mapping was not, so a reward showed up in
  // the extract as the literal string `referral`.
  referral: 'plans.reason.referral',
  adjustment: 'plans.reason.adjustment',
};

/** Always in reais: this is what the card is charged, whatever the page reads in. */
function money(cents: number, locale: string): string {
  return (cents / 100).toLocaleString(locale, { style: 'currency', currency: 'BRL' });
}

function PlanCard({ plan, onChoose, t, locale }: {
  plan: Plan;
  onChoose: (plan: Plan) => void;
  t: Translate;
  locale: string;
}) {
  const free = plan.price_cents === 0;

  return (
    <section className={`card plan${plan.highlighted ? ' plan-featured' : ''}`}>
      {plan.highlighted && <span className="plan-flag">{t('plans.mostChosen')}</span>}

      {/* A loop for the plan that delivers over a year and a coin for the ones
          delivered at once: the difference between them is the thing people
          most often get wrong about a plan priced per month. */}
      <span className="figure-mark" aria-hidden="true">
        {plan.recurring ? <RepeatIcon /> : <CoinIcon />}
      </span>

      <h2>{plan.name}</h2>

      {/* The instalment is the big number because it is the one somebody
          compares plans by, and the total is right under it because it is the
          one they are committing to. Showing only "R$ 39,90 /mês" for a plan
          that charges the year in twelve is the sentence people feel misled
          by afterwards, and it is the whole reason this card was changed. */}
      <p className="plan-price">
        {free
          ? t('plans.free')
          : money(plan.recurring ? plan.instalment_cents : plan.price_cents, locale)}
        {plan.recurring && (
          <span className="faint"> {t('plans.perInstalment', { months: plan.months })}</span>
        )}
      </p>
      {plan.recurring && (
        <p className="plan-total">
          {t('plans.yearTotal', {
            months: plan.months,
            each: money(plan.instalment_cents, locale),
            total: money(plan.price_cents, locale),
          })}
        </p>
      )}
      <p className="plan-unit">
        {t(plan.recurring ? 'plans.resumesMonthly' : 'plans.resumes', { count: plan.credits })}
        {!free && ` · ${t('plans.each', { price: money(plan.price_per_resume_cents, locale) })}`}
      </p>
      <p className="muted plan-blurb">{plan.blurb}</p>
      <button
        type="button"
        className={plan.highlighted ? 'primary' : 'ghost'}
        disabled={free}
        onClick={() => onChoose(plan)}
      >
        {t(free ? 'plans.included' : 'plans.buy')}
      </button>
    </section>
  );
}


interface Props {
  credits: Credits;
  flow: CheckoutFlow;
  chosen: Plan | null;
  onChoose: (plan: Plan | null) => void;
  buyerName: string;
  buyerEmail: string;
}

export function Plans({ credits, flow, chosen, onChoose, buyerName, buyerEmail }: Props) {
  const { t, locale } = useI18n();

  const close = () => {
    flow.cancel();
    onChoose(null);
  };

  if (chosen) {
    return (
      <>
        <h1 className="sr-only">{t('page.plans.title')}</h1>
        {/* The way out of a payment screen, in the place every other screen
            keeps it. "Cancelar" inside the card does the same thing, and both
            are worth having: one is where somebody looks to leave a page, the
            other is where they look to abandon a form. */}
        <Crumbs
          label={t('profile.crumb')}
          path={[t('page.plans.title'), chosen.name]}
          onBack={close}
          backLabel={t('plans.backToCatalogue')}
        />
        <Checkout
          plan={chosen}
          flow={flow}
          payment={credits.payment}
          defaultName={buyerName}
          defaultEmail={buyerEmail}
          onClose={close}
        />
      </>
    );
  }

  return (
    <div className="grid">
      <h1 className="sr-only">{t('page.plans.title')}</h1>
      <Crumbs path={[t('page.plans.title')]} label={t('profile.crumb')} />
      {credits.message && <p className="status ready">{credits.message}</p>}

      <div className="plan-grid">
        {credits.plans.map((plan) => (
          <PlanCard key={plan.code} plan={plan} onChoose={onChoose} t={t} locale={locale} />
        ))}
      </div>

      {credits.enabled && (
        <section className="card">
          <div className="card-head">
            <h2>{t('plans.extract')}</h2>
          </div>

          {/* The same table as the vacancies. Two screens listing records is
              one shape, and the difference between them is what goes in the
              cells -- see `RowTable`. Read rather than opened: there is no
              page behind a ledger row. */}
          <RowTable
            columns={[
              t('plans.column.movement'),
              t('plans.column.amount'),
              t('plans.column.when'),
            ]}
            widths="auto auto"
            rows={credits.history.map((entry) => ({
              id: entry.id,
              // The sign is the mark: an entry is money in or money out, and
              // that is the first thing anybody reads a statement for.
              mark: entry.amount > 0 ? '+' : '−',
              title: REASONS[entry.reason] ? t(REASONS[entry.reason]!) : entry.reason,
              under: entry.note,
              cells: [
                <span
                  className={`rowtable-tag${entry.amount > 0 ? ' is-ok' : ' is-warn'}`}
                  key="amount"
                >
                  {entry.amount > 0 ? `+${entry.amount}` : entry.amount}
                </span>,
                <span className="rowtable-when" key="when">
                  {entry.created_at.replace('T', ' ').slice(0, 16)}
                </span>,
              ],
            }))}
            empty={t('plans.nothingYet')}
          />
        </section>
      )}
    </div>
  );
}
