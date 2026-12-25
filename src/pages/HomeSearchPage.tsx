import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG_PAPERS, CATALOG_STATS, FEATURED_SHOWCASE_IDS, getPaperById } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { RouteState } from '../types/paper';
import { POPULAR_QUERIES, scorePaperMatch } from '../utils/search';

interface HomeSearchPageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onOpenMetrics: () => void;
}

export function HomeSearchPage({ onNavigate, onOpenMetrics }: HomeSearchPageProps) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'local' | 'openalex'>('openalex');
  const [focused, setFocused] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    return CATALOG_PAPERS.map((p) => ({ p, score: scorePaperMatch(p, query) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.p);
  }, [query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const featuredPapers = FEATURED_SHOWCASE_IDS.map((id) => getPaperById(id)).filter(Boolean);

  const handleSubmit = (e?: React.FormEvent, overrideQuery?: string) => {
    e?.preventDefault();
    const q = (overrideQuery ?? query).trim();
    onNavigate({ page: 'explore', query: q, mode });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!focused || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Escape') {
      setFocused(false);
    }
  };

  return (
    <main className="home-portal">
      <div className="home-stage anim-enter">
        <h1 className="home-title">
          探索，<span className="home-title-serif">Read Differently</span>
        </h1>

        <p className="home-subtitle">
          覆盖计算机、生物医学、物理、数学、化学与经济等全学科免费论文，支持关键词、DOI 与 arXiv ID。
        </p>

        <div className="home-search-wrap" ref={wrapRef}>
          <div className="home-mode-tabs" role="tablist" aria-label="检索范围">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'openalex'}
              className={`home-mode-tab ${mode === 'openalex' ? 'is-active' : ''}`}
              onClick={() => setMode('openalex')}
            >
              全学科全网 (2.5亿+)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'local'}
              className={`home-mode-tab ${mode === 'local' ? 'is-active' : ''}`}
              onClick={() => setMode('local')}
            >
              精选精读 ({CATALOG_STATS.count})
            </button>
          </div>

          <form className="home-search-box" role="search" onSubmit={handleSubmit}>
            <Search size={18} className="home-search-icon" />
            <input
              ref={inputRef}
              type="search"
              className="home-search-input"
              placeholder={
                mode === 'openalex'
                  ? '输入中英文关键词、DOI 或 arXiv ID'
                  : '搜索精选库标题、作者或关键词'
              }
              value={query}
              onFocus={() => setFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setFocused(true);
              }}
              onKeyDown={handleKeyDown}
              aria-label="搜索学术论文"
            />
            <div className="home-search-actions">
              {query ? (
                <button
                  type="button"
                  className="home-clear-btn"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="清空搜索"
                >
                  <X size={14} />
                </button>
              ) : (
                <kbd className="kbd" title="按 / 键快速聚焦">/</kbd>
              )}
              <button type="submit" className="home-submit-btn">
                检索
              </button>
            </div>
          </form>

          {focused && query.trim() && (
            <div className="home-dropdown" role="listbox" aria-label="即时论文建议">
              {suggestions.length > 0 && (
                <>
                  <div className="home-dropdown-head">
                    <span>直达精选导读</span>
                    <span>Enter 全网检索</span>
                  </div>
                  {suggestions.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`home-dropdown-item ${idx === selectedIdx ? 'is-selected' : ''}`}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => onNavigate({ page: 'paper', id: p.id })}
                    >
                      <div className="home-dropdown-main">
                        <div className="home-dropdown-title">{p.title}</div>
                        <div className="home-dropdown-meta">
                          <span style={{ color: 'var(--brand)', fontWeight: 600 }}>{DOMAINS[p.category].label}</span>
                          <span>{p.venue}</span>
                          <span>引用 {p.cites.toLocaleString()}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
              <button
                type="button"
                className="home-dropdown-foot"
                style={{ width: '100%', border: 'none', cursor: 'pointer' }}
                onClick={() => onNavigate({ page: 'explore', query: query.trim(), mode: 'openalex' })}
              >
                <span>在 2.5 亿+ 全学科免费文献中检索 “{query}”</span>
              </button>
            </div>
          )}
        </div>

        <div className="home-chips">
          <span className="home-chips-label">热门</span>
          {POPULAR_QUERIES.map((item) => (
            <button
              key={item.label}
              type="button"
              className="home-chip"
              onClick={() => onNavigate({ page: 'explore', query: item.query, mode: 'openalex' })}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="home-dock anim-enter" style={{ animationDelay: '0.06s' }}>
        <div className="home-dock-label">跨学科精选导读</div>
        <div className="home-dock-grid">
          {featuredPapers.map((p) =>
            p ? (
              <button
                key={p.id}
                type="button"
                className="home-dock-card"
                onClick={() => onNavigate({ page: 'paper', id: p.id })}
              >
                <div className="home-dock-card-top">
                  <span>{DOMAINS[p.category].label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', opacity: 0.72 }}>{p.impactScore.toFixed(1)}</span>
                </div>
                <div className="home-dock-card-title">{p.title.split(':')[0]}</div>
                <div className="home-dock-card-desc">{p.tags.slice(0, 2).join(' · ')}</div>
              </button>
            ) : null
          )}
        </div>
      </div>

      <footer className="home-footer-links">
        <span>更新于 {CATALOG_STATS.asOf}</span>
        <a href="https://openalex.org" target="_blank" rel="noreferrer">OpenAlex</a>
        <a href="https://arxiv.org" target="_blank" rel="noreferrer">arXiv</a>
        <button type="button" style={{ border: 'none', background: 'transparent', fontSize: 'inherit', color: 'inherit' }} onClick={onOpenMetrics}>
          指标说明
        </button>
      </footer>
    </main>
  );
}
