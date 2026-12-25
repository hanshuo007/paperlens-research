import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG_PAPERS, CATALOG_STATS } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { RouteState } from '../types/paper';
import { scorePaperMatch } from '../utils/search';

interface HomeSearchPageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onOpenMetrics: () => void;
}

const EXAMPLE_GRAPHS = [
  { label: 'Attention Is All You Need', id: '1706.03762' },
  { label: 'AlphaFold 2', id: 'alphafold2' },
  { label: 'CRISPR-Cas9', id: 'crispr-cas9' },
  { label: 'DeepSeek-R1', id: '2501.12948' },
];

const QUICK_TOPICS = [
  { label: '量子计算', query: 'quantum computing' },
  { label: '因果推断', query: 'causal inference' },
];

function EdgeGraphArtwork({ side }: { side: 'left' | 'right' }) {
  // Architectural edge graph decoration directly inspired by Connected Papers
  const nodes = [
    { id: 0, x: 40, y: 120, r: 22, c: 'var(--graph-y4)' },
    { id: 1, x: 138, y: 82, r: 10, c: 'var(--graph-y2)' },
    { id: 2, x: 96, y: 245, r: 18, c: 'var(--graph-y3)' },
    { id: 3, x: 204, y: 186, r: 13, c: 'var(--graph-y1)' },
    { id: 4, x: 42, y: 342, r: 28, c: 'var(--graph-y1)' },
    { id: 5, x: 158, y: 318, r: 14, c: 'var(--graph-y2)' },
    { id: 6, x: 256, y: 296, r: 8, c: 'var(--graph-y3)' },
    { id: 7, x: 112, y: 448, r: 22, c: 'var(--graph-y3)' },
    { id: 8, x: 224, y: 416, r: 16, c: 'var(--graph-y2)' },
    { id: 9, x: 54, y: 544, r: 14, c: 'var(--graph-y4)' },
    { id: 10, x: 176, y: 526, r: 24, c: 'var(--graph-y0)' },
    { id: 11, x: 286, y: 488, r: 11, c: 'var(--graph-y3)' },
    { id: 12, x: 130, y: 618, r: 12, c: 'var(--graph-y2)' },
  ];
  const edges = [
    [0, 1], [0, 2], [0, 3], [0, 4],
    [1, 2], [1, 3], [2, 3], [2, 4], [2, 5],
    [3, 5], [3, 6], [4, 5], [4, 7], [4, 9],
    [5, 6], [5, 7], [5, 8], [6, 8],
    [7, 8], [7, 9], [7, 10], [8, 10], [8, 11],
    [9, 10], [9, 12], [10, 11], [10, 12], [11, 6],
  ];

  return (
    <svg
      className={`home-edge-graph is-${side}`}
      viewBox="0 0 340 680"
      aria-hidden="true"
    >
      {edges.map(([a, b], idx) => (
        <line
          key={idx}
          x1={nodes[a].x}
          y1={nodes[a].y}
          x2={nodes[b].x}
          y2={nodes[b].y}
          stroke="var(--stroke-strong)"
          strokeWidth="1"
          strokeOpacity="0.65"
        />
      ))}
      {nodes.map((n) => (
        <circle
          key={n.id}
          cx={n.x}
          cy={n.y}
          r={n.r}
          fill={n.c}
          fillOpacity="0.88"
        />
      ))}
    </svg>
  );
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
      .slice(0, 5)
      .map((x) => x.p);
  }, [query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      onNavigate({ page: 'explore', query: '', mode });
      return;
    }
    onNavigate({ page: 'explore', query: trimmed, mode });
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
      <EdgeGraphArtwork side="left" />
      <EdgeGraphArtwork side="right" />

      <div className="home-stage anim-enter">
        <h1 className="home-title">
          以可视化星图，
          <br />
          探索每一篇学术论文
        </h1>

        <p className="home-subtitle">
          输入任意关键词、论文标题、DOI 或 arXiv ID，即刻生成交互式关联星图与结构化精读视图。
        </p>

        <div className="home-search-wrap" ref={wrapRef}>
          <form className="home-search-box" role="search" onSubmit={handleSubmit}>
            <Search size={18} className="home-search-icon" aria-hidden="true" />
            <input
              ref={inputRef}
              type="search"
              className="home-search-input"
              placeholder="搜索论文关键词、标题、作者、DOI 或 arXiv 编号…"
              value={query}
              onFocus={() => setFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setFocused(true);
              }}
              onKeyDown={handleKeyDown}
              aria-label="搜索学术论文"
            />
            {query && (
              <button
                type="button"
                className="home-clear-btn"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="清空"
              >
                <X size={16} />
              </button>
            )}
            <button type="submit" className="home-submit-btn">
              构建星图
            </button>
          </form>

          {focused && query.trim() && (
            <div className="home-dropdown" role="listbox" aria-label="即时联想">
              {suggestions.length > 0 && (
                <>
                  <div className="home-dropdown-head">
                    <span>直达交互星图</span>
                    <span>Enter 全学科检索</span>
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
                          <span>·</span>
                          <span>{p.year}</span>
                          <span>·</span>
                          <span>{p.venue}</span>
                          <span>·</span>
                          <span>{p.cites.toLocaleString()} 引</span>
                        </div>
                      </div>
                      <span className="home-dropdown-action">打开星图 →</span>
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

        <div className="home-utility-row">
          <div className="home-scope-toggle" role="tablist" aria-label="检索范围">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'openalex'}
              className={mode === 'openalex' ? 'is-active' : ''}
              onClick={() => setMode('openalex')}
            >
              全学科免费索引
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'local'}
              className={mode === 'local' ? 'is-active' : ''}
              onClick={() => setMode('local')}
            >
              典藏精读 ({CATALOG_STATS.count})
            </button>
          </div>
        </div>

        <div className="home-examples">
          <span className="home-examples-label">试试示例星图：</span>
          {EXAMPLE_GRAPHS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="home-example-link"
              onClick={() => onNavigate({ page: 'paper', id: item.id })}
            >
              {item.label}
            </button>
          ))}
          {QUICK_TOPICS.map((item) => (
            <button
              key={item.label}
              type="button"
              className="home-example-link is-query"
              onClick={() => onNavigate({ page: 'explore', query: item.query, mode: 'openalex' })}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <footer className="home-footer">
        <span>Crossref · DOAJ · Europe PMC 免费开放学术检索 · {CATALOG_STATS.asOf}</span>
        <button type="button" className="home-footer-btn" onClick={onOpenMetrics}>
          数据与指标说明
        </button>
      </footer>
    </main>
  );
}
