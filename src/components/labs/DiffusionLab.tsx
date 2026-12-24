import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

function alphaBar(t: number): number {
  const s = 0.008;
  const f = (x: number) => Math.cos(((x / 1000 + s) / (1 + s)) * (Math.PI / 2)) ** 2;
  return Math.max(0.001, Math.min(1, f(t) / f(0)));
}

export function DiffusionLab() {
  const [timestep, setTimestep] = useState(620);
  const [playing, setPlaying] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseImageRef = useRef<Uint8ClampedArray | null>(null);
  const noiseRef = useRef<Float32Array | null>(null);

  useEffect(() => {
    const size = 240;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const ctx = off.getContext('2d');
    if (!ctx) return;

    // Draw a crisp geometric orbital emblem aligned with Editorial Cobalt palette
    ctx.fillStyle = '#0d1018';
    ctx.fillRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, 110);
    grad.addColorStop(0, '#a3bcff');
    grad.addColorStop(0.55, '#2145d6');
    grad.addColorStop(1, '#0d1018');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 92, 0, Math.PI * 2);
    ctx.fill();

    // Inner orbital rings
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 76, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Center diamond prism
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(size / 2, size / 2 - 26);
    ctx.lineTo(size / 2 + 22, size / 2);
    ctx.lineTo(size / 2, size / 2 + 26);
    ctx.lineTo(size / 2 - 22, size / 2);
    ctx.closePath();
    ctx.fill();

    const img = ctx.getImageData(0, 0, size, size);
    baseImageRef.current = img.data;

    // Precompute deterministic Gaussian noise via Box-Muller
    const noise = new Float32Array(size * size * 3);
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return Math.max(1e-6, seed / 4294967296);
    };
    for (let i = 0; i < noise.length; i += 2) {
      const u1 = rand();
      const u2 = rand();
      const mag = Math.sqrt(-2 * Math.log(u1));
      noise[i] = mag * Math.cos(2 * Math.PI * u2);
      if (i + 1 < noise.length) noise[i + 1] = mag * Math.sin(2 * Math.PI * u2);
    }
    noiseRef.current = noise;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const base = baseImageRef.current;
    const noise = noiseRef.current;
    if (!canvas || !base || !noise) return;

    const size = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const out = ctx.createImageData(size, size);
    const aBar = alphaBar(timestep);
    const sig = Math.sqrt(aBar);
    const noi = Math.sqrt(1 - aBar);

    for (let p = 0, q = 0; p < base.length; p += 4, q += 3) {
      const r0 = base[p] / 127.5 - 1;
      const g0 = base[p + 1] / 127.5 - 1;
      const b0 = base[p + 2] / 127.5 - 1;

      const rt = sig * r0 + noi * noise[q] * 0.72;
      const gt = sig * g0 + noi * noise[q + 1] * 0.72;
      const bt = sig * b0 + noi * noise[q + 2] * 0.72;

      out.data[p] = Math.max(0, Math.min(255, (rt + 1) * 127.5));
      out.data[p + 1] = Math.max(0, Math.min(255, (gt + 1) * 127.5));
      out.data[p + 2] = Math.max(0, Math.min(255, (bt + 1) * 127.5));
      out.data[p + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
  }, [timestep]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setTimestep((prev) => {
        const next = prev - dt * 0.28;
        if (next <= 0) {
          setPlaying(false);
          return 0;
        }
        return Math.round(next);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const aBar = alphaBar(timestep);
  const snrDb = 10 * Math.log10(Math.max(1e-4, aBar / Math.max(1e-4, 1 - aBar)));

  // Schedule curve points
  const curvePoints = Array.from({ length: 41 }, (_, i) => {
    const t = i * 25;
    const x = 18 + (t / 1000) * 324;
    const y = 112 - alphaBar(t) * 90;
    return `${x},${y}`;
  }).join(' ');

  const curX = 18 + (timestep / 1000) * 324;
  const curY = 112 - aBar * 90;

  return (
    <div className="lab-body">
      <div className="lab-controls">
        <button
          type="button"
          className="btn-primary"
          style={{ padding: '7px 14px', fontSize: '0.8rem' }}
          onClick={() => {
            if (timestep <= 20) setTimestep(1000);
            setPlaying((p) => !p);
          }}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? '暂停去噪' : '播放反向去噪'}
        </button>

        <button
          type="button"
          className="btn-secondary"
          style={{ padding: '6px 12px', fontSize: '0.78rem' }}
          onClick={() => {
            setPlaying(false);
            setTimestep(1000);
          }}
        >
          <RotateCcw size={13} /> 重置为纯噪声
        </button>

        <div className="lab-ctrl-group" style={{ flex: 1, minWidth: 180 }}>
          <label htmlFor="diff-step">时间步 t = {timestep}</label>
          <input
            id="diff-step"
            type="range"
            min="0"
            max="1000"
            step="5"
            style={{ width: '100%' }}
            value={timestep}
            onChange={(e) => {
              setPlaying(false);
              setTimestep(parseInt(e.target.value, 10));
            }}
          />
        </div>
      </div>

      <div className="diff-layout">
        <div className="diff-canvas-wrap">
          <canvas ref={canvasRef} width={240} height={240} aria-label="扩散去噪实时画布" />
        </div>

        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 650, marginBottom: 8 }}>
            余弦噪声调度曲线 ᾱ_t（x_t = √ᾱ_t · x₀ + √(1−ᾱ_t) · ε）
          </div>
          <svg viewBox="0 0 360 132" width="100%" height="132" style={{ background: 'var(--bg)', borderRadius: 12, border: '1px solid var(--divider)' }}>
            <line x1="18" y1="112" x2="342" y2="112" stroke="var(--stroke-strong)" strokeWidth="1" />
            <line x1="18" y1="22" x2="18" y2="112" stroke="var(--stroke-strong)" strokeWidth="1" />
            <polyline fill="none" stroke="var(--brand)" strokeWidth="2.5" points={curvePoints} />
            <line x1={curX} y1="22" x2={curX} y2="112" stroke="var(--accent-rose)" strokeDasharray="4 3" strokeWidth="1.5" />
            <circle cx={curX} cy={curY} r="5.5" fill="var(--brand)" stroke="#fff" strokeWidth="2" />
            <text x="18" y="127" fontSize="10" fill="var(--faint)" fontFamily="var(--font-mono)">t=0 清晰图</text>
            <text x="278" y="127" fontSize="10" fill="var(--faint)" fontFamily="var(--font-mono)">t=1000 纯噪声</text>
          </svg>

          <div className="diff-stats">
            <div className="diff-stat">
              <div className="diff-stat-val">{(aBar * 100).toFixed(1)}%</div>
              <div className="diff-stat-lbl">信号保留率 ᾱ_t</div>
            </div>
            <div className="diff-stat">
              <div className="diff-stat-val">{Math.sqrt(1 - aBar).toFixed(2)}</div>
              <div className="diff-stat-lbl">噪声振幅 √(1−ᾱ_t)</div>
            </div>
            <div className="diff-stat">
              <div className="diff-stat-val">{snrDb > 25 ? '+∞' : `${snrDb.toFixed(1)} dB`}</div>
              <div className="diff-stat-lbl">信噪比 (SNR)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
