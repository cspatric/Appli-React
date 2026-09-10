/**
 * Sample payloads, shaped by the generated types.
 *
 * They are typed as the API's own responses, so a field the server renames stops
 * compiling here — the fixtures cannot drift away from the contract the way
 * hand-written JSON blobs do.
 */
import type {
  CreditBalance,
  JobInsight,
  PlanList,
  ProfileOverview,
  ResumeDetail,
  SessionResponse,
  TemplateList,
} from '../api/client';

export const session = (overrides: Partial<SessionResponse> = {}): SessionResponse => ({
  // Signed in by default now. Every route the application draws is behind the
  // session, so a factory that defaults to signed out would put most of the
  // suite in front of the login screen instead of the page it is testing.
  enabled: true,
  authenticated: true,
  email: 'tester@example.com',
  name: 'Tester',
  has_password: true,
  needs_onboarding: false,
  ...overrides,
});

export const profile = (overrides: Partial<ProfileOverview> = {}): ProfileOverview => ({
  header: {
    name: 'Test Person',
    title: 'Software Engineer',
    website: 'www.example.dev',
    github: 'github.com/test',
    email: 'test@example.com',
  },
  skills: { Backend: 'Python (FastAPI), PHP (Laravel)' },
  languages: [{ name: 'Português', level: 'Nativo' }, { name: 'Inglês', level: 'B2' }],
  experience: [
    {
      id: 1,
      title: 'Back-End Engineer',
      organization: 'Acme',
      period: 'Mar 2025 – Present',
      description: 'Built services in Python.',
      tags: ['Python'],
    },
  ],
  education: [],
  courses: [],
  certificates: [],
  projects: [
    {
      id: 1,
      title: 'Orbit',
      description: 'Multi-tenant scheduling.',
      technologies: ['Python'],
      date: 'Jun 2025',
      link: 'https://github.com/test/orbit',
    },
  ],
  compiler_available: true,
  link_import_available: false,
  ...overrides,
});

export const resume = (overrides: Partial<ResumeDetail> = {}): ResumeDetail => ({
  id: '1',
  status: 'ready',
  title: 'Backend Engineer | Python',
  language: 'en',
  job_posting: 'x'.repeat(60),
  notes: null,
  latex: '\\documentclass{article}',
  error: null,
  template: 'classic',
  insight_id: null,
  languages: ['en'],
  content: {
    title: 'Backend Engineer | Python',
    summary: 'A summary.',
    skills: [{ label: 'Backend', technologies: 'Python (FastAPI)' }],
    experience: [{ role: 'Acme | Engineer', period: 'Mar 2025', bullets: ['Built it.'] }],
    projects: [],
    education: [],
    certificates: [],
    rationale: 'Prioritised Python.',
    match_score: 8,
    match_summary: 'O trabalho com Python bate.',
    strengths: ['FastAPI'],
    gaps: [{
      skill: 'Kubernetes',
      kind: 'skill',
      why: 'Você já entrega em Docker; orquestrar é o passo seguinte.',
    }],
    coverage: [
      { area: 'Python', required: 9, covered: 8 },
      { area: 'Infra', required: 7, covered: 4 },
      { area: 'Dados', required: 6, covered: 6 },
      { area: 'Observabilidade', required: 5, covered: 2 },
      { area: 'Liderança', required: 4, covered: 5 },
    ],
    odds: 62,
    tips: [
      {
        question: 'O que escrevo na mensagem de candidatura?',
        answer: 'Abra pelo serviço de cobrança em FastAPI: é o que a vaga pede primeiro.',
      },
      {
        question: 'Vale me candidatar sem Kubernetes?',
        answer: 'Vale. Diga que orquestra em Docker hoje e que está estudando o próximo passo.',
      },
    ],
    provider: 'claude',
    findings: [],
  },
  ...overrides,
});

/**
 * The catalogue, with no payment provider behind it by default.
 *
 * That default is the honest one: an instance with no keys configured grants
 * credits without charging, and its checkout offers Pix alone because there is
 * nothing to tokenise a card with. A test about the card path says so by
 * passing `withCard()`, which is also the only place the publishable key
 * appears -- so a test that forgets it gets the no-provider screen rather than
 * a card form that silently cannot work.
 */
export const plans = (payment: PlanList['payment'] = NO_PAYMENT): PlanList => ({
  credits_per_resume: 1,
  currency: 'BRL',
  payment,
  plans: [
    { code: 'free', name: 'Teste', credits: 3, price_cents: 0, price_per_resume_cents: 0,
      blurb: 'Três currículos.', recurring: false, months: 1, instalment_cents: 0,
      total_credits: 3, highlighted: false },
    { code: 'search', name: 'Busca ativa', credits: 50, price_cents: 5990,
      price_per_resume_cents: 119.8, blurb: 'Uma busca inteira.', recurring: false, months: 1,
      instalment_cents: 5990, total_credits: 50, highlighted: true },
  ],
});

const NO_PAYMENT: PlanList['payment'] = {
  provider: '', public_key: '', card_enabled: false, test_mode: false,
};

/** A deployment that can take a card: a provider, and a key to tokenise with. */
export const withCard = (
  overrides: Partial<NonNullable<PlanList['payment']>> = {},
): PlanList['payment'] => ({
  provider: 'mercadopago',
  public_key: 'TEST-public-key',
  card_enabled: true,
  test_mode: false,
  ...overrides,
});

/**
 * The annual plan, for the tests that are about it.
 *
 * Deliberately not in `plans()`: a shared catalogue that grows a third card
 * changes what every test clicking "Comprar" is looking at, and a fixture
 * should not decide that on their behalf.
 */
export const annualPlan = () => ({
  code: 'monthly', name: 'Anual', credits: 40, price_cents: 47880,
  price_per_resume_cents: 99.75, blurb: 'Quarenta créditos todo mês, durante um ano.',
  recurring: true, months: 12, instalment_cents: 3990, total_credits: 480,
  highlighted: false,
});

export const credits = (overrides: Partial<CreditBalance> = {}): CreditBalance => ({
  enabled: true,
  balance: 3,
  credits_per_resume: 1,
  history: [
    { id: 1, amount: 3, reason: 'welcome', note: 'Créditos de boas-vindas',
      resume_id: null, created_at: '2026-09-07T10:00:00+00:00' },
  ],
  ...overrides,
});

export const templates = (): TemplateList => ({
  default: 'classic',
  templates: [
    { code: 'classic', name: 'Clássico', blurb: 'Nome centralizado.', preview: 'centered' },
    { code: 'compact', name: 'Compacto', blurb: 'Margens menores.', preview: 'dense' },
    { code: 'modern', name: 'Moderno', blurb: 'Nome à esquerda.', preview: 'accent' },
  ],
});

export const insight = (overrides: Partial<JobInsight> = {}): JobInsight => ({
  id: '7',
  title: 'Backend Engineer',
  company: 'Acme',
  summary: 'Python services, remote.',
  seniority: 'senior',
  arrangement: 'remote',
  pay_low: 12000,
  pay_high: 16000,
  pay_currency: 'BRL',
  pay_period: 'month',
  pay_is_stated: true,
  provider: 'nova',
  language: 'pt',
  link: '',
  created_at: '2026-09-08T10:00:00+00:00',
  ...overrides,
});
