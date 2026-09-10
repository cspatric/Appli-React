/**
 * The finished resume, read on this page, with the reasons beside it.
 *
 * **Why the pages are drawn here rather than handed to the browser.** An
 * `<iframe>` of a PDF is the browser's own viewer: a dark grey stage, a toolbar
 * nobody asked for, and no way to put anything beside a particular part of a
 * particular page. Rendering with `pdf.js` onto a canvas gives back the page on
 * this application's own white ground — and, more importantly, coordinates.
 *
 * **The margin notes are anchored, not stacked.** Each note names the section
 * it is about and, where the model managed it, quotes a line from it. That
 * quote is looked up in the page's own text layer, which is what turns "this
 * note is about the summary" into a y coordinate — so the note sits beside the
 * lines it explains and an arrow points at them. A note whose anchor cannot be
 * found falls back to its section heading, and a note whose section is not on
 * the page falls back to the order it arrived in. Every step degrades into a
 * list rather than into a wrong arrow.
 *
 * **On a phone the arrows are numbers.** There is no margin to draw a rail in,
 * so the notes become cards under the page — and, on their own, cards under a
 * document are six paragraphs about nothing in particular. Each one carries a
 * number, the same number is pinned on the page at the line it is about, and
 * tapping either takes you to the other. That is the connection the arrow makes
 * on a wide screen, made out of something a narrow one has room for.
 *
 * **When the canvas cannot be drawn, the browser's own viewer is.** Not a
 * download link and nothing else, which is what this used to fall back to:
 * `pdf.js` fails on some phones — an old WebKit that cannot start a module
 * worker, a device that refuses the canvas — and somebody who cannot see their
 * résumé does not care whose fault it is. An `<iframe>` of the same file is
 * ugly and it works, so it is what the failure lands on. The notes are still
 * printed under it; they simply have nothing to point at.
 *
 * **The page is drawn at the size it is shown at.** It used to be a fixed 2×,
 * which on a phone meant four times the pixels of the space it was displayed
 * in — the single most likely reason a small device gave up on it. The scale
 * now comes from the width the page actually has and the screen's own pixel
 * ratio, capped at 2× either way.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import type { ResumeAnnotation } from '../api/client';
import { useT } from '../i18n';

//: pdf.js ships its heavy half as a worker. Vite hands back a URL for it, which
//: is what keeps this out of the main bundle — and out of a CDN, which the CSP
//: would refuse anyway.
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** The most a page is ever drawn at: twice its displayed size, for a retina screen. */
const MAX_SCALE = 2;

//: How far above its anchor a note sits, so the arrow points at the line.
const ARROW_OFFSET = 18;

//: The least space between two notes in the margin. Below this they read as one
//: block of text rather than as separate reasons.
const NOTE_GAP = 14;

/** The width a page is laid out at, in CSS pixels, where there is room for it. */
const PAGE_WIDTH = 620;

/** How long a tapped note keeps its counterpart lit. */
const LINK_FOR = 2200;

interface Placed {
  note: ResumeAnnotation;
  /** Distance from the top of the whole document stack, in CSS pixels. */
  top: number;
}

interface Props {
  url: string;
  title: string;
  annotations: ResumeAnnotation[];
}

/** Section names as the templates print them, so a heading can be found. */
const HEADINGS: Record<string, string[]> = {
  summary: ['perfil', 'profile', 'resumo', 'summary'],
  skills: ['competências', 'skills', 'competencias'],
  experience: ['experiência', 'experience', 'experiencia'],
  projects: ['projetos', 'projects', 'proyectos'],
  education: ['formação', 'education', 'formacion'],
  certificates: ['certificações', 'certifications', 'certificaciones', 'cursos'],
  languages: ['idiomas', 'languages'],
};

function looksLike(text: string, section: string): boolean {
  const lowered = text.toLowerCase();

  return (HEADINGS[section] ?? []).some((word) => lowered.includes(word));
}

export function ResumeReader({ url, title, annotations }: Props) {
  const rail = useRef<HTMLDivElement>(null);
  const t = useT();
  const stack = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(0);
  const [placed, setPlaced] = useState<Placed[]>([]);
  /** The height of the whole stack, in the same units as `Placed.top`. */
  const [height, setHeight] = useState(0);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  //: Which note was tapped, so its counterpart can be lit. See `LINK_FOR`.
  const [linked, setLinked] = useState<number | null>(null);
  const ids = useId();

  useEffect(() => {
    let cancelled = false;
    const canvases: HTMLCanvasElement[] = [];

    void (async () => {
      try {
        const document_ = await pdfjs.getDocument({ url, withCredentials: true }).promise;
        if (cancelled) return;

        setPages(document_.numPages);
        const found: Placed[] = [];
        let offset = 0;

        // The room the page actually has, and the screen's own pixel ratio.
        // Drawing at more than these two need is how a phone runs out of
        // canvas: an A4 page at a fixed 2× is two million pixels to show in a
        // 340px column.
        const room = Math.min(PAGE_WIDTH, stack.current?.clientWidth || PAGE_WIDTH);
        const ratio = window.devicePixelRatio || 1;

        for (let number = 1; number <= document_.numPages; number += 1) {
          const page = await document_.getPage(number);
          if (cancelled) return;

          // Two viewports: the page's own size, which every coordinate below is
          // measured in, and the one it is drawn at.
          const base = page.getViewport({ scale: 1 });
          // One backing pixel per device pixel of the space it is shown in,
          // clamped at both ends: never below the page's own size, never above
          // twice it. A phone at three times the density still asks for less
          // than the flat 2× did, because the column it is shown in is a third
          // of the width.
          const wanted = (room * ratio) / base.width;
          const scale = Math.min(MAX_SCALE, Math.max(1, wanted));
          const viewport = page.getViewport({ scale });
          const canvas = window.document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className = 'page-canvas';
          canvas.style.width = `${PAGE_WIDTH}px`;

          const context = canvas.getContext('2d');
          if (!context) throw new Error('no 2d context');
          await page.render({ canvas, canvasContext: context, viewport }).promise;
          if (cancelled) return;

          canvases.push(canvas);

          // The text layer is what makes an anchored note possible: every item
          // carries the transform it was drawn with, and item[5] of that matrix
          // is its y in PDF space, measured from the bottom.
          const text = await page.getTextContent();
          const shown = (PAGE_WIDTH / base.width) * base.height;

          for (const note of annotations) {
            if (found.some((one) => one.note === note)) continue;

            const anchor = (note.anchor ?? '').trim().toLowerCase();
            const item = text.items.find((entry) => {
              const raw = 'str' in entry ? entry.str : '';
              if (!raw.trim()) return false;
              const lowered = raw.toLowerCase();

              return anchor.length > 3
                ? lowered.includes(anchor.slice(0, 40))
                : looksLike(raw, note.section);
            });

            if (!item || !('transform' in item)) continue;

            const fromTop = (base.height - item.transform[5]) / base.height;
            found.push({ note, top: offset + fromTop * shown });
          }

          offset += shown + 16;
        }

        if (cancelled) return;

        // Anything the text layer could not place keeps its order, stacked
        // under what was placed: a note with no arrow is still worth reading.
        const missing = annotations.filter((note) => !found.some((one) => one.note === note));
        const bottom = found.reduce((lowest, one) => Math.max(lowest, one.top), 0);

        setPlaced([
          ...found.sort((a, b) => a.top - b.top),
          ...missing.map((note, index) => ({ note, top: bottom + 120 * (index + 1) })),
        ]);
        setHeight(Math.max(1, offset - 16));

        const host = stack.current;
        if (!host) return;
        host.replaceChildren(...canvases.map((canvas) => wrap(canvas)));
      } catch (trouble) {
        // Logged, because the interesting cases are on somebody else's phone:
        // an old WebKit that will not start a module worker, a device that
        // refuses the canvas. The screen falls back to the browser's own
        // viewer either way — see the render below.
        if (!cancelled) {
          console.warn('Could not draw the résumé with pdf.js:', trouble);
          setFailed(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [url, annotations]);

  /**
   * Push notes down until none of them overlaps the one above it.
   *
   * Each note is placed at its anchor's line, which is right until two anchors
   * are a few lines apart — and then two absolutely positioned cards occupy the
   * same band and print on top of each other. Which they did: a résumé whose
   * summary, skills and experience headings sit close together stacked four
   * notes into one unreadable block.
   *
   * Measured rather than estimated, because a note is one line or six depending
   * on what the model wrote and on how narrow the rail is. Anchoring is kept
   * wherever there is room: a note only moves when the one above it would
   * otherwise run into it, so the ones that fit still line up with their line.
   */
  useLayoutEffect(() => {
    const host = rail.current;

    if (!host || placed.length === 0) return;

    let floor = 0;

    for (const [index, element] of [...host.querySelectorAll<HTMLElement>('.rail-note')].entries()) {
      const wanted = Math.max(0, (placed[index]?.top ?? 0) - ARROW_OFFSET);
      const top = Math.max(wanted, floor);

      element.style.top = `${top}px`;
      floor = top + element.offsetHeight + NOTE_GAP;
    }

    // The rail is `position: relative` over absolute children, so it has no
    // height of its own; without this the last note can hang out of the card.
    host.style.minHeight = `${floor}px`;
  }, [placed]);

  // Which note the reader is level with. Scroll-driven rather than clicked,
  // because the point is that the reasons follow the page down.
  useEffect(() => {
    if (placed.length === 0) return;

    const follow = () => {
      const host = stack.current;
      if (!host) return;

      const middle = window.innerHeight / 2 - host.getBoundingClientRect().top;
      let nearest = 0;

      placed.forEach((one, index) => {
        if (Math.abs(one.top - middle) < Math.abs((placed[nearest]?.top ?? 0) - middle)) {
          nearest = index;
        }
      });

      setActive(nearest);
    };

    follow();
    window.addEventListener('scroll', follow, { passive: true });

    return () => window.removeEventListener('scroll', follow);
  }, [placed]);

  // The light on a tapped note's counterpart goes out on its own: it says
  // "this one, over here", and a highlight that stays is a selection.
  useEffect(() => {
    if (linked === null) return undefined;

    const timer = window.setTimeout(() => setLinked(null), LINK_FOR);

    return () => window.clearTimeout(timer);
  }, [linked]);

  const pinId = (index: number) => `${ids}-pin-${index}`;
  const cardId = (index: number) => `${ids}-note-${index}`;

  /** Take the reader from one end of a note to the other, and light it. */
  const jump = (to: string, index: number) => {
    setLinked(index);
    window.document.getElementById(to)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  /** The cards under the page. Drawn narrow, and wherever there is no rail. */
  const cards = (withPins: boolean) => (
    <div className={`reader-notes${withPins ? '' : ' shown'}`}>
      <h3>{t('result.whyItLooks')}</h3>
      {(withPins ? placed.map((one) => one.note) : annotations).map((note, index) => (
        <div
          className={`rail-note static${linked === index ? ' linked' : ''}`}
          id={withPins ? cardId(index) : undefined}
          key={`flat-${note.section}-${index}`}
        >
          <span className="rail-head">
            {/* The number is the link. On a phone it is the only one there is
                room for, and it is the same number pinned on the page. */}
            {withPins && <span className="rail-index">{index + 1}</span>}
            <span className="rail-section">{note.section}</span>
          </span>
          <p>{note.note}</p>
          {/* The line from the résumé this is about, in the résumé's own
              words. It says which part of the page is meant without anybody
              having to follow a number. */}
          {(note.anchor ?? '').trim().length > 3 && (
            <p className="rail-quote">“{note.anchor}”</p>
          )}
          {withPins && (
            <button type="button" className="button ghost small rail-goto" onClick={() => jump(pinId(index), index)}>
              {t('result.seeOnPage')}
            </button>
          )}
        </div>
      ))}
    </div>
  );

  if (failed) {
    // The browser's own viewer, and the notes under it. `frame-src 'self'`
    // allows exactly this; `object-src` is `'none'`, so an `<object>` — the
    // other way of doing it — would be refused by our own policy.
    return (
      <>
        <iframe className="page-frame" src={url} title={title} />

        <p className="faint page-frame-note">
          {t('result.drawnByBrowser')}{' '}
          <a href={url} target="_blank" rel="noopener noreferrer">
            {t('result.openFile')}
          </a>
          .
        </p>

        {annotations.length > 0 && cards(false)}
      </>
    );
  }

  return (
    <div className="reader">
      <div className="reader-pages">
        <div className="page-stack" ref={stack} aria-label={title} role="img" />
        {pages === 0 && <div className="page-skeleton" aria-hidden="true" />}

        {/* The other end of each note, on the page, at the line it is about.
            Hidden by CSS where the rail is drawn, because there the arrow
            already says it. */}
        {height > 0 &&
          placed.map((one, index) => (
            <button
              type="button"
              id={pinId(index)}
              key={`pin-${one.note.section}-${index}`}
              className={`page-pin${linked === index ? ' linked' : ''}`}
              style={{ top: `${(one.top / height) * 100}%` }}
              aria-label={t('result.noteOn', { section: one.note.section })}
              onClick={() => jump(cardId(index), index)}
            >
              {index + 1}
            </button>
          ))}
      </div>

      {placed.length > 0 && (
        <div className="reader-rail" aria-hidden="true" ref={rail}>
          {placed.map((one, index) => (
            <div
              className={`rail-note${index === active ? ' active' : ''}`}
              key={`${one.note.section}-${index}`}
              // The anchor's own line, as a first guess. The layout pass
              // above corrects it where two notes would collide.
              style={{ top: `${Math.max(0, one.top - ARROW_OFFSET)}px` }}
            >
              <span className="rail-arrow" />
              <span className="rail-section">{one.note.section}</span>
              <p>{one.note.note}</p>
              {(one.note.keywords ?? []).length > 0 && (
                <div className="chips">
                  {(one.note.keywords ?? []).map((word) => (
                    <span className="chip accent" key={word}>
                      {word}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Narrow, there is no margin to put a rail in, so the same notes are read
          as cards under the page — numbered, and pinned to it. */}
      {placed.length > 0 && cards(true)}
    </div>
  );
}

/** One page, on its own white sheet. */
function wrap(canvas: HTMLCanvasElement): HTMLElement {
  const sheet = window.document.createElement('div');
  sheet.className = 'page-sheet';
  sheet.append(canvas);

  return sheet;
}
