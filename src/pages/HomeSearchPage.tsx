import { ArrowUpRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG_PAPERS, CATALOG_STATS, getPaperById } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { Paper, RouteState } from '../types/paper';
import { buildCuratedStarNodes, buildStarGraphEdges, scorePaperMatch } from '../utils/search';

interface HomeSearchPageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onOpenMetrics: () => void;
}

const LANDMARKS: Array<{ id: string; shortLabel: string; discipline: string }> = [
  { id: '1706.03762', shortLabel: 'Attention Is All You Need', discipline: '计算机' },
  { id: 'W2125847683', shortLabel: 'Minds, Brains, and Programs', discipline: '哲学' },
  { id: 'W2112349015', shortLabel: 'The Death of the Author', discipline: '文学' },
  { id: 'W2096411220', shortLabel: 'Heuristics and Biases', discipline: '心理学' },
];

const QUICK_TOPICS = [
  { label: '哲学', query: 'philosophy' },
  { label: '文学', query: 'literature' },
  { label: '心理学', query: 'psychology' },
  { label: '艺术', query: 'art history aesthetics' },
  { label: '科学', query: 'AlphaFold' },
];

const LIGHT_STOPS = [
  [229, 232, 237], // #e5e8ed mist silver
  [196, 203, 214], // #c4cbd6
  [143, 153, 168], // #8f99a8
  [77, 86, 102],   // #4d5666
  [24, 28, 36],    // #181c24 graphite
];

const DARK_STOPS = [
  [43, 49, 61],    // #2b313d
  [75, 85, 102],   // #4b5566
  [126, 138, 158], // #7e8a9e
  [184, 194, 209], // #b8c2d1
  [242, 245, 249], // #f2f5f9
];

function lerpColor(t: number, theme: 'light' | 'dark'): string {
  const stops = theme === 'dark' ? DARK_STOPS : LIGHT_STOPS;
  const c = Math.max(0, Math.min(1, t));
  const scaled = c * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const local = scaled - idx;
  const a = stops[idx];
  const b = stops[idx + 1];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * local)}, ${Math.round(a[1] + (b[1] - a[1]) * local)}, ${Math.round(a[2] + (b[2] - a[2]) * local)})`;
}

function shortAuthor(authors: string[]): string {
  const first = authors[0] || 'Anon';
  const parts = first.trim().split(/\s+/);
  const last = parts[parts.length - 1] || first;
  return last.length > 12 ? `${last.slice(0, 11)}…` : last;
}

function shortTitle(title: string, max = 22): string {
  const base = title.split(':')[0].split('(')[0].trim();
  return base.length > max ? `${base.slice(0, max - 1)}…` : base;
}

function curvedPath(x1: number, y1: number, x2: number, y2: number, flip: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const offset = Math.min(22, len * 0.09) * flip;
  const cx = mx - (dy / len) * offset;
  const cy = my + (dx / len) * offset;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

interface SpecimenProps {
  paper: Paper;
  theme: 'light' | 'dark';
  onOpenPaper: (id: string) => void;
}

function LiveGraphSpecimen({ paper, theme, onOpenPaper }: SpecimenProps) {
  const satellites = useMemo(() => buildCuratedStarNodes(paper).slice(0, 8), [paper]);
  const edges = useMemo(() => buildStarGraphEdges(paper, satellites), [paper, satellites]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    setHoveredId(null);
  }, [paper.id]);

  const W = 520;
  const H = 390;
  const CX = W / 2;
  const CY = H / 2 - 4;

  const yearBounds = useMemo(() => {
    const yrs = [paper.year, ...satellites.map((s) => s.paper.year)];
    const min = Math.min(...yrs);
    const max = Math.max(...yrs);
    return { min, max: max === min ? min + 1 : max };
  }, [paper.year, satellites]);

  const positions = useMemo(() => {
    const map: Record<string, { x: number; y: number; r: number }> = {
      [paper.id]: { x: CX, y: CY, r: 19 },
    };
    const count = satellites.length || 1;
    satellites.forEach((n, idx) => {
      const angle = -Math.PI / 2 + (idx / count) * Math.PI * 2 + (idx % 2 === 0 ? 0.08 : -0.06);
      const rx = idx % 2 === 0 ? 160 : 128;
      const ry = idx % 2 === 0 ? 116 : 98;
      const r = Math.max(8, Math.min(13.5, 7 + Math.log10(Math.max(10, n.paper.cites)) * 1.35));
      map[n.id] = {
        x: CX + Math.cos(angle) * rx,
        y: CY + Math.sin(angle) * ry,
        r,
      };
    });
    return map;
  }, [paper.id, satellites, CX, CY]);

  const activeSat = satellites.find((s) => s.id === hoveredId) || satellites[0] || null;
  const originT = (paper.year - yearBounds.min) / (yearBounds.max - yearBounds.min);
  const originTextFill =
    theme === 'dark' ? (originT > 0.5 ? '#0b0d12' : '#f5f5f7') : originT > 0.48 ? '#ffffff' : '#1d1d1f';

  return (
    <div className="home-specimen">
      <div className="specimen-head">
        <span className="specimen-head-title">{shortTitle(paper.title, 28)}</span>
        <button type="button" className="specimen-open-btn" onClick={() => onOpenPaper(paper.id)}>
          <span>打开星图</span>
          <ArrowUpRight size={13} />
        </button>
      </div>

      <div className="specimen-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} className="specimen-svg" aria-label="论文关联星图预览">
          <circle cx={CX} cy={CY} r="174" fill="none" stroke="var(--divider)" strokeWidth="0.8" />
          <ellipse cx={CX} cy={CY} rx="142" ry="106" fill="none" stroke="var(--divider)" strokeDasharray="2 5" />

          {/* Quiet curved hairline arcs */}
          {edges.map((e, i) => {
            const pa = positions[e.source];
            const pb = positions[e.target];
            if (!pa || !pb) return null;
            const isActive = hoveredId ? e.source === hoveredId || e.target === hoveredId : e.kind === 'origin';
            const op = hoveredId ? (isActive ? 0.8 : 0.08) : e.kind === 'origin' ? 0.36 : 0.14;
            return (
              <path
                key={`${e.source}-${e.target}-${i}`}
                d={curvedPath(pa.x, pa.y, pb.x, pb.y, i % 2 === 0 ? 1 : -1)}
                fill="none"
                stroke={hoveredId && isActive ? 'var(--ink)' : 'var(--slate)'}
                strokeWidth={hoveredId && isActive ? 1.5 : 0.9}
                strokeOpacity={op}
                style={{ transition: 'stroke-opacity 0.18s, stroke 0.18s' }}
              />
            );
          })}

          {/* Matte flat graphite-to-silver nodes (no cartoon glossy ovals) */}
          {satellites.map((n) => {
            const p = positions[n.id];
            if (!p) return null;
            const t = (n.paper.year - yearBounds.min) / (yearBounds.max - yearBounds.min);
            const fill = lerpColor(t, theme);
            const isHi = hoveredId === n.id;
            const dimmed = hoveredId && !isHi;
            return (
              <g
                key={n.id}
                className="specimen-node"
                style={{ opacity: dimmed ? 0.28 : 1, transition: 'opacity 0.18s ease' }}
                onMouseEnter={() => setHoveredId(n.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onOpenPaper(n.id)}
              >
                {isHi && (
                  <circle cx={p.x} cy={p.y} r={p.r + 4.5} fill="none" stroke="var(--ink)" strokeWidth="1.2" />
                )}
                <circle cx={p.x} cy={p.y} r={p.r} fill={fill} stroke="var(--surface)" strokeWidth="1.6" />
                <text x={p.x} y={p.y + p.r + 13} textAnchor="middle" className={`specimen-label ${isHi ? 'is-active' : ''}`}>
                  {shortAuthor(n.paper.authors)}, {n.paper.year}
                </text>
              </g>
            );
          })}

          {/* Origin node with quiet double hairline ring */}
          <g className="specimen-node" onClick={() => onOpenPaper(paper.id)}>
            <circle cx={CX} cy={CY} r="24" fill="none" stroke="var(--ink)" strokeOpacity="0.32" strokeWidth="1.2" />
            <circle cx={CX} cy={CY} r="19" fill={lerpColor(originT, theme)} stroke="var(--surface)" strokeWidth="1.8" />
            <text x={CX} y={CY + 3.5} textAnchor="middle" className="specimen-origin-year" style={{ fill: originTextFill }}>
              {paper.year}
            </text>
            <text x={CX} y={CY + 40} textAnchor="middle" className="specimen-label is-origin">
              {shortTitle(paper.title, 20)}
            </text>
          </g>
        </svg>
      </div>

      <div className="specimen-foot">
        {activeSat ? (
          <span className="specimen-ticker-text" title={activeSat.label}>
            {shortAuthor(activeSat.paper.authors)}, {activeSat.paper.year} · {activeSat.label}
          </span>
        ) : (
          <span className="specimen-ticker-text">悬停节点查看关联脉络</span>
        )}
      </div>
    </div>
  );
}

export function HomeSearchPage({ theme, onNavigate, onOpenMetrics }: HomeSearchPageProps) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'local' | 'openalex'>('openalex');
  const [focused, setFocused] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [previewId, setPreviewId] = useState(LANDMARKS[0].id);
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

  const landmarks = useMemo(
    () =>
      LANDMARKS.map((item) => {
        const paper = getPaperById(item.id);
        return paper ? { paper, shortLabel: item.shortLabel, discipline: item.discipline } : null;
      }).filter((x): x is { paper: Paper; shortLabel: string; discipline: string } => Boolean(x)),
    []
  );
  const activePreview = getPaperById(previewId) || landmarks[0]?.paper;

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
      <div className="home-art-backdrop" aria-hidden="true" />
      <div className="home-art-vignette" aria-hidden="true" />

      <div className="home-split anim-enter">
        <section className="home-left">
          <h1 className="home-title">
            Search For Paper,
            <br />
            <span className="home-title-italic">all you need is here</span>
          </h1>

          {/* Single-row Liquid Glass Capsule Search */}
          <div className="home-search-wrap" ref={wrapRef}>
            <form className="home-capsule" role="search" onSubmit={handleSubmit}>
              <Search size={16} className="home-search-icon" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                className="home-search-input"
                placeholder="关键词、作者、DOI 或 arXiv…"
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
                  <X size={15} />
                </button>
              )}
              <button type="submit" className="home-submit-btn">
                搜索
              </button>
            </form>

            {focused && query.trim() && (
              <div className="home-dropdown" role="listbox" aria-label="即时联想">
                {suggestions.length > 0 && (
                  <>
                    <div className="home-dropdown-head">
                      <span>典藏直达</span>
                      <span>Enter 全学科检索</span>
                    </div>
                    {suggestions.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`home-dropdown-item ${idx === selectedIdx ? 'is-selected' : ''}`}
                        onMouseEnter={() => {
                          setSelectedIdx(idx);
                          setPreviewId(p.id);
                        }}
                        onClick={() => onNavigate({ page: 'paper', id: p.id })}
                      >
                        <div className="home-dropdown-main">
                          <div className="home-dropdown-title">{p.title}</div>
                          <div className="home-dropdown-meta">
                            <span>{DOMAINS[p.category].label}</span>
                            <span>·</span>
                            <span>{p.year}</span>
                            <span>·</span>
                            <span>{p.cites.toLocaleString()} 引</span>
                          </div>
                        </div>
                        <span className="home-dropdown-action">→</span>
                      </button>
                    ))}
                  </>
                )}
                <button
                  type="button"
                  className="home-dropdown-foot"
                  onClick={() => onNavigate({ page: 'explore', query: query.trim(), mode: 'openalex' })}
                >
                  <span>在 Crossref · DOAJ · Europe PMC 检索 “{query}”</span>
                  <span>→</span>
                </button>
              </div>
            )}
          </div>

          {/* Calm Typographic Index List (Zero bento boxes) */}
          <div className="home-index-list" aria-label="代表文献">
            {landmarks.map(({ paper: p, shortLabel, discipline }) => (
              <button
                key={p.id}
                type="button"
                className={`home-index-row ${activePreview?.id === p.id ? 'is-active' : ''}`}
                onMouseEnter={() => setPreviewId(p.id)}
                onFocus={() => setPreviewId(p.id)}
                onClick={() => onNavigate({ page: 'paper', id: p.id })}
              >
                <span className="home-index-title">{shortLabel}</span>
                <span className="home-index-meta">
                  <span>{discipline}</span>
                  <span className="home-index-year">{p.year}</span>
                </span>
              </button>
            ))}
          </div>

          {/* Whisper-quiet single-line utility row */}
          <div className="home-quiet-meta">
            <div className="home-scope-inline" role="tablist" aria-label="检索范围">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'openalex'}
                className={mode === 'openalex' ? 'is-active' : ''}
                onClick={() => setMode('openalex')}
              >
                全学科免费库
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'local'}
                className={mode === 'local' ? 'is-active' : ''}
                onClick={() => setMode('local')}
              >
                典藏 {CATALOG_STATS.count} 篇
              </button>
            </div>
            <span className="home-meta-dot" aria-hidden="true">·</span>
            <div className="home-topics-inline">
              {QUICK_TOPICS.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => onNavigate({ page: 'explore', query: t.query, mode: 'openalex' })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="home-right" aria-label="星图预览">
          {activePreview && (
            <LiveGraphSpecimen
              paper={activePreview}
              theme={theme}
              onOpenPaper={(id) => onNavigate({ page: 'paper', id })}
            />
          )}
        </aside>
      </div>

      <footer className="home-footer">
        <span>Crossref · DOAJ · Europe PMC</span>
        <button type="button" className="home-footer-btn" onClick={onOpenMetrics}>
          说明
        </button>
      </footer>
    </main>
  );
}
