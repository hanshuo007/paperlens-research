import { Loader2, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DomainBadge } from '../components/DomainBadge';
import { OPENALEX_DISCIPLINES } from '../data/domains';
import type { Paper, RouteState } from '../types/paper';
import { searchOpenAlex } from '../utils/search';

interface ExplorePageProps {
  initialQuery: string;
  initialDiscipline?: string;
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
}

type ExploreSort = 'recommended' | 'cites' | 'newest';

export function ExplorePage({
  initialQuery,
  initialDiscipline = 'all',
  theme,
  onNavigate,
}: ExplorePageProps) {
  const [query, setQuery] = useState(initialQuery);
  const [disciplineId, setDisciplineId] = useState(initialDiscipline);
  const [yearFrom, setYearFrom] = useState(1940);
  const [openAccessOnly, setOpenAccessOnly] = useState(false);
  const [sortBy, setSortBy] = useState<ExploreSort>('recommended');
  const [reloadTick, setReloadTick] = useState(0);

  const [papers, setPapers] = useState<Paper[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sourceName, setSourceName] = useState('Crossref');
  const [translatedQuery, setTranslatedQuery] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
    setDisciplineId(initialDiscipline || 'all');
    setPage(1);
  }, [initialQuery, initialDiscipline]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);

    searchOpenAlex({
      query,
      disciplineId,
      yearFrom,
      yearTo: 2026,
      openAccessOnly,
      minCites: 0,
      sortBy,
      page,
      perPage: 12,
      signal: ctrl.signal,
    })
      .then((res) => {
        setPapers(res.papers);
        setTotal(res.totalCount);
        setTotalPages(res.totalPages);
        setSourceName(res.sourceName);
        setTranslatedQuery(res.translatedQuery);
        setLoading(false);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        setError(err instanceof Error ? err.message : '在线检索暂时不可用');
        setLoading(false);
      });

    return () => ctrl.abort();
  }, [query, disciplineId, yearFrom, openAccessOnly, sortBy, page, reloadTick]);

  const resetFilters = () => {
    setQuery('');
    setDisciplineId('all');
    setYearFrom(1940);
    setOpenAccessOnly(false);
    setSortBy('recommended');
    setPage(1);
  };

  return (
    <main className="explore-page anim-enter">
      <header className="explore-header">
        <div className="explore-search-row">
          <form
            className="explore-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              onNavigate({ page: 'explore', query: query.trim(), discipline: disciplineId });
            }}
          >
            <Search size={16} className="explore-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="搜索论文标题、关键词、DOI 或 arXiv 编号…"
              aria-label="搜索论文"
            />
            {query && (
              <button
                type="button"
                className="home-clear-btn"
                onClick={() => {
                  setQuery('');
                  setPage(1);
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
        </div>

        <div className="explore-ribbon-scroll" aria-label="学科筛选">
          {OPENALEX_DISCIPLINES.map((disc) => (
            <button
              key={disc.id}
              type="button"
              className={`ribbon-pill ${disciplineId === disc.id ? 'is-active' : ''}`}
              onClick={() => {
                setDisciplineId(disc.id);
                setPage(1);
              }}
            >
              {disc.label}
            </button>
          ))}
        </div>

        <div className="explore-toolbar">
          <div className="explore-count">
            <h2>{query ? `“${query}”` : '全学科开放文献流'}</h2>
            <span className="explore-meta-sub">
              {loading
                ? '正在检索…'
                : `约 ${total.toLocaleString()} 条 · ${translatedQuery ? `${sourceName} (${translatedQuery})` : sourceName}`}
            </span>
          </div>

          <div className="explore-controls">
            <button
              type="button"
              className={`inline-toggle-pill ${openAccessOnly ? 'is-active' : ''}`}
              onClick={() => {
                setOpenAccessOnly((v) => !v);
                setPage(1);
              }}
            >
              仅 OA 免费全文
            </button>

            <select
              className="pl-select"
              value={yearFrom}
              onChange={(e) => {
                setYearFrom(Number(e.target.value));
                setPage(1);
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
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as ExploreSort);
                setPage(1);
              }}
              aria-label="排序方式"
            >
              <option value="recommended">相关度</option>
              <option value="cites">引用最多</option>
              <option value="newest">最新发表</option>
            </select>
          </div>
        </div>
      </header>

      <section className="explore-results-col">
        {loading ? (
          <div className="empty-state">
            <Loader2 size={20} color="var(--brand)" className="spin" />
            <div className="empty-state-title">正在检索免费学术索引…</div>
          </div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-state-title">检索源暂时无响应</div>
            <p className="empty-state-desc">{error}</p>
            <button type="button" className="btn-secondary" onClick={() => setReloadTick((n) => n + 1)}>
              重试检索
            </button>
          </div>
        ) : papers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">未找到符合条件的文献</div>
            <button type="button" className="btn-secondary" onClick={resetFilters}>
              重置筛选
            </button>
          </div>
        ) : (
          <>
            <div className="papers-list">
              {papers.map((paper) => (
                <article
                  key={paper.id}
                  className="paper-card"
                  onClick={() => onNavigate({ page: 'paper', id: paper.id })}
                >
                  <div className="paper-card-top">
                    <div className="paper-card-meta-left">
                      <DomainBadge domain={paper.category} theme={theme} />
                      <span>
                        {paper.venue} · {paper.year}
                      </span>
                      {paper.isOpenAccess && <span className="oa-tag">OA 免费全文</span>}
                    </div>
                  </div>

                  <div className="paper-card-main">
                    <h3 className="paper-card-title">{paper.title}</h3>
                    <p className="paper-card-authors">{paper.authors.slice(0, 5).join(', ')}</p>
                    <p className="paper-card-brief">{paper.brief}</p>
                  </div>

                  <div className="paper-card-foot" onClick={(e) => e.stopPropagation()}>
                    <div className="paper-card-stats">
                      <span className="paper-card-stat">
                        引用 <strong>{paper.cites.toLocaleString()}</strong>
                      </span>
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
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <nav className="pagination-bar" aria-label="分页">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  ← 上一页
                </button>
                <span className="pagination-status">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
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
