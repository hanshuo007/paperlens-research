import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DomainBadge, ImpactRing } from '../components/DomainBadge';
import { CATALOG_PAPERS } from '../data/catalog';
import { DOMAIN_LIST, OPENALEX_DISCIPLINES } from '../data/domains';
import type { DomainId, Paper, RouteState, SearchFilters } from '../types/paper';
import { filterAndSortPapers, POPULAR_QUERIES, searchOpenAlex } from '../utils/search';

interface ExplorePageProps {
  initialQuery: string;
  initialMode: 'local' | 'openalex';
  initialTag?: string;
  initialDiscipline?: string;
  theme: 'light' | 'dark';
  savedIds: string[];
  compareIds: string[];
  onNavigate: (route: RouteState) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
}

const DEFAULT_FILTERS = (q = '', discipline = 'all'): SearchFilters => ({
  query: q,
  domains: [],
  disciplineId: discipline,
  yearFrom: 1940,
  yearTo: 2026,
  levels: [],
  minCites: 0,
  hasCode: false,
  openAccessOnly: false,
  sortBy: 'recommended',
});

export function ExplorePage({
  initialQuery,
  initialMode,
  initialTag,
  initialDiscipline = 'all',
  theme,
  savedIds,
  compareIds,
  onNavigate,
  onToggleSave,
  onToggleCompare,
}: ExplorePageProps) {
  const [mode, setMode] = useState<'local' | 'openalex'>(initialMode);
  const [filters, setFilters] = useState<SearchFilters>(() =>
    DEFAULT_FILTERS(initialQuery || initialTag || '', initialDiscipline)
  );
  const [view, setView] = useState<'list' | 'grid'>('list');

  const [remotePapers, setRemotePapers] = useState<Paper[]>([]);
  const [remoteTotal, setRemoteTotal] = useState(0);
  const [remotePage, setRemotePage] = useState(1);
  const [remoteTotalPages, setRemoteTotalPages] = useState(1);
  const [remoteSourceName, setRemoteSourceName] = useState('Crossref');
  const [translatedQuery, setTranslatedQuery] = useState<string | undefined>(undefined);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setFilters((prev) => ({
      ...prev,
      query: initialQuery || initialTag || '',
      disciplineId: initialDiscipline || 'all',
    }));
    setRemotePage(1);
  }, [initialQuery, initialMode, initialTag, initialDiscipline]);

  useEffect(() => {
    if (mode !== 'openalex') {
      setRemoteError(null);
      return;
    }
    const ctrl = new AbortController();
    setLoadingRemote(true);
    setRemoteError(null);
    const sortMode =
      filters.sortBy === 'cites' || filters.sortBy === 'cites2026' || filters.sortBy === 'impact'
        ? 'cites'
        : filters.sortBy === 'newest'
          ? 'newest'
          : 'recommended';

    searchOpenAlex({
      query: filters.query,
      disciplineId: filters.disciplineId,
      yearFrom: filters.yearFrom,
      yearTo: filters.yearTo,
      openAccessOnly: filters.openAccessOnly,
      minCites: filters.minCites,
      sortBy: sortMode,
      page: remotePage,
      perPage: 12,
      signal: ctrl.signal,
    })
      .then((res) => {
        setRemotePapers(res.papers);
        setRemoteTotal(res.totalCount);
        setRemoteTotalPages(res.totalPages);
        setRemoteSourceName(res.sourceName);
        setTranslatedQuery(res.translatedQuery);
        setLoadingRemote(false);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setRemoteError(err instanceof Error ? err.message : '在线检索暂时不可用');
        setLoadingRemote(false);
      });
    return () => ctrl.abort();
  }, [
    mode,
    filters.query,
    filters.disciplineId,
    filters.yearFrom,
    filters.yearTo,
    filters.openAccessOnly,
    filters.minCites,
    filters.sortBy,
    remotePage,
  ]);

  const results = useMemo(() => {
    if (mode === 'openalex') return remotePapers;
    return filterAndSortPapers(CATALOG_PAPERS, filters);
  }, [mode, remotePapers, filters]);

  const toggleDomain = (d: DomainId) => {
    setFilters((prev) => ({
      ...prev,
      domains: prev.domains.includes(d) ? prev.domains.filter((x) => x !== d) : [...prev.domains, d],
    }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS(''));
    setRemotePage(1);
  };

  return (
    <main className="explore-page anim-enter">
      {/* Row 1: Unified Search Bar + Segmented Source Switch */}
      <header className="explore-header">
        <div className="explore-search-row">
          <form
            className="explore-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              setRemotePage(1);
              onNavigate({ page: 'explore', query: filters.query.trim(), mode, discipline: filters.disciplineId });
            }}
          >
            <Search size={16} className="explore-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, query: e.target.value }));
                setRemotePage(1);
              }}
              placeholder="搜索论文标题、关键词、DOI 或 arXiv 编号…"
              aria-label="搜索论文"
            />
            {filters.query && (
              <button
                type="button"
                className="home-clear-btn"
                onClick={() => {
                  setFilters((prev) => ({ ...prev, query: '' }));
                  setRemotePage(1);
                }}
                aria-label="清空"
              >
                <X size={15} />
              </button>
            )}
            <button type="submit" className="btn-primary">
              检索
            </button>
          </form>

          <div className="source-switch" role="tablist">
            <button
              type="button"
              className={mode === 'openalex' ? 'is-active' : ''}
              onClick={() => {
                setMode('openalex');
                setRemotePage(1);
              }}
            >
              全学科免费库
            </button>
            <button
              type="button"
              className={mode === 'local' ? 'is-active' : ''}
              onClick={() => setMode('local')}
            >
              典藏精读 ({CATALOG_PAPERS.length})
            </button>
          </div>
        </div>

        {/* Row 2: Horizontal Discipline / Domain Pill Strip */}
        <div className="explore-ribbon-scroll" aria-label="学科筛选">
          {mode === 'openalex' ? (
            OPENALEX_DISCIPLINES.map((disc) => (
              <button
                key={disc.id}
                type="button"
                className={`ribbon-pill ${filters.disciplineId === disc.id ? 'is-active' : ''}`}
                onClick={() => {
                  setFilters((prev) => ({ ...prev, disciplineId: disc.id }));
                  setRemotePage(1);
                }}
              >
                {disc.label}
              </button>
            ))
          ) : (
            <>
              <button
                type="button"
                className={`ribbon-pill ${filters.domains.length === 0 ? 'is-active' : ''}`}
                onClick={() => setFilters((prev) => ({ ...prev, domains: [] }))}
              >
                全部领域
              </button>
              {DOMAIN_LIST.filter((d) => CATALOG_PAPERS.some((p) => p.category === d.id)).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`ribbon-pill ${filters.domains.includes(d.id) ? 'is-active' : ''}`}
                  onClick={() => toggleDomain(d.id)}
                >
                  {d.label}
                </button>
              ))}
            </>
          )}
        </div>

        {/* Row 3: Quick Hot Queries + Inline Filter Toolbar */}
        <div className="explore-toolbar">
          <div className="explore-count">
            <h2>
              {filters.query
                ? `“${filters.query}”`
                : mode === 'openalex'
                  ? '全学科开放文献流'
                  : '典藏交互精读'}
            </h2>
            <span className="explore-meta-sub">
              {loadingRemote
                ? '正在检索…'
                : mode === 'openalex'
                  ? `约 ${remoteTotal.toLocaleString()} 条 · ${translatedQuery ? `${remoteSourceName} (${translatedQuery})` : remoteSourceName}`
                  : `共 ${results.length} 篇`}
            </span>
          </div>

          <div className="explore-controls">
            <button
              type="button"
              className={`inline-toggle-pill ${filters.openAccessOnly ? 'is-active' : ''}`}
              onClick={() => {
                setFilters((prev) => ({ ...prev, openAccessOnly: !prev.openAccessOnly }));
                setRemotePage(1);
              }}
            >
              仅 OA 免费全文
            </button>

            <select
              className="pl-select"
              value={filters.yearFrom}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, yearFrom: Number(e.target.value) }));
                setRemotePage(1);
              }}
              aria-label="起始年份"
            >
              <option value={1940}>不限年份</option>
              <option value={2024}>2024+</option>
              <option value={2020}>2020+</option>
              <option value={2015}>2015+</option>
              <option value={2010}>2010+</option>
              <option value={2000}>2000+</option>
            </select>

            <select
              className="pl-select"
              value={filters.minCites}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, minCites: Number(e.target.value) }));
                setRemotePage(1);
              }}
              aria-label="最低引用"
            >
              <option value={0}>不限引用</option>
              <option value={100}>100+ 引</option>
              <option value={1000}>1,000+ 引</option>
              <option value={10000}>10,000+ 引</option>
            </select>

            <select
              className="pl-select"
              value={filters.sortBy}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, sortBy: e.target.value as SearchFilters['sortBy'] }));
                setRemotePage(1);
              }}
              aria-label="排序方式"
            >
              <option value="recommended">{mode === 'openalex' ? '相关度' : '综合推荐'}</option>
              <option value="cites">引用最多</option>
              <option value="newest">最新发表</option>
              {mode === 'local' && <option value="impact">影响力最高</option>}
            </select>

            <div className="view-toggle">
              <button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')}>
                列表
              </button>
              <button type="button" className={view === 'grid' ? 'is-active' : ''} onClick={() => setView('grid')}>
                双栏
              </button>
            </div>
          </div>
        </div>

        {!filters.query && (
          <div className="explore-chips">
            <span className="explore-chips-label">推荐检索：</span>
            {POPULAR_QUERIES.slice(0, 6).map((q) => (
              <button
                key={q.label}
                type="button"
                className="explore-chip"
                onClick={() => {
                  setFilters((prev) => ({ ...prev, query: q.query }));
                  setRemotePage(1);
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Editorial Results Stream */}
      <section className="explore-results-col">
        {loadingRemote ? (
          <div className="empty-state">
            <Loader2 size={20} color="var(--brand)" className="spin" />
            <div className="empty-state-title">正在检索免费学术索引…</div>
          </div>
        ) : remoteError ? (
          <div className="empty-state">
            <div className="empty-state-title">检索源暂时无响应</div>
            <p className="empty-state-desc">{remoteError}</p>
            <button type="button" className="btn-secondary" onClick={() => setMode('local')}>
              切回典藏精读库
            </button>
          </div>
        ) : results.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">未找到符合条件的文献</div>
            <button type="button" className="btn-secondary" onClick={resetFilters}>
              重置筛选
            </button>
          </div>
        ) : (
          <>
            <div className={view === 'grid' ? 'papers-grid' : 'papers-list'}>
              {results.map((paper) => {
                const isSaved = savedIds.includes(paper.id);
                const isCompared = compareIds.includes(paper.id);
                return (
                  <article
                    key={paper.id}
                    className="paper-card"
                    onClick={() => onNavigate({ page: 'paper', id: paper.id })}
                  >
                    <div className="paper-card-top">
                      <div className="paper-card-meta-left">
                        <DomainBadge domain={paper.category} theme={theme} />
                        <span>{paper.venue} · {paper.year}</span>
                        {paper.isOpenAccess && <span className="oa-tag">OA 免费全文</span>}
                      </div>
                    </div>

                    <div className="paper-card-body">
                      <div className="paper-card-main">
                        <h3 className="paper-card-title">{paper.title}</h3>
                        <p className="paper-card-authors">{paper.authors.slice(0, 5).join(', ')}</p>
                        <p className="paper-card-brief">{paper.brief}</p>
                      </div>
                      <ImpactRing score={paper.impactScore} />
                    </div>

                    <div className="paper-card-foot" onClick={(e) => e.stopPropagation()}>
                      <div className="paper-card-stats">
                        <span className="paper-card-stat">引用 <strong>{paper.cites.toLocaleString()}</strong></span>
                        {paper.source === 'curated' && (
                          <span className="paper-card-stat">精读 {paper.readingMinutes} min</span>
                        )}
                      </div>

                      <div className="paper-card-actions">
                        <button
                          type="button"
                          className="card-action-btn is-graph"
                          onClick={() => onNavigate({ page: 'paper', id: paper.id })}
                        >
                          打开星图 →
                        </button>
                        {paper.pdfUrl && (
                          <a href={paper.pdfUrl} target="_blank" rel="noreferrer" className="card-action-btn">
                            PDF ↗
                          </a>
                        )}
                        <button
                          type="button"
                          className={`card-action-btn ${isCompared ? 'is-active' : ''}`}
                          onClick={() => onToggleCompare(paper.id)}
                        >
                          {isCompared ? '已选' : '对比'}
                        </button>
                        <button
                          type="button"
                          className={`card-action-btn ${isSaved ? 'is-active' : ''}`}
                          onClick={() => onToggleSave(paper.id)}
                        >
                          {isSaved ? '已藏' : '收藏'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {mode === 'openalex' && remoteTotalPages > 1 && (
              <nav className="pagination-bar" aria-label="分页">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={remotePage <= 1}
                  onClick={() => {
                    setRemotePage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  ← 上一页
                </button>
                <span className="pagination-status">
                  {remotePage} / {remoteTotalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={remotePage >= remoteTotalPages}
                  onClick={() => {
                    setRemotePage((p) => Math.min(remoteTotalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  下一页 →
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  );
}
