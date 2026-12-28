import { ChevronDown, Map as MapIcon } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';
import type { GraphView } from '../../hooks/useGraphCamera';
import type { StarGraphEdge } from '../../utils/search';
import type { Point, Positions } from './graphLayout';
import '../../styles/overview.css';

interface OverviewProps {
  width: number;
  height: number;
  camera: GraphView['camera'];
  points: Positions;
  edges: StarGraphEdge[];
  origin: string;
  selected: string;
  chain: string[];
  later: Set<string>;
  focusAt: (x: number, y: number, zoom: number, immediate?: boolean) => void;
}

type MapEvent = PointerEvent<SVGSVGElement>;

function worldPoint(event: MapEvent) {
  const matrix = event.currentTarget.getScreenCTM()!;
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
}

export function GraphOverview({
  width,
  height,
  camera,
  points,
  edges,
  origin,
  selected,
  chain,
  later,
  focusAt,
}: OverviewProps) {
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const [held, setHeld] = useState(false);
  const drag = useRef<{ id: number; start: Point; offset: Point; moved: boolean } | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { x, y, k } = camera;
  const center = { x: (width / 2 - x) / k, y: (height / 2 - y) / k };
  const displaced =
    Math.abs(center.x - width / 2) > width * 0.08 || Math.abs(center.y - height / 2) > height * 0.08;
  if (!width || !height || (!held && !displaced && k < 1.12)) return null;
  const open = expanded ?? (width >= 600 && height >= 320);

  // The map extent follows the graph, never the viewport. A drag stays under
  // the cursor even when the viewport extends beyond the edge of the drawing.
  const nodes = Object.entries(points);
  const xs = nodes.map(([, p]) => p.x),
    ys = nodes.map(([, p]) => p.y);
  const left = Math.min(0, ...xs),
    right = Math.max(width, ...xs);
  const top = Math.min(0, ...ys),
    bottom = Math.max(height, ...ys);
  const unit = Math.max((right - left) / 158, (bottom - top) / 104);
  const pad = 7 * unit;
  const viewport = {
    x: Math.max(left, -x / k),
    y: Math.max(top, -y / k),
    right: Math.min(right, (width - x) / k),
    bottom: Math.min(bottom, (height - y) / k),
  };

  function begin(e: MapEvent) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return;
    const p = worldPoint(e);
    const inside = p.x >= viewport.x && p.x <= viewport.right && p.y >= viewport.y && p.y <= viewport.bottom;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      start: { x: e.clientX, y: e.clientY },
      moved: false,
      offset: inside ? { x: center.x - p.x, y: center.y - p.y } : { x: 0, y: 0 },
    };
    setHeld(true);
  }

  function pan(e: MapEvent) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const move = e.type === 'pointermove';
    if (!move) {
      drag.current = null;
      setHeld(false);
      if (e.type !== 'pointerup') return;
    }
    if (Math.hypot(e.clientX - d.start.x, e.clientY - d.start.y) > 3) d.moved = true;
    if (move && !d.moved) return;
    const p = worldPoint(e);
    focusAt(p.x + (d.moved ? d.offset.x : 0), p.y + (d.moved ? d.offset.y : 0), k, move);
  }

  return (
    <div className={`sg-overview${open ? ' is-open' : ''}`}>
      <button
        type="button"
        ref={toggle}
        aria-expanded={open}
        aria-label={open ? '收起缩略图' : '展开缩略图'}
        title={open ? '收起缩略图' : '展开缩略图'}
        onClick={() => setExpanded(!open)}
      >
        <MapIcon size={15} />
        {open && (
          <>
            <span>缩略图</span>
            <ChevronDown size={15} />
          </>
        )}
      </button>
      {open && (
        <svg
          className="sg-overview-map"
          role="group"
          tabIndex={0}
          aria-label="缩略图，点击定位，拖动视框或按方向键平移"
          viewBox={`${left - pad} ${top - pad} ${right - left + pad * 2} ${bottom - top + pad * 2}`}
          onPointerDown={begin}
          onPointerMove={pan}
          onPointerUp={pan}
          onPointerCancel={pan}
          onLostPointerCapture={pan}
          onKeyDown={(e) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            const dx = width / (5 * k),
              dy = height / (5 * k);
            switch (e.key) {
              case 'ArrowLeft':
                focusAt(center.x - dx, center.y, k);
                break;
              case 'ArrowRight':
                focusAt(center.x + dx, center.y, k);
                break;
              case 'ArrowUp':
                focusAt(center.x, center.y - dy, k);
                break;
              case 'ArrowDown':
                focusAt(center.x, center.y + dy, k);
                break;
              case 'Home':
                focusAt(width / 2, height / 2, k);
                break;
              case 'Escape':
                setExpanded(false);
                toggle.current?.focus();
                break;
              default:
                return;
            }
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <title>点击定位或拖动视框平移</title>
          <rect
            className="sg-viewport"
            x={viewport.x}
            y={viewport.y}
            width={Math.max(0, viewport.right - viewport.x)}
            height={Math.max(0, viewport.bottom - viewport.y)}
            rx={2 * unit}
            vectorEffect="non-scaling-stroke"
          />
          <g stroke="var(--brand-bright)" strokeWidth={unit * 0.7} pointerEvents="none">
            {edges.map(({ source, target, kind }) => (
              <line
                key={source + target}
                x1={points[source].x}
                y1={points[source].y}
                x2={points[target].x}
                y2={points[target].y}
                opacity={later.has(source) || later.has(target) ? 0.06 : kind === 'origin' ? 0.54 : 0.26}
              />
            ))}
            {chain.length > 0 && (
              <polyline
                fill="none"
                stroke="var(--brand)"
                strokeWidth={unit * 2}
                points={chain.map((id) => points[id].x + ',' + points[id].y).join(' ')}
              />
            )}
          </g>
          {nodes.map(([id, p]) => {
            const active = chain.length ? chain.includes(id) : id === selected;
            return (
              <circle
                key={id}
                cx={p.x}
                cy={p.y}
                r={unit * (id === origin ? 4.5 : active ? 3.5 : 2.5)}
                pointerEvents="none"
                fill={active ? 'var(--ink)' : id === origin ? 'var(--brand)' : 'var(--graph-y3)'}
                stroke="var(--surface)"
                strokeWidth={unit}
                opacity={later.has(id) ? 0.18 : 1}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}
