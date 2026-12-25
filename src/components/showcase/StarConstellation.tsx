import { useEffect, useMemo, useRef, useState } from 'react';
import { DOMAINS } from '../../data/domains';
import type { Paper } from '../../types/paper';
import { buildCuratedStarNodes, fetchLiveRelatedPapers, type StarLinkNode } from '../../utils/search';

interface StarConstellationProps {
  paper: Paper;
  compareIds: string[];
  onOpenPaper: (id: string) => void;
  onToggleCompare: (id: string) => void;
}

const REL_META: Record<
  StarLinkNode['relation'],
  { label: string; colorVar: string; radiusRatio: number }
> = {
  foundation: { label: '思想溯源', colorVar: 'var(--slate)', radiusRatio: 0.62 },
  peer: { label: '同期对照', colorVar: 'var(--accent-amber)', radiusRatio: 0.72 },
  descendant: { label: '后续演进', colorVar: 'var(--brand)', radiusRatio: 0.64 },
  cross: { label: '跨界共振', colorVar: 'var(--accent-violet)', radiusRatio: 0.84 },
};

interface Pos {
  x: number;
  y: number;
}

const CX = 360;
const CY = 250;
const MAX_R = 205;

function computeInitialPositions(nodes: StarLinkNode[]): Record<string, Pos> {
  const pos: Record<string, Pos> = {};
  const count = nodes.length || 1;
  // Distribute satellites artfully around the astrolabe rings with angular balance
  nodes.forEach((n, idx) => {
    const baseAngle = -Math.PI / 2 + (idx / count) * Math.PI * 2;
    const jitterAngle = baseAngle + ((idx % 2 === 0 ? 1 : -1) * 0.08);
    const meta = REL_META[n.relation];
    const r = MAX_R * (meta.radiusRatio - (n.strength - 0.6) * 0.14);
    pos[n.id] = {
      x: CX + Math.cos(jitterAngle) * r,
      y: CY + Math.sin(jitterAngle) * r,
    };
  });
  return pos;
}

function shortTitle(title: string, max = 18): string {
  const base = title.split(':')[0].split('(')[0].trim();
  return base.length > max ? `${base.slice(0, max - 1)}…` : base;
}

function nodeRadius(cites: number): number {
  const r = 7 + Math.log10(Math.max(10, cites + 10)) * 2.4;
  return Math.max(9, Math.min(18, r));
}

export function StarConstellation({
  paper,
  compareIds,
  onOpenPaper,
  onToggleCompare,
}: StarConstellationProps) {
  const [allNodes, setAllNodes] = useState<StarLinkNode[]>(() => buildCuratedStarNodes(paper));
  const [loadingLive, setLoadingLive] = useState(false);
  const [filterRel, setFilterRel] = useState<'all' | StarLinkNode['relation']>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [positions, setPositions] = useState<Record<string, Pos>>({});
  const [zoom, setZoom] = useState(1);

  const svgRef = useRef<SVGSVGElement>(null);
  const draggingRef = useRef<{ id: string; moved: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    const initial = buildCuratedStarNodes(paper);
    setAllNodes(initial);
    setPositions(computeInitialPositions(initial));
    setSelectedId(initial[0]?.id ?? null);
    setFilterRel('all');
    setZoom(1);

    if (paper.source !== 'curated') {
      setLoadingLive(true);
      fetchLiveRelatedPapers(paper).then((live) => {
        if (!active) return;
        setAllNodes(live);
        setPositions(computeInitialPositions(live));
        setSelectedId(live[0]?.id ?? null);
        setLoadingLive(false);
      });
    } else {
      setLoadingLive(false);
    }

    return () => {
      active = false;
    };
  }, [paper]);

  const visibleNodes = useMemo(
    () => (filterRel === 'all' ? allNodes : allNodes.filter((n) => n.relation === filterRel)),
    [allNodes, filterRel]
  );

  // Subtle inter-satellite links between nodes sharing the same domain or concepts
  const secondaryEdges = useMemo(() => {
    const edges: Array<{ a: string; b: string }> = [];
    for (let i = 0; i < visibleNodes.length; i++) {
      for (let j = i + 1; j < visibleNodes.length; j++) {
        const na = visibleNodes[i];
        const nb = visibleNodes[j];
        const sameCat = na.paper.category === nb.paper.category;
        const conceptHit = na.sharedConcepts.some((c) => nb.sharedConcepts.includes(c));
        if (sameCat && conceptHit && edges.length < 10) {
          edges.push({ a: na.id, b: nb.id });
        }
      }
    }
    return edges;
  }, [visibleNodes]);

  const activeNode =
    visibleNodes.find((n) => n.id === hoveredId) ||
    visibleNodes.find((n) => n.id === selectedId) ||
    visibleNodes[0] ||
    null;

  const counts = useMemo(() => {
    const c = { all: allNodes.length, foundation: 0, peer: 0, descendant: 0, cross: 0 };
    allNodes.forEach((n) => {
      c[n.relation] += 1;
    });
    return c;
  }, [allNodes]);

  // Smooth SVG coordinate dragging
  const clientToSvg = (clientX: number, clientY: number): Pos => {
    const svg = svgRef.current;
    if (!svg) return { x: CX, y: CY };
    const rect = svg.getBoundingClientRect();
    const vbW = 720 / zoom;
    const vbH = 500 / zoom;
    const vbX = CX - vbW / 2;
    const vbY = CY - vbH / 2;
    return {
      x: vbX + ((clientX - rect.left) / rect.width) * vbW,
      y: vbY + ((clientY - rect.top) / rect.height) * vbH,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    const pt = clientToSvg(e.clientX, e.clientY);
    const clampedX = Math.max(54, Math.min(666, pt.x));
    const clampedY = Math.max(46, Math.min(454, pt.y));
    draggingRef.current.moved = true;
    const dragId = draggingRef.current.id;
    setPositions((prev) => ({ ...prev, [dragId]: { x: clampedX, y: clampedY } }));
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const vbW = 720 / zoom;
  const vbH = 500 / zoom;
  const viewBox = `${CX - vbW / 2} ${CY - vbH / 2} ${vbW} ${vbH}`;

  return (
    <div className="star-plate">
      {/* Plate Toolbar */}
      <div className="star-toolbar">
        <div className="star-filter-tabs" role="tablist" aria-label="关系维度筛选">
          <button type="button" className={filterRel === 'all' ? 'is-active' : ''} onClick={() => setFilterRel('all')}>
            全部 ({counts.all})
          </button>
          {(['foundation', 'peer', 'descendant', 'cross'] as const).map((rel) =>
            counts[rel] > 0 ? (
              <button
                key={rel}
                type="button"
                className={filterRel === rel ? 'is-active' : ''}
                onClick={() => setFilterRel(rel)}
              >
                {REL_META[rel].label} ({counts[rel]})
              </button>
            ) : null
          )}
        </div>

        <div className="star-controls">
          <span className="star-hint">{loadingLive ? '正在探测真实关联星系…' : '可拖拽星体 · 双击跳转'}</span>
          <button type="button" className="star-ctrl-btn" onClick={() => setZoom((z) => Math.min(1.5, z + 0.15))} aria-label="放大星图">+</button>
          <button type="button" className="star-ctrl-btn" onClick={() => setZoom((z) => Math.max(0.75, z - 0.15))} aria-label="缩小星图">−</button>
          <button
            type="button"
            className="star-ctrl-btn"
            onClick={() => {
              setZoom(1);
              setPositions(computeInitialPositions(allNodes));
            }}
          >
            重置
          </button>
        </div>
      </div>

      <div className="star-layout">
        {/* Celestial Astrolabe Interactive SVG */}
        <div className="star-stage">
          <svg
            ref={svgRef}
            viewBox={viewBox}
            className="star-svg"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            aria-label="论文关联星状图谱"
          >
            {/* Concentric orbital rings & degree hairlines */}
            <circle cx={CX} cy={CY} r={MAX_R * 0.42} fill="none" stroke="var(--divider)" strokeDasharray="2 4" />
            <circle cx={CX} cy={CY} r={MAX_R * 0.68} fill="none" stroke="var(--stroke)" strokeDasharray="3 5" />
            <circle cx={CX} cy={CY} r={MAX_R * 0.94} fill="none" stroke="var(--divider)" />

            <line x1={CX - MAX_R - 18} y1={CY} x2={CX + MAX_R + 18} y2={CY} stroke="var(--divider)" />
            <line x1={CX} y1={CY - MAX_R - 14} x2={CX} y2={CY + MAX_R + 14} stroke="var(--divider)" />

            <text x={CX + 6} y={CY - MAX_R - 6} fontSize="9" fontFamily="var(--font-mono)" fill="var(--faint)">0° · 源流</text>
            <text x={CX + MAX_R + 8} y={CY + 3} fontSize="9" fontFamily="var(--font-mono)" fill="var(--faint)">90°</text>
            <text x={CX + 6} y={CY + MAX_R + 16} fontSize="9" fontFamily="var(--font-mono)" fill="var(--faint)">180°</text>
            <text x={CX - MAX_R - 30} y={CY + 3} fontSize="9" fontFamily="var(--font-mono)" fill="var(--faint)">270°</text>

            {/* Secondary faint mesh between related satellites */}
            {secondaryEdges.map(({ a, b }) => {
              const pa = positions[a];
              const pb = positions[b];
              if (!pa || !pb) return null;
              const hi = activeNode && (activeNode.id === a || activeNode.id === b);
              return (
                <line
                  key={`sec-${a}-${b}`}
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke={hi ? 'var(--brand)' : 'var(--stroke)'}
                  strokeWidth={hi ? 1.1 : 0.7}
                  strokeOpacity={hi ? 0.45 : 0.35}
                  strokeDasharray="2 3"
                />
              );
            })}

            {/* Primary rays from Center Star to each Satellite Star */}
            {visibleNodes.map((n) => {
              const p = positions[n.id];
              if (!p) return null;
              const isActive = activeNode?.id === n.id;
              const meta = REL_META[n.relation];
              return (
                <line
                  key={`ray-${n.id}`}
                  x1={CX}
                  y1={CY}
                  x2={p.x}
                  y2={p.y}
                  stroke={isActive ? meta.colorVar : 'var(--stroke-strong)'}
                  strokeWidth={isActive ? 2.2 : 1}
                  strokeOpacity={activeNode ? (isActive ? 0.95 : 0.28) : 0.65}
                />
              );
            })}

            {/* Center Focal Paper Star */}
            <g className="star-center-node">
              <circle cx={CX} cy={CY} r="32" fill="var(--brand-soft)" />
              <circle cx={CX} cy={CY} r="20" fill="var(--ink)" stroke="var(--brand)" strokeWidth="2" />
              <text x={CX} y={CY + 4} textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono)" fontWeight="600" fill="var(--bg)">
                {paper.year}
              </text>
              <text x={CX} y={CY + 42} textAnchor="middle" fontSize="11.5" fontFamily="var(--font-serif)" fontWeight="600" fill="var(--ink)">
                {shortTitle(paper.title, 22)}
              </text>
            </g>

            {/* Satellite Draggable Paper Stars */}
            {visibleNodes.map((n) => {
              const p = positions[n.id];
              if (!p) return null;
              const r = nodeRadius(n.paper.cites);
              const meta = REL_META[n.relation];
              const isActive = activeNode?.id === n.id;
              return (
                <g
                  key={n.id}
                  className="star-node"
                  style={{ opacity: activeNode && !isActive ? 0.78 : 1 }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as SVGGElement).setPointerCapture?.(e.pointerId);
                    draggingRef.current = { id: n.id, moved: false };
                    setSelectedId(n.id);
                  }}
                  onMouseEnter={() => setHoveredId(n.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onDoubleClick={() => onOpenPaper(n.id)}
                >
                  {isActive && <circle cx={p.x} cy={p.y} r={r + 7} fill="none" stroke={meta.colorVar} strokeWidth="1.2" strokeDasharray="2 2" />}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r}
                    fill={isActive ? meta.colorVar : 'var(--surface)'}
                    stroke={meta.colorVar}
                    strokeWidth={isActive ? 2.2 : 1.5}
                  />
                  <circle cx={p.x} cy={p.y} r={2.5} fill={isActive ? 'var(--brand-contrast)' : meta.colorVar} />
                  <text
                    x={p.x}
                    y={p.y + r + 15}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontFamily="var(--font-serif)"
                    fontWeight={isActive ? '700' : '600'}
                    fill={isActive ? 'var(--ink)' : 'var(--ink-secondary)'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {shortTitle(n.paper.title, 16)}
                  </text>
                  <text
                    x={p.x}
                    y={p.y + r + 26}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                    fill="var(--faint)"
                    style={{ pointerEvents: 'none' }}
                  >
                    {n.paper.year} · {REL_META[n.relation].label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right / Bottom Connection-Point Inspector */}
        <aside className="star-inspector" aria-label="关联点剖析">
          <div className="star-insp-kicker">CONNECTION ANALYSIS · 关联点剖析</div>
          {activeNode ? (
            <>
              <div className="star-insp-rel" style={{ color: REL_META[activeNode.relation].colorVar }}>
                {REL_META[activeNode.relation].label} · {DOMAINS[activeNode.paper.category].label}
              </div>
              <h4 className="star-insp-title">{activeNode.paper.title}</h4>
              <div className="star-insp-meta">
                <span>{activeNode.paper.venue}</span>
                <span>{activeNode.paper.year}</span>
                <span>引用 {activeNode.paper.cites.toLocaleString()}</span>
              </div>

              <div className="star-insp-block">
                <div className="star-insp-label">核心关联点</div>
                <p>{activeNode.label}</p>
              </div>

              {activeNode.sharedConcepts.length > 0 && (
                <div className="star-insp-block">
                  <div className="star-insp-label">交集概念</div>
                  <div className="star-insp-concepts">
                    {activeNode.sharedConcepts.slice(0, 4).map((c) => (
                      <span key={c} className="star-concept-tag">{c}</span>
                    ))}
                  </div>
                </div>
              )}

              <p className="star-insp-brief">{activeNode.paper.brief}</p>

              <div className="star-insp-actions">
                <button type="button" className="btn-primary" onClick={() => onOpenPaper(activeNode.id)}>
                  前往精读星图 →
                </button>
                <button type="button" className="btn-secondary" onClick={() => onToggleCompare(activeNode.id)}>
                  {compareIds.includes(activeNode.id) ? '已选对比' : '加入对比'}
                </button>
              </div>
            </>
          ) : (
            <p className="star-insp-brief">点击或悬停左侧星体，查看该文献与当前论文的学术关联。</p>
          )}
        </aside>
      </div>

      {/* Legend strip */}
      <div className="star-legend">
        {(['foundation', 'peer', 'descendant', 'cross'] as const).map((rel) => (
          <span key={rel} className="star-legend-item">
            <i className="star-legend-dot" style={{ background: REL_META[rel].colorVar }} />
            {REL_META[rel].label}
          </span>
        ))}
        <span className="star-legend-note">节点大小按累计引用对数比例映射</span>
      </div>
    </div>
  );
}
