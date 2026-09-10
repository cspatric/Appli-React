/**
 * The roadmap as a graph: one skill leading to the next.
 *
 * It was a numbered list, which is the same information and reads as a form.
 * A roadmap is a thing you look at, so this draws it — nodes with edges between
 * them, snaking across the width so it fills the space it is given rather than
 * running off the bottom of the card.
 *
 * **The edges mean what the order means, and nothing more.** A roadmap row has
 * a skill, whether it is learned, and where it came from — there are no
 * declared dependencies between skills. So the only honest edge is "this one
 * comes after that one", and this draws exactly that: a path, not a web. A
 * force-directed cloud would look more like Obsidian and would be inventing
 * relationships nobody recorded.
 *
 * **The picture is not the content.** The SVG is `aria-hidden` and an ordered
 * list carries the same steps for anybody reading with a screen reader: a
 * graph is a way of seeing a sequence, and somebody who cannot see it should
 * get the sequence rather than nothing.
 *
 * **Columns come from the measured width**, not from a media query, because
 * this card sits in a two-column page at one width and a single column at
 * another and neither is the viewport.
 */
import { useEffect, useMemo, useRef, useState } from 'react';

import type { RoadmapStep } from '../api/client';
import { useT } from '../i18n';

interface Props {
  steps: RoadmapStep[];
}

//: Room for a node and its label. Below this two nodes' labels collide.
const COLUMN_WIDTH = 190;
const ROW_HEIGHT = 128;
const RADIUS = 19;
const PADDING = { x: 34, y: 30 };

/** Where each node sits, snaking: left to right, then right to left. */
function place(count: number, columns: number) {
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const withinRow = index % columns;
    // Every other row runs backwards, so the line from the end of one row to
    // the start of the next is short instead of crossing the whole card.
    const column = row % 2 === 0 ? withinRow : columns - 1 - withinRow;

    return {
      x: PADDING.x + column * COLUMN_WIDTH + COLUMN_WIDTH / 2,
      y: PADDING.y + row * ROW_HEIGHT + RADIUS,
    };
  });
}

/** The curve between two nodes. Straight along a row, a loop between rows. */
function edge(from: { x: number; y: number }, to: { x: number; y: number }): string {
  if (from.y === to.y) return `M ${from.x} ${from.y} L ${to.x} ${to.y}`;

  // Down and around: out past the node, then across, then in.
  const bend = (to.y - from.y) * 0.55;

  return `M ${from.x} ${from.y} C ${from.x} ${from.y + bend}, ${to.x} ${to.y - bend}, ${to.x} ${to.y}`;
}

export function RoadmapGraph({ steps }: Props) {
  const t = useT();
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(760);

  useEffect(() => {
    const box = frame.current;

    if (!box || typeof ResizeObserver === 'undefined') return undefined;

    const watch = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });

    watch.observe(box);

    return () => watch.disconnect();
  }, []);

  const columns = Math.max(1, Math.min(4, Math.floor((width - PADDING.x * 2) / COLUMN_WIDTH) || 1));
  const nodes = useMemo(() => place(steps.length, columns), [steps.length, columns]);
  const rows = Math.ceil(steps.length / columns);

  // The first one still to learn. Drawn with a ring, because "where am I" is
  // the question somebody opens this card to answer.
  const next = steps.findIndex((step) => !step.learned);

  const height = PADDING.y * 2 + (rows - 1) * ROW_HEIGHT + RADIUS * 2 + 34;
  const canvas = PADDING.x * 2 + columns * COLUMN_WIDTH;

  return (
    <div className="roadmap-graph" ref={frame}>
      <svg
        viewBox={`0 0 ${canvas} ${height}`}
        width="100%"
        height={height}
        aria-hidden="true"
        focusable="false"
      >
        {/* Edges first, so the nodes sit on top of them. */}
        {nodes.slice(1).map((to, index) => (
          <path
            key={`edge-${index}`}
            className={`graph-edge${steps[index]!.learned ? ' is-done' : ''}`}
            d={edge(nodes[index]!, to)}
          />
        ))}

        {nodes.map((at, index) => {
          const step = steps[index]!;
          const state = step.learned ? ' is-done' : index === next ? ' is-next' : '';

          return (
            <g className={`graph-node${state}`} key={`${step.skill}-${index}`}>
              {index === next && <circle className="graph-halo" cx={at.x} cy={at.y} r={RADIUS + 6} />}
              <circle cx={at.x} cy={at.y} r={RADIUS} />
              <text className="graph-mark" x={at.x} y={at.y} dominantBaseline="central" textAnchor="middle">
                {step.learned ? '✓' : index + 1}
              </text>
              <text
                className="graph-label"
                x={at.x}
                y={at.y + RADIUS + 20}
                textAnchor="middle"
              >
                {step.skill.length > 22 ? `${step.skill.slice(0, 21)}…` : step.skill}
              </text>
              {step.note && (
                <text className="graph-note" x={at.x} y={at.y + RADIUS + 36} textAnchor="middle">
                  {step.note.length > 24 ? `${step.note.slice(0, 23)}…` : step.note}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* The same steps, for anybody the picture does not reach. */}
      <ol className="sr-only">
        {steps.map((step, index) => (
          <li key={`${step.skill}-${index}`}>
            {step.skill} — {t(step.learned ? 'roadmap.learned' : 'roadmap.notLearned')}
            {step.note ? ` (${step.note})` : ''}
          </li>
        ))}
      </ol>
    </div>
  );
}
