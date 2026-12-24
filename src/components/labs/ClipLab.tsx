import { useMemo, useState } from 'react';

const IMAGES = ['🐱 橘猫特写', '🚀 火箭发射', '🏔 雪山倒影', '☕ 拿铁拉花'];
const TEXTS = ['一只晒太阳的猫', '航天器升空瞬间', '阿尔卑斯雪峰', '咖啡杯中的奶泡'];

const BASE_SIM = [
  [0.92, 0.08, 0.14, 0.21],
  [0.09, 0.94, 0.28, 0.06],
  [0.12, 0.24, 0.91, 0.15],
  [0.24, 0.05, 0.11, 0.89],
];

export function ClipLab() {
  const [selectedRow, setSelectedRow] = useState(0);
  const [tau, setTau] = useState(0.25);

  const probs = useMemo(() => {
    const row = BASE_SIM[selectedRow];
    const exps = row.map((v) => Math.exp(v / tau));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((v) => v / sum);
  }, [selectedRow, tau]);

  return (
    <div className="lab-body">
      <div className="lab-controls">
        <div className="lab-ctrl-group">
          <label>选择测试图像</label>
          <div className="lab-pill-group">
            {IMAGES.map((lbl, i) => (
              <button key={lbl} type="button" className={`lab-pill ${selectedRow === i ? 'is-active' : ''}`} onClick={() => setSelectedRow(i)}>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-ctrl-group" style={{ flex: 1, minWidth: 180 }}>
          <label htmlFor="clip-tau">对比温度系数 τ = {tau.toFixed(2)}</label>
          <input
            id="clip-tau"
            type="range"
            min="0.08"
            max="0.9"
            step="0.02"
            style={{ width: '100%' }}
            value={tau}
            onChange={(e) => setTau(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="clip-layout">
        <div className="clip-matrix">
          <div />
          {TEXTS.map((t, j) => (
            <div key={j} style={{ fontSize: '0.68rem', textAlign: 'center', color: 'var(--muted)', lineHeight: 1.25 }}>
              {t.slice(0, 4)}…
            </div>
          ))}

          {IMAGES.flatMap((img, i) => [
            <div key={`r-${i}`} style={{ fontSize: '0.76rem', fontWeight: i === selectedRow ? 750 : 500, color: i === selectedRow ? 'var(--brand)' : 'var(--ink-secondary)' }}>
              {img}
            </div>,
            ...BASE_SIM[i].map((sim, j) => {
              const isDiag = i === j;
              return (
                <button
                  key={`${i}-${j}`}
                  type="button"
                  className="clip-cell"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${isDiag ? 'var(--brand)' : 'var(--accent-violet)'} ${Math.round(sim * 85)}%, var(--surface))`,
                    color: sim > 0.55 ? '#fff' : 'var(--ink)',
                    borderColor: i === selectedRow ? 'var(--ink)' : 'transparent',
                  }}
                  onClick={() => setSelectedRow(i)}
                >
                  {sim.toFixed(2)}
                </button>
              );
            }),
          ])}
        </div>

        <div style={{ padding: 16, borderRadius: 14, background: 'var(--bg)', border: '1px solid var(--divider)' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 12 }}>
            零样本匹配概率 · {IMAGES[selectedRow]}
          </div>
          {TEXTS.map((txt, j) => (
            <div key={j} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                <span style={{ fontWeight: j === selectedRow ? 700 : 400 }}>{txt}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: j === selectedRow ? 'var(--brand)' : 'var(--muted)' }}>
                  {(probs[j] * 100).toFixed(1)}%
                </span>
              </div>
              <div className="rag-sim-bar">
                <div className="rag-sim-fill" style={{ width: `${probs[j] * 100}%`, background: j === selectedRow ? 'var(--brand)' : 'var(--faint)' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
