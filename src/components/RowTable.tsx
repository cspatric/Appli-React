/**
 * The table shape this product lists things in.
 *
 * Two screens list records — the vacancies already answered, and the credit
 * statement — and they were two different lists made of the same parts: a mark,
 * a title with something small under it, a few aligned cells, and a way in. So
 * the shape lives here and each screen says what goes in its cells.
 *
 * **It is a list of buttons, not a `<table>`.** Every row is one control that
 * opens one record; a grid of cells with a button in each would be something to
 * navigate rather than a list to pick from. Rows with no `onOpen` are rendered
 * as plain rows — the statement is read, not opened.
 *
 * **The column widths are a prop, and they live in one place per table.** The
 * header row and the body rows both read the same string, which is what keeps
 * the two aligned when one changes.
 */
import type { ReactNode } from 'react';

export interface TableRow {
  /** React key, and the value handed back to `onOpen`. */
  id: string | number;
  /** The tile on the left. A letter, a symbol — whatever identifies the row. */
  mark: ReactNode;
  title: ReactNode;
  /** The small line under the title. Optional. */
  under?: ReactNode;
  /** One per column after the first. Empty cells are allowed and stay aligned. */
  cells: ReactNode[];
}

interface Props {
  /** Column headings, the first one over the title column. */
  columns: string[];
  /** A CSS `grid-template-columns` for everything after the mark and title. */
  widths: string;
  rows: TableRow[];
  /** Opens a row. Without it the rows are read rather than pressed. */
  onOpen?: (id: string | number) => void;
  /** Filters, search — whatever belongs above the table. */
  children?: ReactNode;
  /** Shown in place of the rows when there are none to show. */
  empty: ReactNode;
}

export function RowTable({ columns, widths, rows, onOpen, children, empty }: Props) {
  // The mark and the title are one column; the rest are the caller's.
  const template = `minmax(0, 1.6fr) ${widths}${onOpen ? ' 18px' : ''}`;

  return (
    <div className="rowtable">
      {children}

      <div className="rowtable-head" style={{ gridTemplateColumns: template }} aria-hidden="true">
        {columns.map((column) => (
          <span key={column}>{column}</span>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="empty">{empty}</p>
      ) : (
        <ul className="rowtable-rows">
          {rows.map((row) => {
            const body = (
              <>
                <span className="rowtable-who">
                  <span className="rowtable-mark" aria-hidden="true">{row.mark}</span>
                  <span className="rowtable-title">
                    <b>{row.title}</b>
                    {row.under && <span className="faint">{row.under}</span>}
                  </span>
                </span>
                {row.cells}
              </>
            );

            return (
              <li key={row.id}>
                {onOpen ? (
                  <button type="button" style={{ gridTemplateColumns: template }} onClick={() => onOpen(row.id)}>
                    {body}
                    <ChevronRight />
                  </button>
                ) : (
                  <div className="rowtable-row" style={{ gridTemplateColumns: template }}>
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Local to the table, because it is part of "this row opens something". */
function ChevronRight() {
  return (
    <svg
      width={17}
      height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.5 5.5L16 12l-6.5 6.5" />
    </svg>
  );
}
