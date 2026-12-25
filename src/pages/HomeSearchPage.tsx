import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG_PAPERS, CATALOG_STATS, getPaperById } from '../data/catalog';
import { DOMAINS } from '../data/domains';
import type { Paper, RouteState } from '../types/paper';
import { buildCuratedStarNodes, buildStarGraphEdges, type StarLinkNode } from '../utils/search';
import { scorePaperMatch } from '../utils/search';

interface HomeSearchPageProps {
  theme: 'light' | 'dark';
  onNavigate: (route: RouteState) => void;
  onOpenMetrics: () => void;
}

const LANDMARKS: Array<{ id: string; shortLabel: string }> = [
  { id: '1706.03762', shortLabel: 'Attention Is All You Need' },
  { id: 'W3177828909', shortLabel: 'AlphaFold 2' },
  { id: 'W2156607853', shortLabel: 'CRISPR-Cas9' },
  { id: '2501.12948', shortLabel: 'DeepSeek-R1' },
];

const QUICK_TOPICS = [
  { label: '量子计算', query: 'quantum computing' },
  { label: '因果推断', query: 'causal inference' },
  { label: '扩散模型', query: 'diffusion model' },
  { label: '石墨烯', query: 'graphene' },
];

const REL_LABELS: Record<StarLinkNode['relation'], string> = {
  foundation: '前置基石',
  peer: '同期对照',
  descendant: '后续演进',
  cross: '跨界共振',
};

const LIGHT_STOPS = [
  [219, 230, 234],
  [167, 197, 207],
  [98, 146, 164],
  [42, 95, 120],
  [16, 55, 77],
];

const DARK_STOPS = [
  [41, 53, 72],
  [49, 92, 112],
  [45, 131, 158],
  [59, 178, 201],
  [126, 232, 250],
];

function lerpNodeColor(t: number, theme: 'light' | 'dark'): string {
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

  const W = 500;
  const H = 370;
  const CX = W / 2;
  const CY = H / 2 - 6;

  const yearBounds = useMemo(() => {
    const yrs = [paper.year, ...satellites.map((s) => s.paper.year)];
    const min = Math.min(...yrs);
    const max = Math.max(...yrs);
    return { min, max: max === min ? min + 1 : max };
  }, [paper.year, satellites]);

  // Deterministic organic elliptical layout for instant, overlap-free preview
  const positions = useMemo(() => {
    const map: Record<string, { x: number; y: number; r: number }> = {
      [paper.id]: { x: CX, y: CY, r: 21 },
    };
    const count = satellites.length || 1;
    satellites.forEach((n, idx) => {
      const angle = -Math.PI / 2 + (idx / count) * Math.PI * 2 + (idx % 2 === 0 ? 0.09 : -0.07);
      const rx = idx % 2 === 0 ? 156 : 126;
      const ry = idx % 2 === 0 ? 112 : 98;
      const r = Math.max(9.5, Math.min(16, 8 + Math.log10(Math.max(10, n.paper.cites)) * 1.6));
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
      ? 'linear-gradient(90deg, #293548 0%, #2d839e 55%, #7ee8fa 100%)'
      : 'linear-gradient(90deg, #dbe6ea 0%, #6292a4 55%, #10374d 100%)';

  return (
    <div className="home-specimen">
      <div className="specimen-head">
        <div className="specimen-head-left">
          <span className="specimen-dot" aria-hidden="true" />
          <span className="specimen-head-label">LIVE SPECIMEN</span>
          <span className="specimen-head-title">{shortTitle(paper.title, 26)}</span>
        </div>
        <button
          type="button"
          className="specimen-open-btn"
          onClick={() => onOpenPaper(paper.id)}
        >
          <span>完整星图</span>
          <ArrowUpRight size={13} />
        </button>
      </div>

      <div className="specimen-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} className="specimen-svg" aria-label="交互星图实时预览">
          {/* Subtle architectural concentric reference ring */}
          <ellipse cx={CX} cy={CY} rx="142" ry="105" fill="none" stroke="var(--divider)" strokeDasharray="3 5" />

          {/* Curved Bezier edges */}
          {edges.map((e, i) => {
            const pa = positions[e.source];
            const pb = positions[e.target];
            if (!pa || !pb) return null;
            const isActive = hoveredId ? e.source === hoveredId || e.target === hoveredId : e.kind === 'origin';
            const op = hoveredId ? (isActive ? 0.85 : 0.12) : e.kind === 'origin' ? 0.48 : 0.22;
            const stroke = hoveredId && isActive ? 'var(--brand)' : 'var(--stroke-strong)';
            return (
              <path
                key={`${e.source}-${e.target}-${i}`}
                d={curvedPath(pa.x, pa.y, pb.x, pb.y, i % 2 === 0 ? 1 : -1)}
                fill="none"
                stroke={stroke}
                strokeWidth={hoveredId && isActive ? 2 : 1.1}
                strokeOpacity={op}
                style={{ transition: 'stroke-opacity 0.18s, stroke 0.18s' }}
              />
            );
          })}

          {/* Satellite nodes */}
          {satellites.map((n) => {
            const p = positions[n.id];
            if (!p) return null;
            const t = (n.paper.year - yearBounds.min) / (yearBounds.max - yearBounds.min);
            const fill = lerpNodeColor(t, theme);
            const isHi = hoveredId === n.id;
            const dimmed = hoveredId && !isHi;
            return (
              <g
                key={n.id}
                className="specimen-node"
                style={{ opacity: dimmed ? 0.35 : 1, transition: 'opacity 0.18s ease' }}
                onMouseEnter={() => setHoveredId(n.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onOpenPaper(n.id)}
              >
                {isHi && (
                  <circle cx={p.x} cy={p.y} r={p.r + 5} fill="var(--brand-soft)" stroke="var(--brand)" strokeWidth="1.5" />
                )}
                <circle cx={p.x} cy={p.y} r={p.r} fill={fill} stroke="var(--surface)" strokeWidth="2" />
                <circle cx={p.x} cy={p.y} r={Math.max(1, p.r - 1.5)} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
                <text x={p.x} y={p.y + p.r + 12} textAnchor="middle" className={`specimen-label ${isHi ? 'is-active' : ''}`}>
                  {shortAuthor(n.paper.authors)}, {n.paper.year}
                </text>
              </g>
            );
          })}

          {/* Center Origin node */}
          {(() => {
            const originT = (paper.year - yearBounds.min) / (yearBounds.max - yearBounds.min);
            const originTextFill = theme === 'dark' ? (originT > 0.45 ? '#0b1120' : '#f8fafc') : (originT > 0.45 ? '#ffffff' : '#0f172a');
            return (
              <g className="specimen-node" onClick={() => onOpenPaper(paper.id)}>
                <circle cx={CX} cy={CY} r="28" fill="var(--origin-bg)" fillOpacity="0.65" />
                <circle cx={CX} cy={CY} r="25" fill="none" stroke="var(--origin-ink)" strokeWidth="1.8" />
                <circle cx={CX} cy={CY} r="20" fill={lerpNodeColor(originT, theme)} stroke="var(--surface)" strokeWidth="2" />
                <text x={CX} y={CY + 3.5} textAnchor="middle" className="specimen-origin-year" style={{ fill: originTextFill }}>
                  {paper.year}
                </text>
                <text x={CX} y={CY + 39} textAnchor="middle" className="specimen-label is-origin">
                  {shortTitle(paper.title, 18)}
                </text>
              </g>
            );
          })()}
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
          <span className="specimen-ticker-text">悬停节点查看关联关系</span>
        )}
        <div className="specimen-mini-ramp" title={`年份渐变 ${yearBounds.min}–${yearBounds.max}`}>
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
        return paper ? { paper, shortLabel: item.shortLabel } : null;
      }).filter((x): x is { paper: Paper; shortLabel: string } => Boolean(x)),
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
      <div className="home-dot-bg" aria-hidden="true" />

      <div className="home-split anim-enter">
        {/* Left Column: Editorial Command Stage */}
        <section className="home-left">
          <div className="home-eyebrow">
            <span className="home-eyebrow-dot" aria-hidden="true" />
            <span>CROSSREF · DOAJ · EUROPE PMC · OPEN ACCESS</span>
          </div>

          <h1 className="home-title">
            Search For Paper,
            <br />
            <span className="home-title-italic">all you need is here</span>
          </h1>

          <p className="home-subtitle">
            全学科免费学术检索，一键生成交互式关联星图与精读图版。
          </p>

          {/* Two-Row Unified Perplexity/Raycast Command Card */}
          <div className="home-search-wrap" ref={wrapRef}>
            <form className="home-command-card" role="search" onSubmit={handleSubmit}>
              <div className="home-command-top">
                <Search size={17} className="home-search-icon" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="search"
                  className="home-search-input"
                  placeholder="搜索论文标题、关键词、作者、DOI 或 arXiv…"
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

          {/* Interactive 2x2 Landmark Switcher (syncs with right specimen!) */}
          <div className="home-landmarks">
            {landmarks.map(({ paper: p, shortLabel }) => (
              <button
                key={p.id}
                type="button"
                className={`home-landmark-card ${activePreview?.id === p.id ? 'is-active' : ''}`}
                onMouseEnter={() => setPreviewId(p.id)}
                onFocus={() => setPreviewId(p.id)}
                onClick={() => onNavigate({ page: 'paper', id: p.id })}
              >
                <div className="home-landmark-top">
                  <span>{DOMAINS[p.category].label}</span>
                  <span className="home-landmark-year">{p.year}</span>
                </div>
                <div className="home-landmark-title">{shortLabel}</div>
              </button>
            ))}
          </div>

          <div className="home-topics-row">
            <span className="home-topics-label">热门课题：</span>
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

        {/* Right Column: Live Interactive Star-Graph Specimen */}
        <aside className="home-right" aria-label="星图实时预览">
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
        <span>PaperLens · 免费开放学术检索索引 · {CATALOG_STATS.asOf}</span>
        <button type="button" className="home-footer-btn" onClick={onOpenMetrics}>
          数据与指标说明
        </button>
      </footer>
    </main>
  );
}
