/**
 * The typed client for this application's API.
 *
 * Every request and response type in this file comes from `schema.d.ts`, which
 * is generated from the server's own `/openapi.json` — which is in turn
 * generated from the Pydantic models that validate the requests. So the types
 * the frontend compiles against and the rules the backend enforces are the same
 * declaration, two generations removed. Renaming a field on the server breaks
 * `npm run build` here, instead of breaking a page at runtime.
 *
 * Regenerate with `npm run types` while the API is running.
 */
import type { components } from './schema';

type Schemas = components['schemas'];

/**
 * The body of a generation.
 *
 * `template` and `insight_id` are optional here and present in the generated
 * type, for the same reason `ProfileSectionUpdate` is a `Partial`:
 * openapi-typescript treats a field with a server-side default as always
 * there, which is true of a response and not of a request.
 */
export type GenerationRequest = Omit<
  Schemas['GenerationRequest'],
  'template' | 'insight_id'
> &
  Partial<Pick<Schemas['GenerationRequest'], 'template' | 'insight_id'>>;
export type GenerationAccepted = Schemas['GenerationAccepted'];
export type ResumeState = Schemas['ResumeState'];
export type ResumeDetail = Schemas['ResumeDetail'];
export type ResumeList = Schemas['ResumeList'];
export type ResumeSummary = Schemas['ResumeSummary'];
export type ResumeContent = Schemas['ResumeContentModel'];
export type FidelityFinding = Schemas['FidelityFindingModel'];
export type ResumeAnnotation = Schemas['ResumeAnnotation'];
export type SkillGap = Schemas['SkillGap'];
export type ResumeTip = Schemas['ResumeTip'];
export type ProfileQuestion = Schemas['ProfileQuestion'];
export type ProfileQuestions = Schemas['ProfileQuestions'];
export type ProfileQuestionsRequest = Schemas['ProfileQuestionsRequest'];
export type ProfileOverview = Schemas['ProfileOverview'];
export type ProfileEntry = Schemas['ProfileEntry'];
export type ProfileProject = Schemas['ProfileProject'];
export type RoadmapStep = Schemas['RoadmapStep'];
export type ResumeTemplate = Schemas['ResumeTemplateModel'];
export type TemplateList = Schemas['TemplateList'];
export type JobInsight = Schemas['JobInsightModel'];
export type InsightReading = Schemas['InsightReading'];
export type CoverageArea = Schemas['CoverageArea'];
export type PostingReadingRequest = Schemas['PostingReadingRequest'];
export type PostingImportRequest = Schemas['PostingImportRequest'];
export type ImportedPosting = Schemas['ImportedPostingModel'];
export type AccountClosed = Schemas['AccountClosed'];
/**
 * The body of a section save.
 *
 * `Partial`, because a request carries exactly one of these fields — the one
 * belonging to the section being saved. The generated type marks them all
 * present: openapi-typescript treats a field with a `default` as always there,
 * which is true of a response and not of a request.
 */
export type ProfileSectionUpdate = Partial<Schemas['ProfileSectionUpdate']>;
export type SkillFamily = Schemas['SkillFamily'];
export type SpokenLanguage = Schemas['SpokenLanguage'];
export type SavedSection = Schemas['SavedSection'];
export type Plan = Schemas['PlanModel'];
export type PlanList = Schemas['PlanList'];
export type CreditBalance = Schemas['CreditBalance'];
export type PaymentConfig = Schemas['PaymentConfig'];
export type ReferralSummary = Schemas['ReferralSummaryModel'];
export type Invited = Schemas['InvitedModel'];
export type CreditEntry = Schemas['CreditEntryModel'];
export type PurchaseResult = Schemas['PurchaseResult'];
export type CheckoutRequest = Schemas['CheckoutRequest'];
export type CheckoutClosed = Schemas['CheckoutClosed'];
export type CheckoutResponse = Schemas['CheckoutResponse'];
export type CheckoutStatus = Schemas['CheckoutStatus'];

/** The sections of the profile that can be edited, in the order the page shows them. */
export const EDITABLE_SECTIONS = [
  'header',
  'skills',
  'experience',
  'education',
  'courses',
  'certificates',
  'projects',
  'languages',
  'roadmap',
] as const;

export type EditableSection = (typeof EDITABLE_SECTIONS)[number];
export type SessionResponse = Schemas['SessionResponse'];
export type AuthProviderList = Schemas['AuthProviderList'];
export type PasswordState = Schemas['PasswordState'];

/** A failure the API described, with the status that came with it. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Not signed in. The caller shows the gate rather than an error. */
  get isUnauthenticated(): boolean {
    return this.status === 401;
  }

  /**
   * The server refused what was sent, and its message says why.
   *
   * The distinction the import flow turns on: a 422 is about the link or the
   * page behind it and will say the same thing next time, so the page stops
   * offering a retry and offers the paste box instead. Everything else — a
   * page that timed out, a classifier that was down — is worth another go.
   */
  get isRefusal(): boolean {
    return this.status === 422;
  }
}

/**
 * The CSRF token, from the cookie first and the meta tag second.
 *
 * The cookie is rewritten on every response, so it follows a session that was
 * renewed; a value captured once at boot ages with the tab. Reading it per
 * request is what keeps a page left open overnight from being rejected for
 * presenting a token that is no longer the session's.
 */
function csrfToken(): string {
  const fromCookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith('XSRF-TOKEN='))
    ?.split('=')[1];

  return fromCookie ? decodeURIComponent(fromCookie) : '';
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  // A file upload is `multipart/form-data`, and its `Content-Type` header has to
  // carry the boundary the browser generated. Setting the header here at all --
  // even to the right type -- loses the boundary and the server sees no fields.
  const upload = options.body instanceof FormData;

  const response = await fetch(path, {
    ...options,
    // The session is a cookie. Without this, every request is anonymous and the
    // API answers 401 to a browser that is, in fact, signed in.
    credentials: 'same-origin',
    headers: {
      ...(upload ? {} : { 'Content-Type': 'application/json' }),
      'X-CSRF-Token': csrfToken(),
      ...options.headers,
    },
  });

  if (!response.ok) {
    // Every failure on this API is an ErrorResponse. A body that is not JSON
    // means something upstream of the application answered — a proxy, a crash —
    // and the status is the only honest thing left to report.
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body?.error ?? `Request failed (${response.status}).`);
  }

  // 204 is an answer with no body, and `json()` on one throws. The endpoints
  // that change a photograph say what they did with a status and nothing else.
  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

export const api = {
  session: () => request<SessionResponse>('/auth/session'),
  providers: () => request<AuthProviderList>('/auth/providers'),
  signOut: () => request<SessionResponse>('/auth/logout', { method: 'POST' }),

  /** Email and password. The server answers 401 with one message for a wrong
   * password and for an address that has no account, on purpose. */
  signIn: (email: string, password: string) =>
    request<SessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name = '', ref = '') =>
    request<SessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, ref }),
    }),

  /** Whether this account has a password, and whether recovery works here. */
  passwordState: () => request<PasswordState>('/auth/password'),

  /** Change a password, or set the first one.
   *
   * One endpoint for both, because which one it is depends on the account and
   * the server already knows: `current` is checked when there is a password to
   * check and ignored when there is not. The answer is a fresh session, since
   * the write invalidates the token the caller is holding. */
  setPassword: (password: string, current = '') =>
    request<SessionResponse>('/auth/password', {
      method: 'POST',
      body: JSON.stringify({ current, password }),
    }),

  /** Ask for a reset link. Answers the same for an address with no account. */
  forgotPassword: (email: string, language: string) =>
    request<{ ok: boolean; message: string }>('/auth/password/forgot', {
      method: 'POST',
      body: JSON.stringify({ email, language }),
    }),

  /** Spend an emailed token and sign in with the new password. */
  resetPassword: (token: string, password: string) =>
    request<SessionResponse>('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify({ token, password }),
    }),

  /** The opening questions are done. Recorded even when they were left blank. */
  completeOnboarding: () =>
    request<SessionResponse>('/auth/onboarding/complete', { method: 'POST' }),

  /** Not now. Kept apart from completing, so the product can ask again later. */
  skipOnboarding: () => request<SessionResponse>('/auth/onboarding/skip', { method: 'POST' }),

  profile: (language = 'en') => request<ProfileOverview>(`/api/profile?language=${language}`),

  /** Replaces a section whole: records with an id are kept, the rest created or dropped. */
  saveProfileSection: (section: EditableSection, body: ProfileSectionUpdate, language = 'en') =>
    request<SavedSection>(`/api/profile/${section}?language=${language}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  plans: () => request<PlanList>('/api/plans'),
  /** The layouts on offer. Public, like the plans. */
  templates: () => request<TemplateList>('/api/templates'),

  /**
   * Reads a posting with the cheap model and keeps the answer.
   *
   * The id that comes back is what `generate` carries as `insight_id`: the
   * number somebody decided on is the number the resume is recorded against.
   */
  readPosting: (body: Partial<PostingReadingRequest>) =>
    request<JobInsight>('/api/postings/reading', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  /**
   * What to ask before generating: the things this posting names that the
   * profile does not mention.
   *
   * Answered into the profile, never into the generation request — a résumé may
   * only claim what the profile backs, and that rule is the whole reason this
   * exists. An empty list is the usual answer.
   */
  profileQuestions: (body: ProfileQuestionsRequest) =>
    request<ProfileQuestions>('/api/postings/questions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  // Opaque, like every other id the API hands out: this one was still typed
  // as a number after the ids became uuids, and nothing called it, so nothing
  // said so until something did.
  posting: (id: string) => request<JobInsight>(`/api/postings/reading/${id}`),

  /**
   * Opens a link and reads the posting out of the page.
   *
   * Refuses rather than guesses: a 422 means the address was not one this
   * server will open, or the page behind it was not one specific vacancy, and
   * its message is the sentence to show. See `POST /api/postings/import`.
   */
  importPosting: (body: Partial<PostingImportRequest>) =>
    request<ImportedPosting>('/api/postings/import', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  /**
   * Not fetched: the `<img>` loads it, and the cookie goes with the request.
   *
   * An SVG of page one, drawn from a fictional profile that is the same for
   * everybody — so it is cacheable, and it is a finished resume rather than a
   * picture of whatever the visitor has typed in so far.
   */
  templateExampleUrl: (code: string, language = 'en') =>
    `/api/templates/${code}/example.svg?language=${language}`,
  credits: () => request<CreditBalance>('/api/credits'),
  /**
   * The profile photograph, from this origin.
   *
   * `?v=` is what a change gets past the cache: the answer carries an ETag and
   * a short `max-age`, which is right for a picture that changes about once a
   * year and wrong for the second after somebody replaces it.
   */
  photoUrl: (version = 0) => `/api/profile/photo${version ? `?v=${version}` : ''}`,

  /** Replaces it. The type and the size are checked on the server. */
  uploadPhoto: (file: File) => {
    const body = new FormData();
    body.append('file', file);

    // No `Content-Type` header: the boundary is part of it, and only the
    // browser knows the one it generated.
    return request<void>('/api/profile/photo', { method: 'POST', body });
  },

  /** Back to the drawn avatar. A later provider sign-in may put one back. */
  removePhoto: () => request<void>('/api/profile/photo', { method: 'DELETE' }),

  /** The invite link and who has used it. The code is minted on the first read. */
  referrals: () => request<ReferralSummary>('/api/referrals'),
  /** Opens a payment. Pix answers with a QR code; a card answers with a URL. */
  checkout: (body: Partial<CheckoutRequest>) =>
    request<CheckoutResponse>('/api/checkout', { method: 'POST', body: JSON.stringify(body) }),

  checkoutStatus: (purchaseId: string) =>
    request<CheckoutStatus>(`/api/checkout/${purchaseId}`),

  /** Call off a payment nobody made. Answers 200 either way — see the route. */
  closeCheckout: (purchaseId: string) =>
    request<CheckoutClosed>(`/api/checkout/${purchaseId}`, { method: 'DELETE' }),

  buy: (plan: string) =>
    request<PurchaseResult>('/api/credits/purchase', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),

  /** Deletes the signed-in account. There is no undo, and the session goes with it. */
  closeAccount: () => request<AccountClosed>('/api/account', { method: 'DELETE' }),

  history: (limit = 20) => request<ResumeList>(`/api/resumes?limit=${limit}`),
  /**
   * One generation. `language` picks a translation.
   *
   * The résumé is written once, in the language it was asked for; the other two
   * are said again afterwards by a cheaper model and stored beside it. A
   * language with no translation answers with the original, so this is always
   * safe to ask for.
   */
  /** `id` is the public identifier — a uuid in a URL, not the row's own
   *  number. The two were the same value until the ids became addressable. */
  resume: (id: string, language?: string) =>
    request<ResumeDetail>(
      language ? `/api/resumes/${id}?language=${language}` : `/api/resumes/${id}`,
    ),
  state: (id: string) => request<ResumeState>(`/api/resumes/${id}/state`),

  generate: (payload: GenerationRequest) =>
    request<GenerationAccepted>('/api/resumes', { method: 'POST', body: JSON.stringify(payload) }),

  /** Not fetched: the browser downloads it, and the cookie goes with the navigation. */
  pdfUrl: (id: string, language?: string) =>
    language ? `/api/resumes/${id}.pdf?language=${language}` : `/api/resumes/${id}.pdf`,
};
