import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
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

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    onNavigate({ page: 'explore', query: query.trim(), mode });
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
      {/* Asymmetric 12-Col Archival Reading Room */}
      <div className="home-editorial-grid anim-enter">
        <aside className="home-marginalia" aria-label="刊物信息">
          <div className="home-marginalia-accent">VOL. II · ARCHIVE</div>
          <div>CROSSREF · DOAJ · PMC</div>
          <div>{CATALOG_STATS.asOf}</div>
          <p className="home-marginalia-note">
            为研究者打造的静谧学术检索室。每篇文献均配备可拖拽交互星图与结构化精读图版。
          </p>
        </aside>

        <div className="home-stage">
          <h1 className="home-title">
            在浩瀚文献中，
            <br />
            寻见<span className="home-title-italic">改变范式的思想</span>
            <span className="home-title-dot">。</span>
          </h1>

          <p className="home-subtitle">
            直连全学科免费学术索引，支持中英文关键词、DOI 与 arXiv ID；点进任意文献即可在星状关联图谱中穿梭探索。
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
                全学科免费文献
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'local'}
                className={`home-mode-tab ${mode === 'local' ? 'is-active' : ''}`}
                onClick={() => setMode('local')}
              >
                深度交互典藏 ({CATALOG_STATS.count})
              </button>
            </div>

            <form className="home-search-box" role="search" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="search"
                className="home-search-input"
                placeholder={
                  mode === 'openalex'
                    ? '输入课题、作者、DOI 或 arXiv 编号…'
                    : '检索典藏库论文标题、作者或核心概念…'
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
                    aria-label="清空"
                  >
                    ×
                  </button>
                ) : (
                  <kbd className="kbd" title="按 / 键聚焦">/</kbd>
                )}
                <button type="submit" className="home-submit-btn">
                  检索 ↵
                </button>
              </div>
            </form>

            {focused && query.trim() && (
              <div className="home-dropdown" role="listbox" aria-label="即时文献索引">
                {suggestions.length > 0 && (
                  <>
                    <div className="home-dropdown-head">
                      <span>CURATED FOLIOS · 典藏直达</span>
                      <span>ENTER 全网检索</span>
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
                            <span>{DOMAINS[p.category].label}</span>
                            <span>· {p.venue}</span>
                            <span>· {p.cites.toLocaleString()} 引</span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </>
                )}
                <button
                  type="button"
                  className="home-dropdown-foot"
                  onClick={() => onNavigate({ page: 'explore', query: query.trim(), mode: 'openalex' })}
                >
                  <span>在 Crossref · DOAJ · Europe PMC 中检索 “{query}”</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </div>

          <div className="home-chips">
            <span className="home-chips-label">常阅：</span>
            {POPULAR_QUERIES.map((item, idx) => (
              <Fragment key={item.label}>
                <button
                  type="button"
                  className="home-chip"
                  onClick={() => onNavigate({ page: 'explore', query: item.query, mode: 'openalex' })}
                >
                  {item.label}
                </button>
                {idx < POPULAR_QUERIES.length - 1 && (
                  <span className="home-chip-sep" aria-hidden="true">/</span>
                )}
              </Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom 4-Column Hairline Monograph Strip */}
      <section className="home-dock-wrap anim-enter" aria-label="精选导读">
        <div className="home-dock-header">
          <span>SELECTED MONOGRAPHS · 跨学科典藏导读</span>
          <span>01 — 04</span>
        </div>
        <div className="home-dock-grid">
          {featuredPapers.map((p, idx) =>
            p ? (
              <button
                key={p.id}
                type="button"
                className="home-dock-card"
                onClick={() => onNavigate({ page: 'paper', id: p.id })}
              >
                <div className="home-dock-card-top">
                  <span>0{idx + 1} · {DOMAINS[p.category].label}</span>
                  <span>{p.year}</span>
                </div>
                <div className="home-dock-card-title">{p.title.split(':')[0]}</div>
                <div className="home-dock-card-desc">{p.venue} · 引 {p.cites.toLocaleString()}</div>
              </button>
            ) : null
          )}
        </div>
      </section>

      <footer className="home-footer-links">
        <span>PAPERLENS ARCHIVAL INDEX · {CATALOG_STATS.asOf}</span>
        <div className="home-footer-right">
          <a href="https://www.crossref.org" target="_blank" rel="noreferrer">Crossref</a>
          <a href="https://doaj.org" target="_blank" rel="noreferrer">DOAJ</a>
          <a href="https://europepmc.org" target="_blank" rel="noreferrer">Europe PMC</a>
          <button type="button" className="home-footer-btn" onClick={onOpenMetrics}>
            指标说明
          </button>
        </div>
      </footer>
    </main>
  );
}
