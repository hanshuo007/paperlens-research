import { memo, useLayoutEffect, useRef } from 'react';

// Four ruled surfaces, sampled in the same order so even a reversal mid-turn
// maintains the continuity of every strand. The graph lives in a separate SVG.
const TAU = Math.PI * 2;
const { sin, cos } = Math;
const rows = 132,
  samples = 180;
const fields = new Map<number, Float32Array>();

function surface(edition: number) {
  const cached = fields.get(edition);
  if (cached) return cached;
  const points = new Float32Array(rows * (samples + 1) * 3);
  let p = 0;
  for (let n = 0; n < rows; n++) {
    const s = (n / (rows - 1)) * 2 - 1;
    for (let i = 0; i <= samples; i++) {
      const u = (i / samples) * TAU;
      let x = 0,
        y = 0,
        z = 0;
      switch (edition) {
        case 1: {
          // Nested loops which thread through the opposite lobe.
          const a = u + s * 0.52;
          const r = 70 + 20 * cos(u * 3) + 20 * s;
          x = 184 * cos(a) + r * cos(2 * a + s * 0.9);
          y = 116 * sin(2 * a) + r * sin(3 * a + s * 1.45);
          z = 95 * sin(a) + 53 * sin(2 * a + s * 1.3);
          break;
        }
        case 2: {
          // Sheets fan out from a central fold.
          const t = u + 0.56 * s;
          const v = sin(u);
          x = 252 * cos(t) * (0.92 + 0.08 * cos(3 * u));
          y = (48 + 139 * Math.abs(cos(t))) * v + 41 * cos(2 * t) + 62 * s;
          z = 82 * sin(u * 3 + s * 0.48) + 76 * s * cos(u);
          break;
        }
        case 3: {
          // Offset centers turn a circle into a spiral of uneven petals.
          const a = u + s * 1.8;
          const r = 148 + 68 * cos(4 * u + 0.36 * s) + 37 * sin(u * 3 + s) + 26 * s;
          x = 1.06 * r * cos(a);
          y = r * sin(a);
          z = 63 * cos(u * 4 + s) + s * 70;
          break;
        }
        default: {
          // A continuous twisted band. Each line makes one complete circuit.
          const turn = 3 * u + 0.45 * cos(2 * u) + 0.35;
          const w = 1.34 * s + 0.22 * sin(u * 2);
          const r = 169 + 98 * sin(w) * cos(turn) + 33 * cos(w) * sin(turn) + 16 * sin(3 * u - 0.8);
          x = r * cos(u);
          y = r * sin(u);
          z = 78 * sin(w) * sin(turn) - 42 * cos(w) * cos(turn) + 63 * sin(2 * u + 0.35);
        }
      }
      points[p++] = x;
      points[p++] = y;
      points[p++] = z;
    }
  }
  fields.set(edition, points);
  return points;
}

interface Palette {
  dark: string;
  light: string;
  middle: string;
}
function palette(element: Element): Palette {
  const css = getComputedStyle(element);
  return {
    dark: css.getPropertyValue('--plate-ink'),
    middle: css.getPropertyValue('--plate-mid'),
    light: css.getPropertyValue('--plate-water'),
  };
}

// Orthographic projection keeps the physical footprint of the page stable.
// Fine variations in line weight are reserved for the engraved edge lines.
function draw(
  canvas: HTMLCanvasElement,
  points: Float32Array,
  colors: Palette,
  angle: number,
  tilt: number,
  aperture: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = canvas.width / 696;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 696, 522);
  ctx.translate(348, 261);

  const a = (angle * Math.PI) / 180;
  const ca = cos(a),
    sa = sin(a),
    cb = cos(0.69 + tilt * 0.24),
    sb = sin(0.69 + tilt * 0.24);
  const arc = aperture * 0.01;
  // Measure a coarse projection to keep the composition centered and clear of
  // the edges, including at oblique angles and on a high-resolution print.
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity;
  const c = cos(-0.28),
    d = sin(-0.28);
  for (let n = 0; n < rows; n += 3) {
    const band = n >= rows - 3 ? rows - 1 : n;
    const w = 1 + arc * ((2 * band) / (rows - 1) - 1) * 0.12;
    for (let j = 0; j < samples; j += 3) {
      const idx = (band * (samples + 1) + j) * 3;
      const x = points[idx] * w,
        y = points[idx + 1] * w,
        z = points[idx + 2] * (1 + arc * 0.5);
      const h = 1.09 * (x * ca - y * sa),
        v = 0.94 * ((x * sa + y * ca) * cb - z * sb);
      const px = c * h - d * v,
        py = d * h + c * v;
      left = Math.min(left, px);
      right = Math.max(right, px);
      top = Math.min(top, py);
      bottom = Math.max(bottom, py);
    }
  }
  const fit = Math.min(1.15, 598 / (right - left), 426 / (bottom - top));
  ctx.scale(fit, fit);
  ctx.translate(-(left + right) / 2, -(top + bottom) / 2);
  ctx.rotate(-0.28);
  let p = 0;
  for (let n = 0; n < rows; n++) {
    const t = n / (rows - 1);
    const s = 2 * t - 1;
    const w = 1 + arc * s * 0.12;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const x = points[p++] * w,
        y = points[p++] * w,
        z = points[p++] * (1 + arc * 0.5);
      const h = x * ca - y * sa;
      const v = x * sa + y * ca;
      ctx.lineTo(1.09 * h, 0.94 * (v * cb - z * sb));
    }
    const edge = n === 0 || n === rows - 1;
    ctx.strokeStyle = t < 0.24 ? colors.light : t > 0.57 ? colors.dark : colors.middle;
    ctx.lineWidth = edge ? 1.2 : n % 8 === 0 ? 0.96 : 0.72;
    ctx.globalAlpha = edge ? 0.95 : 0.49 + 0.23 * Math.cos(s * 3);
    ctx.stroke();
  }
  // Specks caught just outside the silk, fixed to the actual surface.
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = colors.middle;
  for (let j = 0; j < 1150; j++) {
    const t = j % 2 === 0 ? rows - 1 : 0;
    const k = (t * (samples + 1) + ((j * 53) % samples)) * 3;
    const cloud = 1 + 0.09 * ((j % 17) / 17) ** 2 + (t === 0 ? -1 : 1) * arc * 0.12;
    const x = points[k] * cloud,
      y = points[k + 1] * cloud,
      z = points[k + 2] * (1 + arc * 0.5);
    const px = (x * ca - y * sa) * 1.09 + sin(j * 7.1) * 6;
    const py = ((x * sa + y * ca) * cb - z * sb) * 0.94 + cos(j * 2.1) * 6;
    const r = 0.5 + ((j % 11) / 11) ** 4 * 1.06;
    ctx.fillRect(px, py, r, r);
  }
}

export function printSurface(edition: number, angle: number, aperture: number) {
  const out = document.createElement('canvas');
  out.width = 2784;
  out.height = 2088;
  const light = document.createElement('div');
  light.dataset.theme = 'light';
  document.body.appendChild(light);
  const inks = palette(light);
  light.remove();
  draw(out, surface(edition), inks, angle, 0, aperture);
  return out;
}

interface Props {
  theme: string;
  angle: number;
  edition: number;
  aperture?: number;
  playing?: boolean;
  onTurn?: (angle: number) => void;
}

export const CelestialGlobe = memo(function CelestialGlobe({
  theme,
  angle,
  edition,
  aperture = 0,
  playing = false,
  onTurn,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const driver = useRef<
    ((a: number, b: number, theme: string, play: boolean, aperture: number) => void) | null
  >(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const region = canvas.parentElement!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let colors = palette(canvas);
    let lastTheme = theme;
    let source = surface(edition),
      target = source,
      current = source;
    const buffer = new Float32Array(source.length);
    let started = 0,
      frame = 0;
    let tilt = 0,
      goalTilt = 0,
      yaw = 0,
      goalYaw = 0;
    let heading = angle,
      twist = aperture,
      auto = playing,
      previous = 0;

    const request = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
    };
    function tick(now: number) {
      frame = 0;
      const dt = previous ? Math.min(50, now - previous) : 16;
      previous = now;
      const damping = 1 - Math.exp(-dt / 110);
      yaw += (goalYaw - yaw) * damping;
      tilt += (goalTilt - tilt) * damping;
      if (auto) {
        heading += 0.011 * dt;
        onTurn?.(heading);
      }
      if (source !== target) {
        const time = reduce.matches ? 1 : Math.max(0, Math.min(1, (now - started) / 740));
        if (time === 1) source = current = target;
        else {
          const f = time * time * (3 - 2 * time);
          for (let i = 0; i < buffer.length; i++) buffer[i] = source[i] + (target[i] - source[i]) * f;
          current = buffer;
        }
      }
      draw(canvas, current, colors, heading + yaw, tilt, twist);
      if (source !== target || auto || Math.abs(goalTilt - tilt) > 0.004 || Math.abs(goalYaw - yaw) > 0.04)
        request();
    }
    function point(e: PointerEvent) {
      if (onTurn || reduce.matches || e.pointerType !== 'mouse' || e.buttons || auto) return;
      const rect = region.getBoundingClientRect();
      goalYaw = ((e.clientX - rect.left) / rect.width - 0.5) * 18;
      goalTilt = ((e.clientY - rect.top) / rect.height - 0.5) * 1.3;
      request();
    }
    function leave() {
      goalTilt = goalYaw = 0;
      request();
    }
    region.addEventListener('pointermove', point);
    region.addEventListener('pointerdown', leave);
    region.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', request);
    driver.current = (deg, index, theme, play, aperture) => {
      if (lastTheme !== theme) {
        lastTheme = theme;
        colors = palette(canvas);
      }
      if (surface(index) !== target) {
        source = current === buffer ? buffer.slice() : current;
        target = surface(index);
        started = performance.now();
      }
      if (!play) heading = deg;
      auto = play;
      twist = aperture;
      request();
    };
    tick(performance.now());
    return () => {
      cancelAnimationFrame(frame);
      region.removeEventListener('pointermove', point);
      region.removeEventListener('pointerdown', leave);
      region.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', request);
    };
  }, []);
  useLayoutEffect(() => {
    driver.current?.(angle, edition, theme, playing, aperture);
  }, [angle, edition, theme, playing, aperture]);
  return <canvas ref={ref} width="1392" height="1044" className="plate-globe" aria-hidden="true" />;
});
