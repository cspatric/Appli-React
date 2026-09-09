/**
 * The postings a résumé has already been built for, as a table.
 *
 * Listed by the posting rather than by the résumé, because that is what a
 * person recognises months later: the advert is the thing that explains why a
 * résumé says what it says.
 *
 * **A table rather than a list of cards** once there are more than a handful.
 * The three things somebody scans for — is it done, does it need checking, when
 * was it — line up in columns, and a column is what makes twenty rows readable.
 *
 * **The filters are counts, not just filters.** "A conferir (3)" answers the
 * question before it is clicked, and a tab whose count is zero is a tab nobody
 * has to open. Filtering happens here rather than on the server: this is one
 * person's own list, it arrived whole, and a round trip to hide four rows is a
 * round trip to hide four rows.
 *
 * The search box appears only when there is enough to search. On six rows it is
 * furniture.
 */
import { useMemo, useState } from 'react';

import type { ResumeSummary } from '../api/client';
import { useT } from '../i18n';
import { RowTable, type TableRow } from './RowTable';
import { SearchIcon } from './icons';

interface Props {
  resumes: ResumeSummary[];
  onOpen: (id: string) => void;
}

type Tab = 'all' | 'ready' | 'findings';

//: Below this the search box is furniture and the list is scannable as it is.
const SEARCHABLE_FROM = 8;

const STATUS_LABEL: Record<string, string> = {
  ready: 'status.ready',
  running: 'status.running',
  failed: 'status.failed',
};

//: How full the bar is for each state. Not a measurement — a résumé has no
//: percentage — but the honest shape of "started, finished, stopped".
const PROGRESS: Record<string, number> = { running: 55, ready: 100, failed: 100 };

/** The first letter of the posting, which is what a row is recognised by. */
function initial(title: string): string {
  return (title.trim()[0] ?? '·').toUpperCase();
}

export function JobPostings({ resumes, onOpen }: Props) {
  const t = useT();
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => ({
    all: resumes.length,
    ready: resumes.filter((one) => one.status === 'ready').length,
    findings: resumes.filter((one) => one.findings > 0).length,
  }), [resumes]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return resumes.filter((one) => {
      const matchesTab =
        tab === 'all'
        || (tab === 'ready' && one.status === 'ready')
        || (tab === 'findings' && one.findings > 0);

      return matchesTab && (!needle || one.title.toLowerCase().includes(needle));
    });
  }, [resumes, tab, query]);

  if (resumes.length === 0) {
    return <p className="empty">{t('generate.noPostings')}</p>;
  }

  const tabs: Array<[Tab, string]> = [
    ['all', t('postings.all', { count: counts.all })],
    ['ready', t('postings.ready', { count: counts.ready })],
    ['findings', t('postings.findings', { count: counts.findings })],
  ];

  const rows: TableRow[] = shown.map((resume) => ({
    id: resume.id,
    mark: initial(resume.title),
    title: resume.title,
    under: resume.language,
    cells: [
      <span className="postings-state" key="state">
        <span className={`postings-track ${resume.status}`}>
          <span style={{ width: `${PROGRESS[resume.status] ?? 100}%` }} />
        </span>
        <span className="postings-status">
          {STATUS_LABEL[resume.status] ? t(STATUS_LABEL[resume.status]!) : resume.status}
        </span>
      </span>,
      // Green when there is nothing to check and red when there is: the count
      // is the reason somebody reopens a posting they have already read.
      <span className={`rowtable-tag${resume.findings > 0 ? ' is-warn' : ' is-ok'}`} key="findings">
        {resume.findings > 0 ? t('generate.toCheck', { count: resume.findings }) : t('postings.clean')}
      </span>,
      <span className="rowtable-when" key="when">{resume.created_at}</span>,
    ],
  }));

  return (
    <RowTable
      columns={[
        t('postings.column.posting'),
        t('postings.column.state'),
        t('postings.column.checks'),
        t('postings.column.when'),
      ]}
      widths="minmax(90px, 1fr) auto auto"
      rows={rows}
      // Passed through as a string. It was `Number(id)`, which is what sent
      // somebody to `/generate/NaN` the moment résumé ids stopped being
      // integers. `RowTable` keys rows by `string | number` because other
      // tables use numbers; this one's are uuids.
      onOpen={(id) => onOpen(String(id))}
      empty={t('postings.noneMatch')}
    >
      <div className="rowtable-bar">
        <div className="rowtable-tabs" role="tablist" aria-label={t('generate.answered')}>
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`rowtable-tab${tab === key ? ' is-on' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {resumes.length >= SEARCHABLE_FROM && (
          <label className="rowtable-search">
            <SearchIcon />
            <input
              type="search"
              value={query}
              placeholder={t('postings.search')}
              aria-label={t('postings.search')}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        )}
      </div>
    </RowTable>
  );
}
