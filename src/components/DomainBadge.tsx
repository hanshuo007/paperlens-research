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
