import { CircleHelp, Focus, Minus, Pause, Play, Plus, X } from 'lucide-react';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useGraphCamera } from '../../hooks/useGraphCamera';
import type { Paper } from '../../types/paper';
import { buildStarGraphEdges, type StarLinkNode } from '../../utils/search';
import { surname } from './AtlasPlate';
import { edgePath, graphFrame, layoutGraph, type Layout, type Positions } from './graphLayout';

interface StarConstellationProps {
  origin: Paper;
  nodes: StarLinkNode[];
  layout: Layout;
  loading: boolean;
  selectedId: string;
  hoveredId: string | null;
  focusRequest: { id: string } | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
  onPivot: (id: string) => void;
}

// Tween world coordinates so paths follow the nodes throughout a layout change.
function useMotion(target: Positions) {
  const [points, setPoints] = useState(target);
  const last = useRef(target);
  useLayoutEffect(() => {
    const from = last.current;
    if (
      from === target ||
      Object.values(from)[0]?.x === 0 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      last.current = target;
      setPoints(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    function step(now: number) {
      const progress = Math.min(1, Math.max(0, (now - start) / 480));
      const t = 1 - (1 - progress) ** 3;
      const result: Positions = {};
      for (const [id, b] of Object.entries(target)) {
        const a = from[id] || b;
        result[id] = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      last.current = result;
      setPoints(result);
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return points;
}

const Graticule = memo(function Graticule({ width, height }: { width: number; height: number }) {
  const { cx, cy, rx, ry } = graphFrame(width, height);
  return (
    <g transform={`translate(${cx} ${cy})`} className="sg-grid" aria-hidden>
      <path d={`M${-cx} 0H${cx} M0 ${-cy}V${height - cy}`} strokeDasharray="4 8" />
      {[0.25, 0.51, 0.75, 1].map((s, i) => (
        <ellipse key={s} rx={rx * s} ry={ry * s} strokeDasharray={i % 2 ? undefined : '2 5'} />
      ))}
      {Array.from({ length: 180 }, (_, i) => {
        const a = (i * Math.PI) / 90;
        const d = i % 5 ? 4 : 9;
        return (
          <line
            key={i}
            x1={rx * Math.cos(a)}
            y1={ry * Math.sin(a)}
            x2={(rx + d) * Math.cos(a)}
            y2={(ry + d) * Math.sin(a)}
          />
        );
      })}
    </g>
  );
});

export function StarConstellation({
  origin,
  nodes,
  layout,
  loading,
  selectedId,
  hoveredId,
  focusRequest,
  onSelect,
  onHover,
  onPivot,
}: StarConstellationProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const [help, setHelp] = useState(false);
  const [pointed, setPointed] = useState<string | null>(null);
  const papers = useMemo(() => [origin, ...nodes.map((n) => n.paper)], [origin, nodes]);
  const edges = useMemo(() => buildStarGraphEdges(origin, nodes), [origin, nodes]);
  const years = useMemo(() => [...new Set(papers.map((p) => p.year))].sort((a, b) => a - b), [papers]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const yearIndex = cursor ?? years.length - 1;
  const until = years[yearIndex] || years.at(-1)!;
  const later = new Set(papers.filter((p) => p.year > until).map((p) => p.id));
  const canPlay = layout === 'time' && years.length > 1;
  function endPlayback() {
    setPlaying(false);
    setCursor(null);
  }
  useEffect(endPlayback, [layout, years, focusRequest]);
  useEffect(() => {
    if (!playing) return;
    if (yearIndex >= years.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setCursor(yearIndex + 1), 1050);
    return () => window.clearTimeout(timer);
  }, [yearIndex, playing, years]);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const { svgRef, handlers, camera, offsets, dragging, zoomBy, restoreScale, reset, focusAt } =
    useGraphCamera({
      resetKey: [width, height, layout, ...papers.map((p) => p.id)].join('|'),
      onSelect: (id) => {
        if (later.has(id)) endPlayback();
        else setPlaying(false);
        onSelect(id);
      },
      onPivot,
      onClear: () => {
        setHelp(false);
        onSelect(origin.id);
      },
    });

  useLayoutEffect(() => {
    const svg = svgRef.current!;
    const observe = () => setSize({ width: svg.clientWidth, height: svg.clientHeight });
    observe();
    const observer = new ResizeObserver(observe);
    observer.observe(svg);
    return () => observer.disconnect();
  }, [svgRef]);

  const target = useMemo(
    () => layoutGraph(origin, nodes, layout, width, height),
    [origin, nodes, layout, width, height]
  );
  const positions = useMotion(target);
  const lastFocus = useRef(focusRequest);
  useLayoutEffect(() => {
    if (!focusRequest || focusRequest === lastFocus.current) return;
    lastFocus.current = focusRequest;
    const p = target[focusRequest.id];
    const d = offsets[focusRequest.id];
    if (p) focusAt(p.x + (d?.x || 0), p.y + (d?.y || 0), Math.max(1, camera.k));
  }, [focusRequest, focusAt, camera.k, target, offsets]);

  const active = dragging ? selectedId : hoveredId || selectedId;
  const inspect = active !== origin.id && !later.has(active) && !playing;
  const nearby = new Set([active]);
  for (const edge of edges) {
    if (edge.source === active) nearby.add(edge.target);
    if (edge.target === active) nearby.add(edge.source);
  }
  const { narrow } = graphFrame(width, height);
  const { k } = camera;
  const points: Positions = {};
  for (const p of papers) {
    const q = positions[p.id] || target[p.id];
    const d = offsets[p.id];
    points[p.id] = { x: camera.x + k * (q.x + (d?.x || 0)), y: camera.y + k * (q.y + (d?.y || 0)) };
  }

  const maxCites = Math.max(1, ...papers.map((q) => q.cites));
  const radius = (p: Paper) => {
    const size = p.id === origin.id ? 26 : 7 + 15 * Math.pow(p.cites / maxCites, 0.32);
    return size * (height < 280 ? 0.62 : narrow ? 0.73 : 1) * Math.sqrt(k);
  };
  const peek =
    !dragging &&
    pointed &&
    !later.has(pointed) &&
    pointed === hoveredId &&
    nodes.find((n) => n.id === pointed);
  const anchor = peek && points[peek.id];
  // Place labels in screen space so they stay crisp, including at high zoom.
  const occupied = papers.map((p) => {
    const r = radius(p) + 4;
    const { x, y } = points[p.id];
    return { x, y, w: r, h: r };
  });
  const priority = (id: string) => (id === active ? 3 : id === origin.id ? 2 : id === selectedId ? 1 : 0);
  const ordered = papers.slice().sort((a, b) => priority(b.id) - priority(a.id));
  const labels = new Map<string, { x: number; y: number; name: string; year: boolean }>();
  for (const p of ordered) {
    const { x, y } = points[p.id];
    if (x < 0 || y < 0 || x > width || y > height) continue;
    const r = radius(p) + (p.id === origin.id ? 10 : 4);
    const name = surname(p);
    const year = (!narrow && height >= 280) || layout === 'time' || k > 1.25 || p.id === origin.id;
    const text = narrow && name.length > 10 && k <= 1.25 ? name.slice(0, 9) + '…' : name;
    const w = text.length * (narrow ? 3.6 : 4.1) + (year ? 22 : 4);
    const tx = Math.max(w + 3, Math.min(width - w - 3, x));
    const d = r + 13;
    const options = [
      [tx, y + d],
      [tx, y - d],
      [x + r + w + 3, y],
      [x - r - w - 3, y],
    ];
    for (const [lx, ly] of options) {
      if (lx < w || lx > width - w || ly < 10 || ly > height - 10) continue;
      if (occupied.some((o) => Math.abs(o.x - lx) < w + o.w && Math.abs(o.y - ly) < 10 + o.h)) continue;
      occupied.push({ x: lx, y: ly, w, h: 10 });
      labels.set(p.id, { x: lx, y: ly, name: text, year });
      break;
    }
  }

  function hover(id: string | null) {
    setPointed(id);
    onHover(id);
  }
  return (
    <div
      className="sg-pane"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (help) e.stopPropagation();
          setHelp(false);
          hover(null);
          endPlayback();
        }
        if (e.key === '+' || e.key === '=') zoomBy(1.3);
        if (e.key === '-') zoomBy(1 / 1.3);
        if (e.key === '0') {
          reset();
          endPlayback();
        }
      }}
    >
      <div className="sg-stage">
        <svg
          ref={svgRef}
          className={`sg-svg ${dragging ? 'is-dragging' : ''}`}
          {...handlers}
          onPointerLeave={() => hover(null)}
          aria-label={layout === 'time' ? '按发表年份排序的论文' : '论文关系星图'}
        >
          {width > 0 && (
            <>
              <g transform={`translate(${camera.x} ${camera.y}) scale(${k})`}>
                {layout === 'orbit' ? (
                  <Graticule width={width} height={height} />
                ) : (
                  <g className="sg-grid">
                    {papers.map((p) => {
                      const { x, y } = positions[p.id] || target[p.id];
                      return narrow ? (
                        <path key={p.id} d={`M0 ${y}H${width}`} strokeDasharray="2 5" />
                      ) : (
                        <path key={p.id} d={`M${x} 0V${height}`} strokeDasharray="2 5" />
                      );
                    })}
                  </g>
                )}
              </g>
              <g className="sg-edges" fill="none">
                {edges.map((e, i) => {
                  const incident = e.source === active || e.target === active;
                  const primary = e.kind === 'origin';
                  return (
                    <path
                      key={e.source + e.target}
                      d={edgePath(
                        points[e.source],
                        points[e.target],
                        (i % 2 ? -1 : 1) * (primary ? 0.07 : 0.16)
                      )}
                      stroke={incident ? 'var(--brand)' : 'var(--ink-secondary)'}
                      strokeWidth={inspect && incident ? 1.9 : 0.65 + e.weight * 0.65}
                      strokeOpacity={
                        later.has(e.source) || later.has(e.target)
                          ? 0.035
                          : inspect
                            ? incident
                              ? 0.95
                              : 0.082
                            : primary
                              ? 0.52
                              : 0.28
                      }
                      strokeDasharray={e.weight < 0.6 ? '4 4' : undefined}
                    />
                  );
                })}
              </g>
              {papers.map((p) => {
                const { x, y } = points[p.id];
                const r = radius(p);
                const isOrigin = p.id === origin.id;
                const isSelected = p.id === selectedId;
                const isActive = p.id === active;
                const yearIndex = Math.round(((p.year - minYear) / (maxYear - minYear || 1)) * 4);
                const label = labels.get(p.id);
                return (
                  <g
                    key={p.id}
                    data-node-id={p.id}
                    role="button"
                    aria-pressed={isSelected}
                    aria-label={`${p.title}，${p.year}`}
                    tabIndex={0}
                    className={`sg-node ${isOrigin ? 'is-origin' : ''} ${isActive || isSelected ? 'is-active' : ''}`}
                    opacity={later.has(p.id) ? 0.12 : inspect && !nearby.has(p.id) && !isSelected ? 0.34 : 1}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse' && !dragging) hover(p.id);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType === 'mouse') hover(null);
                    }}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(':focus-visible')) {
                        hover(p.id);
                        if (x < 24 || x > width - 24 || y < 24 || y > height - 24)
                          focusAt((x - camera.x) / k, (y - camera.y) / k);
                      }
                    }}
                    onBlur={() => hover(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        endPlayback();
                        if (e.shiftKey) onPivot(p.id);
                        else onSelect(p.id);
                      }
                    }}
                  >
                    <g transform={`translate(${x} ${y})`}>
                      <circle r={Math.max(22, r + 7)} fill="transparent" />
                      {isOrigin && (
                        <circle r={r + 10} fill="none" stroke="var(--brand)" strokeDasharray="1.5 3" />
                      )}
                      <circle
                        className="sg-ring"
                        r={r + 4}
                        stroke="var(--brand)"
                        strokeWidth={isSelected ? 1.75 : 1}
                        strokeOpacity={isSelected || isActive || isOrigin ? 1 : 0}
                        fill="var(--bg)"
                      />
                      <circle r={r} fill={isOrigin ? 'var(--brand)' : `var(--graph-y${yearIndex})`} />
                      {isOrigin && <circle r={r * 0.17} fill="var(--bg)" />}
                    </g>
                    {label && (
                      <text x={label.x} y={label.y + 4} textAnchor="middle">
                        {label.name}
                        {label.year && <tspan dx="5">{p.year}</tspan>}
                      </text>
                    )}
                  </g>
                );
              })}
            </>
          )}
        </svg>
        {loading && (
          <div className="sg-status" role="status">
            正在查找关联文献…
          </div>
        )}
        {!loading && !nodes.length && <div className="sg-status">暂未找到关联文献</div>}
        {peek && anchor && !narrow && (
          <div
            className="sg-preview"
            style={{
              left: Math.min(width - 312, Math.max(12, anchor.x - 150)),
              ...(anchor.y > height / 2 ? { bottom: height - anchor.y + 32 } : { top: anchor.y + 32 }),
            }}
          >
            <strong>{peek.paper.title}</strong>
            <span>
              {peek.paper.year} · 被引 {peek.paper.cites.toLocaleString()}
            </span>
            <p>{peek.label}</p>
          </div>
        )}
      </div>
      {canPlay && (
        <div className="sg-playback">
          <button
            title={playing ? '暂停' : '按年份播放'}
            aria-label={playing ? '暂停' : '按年份播放'}
            onClick={() => {
              if (!playing && yearIndex === years.length - 1) {
                setCursor(0);
                onSelect(origin.id);
              }
              setPlaying(!playing);
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <span>{years[0]}</span>
          <input
            type="range"
            aria-label="显示截至年份"
            min={0}
            max={years.length - 1}
            value={yearIndex}
            aria-valuetext={String(until)}
            onChange={(e) => {
              setPlaying(false);
              setCursor(Number(e.target.value));
            }}
          />
          <button className="sg-year" title="显示全部年份" onClick={endPlayback}>
            截至 {until}
          </button>
        </div>
      )}
      <div className="sg-footer">
        <div className="sg-actions">
          <button aria-label="缩小" title="缩小 (−)" onClick={() => zoomBy(1 / 1.3)}>
            <Minus size={16} />
          </button>
          <button className="sg-zoom" aria-label="恢复原始比例" onClick={restoreScale}>
            {Math.round(k * 100)}%
          </button>
          <button aria-label="放大" title="放大 (+)" onClick={() => zoomBy(1.3)}>
            <Plus size={16} />
          </button>
          <button
            aria-label="重置视图居中"
            title="恢复初始布局 (0)"
            onClick={() => {
              reset();
              endPlayback();
            }}
          >
            <Focus size={17} />
          </button>
          <button aria-label="星图操作说明" aria-expanded={help} onClick={() => setHelp(!help)}>
            <CircleHelp size={17} />
          </button>
        </div>
        <div className="sg-key">
          {layout === 'time' ? (
            <span>按发表年份{narrow ? '从上至下' : '从左至右'}</span>
          ) : (
            <>
              {minYear}
              <i aria-hidden="true">
                {[0, 1, 2, 3, 4].map((n) => (
                  <b key={n} style={{ background: `var(--graph-y${n})` }} />
                ))}
              </i>
              {maxYear}
            </>
          )}
          <span className="sg-size">圆点越大，被引越多</span>
        </div>
      </div>
      {help && (
        <div className="sg-help">
          <button aria-label="关闭说明" onClick={() => setHelp(false)}>
            <X size={16} />
          </button>
          <strong>如何阅读星图</strong>
          <p>
            双环标记中心论文。其他圆点按被引量缩放，色阶表示发表年份。时间轴按年份排序，间距不代表时间跨度。按播放键或拖动滑块可逐年查看论文。
          </p>
          <p>
            连线表示推荐阅读关系，可能来自编选、共同关键词或中间文献。虚线表示较弱的关联。连线不代表直接引用。
          </p>
          <p>点选查看详情，双击切换中心。拖动圆点调整布局，拖动空白处平移，滚轮或双指缩放。</p>
          <p>键盘可用 Tab 选点，回车查看，Shift + 回车切换中心，按 0 复位。</p>
        </div>
      )}
    </div>
  );
}
