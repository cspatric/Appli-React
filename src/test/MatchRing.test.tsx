/**
 * The four rings the headline is made of.
 *
 * The score on its own was a number with no handle: 30% says how far away
 * without saying from what, or which part of it is worth doing something about.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { I18nProvider } from '../i18n';
import { MatchRing } from '../components/MatchRing';

const PARTS = [
  { part: 'skills', score: 8, note: 'Cobre a stack' },
  { part: 'experience', score: 4, note: 'Um ano' },
  { part: 'profile', score: 6, note: '' },
  { part: 'edge', score: 1, note: 'Sem startup' },
];

function draw(parts = PARTS) {
  return render(
    <I18nProvider>
      <MatchRing score={6} summary="Cobre os fundamentos." parts={parts} />
    </I18nProvider>,
  );
}

describe('the match, split four ways', () => {
  it('draws one ring per part, named', () => {
    draw();

    for (const name of ['Habilidades', 'Experiência', 'Perfil', 'Diferenciais']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it('always in the same order, however they arrive', () => {
    // Ordered by the model they would swap places between two generations of
    // the same résumé, which reads as the reading itself having changed.
    //
    // Read off the visible captions rather than by text: each ring also carries
    // its label inside a screen-reader line, so a text query finds every name
    // twice.
    const { container } = draw([...PARTS].reverse());

    const names = [...container.querySelectorAll('.match-part-name')]
      .map((node) => node.textContent);

    expect(names).toEqual(['Habilidades', 'Experiência', 'Perfil', 'Diferenciais']);
  });

  it('and draws none of them when the parts are missing', () => {
    // Every résumé generated before this existed has a headline and no parts.
    // The headline still has to draw; the row under it simply is not there.
    const { container } = render(
      <I18nProvider>
        <MatchRing score={6} summary="Ainda assim." />
      </I18nProvider>,
    );

    expect(container.querySelector('.match-parts')).toBeNull();
    expect(screen.getByText('Ainda assim.')).toBeInTheDocument();
  });
});
