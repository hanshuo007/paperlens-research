import { useMemo, useState } from 'react';

interface SentencePreset {
  id: string;
  label: string;
  tokens: string[];
  heads: Record<string, { label: string; desc: string; matrix: number[][] }>;
}

const PRESETS: SentencePreset[] = [
  {
    id: 'coref',
    label: '代词指代句',
    tokens: ['动物', '没有', '过马路', '因为', '它', '太', '累了'],
    heads: {
      coref: {
        label: '指代消解 Head',
        desc: '聚焦于“它”直接跨越 4 个词元强力锁定先行词“动物”。',
        matrix: [
          [0.42, 0.08, 0.14, 0.06, 0.14, 0.06, 0.1],
          [0.18, 0.36, 0.24, 0.08, 0.05, 0.05, 0.04],
          [0.24, 0.18, 0.35, 0.07, 0.06, 0.04, 0.06],
          [0.08, 0.14, 0.22, 0.26, 0.14, 0.06, 0.1],
          [0.62, 0.04, 0.08, 0.05, 0.1, 0.04, 0.07],
          [0.12, 0.04, 0.04, 0.04, 0.28, 0.22, 0.26],
          [0.36, 0.04, 0.05, 0.05, 0.28, 0.12, 0.1],
        ],
      },
      syntax: {
        label: '句法依存 Head',
        desc: '捕捉主谓宾与因果连词的骨架连接。',
        matrix: [
          [0.25, 0.2, 0.35, 0.05, 0.05, 0.05, 0.05],
          [0.15, 0.2, 0.5, 0.05, 0.03, 0.03, 0.04],
          [0.35, 0.25, 0.2, 0.1, 0.03, 0.03, 0.04],
          [0.05, 0.05, 0.35, 0.15, 0.1, 0.05, 0.25],
          [0.2, 0.03, 0.04, 0.08, 0.2, 0.1, 0.35],
          [0.04, 0.03, 0.03, 0.05, 0.15, 0.2, 0.5],
          [0.06, 0.03, 0.04, 0.1, 0.38, 0.24, 0.15],
        ],
      },
      local: {
        label: '局部邻近 Head',
        desc: '近似卷积核，主要关注自身与左右相邻词元。',
        matrix: [
          [0.52, 0.36, 0.08, 0.02, 0.01, 0.005, 0.005],
          [0.28, 0.42, 0.24, 0.04, 0.01, 0.005, 0.005],
          [0.05, 0.28, 0.42, 0.2, 0.03, 0.01, 0.01],
          [0.01, 0.04, 0.27, 0.42, 0.22, 0.03, 0.01],
          [0.01, 0.01, 0.04, 0.25, 0.43, 0.22, 0.04],
          [0.005, 0.005, 0.01, 0.04, 0.26, 0.42, 0.26],
          [0.005, 0.005, 0.01, 0.02, 0.08, 0.36, 0.52],
        ],
      },
    },
  },
  {
    id: 'tech',
    label: '注意力定义句',
    tokens: ['查询', '匹配', '所有', '键向量', '以', '聚合', '值信息'],
    heads: {
      coref: {
        label: 'Q-K-V 路由 Head',
        desc: '呈现查询（Q）对键（K）与值（V）的强路由聚焦。',
        matrix: [
          [0.18, 0.22, 0.06, 0.38, 0.02, 0.04, 0.1],
          [0.32, 0.16, 0.08, 0.34, 0.02, 0.04, 0.04],
          [0.06, 0.1, 0.18, 0.48, 0.04, 0.06, 0.08],
          [0.34, 0.2, 0.1, 0.16, 0.02, 0.04, 0.14],
          [0.1, 0.15, 0.05, 0.12, 0.18, 0.28, 0.12],
          [0.08, 0.08, 0.06, 0.14, 0.06, 0.16, 0.42],
          [0.2, 0.05, 0.04, 0.16, 0.03, 0.34, 0.18],
        ],
      },
      syntax: {
        label: '动作依存 Head',
        desc: '突出“匹配”与“聚合”两个核心动词连接对象。',
        matrix: [
          [0.2, 0.38, 0.04, 0.22, 0.03, 0.05, 0.08],
          [0.28, 0.18, 0.08, 0.34, 0.02, 0.06, 0.04],
          [0.05, 0.15, 0.15, 0.55, 0.02, 0.04, 0.04],
          [0.2, 0.35, 0.14, 0.15, 0.03, 0.08, 0.05],
          [0.04, 0.24, 0.04, 0.12, 0.16, 0.26, 0.14],
          [0.08, 0.1, 0.06, 0.12, 0.06, 0.18, 0.4],
          [0.16, 0.06, 0.06, 0.12, 0.04, 0.4, 0.16],
        ],
      },
      local: {
        label: '局部邻近 Head',
        desc: '展示平滑的短语级局部语境汇聚。',
        matrix: [
          [0.52, 0.36, 0.08, 0.02, 0.01, 0.005, 0.005],
          [0.28, 0.42, 0.24, 0.04, 0.01, 0.005, 0.005],
          [0.05, 0.28, 0.42, 0.2, 0.03, 0.01, 0.01],
          [0.01, 0.04, 0.27, 0.42, 0.22, 0.03, 0.01],
          [0.01, 0.01, 0.04, 0.25, 0.43, 0.22, 0.04],
          [0.005, 0.005, 0.01, 0.04, 0.26, 0.42, 0.26],
          [0.005, 0.005, 0.01, 0.02, 0.08, 0.36, 0.52],
        ],
      },
    },
  },
];

function applyTemperature(row: number[], temp: number): number[] {
  const scaled = row.map((v) => Math.exp(Math.log(Math.max(v, 0.001)) / temp));
  const sum = scaled.reduce((a, b) => a + b, 0);
  return scaled.map((v) => v / sum);
}

export function AttentionLab() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [headKey, setHeadKey] = useState<'coref' | 'syntax' | 'local'>('coref');
  const [temperature, setTemperature] = useState(0.75);
  const [activeToken, setActiveToken] = useState(4);

  const preset = PRESETS[presetIdx];
  const head = preset.heads[headKey];

  const matrix = useMemo(
    () => head.matrix.map((row) => applyTemperature(row, temperature)),
    [head.matrix, temperature]
  );

  const safeIdx = Math.min(activeToken, preset.tokens.length - 1);
  const activeWeights = matrix[safeIdx];
  const n = preset.tokens.length;

  return (
    <div className="lab-body">
      <div className="lab-controls">
        <div className="lab-ctrl-group">
          <label>示例句</label>
          <div className="lab-pill-group">
            {PRESETS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                className={`lab-pill ${presetIdx === idx ? 'is-active' : ''}`}
                onClick={() => {
                  setPresetIdx(idx);
                  setActiveToken(idx === 0 ? 4 : 0);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-ctrl-group">
          <label>注意力头</label>
          <div className="lab-pill-group">
            {(Object.keys(preset.heads) as Array<'coref' | 'syntax' | 'local'>).map((k) => (
              <button
                key={k}
                type="button"
                className={`lab-pill ${headKey === k ? 'is-active' : ''}`}
                onClick={() => setHeadKey(k)}
              >
                {preset.heads[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="lab-ctrl-group">
          <label htmlFor="attn-temp">温度 τ = {temperature.toFixed(2)}</label>
          <input
            id="attn-temp"
            type="range"
            min="0.25"
            max="2.2"
            step="0.05"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="attn-layout">
        <div className="attn-beams-stage">
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginBottom: 8 }}>
            点击或悬停下方词元，观察 <strong style={{ color: 'var(--brand)' }}>「{preset.tokens[safeIdx]}」</strong> 发出的注意力连线 · {head.desc}
          </div>

          <svg viewBox="0 0 560 120" width="100%" height="120" aria-label="注意力连接光束图">
            {activeWeights.map((w, targetIdx) => {
              const x1 = ((safeIdx + 0.5) / n) * 560;
              const x2 = ((targetIdx + 0.5) / n) * 560;
              const dist = Math.abs(targetIdx - safeIdx);
              const arcHeight = targetIdx === safeIdx ? 34 : 24 + dist * 16;
              const cx = (x1 + x2) / 2;
              const path =
                targetIdx === safeIdx
                  ? `M ${x1 - 8} 112 C ${x1 - 24} ${112 - arcHeight}, ${x1 + 24} ${112 - arcHeight}, ${x1 + 8} 112`
                  : `M ${x1} 112 Q ${cx} ${Math.max(8, 112 - arcHeight)} ${x2} 112`;
              return (
                <path
                  key={targetIdx}
                  d={path}
                  fill="none"
                  stroke="var(--brand)"
                  strokeWidth={Math.max(1, w * 10)}
                  strokeOpacity={Math.max(0.08, Math.min(0.95, w * 1.35))}
                  strokeLinecap="round"
                  style={{ transition: 'all 0.25s ease' }}
                />
              );
            })}
            {activeWeights.map((w, i) => {
              const cx = ((i + 0.5) / n) * 560;
              return (
                <g key={`lbl-${i}`}>
                  <circle
                    cx={cx}
                    cy={112}
                    r={i === safeIdx ? 5 : 3 + w * 4}
                    fill="var(--brand)"
                    opacity={i === safeIdx ? 1 : 0.3 + w * 0.7}
                  />
                  {w >= 0.12 && (
                    <text
                      x={cx}
                      y={100}
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-secondary)"
                    >
                      {Math.round(w * 100)}%
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          <div className="attn-token-row">
            {preset.tokens.map((tok, i) => {
              const w = activeWeights[i];
              return (
                <button
                  key={`${preset.id}-${i}`}
                  type="button"
                  className={`attn-token ${i === safeIdx ? 'is-source' : w > 0.22 ? 'is-target' : ''}`}
                  style={
                    i !== safeIdx
                      ? { background: `color-mix(in srgb, var(--brand) ${Math.round(w * 35)}%, var(--surface))` }
                      : undefined
                  }
                  onMouseEnter={() => setActiveToken(i)}
                  onClick={() => setActiveToken(i)}
                >
                  {tok}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.74rem', color: 'var(--muted)', marginBottom: 6, display: 'flex', justifyContent: 'space-between' }}>
            <span>Softmax 注意力矩阵 (Q 行 × K 列)</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>τ={temperature.toFixed(2)}</span>
          </div>
          <div
            className="attn-matrix"
            style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
          >
            {matrix.flatMap((row, r) =>
              row.map((val, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={`attn-cell ${r === safeIdx ? 'is-highlighted' : ''}`}
                  style={{
                    backgroundColor: `color-mix(in srgb, var(--brand) ${Math.round(val * 100)}%, var(--surface))`,
                    color: val > 0.42 ? '#fff' : 'var(--ink-secondary)',
                  }}
                  title={`${preset.tokens[r]} → ${preset.tokens[c]}: ${(val * 100).toFixed(1)}%`}
                  onMouseEnter={() => setActiveToken(r)}
                  onClick={() => setActiveToken(r)}
                >
                  {Math.round(val * 100)}
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
