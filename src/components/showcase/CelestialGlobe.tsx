import { memo, useLayoutEffect, useRef } from 'react';

// Equal-area points on a sphere. Lighting and latitude affect only the
// engraving, never the paper positions or their link weights.
const radius = 186;
const samples = Array.from({ length: 19800 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 19800;
  const phi = i * 2.3999632297;
  const ring = Math.sqrt(1 - y * y);
  const x = ring * Math.cos(phi),
    z = ring * Math.sin(phi);
  const wave = Math.sin(21 * y + 3.4 * x + 2 * z + Math.sin(4 * x - 3 * z) * 1.8);
  return { x, y, z, size: 0.65 + 0.95 * Math.pow((wave + 1) * 0.5, 2) };
});

export const CelestialGlobe = memo(function CelestialGlobe({
  theme,
  angle,
}: {
  theme: string;
  angle: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const ink = getComputedStyle(canvas).color;
    const theta = (angle * Math.PI) / 180;
    const cos = Math.cos(theta),
      sin = Math.sin(theta);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 696, 522);
    ctx.translate(348, 261);
    ctx.rotate(-0.42);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.47;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    ctx.stroke();
    // A three-quarter view shows both the equator and the polar meridians.
    const tilt = 0.34;
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    ctx.lineWidth = 0.68;
    for (let i = -5; i <= 5; i++) {
      const lat = (i * Math.PI) / 12;
      ctx.globalAlpha = i === 0 ? 0.56 : 0.23;
      ctx.beginPath();
      ctx.ellipse(
        0,
        c * radius * Math.sin(lat),
        radius * Math.cos(lat),
        s * radius * Math.cos(lat),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 0.26;
    for (let i = 0; i < 9; i++) {
      const lon = (i * Math.PI) / 9 + theta;
      const u = Math.cos(lon),
        v = Math.sin(lon);
      ctx.beginPath();
      for (let j = 0; j <= 100; j++) {
        const phi = (j * Math.PI) / 50;
        const a = radius * Math.cos(phi);
        ctx.lineTo(a * u, radius * c * Math.sin(phi) - a * v * s);
      }
      ctx.stroke();
    }
    for (const p of samples) {
      const x = p.x * cos + p.z * sin;
      const d = p.z * cos - p.x * sin;
      const y = c * p.y - s * d;
      const z = s * p.y + c * d;
      if (z < 0) continue;
      const shade = Math.max(0, (0.85 * y + 0.55 * x + 1.05 - 0.5 * z) / 2);
      ctx.globalAlpha = 0.08 + 0.72 * shade + 0.12 * (1 - z);
      const r = p.size * (0.85 + 0.78 * shade);
      ctx.fillRect(radius * x - r / 2, radius * y - r / 2, r, r);
    }
  }, [angle, theme]);
  return <canvas ref={ref} width="1392" height="1044" className="plate-globe" aria-hidden="true" />;
});
