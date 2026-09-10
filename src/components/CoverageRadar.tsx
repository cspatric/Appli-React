/**
 * Where the vacancy leans hard, and where the profile actually reaches.
 *
 * The reading before the generation carries one number for the whole fit. A
 * single number cannot say *where* somebody is strong and where they are not,
 * and that is the question somebody has once they are holding the finished
 * page: which parts of this to lead with, and what to go and learn.
 *
 * **It sits with the resume, not with the reading, and that is about price.**
 * The posting reading is the cheap call — it runs on the gate chain, it fires
 * while somebody is still pasting an advert, and it costs them nothing. Six
 * scored areas on each of those keystrokes is a bill nobody agreed to. These
 * areas come back from the call a credit pays for, and they are drawn where
 * that call's output is read: above the page itself.
 *
 * **Two outlines over each other, not one.** Each axis carries what the posting
 * asks (0–10) and what the profile shows (0–10). A single "fit per area" score
 * would be the match score cut into pieces, and the shape of it would say
 * nothing the number above it did not. The gap *between* the two outlines is
 * the whole content: where the teal reaches past the violet, that is what to
 * learn; where they meet, that is what to lead with.
 *
 * **The colours are checked, not chosen.** Violet and teal at these steps clear
 * the lightness band, the chroma floor, contrast against the surface, and CVD
 * separation under protanopia and deuteranopia (ΔE 21 on light, 16 on dark,
 * against a floor of 8). The dark steps are their own values, validated against
 * the dark surface — not the light ones lightened, which is how a palette that
 * passed in one mode fails in the other.
 *
 * **Colour is never the only encoding.** Two series, so both are named in the
 * legend, both are direct-labelled in the table under the chart, and the table
 * is the accessible view of the same numbers — a radar is a shape, and a shape
 * is hard to read a value off.
 *
 * **Nothing is drawn below three axes.** The model is asked for four to six;
 * fewer than three is not a shape, and a triangle assembled out of whatever
 * came back would look like a reading rather than the absence of one.
 *
 * **It draws itself when it is reached.** Both outlines grow out of the centre
 * the first time the chart is scrolled to, the vacancy's a beat ahead of the
 * profile's — so the thing a reader watches happen is the gap opening between
 * them, which is the whole content of the chart. Not on mount: this sits below
 * a résumé, so an animation that runs when the page loads has finished long
 * before anybody has scrolled far enough to see it, which is the same as not
 * having one.
 *
 * The growth is a fraction applied to the values, not a CSS `scale` on the
 * polygons — the markers ride out along their axes with the outline instead of
 * being scaled with it, and nothing has to know about `transform-box`.
 * Somebody who asked for less motion gets the finished shape on the first
 * frame; see `useInView` and `useCountUp`, which both answer that way.
 */
import { useId, useState } from 'react';

import type { CoverageArea } from '../api/client';
import { useCountUp } from '../hooks/useCountUp';
import { useInView } from '../hooks/useInView';
import { useT } from '../i18n';

/** The drawing's own box. The SVG scales; these are its internal units. */
const SIZE = 260;
const CENTRE = SIZE / 2;
/** Room left around the ring for the axis captions. */
const RADIUS = 78;
const RINGS = [2, 4, 6, 8, 10];
const TOP = 10;

/** Fewer than this is not a shape. See the docstring. */
const MINIMUM_AXES = 3;

/** How much of the growth has passed before the profile's outline starts. */
const LAG = 0.25;

interface Point {
  x: number;
  y: number;
}

function at(index: number, total: number, value: number): Point {
  // Starting at twelve o'clock and going clockwise, which is the direction a
  // reader's eye takes a dial in.
  const angle = -Math.PI / 2 + (index / total) * Math.PI * 2;
  const reach = (Math.max(0, Math.min(TOP, value)) / TOP) * RADIUS;

  return { x: CENTRE + Math.cos(angle) * reach, y: CENTRE + Math.sin(angle) * reach };
}

function polygon(points: Point[]): string {
  return points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

export function CoverageRadar({ areas }: { areas: CoverageArea[] }) {
  const t = useT();
  const [hovered, setHovered] = useState<number | null>(null);
  const titleId = useId();
  const [box, reached] = useInView<HTMLDivElement>();
  // A fraction, borrowed from the counter: it eases to its target and jumps
  // straight there for anybody who asked for less motion, which is exactly
  // the behaviour this needs. Hundredths are finer than the 78px radius can
  // show.
  const grown = useCountUp(100, reached) / 100;
  const profileGrown = Math.max(0, (grown - LAG) / (1 - LAG));

  if (areas.length < MINIMUM_AXES) return null;

  const total = areas.length;
  const asked = areas.map((area, index) => at(index, total, (area.required ?? 0) * grown));
  const shown = areas.map((area, index) => at(index, total, (area.covered ?? 0) * profileGrown));
  const active = hovered === null ? null : areas[hovered];

  return (
    // Two panels side by side, not one block with the chart stacked on the
    // table. They answer different questions — "what shape is this" and "what
    // is the number" — and a reader going back and forth between them should
    // not have to scroll to do it.
    <div className="coverage-split viz-root" ref={box}>
      <section className="card glass coverage-panel">
        <h2>{t('insight.whereItFits')}</h2>
        {/* The numbers, readable. A radar answers what shape this is; a value
            comes off a table. It is also the view that works with no colour at
            all, which is why it is a peer of the chart and not a footnote. */}
        <table className="radar-table">
          <thead>
            <tr>
              <th scope="col">{t('insight.area')}</th>
              <th scope="col">{t('insight.asked')}</th>
              <th scope="col">{t('insight.shown')}</th>
            </tr>
          </thead>
          <tbody>
            {areas.map((area, index) => (
              <tr
                key={area.area}
                className={hovered === index ? 'is-on' : undefined}
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
              >
                <th scope="row">{area.area}</th>
                <td>{area.required ?? 0}</td>
                <td>
                  <b>{area.covered ?? 0}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card glass coverage-panel">
        <h2>{t('insight.theShape')}</h2>

      <figure className="radar-figure">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="radar"
          role="img"
          aria-labelledby={titleId}
        >
          <title id={titleId}>{t('insight.radarAlt')}</title>

          {/* The grid recedes: it is the ruler, not the reading. */}
          <g className="radar-grid">
            {RINGS.map((ring) => (
              <polygon
                key={ring}
                points={polygon(areas.map((_, index) => at(index, total, ring)))}
              />
            ))}
            {areas.map((area, index) => {
              const edge = at(index, total, TOP);

              return <line key={area.area} x1={CENTRE} y1={CENTRE} x2={edge.x} y2={edge.y} />;
            })}
          </g>

          <polygon className="radar-shape radar-asked" points={polygon(asked)} />
          <polygon className="radar-shape radar-shown" points={polygon(shown)} />

          {/* Markers last, so they sit over both outlines, each with a ring of
              the surface colour so an overlap still reads as two marks. */}
          {asked.map((point, index) => (
            <circle
              key={`asked-${index}`}
              className="radar-dot radar-asked"
              cx={point.x}
              cy={point.y}
              r={4}
              // Faded in with the outline they belong to. Without this, every
              // marker is stacked on the centre point for the first frames,
              // which reads as a blot rather than as a chart arriving.
              opacity={grown}
            />
          ))}
          {shown.map((point, index) => (
            <circle
              key={`shown-${index}`}
              className="radar-dot radar-shown"
              cx={point.x}
              cy={point.y}
              r={4}
              opacity={profileGrown}
            />
          ))}

          {/* The captions, and the hit targets under them: a 4px dot is not
              something to ask anybody to point at, so the whole axis label
              carries the hover. */}
          {areas.map((area, index) => {
            const label = at(index, total, TOP + 3.4);
            const side = Math.abs(label.x - CENTRE) < 6
              ? 'middle'
              : label.x > CENTRE ? 'start' : 'end';

            return (
              <text
                key={area.area}
                className={`radar-label${hovered === index ? ' is-on' : ''}`}
                x={label.x}
                y={label.y}
                textAnchor={side}
                dominantBaseline={label.y < CENTRE - 40 ? 'auto' : label.y > CENTRE + 40 ? 'hanging' : 'middle'}
                onMouseEnter={() => setHovered(index)}
                onMouseLeave={() => setHovered(null)}
              >
                {area.area}
              </text>
            );
          })}
        </svg>

        <figcaption className="radar-legend">
          <span className="radar-key radar-asked">{t('insight.asked')}</span>
          <span className="radar-key radar-shown">{t('insight.shown')}</span>
        </figcaption>
      </figure>

        {/* Only what is under the cursor. The line that used to live here when
            nothing was — "each axis runs 0 to 10, where the vacancy's outline
            reaches past yours is what is missing" — explained a chart that the
            legend and the table beside it already explain. */}
        <p className="faint radar-note" aria-live="polite">
          {active
            ? t('insight.areaReading', {
                area: active.area,
                asked: active.required ?? 0,
                shown: active.covered ?? 0,
              })
            : ''}
        </p>
      </section>
    </div>
  );
}
