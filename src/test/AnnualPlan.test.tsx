/**
 * The card for the plan that is charged in twelve and delivered over a year.
 *
 * What is being held shut is a sentence somebody could feel misled by: the plan
 * used to read "R$ 39,90 /mês", which is the instalment and not the commitment.
 * The card now says both, and this is the test that keeps it saying both.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Plans } from '../components/Plans';
import type { Credits } from '../hooks/useCredits';
import { annualPlan, credits as creditBalance, plans } from './factories';

function draw() {
  const catalogue = plans();

  const state = {
    ...creditBalance({ enabled: true, balance: 0 }),
    plans: [...catalogue.plans, annualPlan()],
    history: [],
    perResume: 1,
    refresh: vi.fn(),
    message: null,
  } as unknown as Credits;

  render(
    <Plans
      credits={state}
      flow={{ state: 'idle', open: vi.fn(), close: vi.fn() } as never}
      chosen={null}
      onChoose={vi.fn()}
      buyerName="Ana"
      buyerEmail="ana@example.com"
    />,
  );
}

describe('the annual plan', () => {
  it('leads with the instalment, because that is what plans are compared by', () => {
    draw();

    // Twice on the card by design: once as the headline number and once inside
    // the line that spells out the year. The headline is the one in the price.
    const headline = screen.getAllByText(/R\$\s?39,90/)[0]!;

    expect(headline.closest('.plan-price')).not.toBeNull();
  });

  it('and says the whole commitment right under it', () => {
    // The half that was missing. "12x de R$ 39,90 — R$ 478,80 no ano, em uma
    // compra só" is three facts: what is charged each month, what it comes to,
    // and that it is one purchase rather than a subscription to cancel.
    draw();

    const total = screen.getByText(/12x de/);

    expect(total).toHaveTextContent(/R\$\s?478,80/);
    expect(total).toHaveTextContent(/no ano/);
    expect(total).toHaveTextContent(/uma compra só/);
  });

  it('counts the résumés by the month, not by the year', () => {
    // 40 a month is the promise; 480 is what it adds up to, and printing that
    // as the headline would read as "480 now".
    draw();

    expect(screen.getByText(/40 currículos por mês/)).toBeInTheDocument();
  });

  it('prices a résumé over the whole year', () => {
    // R$ 478,80 for 480 résumés. Dividing the year's price by one month's forty
    // would have printed R$ 12,00 each.
    draw();

    expect(screen.getByText(/R\$\s?1,00 cada/)).toBeInTheDocument();
  });

  it('offers to buy it rather than to subscribe', () => {
    // There is nothing to cancel: one sale, twelve card instalments.
    draw();

    expect(screen.queryByRole('button', { name: /Assinar/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Comprar' }).length).toBeGreaterThan(0);
  });
});
