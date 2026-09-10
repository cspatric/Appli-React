/**
 * The name and the mark.
 *
 * The shape is drawn twice on purpose -- once in `public/favicon.svg` for the
 * browser tab and once in `icons.tsx` for the interface, which needs it in
 * `currentColor` and without its tile. Two files holding one shape is exactly
 * the pair that drifts, so the test is that they agree.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Wordmark } from '../components/Wordmark';
import { LogoIcon } from '../components/icons';
// The file itself, as text. Read through the bundler rather than the file
// system: this is a browser-environment test and has no `node:fs` types.
import favicon from '../../public/favicon.svg?raw';
import '../i18n';

/** The two paths the A is made of, as written in the favicon. */
const CHEVRON = 'M7 25.2 16 7.3l9 17.9';
const CROSSBAR = 'M11.5 19.6h9';

describe('the wordmark', () => {
  it('is the name, as one readable string', () => {
    // The square after it is decoration. A screen reader has to say "Appli",
    // and a page search has to find it.
    render(<Wordmark />);

    expect(screen.getByText('Appli')).toBeInTheDocument();
  });

  it('and the square is not part of what is read', () => {
    const { container } = render(<Wordmark />);

    expect(container.textContent).toBe('Appli');
    expect(container.querySelector('.wordmark-mark')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('the mark', () => {
  it('is an A in the favicon', () => {
    expect(favicon).toContain(CHEVRON);
    expect(favicon).toContain(CROSSBAR);
  });

  it('and the same A in the interface', () => {
    const { container } = render(<LogoIcon />);
    const drawn = [...container.querySelectorAll('path')].map((path) => path.getAttribute('d'));

    expect(drawn).toContain(CHEVRON);
    expect(drawn).toContain(CROSSBAR);
  });

  it('which takes its colour from whatever it is drawn inside', () => {
    // The tile behind it already carries the gradient; a hard-coded white here
    // would be invisible the day somebody puts it on a light surface.
    const { container } = render(<LogoIcon />);

    expect(container.querySelector('g')).toHaveAttribute('stroke', 'currentColor');
  });

  it('and is thick enough to survive a favicon', () => {
    // Sixteen pixels is where this is actually read. A hairline there is one
    // grey row, so the stroke widths are part of the design, not a detail.
    const widths = [...favicon.matchAll(/stroke-width="([\d.]+)"/g)].map((m) => Number(m[1]));

    expect(widths.length).toBeGreaterThan(0);
    expect(Math.min(...widths)).toBeGreaterThanOrEqual(4);
  });
});
