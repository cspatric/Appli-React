/** The front page: what a stranger sees, and where its two buttons go. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '../App';
import { api } from '../api/client';
import { TABLES } from '../dictionary';
import { plans, session } from './factories';
import '../i18n';

function withApi() {
  vi.spyOn(api, 'session').mockResolvedValue(session({ enabled: true, authenticated: false }));
  vi.spyOn(api, 'providers').mockResolvedValue({ enabled: true, providers: [] });
  vi.spyOn(api, 'plans').mockResolvedValue(plans());
}

beforeEach(() => {
  window.history.pushState(null, '', '/');
});

describe('the front page', () => {
  it('is what the root address answers with, not the password form', async () => {
    // It used to be the sign-in screen, which is the right page for whoever
    // already knows what this is and the wrong one for everybody else.
    withApi();

    render(<App />);

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByLabelText('Senha')).not.toBeInTheDocument();
  });

  it('has the five sections it promises, and a footer', async () => {
    withApi();

    render(<App />);
    await screen.findByRole('heading', { level: 1 });

    // Counted by their headings rather than by tag, because a `section` with no
    // heading is a div and does not count as one to anybody reading the page.
    const headings = screen.getAllByRole('heading', { level: 2 });

    expect(headings.length).toBeGreaterThanOrEqual(5);
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('offers one door in the bar, and the other in the footer', async () => {
    // The bar used to carry both. Two small buttons in the same corner, next
    // to a wordmark and two preference controls, is the row that overflowed a
    // phone -- so the bar keeps the one the page is written for and "Entrar"
    // stays in the footer, where somebody who already has an account is
    // perfectly able to look for it.
    withApi();

    render(<App />);
    const bar = await screen.findByRole('banner');

    expect(within(bar).getByRole('button', { name: 'Começar agora' })).toBeInTheDocument();
    expect(within(bar).queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('and signing in goes to the sign-in form, at its own address', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const footer = await screen.findByRole('contentinfo');
    await user.click(within(footer).getByRole('button', { name: 'Entrar' }));

    // Not immediately: a door holds the boot spinner for a beat, so the form
    // arrives as something that loaded rather than as a flicker.
    await waitFor(() => expect(window.location.pathname).toBe('/login'));
    expect(await screen.findByLabelText('E-mail')).toBeInTheDocument();
    expect(screen.getByLabelText('Senha')).toBeInTheDocument();
  });

  it('while the bar button opens the form that asks for a name', async () => {
    // The two doors have to mean different things: the one on the bar leading
    // to a form asking for a password nobody has yet is the kind of small
    // wrongness that makes somebody close the tab.
    withApi();
    const user = userEvent.setup();

    render(<App />);
    const bar = await screen.findByRole('banner');
    await user.click(within(bar).getByRole('button', { name: 'Começar agora' }));

    await waitFor(() => expect(window.location.pathname).toBe('/register'));
    expect(await screen.findByLabelText('Nome')).toBeInTheDocument();
  });

  it('shows the plans the server actually sells', async () => {
    // Public on purpose: somebody deciding whether to sign up has to see the
    // price before signing up.
    withApi();

    render(<App />);

    expect(await screen.findByText('Busca ativa')).toBeInTheDocument();
    expect(screen.getByText(/59,90/)).toBeInTheDocument();
  });

  it('and still draws when the catalogue cannot be fetched', async () => {
    // One section of seven. A page that refuses to render because a price
    // could not be loaded is a worse answer than a page missing a section.
    withApi();
    vi.spyOn(api, 'plans').mockRejectedValue(new Error('down'));

    render(<App />);

    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('is not what a signed-in visitor gets', async () => {
    // Somebody with an account asking for `/` wants the application.
    withApi();
    vi.spyOn(api, 'session').mockResolvedValue(
      session({ enabled: true, authenticated: true, email: 'p@example.com', name: 'P' }),
    );
    vi.spyOn(api, 'profile').mockRejectedValue(new Error('nope'));
    vi.spyOn(api, 'history').mockResolvedValue({ count: 0, resumes: [] });
    vi.spyOn(api, 'credits').mockRejectedValue(new Error('nope'));

    render(<App />);

    expect(await screen.findByRole('navigation', { name: 'Seções' })).toBeInTheDocument();
  });

  it('and a deep link is still asked for a password rather than shown marketing', async () => {
    withApi();
    window.history.pushState(null, '', '/generate');

    render(<App />);

    expect(await screen.findByLabelText('Senha')).toBeInTheDocument();
  });
});

describe('the résumé grader on it', () => {
  it('says the file does not leave the browser, because that is the offer', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByText(/não sai dele/)).toBeInTheDocument();
  });

  it('takes a PDF and nothing else', async () => {
    withApi();

    render(<App />);
    const input = await screen.findByLabelText('Escolher PDF');

    expect(input).toHaveAttribute('accept', expect.stringContaining('pdf'));
  });

  it('and refuses a file that is not one, without loading the parser', async () => {
    // Dropped rather than chosen: the picker filters by `accept`, so the only
    // way a `.txt` reaches this code in a real browser is by being dragged on.
    withApi();

    render(<App />);
    const zone = (await screen.findByLabelText('Escolher PDF')).closest('.grader-drop')!;

    fireEvent.drop(zone, {
      dataTransfer: { files: [new File(['hello'], 'cv.txt', { type: 'text/plain' })] },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/Só consigo ler PDF/);
  });
});

describe('getting through the screening machine', () => {
  it('is said in the hero, where somebody is deciding', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByText(/triagem automática \(ATS\)/i)).toBeInTheDocument();
  });

  it('and again in a section of its own', async () => {
    // It is the claim that decides it for most people: everything else on the
    // page is about the words, this is about whether anything reads them.
    withApi();

    render(<App />);

    expect(await screen.findByRole('heading', { name: /Passa no ATS/ })).toBeInTheDocument();
  });
});

describe('choosing the language', () => {
  it('is offered on the front page, not only behind the sign-in', async () => {
    // A guess with no way to disagree with it is worst on the one screen read
    // by somebody who may not speak what was guessed.
    withApi();

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Idioma' })).toBeInTheDocument();
  });

  it('and the whole page follows the choice', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Idioma' }));
    await user.click(await screen.findByRole('option', { name: 'English' }));

    expect(await screen.findByText(/automated screening \(ATS\)/i)).toBeInTheDocument();
  });

  it('and it is remembered for the next visit', async () => {
    withApi();
    const user = userEvent.setup();

    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Idioma' }));
    await user.click(await screen.findByRole('option', { name: 'Español' }));

    expect(window.localStorage.getItem('locale')).toBe('es');
  });

  it('is offered on the sign-in screen too', async () => {
    withApi();
    window.history.pushState(null, '', '/login');

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Idioma' })).toBeInTheDocument();
  });
});

describe('nothing on this page is punctuated with a dash', () => {
  it.each(['pt', 'en', 'es'] as const)('in %s', (locale) => {
    // Asked for, and worth a test rather than a careful afternoon: the next
    // person to write a sentence here will reach for one.
    const offending = Object.entries(TABLES[locale])
      .filter(([key]) => key.startsWith('landing.') || key.startsWith('grade.'))
      .filter(([, text]) => /[—–]/.test(text))
      .map(([key]) => key);

    expect(offending).toEqual([]);
  });
});

describe('what a good résumé is for', () => {
  it('shows what roles abroad pay', async () => {
    // The role and the currency, not the digits: those climb to their value
    // over the best part of a second, and asserting on the arrival here would
    // be timing this suite against an animation. What the number does is
    // tested where it lives, in `useCountUp`.
    withApi();

    render(<App />);

    const card = (await screen.findByText('Backend Engineer')).closest('article')!;

    expect(within(card).getByText(/US\$/)).toBeInTheDocument();
    expect(within(card).getByText('Estados Unidos, remoto')).toBeInTheDocument();
  });

  it('and says plainly that the ranges are not open positions', async () => {
    // The strongest thing on the page and the easiest to overclaim with. A
    // made up vacancy shown as a real one is a lie told to somebody who is job
    // hunting, which is about the worst audience to tell it to.
    withApi();

    render(<App />);

    expect(await screen.findByText(/Não são vagas abertas aqui/)).toBeInTheDocument();
  });

  it('and makes the ask right there', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByText(/só precisa ter o currículo certo/)).toBeInTheDocument();
  });

  it('and closes with the arithmetic of a job hunt', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByText(/mais chances de ser contratado/)).toBeInTheDocument();
  });
});

describe('the reviews strip', () => {
  it('says plainly that the quotes are written rather than collected', async () => {
    // Invented five star reviews shown as customers is the same lie as an
    // invented vacancy, told to the same person.
    withApi();

    render(<App />);

    expect(await screen.findByText(/Não são depoimentos de clientes reais/)).toBeInTheDocument();
  });

  it('and carries the quotes themselves', async () => {
    withApi();

    render(<App />);

    expect(await screen.findByText(/na segunda semana já tinha/)).toBeInTheDocument();
  });
});

describe('the words', () => {
  /** Every key the two new screens look up, including the computed ones. */
  const KEYS = [
    'landing.nav', 'landing.nav.how', 'landing.nav.grader', 'landing.nav.plans',
    'landing.nav.ats', 'landing.nav.abroad',
    'landing.abroad.title', 'landing.abroad.sub', 'landing.abroad.trigger',
    'landing.abroad.per.year', 'landing.abroad.range',
    'landing.final.maths',
    'landing.ats.badge', 'landing.ats.eyebrow', 'landing.ats.title', 'landing.ats.sub',
    'landing.ats.reads', 'landing.ats.cannot',
    'landing.signIn', 'landing.register',
    'landing.eyebrow', 'landing.title', 'landing.lead',
    'landing.cta.start', 'landing.cta.grade', 'landing.art.match',
    'landing.how.title', 'landing.how.sub',
    'landing.grader.title', 'landing.grader.sub',
    'landing.why.title', 'landing.why.sub',
    'landing.plans.title', 'landing.plans.sub', 'landing.plans.choose',
    'landing.faq.title',
    'landing.final.title',
    'landing.footer.tagline', 'landing.footer.nav', 'landing.footer.legal',
    'grade.choose', 'grade.again', 'grade.drop', 'grade.private',
    'grade.counted', 'grade.next', 'grade.next.action',
    ...['profile', 'posting', 'resume'].flatMap((step) =>
      [`landing.how.${step}`, `landing.how.${step}.detail`]),
    ...['truth', 'fit', 'speed', 'languages'].flatMap((why) =>
      [`landing.why.${why}`, `landing.why.${why}.detail`]),
    ...['everything', 'once', 'edit', 'invent', 'ats', 'refund'].flatMap((one) =>
      [`landing.faq.${one}`, `landing.faq.${one}.answer`]),
    ...['text', 'headings', 'plain', 'keywords'].flatMap((one) =>
      [`landing.ats.${one}`, `landing.ats.${one}.detail`]),
    ...['backend', 'data', 'design', 'success'].map((one) => `landing.abroad.${one}`),
    ...['us', 'eu', 'remote'].map((one) => `landing.abroad.where.${one}`),
    ...['type', 'size', 'scanned', 'locked', 'broken'].map((reason) => `grade.failed.${reason}`),
    'grade.reading', 'grade.reading.note', 'grade.invite',
    ...['strong', 'fair', 'weak'].map((band) => `grade.band.${band}`),
  ];

  /** The checks, and which outcomes each of them can actually produce. */
  const CHECKS: Record<string, string[]> = {
    length: ['good', 'warn', 'bad'],
    pages: ['good', 'warn', 'bad'],
    contact: ['good', 'warn', 'bad'],
    links: ['good', 'warn'],
    sections: ['good', 'warn', 'bad'],
    dates: ['good', 'bad'],
    numbers: ['good', 'warn', 'bad'],
    verbs: ['good', 'warn', 'bad'],
    repetition: ['good', 'warn'],
    weak: ['good', 'warn', 'bad'],
    pronouns: ['good', 'warn'],
    bullets: ['good', 'warn'],
  };

  const all = [
    ...KEYS,
    ...Object.entries(CHECKS).flatMap(([id, levels]) =>
      [`grade.check.${id}`, ...levels.map((level) => `grade.check.${id}.${level}`)]),
  ];

  it.each(['pt', 'en', 'es'] as const)('are all there in %s', (locale) => {
    // A missing key falls back to Portuguese and then to the key itself, so the
    // failure is silent and ships: an English page saying `grade.check.verbs`.
    const missing = all.filter((key) => !TABLES[locale][key]);

    expect(missing).toEqual([]);
  });
});
