/**
 * Drop a PDF, get a score. The landing page's one interactive thing.
 *
 * **The file does not go anywhere.** It is read by `FileReader`, parsed by
 * pdf.js in this tab, and scored by `grade.ts` in this tab. Nothing is
 * uploaded, so there is no request to refuse and no copy of somebody's CV on a
 * server they have not signed up to. That is worth saying out loud on the page,
 * because "upload your résumé" is a thing people are right to hesitate over —
 * and it is the reason this can be offered to a stranger at all.
 *
 * **pdf.js is loaded when a file arrives, not when the page does.** It is the
 * heaviest thing in the bundle by a wide margin, and the landing page has to be
 * fast for the majority of visitors who will never drop anything on it.
 *
 * **A scanned CV is a real case and gets a real answer.** A PDF that is a
 * photograph of a page has no text layer, so the parse succeeds and returns
 * nothing. Scored, it would come out at zero and read as an insult. It is
 * detected and named instead.
 *
 * **A failure says what actually happened.** Every way this could fail used to
 * land on one message: "it may be password protected". That is one specific
 * guess presented as the answer, and it was wrong for every case but one — a
 * reader with an unprotected file was told to remove a password that is not
 * there. pdf.js names an encrypted file (`PasswordException`), so that case is
 * told apart and everything else gets a sentence that does not invent a cause.
 */
import { useCallback, useRef, useState } from 'react';

import { bandOf, grade, type Report } from '../grade';
import { useT } from '../i18n';
import { CheckCircleIcon, InfoIcon, UploadIcon } from './icons';

/** Bigger than any résumé, and small enough that a mistake is cheap. */
const MAX_BYTES = 10 * 1024 * 1024;

/** Below this much text, the PDF is a picture of a page rather than a page. */
const MIN_CHARACTERS = 200;

type State =
  | { phase: 'idle' }
  | { phase: 'reading' }
  | { phase: 'done'; report: Report }
  | { phase: 'failed'; reason: 'type' | 'size' | 'scanned' | 'locked' | 'broken' };

/**
 * `Promise.withResolvers`, where the browser does not have it yet.
 *
 * pdf.js 6 calls this, and it is newer than a lot of phones: Safari shipped it
 * in 17.4, so every iOS below that threw `undefined is not a function` on the
 * first parse. Which arrived here as a rejected promise with no type, was
 * caught, and was reported as a file that might be password protected — for
 * every file, on every one of those phones.
 *
 * Six lines rather than a polyfill dependency, installed only when it is
 * missing, and only on the path that needs it.
 */
function ensureWithResolvers(): void {
  const target = Promise as unknown as { withResolvers?: unknown };

  if (typeof target.withResolvers === 'function') return;

  target.withResolvers = function withResolvers<T>() {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: unknown) => void;
    const promise = new Promise<T>((yes, no) => {
      resolve = yes;
      reject = no;
    });

    return { promise, resolve, reject };
  };
}

/** Every page's text, joined. */
async function textOf(file: File): Promise<{ text: string; pages: number }> {
  // Before the import, not after: the module calls it while evaluating.
  ensureWithResolvers();

  // Imported here so the landing page does not carry the parser for the
  // visitors who never drop a file on it.
  const pdfjs = await import('pdfjs-dist');
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');

  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const document_ = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];

  for (let number = 1; number <= document_.numPages; number += 1) {
    const page = await document_.getPage(number);
    const content = await page.getTextContent();

    // pdf.js hands back positioned fragments, not lines. `hasEOL` is its own
    // answer to where the line broke, which is a better guess than any this
    // file could make from coordinates -- and the scorer counts bullets by
    // line, so the guess matters.
    pages.push(
      content.items
        .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
        .join(''),
    );
  }

  return { text: pages.join('\n'), pages: document_.numPages };
}

export function ResumeGrader({ onStart }: { onStart?: () => void }) {
  const t = useT();
  const [state, setState] = useState<State>({ phase: 'idle' });
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const read = useCallback(async (file: File) => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setState({ phase: 'failed', reason: 'type' });

      return;
    }

    if (file.size > MAX_BYTES) {
      setState({ phase: 'failed', reason: 'size' });

      return;
    }

    setState({ phase: 'reading' });

    try {
      const { text, pages } = await textOf(file);

      if (text.replace(/\s+/g, '').length < MIN_CHARACTERS) {
        setState({ phase: 'failed', reason: 'scanned' });

        return;
      }

      setState({ phase: 'done', report: grade(text, pages) });
    } catch (failure) {
      // An encrypted file is the one cause the reader can actually do
      // something about, and pdf.js names it. Everything else -- a corrupt
      // file, a browser missing something the parser needs -- gets a sentence
      // that does not pretend to know which.
      const named = (failure as { name?: string } | null)?.name;

      // Logged, because the alternative is what this replaced: a wrong
      // explanation on screen and nothing anywhere to say what really broke.
      console.error('Could not read the dropped PDF', failure);

      setState({
        phase: 'failed',
        reason: named === 'PasswordException' ? 'locked' : 'broken',
      });
    }
  }, []);

  const pick = (files: FileList | null) => {
    const file = files?.[0];

    if (file) void read(file);
  };

  return (
    <div className="grader">
      <div
        className={`grader-drop${dragging ? ' is-over' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          pick(event.dataTransfer.files);
        }}
      >
        <input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          id="grader-file"
          onChange={(event) => pick(event.target.files)}
        />

        <span className="grader-mark" aria-hidden="true"><UploadIcon /></span>

        <label className="button primary" htmlFor="grader-file">
          {t(state.phase === 'done' ? 'grade.again' : 'grade.choose')}
        </label>

        <p className="faint">{t('grade.drop')}</p>
        {/* The sentence that makes the offer acceptable. */}
        <p className="grade-private">{t('grade.private')}</p>
      </div>

      {state.phase === 'reading' && (
        // Named, not a bare spinner. Parsing a PDF is a second or two of a page
        // that has otherwise been instant, and a wheel with no words beside it
        // is the difference between "it is working" and "did my click land".
        <div className="grade-reading" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <div>
            <strong>{t('grade.reading')}</strong>
            <p className="faint">{t('grade.reading.note')}</p>
          </div>
        </div>
      )}

      {state.phase === 'failed' && (
        <p className="notice" role="alert">{t(`grade.failed.${state.reason}`)}</p>
      )}

      {state.phase === 'done' && <Result report={state.report} onStart={onStart} />}

      {/* The ask, whether or not anybody dropped anything. Somebody who read
          this far without a PDF to hand still came for the product, and a
          section whose only way onward is behind a file upload is a dead end
          for them. It is the quieter of the two: the one under a finished
          report can point at what the report just said. */}
      {state.phase !== 'done' && (
        <div className="grade-invite">
          <p>{t('grade.invite')}</p>
          <button type="button" className="primary" onClick={onStart}>
            {t('landing.cta.start')}
          </button>
        </div>
      )}
    </div>
  );
}

function Result({ report, onStart }: { report: Report; onStart?: () => void }) {
  const t = useT();
  const band = bandOf(report.score);

  // Worst first. Somebody reads the top of a list and stops, so the top has to
  // be the thing worth doing something about.
  const order = { bad: 0, warn: 1, good: 2 };
  const sorted = [...report.checks].sort(
    (one, other) => order[one.level] - order[other.level] || other.weight - one.weight,
  );

  return (
    <div className="grade-report">
      <div className={`grade-score is-${band}`}>
        <strong>{report.score}</strong>
        <span>{t(`grade.band.${band}`)}</span>
        <p className="faint">
          {t('grade.counted', { words: report.words, pages: report.pages })}
        </p>
      </div>

      <ol className="grade-checks">
        {sorted.map((one) => (
          <li key={one.id} className={`grade-check is-${one.level}`}>
            <span className="grade-icon" aria-hidden="true">
              {one.level === 'good' ? <CheckCircleIcon /> : <InfoIcon />}
            </span>
            <div>
              <strong>{t(`grade.check.${one.id}`)}</strong>
              <p>{t(`grade.check.${one.id}.${one.level}`, one.detail)}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* The point of the whole tool. It says what is wrong; the product is
          what fixes it, for a specific posting, which no rule here can do. */}
      <div className="grade-next">
        <p>{t('grade.next')}</p>
        {/* Its own label rather than the page's general "start now": the
            sentence beside it is already an invitation, and a button repeating
            the same word next to it reads as two asks instead of one. This one
            names what pressing it does. */}
        <button type="button" className="primary" onClick={onStart}>
          {t('grade.next.action')}
        </button>
      </div>
    </div>
  );
}
