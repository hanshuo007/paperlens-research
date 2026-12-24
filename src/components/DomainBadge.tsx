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
      }}
    >
      {info.label}
    </span>
  );
}

export function ImpactRing({ score }: { score: number }) {
  return (
    <div className="impact-score-block" title={`综合影响力 ${score.toFixed(1)} / 10`}>
      <span className="impact-score-num">{score.toFixed(1)}</span>
      <span className="impact-score-label">影响力</span>
    </div>
  );
}
