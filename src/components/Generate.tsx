/**
 * Generating a resume, in two screens.
 *
 * **The first screen is the layout**, because it is the cheap decision: picking
 * a page is free and reversible, pasting an advert is work, and spending a
 * credit is money. Nobody should be choosing what their resume looks like while
 * a model is already running. Under the layouts, the postings a resume has
 * already been built for — the same list the Vagas section shows, because this
 * is where somebody arrives asking "did I already apply to this one".
 *
 * **The second screen asks for the link, and nothing else.** One field, because
 * the link is the thing somebody already has — it is the tab they are reading.
 * The server opens it with a browser and a cheap model copies the advert out of
 * the page, refusing anything that is not one specific vacancy. Pasting the text
 * is still there, one line under the field, for the boards that sit behind a
 * login.
 *
 * **The third screen is the advert**, with the text on the left — editable,
 * because it came out of a page nobody here controls — and what a small model
 * made of it on the right: the role, the pay, and a match score out of ten
 * against the profile in the database.
 *
 * That reading is what unlocks the generate button. It exists so somebody can
 * judge the vacancy *before* paying to answer it, and a button that spent the
 * credit first would make the reading pointless.
 *
 * The step and the chosen layout live in this component's state rather than in
 * the URL. They are steps in a flow, not places — "the picker with modern
 * selected" is not a link anybody would send — and the way back is one button.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api, type GenerationRequest, type JobInsight, type ResumeSummary, type ResumeTemplate } from '../api/client';
import type { Credits } from '../hooks/useCredits';
import type { Generation } from '../hooks/useGeneration';
import { usePostingImport } from '../hooks/usePostingImport';
import { usePostingReading } from '../hooks/usePostingReading';
import { useI18n } from '../i18n';
import { JobInsightPanel } from './JobInsightPanel';
import { JobPostingForm } from './JobPostingForm';
import { JobPostings } from './JobPostings';
import { Crumbs } from './Crumbs';
import { GenerateAside } from './GenerateAside';
import { Toast } from './Toast';
import { Generating } from './Generating';
import { PastePosting } from './PastePosting';
import { PostingLink } from './PostingLink';
import { ProfileEmpty } from './ProfileEmpty';
import { ResumeResult } from './ResumeResult';
import { SkillQuiz } from './SkillQuiz';
import { TemplateExample } from './TemplateExample';
import { TemplatePicker, type CatalogueState } from './TemplatePicker';

interface Props {
  credits: Credits;
  generation: Generation;
  /** The postings already answered, shown under the layouts. */
  history: ResumeSummary[];
  onOpenResume: (id: string) => void;
  /**
   * Leaves the résumé that is on screen, address included.
   *
   * Resetting the state was not enough and could not be: the id is in the URL,
   * and the effect in `App` that keeps the two in step reads the URL as the
   * truth — so a reset with the address untouched was read as "the page has
   * lost the résumé the address names" and reopened it. That is what made the
   * back button look like it worked and then bounce.
   */
  onLeaveResume: () => void;
  /** Whether this server can make a PDF at all; the example needs one. */
  compilerAvailable: boolean;
  /**
   * Whether this server can open a link. False sends the flow straight to the
   * paste box: a link field that cannot work is worse than not offering one.
   */
  linkImportAvailable: boolean;
  /** Puts a missing skill on the roadmap, where a plan cannot become a claim. */
  onAddToRoadmap?: (skill: string) => Promise<void>;
  onBuy: () => void;
  /**
   * Whether there is anything on the profile to build a résumé from.
   *
   * Asked before the request rather than after: the server refuses an empty
   * profile too, but finding out by being refused reads like a fault. See
   * `ProfileEmpty`.
   */
  profileEmpty: boolean;
  /** Takes somebody to "Sobre mim", which is the only thing to do about it. */
  onFillProfile: () => void;
  /** The quiz wrote a skill into the profile, so whoever holds it should reread. */
  onProfileChanged?: () => void;
}

export function Generate({
  credits,
  generation,
  history,
  onOpenResume,
  onLeaveResume,
  compilerAvailable,
  linkImportAvailable,
  onAddToRoadmap,
  onBuy,
  profileEmpty,
  onFillProfile,
  onProfileChanged,
}: Props) {
  const { t, locale } = useI18n();
  const [templates, setTemplates] = useState<ResumeTemplate[]>([]);
  const [catalogue, setCatalogue] = useState<CatalogueState>('loading');
  const [chosen, setChosen] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [step, setStep] = useState<'model' | 'link' | 'posting'>('model');
  const [posting, setPosting] = useState('');
  const [link, setLink] = useState('');
  const [language, setLanguage] = useState<GenerationRequest['language']>('en');
  const [past, setPast] = useState<JobInsight | null>(null);
  // A refused link opens the paste box by itself; this is only whether somebody
  // has closed it again, to go and try a different link.
  const [pasteClosed, setPasteClosed] = useState(false);

  // The last reading that arrived, kept in a ref so a finished generation can
  // adopt it. Without this, re-seeding the form from the saved resume can look
  // to the reading hook like the text changed — and the ring and the gaps the
  // person just generated against would vanish from under them.
  const lastReading = useRef<JobInsight | null>(null);

  // A link that produced an advert lands on the next screen with the text in
  // it. Nothing is generated yet: the reading still has to run beside it, and
  // the extraction is still editable.
  const adopt = useCallback((found: { job_posting: string; final_url: string }) => {
    setPosting(found.job_posting);
    setStep('posting');
  }, []);

  const importer = usePostingImport(language, adopt, linkImportAvailable);
  const { reset: forgetImport } = importer;

  const loadTemplates = useCallback(() => {
    setCatalogue('loading');

    void api
      .templates()
      .then((listing) => {
        setTemplates(listing.templates ?? []);
        setCatalogue('ready');
      })
      // Said out loud rather than swallowed: an empty grid under a heading that
      // promises models looks exactly like a deployment that has none.
      .catch(() => setCatalogue('error'));
  }, []);

  useEffect(loadTemplates, [loadTemplates]);

  const resume = generation.resume;

  // Dismissing it should not bring it back on the next redraw, and buying
  // credits should: the flag is cleared when the balance stops being empty.
  const [toastGone, setToastGone] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);
  //: The request somebody pressed the button for, waiting on the questions
  //: that might improve it. Null except while the quiz is open.
  const [asked, setAsked] = useState<GenerationRequest | null>(null);
  const { open: reopen } = generation;

  // Opening a past generation fills the form with what produced it, layout
  // included, so "generate again with one line changed" is one edit rather than
  // a re-paste — and it goes straight to that screen.
  useEffect(() => {
    if (!resume) return;

    setPosting(resume.job_posting);
    setLanguage(resume.language as GenerationRequest['language']);
    setChosen(resume.template ?? null);
    setStep('posting');
    setPast(lastReading.current);
    forgetImport();

    if (resume.insight_id) {
      void api
        .posting(resume.insight_id)
        .then(setPast)
        .catch(() => undefined);
    }
  }, [resume, forgetImport]);

  // That posting was read once and paid for. Handing the stored reading to the
  // hook fills the panel and stops the debounce from buying a second one.
  const primed = useMemo(
    () => (resume && past ? { posting: resume.job_posting, insight: past } : null),
    [resume, past],
  );

  // The finished resume in the language the interface is reading.
  //
  // It is fetched again rather than translated here: the translation was made
  // once, by a cheap model, and stored with its own LaTeX — so switching is one
  // request and the PDF that comes back is a real document in that language.
  // A language with no translation answers with the original, which is why this
  // is safe to ask for unconditionally.
  useEffect(() => {
    if (!resume || resume.language === locale) return;
    if (!(resume.languages ?? []).includes(locale)) return;

    void reopen(resume.id, locale);
    // `reopen` and not `generation`: the hook hands back a fresh object every
    // render, so depending on it would run this on every render — and each run
    // sets state, which is a render. That loop cost an afternoon once.
  }, [resume, locale, reopen]);

  const reading = usePostingReading(posting, language, link, primed);
  const { forget } = reading;

  useEffect(() => {
    if (reading.insight) lastReading.current = reading.insight;
  }, [reading.insight]);

  // Trying another link is the other reasonable answer to a refusal, so a
  // second attempt gets the popup again rather than failing quietly.
  useEffect(() => {
    if (importer.state === 'fetching') setPasteClosed(false);
  }, [importer.state]);

  const preview = templates.find((template) => template.code === previewing);

  // A new posting deserves a new reading, and the old panel must not linger
  // beside it.
  const restart = useCallback(() => {
    // The address first, for the reason in `onLeaveResume`. Both happen in one
    // event handler, so React commits them together and the sync effect never
    // sees a half-left résumé.
    onLeaveResume();
    setPosting('');
    setLink('');
    setPast(null);
    lastReading.current = null;
    forget();
    forgetImport();
    generation.reset();
    setStep('model');
  }, [forget, forgetImport, generation, onLeaveResume]);

  /** Straight to the text box, for a board that will not open. */
  const pasteInstead = useCallback(() => {
    forgetImport();
    setStep('posting');
  }, [forgetImport]);



  const showingResume = Boolean(resume && generation.phase === 'done');

  /**
   * Where this is, and the way back to the list.
   *
   * Offered on every step except the first, which is the honest rule: the first
   * screen is where the sidebar put you and has nowhere to go back to, and
   * every other one was arrived at from it.
   *
   * Back from a résumé clears the generation, because that is what starting
   * over means. Back from a step in the middle only walks back — what somebody
   * typed into the link box survives a change of mind about the layout.
   */
  const crumbs = (
    <Crumbs
      label={t('profile.crumb')}
      path={showingResume ? [t('page.generate.title'), resume!.title] : [t('page.generate.title')]}
      onBack={showingResume ? restart : step !== 'model' ? () => setStep('model') : undefined}
      backLabel={t('generate.backToList')}
    />
  );

  // Told, not printed: the balance is on every screen and the plans page is one
  // click away, so this is the nudge and not the record. Fires when the page is
  // opened with nothing left and when the last credit goes, never on a redraw.
  const broke = credits.enabled && credits.balance === 0;

  useEffect(() => {
    if (!broke) setToastGone(false);
  }, [broke]);

  const toast = broke && !toastGone && (
    <Toast
      message={t('generate.noCredits')}
      action={{ label: t('generate.choosePlan'), onClick: onBuy }}
      onClose={() => setToastGone(true)}
    />
  );

  if (step === 'model') {
    return (
      <div className="grid">
        {crumbs}
        {toast}
        {/* Shown here too, and not only on the vacancy screen. Opening a résumé
            by address fails on *this* step — a link that has gone stale, an id
            typed by hand — and the message was being set and never drawn, so a
            bad address quietly showed the layout picker as though nothing had
            been asked for. */}
        {generation.error && (
          <p className="status danger" role="status">
            {generation.error}
          </p>
        )}
        {/* Two columns at desk width and one on a phone, where the explanation
            comes first: somebody scrolling wants to know what is about to
            happen before they dwell on five sketches. */}
        <div className="page-split">
          <div className="grid page-main">
            <TemplatePicker
              templates={templates}
              state={catalogue}
              chosen={chosen}
              onChoose={setChosen}
              onPreview={setPreviewing}
              onRetry={loadTemplates}
              onStart={() => setStep(linkImportAvailable ? 'link' : 'posting')}
            />

          </div>

          <GenerateAside />
        </div>

        {/* Outside the two-column split, so the table has the page's width. In
            the left column its four columns were squeezed into 145px of title
            and every posting read "Senior Back…". */}
        <section className="card glass">
          <div className="card-head">
            <h2>{t('generate.answered')}</h2>
          </div>
          <JobPostings resumes={history} onOpen={onOpenResume} />
        </section>

        {preview && (
          <TemplateExample
            code={preview.code}
            name={preview.name}
            possible={compilerAvailable}
            onClose={() => setPreviewing(null)}
          />
        )}
      </div>
    );
  }

  if (step === 'link') {
    return (
      <div className="grid">
        {crumbs}
        {toast}
        <PostingLink
          link={link}
          onLink={setLink}
          importer={importer}
          onPasteInstead={pasteInstead}
        />

        {/* The way out arrives already open. A refused link is a dead end, and
            the only useful thing at that moment is the box to paste into. */}
        {importer.state === 'error' && !pasteClosed && (
          <PastePosting
            reason={importer.error}
            onPasted={(text) => {
              setPosting(text);
              setStep('posting');
            }}
            onClose={() => setPasteClosed(true)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="grid">
      {crumbs}
      {toast}

      <div className="grid posting-split">
        <JobPostingForm
          busy={generation.phase === 'working'}
          // Once this vacancy has a résumé, the button is spent: pressing it
          // again would pay for the same decision twice. "Gerar outro" is how
          // somebody starts over, and it clears this.
          answered={generation.phase === 'done'}
          template={chosen ?? 'classic'}
          posting={posting}
          language={language}
          onPosting={setPosting}
          onLanguage={setLanguage}
          reading={reading}
          imported={importer.imported}
          onSubmit={(payload) => {
            // Before the request, not after: an empty profile cannot produce a
            // résumé, and the credit is spent the moment the queue accepts one.
            if (profileEmpty) {
              setNeedsProfile(true);

              return;
            }

            // The questions first, and the generation after them. Held here
            // rather than sent: what somebody answers can change the profile
            // the résumé is written from, so the request has to be made after
            // the answers are in. See `SkillQuiz`.
            setAsked(payload);
          }}
        />

        <JobInsightPanel reading={reading} />
      </div>

      {needsProfile && (
        <ProfileEmpty onClose={() => setNeedsProfile(false)} onFillIn={onFillProfile} />
      )}

      {asked && (
        <SkillQuiz
          posting={asked.job_posting}
          onSaved={onProfileChanged}
          onDone={() => {
            const payload = asked;
            setAsked(null);
            void generation.generate(payload);
          }}
        />
      )}

      {generation.phase === 'working' && <Generating />}

      {generation.error && (
        <p className="status danger" role="status">
          {generation.error}
        </p>
      )}

      {resume && generation.phase === 'done' ? (
        <>
          <ResumeResult
            resume={resume}
            onAddToRoadmap={onAddToRoadmap}
          />
        </>
      ) : (
        generation.phase !== 'working' && (
          <section className="card glass">
            <div className="viewer">
              <div className="viewer-empty">
                {t('generate.pdfHere')}
              </div>
            </div>
          </section>
        )
      )}
    </div>
  );
}
