import {
  Bookmark,
  BookOpen,
  Clock,
  Filter,
  Globe,
  Grid2x2,
  List,
  Loader2,
  RotateCcw,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DomainBadge, ImpactRing } from '../components/DomainBadge';
import { CATALOG_PAPERS, CATALOG_STATS } from '../data/catalog';
import { DOMAIN_LIST } from '../data/domains';
import type { Difficulty, DomainId, Paper, RouteState, SearchFilters } from '../types/paper';
import { filterAndSortPapers, POPULAR_QUERIES, searchOpenAlex } from '../utils/search';

interface ExplorePageProps {
  initialQuery: string;
  initialMode: 'local' | 'openalex';
  initialTag?: string;
  theme: 'light' | 'dark';
  savedIds: string[];
  compareIds: string[];
  onNavigate: (route: RouteState) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
}

const DEFAULT_FILTERS = (q = ''): SearchFilters => ({
  query: q,
  domains: [],
  yearFrom: 2014,
  yearTo: 2026,
  levels: [],
  minCites: 0,
  hasCode: false,
  sortBy: 'recommended',
});

export function ExplorePage({
  initialQuery,
  initialMode,
  initialTag,
  theme,
  savedIds,
  compareIds,
  onNavigate,
  onToggleSave,
  onToggleCompare,
}: ExplorePageProps) {
  const [mode, setMode] = useState<'local' | 'openalex'>(initialMode);
  const [filters, setFilters] = useState<SearchFilters>(() => DEFAULT_FILTERS(initialQuery || initialTag || ''));
  const [view, setView] = useState<'list' | 'grid'>('list');

  const [remotePapers, setRemotePapers] = useState<Paper[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setFilters((prev) => ({ ...prev, query: initialQuery || initialTag || '' }));
  }, [initialQuery, initialMode, initialTag]);

  useEffect(() => {
    if (mode !== 'openalex' || !filters.query.trim()) {
      setRemotePapers([]);
      setRemoteError(null);
      return;
    }
    const ctrl = new AbortController();
    setLoadingRemote(true);
    setRemoteError(null);
    searchOpenAlex(filters.query, ctrl.signal)
      .then((res) => {
        setRemotePapers(res);
        setLoadingRemote(false);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setRemoteError(err instanceof Error ? err.message : '在线检索暂时不可用');
        setLoadingRemote(false);
      });
    return () => ctrl.abort();
  }, [mode, filters.query]);

  const activeSource = mode === 'openalex' ? remotePapers : CATALOG_PAPERS;

  const results = useMemo(() => {
    if (mode === 'openalex') {
      return remotePapers;
    }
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

  return (
    <main className="explore-page anim-enter">
      {/* Compact Sticky-like Search Bar */}
      <div className="explore-search-banner">
        <div className="explore-search-row">
          <form
            className="explore-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              onNavigate({ page: 'explore', query: filters.query.trim(), mode });
            }}
          >
            <Search size={18} color="var(--brand)" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
              placeholder="搜索论文标题、作者、中文关键词或 arXiv ID..."
              aria-label="搜索论文"
            />
            {filters.query && (
              <button
                type="button"
                className="home-clear-btn"
                onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
              >
                <X size={13} />
              </button>
            )}
            <button type="submit" className="btn-primary" style={{ padding: '7px 16px', fontSize: '0.82rem' }}>
              搜索
            </button>
          </form>

          <div className="source-switch" role="tablist">
            <button
              type="button"
              className={mode === 'local' ? 'is-active' : ''}
              onClick={() => setMode('local')}
            >
              <Sparkles size={13} /> 精选交互库
            </button>
            <button
              type="button"
              className={mode === 'openalex' ? 'is-active' : ''}
              onClick={() => setMode('openalex')}
            >
              <Globe size={13} /> OpenAlex 全网
            </button>
          </div>
        </div>

        <div className="explore-source-bar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span>快捷词：</span>
            {POPULAR_QUERIES.map((q) => (
              <button
                key={q.label}
                type="button"
                className="lab-pill"
                onClick={() => setFilters((prev) => ({ ...prev, query: q.query }))}
              >
                {q.label}
              </button>
            ))}
          </div>
          <span>
            {mode === 'openalex'
              ? '实时调用 OpenAlex 公共学术 API'
              : `精选库 ${CATALOG_PAPERS.length} 篇，每篇均含交互式实验室与公式导读`}
          </span>
        </div>
      </div>

      <div className="explore-layout">
        {/* Left Facet Sidebar */}
        <aside className="explore-sidebar" aria-label="筛选条件">
          <div className="sidebar-head">
            <h3>
              <Filter size={15} color="var(--brand)" /> 筛选条件
            </h3>
            <button
              type="button"
              className="btn-ghost"
              style={{ fontSize: '0.76rem', padding: '4px 8px' }}
              onClick={() => setFilters(DEFAULT_FILTERS(''))}
            >
              <RotateCcw size={12} /> 重置
            </button>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-title">研究领域</div>
            <div className="facet-list">
              {DOMAIN_LIST.map((d) => {
                const count = activeSource.filter((p) => p.category === d.id).length;
                return (
                  <div key={d.id} className="facet-item">
                    <label>
                      <input
                        type="checkbox"
                        checked={filters.domains.includes(d.id)}
                        onChange={() => toggleDomain(d.id)}
                        disabled={mode === 'openalex'}
                      />
                      <span>{d.label}</span>
                    </label>
                    <span className="facet-count">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {mode === 'local' && (
            <>
              <div className="sidebar-section">
                <div className="sidebar-section-title">发表年份分布</div>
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
                <div className="year-range-row">
                  <select
                    className="pl-select"
                    value={filters.yearFrom}
                    onChange={(e) => setFilters((prev) => ({ ...prev, yearFrom: Number(e.target.value) }))}
                    aria-label="起始年份"
                  >
                    {CATALOG_STATS.years.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <span>—</span>
                  <select
                    className="pl-select"
                    value={filters.yearTo}
                    onChange={(e) => setFilters((prev) => ({ ...prev, yearTo: Number(e.target.value) }))}
                    aria-label="结束年份"
                  >
                    {[...CATALOG_STATS.years, 2026].map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sidebar-section">
                <div className="sidebar-section-title">阅读难度</div>
                <div style={{ display: 'flex', gap: 6 }}>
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

              <div className="sidebar-section">
                <div className="sidebar-section-title">引用次数</div>
                <select
                  className="pl-select"
                  value={filters.minCites}
                  onChange={(e) => setFilters((prev) => ({ ...prev, minCites: Number(e.target.value) }))}
                >
                  <option value={0}>不限引用量</option>
                  <option value={3000}>至少 3,000 次</option>
                  <option value={10000}>至少 10,000 次</option>
                  <option value={30000}>至少 30,000 次</option>
                </select>
              </div>

              <div className="sidebar-section">
                <label className="facet-item" style={{ padding: 0 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={filters.hasCode}
                      onChange={(e) => setFilters((prev) => ({ ...prev, hasCode: e.target.checked }))}
                    />
                    仅看含开源代码的论文
                  </span>
                </label>
              </div>
            </>
          )}
        </aside>

        {/* Results Panel */}
        <section>
          <div className="explore-toolbar">
            <div className="explore-count">
              <h2>{mode === 'openalex' ? 'OpenAlex 在线结果' : filters.query ? `“${filters.query}” 检索结果` : '全部精选论文'}</h2>
              <span>{loadingRemote ? '检索中…' : `共 ${results.length} 篇`}</span>
            </div>

            <div className="explore-controls">
              {mode === 'local' && (
                <select
                  className="pl-select"
                  style={{ width: 140 }}
                  value={filters.sortBy}
                  onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value as SearchFilters['sortBy'] }))}
                  aria-label="排序方式"
                >
                  <option value="recommended">综合推荐</option>
                  <option value="impact">影响力最高</option>
                  <option value="cites">引用最多</option>
                  <option value="cites2026">2026 引用最多</option>
                  <option value="newest">最新发表</option>
                  <option value="fastest">用时最短</option>
                  <option value="easiest">入门优先</option>
                </select>
              )}

              <div className="view-toggle">
                <button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')} title="列表视图">
                  <List size={15} />
                </button>
                <button type="button" className={view === 'grid' ? 'is-active' : ''} onClick={() => setView('grid')} title="网格视图">
                  <Grid2x2 size={15} />
                </button>
              </div>
            </div>
          </div>

          {loadingRemote ? (
            <div className="empty-state">
              <Loader2 size={28} color="var(--brand)" className="spin" />
              <div style={{ fontWeight: 650 }}>正在连接 OpenAlex 全球学术库检索…</div>
            </div>
          ) : remoteError ? (
            <div className="empty-state">
              <div style={{ fontWeight: 700, color: 'var(--accent-rose)' }}>在线检索遇到网络问题：{remoteError}</div>
              <button type="button" className="btn-secondary" onClick={() => setMode('local')}>
                切回毫秒级精选交互库
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="empty-state">
              <Search size={28} color="var(--faint)" />
              <div style={{ fontWeight: 700 }}>
                {mode === 'openalex' ? '输入关键词开始检索全球 2.5 亿+ 文献' : '未找到匹配的论文'}
              </div>
              <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.86rem' }}>
                {mode === 'local' && '可以尝试切换至“OpenAlex 全网”模式或重置左侧筛选条件。'}
              </p>
              {mode === 'local' && filters.query && (
                <button type="button" className="btn-primary" onClick={() => setMode('openalex')}>
                  <Globe size={14} /> 用 OpenAlex 全网搜索 “{filters.query}”
                </button>
              )}
            </div>
          ) : (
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
                      </div>
                      <span className="lab-badge">
                        <Sparkles size={11} /> 含交互导读
                      </span>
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
                        <span className="paper-card-stat"><Clock size={12} /> {paper.readingMinutes} 分钟</span>
                        <span className="paper-card-stat"><BookOpen size={12} /> {paper.level}</span>
                      </div>

                      <div className="paper-card-actions">
                        <button
                          type="button"
                          className={`card-action-btn ${isCompared ? 'is-active' : ''}`}
                          onClick={() => onToggleCompare(paper.id)}
                        >
                          <Scale size={12} /> {isCompared ? '已选' : '对比'}
                        </button>
                        <button
                          type="button"
                          className={`card-action-btn ${isSaved ? 'is-active' : ''}`}
                          onClick={() => onToggleSave(paper.id)}
                        >
                          <Bookmark size={12} fill={isSaved ? 'currentColor' : 'none'} /> {isSaved ? '已收藏' : '收藏'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
