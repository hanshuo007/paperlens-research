import { DOMAINS } from '../data/domains';
import type { DomainId } from '../types/paper';

export function DomainBadge({ domain, theme }: { domain: DomainId; theme: 'light' | 'dark' }) {
  const info = DOMAINS[domain];
  return (
    <span
      className="domain-badge"
      style={{
        color: theme === 'dark' ? info.darkColor : info.color,
        backgroundColor: theme === 'dark' ? info.darkSoftBg : info.softBg,
        borderColor: theme === 'dark' ? `${info.darkColor}33` : `${info.color}28`,
      }}
    >
      {info.label}
    </span>
  );
}

export function ImpactRing({ score }: { score: number }) {
  const r = 20;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, score / 10));
  const offset = circ * (1 - pct);

  return (
    <div className="impact-ring-wrap">
      <div className="impact-ring" title={`综合影响力 ${score.toFixed(1)} / 10`}>
        <svg width="50" height="50" viewBox="0 0 50 50" aria-hidden="true">
          <circle cx="25" cy="25" r={r} fill="none" stroke="var(--divider)" strokeWidth="4" />
          <circle
            cx="25"
            cy="25"
            r={r}
            fill="none"
            stroke="var(--brand)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <span className="impact-ring-value">{score.toFixed(1)}</span>
      </div>
      <span className="impact-ring-label">影响力</span>
    </div>
  );
}
