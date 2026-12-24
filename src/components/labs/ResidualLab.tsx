import { useMemo, useState } from 'react';

export function ResidualLab() {
  const [hasSkip, setHasSkip] = useState(true);
  const [depth, setDepth] = useState(56);

  const layers = useMemo(() => {
    const count = 14;
    return Array.from({ length: count }, (_, i) => {
      const layerNum = Math.round(((i + 1) / count) * depth);
      const distFromEnd = count - 1 - i;
      const effectiveSteps = (distFromEnd / count) * depth;
      // Plain network decays exponentially; ResNet preserves healthy identity highway (+1)
      const grad = hasSkip
        ? Math.max(0.28, 0.96 - effectiveSteps * 0.0022 + Math.sin(i * 1.1) * 0.06)
        : Math.max(0.004, Math.pow(0.87, effectiveSteps));
      return { layerNum, grad };
    });
  }, [hasSkip, depth]);

  const shallowGrad = layers[0].grad;

  return (
    <div className="lab-body">
      <div className="lab-controls">
        <div className="lab-ctrl-group">
          <label>架构模式</label>
          <div className="lab-pill-group">
            <button
              type="button"
              className={`lab-pill ${hasSkip ? 'is-active' : ''}`}
              onClick={() => setHasSkip(true)}
            >
              ✓ 开启残差跳连 (+x)
            </button>
            <button
              type="button"
              className={`lab-pill ${!hasSkip ? 'is-active' : ''}`}
              onClick={() => setHasSkip(false)}
            >
              ✕ 普通串联网络 (Plain)
            </button>
          </div>
        </div>

        <div className="lab-ctrl-group" style={{ flex: 1, minWidth: 180 }}>
          <label htmlFor="res-depth">网络深度 = {depth} 层</label>
          <input
            id="res-depth"
            type="range"
            min="18"
            max="152"
            step="2"
            style={{ width: '100%' }}
            value={depth}
            onChange={(e) => setDepth(parseInt(e.target.value, 10))}
          />
        </div>
      </div>

      <div className="grad-chart">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12, fontSize: '0.8rem' }}>
          <span style={{ fontWeight: 650 }}>反向传播梯度范数分布（从输出层 → 最浅层）</span>
          <span style={{ fontFamily: 'var(--font-mono)', color: shallowGrad < 0.08 ? 'var(--accent-rose)' : 'var(--brand)', fontWeight: 700 }}>
            浅层可达梯度：{(shallowGrad * 100).toFixed(1)}% {shallowGrad < 0.08 ? '（严重消失！）' : '（健康通畅）'}
          </span>
        </div>

        <svg viewBox="0 0 640 165" width="100%" height="165" aria-label="反向梯度柱状图">
          <line x1="20" y1="138" x2="625" y2="138" stroke="var(--stroke-strong)" strokeWidth="1" />
          {layers.map((item, idx) => {
            const x = 28 + idx * 42;
            const h = Math.max(4, item.grad * 116);
            const y = 138 - h;
            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width="28"
                  height={h}
                  rx="6"
                  fill={item.grad < 0.12 ? 'var(--accent-rose)' : 'var(--brand)'}
                  opacity={0.3 + item.grad * 0.7}
                  style={{ transition: 'all 0.25s ease' }}
                />
                <text x={x + 14} y="154" textAnchor="middle" fontSize="10" fill="var(--faint)" fontFamily="var(--font-mono)">
                  L{item.layerNum}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
