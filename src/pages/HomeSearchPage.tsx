import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG_PAPERS, CATALOG_STATS, getPaperById } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { Paper, RouteState } from '../types/paper';
import { buildCuratedStarNodes, buildStarGraphEdges, scorePaperMatch, type StarLinkNode } from '../utils/search';

interface HomeSearchPageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onOpenMetrics: () => void;
}

const LANDMARKS: Array<{ id: string; shortLabel: string; tagNote: string }> = [
  { id: '1706.03762', shortLabel: 'Attention Is All You Need', tagNote: 'AI · Transformer' },
  { id: 'W2125847683', shortLabel: 'Minds, Brains, and Programs', tagNote: '哲学 · 中文房间' },
  { id: 'W2112349015', shortLabel: 'The Death of the Author', tagNote: '文学 · 作者之死' },
  { id: 'W2096411220', shortLabel: 'Heuristics and Biases', tagNote: '心理学 · 认知偏差' },
];

const QUICK_TOPICS = [
  { label: '哲学', query: 'philosophy' },
  { label: '心理学', query: 'psychology' },
  { label: '文学', query: 'literature' },
  { label: '历史与艺术', query: 'art history aesthetics' },
  { label: 'AlphaFold 2', query: 'AlphaFold' },
  { label: '量子计算', query: 'quantum computing' },
];

const REL_LABELS: Record<StarLinkNode['relation'], string> = {
  foundation: '前置基石',
  peer: '同期对照',
  descendant: '后续演进',
  cross: '跨界共振',
};

const DARK_STOPS = [
  [41, 54, 74],    // #29364a
  [43, 84, 125],   // #2b547d
  [47, 122, 192],  // #2f7ac0
  [78, 165, 245],  // #4ea5f5
  [158, 212, 255], // #9ed4ff crystal ice
];

const LIGHT_STOPS = [
  [220, 231, 245], // #dce7f5 pale glacial glass
  [173, 201, 236], // #adc9ec
  [105, 162, 228], // #69a2e4
  [34, 118, 214],  // #2276d6
  [0, 78, 168],    // #004ea8 deep apple cobalt
];

function lerpRgb(t: number, theme: 'light' | 'dark'): [number, number, number] {
  const stops = theme === 'dark' ? DARK_STOPS : LIGHT_STOPS;
  const c = Math.max(0, Math.min(1, t));
  const scaled = c * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const local = scaled - idx;
  const a = stops[idx];
  const b = stops[idx + 1];
  return [
    Math.round(a[0] + (b[0] - a[0]) * local),
    Math.round(a[1] + (b[1] - a[1]) * local),
    Math.round(a[2] + (b[2] - a[2]) * local),
  ];
}

function rgbStr(c: [number, number, number]): string {
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function mixWhite(c: [number, number, number], ratio: number): string {
  return `rgb(${Math.round(c[0] + (255 - c[0]) * ratio)}, ${Math.round(c[1] + (255 - c[1]) * ratio)}, ${Math.round(c[2] + (255 - c[2]) * ratio)})`;
}

function shortAuthor(authors: string[]): string {
  const first = authors[0] || 'Anon';
  const parts = first.trim().split(/\s+/);
  const last = parts[parts.length - 1] || first;
  return last.length > 12 ? `${last.slice(0, 11)}…` : last;
}

function shortTitle(title: string, max = 20): string {
  const base = title.split(':')[0].split('(')[0].trim();
  return base.length > max ? `${base.slice(0, max - 1)}…` : base;
}

function curvedPath(x1: number, y1: number, x2: number, y2: number, flip: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const offset = Math.min(24, len * 0.095) * flip;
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
      [paper.id]: { x: CX, y: CY, r: 21 },
    };
    const count = satellites.length || 1;
    satellites.forEach((n, idx) => {
      const angle = -Math.PI / 2 + (idx / count) * Math.PI * 2 + (idx % 2 === 0 ? 0.08 : -0.06);
      const rx = idx % 2 === 0 ? 162 : 132;
      const ry = idx % 2 === 0 ? 118 : 102;
      const r = Math.max(9.5, Math.min(16, 8 + Math.log10(Math.max(10, n.paper.cites)) * 1.55));
      map[n.id] = {
        x: CX + Math.cos(angle) * rx,
        y: CY + Math.sin(angle) * ry,
        r,
      };
    });
    return map;
  }, [paper.id, satellites, CX, CY]);

  const activeSat = satellites.find((s) => s.id === hoveredId) || satellites[0] || null;
  const legendGrad =
    theme === 'dark'
      ? 'linear-gradient(90deg, #29364a 0%, #2f7ac0 50%, #9ed4ff 100%)'
      : 'linear-gradient(90deg, #dce7f5 0%, #69a2e4 52%, #004ea8 100%)';

  const originT = (paper.year - yearBounds.min) / (yearBounds.max - yearBounds.min);
  const originRgb = lerpRgb(originT, theme);
  const originTextFill = theme === 'dark' ? (originT > 0.56 ? '#090c12' : '#f5f7fb') : originT > 0.45 ? '#ffffff' : '#0a0d14';

  // Engraved astrolabe degree ticks (every 15 degrees)
  const ticks = useMemo(() => {
    const arr: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const major = deg % 90 === 0;
      const rOut = 178;
      const rIn = major ? 168 : 173;
      arr.push({
        x1: CX + Math.cos(rad) * rIn,
        y1: CY + Math.sin(rad) * rIn,
        x2: CX + Math.cos(rad) * rOut,
        y2: CY + Math.sin(rad) * rOut,
        major,
      });
    }
    return arr;
  }, [CX, CY]);

  return (
    <div className="home-specimen">
      <div className="specimen-head">
        <div className="specimen-head-left">
          <span className="specimen-dot" aria-hidden="true" />
          <span className="specimen-head-label">ASTROLABE</span>
          <span className="specimen-head-title">{shortTitle(paper.title, 26)}</span>
        </div>
        <button type="button" className="specimen-open-btn" onClick={() => onOpenPaper(paper.id)}>
          <span>完整星图</span>
          <ArrowUpRight size={13} />
        </button>
      </div>

      <div className="specimen-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} className="specimen-svg" aria-label="交互星图天文仪器预览">
          <defs>
            <radialGradient id="spec-aura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity={theme === 'dark' ? '0.2' : '0.13'} />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="spec-origin-grad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor={mixWhite(originRgb, 0.36)} />
              <stop offset="100%" stopColor={rgbStr(originRgb)} />
            </radialGradient>
            {satellites.map((n, i) => {
              const t = (n.paper.year - yearBounds.min) / (yearBounds.max - yearBounds.min);
              const rgb = lerpRgb(t, theme);
              return (
                <radialGradient key={`grad-${n.id}`} id={`spec-sat-${i}`} cx="35%" cy="30%" r="72%">
                  <stop offset="0%" stopColor={mixWhite(rgb, 0.38)} />
                  <stop offset="100%" stopColor={rgbStr(rgb)} />
                </radialGradient>
              );
            })}
          </defs>

          {/* Subtle engraved astrolabe rings & degree crosshairs */}
          <circle cx={CX} cy={CY} r="178" fill="none" stroke="var(--divider)" strokeWidth="1" />
          <ellipse cx={CX} cy={CY} rx="146" ry="108" fill="none" stroke="var(--stroke)" strokeDasharray="2 5" strokeOpacity="0.7" />
          <circle cx={CX} cy={CY} r="64" fill="url(#spec-aura)" />
          <line x1={CX - 188} y1={CY} x2={CX + 188} y2={CY} stroke="var(--divider)" strokeWidth="0.7" />
          <line x1={CX} y1={CY - 184} x2={CX} y2={CY + 184} stroke="var(--divider)" strokeWidth="0.7" />
          {ticks.map((tk, idx) => (
            <line
              key={idx}
              x1={tk.x1}
              y1={tk.y1}
              x2={tk.x2}
              y2={tk.y2}
              stroke="var(--stroke-strong)"
              strokeWidth={tk.major ? 1.2 : 0.7}
              strokeOpacity={tk.major ? 0.65 : 0.35}
            />
          ))}
          <text x={CX} y={CY - 182} textAnchor="middle" className="specimen-deg">0°</text>
          <text x={CX + 196} y={CY + 3} textAnchor="middle" className="specimen-deg">90°</text>
          <text x={CX} y={CY + 189} textAnchor="middle" className="specimen-deg">180°</text>
          <text x={CX - 199} y={CY + 3} textAnchor="middle" className="specimen-deg">270°</text>

          {/* Curved luminous Bezier filaments */}
          {edges.map((e, i) => {
            const pa = positions[e.source];
            const pb = positions[e.target];
            if (!pa || !pb) return null;
            const isActive = hoveredId ? e.source === hoveredId || e.target === hoveredId : e.kind === 'origin';
            const op = hoveredId ? (isActive ? 0.9 : 0.1) : e.kind === 'origin' ? 0.5 : 0.22;
            const stroke = hoveredId && isActive ? 'var(--brand)' : e.kind === 'origin' ? 'var(--stroke-strong)' : 'var(--stroke)';
            return (
              <path
                key={`${e.source}-${e.target}-${i}`}
                d={curvedPath(pa.x, pa.y, pb.x, pb.y, i % 2 === 0 ? 1 : -1)}
                fill="none"
                stroke={stroke}
                strokeWidth={hoveredId && isActive ? 2 : 1.05}
                strokeOpacity={op}
                style={{ transition: 'stroke-opacity 0.18s, stroke 0.18s' }}
              />
            );
          })}

          {/* Spherical luminous satellite stars */}
          {satellites.map((n, i) => {
            const p = positions[n.id];
            if (!p) return null;
            const isHi = hoveredId === n.id;
            const dimmed = hoveredId && !isHi;
            return (
              <g
                key={n.id}
                className="specimen-node"
                style={{ opacity: dimmed ? 0.3 : 1, transition: 'opacity 0.18s ease' }}
                onMouseEnter={() => setHoveredId(n.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onOpenPaper(n.id)}
              >
                {isHi && (
                  <circle cx={p.x} cy={p.y} r={p.r + 6} fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.4" />
                )}
                <circle cx={p.x} cy={p.y} r={p.r} fill={`url(#spec-sat-${i})`} stroke="rgba(255,255,255,0.88)" strokeWidth="1.4" />
                <ellipse cx={p.x - p.r * 0.25} cy={p.y - p.r * 0.3} rx={p.r * 0.38} ry={p.r * 0.22} fill="rgba(255,255,255,0.58)" transform={`rotate(-25 ${p.x - p.r * 0.25} ${p.y - p.r * 0.3})`} style={{ pointerEvents: 'none' }} />
                <text x={p.x} y={p.y + p.r + 13} textAnchor="middle" className={`specimen-label ${isHi ? 'is-active' : ''}`}>
                  {shortAuthor(n.paper.authors)}, {n.paper.year}
                </text>
              </g>
            );
          })}

          {/* Center Origin Brass-Ringed Star */}
          <g className="specimen-node" onClick={() => onOpenPaper(paper.id)}>
            <circle cx={CX} cy={CY} r="31" fill="none" stroke="var(--origin-ink)" strokeOpacity="0.32" strokeWidth="1" strokeDasharray="2 3" />
            <circle cx={CX} cy={CY} r="25.5" fill="none" stroke="var(--origin-ink)" strokeWidth="1.8" />
            <circle cx={CX} cy={CY} r="20.5" fill="url(#spec-origin-grad)" stroke="rgba(255,255,255,0.9)" strokeWidth="1.8" />
            <ellipse cx={CX - 5} cy={CY - 7.5} rx="8" ry="4" fill="rgba(255,255,255,0.48)" transform={`rotate(-20 ${CX - 5} ${CY - 7.5})`} style={{ pointerEvents: 'none' }} />
            <text x={CX} y={CY + 3.5} textAnchor="middle" className="specimen-origin-year" style={{ fill: originTextFill }}>
              {paper.year}
            </text>
            <text x={CX} y={CY + 42} textAnchor="middle" className="specimen-label is-origin">
              {shortTitle(paper.title, 20)}
            </text>
          </g>
        </svg>
      </div>

      <div className="specimen-foot">
        {activeSat ? (
          <div className="specimen-ticker">
            <span className="specimen-rel-badge">{REL_LABELS[activeSat.relation]}</span>
            <span className="specimen-ticker-text" title={activeSat.label}>
              {shortTitle(activeSat.paper.title, 18)} · {activeSat.label}
            </span>
          </div>
        ) : (
          <span className="specimen-ticker-text">悬停星体查看关联脉络</span>
        )}
        <div className="specimen-mini-ramp" title={`年份色标 ${yearBounds.min}–${yearBounds.max}`}>
          <span>{yearBounds.min}</span>
          <i style={{ background: legendGrad }} />
          <span>{yearBounds.max}</span>
        </div>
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
        return paper ? { paper, shortLabel: item.shortLabel, tagNote: item.tagNote } : null;
      }).filter((x): x is { paper: Paper; shortLabel: string; tagNote: string } => Boolean(x)),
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
      {/* Bespoke chiaroscuro astronomical artwork backdrop */}
      <div className="home-art-backdrop" aria-hidden="true" />
      <div className="home-art-vignette" aria-hidden="true" />

      <div className="home-split anim-enter">
        <section className="home-left">
          <div className="home-eyebrow">
            <span className="home-eyebrow-dot" aria-hidden="true" />
            <span>SCIENCE · PHILOSOPHY · LITERATURE · PSYCHOLOGY</span>
          </div>

          <h1 className="home-title">
            Search For Paper,
            <br />
            <span className="home-title-italic">all you need is here</span>
          </h1>

          <p className="home-subtitle">
            跨越理工与人文的全学科免费文献索引，一键展开可交互关联星图。
          </p>

          <div className="home-search-wrap" ref={wrapRef}>
            <form className="home-command-card" role="search" onSubmit={handleSubmit}>
              <div className="home-command-top">
                <Search size={17} className="home-search-icon" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="search"
                  className="home-search-input"
                  placeholder="搜索文学、哲学、心理学、AI、物理或 DOI…"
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
                  <span>构建星图</span>
                  <ArrowRight size={14} />
                </button>
              </div>

              <div className="home-command-bar">
                <div className="home-scope-tabs" role="tablist" aria-label="检索范围">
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

                <div className="home-key-hint">
                  <kbd className="kbd">/</kbd>
                  <span>聚焦</span>
                  <span className="home-key-sep">·</span>
                  <kbd className="kbd">↵</kbd>
                  <span>检索</span>
                </div>
              </div>
            </form>

            {focused && query.trim() && (
              <div className="home-dropdown" role="listbox" aria-label="即时联想">
                {suggestions.length > 0 && (
                  <>
                    <div className="home-dropdown-head">
                      <span>典藏直达星图</span>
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
                            <span>{p.venue}</span>
                            <span>·</span>
                            <span>{p.cites.toLocaleString()} 引</span>
                          </div>
                        </div>
                        <span className="home-dropdown-action">展开星图 →</span>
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

          {/* 2x2 Cross-Disciplinary Landmark Switcher */}
          <div className="home-landmarks">
            {landmarks.map(({ paper: p, shortLabel, tagNote }) => (
              <button
                key={p.id}
                type="button"
                className={`home-landmark-card ${activePreview?.id === p.id ? 'is-active' : ''}`}
                onMouseEnter={() => setPreviewId(p.id)}
                onFocus={() => setPreviewId(p.id)}
                onClick={() => onNavigate({ page: 'paper', id: p.id })}
              >
                <div className="home-landmark-top">
                  <span>{tagNote}</span>
                  <span className="home-landmark-year">{p.year}</span>
                </div>
                <div className="home-landmark-title">{shortLabel}</div>
              </button>
            ))}
          </div>

          <div className="home-topics-row">
            <span className="home-topics-label">探索领域：</span>
            {QUICK_TOPICS.map((t) => (
              <button
                key={t.label}
                type="button"
                className="home-topic-link"
                onClick={() => onNavigate({ page: 'explore', query: t.query, mode: 'openalex' })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <aside className="home-right" aria-label="天文星图实时预览">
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
        <span>PaperLens Observatory · Crossref / DOAJ / Europe PMC · {CATALOG_STATS.asOf}</span>
        <button type="button" className="home-footer-btn" onClick={onOpenMetrics}>
          数据与指标说明
        </button>
      </footer>
    </main>
  );
}
