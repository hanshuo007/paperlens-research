import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChartNoAxesColumn,
  ChevronDown,
  LayoutGrid,
  List,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CitationPlates } from '../components/showcase/CitationPlates';
import { TOPICS, topicNames } from '../data/edition';
import { PublicationYears } from '../components/showcase/PublicationYears';
import { SavePaper } from '../components/SavePaper';
import { CATALOG_PAPERS } from '../data/catalog';
import { DOMAINS, OPENALEX_DISCIPLINES } from '../data/domains';
import { buildHash } from '../hooks/useHashRouter';
import type { DomainId, Paper, RouteState } from '../types/paper';
import {
  buildCuratedStarNodes,
  buildStarGraphEdges,
  filterAndSortPapers,
  scorePaperMatch,
  searchOpenAlex,
  type GlobalSearchResult,
} from '../utils/search';

interface ExplorePageProps {
  initialQuery: string;
  initialDiscipline?: string;
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
}

const PER_PAGE = 12;
const START_YEARS = [2025, 2024, 2020, 2015, 2010, 2000];
const CS_DOMAINS = new Set<DomainId>([
  'llm',
  'nlp',
  'cv',
  'multimodal',
  'generative',
  'ml',
  'rl',
  'graph',
  'systems',
]);
const annualPapers = CATALOG_PAPERS.filter((p) => Object.keys(p.history).length > 0);
const collections = { all: CATALOG_PAPERS, new: CATALOG_PAPERS.filter((p) => p.digest) };

interface Filters {
  query: string;
  disciplineId: string;
  online: boolean;
  view: 'list' | 'plates' | 'atlas';
  collection: 'all' | 'new';
  topic: string;
  yearTo: number;
  yearFrom: number;
  openAccessOnly: boolean;
  sortBy: 'recommended' | 'cites' | 'newest';
  page: number;
}

function defaultOnline(query: string) {
  return Boolean(query) && !CATALOG_PAPERS.some((p) => scorePaperMatch(p, query) > 0);
}

// Keep secondary filters on the same history entry as the query, including on reload.
function readFilters(query: string, discipline: string): Filters {
  const params = new URLSearchParams(window.location.hash.split('?')[1]);
  const year = Number(params.get('year'));
  const sort = params.get('sort');
  const page = Number(params.get('p'));
  const source = params.get('source');
  const view = params.get('view');
  const topic = params.get('topic') || '';
  const until = Number(params.get('until'));
  const isLocal = params.has('collection') || view || topic;
  return {
    query,
    disciplineId: OPENALEX_DISCIPLINES.some((item) => item.id === discipline) ? discipline : 'all',
    online: source ? source === 'online' : !isLocal && defaultOnline(query),
    view: view === 'plates' || view === 'atlas' ? view : 'list',
    collection: params.get('collection') === 'new' && view !== 'plates' ? 'new' : 'all',
    topic: topicNames.includes(topic) ? topic : '',
    yearFrom: START_YEARS.includes(year) || (year >= 1900 && year <= 2020 && year % 10 === 0) ? year : 1900,
    yearTo: until >= 1909 && until <= 2029 && until % 10 === 9 && until >= year ? until : 9999,
    openAccessOnly: params.get('oa') === '1',
    sortBy: sort === 'newest' || sort === 'cites' ? sort : 'recommended',
    page: Number.isInteger(page) && page > 0 && page <= 100 ? page : 1,
  };
}

function indexHash({
  query,
  disciplineId,
  yearFrom,
  sortBy,
  openAccessOnly,
  page,
  online,
  view,
  topic,
  yearTo,
  collection,
}: Filters) {
  const [path, search] = buildHash({ page: 'explore', query, discipline: disciplineId }).split('?');
  const params = new URLSearchParams(search);
  if (online) params.set('source', 'online');
  else {
    if (query) params.set('source', 'catalog');
    if (view !== 'list') params.set('view', view);
    if (collection === 'new' && view !== 'plates') params.set('collection', collection);
    if (topic) params.set('topic', topic);
    if (yearTo < 9999) params.set('until', String(yearTo));
  }
  if (yearFrom > 1900 && (!online || (START_YEARS.includes(yearFrom) && yearTo === 9999)))
    params.set('year', String(yearFrom));
  if (openAccessOnly) params.set('oa', '1');
  if (sortBy !== 'recommended') params.set('sort', sortBy);
  if (page > 1) params.set('p', String(page));
  return params.size ? `${path}?${params}` : path;
}

function matchesDiscipline(paper: Paper, id: string) {
  return id === 'all' || (id === 'cs' ? CS_DOMAINS.has(paper.category) : paper.category === id);
}

function useOnlineSearch({ online, query, disciplineId, yearFrom, openAccessOnly, sortBy, page }: Filters) {
  const [result, setResult] = useState<GlobalSearchResult | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setResult(null);
    setFailed(false);
    if (!online) return;
    const controller = new AbortController();
    const { signal } = controller;
    // Batch quick filter changes and skip the extra development StrictMode mount.
    let deadline: number;
    const start = window.setTimeout(async () => {
      deadline = window.setTimeout(() => {
        controller.abort();
        setFailed(true);
      }, 15000);
      try {
        const response = await searchOpenAlex({
          query,
          disciplineId,
          yearFrom,
          openAccessOnly,
          sortBy,
          page,
          perPage: PER_PAGE,
          signal,
        });
        if (signal.aborted) return;
        if (response.sourceName.includes('在线源暂缓')) {
          setFailed(true);
          return;
        }
        setResult(response);
      } catch {
        if (!signal.aborted) setFailed(true);
      } finally {
        window.clearTimeout(deadline);
      }
    }, 150);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(deadline);
      controller.abort();
    };
  }, [online, query, disciplineId, yearFrom, openAccessOnly, sortBy, page, attempt]);

  return {
    result,
    loading: online && !failed && !result,
    failed: online && failed,
    retry: () => setAttempt((n) => n + 1),
  };
}

// Preview the same relationships as the reader, entirely from the local index.
export function GraphPreview({ paper }: { paper: Paper }) {
  const neighbors = buildCuratedStarNodes(paper).slice(0, 10);
  if (neighbors.length === 0) return null;
  const edges = buildStarGraphEdges(paper, neighbors);
  const points = new Map([[paper.id, { x: 80, y: 44, r: 7 }]]);
  neighbors.forEach((node, i) => {
    // A golden-angle spiral gives the strongest neighbors the center.
    const angle = paper.year + i * Math.PI * (3 - Math.sqrt(5));
    const scale = 0.28 + 0.72 * Math.sqrt((i + 1) / neighbors.length);
    points.set(node.id, {
      x: 80 + Math.cos(angle) * 70 * scale,
      y: 44 + Math.sin(angle) * 36 * scale,
      r: 1.5 + Math.log10(node.paper.cites + 1) * 0.7,
    });
  });
  return (
    <svg className="index-preview" viewBox="0 0 160 88" aria-hidden="true">
      {edges.map(({ source, target, kind }) => {
        const a = points.get(source)!;
        const b = points.get(target)!;
        return (
          <line
            key={`${source}-${target}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="currentColor"
            strokeOpacity={kind === 'origin' ? 0.65 : 0.4}
          />
        );
      })}
      {Array.from(points, ([id, { x, y, r }]) => (
        <circle
          key={id}
          cx={x}
          cy={y}
          r={r}
          fill={id === paper.id ? 'currentColor' : 'var(--bg)'}
          stroke={id === paper.id ? 'var(--bg)' : 'currentColor'}
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

interface PaperEntryProps {
  paper: Paper;
  number?: number;
  onRemove?: () => void;
}

export const PaperEntry = memo(function PaperEntry({ paper, number, onRemove }: PaperEntryProps) {
  const venue = paper.venue.replace(new RegExp(` ${paper.year}$`), '');
  const documentUrl = paper.pdfUrl || (paper.digest && paper.absUrl);
  const fullText = documentUrl && /^https?:\/\//i.test(documentUrl) ? documentUrl : null;
  return (
    <article className={'index-entry' + (paper.digest ? ' has-digest' : '')}>
      <div className="index-entry-meta">
        <span className="index-number">{number ? String(number).padStart(2, '0') : '精选'}</span>
        <span className="index-year">{paper.year}</span>
        <span className="index-venue" title={venue}>
          {venue}
        </span>
        {paper.source === 'curated' && <span>{DOMAINS[paper.category].label}</span>}
        {paper.isOpenAccess && <span className="index-oa">开放获取</span>}
      </div>
      <div className="index-entry-body">
        <h2>
          <a
            href={buildHash({ page: 'paper', id: paper.id })}
            aria-label={'打开星图 ' + (paper.digest ? paper.digest.titleZh + ' · ' : '') + paper.title}
            aria-keyshortcuts="ArrowUp ArrowDown"
          >
            {paper.digest?.titleZh || paper.title}
          </a>
        </h2>
        {paper.digest && <p className="index-original-title">{paper.title}</p>}
        <p className="index-byline" title={paper.authors.join(', ')}>
          {paper.authors.slice(0, 4).join(', ')}
          {paper.authors.length > 4 && ' 等'}
        </p>
        {paper.brief && !paper.brief.includes('公共学术索引，发表于') && (
          <p className="index-abstract">{paper.brief}</p>
        )}
      </div>
      <div className="index-entry-foot">
        <span title={paper.digest ? 'Crossref 累计被引' : undefined}>
          被引 <strong>{paper.cites.toLocaleString()}</strong>
        </span>
        <a href={buildHash({ page: 'paper', id: paper.id, read: true })}>
          <BookOpen size={14} aria-hidden="true" />{' '}
          {paper.digest ? '导读' : paper.source === 'curated' ? '精读' : '摘要'}
        </a>
        {fullText && (
          <a className="index-original" href={fullText} target="_blank" rel="noreferrer">
            {/\.pdf\b|arxiv\.org\/pdf|\?pdf=/i.test(fullText) ? 'PDF' : paper.digest ? 'DOI' : '原文'}{' '}
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        )}
        <SavePaper paper={paper} onRemove={onRemove} />
      </div>
      <div className="index-graph" aria-hidden="true">
        {paper.source === 'curated' && <GraphPreview paper={paper} />}
        <span>
          打开星图 <ArrowRight size={15} />
        </span>
      </div>
    </article>
  );
});

export function ExplorePage({ initialQuery, initialDiscipline = 'all' }: ExplorePageProps) {
  const filters = readFilters(initialQuery.trim(), initialDiscipline);
  const { query, online, yearFrom, openAccessOnly, sortBy, disciplineId, page } = filters;
  const href = (update: Partial<Filters>) => indexHash({ ...filters, page: 1, ...update });
  const { view, topic, yearTo, collection } = filters;
  const gallery = !online && view !== 'list';
  const annual = view === 'plates' && !online;
  const [draft, setDraft] = useState(query);
  // Store the exact scroll offset on the index entry, never on the paper itself.
  // Back/forward navigation restores the reader's place in long pages of plates.
  const hash = location.hash;
  useLayoutEffect(() => {
    const y = history.state?.catalogScroll;
    if (!y || online) return;
    const frame = requestAnimationFrame(() => {
      if (location.hash === hash) window.scrollTo({ top: y, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash, online]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setDraft(query), [query]);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.matches('input, textarea, select, [contenteditable]')
      )
        return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  const local = useMemo(() => {
    const source = annual ? annualPapers : collections[collection];
    const scoped = topic ? source.filter((p) => TOPICS[topic].includes(p.id)) : source;
    const ranked = filterAndSortPapers(scoped, {
      query,
      disciplineId: 'all',
      domains: [],
      levels: [],
      minCites: 0,
      hasCode: false,
      yearFrom: 1900,
      yearTo: 9999,
      openAccessOnly,
      sortBy,
    });
    if (query || sortBy !== 'recommended' || annual) return ranked;
    if (topic) return ranked.sort((a, b) => a.year - b.year);
    // Interleave fields so historically high citation volumes in one field
    // don't push the other subjects off the first pages.
    // Alternate original long reads and new essays before balancing disciplines.
    const original = ranked.filter((p) => !p.digest);
    const latest = ranked.filter((p) => p.digest);
    const interleaved = Array.from({ length: Math.max(original.length, latest.length) }, (_, i) => [
      original[i],
      latest[i],
    ])
      .flat()
      .filter(Boolean);
    const ranks = new Map<string, number>();
    return interleaved
      .map((paper) => {
        const subject = CS_DOMAINS.has(paper.category) ? 'cs' : paper.category;
        const rank = ranks.get(subject) ?? 0;
        ranks.set(subject, rank + 1);
        return { paper, rank };
      })
      .sort((a, b) => a.rank - b.rank)
      .map((x) => x.paper);
  }, [query, openAccessOnly, sortBy, annual, collection, topic]);
  const byYear = local.filter((p) => p.year >= yearFrom && p.year <= yearTo);
  const decadeSource = local.filter((p) => matchesDiscipline(p, disciplineId));
  const selected = byYear.filter((paper) => matchesDiscipline(paper, disciplineId));
  const { result, loading, failed, retry } = useOnlineSearch(filters);
  const fromCatalog = !online || failed;
  const totalPages = fromCatalog
    ? Math.max(1, Math.ceil(selected.length / PER_PAGE))
    : result?.totalPages || 1;
  const currentPage = Math.min(page, totalPages);
  const offset = (currentPage - 1) * PER_PAGE;
  // Curated matches are prepended by the provider and don't count toward its pagination.
  const preview =
    loading && page === 1 && query
      ? selected.slice(0, 2)
      : online && !failed && sortBy === 'recommended'
        ? result?.papers.filter((p) => p.source === 'curated' && selected.includes(p)) || []
        : [];
  const papers = fromCatalog
    ? selected.slice(offset, offset + PER_PAGE)
    : result?.papers.filter(
        (p) => p.source !== 'curated' && p.year >= yearFrom && (!openAccessOnly || p.isOpenAccess)
      ) || [];
  const filtered =
    Boolean(topic) ||
    yearTo < 9999 ||
    disciplineId !== 'all' ||
    yearFrom > 1900 ||
    openAccessOnly ||
    sortBy !== 'recommended';
  const reset = href({
    disciplineId: 'all',
    sortBy: 'recommended',
    yearFrom: 1900,
    yearTo: 9999,
    topic: '',
    openAccessOnly: false,
  });

  const submit = (text: string) => {
    const term = text.trim();
    setDraft(term);
    const target = href({ query: term, online: online && !!term });
    if (target === window.location.hash && online && !loading) retry();
    else window.location.hash = target;
  };

  const moveBetweenPapers = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.nativeEvent.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey)
      return;
    const across = gallery && (event.key === 'ArrowLeft' || event.key === 'ArrowRight');
    if (!across && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = Array.from(
      event.currentTarget.querySelectorAll<HTMLAnchorElement>('.index-entry h2 a, .folio h2 a')
    );
    const position = links.indexOf(event.target as HTMLAnchorElement);
    if (position < 0 && (event.target !== input.current || draft !== query || event.key !== 'ArrowDown'))
      return;
    if (!links.length) return;
    event.preventDefault();
    const grid = links[0].closest('.folio-grid');
    const step = grid && !across ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
    if (position < 0) links[0].focus();
    else if (event.key === 'ArrowUp' && position < step) input.current?.focus();
    else links[position + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? step : -step)]?.focus();
  };

  return (
    <main className="explore-page anim-enter" onKeyDown={moveBetweenPapers}>
      <header className={online ? 'index-header' : 'index-header with-views'}>
        <div className="index-title">
          <h1>文献目录</h1>
          {filtered && (
            <a aria-label="重置筛选" href={reset}>
              重置
            </a>
          )}
        </div>
        <form
          className="index-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            submit(draft);
          }}
        >
          <Search size={19} aria-hidden="true" />
          <input
            ref={input}
            type="search"
            aria-label="检索论文"
            aria-keyshortcuts="/ ArrowDown"
            placeholder="标题、作者、年份或 DOI"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          {draft ? (
            <button
              type="button"
              className="index-clear"
              aria-label="清空检索"
              onClick={() => {
                submit('');
                input.current?.focus();
              }}
            >
              <X size={17} aria-hidden="true" />
            </button>
          ) : (
            <kbd className="kbd" aria-hidden="true">
              /
            </kbd>
          )}
          <button type="submit" className="btn-primary">
            检索 <ArrowRight size={16} aria-hidden="true" />
          </button>
        </form>
        {!online && (
          <nav className="index-views" aria-label="目录视图">
            <a
              href={href({ view: 'list', page: annual ? 1 : currentPage })}
              aria-current={!gallery ? 'true' : undefined}
            >
              <List size={16} /> 列表
            </a>
            <a
              href={href({ view: 'atlas', page: annual ? 1 : currentPage })}
              aria-current={view === 'atlas' ? 'true' : undefined}
            >
              <LayoutGrid size={15} /> 图版
            </a>
            <a
              href={href({ view: 'plates', collection: 'all', topic: '' })}
              aria-current={annual ? 'true' : undefined}
              title="仅显示收录年度被引数据的文献"
            >
              <ChartNoAxesColumn size={16} /> 年轮
            </a>
          </nav>
        )}
      </header>

      <aside className="index-subjects">
        <div className="index-subjects-title">
          <h2>学科分类</h2>
          {filtered && <a href={reset}>重置筛选</a>}
        </div>
        <nav aria-label="学科筛选">
          {OPENALEX_DISCIPLINES.map(({ id, label }) => (
            <a
              key={id}
              href={href({ disciplineId: id })}
              aria-current={id === disciplineId ? 'true' : undefined}
            >
              {label}
              {!online && <span>{byYear.filter((paper) => matchesDiscipline(paper, id)).length}</span>}
            </a>
          ))}
        </nav>
      </aside>

      <section
        className="index-results"
        aria-label="文献列表"
        onClickCapture={(event) => {
          if (!online && (event.target as Element).closest('a[href^="#/paper/"]')) {
            history.replaceState({ ...history.state, catalogScroll: window.scrollY }, '');
          }
        }}
      >
        <div className="index-toolbar">
          <nav className="index-sources" aria-label="文献来源">
            <a
              href={href({ online: false, query: draft.trim(), collection: 'all', topic: '' })}
              aria-current={!online && collection === 'all' ? 'true' : undefined}
            >
              {annual ? '含年轮' : '精选'} {collection === 'all' && !online && <span>{selected.length}</span>}
            </a>
            <a
              href={href({
                online: false,
                query: draft.trim(),
                collection: 'new',
                topic: '',
                view: annual ? 'atlas' : view,
              })}
              aria-current={!online && collection === 'new' ? 'true' : undefined}
            >
              新收录 {collection === 'new' && <span>{selected.length}</span>}
            </a>
            <a href={href({ online: true, query: draft.trim() })} aria-current={online ? 'true' : undefined}>
              在线检索
            </a>
          </nav>
          <label className="index-open">
            <input
              type="checkbox"
              checked={openAccessOnly}
              onChange={(event) => {
                window.location.hash = href({ openAccessOnly: event.target.checked });
              }}
            />
            仅开放获取
          </label>
          <div className="index-options">
            <label className="index-subject-select">
              <select
                value={disciplineId}
                aria-label="学科筛选"
                onChange={(event) => {
                  window.location.hash = href({ disciplineId: event.target.value });
                }}
              >
                {OPENALEX_DISCIPLINES.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
            {online ? (
              <label>
                <select
                  value={yearFrom}
                  aria-label="起始年份"
                  onChange={(event) => {
                    window.location.hash = href({ yearFrom: Number(event.target.value) });
                  }}
                >
                  <option value={1900}>不限年份</option>
                  {START_YEARS.map((year) => (
                    <option value={year} key={year}>
                      {year} 年起
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
            ) : (
              <label className="index-topic">
                <select
                  aria-label="对读专题"
                  value={topic}
                  onChange={(e) => {
                    window.location.hash = href({
                      topic: e.target.value,
                      disciplineId: 'all',
                      yearFrom: 1900,
                      yearTo: 9999,
                      collection: 'all',
                      view: annual ? 'atlas' : view,
                    });
                  }}
                >
                  <option value="">全部专题</option>
                  {topicNames.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
            )}
            <label>
              <select
                value={sortBy}
                aria-label="排序方式"
                onChange={(event) => {
                  window.location.hash = href({ sortBy: event.target.value as Filters['sortBy'] });
                }}
              >
                <option value="recommended">{query ? '相关度' : topic ? '发表先后' : '推荐顺序'}</option>
                <option value="cites">引用最多</option>
                <option value="newest">最新发表</option>
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
          </div>
        </div>

        {topic && (
          <div className="topic-heading">
            <h2>{topic}</h2>
            <a aria-label="移除专题" href={href({ topic: '' })}>
              <X size={16} />
            </a>
          </div>
        )}
        {!online && !gallery && (
          <PublicationYears
            from={yearFrom}
            to={yearTo}
            papers={decadeSource}
            onChange={(yearFrom, yearTo) => {
              window.location.hash = href({ yearFrom, yearTo });
            }}
          />
        )}
        {gallery && (yearFrom > 1900 || yearTo < 9999) && (
          <a className="index-notice" href={href({ yearFrom: 1900, yearTo: 9999 })}>
            {yearFrom} – {yearTo === 9999 ? '至今' : yearTo}　清除年代筛选 <X size={14} />
          </a>
        )}
        {failed && (
          <div className="index-notice" role="status">
            {selected.length ? '在线索引暂时不可用，以下为匹配的精选文献。' : '在线索引暂时不可用。'}
            <button className="btn-ghost" onClick={retry}>
              重新检索
            </button>
          </div>
        )}
        {online && result && !failed && (
          <div className="index-notice" role="status">
            {result.sourceName} · 约 {result.totalCount.toLocaleString()} 条
            {result.translatedQuery && ` · ${result.translatedQuery}`}
          </div>
        )}

        {preview.map((paper) => (
          <PaperEntry key={paper.id} paper={paper} />
        ))}
        {loading ? (
          <div className="empty-state" role="status">
            <Loader2 size={22} className="spin" aria-hidden="true" /> 正在检索…
          </div>
        ) : gallery && papers.length ? (
          <CitationPlates papers={papers} offset={offset} atlas={view === 'atlas'} />
        ) : papers.length || preview.length ? (
          papers.map((paper, i) => <PaperEntry key={paper.id} paper={paper} number={offset + i + 1} />)
        ) : (
          <div className="empty-state" role="status">
            <h2 className="empty-state-title">
              {annual
                ? '当前筛选下没有收录逐年被引数据的文献'
                : fromCatalog
                  ? '精选目录中没有匹配的文献'
                  : '当前页没有匹配的文献'}
            </h2>
            {annual && (
              <a className="btn-secondary" href={href({ view: 'atlas' })}>
                查看关联图版
              </a>
            )}
            {!online && (
              <a className="btn-primary" href={href({ online: true })}>
                在线检索 <ArrowRight size={16} />
              </a>
            )}
            {filtered ? (
              <a className="btn-secondary" href={reset}>
                重置筛选
              </a>
            ) : (
              <a className="btn-secondary" href="#/explore">
                浏览全部文献
              </a>
            )}
          </div>
        )}
        {totalPages > 1 && (
          <nav className="index-pagination" aria-label="分页">
            <a
              href={currentPage > 1 ? href({ page: currentPage - 1 }) : undefined}
              aria-disabled={currentPage === 1}
            >
              ← 上一页
            </a>
            <label className="index-jump">
              <select
                aria-label="跳到指定页"
                value={currentPage}
                onChange={(event) => {
                  window.location.hash = href({ page: Number(event.target.value) });
                }}
              >
                {Array.from({ length: Math.min(100, totalPages) }, (_, i) => (
                  <option key={i} value={i + 1}>
                    第 {i + 1} 页
                  </option>
                ))}
              </select>
              <span> / {totalPages}</span>
            </label>
            <a
              href={currentPage < totalPages ? href({ page: currentPage + 1 }) : undefined}
              aria-disabled={currentPage === totalPages}
            >
              下一页 →
            </a>
          </nav>
        )}
      </section>
    </main>
  );
}
