import { useState } from 'react';

const THINK_BRANCHES = [
  {
    id: 'b1',
    title: '采样轨迹 A · 直接心算（错误）',
    reward: '-1.0',
    best: false,
    steps: '<think> 27 × 14 大约是 27×10=270，再加 40 等于 310？ </think>\n输出：310（校验器判定错误）',
  },
  {
    id: 'b2',
    title: '采样轨迹 B · 分步验证并反思（Aha!）',
    reward: '+1.0',
    best: true,
    steps: '<think> 27×14 = 27×10 + 27×4 = 270 + 108 = 378。\n等等，我再反向核验一次：378 ÷ 14 = 27，余数 0，完全正确！ </think>\n输出：378（校验器通过 ✓）',
  },
];

export function RlReasoningLab() {
  const [advantage, setAdvantage] = useState(1.2);
  const [epsilon, setEpsilon] = useState(0.2);

  // Build SVG polyline for L_CLIP(r) across r in [0.5, 1.5]
  const points = Array.from({ length: 51 }, (_, i) => {
    const r = 0.5 + (i / 50) * 1.0;
    const unclipped = r * advantage;
    const clipped = Math.max(1 - epsilon, Math.min(1 + epsilon, r)) * advantage;
    const obj = Math.min(unclipped, clipped);
    const x = 30 + (i / 50) * 300;
    const y = 85 - obj * 26;
    return `${x},${Math.max(12, Math.min(152, y))}`;
  }).join(' ');

  const xLeft = 30 + (1 - epsilon - 0.5) * 300;
  const xRight = 30 + (1 + epsilon - 0.5) * 300;
  const xOne = 30 + 0.5 * 300;

  return (
    <div className="lab-body">
      <div className="lab-controls">
        <div className="lab-ctrl-group" style={{ flex: 1, minWidth: 160 }}>
          <label htmlFor="rl-adv">优势值 Â = {advantage > 0 ? `+${advantage.toFixed(1)}` : advantage.toFixed(1)}</label>
          <input
            id="rl-adv"
            type="range"
            min="-2"
            max="2"
            step="0.2"
            style={{ width: '100%' }}
            value={advantage}
            onChange={(e) => setAdvantage(parseFloat(e.target.value))}
          />
        </div>
        <div className="lab-ctrl-group" style={{ flex: 1, minWidth: 160 }}>
          <label htmlFor="rl-eps">裁剪半径 ε = {epsilon.toFixed(2)}</label>
          <input
            id="rl-eps"
            type="range"
            min="0.1"
            max="0.4"
            step="0.05"
            style={{ width: '100%' }}
            value={epsilon}
            onChange={(e) => setEpsilon(parseFloat(e.target.value))}
          />
        </div>
      </div>

      <div className="rl-layout">
        <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg)', border: '1px solid var(--divider)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 650, marginBottom: 6 }}>
            PPO / GRPO 裁剪代理曲线 L_CLIP(r)
          </div>
          <svg viewBox="0 0 360 166" width="100%" height="166" aria-label="策略裁剪目标函数图">
            <rect x={xLeft} y="12" width={xRight - xLeft} height="136" fill="var(--brand)" opacity="0.1" />
            <line x1="30" y1="85" x2="330" y2="85" stroke="var(--stroke-strong)" strokeWidth="1" />
            <line x1={xOne} y1="12" x2={xOne} y2="148" stroke="var(--faint)" strokeDasharray="3 3" strokeWidth="1" />
            <polyline fill="none" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" points={points} />
            <text x={xLeft - 14} y="160" fontSize="9.5" fill="var(--muted)" fontFamily="var(--font-mono)">1−ε</text>
            <text x={xOne - 8} y="160" fontSize="9.5" fill="var(--ink)" fontFamily="var(--font-mono)">1.0</text>
            <text x={xRight - 10} y="160" fontSize="9.5" fill="var(--muted)" fontFamily="var(--font-mono)">1+ε</text>
          </svg>
        </div>

        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 650, marginBottom: 8 }}>
            GRPO 组内多轨迹对比与反思涌现
          </div>
          {THINK_BRANCHES.map((b) => (
            <div key={b.id} className={`think-card ${b.best ? 'is-best' : ''}`}>
              <div className="think-head">
                <span>{b.title}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: b.best ? 'var(--brand)' : 'var(--accent-rose)' }}>
                  奖励 {b.reward}
                </span>
              </div>
              <div className="think-steps" style={{ whiteSpace: 'pre-line' }}>
                {b.steps}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
