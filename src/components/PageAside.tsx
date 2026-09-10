/**
 * The column beside a page: a video, and what the flow is.
 *
 * One component for every page that has one, because the parts that matter are
 * the same everywhere and only the words change. What made this worth extracting
 * is the video: it is self-hosted, and that is a CSP decision rather than a
 * preference — the policy is `default-src \'self\'` with `frame-src \'self\'`, so a
 * YouTube or Vimeo embed is blocked before it loads, silently, which is the
 * worst way for it to fail. Having that reasoning in one file is the point.
 *
 * **With no file there, the frame is still drawn.** An empty column reads as a
 * broken layout; a frame saying a walkthrough is coming reads as a product that
 * has not shot one yet, which is the truth. It also makes dropping the file in
 * the only step needed later — no component to change.
 *
 * On a narrow screen it stops being a column and becomes the block above the
 * page, because the explanation is what somebody scrolling on a phone wants
 * first.
 */
import { useT } from '../i18n';
import { PlayIcon } from './icons';

/**
 * The walkthrough, served from this origin.
 *
 * Empty until there is a file. Drop an `.mp4` into `frontend/public/` and name
 * it here — `/como-funciona.mp4` for a file at `public/como-funciona.mp4`. A
 * poster frame is worth having beside it: without one the player shows black
 * until somebody presses play.
 */
const VIDEO = '';
const POSTER = '';

export interface AsideStep {
  /** Dictionary key for the bold half. */
  title: string;
  /** Dictionary key for the sentence after it. Optional: some steps are a line. */
  detail?: string;
  /** Values for placeholders in either half, such as how many credits. */
  vars?: Record<string, string | number>;
}

interface Props {
  /** Dictionary key for the heading. */
  title: string;
  steps: AsideStep[];
  /** Dictionary key for the line under the steps. Optional. */
  note?: string;
}

export function PageAside({ title, steps, note }: Props) {
  const t = useT();

  return (
    <aside className="card glass generate-aside">
      <div className="card-head">
        <h2>{t(title)}</h2>
      </div>

      {VIDEO ? (
        <video
          className="aside-video"
          controls
          preload="metadata"
          poster={POSTER || undefined}
          // No autoplay: this sits beside a form, and a video that starts on
          // its own is a video somebody has to go and stop.
        >
          <source src={VIDEO} type="video/mp4" />
        </video>
      ) : (
        <div className="aside-video is-empty">
          <span className="aside-play" aria-hidden="true">
            <PlayIcon />
          </span>
          <span className="faint">{t('generate.videoSoon')}</span>
        </div>
      )}

      <ol className="aside-steps">
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className="aside-step-number" aria-hidden="true">{index + 1}</span>
            {/* The sentence on its own line under the bold half, not running
                on after it. Four steps whose title and explanation share a
                line is one paragraph with numbers in it, and the numbers are
                the only thing telling a reader where one step ends. */}
            <span className="aside-step-body">
              <b>{t(step.title, step.vars)}</b>
              {step.detail && (
                <span className="faint aside-step-detail">{t(step.detail, step.vars)}</span>
              )}
            </span>
          </li>
        ))}
      </ol>

      {note && <p className="faint aside-note">{t(note)}</p>}
    </aside>
  );
}
