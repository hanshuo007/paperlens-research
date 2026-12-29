import { ChevronLeft, ChevronRight, ArrowUpRight, Maximize2, MoveHorizontal, RotateCcw } from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { CelestialGlobe } from './CelestialGlobe';
import { buildHash } from '../../hooks/useHashRouter';
import type { Paper } from '../../types/paper';
import { buildCuratedStarNodes, buildStarGraphEdges } from '../../utils/search';

// Positions on the engraved plate, in SVG coordinates. Only paper marks are interactive.
const marks = [
  [172, 176, 11],
  [462, 123, 13],
  [531, 316, 10],
  [242, 408, 9],
  [90, 322, 7],
  [311, 72, 8],
  [436, 441, 7],
  [598, 202, 7],
];
const cx = 348;
const cy = 261;

// Rotate in the plane of the disc before projecting back to the page. The
// foreshortening keeps the outermost labels inside the frame at every bearing.
function turn([x, y, radius]: number[], degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const u = x - cx,
    v = (y - cy) / 0.74;
  const depth = u * sin + v * cos;
  return [cx + u * cos - v * sin, cy + depth * 0.74, radius * (1 + depth / 1800)];
}

interface Drag {
  id: number;
  angle: number;
  turning: boolean;
  x: number;
  y: number;
  scale: number;
  velocity: number;
  time: number;
}

function usePlateRotation() {
  const [angle, setAngle] = useState<number>(() => Number(history.state?.plate?.angle) || 0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const frame = useRef(0);
  const destination = useRef(angle);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function settle(to: number, from = angle) {
    cancelAnimationFrame(frame.current);
    const target = Math.round(to / 15) * 15;
    destination.current = target;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === target) {
      setAngle(target);
      return;
    }
    const start = performance.now();
    const duration = Math.min(460, 240 + Math.abs(target - from) * 2);
    function tick(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      setAngle(target + (from - target) * (1 - t) ** 3);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }

  function start(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || drag.current) return;
    cancelAnimationFrame(frame.current);
    suppressClick.current = false;
    // Capture on the hit element so a tap still follows the native SVG link.
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      angle,
      turning: false,
      x: e.clientX,
      y: e.clientY,
      scale: 200 / e.currentTarget.getBoundingClientRect().width,
      velocity: 0,
      time: e.timeStamp,
    };
  }

  function move(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.turning) {
      const dy = e.clientY - d.y;
      if (Math.hypot(dx, dy) < 6) return;
      // A vertical drag should neither turn the disc nor activate a captured link.
      suppressClick.current = true;
      if (Math.abs(dx) < Math.abs(dy)) return;
      d.turning = true;
      setDragging(true);
    }
    const delta = dx * d.scale;
    d.velocity = 0.55 * d.velocity + (0.45 * delta) / Math.max(8, e.timeStamp - d.time);
    d.time = e.timeStamp;
    d.x = e.clientX;
    d.angle += delta;
    setAngle(d.angle);
  }

  function end(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    const coast =
      e.type === 'pointerup' &&
      e.timeStamp - d.time < 80 &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    settle(d.angle + (coast ? Math.max(-40, Math.min(40, d.velocity * 80)) : 0), d.angle);
  }

  return {
    angle,
    dragging,
    step: (by: number) => settle(destination.current + by),
    reset: () => settle(Math.round(angle / 360) * 360),
    handlers: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onClickCapture: (e: MouseEvent<SVGSVGElement>) => {
        if (suppressClick.current && e.detail > 0) e.preventDefault();
      },
    },
  };
}

export function surname(paper: Paper) {
  const name = paper.authors[0]?.trim().split(/\s+/).at(-1) || paper.title;
  return name.length > 14 ? name.slice(0, 13) + '…' : name;
}

// Stippled ink on a tilted celestial disc. Draw the static texture once at display
// resolution rather than putting thousands of tiny elements in the SVG hit tree.
const Stipple = memo(function Stipple({ theme }: { theme: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let seed = 984;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const noise = () => random() + random() + random() - 1.5;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 696, 522);
    ctx.translate(cx, cy);
    ctx.rotate(-0.42);
    ctx.fillStyle = getComputedStyle(canvas).color;
    for (let i = 0; i < 9900; i++) {
      const t = random();
      const a = (Math.PI * 2 * (i % 3)) / 3 + 5.6 * t + noise() * (0.34 + 0.45 * t);
      const r = 155 + 152 * t + noise() * 32;
      const x = Math.cos(a) * r * 1.1;
      const y = Math.sin(a) * r * 0.57 + noise() * (1 - t) * 26;
      const size = 0.44 + random() ** 4 * 1.48;
      ctx.globalAlpha = (0.22 + 0.74 * random()) * (1 - t ** 3);
      ctx.fillRect(x, y, size, size);
    }
    for (let i = 0; i < 2000; i++) {
      const a = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * 228;
      ctx.globalAlpha = random() * 0.68;
      ctx.beginPath();
      ctx.arc(r * Math.cos(a), r * Math.sin(a), 0.25 + random() ** 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [theme]);
  return <canvas width="1392" height="1044" ref={ref} aria-hidden />;
});

const PlateGrid = memo(function PlateGrid() {
  return (
    <g transform={`translate(${cx} ${cy})`} fill="none" stroke="currentColor" aria-hidden="true">
      <g opacity=".44" strokeWidth=".8">
        <circle r="225" />
        <circle r="218" strokeDasharray="1 4" />

        <path d="M-303 0H303 M0 -254V254" strokeDasharray="3 6" />
        <g transform="rotate(-24)">
          <ellipse rx="350" ry="95" />
          <ellipse rx="321" ry="88" strokeDasharray="2 4" />

          <path d="M0 -245V245" />
        </g>

        <ellipse rx="195" ry="234" transform="rotate(51)" strokeDasharray="3 5" />
      </g>
      <g strokeWidth=".85" opacity=".75">
        {Array.from({ length: 240 }, (_, i) => (
          <line key={i} y1="-225" y2={i % 10 ? -229 : -236} transform={`rotate(${i * 1.5})`} />
        ))}
      </g>
      <g strokeWidth="1.1" opacity=".75">
        <ellipse rx="338" ry="92" transform="rotate(-24)" />

        {[
          [226, -161],
          [-265, -32],
          [132, -103],
          [-186, 139],
          [278, 46],
          [-110, -205],
          [86, 129],
        ].map(([x, y]) => (
          <path key={x} d={`M${x - 4} ${y}h8 m-4 -4v8`} />
        ))}
      </g>
    </g>
  );
});

export function AtlasPlate({
  paper,
  theme,
  onStep,
  edition,
}: {
  paper: Paper;
  theme: string;
  onStep: (by: number) => void;
  edition: number;
}) {
  const nodes = useMemo(() => buildCuratedStarNodes(paper).slice(0, marks.length), [paper]);
  const edges = useMemo(() => buildStarGraphEdges(paper, nodes), [paper, nodes]);
  const { angle, dragging, handlers, step, reset } = usePlateRotation();
  const [aperture] = useState<number>(() => Number(history.state?.plate?.aperture) || 0);
  const turnControl = useRef<HTMLButtonElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const active = !dragging ? nodes.find((n) => n.id === hover) : undefined;
  const papers = [...nodes.map((n) => n.paper), paper];
  const points = [...marks.slice(0, nodes.length).map((mark) => turn(mark, angle)), [cx, cy, 18]];
  const positions = new Map(papers.map((p, i) => [p.id, points[i]]));
  return (
    <figure className="plate">
      <div
        className={`plate-art${dragging ? ' is-turning' : ''}`}
        onKeyDown={(e) => {
          if (e.altKey || e.metaKey || e.ctrlKey || dragging) return;
          if (e.key === 'ArrowLeft') step(-30);
          else if (e.key === 'ArrowRight') step(30);
          else if (e.key === 'Home' || e.key === '0') reset();
          else return;
          e.preventDefault();
        }}
      >
        <Stipple theme={theme} />
        <CelestialGlobe
          theme={theme}
          angle={angle}
          edition={edition >= 0 ? edition : paper.year % 4}
          aperture={aperture}
        />
        <svg
          className="plate-map"
          viewBox="0 0 696 522"
          aria-label="精选论文星图预览，左右拖动或按方向键旋转，按 Home 键复位"
          {...handlers}
          onDragStart={(e) => e.preventDefault()}
        >
          <PlateGrid />
          <g className="plate-bearing" transform={`translate(${cx} ${cy}) rotate(${angle})`} aria-hidden>
            <path d="M-5 -246 L0 -236 L5 -246Z" fill="currentColor" />
            <path d="M0 -233V-216" stroke="currentColor" strokeWidth="2" />
          </g>
          <g key={paper.id} className="anim-fade">
            {edges.map((e) => {
              const [x1, y1] = positions.get(e.source)!;
              const [x2, y2] = positions.get(e.target)!;
              const focus = active && (e.source === hover || e.target === hover);
              return (
                <line
                  key={e.source + e.target}
                  className="plate-edge"
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="currentColor"
                  strokeWidth={focus ? 2 : 1}
                  opacity={active ? (focus ? 1 : 0.12) : e.kind === 'origin' ? 0.64 : 0.28}
                />
              );
            })}
            {papers.map((p, i) => {
              const [x, y, radius] = points[i];
              const r = i === points.length - 1 ? radius : radius * 0.8;
              const main = p.id === paper.id;
              return (
                <a
                  key={p.id}
                  href={`#/paper/${encodeURIComponent(p.id)}`}
                  aria-label={`打开星图 ${p.title}`}
                  className={`plate-node ${main ? 'is-origin' : i >= 4 ? 'is-secondary' : ''}`}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') setHover(p.id);
                  }}
                  onPointerLeave={() => setHover(null)}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(':focus-visible')) setHover(p.id);
                  }}
                  onBlur={() => setHover(null)}
                >
                  <g transform={`translate(${x} ${y})`}>
                    <circle r="34" fill="transparent" />
                    <circle className="plate-halo" r={r + 13} fill="none" stroke="currentColor" />
                    <circle r={r + 5} fill="var(--bg)" stroke="currentColor" strokeOpacity={main ? 1 : 0.6} />
                    <circle className="plate-dot" r={r} fill="currentColor" />
                    {main && (
                      <>
                        <circle r="30" fill="none" stroke="currentColor" strokeDasharray="1 3" />
                        <circle r="4" fill="var(--bg)" />
                      </>
                    )}
                    <text textAnchor="middle" y={main ? 54 : r + 26}>
                      {surname(p)}
                      <tspan dx="7">{p.year}</tspan>
                    </text>
                  </g>
                </a>
              );
            })}
          </g>
        </svg>
        <button
          ref={turnControl}
          type="button"
          className="plate-turn"
          aria-label="向右旋转星图"
          title="左右拖动或按方向键旋转"
          onClick={() => step(30)}
        >
          <MoveHorizontal size={15} /> 旋转
        </button>
        {edition < 0 && (
          <a className="plate-expand" href={buildHash({ page: 'paper', id: paper.id, read: true })}>
            {paper.digest ? '中文导读' : '精读论文'} <ArrowUpRight size={14} />
          </a>
        )}
        {edition >= 0 && (
          <a
            className="plate-expand"
            href={buildHash({ page: 'gallery', index: edition, angle: angle % 360, aperture })}
            title="全屏查看图版并保存海报"
          >
            <Maximize2 size={14} /> 图版展厅
          </a>
        )}
        {angle % 360 !== 0 && (
          <button
            type="button"
            className="plate-reset"
            aria-label="重置星图方向"
            title="重置方向 (Home)"
            onClick={() => {
              reset();
              turnControl.current?.focus({ preventScroll: true });
            }}
          >
            <RotateCcw size={14} /> 复位
          </button>
        )}
      </div>
      <figcaption>
        <button type="button" className="plate-prev" aria-label="上一张精选星图" onClick={() => onStep(-1)}>
          <ChevronLeft size={17} />
        </button>
        <a
          className="anim-fade"
          key={paper.id}
          href={`#/paper/${encodeURIComponent(active?.id || paper.id)}`}
        >
          <span>
            {active?.paper.digest?.titleZh || active?.paper.title || paper.digest?.titleZh || paper.title}
          </span>
          <span>
            打开星图 <ArrowUpRight size={15} />
          </span>
        </a>
        <button type="button" className="plate-next" aria-label="下一张精选星图" onClick={() => onStep(1)}>
          <ChevronRight size={17} />
        </button>
      </figcaption>
    </figure>
  );
}
