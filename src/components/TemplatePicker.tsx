/**
 * Choosing the layout, before there is anything to lay out.
 *
 * It comes first because it is the cheap decision: picking a page is free and
 * reversible, pasting an advert is work, and spending a credit is money. Asking
 * in that order means nobody is deciding what their resume should look like
 * while a model is already running.
 *
 * Each card carries two different actions and they are drawn differently on
 * purpose. The card *selects* — one click, no consequence. `Ver` opens the
 * layout as a real PDF, which is a heavier thing to ask for and therefore a
 * button of its own rather than something a stray click can trigger.
 *
 * The sketch on the card is drawn rather than screenshotted. A PNG of each
 * layout would be five more files to keep in step with five `.tex` files that
 * change, and the sketch only has to answer "which shape is this" — the popup
 * answers "what does mine look like".
 *
 * **No prose here at all.** A tile used to carry the layout's blurb, then the
 * blurb moved to one line under the strip, and a paragraph above it explained
 * that the layout comes before the vacancy. All of it went. The panel beside
 * this one says what the flow is, and a drawing of the page has already
 * answered what a sentence about margins would say. The blurb still exists on
 * the row in `resume_models`, which is where the `Ver` popup can read it —
 * next to the page it describes, rather than next to four it does not.
 *
 * It says out loud when the catalogue could not be loaded. An empty grid under
 * a heading that promises models is the one state this page must never sit in
 * silently, because it looks exactly like a deployment with no layouts.
 */
import type { ResumeTemplate } from '../api/client';
import { useT } from '../i18n';
import { EyeIcon } from './icons';

export type CatalogueState = 'loading' | 'ready' | 'error';

interface Props {
  templates: ResumeTemplate[];
  state: CatalogueState;
  chosen: string | null;
  onChoose: (code: string) => void;
  onPreview: (code: string) => void;
  onRetry: () => void;
  /** Moves on to the vacancy. Disabled until a layout is chosen. */
  onStart: () => void;
}

function Rows({ count, from = 0 }: { count: number; from?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, row) => (
        <span
          className={`sketch-row${(row + from) % 3 === 0 ? ' heading' : ''}`}
          key={row}
          style={{ width: `${(row + from) % 3 === 0 ? 42 : 78 + ((row * 7) % 20)}%` }}
        />
      ))}
    </>
  );
}

function Sketch({ shape }: { shape: string }) {
  // Two of the five rearrange the page rather than restyle it, so their
  // sketches are built differently: the point of the preview is to say which
  // shape is which.
  if (shape === 'sidebar') {
    return (
      <div className="sketch sketch-sidebar" aria-hidden="true">
        <span className="sketch-band" />
        <div className="sketch-columns">
          <div className="sketch-aside">
            <Rows count={7} />
          </div>
          <div className="sketch-main">
            <span className="sketch-name" />
            <Rows count={6} from={1} />
          </div>
        </div>
      </div>
    );
  }

  if (shape === 'banner') {
    return (
      <div className="sketch sketch-banner" aria-hidden="true">
        <span className="sketch-band tall">
          <span className="sketch-name" />
        </span>
        {[0, 1, 2, 3].map((block) => (
          <div className="sketch-margin-row" key={block}>
            <span className="sketch-label" />
            <div className="sketch-margin-body">
              <Rows count={2} from={1} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const accent = shape === 'accent';

  return (
    <div className={`sketch sketch-${shape}`} aria-hidden="true">
      <div className={`sketch-head${accent ? ' accent' : ''}`}>
        <span className="sketch-name" />
        <span className="sketch-line" />
      </div>
      <Rows count={shape === 'dense' ? 9 : 6} />
    </div>
  );
}

export function TemplatePicker({
  templates,
  state,
  chosen,
  onChoose,
  onPreview,
  onRetry,
  onStart,
}: Props) {
  const t = useT();


  return (
    <section className="card glass" data-tour="templates">
      <div className="card-head">
        <h2>{t('generate.chooseModel')}</h2>
      </div>

      {state === 'loading' && (
        <div className="template-strip">
          {[0, 1, 2, 3, 4].map((card) => (
            <div className="template-tile is-loading" key={card} aria-hidden="true">
              <div className="sketch" />
              <span className="sketch-row heading" style={{ width: '62%' }} />
            </div>
          ))}
        </div>
      )}

      {state === 'error' && (
        <>
          <p className="status danger">{t('generate.catalogueFailed')}</p>
          <button type="button" className="ghost small" onClick={onRetry} style={{ marginTop: 12 }}>
            {t('common.retry')}
          </button>
        </>
      )}

      {state === 'ready' && (
        <>
          {/* Five tiles in one row: a page and its name, and nothing else. The
              five blurbs that used to sit under them were five paragraphs
              nobody reads five of — the one that belongs to the layout in hand
              is below, where it is read once. */}
          <div className="template-strip">
            {templates.map((template) => (
              <div
                className={`template-tile${chosen === template.code ? ' chosen' : ''}`}
                key={template.code}
              >
                <button
                  type="button"
                  className="template-pick"
                  aria-pressed={chosen === template.code}
                  onClick={() => onChoose(template.code)}
                >
                  <Sketch shape={template.preview} />
                  <span className="template-name">{template.name}</span>
                </button>

                {/* Always in the DOM and reachable by keyboard; drawn faintly
                    until the tile is hovered, focused or chosen. Building a
                    real page is a heavier thing to ask for than picking
                    between five, so it stays a button of its own rather than
                    something a stray click can trigger. */}
                <button
                  type="button"
                  className="template-see"
                  aria-label={t('generate.seeExample', { name: template.name })}
                  onClick={() => onPreview(template.code)}
                >
                  <EyeIcon />
                </button>
              </div>
            ))}
          </div>

          <div className="picker-go">
            <button type="button" className="primary" disabled={!chosen} onClick={onStart}>
              {t('form.submit')}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
