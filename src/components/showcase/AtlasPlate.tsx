import { ArrowUpRight } from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { Paper } from '../../types/paper';
import { buildCuratedStarNodes, buildStarGraphEdges } from '../../utils/search';

// Positions on the engraved plate, in SVG coordinates. Only paper marks are interactive.
const marks = [
  [172, 176, 11],
  [472, 122, 13],
  [531, 316, 10],
  [216, 391, 9],
  [90, 334, 7],
  [329, 72, 8],
  [436, 441, 7],
  [593, 193, 7],
];
const cx = 348;
const cy = 261;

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
    for (let i = 0; i < 19500; i++) {
      const t = random();
      const a = (Math.PI * 2 * (i % 3)) / 3 + 5.6 * t + noise() * (0.34 + 0.45 * t);
      const r = 16 + 269 * t + noise() * 48;
      const x = Math.cos(a) * r * 1.1;
      const y = Math.sin(a) * r * 0.57 + noise() * (1 - t) * 26;
      const size = 0.36 + random() ** 4 * 1.25;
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
        <circle r="157" strokeDasharray="4 5" />
        <circle r="108" strokeDasharray="1 3" />
        <path d="M-303 0H303 M0 -254V254" strokeDasharray="3 6" />
        <g transform="rotate(-24)">
          <ellipse rx="350" ry="95" />
          <ellipse rx="321" ry="88" strokeDasharray="2 4" />
          <ellipse rx="289" ry="145" />
          <ellipse rx="224" ry="98" />
          <ellipse rx="92" ry="224" />
          <path d="M0 -245V245" />
        </g>
        <ellipse rx="252" ry="117" transform="rotate(35)" />
        <ellipse rx="195" ry="234" transform="rotate(51)" strokeDasharray="3 5" />
      </g>
      <g strokeWidth=".85" opacity=".75">
        {Array.from({ length: 240 }, (_, i) => (
          <line key={i} y1="-225" y2={i % 10 ? -229 : -236} transform={`rotate(${i * 1.5})`} />
        ))}
      </g>
      <g strokeWidth="1.1">
        <ellipse rx="338" ry="92" transform="rotate(-24)" />
        <ellipse rx="244" ry="66" transform="rotate(58)" opacity=".65" />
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

export function AtlasPlate({ paper, theme }: { paper: Paper; theme: string }) {
  const nodes = useMemo(() => buildCuratedStarNodes(paper).slice(0, marks.length), [paper]);
  const edges = useMemo(() => buildStarGraphEdges(paper, nodes), [paper, nodes]);
  const [hover, setHover] = useState<string | null>(null);
  const active = nodes.find((n) => n.id === hover);
  const papers = [...nodes.map((n) => n.paper), paper];
  const points = [...marks.slice(0, nodes.length), [cx, cy, 24]];
  const positions = new Map(papers.map((p, i) => [p.id, points[i]]));
  return (
    <figure className="plate">
      <div className="plate-art">
        <Stipple theme={theme} />
        <svg viewBox="0 0 696 522" aria-label="精选论文星图预览">
          <PlateGrid />
          <g key={paper.id} className="anim-fade">
            {edges.map((e) => {
              const [x1, y1] = positions.get(e.source)!;
              const [x2, y2] = positions.get(e.target)!;
              const focus = active && (e.source === hover || e.target === hover);
              return (
                <line
                  key={e.source + e.target}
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
              const [x, y, r] = points[i];
              const main = p.id === paper.id;
              return (
                <a
                  key={p.id}
                  href={`#/paper/${encodeURIComponent(p.id)}`}
                  aria-label={`打开星图 ${p.title}`}
                  className={`plate-node ${main ? 'is-origin' : ''}`}
                  onMouseEnter={() => setHover(p.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(p.id)}
                  onBlur={() => setHover(null)}
                >
                  <g transform={`translate(${x} ${y})`}>
                    <circle r="26" fill="transparent" />
                    <circle r={r + 5} fill="var(--bg)" stroke="currentColor" strokeOpacity={main ? 1 : 0.6} />
                    <circle className="plate-dot" r={r} fill="currentColor" />
                    {main && (
                      <>
                        <circle r="35" fill="none" stroke="currentColor" strokeDasharray="1 3" />
                        <circle r="4" fill="var(--bg)" />
                      </>
                    )}
                    <text textAnchor="middle" y={main ? 60 : r + 26}>
                      {surname(p)}
                      <tspan dx="7">{p.year}</tspan>
                    </text>
                  </g>
                </a>
              );
            })}
          </g>
        </svg>
      </div>
      <figcaption>
        <a href={`#/paper/${encodeURIComponent(active?.id || paper.id)}`}>
          <span>{active?.paper.title || paper.title}</span>
          <span>
            打开星图 <ArrowUpRight size={15} />
          </span>
        </a>
      </figcaption>
    </figure>
  );
}
