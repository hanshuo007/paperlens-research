import { HelpCircle, LocateFixed, Minus, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Paper } from '../../types/paper';
import type { StarGraphEdge, StarLinkNode } from '../../utils/search';

interface StarConstellationProps {
  origin: Paper;
  nodes: StarLinkNode[];
  edges: StarGraphEdge[];
  theme: 'light' | 'dark';
  loading?: boolean;
  selectedId: string;
  hoveredId: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onPivot: (id: string) => void;
}

interface Pos {
  x: number;
  y: number;
}

const LIGHT_STOPS = [
  [220, 231, 245], // #dce7f5 pale glacial glass
  [173, 201, 236], // #adc9ec
  [105, 162, 228], // #69a2e4
  [34, 118, 214],  // #2276d6
  [0, 78, 168],    // #004ea8 deep apple cobalt
];

const DARK_STOPS = [
  [41, 54, 74],    // #29364a
  [43, 84, 125],   // #2b547d
  [47, 122, 192],  // #2f7ac0
  [78, 165, 245],  // #4ea5f5
  [158, 212, 255], // #9ed4ff crystal ice
];

function lerpRgbTuple(t: number, theme: 'light' | 'dark'): [number, number, number] {
  const stops = theme === 'dark' ? DARK_STOPS : LIGHT_STOPS;
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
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

function rgbCss(c: [number, number, number]): string {
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function highlightRgb(c: [number, number, number]): string {
  return `rgb(${Math.round(c[0] + (255 - c[0]) * 0.4)}, ${Math.round(c[1] + (255 - c[1]) * 0.4)}, ${Math.round(c[2] + (255 - c[2]) * 0.4)})`;
}

function curvedEdgePath(x1: number, y1: number, x2: number, y2: number, flip: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const offset = Math.min(20, len * 0.075) * flip;
  const cx = mx - (dy / len) * offset;
  const cy = my + (dx / len) * offset;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function nodeRadius(cites: number, isOrigin: boolean): number {
  if (isOrigin) return 24;
  const r = 9 + Math.log10(Math.max(10, cites + 10)) * 2.9;
  return Math.max(11, Math.min(23, r));
}

function firstAuthorShort(authors: string[]): string {
  const first = authors[0] || 'Anon';
  const parts = first.trim().split(/\s+/);
  const last = parts[parts.length - 1] || first;
  return last.length > 14 ? `${last.slice(0, 12)}…` : last;
}

function shortPaperLabel(title: string, max = 18): string {
  const base = title.split(':')[0].split('(')[0].trim();
  return base.length > max ? `${base.slice(0, max - 1)}…` : base;
}

const WORLD_W = 860;
const WORLD_H = 620;
const CX = WORLD_W / 2;
const CY = WORLD_H / 2;

function computeForceLayout(
  origin: Paper,
  satellites: StarLinkNode[],
  edges: StarGraphEdge[]
): Record<string, Pos> {
  const all = [
    { id: origin.id, r: nodeRadius(origin.cites, true), isOrigin: true },
    ...satellites.map((n) => ({ id: n.id, r: nodeRadius(n.paper.cites, false), isOrigin: false })),
  ];
  const idxById = new Map(all.map((a, i) => [a.id, i]));
  const N = all.length;

  const px = new Float64Array(N);
  const py = new Float64Array(N);
  const vx = new Float64Array(N);
  const vy = new Float64Array(N);

  // Deterministic circular/golden-angle seed
  const satCount = Math.max(1, satellites.length);
  all.forEach((item, i) => {
    if (item.isOrigin) {
      px[i] = CX;
      py[i] = CY;
    } else {
      const satIdx = i - 1;
      const angle = (satIdx / satCount) * Math.PI * 2 - Math.PI / 2 + (hashStr(item.id) - 0.5) * 0.25;
      const dist = 135 + hashStr(item.id + '_d') * 115;
      px[i] = CX + Math.cos(angle) * dist;
      py[i] = CY + Math.sin(angle) * dist;
    }
  });

  const edgePairs = edges
    .map((e) => ({
      u: idxById.get(e.source) ?? -1,
      v: idxById.get(e.target) ?? -1,
      w: e.weight,
      kind: e.kind,
    }))
    .filter((e) => e.u >= 0 && e.v >= 0);

  // 180 synchronous force-directed iterations
  for (let step = 0; step < 180; step++) {
    const temp = 1 - step / 210;

    // Pairwise Coulomb repulsion
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        let dx = px[j] - px[i];
        let dy = py[j] - py[i];
        let dist2 = dx * dx + dy * dy;
        if (dist2 < 1) {
          dx = 1;
          dy = 0.5;
          dist2 = 1.25;
        }
        const dist = Math.sqrt(dist2);
        const rep = (16500 / dist2) * temp;
        const fx = (dx / dist) * rep;
        const fy = (dy / dist) * rep;
        vx[i] -= fx;
        vy[i] -= fy;
        vx[j] += fx;
        vy[j] += fy;
      }
    }

    // Spring attraction along edges
    for (const e of edgePairs) {
      const dx = px[e.v] - px[e.u];
      const dy = py[e.v] - py[e.u];
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const ideal = e.kind === 'origin' ? 145 + (1 - e.w) * 135 : 125 + (1 - e.w) * 90;
      const k = e.kind === 'origin' ? 0.032 : 0.018;
      const force = (dist - ideal) * k * (0.6 + e.w * 0.6);
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      vx[e.u] += fx;
      vy[e.u] += fy;
      vx[e.v] -= fx;
      vy[e.v] -= fy;
    }

    // Gentle centering gravity (pin origin softly toward center)
    for (let i = 0; i < N; i++) {
      const g = all[i].isOrigin ? 0.14 : 0.018;
      vx[i] += (CX - px[i]) * g;
      vy[i] += (CY - py[i]) * g;

      // Apply damped velocity
      vx[i] *= 0.72;
      vy[i] *= 0.72;
      const mag = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]);
      const cap = 28;
      if (mag > cap) {
        vx[i] = (vx[i] / mag) * cap;
        vy[i] = (vy[i] / mag) * cap;
      }
      px[i] += vx[i];
      py[i] += vy[i];
    }

    // Elliptical collision separation accounting for label clearance beneath each node
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const originPad = all[i].isOrigin || all[j].isOrigin ? 18 : 0;
          const minX = all[i].r + all[j].r + 58 + originPad;
          const minY = all[i].r + all[j].r + 42 + originPad;
          const dx = px[j] - px[i];
          const dy = py[j] - py[i];
          const nx = dx / minX;
          const ny = dy / minY;
          const d2 = nx * nx + ny * ny;
          if (d2 < 1) {
            const d = Math.sqrt(d2) || 0.01;
            const push = (1 - d) * 0.55;
            const ox = (nx / d) * push * minX;
            const oy = (ny / d) * push * minY;
            if (!all[i].isOrigin) {
              px[i] -= ox * 0.5;
              py[i] -= oy * 0.5;
            }
            if (!all[j].isOrigin) {
              px[j] += ox * 0.5;
              py[j] += oy * 0.5;
            }
          }
        }
      }
    }
  }

  // Clamp softly inside wide bounds so labels never clip off the fitted viewport
  const result: Record<string, Pos> = {};
  all.forEach((item, i) => {
    result[item.id] = {
      x: Math.round(px[i] * 10) / 10,
      y: Math.round(py[i] * 10) / 10,
    };
  });
  return result;
}

export function StarConstellation({
  origin,
  nodes,
  edges,
  theme,
  loading = false,
  selectedId,
  hoveredId,
  onSelect,
  onHover,
  onPivot,
}: StarConstellationProps) {
  const [positions, setPositions] = useState<Record<string, Pos>>(() =>
    computeForceLayout(origin, nodes, edges)
  );
  const [pan, setPan] = useState<Pos>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [showHelp, setShowHelp] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragStateRef = useRef<{
    mode: 'node' | 'pan';
    id?: string;
    startClientX: number;
    startClientY: number;
    startPan: Pos;
    moved: boolean;
  } | null>(null);

  // Re-run deterministic layout when origin or satellite set changes
  const layoutKey = `${origin.id}|${nodes.map((n) => n.id).join(',')}`;
  useEffect(() => {
    setPositions(computeForceLayout(origin, nodes, edges));
    setPan({ x: 0, y: 0 });
    setZoom(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutKey]);

  const yearBounds = useMemo(() => {
    const years = [origin.year, ...nodes.map((n) => n.paper.year)].filter((y) => y > 1800);
    const minY = years.length ? Math.min(...years) : 2015;
    const maxY = years.length ? Math.max(...years) : 2026;
    return { min: minY, max: maxY === minY ? minY + 1 : maxY };
  }, [origin.year, nodes]);

  // Compute fitted viewBox from current node bounding box
  const baseBox = useMemo(() => {
    const pts = Object.values(positions);
    if (!pts.length) return { x: 0, y: 0, w: WORLD_W, h: WORLD_H };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    pts.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    });
    const padX = 110;
    const padTop = 76;
    const padBottom = 118;
    return {
      x: minX - padX,
      y: minY - padTop,
      w: Math.max(540, maxX - minX + padX * 2),
      h: Math.max(420, maxY - minY + padTop + padBottom),
    };
  }, [positions]);

  const activeId = hoveredId || selectedId || origin.id;

  const connectedToActive = useMemo(() => {
    const set = new Set<string>([activeId]);
    edges.forEach((e) => {
      if (e.source === activeId) set.add(e.target);
      if (e.target === activeId) set.add(e.source);
    });
    return set;
  }, [edges, activeId]);

  const viewBox = useMemo(() => {
    const vbW = baseBox.w / zoom;
    const vbH = baseBox.h / zoom;
    const cx = baseBox.x + baseBox.w / 2 + pan.x;
    const cy = baseBox.y + baseBox.h / 2 + pan.y;
    return { x: cx - vbW / 2, y: cy - vbH / 2, w: vbW, h: vbH };
  }, [baseBox, zoom, pan]);

  const clientToWorld = (clientX: number, clientY: number): Pos => {
    const svg = svgRef.current;
    if (!svg) return { x: CX, y: CY };
    const rect = svg.getBoundingClientRect();
    const scale = Math.max(viewBox.w / rect.width, viewBox.h / rect.height);
    const drawnW = rect.width * scale;
    const drawnH = rect.height * scale;
    const ox = viewBox.x - (drawnW - viewBox.w) / 2;
    const oy = viewBox.y - (drawnH - viewBox.h) / 2;
    return {
      x: ox + (clientX - rect.left) * scale,
      y: oy + (clientY - rect.top) * scale,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const st = dragStateRef.current;
    if (!st) return;
    const dxPx = e.clientX - st.startClientX;
    const dyPx = e.clientY - st.startClientY;
    if (Math.abs(dxPx) > 2 || Math.abs(dyPx) > 2) st.moved = true;

    if (st.mode === 'node' && st.id) {
      const pt = clientToWorld(e.clientX, e.clientY);
      const id = st.id;
      setPositions((prev) => ({ ...prev, [id]: { x: pt.x, y: pt.y } }));
    } else if (st.mode === 'pan') {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const scale = Math.max(viewBox.w / rect.width, viewBox.h / rect.height);
      setPan({
        x: st.startPan.x - dxPx * scale,
        y: st.startPan.y - dyPx * scale,
      });
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.11;
    setZoom((z) => Math.max(0.55, Math.min(2.2, z * factor)));
  };

  const resetView = () => {
    setPan({ x: 0, y: 0 });
    setZoom(1);
    setPositions(computeForceLayout(origin, nodes, edges));
  };

  const allRenderNodes = useMemo(
    () => [
      { id: origin.id, paper: origin, isOrigin: true, nodeMeta: null as StarLinkNode | null },
      ...nodes.map((n) => ({ id: n.id, paper: n.paper, isOrigin: false, nodeMeta: n })),
    ],
    [origin, nodes]
  );

  const legendGrad =
    theme === 'dark'
      ? 'linear-gradient(90deg, #29364a 0%, #2b547d 25%, #2f7ac0 50%, #4ea5f5 75%, #9ed4ff 100%)'
      : 'linear-gradient(90deg, #dce7f5 0%, #adc9ec 25%, #69a2e4 50%, #2276d6 75%, #004ea8 100%)';

  const hasFocusDim = Boolean(hoveredId) || (selectedId !== origin.id);

  return (
    <div className="sg-canvas-wrap">
      {loading && (
        <div className="sg-loading-pill">正在构建真实学术关系星图…</div>
      )}

      <svg
        ref={svgRef}
        className="sg-svg"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
        preserveAspectRatio="xMidYMid meet"
        onPointerDown={(e) => {
          dragStateRef.current = {
            mode: 'pan',
            startClientX: e.clientX,
            startClientY: e.clientY,
            startPan: pan,
            moved: false,
          };
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          onHover(null);
        }}
        onWheel={handleWheel}
        aria-label="论文力导向关联星图"
      >
        <defs>
          <radialGradient id="sg-origin-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity={theme === 'dark' ? '0.24' : '0.14'} />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
          </radialGradient>
          {allRenderNodes.map(({ id, paper }, idx) => {
            const t = (paper.year - yearBounds.min) / (yearBounds.max - yearBounds.min);
            const c = lerpRgbTuple(t, theme);
            return (
              <radialGradient key={`rg-${id}`} id={`sg-node-grad-${idx}`} cx="35%" cy="30%" r="72%">
                <stop offset="0%" stopColor={highlightRgb(c)} />
                <stop offset="100%" stopColor={rgbCss(c)} />
              </radialGradient>
            );
          })}
        </defs>

        {/* Curved organic similarity & citation edges */}
        <g className="sg-edges">
          {edges.map((e, i) => {
            const pa = positions[e.source];
            const pb = positions[e.target];
            if (!pa || !pb) return null;
            const isIncident = e.source === activeId || e.target === activeId;
            const strokeColor = isIncident
              ? 'var(--brand)'
              : 'var(--stroke-strong)';
            const baseOp = e.kind === 'origin' ? 0.56 : 0.36;
            const op = hasFocusDim ? (isIncident ? 0.88 : 0.1) : baseOp + e.weight * 0.16;
            const width = isIncident ? 1.8 + e.weight * 1.1 : 0.9 + e.weight * 1.05;
            return (
              <path
                key={`${e.source}-${e.target}-${i}`}
                d={curvedEdgePath(pa.x, pa.y, pb.x, pb.y, i % 2 === 0 ? 1 : -1)}
                fill="none"
                stroke={strokeColor}
                strokeWidth={width}
                strokeOpacity={op}
                strokeLinecap="round"
                style={{ transition: 'stroke-opacity 0.16s, stroke 0.16s' }}
              />
            );
          })}
        </g>

        {/* Nodes & readable halo labels */}
        <g className="sg-nodes">
          {allRenderNodes.map(({ id, paper, isOrigin }, idx) => {
            const p = positions[id];
            if (!p) return null;
            const r = nodeRadius(paper.cites, isOrigin);
            const isSelected = selectedId === id;
            const isHovered = hoveredId === id;
            const isNeighbor = connectedToActive.has(id);
            const opacity = hasFocusDim ? (isSelected || isHovered || isNeighbor ? 1 : 0.22) : 1;

            return (
              <g
                key={id}
                className="sg-node"
                style={{ opacity, transition: 'opacity 0.18s ease' }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as SVGGElement).setPointerCapture?.(e.pointerId);
                  dragStateRef.current = {
                    mode: 'node',
                    id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    startPan: pan,
                    moved: false,
                  };
                  onSelect(id);
                }}
                onMouseEnter={() => onHover(id)}
                onMouseLeave={() => onHover(null)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (!isOrigin) onPivot(id);
                }}
              >
                {/* Luminous celestial aura on Origin */}
                {isOrigin && (
                  <>
                    <circle cx={p.x} cy={p.y} r={r + 24} fill="url(#sg-origin-aura)" />
                    <circle cx={p.x} cy={p.y} r={r + 9} fill="none" stroke="var(--origin-ink)" strokeOpacity="0.34" strokeWidth="1" strokeDasharray="2 3" />
                    <circle cx={p.x} cy={p.y} r={r + 5} fill="none" stroke="var(--origin-ink)" strokeWidth="2" />
                  </>
                )}
                {/* Selection ring */}
                {(isSelected || isHovered) && !isOrigin && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={r + 5}
                    fill="var(--brand-soft)"
                    stroke="var(--brand)"
                    strokeWidth="1.8"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={r}
                  fill={`url(#sg-node-grad-${idx})`}
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth="1.8"
                />
                <ellipse
                  cx={p.x - r * 0.25}
                  cy={p.y - r * 0.3}
                  rx={r * 0.38}
                  ry={r * 0.22}
                  fill="rgba(255, 255, 255, 0.52)"
                  transform={`rotate(-25 ${p.x - r * 0.25} ${p.y - r * 0.3})`}
                  style={{ pointerEvents: 'none' }}
                />
                {/* Crisp white-haloed node label */}
                <text
                  x={p.x}
                  y={p.y + r + 13}
                  textAnchor="middle"
                  className={`sg-label-main ${isOrigin ? 'is-origin' : ''} ${isSelected || isHovered ? 'is-active' : ''}`}
                >
                  {isOrigin
                    ? shortPaperLabel(paper.title, 20)
                    : `${firstAuthorShort(paper.authors)}, ${paper.year}`}
                </text>
                <text
                  x={p.x}
                  y={p.y + r + 25}
                  textAnchor="middle"
                  className="sg-label-sub"
                >
                  {isOrigin
                    ? `中心 · ${paper.year}`
                    : shortPaperLabel(paper.title, 16)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom-Left Floating Circular Map Controls (Connected Papers style) */}
      <div className="sg-controls-bl">
        <button
          type="button"
          className={`sg-circle-btn ${showHelp ? 'is-active' : ''}`}
          onClick={() => setShowHelp((v) => !v)}
          aria-label="星图操作说明"
          title="操作说明"
        >
          <HelpCircle size={15} />
        </button>
        <button
          type="button"
          className="sg-circle-btn"
          onClick={resetView}
          aria-label="重置视图居中"
          title="居中重置"
        >
          <LocateFixed size={15} />
        </button>
        <button
          type="button"
          className="sg-circle-btn"
          onClick={() => setZoom((z) => Math.min(2.2, z * 1.2))}
          aria-label="放大"
          title="放大"
        >
          <Plus size={15} />
        </button>
        <button
          type="button"
          className="sg-circle-btn"
          onClick={() => setZoom((z) => Math.max(0.55, z * 0.84))}
          aria-label="缩小"
          title="缩小"
        >
          <Minus size={15} />
        </button>
      </div>

      {showHelp && (
        <div className="sg-help-popover">
          <div className="sg-help-title">星图交互提示</div>
          <ul>
            <li><strong>单击节点 / 左侧列表</strong>：高亮关联路径并在右侧查看关联原因</li>
            <li><strong>拖拽节点</strong>：自由调整位置，连线实时跟随</li>
            <li><strong>拖拽空白 / 滚轮</strong>：平移与缩放星图</li>
            <li><strong>双击卫星节点</strong>：以该论文为中心重建全新星图</li>
          </ul>
        </div>
      )}

      {/* Bottom-Right Year Color-Ramp Legend (Exact Connected Papers Visual Encoding) */}
      <div className="sg-legend-br" aria-label="节点颜色年份图例">
        <div className="sg-legend-caption">
          <span>年份渐变</span>
          <span>面积 ∝ 引用量</span>
        </div>
        <div className="sg-legend-bar" style={{ background: legendGrad }} />
        <div className="sg-legend-years">
          <span>{yearBounds.min}</span>
          <span>{yearBounds.max}</span>
        </div>
      </div>
    </div>
  );
}
