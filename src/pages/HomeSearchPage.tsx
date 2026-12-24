import { ArrowRight, Globe, Search, Sparkles, X, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AmbientField } from '../components/AmbientField';
import { CATALOG_PAPERS, CATALOG_STATS, FEATURED_SHOWCASE_IDS, getPaperById } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { RouteState } from '../types/paper';
import { POPULAR_QUERIES, scorePaperMatch } from '../utils/search';

interface HomeSearchPageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onOpenMetrics: () => void;
}

export function HomeSearchPage({ theme, onNavigate, onOpenMetrics }: HomeSearchPageProps) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'local' | 'openalex'>('local');
  const [focused, setFocused] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Focus on '/' shortcut and auto-focus cleanly on mount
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

  // Close dropdown on outside click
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
      .slice(0, 5)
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
      <AmbientField theme={theme} />
      <div className="home-grid-mask" aria-hidden="true" />

      <div className="home-stage anim-enter">
        <div className="home-eyebrow">
          <span className="home-eyebrow-dot" />
          <span>PaperLens · 交互式学术论文引擎</span>
        </div>

        <h1 className="home-title">
          探索，<span className="home-title-serif">Read Differently</span>
          <br />
          让每篇论文都能动手理解
        </h1>

        <p className="home-subtitle">
          输入标题、作者、中文概念或 arXiv ID，瞬间进入融合 <strong>Distill 交互实验室</strong>、<strong>ScholarPhi 可点击公式</strong> 与 <strong>知识脉络星图</strong> 的沉浸式精读视界。
        </p>

        {/* Standalone Search Monolith */}
        <div className="home-search-wrap" ref={wrapRef}>
          <div className="home-mode-tabs" role="tablist" aria-label="检索范围">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'local'}
              className={`home-mode-tab ${mode === 'local' ? 'is-active' : ''}`}
              onClick={() => setMode('local')}
            >
              <Sparkles size={13} /> 精选交互库 ({CATALOG_STATS.count})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'openalex'}
              className={`home-mode-tab ${mode === 'openalex' ? 'is-active' : ''}`}
              onClick={() => setMode('openalex')}
            >
              <Globe size={13} /> OpenAlex 全球检索 (2.5亿+)
            </button>
          </div>

          <form className="home-search-box" role="search" onSubmit={handleSubmit}>
            <Search size={21} className="home-search-icon" />
            <input
              ref={inputRef}
              type="search"
              className="home-search-input"
              placeholder={
                mode === 'openalex'
                  ? '实时检索全球学术论文（如 "diffusion transformer"、"LoRA"）'
                  : '搜索论文标题、作者、中文概念或 arXiv ID（如 1706.03762）'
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
                <span>检索</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </form>

          {/* Instant Autocomplete Dropdown */}
          {focused && query.trim() && suggestions.length > 0 && (
            <div className="home-dropdown" role="listbox" aria-label="即时论文建议">
              <div className="home-dropdown-head">
                <span>直达交互式论文导读</span>
                <span>↑↓ 选择 · 点击直达</span>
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
                      <span>· {p.venue}</span>
                      <span>· 引用 {p.cites.toLocaleString()}</span>
                    </div>
                  </div>
                  <span className="lab-badge">✦ 交互导读</span>
                </button>
              ))}
              <button
                type="button"
                className="home-dropdown-foot"
                style={{ width: '100%', border: 'none', cursor: 'pointer' }}
                onClick={() => handleSubmit()}
              >
                <span>按 Enter 在全部结果中查看 “{query}”</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Quick Hot Concepts */}
        <div className="home-chips">
          <span className="home-chips-label">热门直达</span>
          {POPULAR_QUERIES.map((item) => (
            <button
              key={item.label}
              type="button"
              className="home-chip"
              onClick={() => handleSubmit(undefined, item.query)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Featured Interactive Showcases Dock (stays neatly inside 100vh) */}
      <div className="home-dock anim-enter" style={{ animationDelay: '0.12s' }}>
        <div className="home-dock-label">
          <Zap size={13} color="var(--brand)" /> 精选交互式论文导读 · 一键体验
        </div>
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
                  <span style={{ fontFamily: 'var(--font-mono)', opacity: 0.78 }}>{p.impactScore.toFixed(1)}</span>
                </div>
                <div className="home-dock-card-title">{p.title.split(':')[0]}</div>
                <div className="home-dock-card-desc">✦ {p.tags.slice(0, 2).join(' · ')}</div>
              </button>
            ) : null
          )}
        </div>
      </div>

      <footer className="home-footer-links">
        <span>数据快照更新于 {CATALOG_STATS.asOf}</span>
        <a href="https://arxiv.org" target="_blank" rel="noreferrer">arXiv</a>
        <a href="https://openalex.org" target="_blank" rel="noreferrer">OpenAlex</a>
        <button type="button" style={{ border: 'none', background: 'transparent', fontSize: 'inherit', color: 'inherit' }} onClick={onOpenMetrics}>
          数据与指标说明
        </button>
      </footer>
    </main>
  );
}
