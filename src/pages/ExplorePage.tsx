import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DomainBadge, ImpactRing } from '../components/DomainBadge';
import { CATALOG_PAPERS, CATALOG_STATS } from '../data/catalog';
import { DOMAIN_LIST, OPENALEX_DISCIPLINES } from '../data/domains';
import type { Difficulty, DomainId, Paper, RouteState, SearchFilters } from '../types/paper';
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  const yearCounts = useMemo(() => {
    const map: Record<number, number> = {};
    for (const y of CATALOG_STATS.years) map[y] = 0;
    for (const p of CATALOG_PAPERS) {
      if (p.year in map) map[p.year]++;
    }
    return map;
  }, []);
  const maxYearCount = Math.max(...Object.values(yearCounts), 1);

  const toggleDomain = (d: DomainId) => {
    setFilters((prev) => ({
      ...prev,
      domains: prev.domains.includes(d) ? prev.domains.filter((x) => x !== d) : [...prev.domains, d],
    }));
  };

  const toggleLevel = (lvl: Difficulty) => {
    setFilters((prev) => ({
      ...prev,
      levels: prev.levels.includes(lvl) ? prev.levels.filter((x) => x !== lvl) : [...prev.levels, lvl],
    }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS(''));
    setRemotePage(1);
  };

  return (
    <main className="explore-page anim-enter">
      <div className="explore-search-banner">
        <div className="explore-search-row">
          <form
            className="explore-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              setRemotePage(1);
              onNavigate({ page: 'explore', query: filters.query.trim(), mode, discipline: filters.disciplineId });
            }}
          >
            <Search size={17} color="var(--muted)" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, query: e.target.value }));
                setRemotePage(1);
              }}
              placeholder="输入关键词、DOI 或 arXiv ID"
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
              >
                <X size={13} />
              </button>
            )}
            <button type="submit" className="btn-primary" style={{ minHeight: 'var(--control-sm)', padding: '0 var(--space-4)', fontSize: 'var(--text-sm)' }}>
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
              全学科全网
            </button>
            <button
              type="button"
              className={mode === 'local' ? 'is-active' : ''}
              onClick={() => setMode('local')}
            >
              精选精读 ({CATALOG_PAPERS.length})
            </button>
          </div>
        </div>

        <div className="explore-source-bar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-15)', alignItems: 'center' }}>
            <span>快捷词：</span>
            {POPULAR_QUERIES.slice(0, 6).map((q) => (
              <button
                key={q.label}
                type="button"
                className="lab-pill"
                onClick={() => {
                  setFilters((prev) => ({ ...prev, query: q.query }));
                  setRemotePage(1);
                }}
              >
                {q.label}
              </button>
            ))}
          </div>
          <span>
            {mode === 'openalex'
              ? translatedQuery
                ? `数据源：${remoteSourceName} · 自动映射词：${translatedQuery}`
                : `数据源：${remoteSourceName}（自动容灾 Crossref · DOAJ · Europe PMC）`
              : `精选跨学科精读 ${CATALOG_PAPERS.length} 篇`}
          </span>
        </div>
      </div>

      {/* Mobile Collapsible Filter Toggle */}
      <button
        type="button"
        className="btn-secondary mobile-filter-toggle"
        onClick={() => setMobileFiltersOpen((v) => !v)}
      >
        {mobileFiltersOpen ? '收起筛选条件' : '筛选条件'}
      </button>

      <div className="explore-layout">
        <aside className={`explore-sidebar ${mobileFiltersOpen ? 'is-open' : ''}`} aria-label="筛选条件">
          <div className="sidebar-head">
            <h3>筛选条件</h3>
            <button type="button" className="btn-ghost" onClick={resetFilters}>
              重置
            </button>
          </div>

          <div className="sidebar-section">
            <label className="facet-item" style={{ padding: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600, color: 'var(--ink)' }}>
                <input
                  type="checkbox"
                  checked={filters.openAccessOnly}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, openAccessOnly: e.target.checked }));
                    setRemotePage(1);
                  }}
                />
                仅看免费全文 (Open Access)
              </span>
            </label>
          </div>

          {mode === 'openalex' ? (
            <div className="sidebar-section">
              <div className="sidebar-section-title">学科分类</div>
              <div className="facet-list">
                {OPENALEX_DISCIPLINES.map((disc) => (
                  <button
                    key={disc.id}
                    type="button"
                    className={`disc-btn ${filters.disciplineId === disc.id ? 'is-active' : ''}`}
                    onClick={() => {
                      setFilters((prev) => ({ ...prev, disciplineId: disc.id }));
                      setRemotePage(1);
                    }}
                  >
                    {disc.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="sidebar-section">
              <div className="sidebar-section-title">细分领域</div>
              <div className="facet-list">
                {DOMAIN_LIST.map((d) => {
                  const count = CATALOG_PAPERS.filter((p) => p.category === d.id).length;
                  if (count === 0) return null;
                  return (
                    <div key={d.id} className="facet-item">
                      <label>
                        <input
                          type="checkbox"
                          checked={filters.domains.includes(d.id)}
                          onChange={() => toggleDomain(d.id)}
                        />
                        <span>{d.label}</span>
                      </label>
                      <span className="facet-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="sidebar-section">
            <div className="sidebar-section-title">发表年份</div>
            {mode === 'local' && (
              <div className="year-hist" aria-hidden="true">
                {CATALOG_STATS.years.map((y) => {
                  const cnt = yearCounts[y] || 0;
                  const inRange = y >= filters.yearFrom && y <= filters.yearTo;
                  return (
                    <button
                      key={y}
                      type="button"
                      className={`year-bar-btn ${inRange ? 'is-in-range' : ''}`}
                      title={`${y} 年：${cnt} 篇`}
                      onClick={() => setFilters((prev) => ({ ...prev, yearFrom: y, yearTo: y }))}
                    >
                      <div className="year-bar-fill" style={{ height: `${Math.max(12, (cnt / maxYearCount) * 100)}%` }} />
                    </button>
                  );
                })}
              </div>
            )}
            <div className="year-range-row">
              <select
                className="pl-select"
                value={filters.yearFrom}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, yearFrom: Number(e.target.value) }));
                  setRemotePage(1);
                }}
                aria-label="起始年份"
              >
                {[1940, 1980, 2000, 2010, 2015, 2018, 2020, 2022, 2024, 2025].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <span>—</span>
              <select
                className="pl-select"
                value={filters.yearTo}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, yearTo: Number(e.target.value) }));
                  setRemotePage(1);
                }}
                aria-label="结束年份"
              >
                {[2026, 2025, 2024, 2023, 2022, 2020, 2015, 2010, 2000].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'local' && (
            <div className="sidebar-section">
              <div className="sidebar-section-title">阅读难度</div>
              <div style={{ display: 'flex', gap: 'var(--space-15)' }}>
                {(['入门', '进阶', '深入'] as Difficulty[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className={`lab-pill ${filters.levels.includes(lvl) ? 'is-active' : ''}`}
                    onClick={() => toggleLevel(lvl)}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sidebar-section">
            <div className="sidebar-section-title">最低引用量</div>
            <select
              className="pl-select"
              value={filters.minCites}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, minCites: Number(e.target.value) }));
                setRemotePage(1);
              }}
            >
              <option value={0}>不限</option>
              <option value={100}>100 次以上</option>
              <option value={1000}>1,000 次以上</option>
              <option value={10000}>10,000 次以上</option>
            </select>
          </div>
        </aside>

        <section className="explore-results-col">
          <div className="explore-toolbar">
            <div className="explore-count">
              <h2>
                {filters.query
                  ? `“${filters.query}”`
                  : mode === 'openalex'
                    ? '高影响跨学科文献'
                    : '全部精选论文'}
              </h2>
              <span>
                {loadingRemote
                  ? '检索中…'
                  : mode === 'openalex'
                    ? `约 ${remoteTotal.toLocaleString()} 篇`
                    : `共 ${results.length} 篇`}
              </span>
            </div>

            <div className="explore-controls">
              <select
                className="pl-select"
                style={{ width: 132 }}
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
                {mode === 'local' && <option value="fastest">用时最短</option>}
              </select>

              <div className="view-toggle">
                <button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')}>
                  列表
                </button>
                <button type="button" className={view === 'grid' ? 'is-active' : ''} onClick={() => setView('grid')}>
                  网格
                </button>
              </div>
            </div>
          </div>

          {loadingRemote ? (
            <div className="empty-state">
              <Loader2 size={24} color="var(--brand)" className="spin" />
              <div className="empty-state-title">正在检索免费学术文献库…</div>
            </div>
          ) : remoteError ? (
            <div className="empty-state">
              <div style={{ fontWeight: 600, color: 'var(--accent-rose)' }}>在线检索暂不可用：{remoteError}</div>
              <button type="button" className="btn-secondary" onClick={() => setMode('local')}>
                切回精选精读库
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontWeight: 650 }}>未找到符合条件的论文</div>
              <button type="button" className="btn-secondary" onClick={resetFilters}>
                重置筛选条件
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
                          <span>{paper.venue}</span>
                          <span>· {paper.year}</span>
                          {paper.isOpenAccess && <span className="oa-tag">免费全文</span>}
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
                            <span className="paper-card-stat">{paper.readingMinutes} 分钟</span>
                          )}
                          {paper.doi && (
                            <span className="paper-card-stat" style={{ fontFamily: 'var(--font-mono)' }}>DOI</span>
                          )}
                        </div>

                        <div className="paper-card-actions">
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
                            {isSaved ? '已收藏' : '收藏'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {mode === 'openalex' && remoteTotalPages > 1 && (
                <nav className="pagination-bar" aria-label="检索结果分页">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={remotePage <= 1}
                    onClick={() => {
                      setRemotePage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    上一页
                  </button>
                  <span className="pagination-status">
                    第 {remotePage} / {remoteTotalPages} 页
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
                    下一页
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
