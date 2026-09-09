/**
 * The finished resume, read on this page, with the reasons in the margin.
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
 * The whole rail is hidden below the breakpoint, where there is no margin to
 * put it in; the notes reappear under the page as plain cards.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { ResumeAnnotation } from '../api/client';
import { useT } from '../i18n';

//: pdf.js ships its heavy half as a worker. Vite hands back a URL for it, which
//: is what keeps this out of the main bundle — and out of a CDN, which the CSP
//: would refuse anyway.
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** What the page is drawn at. Twice the CSS size, so it is sharp on a retina screen. */
const SCALE = 2;

/** The width a page is laid out at, in CSS pixels. */
//: How far above its anchor a note sits, so the arrow points at the line.
const ARROW_OFFSET = 18;

//: The least space between two notes in the margin. Below this they read as one
//: block of text rather than as separate reasons.
const NOTE_GAP = 14;

const PAGE_WIDTH = 620;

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
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);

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

        for (let number = 1; number <= document_.numPages; number += 1) {
          const page = await document_.getPage(number);
          if (cancelled) return;

          const viewport = page.getViewport({ scale: SCALE });
          const canvas = window.document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = 'page-canvas';
          canvas.style.width = `${PAGE_WIDTH}px`;

          const context = canvas.getContext('2d');
          if (context) await page.render({ canvas, canvasContext: context, viewport }).promise;
          if (cancelled) return;

          canvases.push(canvas);

          // The text layer is what makes an anchored note possible: every item
          // carries the transform it was drawn with, and item[5] of that matrix
          // is its y in PDF space, measured from the bottom.
          const text = await page.getTextContent();
          const height = viewport.height / SCALE;
          const shown = (PAGE_WIDTH / (viewport.width / SCALE)) * height;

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

            const fromTop = (height - item.transform[5]) / height;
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

        const host = stack.current;
        if (!host) return;
        host.replaceChildren(...canvases.map((canvas) => wrap(canvas)));
      } catch {
        // A viewer that cannot draw says so and offers the file: the PDF exists
        // either way, and a blank rectangle is the least useful answer.
        if (!cancelled) setFailed(true);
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

  if (failed) {
    // The notes are not decoration on the page: they are why it reads the way
    // it does, and they are worth reading even where the page cannot be drawn.
    return (
      <>
        <div className="notice">
          {t('result.cannotDraw')}{' '}
          <a href={url} target="_blank" rel="noopener noreferrer">
            {t('result.openFile')}
          </a>{' '}
          {t('result.itExists')}
        </div>

        {annotations.length > 0 && (
          <div className="reader-notes shown">
            <h3>{t('result.whyItLooks')}</h3>
            {annotations.map((note, index) => (
              <div className="rail-note static" key={`${note.section}-${index}`}>
                <span className="rail-section">{note.section}</span>
                <p>{note.note}</p>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="reader">
      <div className="reader-pages">
        <div className="page-stack" ref={stack} aria-label={title} role="img" />
        {pages === 0 && <div className="page-skeleton" aria-hidden="true" />}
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
          as cards under the page. Same content, no arrows to point with. */}
      {placed.length > 0 && (
        <div className="reader-notes">
          <h3>{t('result.whyItLooks')}</h3>
          {placed.map((one, index) => (
            <div className="rail-note static" key={`flat-${one.note.section}-${index}`}>
              <span className="rail-section">{one.note.section}</span>
              <p>{one.note.note}</p>
            </div>
          ))}
        </div>
      )}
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
