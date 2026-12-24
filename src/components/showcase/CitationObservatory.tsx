import { BarChart3, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import type { Paper } from '../../types/paper';

const YEARS = ['2021', '2022', '2023', '2024', '2025', '2026'];

export function CitationObservatory({ paper }: { paper: Paper }) {
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [hoverIdx, setHoverIdx] = useState<number>(5);

  const values = YEARS.map((y) => paper.history[y] ?? 0);
  const maxVal = Math.max(...values, 1);

  const peakIdx = values.indexOf(Math.max(...values));
  const lastTwoPrev = values[4];
  const lastVal = values[5];
  const yoy = lastTwoPrev > 0 ? Math.round(((lastVal - lastTwoPrev) / lastTwoPrev) * 100) : null;

  const coords = values.map((v, i) => ({
    x: 34 + (i / (YEARS.length - 1)) * 292,
    y: 138 - (v / maxVal) * 104,
    v,
    year: YEARS[i],
  }));

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} 138 L ${coords[0].x} 138 Z`;

  return (
    <div className="sc-card" style={{ padding: 20 }}>
      <div className="cite-chart-header">
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--brand)', fontFamily: 'var(--font-mono)' }}>
            CITATION OBSERVATORY
          </div>
          <h4 style={{ margin: '2px 0 0', fontSize: '1.02rem', fontWeight: 750 }}>近六年引用趋势</h4>
        </div>
        <div className="view-toggle">
          <button
            type="button"
            className={chartType === 'area' ? 'is-active' : ''}
            onClick={() => setChartType('area')}
            title="面积曲线"
          >
            <TrendingUp size={14} />
          </button>
          <button
            type="button"
            className={chartType === 'bar' ? 'is-active' : ''}
            onClick={() => setChartType('bar')}
            title="年度柱状"
          >
            <BarChart3 size={14} />
          </button>
        </div>
      </div>

      <div style={{ background: 'var(--bg)', borderRadius: 14, border: '1px solid var(--divider)', padding: '10px 8px 6px' }}>
        <svg viewBox="0 0 360 166" width="100%" height="186" aria-label="近六年引用趋势图">
          <defs>
            <linearGradient id="citeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.34" />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <line x1="20" y1="138" x2="342" y2="138" stroke="var(--stroke-strong)" strokeWidth="1" />

          {chartType === 'area' ? (
            <>
              <path d={areaPath} fill="url(#citeGrad)" />
              <path d={linePath} fill="none" stroke="var(--brand)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              {coords.map((c, i) => (
                <g key={c.year} style={{ cursor: 'pointer' }} onMouseEnter={() => setHoverIdx(i)}>
                  <line
                    x1={c.x}
                    y1="24"
                    x2={c.x}
                    y2="138"
                    stroke="var(--brand)"
                    strokeDasharray="3 3"
                    opacity={hoverIdx === i ? 0.5 : 0}
                  />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={hoverIdx === i ? 6 : 4}
                    fill={hoverIdx === i ? 'var(--brand)' : 'var(--surface)'}
                    stroke="var(--brand)"
                    strokeWidth="2.2"
                  />
                  <text x={c.x} y="156" textAnchor="middle" fontSize="10" fill={hoverIdx === i ? 'var(--brand)' : 'var(--faint)'} fontFamily="var(--font-mono)" fontWeight={hoverIdx === i ? 700 : 400}>
                    {c.year}
                  </text>
                </g>
              ))}
            </>
          ) : (
            coords.map((c, i) => {
              const h = Math.max(4, (c.v / maxVal) * 104);
              return (
                <g key={c.year} style={{ cursor: 'pointer' }} onMouseEnter={() => setHoverIdx(i)}>
                  <rect
                    x={c.x - 16}
                    y={138 - h}
                    width="32"
                    height={h}
                    rx="6"
                    fill="var(--brand)"
                    opacity={hoverIdx === i ? 1 : 0.45}
                    style={{ transition: 'opacity 0.18s' }}
                  />
                  <text x={c.x} y="156" textAnchor="middle" fontSize="10" fill={hoverIdx === i ? 'var(--brand)' : 'var(--faint)'} fontFamily="var(--font-mono)">
                    {c.year}
                  </text>
                </g>
              );
            })
          )}
        </svg>
        <div style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--muted)', paddingBottom: 4 }}>
          <strong style={{ color: 'var(--brand)', fontFamily: 'var(--font-mono)' }}>{YEARS[hoverIdx]} 年</strong>：{values[hoverIdx].toLocaleString()} 次引用
        </div>
      </div>

      <div className="cite-kpis">
        <div className="cite-kpi">
          <div className="cite-kpi-val">{paper.cites.toLocaleString()}</div>
          <div className="cite-kpi-label">累计总引用</div>
        </div>
        <div className="cite-kpi">
          <div className="cite-kpi-val">{YEARS[peakIdx]}</div>
          <div className="cite-kpi-label">引用峰值年份</div>
        </div>
        <div className="cite-kpi">
          <div className="cite-kpi-val" style={{ color: 'var(--brand)' }}>
            {yoy === null ? '新锐' : `${yoy >= 0 ? '+' : ''}${yoy}%`}
          </div>
          <div className="cite-kpi-label">近一年同比</div>
        </div>
      </div>
    </div>
  );
}
